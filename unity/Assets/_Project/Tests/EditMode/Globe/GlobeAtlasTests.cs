namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// The height atlas: the CPU's height under the walker is the rule the shaders use
    /// (GlobeCommon.hlsl GlobeSampleDir / GlobeFetchFace, mirrored here in single precision),
    /// and a patch vertex's face parameters survive the round trip through a direction.
    /// </summary>
    [TestFixture]
    public sealed class GlobeAtlasTests
    {
        private static HeightAtlas _atlas;

        private static HeightAtlas Atlas => _atlas ?? (_atlas = HeightAtlas.Generate(new GlobeTerrainField(20261222, 12000.0), 129));

        [Test]
        public void CpuHeight_EqualsTheShaderRule()
        {
            HeightAtlas atlas = Atlas;
            var rng = new Random(3);
            GlobePose spawn = GlobeTerrainField.FindSpawn(20261222);
            double worst = 0.0;
            for (int i = 0; i < 20000; i++)
            {
                // Half near the spawn (where the walker is), half anywhere.
                Vec3d d = i % 2 == 0
                    ? spawn.Turned(rng.NextDouble() * 6.3).Forward(rng.NextDouble() * 9000.0, 12000.0).Position
                    : new Vec3d(rng.NextDouble() * 2 - 1, rng.NextDouble() * 2 - 1, rng.NextDouble() * 2 - 1).Normalized();
                if (d.Length < 0.5)
                {
                    continue;
                }

                double cpu = atlas.HeightAt(d);
                double gpu = ShaderSampleDir(atlas, (float)d.X, (float)d.Y, (float)d.Z);
                worst = Math.Max(worst, Math.Abs(cpu - gpu));
            }

            Assert.That(worst, Is.LessThan(0.01), "metres between the CPU height and the shader rule at the same point");
        }

        [Test]
        public void TexelCentres_ReadTheirTexel()
        {
            HeightAtlas atlas = Atlas;
            int n = atlas.TexelsPerFace;
            for (int f = 0; f < 6; f++)
            {
                for (int j = 1; j < n - 1; j += 7)
                {
                    for (int i = 1; i < n - 1; i += 5)
                    {
                        double a = -1.0 + 2.0 * i / (n - 1), b = -1.0 + 2.0 * j / (n - 1);
                        Assert.That(atlas.SampleFace(f, a, b).Height, Is.EqualTo(atlas.TexelHeight(f, i, j)).Within(1e-4));
                    }
                }
            }
        }

        [Test]
        public void PatchVertex_FaceParameters_SurviveTheDirectionRoundTrip()
        {
            var rng = new Random(4);
            for (int k = 0; k < 5000; k++)
            {
                int f = rng.Next(6);
                double a = rng.NextDouble() * 1.98 - 0.99, b = rng.NextDouble() * 1.98 - 0.99;
                HeightAtlas.ToFace(HeightAtlas.FaceDirection(f, a, b), out int f2, out double a2, out double b2);
                Assert.That(f2, Is.EqualTo(f));
                Assert.That(a2, Is.EqualTo(a).Within(1e-12));
                Assert.That(b2, Is.EqualTo(b).Within(1e-12));
            }
        }

        [Test]
        public void NodeBounds_ContainEverySample()
        {
            HeightAtlas atlas = Atlas;
            var bounds = new AtlasBounds(atlas);
            var rng = new Random(6);
            for (int k = 0; k < 4000; k++)
            {
                int f = rng.Next(6), depth = rng.Next(10), count = 1 << depth;
                int ix = rng.Next(count), iy = rng.Next(count);
                bounds.Range(f, depth, ix, iy, out float lo, out float hi);
                double span = 2.0 / count;
                double a = -1.0 + (ix + rng.NextDouble()) * span, b = -1.0 + (iy + rng.NextDouble()) * span;
                double h = atlas.SampleFace(f, a, b).Height;
                Assert.That(h, Is.InRange(lo - 1e-3, hi + 1e-3));
            }
        }

        // ---- The shader's GlobeSampleDir and GlobeFetchFace, operation for operation, in floats.

        private static double ShaderSampleDir(HeightAtlas atlas, float x, float y, float z)
        {
            float ax = Math.Abs(x), ay = Math.Abs(y), az = Math.Abs(z);
            float f, gx, gy;
            if (ax >= ay && ax >= az)
            {
                f = x > 0f ? 0f : 1f;
                gx = y / ax;
                gy = z / ax;
            }
            else if (ay >= az)
            {
                f = y > 0f ? 2f : 3f;
                gx = x / ay;
                gy = z / ay;
            }
            else
            {
                f = z > 0f ? 4f : 5f;
                gx = x / az;
                gy = y / az;
            }

            return ShaderFetchFace(atlas, f, (float)Math.Atan(gx) * 1.2732395f, (float)Math.Atan(gy) * 1.2732395f);
        }

        private static double ShaderFetchFace(HeightAtlas atlas, float f, float a, float b)
        {
            float nt = atlas.TexelsPerFace;
            float ijx = (a + 1f) * 0.5f * (nt - 1f), ijy = (b + 1f) * 0.5f * (nt - 1f);
            float i0x = Math.Min(Math.Max((float)Math.Floor(ijx), 0f), nt - 2f);
            float i0y = Math.Min(Math.Max((float)Math.Floor(ijy), 0f), nt - 2f);
            float frx = ijx - i0x, fry = ijy - i0y;
            int fi = (int)(f + 0.5f);
            int ntI = (int)(nt + 0.5f);
            int col = (fi - fi / 3 * 3) * ntI + (int)i0x, row = fi / 3 * ntI + (int)i0y;
            float[] t = atlas.Texels;
            int w = atlas.Width;
            float a00 = t[(row * w + col) * 4], a10 = t[(row * w + col + 1) * 4];
            float a01 = t[((row + 1) * w + col) * 4], a11 = t[((row + 1) * w + col + 1) * 4];
            float top = a00 + (a10 - a00) * frx, bottom = a01 + (a11 - a01) * frx;
            return top + (bottom - top) * fry;
        }
    }
}
