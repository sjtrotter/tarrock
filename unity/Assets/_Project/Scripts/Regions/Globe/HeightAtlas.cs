using System;
using System.Threading.Tasks;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The cube-sphere height atlas (reference bench: genHeightmap, faceDir, fetchFace,
    /// sampleDir): six equal-angle faces of <see cref="TexelsPerFace"/> squared texels laid
    /// out three across and two down, each texel holding the height (metres) and the ground's
    /// world normal at that direction. The CPU (feet, culling) and the GPU (terrain, sea,
    /// orrery) read the same texels with the same bilinear rule, so feet and ground agree.
    /// The HLSL mirror is GlobeFetchFace / GlobeSampleDir in GlobeCommon.hlsl.
    /// </summary>
    public sealed class HeightAtlas
    {
        public const int Channels = 4;
        private const double QuarterPi = Math.PI / 4.0;

        private readonly float[] _texels;

        private HeightAtlas(int texelsPerFace, double radius, float[] texels)
        {
            TexelsPerFace = texelsPerFace;
            Radius = radius;
            _texels = texels;
        }

        /// <summary>Texels along one face edge (the bench's NT).</summary>
        public int TexelsPerFace { get; }

        public double Radius { get; }

        public int Width => 3 * TexelsPerFace;
        public int Height => 2 * TexelsPerFace;

        /// <summary>The raw RGBA texels, row-major from row 0, as uploaded to the GPU. Do not modify.</summary>
        public float[] Texels => _texels;

        /// <summary>Ground distance between neighbouring texels at the middle of a face, in metres.</summary>
        public double TexelSpacingMetres => Radius * (Math.PI / 2.0) / (TexelsPerFace - 1);

        /// <summary>Bytes held by the texel array (the GPU copy is the same size again).</summary>
        public long ByteSize => (long)_texels.Length * sizeof(float);

        /// <summary>The unit direction of face parameters (a, b) in [-1, 1], equal-angle (bench faceDir).</summary>
        public static Vec3d FaceDirection(int face, double a, double b)
        {
            double ga = Math.Abs(a) >= 1.0 ? Math.Sign(a) : Math.Tan(a * QuarterPi);
            double gb = Math.Abs(b) >= 1.0 ? Math.Sign(b) : Math.Tan(b * QuarterPi);
            Vec3d v;
            switch (face)
            {
                case 0: v = new Vec3d(1.0, ga, gb); break;
                case 1: v = new Vec3d(-1.0, ga, gb); break;
                case 2: v = new Vec3d(ga, 1.0, gb); break;
                case 3: v = new Vec3d(ga, -1.0, gb); break;
                case 4: v = new Vec3d(ga, gb, 1.0); break;
                default: v = new Vec3d(ga, gb, -1.0); break;
            }

            return v.Normalized();
        }

        /// <summary>The face and face parameters of a direction (bench sampleDir's first half).</summary>
        public static void ToFace(Vec3d d, out int face, out double a, out double b)
        {
            double ax = Math.Abs(d.X), ay = Math.Abs(d.Y), az = Math.Abs(d.Z);
            double x, y;
            if (ax >= ay && ax >= az)
            {
                face = d.X > 0.0 ? 0 : 1;
                x = d.Y / ax;
                y = d.Z / ax;
            }
            else if (ay >= az)
            {
                face = d.Y > 0.0 ? 2 : 3;
                x = d.X / ay;
                y = d.Z / ay;
            }
            else
            {
                face = d.Z > 0.0 ? 4 : 5;
                x = d.X / az;
                y = d.Y / az;
            }

            a = Math.Atan(x) / QuarterPi;
            b = Math.Atan(y) / QuarterPi;
        }

        /// <summary>The texel row-major index (in floats) of texel (i, j) of a face.</summary>
        public int TexelOffset(int face, int i, int j)
        {
            int n = TexelsPerFace;
            return (((face / 3) * n + j) * Width + (face % 3) * n + i) * Channels;
        }

        /// <summary>The raw height stored at texel (i, j) of a face.</summary>
        public float TexelHeight(int face, int i, int j) => _texels[TexelOffset(face, i, j)];

        /// <summary>Bilinear read at face parameters: the bench's fetchFace, operation for operation.</summary>
        public AtlasSample SampleFace(int face, double a, double b)
        {
            int n = TexelsPerFace;
            double x = (a + 1.0) * 0.5 * (n - 1), y = (b + 1.0) * 0.5 * (n - 1);
            int i0 = Math.Min(Math.Max((int)Math.Floor(x), 0), n - 2);
            int j0 = Math.Min(Math.Max((int)Math.Floor(y), 0), n - 2);
            double fx = x - i0, fy = y - j0;
            int o00 = TexelOffset(face, i0, j0);
            int o10 = o00 + Channels;
            int o01 = o00 + Width * Channels;
            int o11 = o01 + Channels;
            double h = Blend(o00, o10, o01, o11, 0, fx, fy);
            double nx = Blend(o00, o10, o01, o11, 1, fx, fy);
            double ny = Blend(o00, o10, o01, o11, 2, fx, fy);
            double nz = Blend(o00, o10, o01, o11, 3, fx, fy);
            return new AtlasSample(h, new Vec3d(nx, ny, nz));
        }

        public AtlasSample Sample(Vec3d d)
        {
            ToFace(d, out int face, out double a, out double b);
            return SampleFace(face, a, b);
        }

        /// <summary>Height above sea level at a direction, by the atlas rule.</summary>
        public double HeightAt(Vec3d d) => Sample(d).Height;

        /// <summary>Where feet stand: the ground, or the sea's surface over water (bench groundAt).</summary>
        public double GroundAt(Vec3d d) => Math.Max(HeightAt(d), 0.0);

        /// <summary>Build the atlas from a terrain field, in parallel (bench genHeightmap).</summary>
        public static HeightAtlas Generate(GlobeTerrainField field, int texelsPerFace)
        {
            if (field == null)
            {
                throw new ArgumentNullException(nameof(field));
            }

            if (texelsPerFace < 3)
            {
                throw new ArgumentOutOfRangeException(nameof(texelsPerFace));
            }

            int n = texelsPerFace;
            double radius = field.Radius;
            var texels = new float[3 * n * 2 * n * Channels];
            var atlas = new HeightAtlas(n, radius, texels);
            double eps = 12.0 / radius;
            Parallel.For(0, 6 * n, row =>
            {
                int face = row / n, j = row % n;
                for (int i = 0; i < n; i++)
                {
                    Vec3d d = FaceDirection(face, -1.0 + 2.0 * i / (n - 1), -1.0 + 2.0 * j / (n - 1));
                    Vec3d t1 = GlobeGeodesy.Tangentize(Math.Abs(d.Z) < 0.9 ? new Vec3d(0.0, 0.0, 1.0) : new Vec3d(1.0, 0.0, 0.0), d);
                    Vec3d t2 = Vec3d.Cross(d, t1);
                    Vec3d d1 = (d + t1 * eps).Normalized(), d2 = (d + t2 * eps).Normalized();
                    double h0 = field.HeightAt(d), h1 = field.HeightAt(d1), h2 = field.HeightAt(d2);
                    Vec3d p0 = d * (radius + h0), p1 = d1 * (radius + h1), p2 = d2 * (radius + h2);
                    Vec3d nrm = Vec3d.Cross(p1 - p0, p2 - p0).Normalized();
                    if (Vec3d.Dot(nrm, d) < 0.0)
                    {
                        nrm = -nrm;
                    }

                    int o = atlas.TexelOffset(face, i, j);
                    texels[o] = (float)h0;
                    texels[o + 1] = (float)nrm.X;
                    texels[o + 2] = (float)nrm.Y;
                    texels[o + 3] = (float)nrm.Z;
                }
            });

            return atlas;
        }

        private double Blend(int o00, int o10, int o01, int o11, int c, double fx, double fy)
        {
            double top = _texels[o00 + c] + (_texels[o10 + c] - (double)_texels[o00 + c]) * fx;
            double bot = _texels[o01 + c] + (_texels[o11 + c] - (double)_texels[o01 + c]) * fx;
            return top + (bot - top) * fy;
        }
    }
}
