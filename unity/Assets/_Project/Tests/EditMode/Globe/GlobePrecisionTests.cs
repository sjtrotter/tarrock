namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// Precision (technical.md §Precision (3D)): places are doubles and everything is drawn
    /// camera-relative, so the same scene near longitude 0 and near longitude 180 gives the
    /// same camera-relative positions, on the CPU and through the shader's single-precision
    /// lens (mirrored here with floats, operation for operation).
    /// </summary>
    [TestFixture]
    public sealed class GlobePrecisionTests
    {
        private const double Rw = 12000.0;
        private const double Rv = 1000000.0;

        [TestCase(1000000.0)]
        [TestCase(12000.0)]
        public void Longitude0And180_GiveTheSameCameraRelativePositions(double lensRadius)
        {
            GlobePose near0 = GlobePose.AtLatLon(20.0, 0.0001, 37.0);
            GlobePose near180 = GlobePose.AtLatLon(20.0, 179.9999, 37.0);
            var lens0 = new GlobeLens(near0.Position, near0.Heading, Rw, lensRadius);
            var lens180 = new GlobeLens(near180.Position, near180.Heading, Rw, lensRadius);
            var rng = new Random(8);
            double worstCpu = 0.0, worstGpu0 = 0.0, worstGpu180 = 0.0;
            for (int i = 0; i < 2000; i++)
            {
                double bearing = rng.NextDouble() * 2.0 * Math.PI;
                double s = i < 1000 ? rng.NextDouble() * 50.0 : rng.NextDouble() * 8000.0;
                double h = rng.NextDouble() * 500.0;
                Vec3d x0 = GlobeGeodesy.Step(near0.Position, near0.Turned(bearing).Heading, s / Rw).Normalized();
                Vec3d x180 = GlobeGeodesy.Step(near180.Position, near180.Turned(bearing).Heading, s / Rw).Normalized();
                Vec3d p0 = lens0.Apply(x0, h).Unity, p180 = lens180.Apply(x180, h).Unity;
                worstCpu = Math.Max(worstCpu, (p0 - p180).Length);
                worstGpu0 = Math.Max(worstGpu0, (ShaderLens(lens0, x0, h, lensRadius) - p0).Length);
                worstGpu180 = Math.Max(worstGpu180, (ShaderLens(lens180, x180, h, lensRadius) - p180).Length);
            }

            Assert.That(worstCpu, Is.LessThan(1e-6), "metres between the two longitudes, doubles");
            Assert.That(worstGpu0, Is.LessThan(0.01), "metres of single-precision error near longitude 0");
            Assert.That(worstGpu180, Is.LessThan(0.01), "metres of single-precision error near longitude 180");
        }

        // GlobeCommon.hlsl GlobeLens, in floats, then GlobeToUnity.
        private static Vec3d ShaderLens(GlobeLens lens, Vec3d xhD, double hD, double rvD)
        {
            float[] c = F(lens.C), e = F(lens.E), n = F(lens.N), xh = F(xhD);
            float h = (float)hD, rw = (float)Rw, rv = (float)rvD;
            float[] d = { xh[0] - c[0], xh[1] - c[1], xh[2] - c[2] };
            float aw = 2f * MathF.Asin(MathF.Min(1f, 0.5f * Len(d)));
            float s = rw * aw;
            float dc = Dot(d, c);
            float[] t = { d[0] - dc * c[0], d[1] - dc * c[1], d[2] - dc * c[2] };
            float tl = Len(t);
            float dx = tl > 1e-9f ? Dot(t, e) / tl : 0f, dn = tl > 1e-9f ? Dot(t, n) / tl : 0f;
            float av = s / rv, sh = MathF.Sin(0.5f * av), hh = (rv + h) * MathF.Sin(av);
            var rh = new Vec3d(hh * dx, h - 2f * (rv + h) * sh * sh, -hh * dn);
            return GlobeFrame.ToUnity(rh);
        }

        private static float[] F(Vec3d v) => new[] { (float)v.X, (float)v.Y, (float)v.Z };

        private static float Dot(float[] a, float[] b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

        private static float Len(float[] a) => MathF.Sqrt(Dot(a, a));
    }
}
