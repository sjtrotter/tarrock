using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A cube map laid out flat (GlobeCubeAtlas.hlsl mirrors it): six square faces of N texels in a
    /// 3 x 2 grid, each padded by a border of texels that carry the neighbouring faces' values
    /// (the face's own projection run on past its edge), so a bilinear read is seamless across the
    /// cube's edges. Texels are nearly the same size everywhere on the sphere and there is no pole:
    /// a latitude-longitude map's texels turn to wedges there, and anything baked in it
    /// (a wind's east and north, a field's samples) draws spokes. Directions are the ground frame.
    /// </summary>
    public static class GlobeCubeAtlas
    {
        private static readonly Vec3d[] Major =
        {
            new Vec3d(1, 0, 0), new Vec3d(-1, 0, 0), new Vec3d(0, 1, 0), new Vec3d(0, -1, 0), new Vec3d(0, 0, 1), new Vec3d(0, 0, -1),
        };

        private static readonly Vec3d[] AxisU =
        {
            new Vec3d(0, 0, 1), new Vec3d(0, 0, -1), new Vec3d(1, 0, 0), new Vec3d(1, 0, 0), new Vec3d(-1, 0, 0), new Vec3d(1, 0, 0),
        };

        private static readonly Vec3d[] AxisV =
        {
            new Vec3d(0, 1, 0), new Vec3d(0, 1, 0), new Vec3d(0, 0, 1), new Vec3d(0, 0, -1), new Vec3d(0, 1, 0), new Vec3d(0, 1, 0),
        };

        /// <summary>The atlas's width in texels for faces of <paramref name="n"/> texels and a border of <paramref name="pad"/>.</summary>
        public static int Width(int n, int pad) => 3 * (n + 2 * pad);

        /// <summary>The atlas's height in texels.</summary>
        public static int Height(int n, int pad) => 2 * (n + 2 * pad);

        /// <summary>The direction (unit, ground frame) at the centre of atlas texel (x, y), border texels included.</summary>
        public static Vec3d DirectionOf(int x, int y, int n, int pad)
        {
            int t = n + 2 * pad;
            int face = (y / t) * 3 + x / t;
            double u = ((x % t) - pad + 0.5) / n * 2.0 - 1.0;
            double v = ((y % t) - pad + 0.5) / n * 2.0 - 1.0;
            return (Major[face] + AxisU[face] * u + AxisV[face] * v).Normalized();
        }

        /// <summary>A wind given east and north (m/s) at a place as a vector along the ground (ground frame): continuous over the whole sphere, the poles included.</summary>
        public static Vec3d WindVector(Vec3d up, double east, double north)
        {
            Vec3d e = Vec3d.Cross(Vec3d.UnitY, up);
            if (e.Length < 1e-9)
            {
                return Vec3d.Zero;
            }

            e = e.Normalized();
            Vec3d nn = Vec3d.Cross(up, e);
            return e * east + nn * north;
        }
    }
}
