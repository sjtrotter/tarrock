namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// The lens (technical.md §The walked globe and the lens): it keeps each point's geodesic
    /// distance, bearing and height from the camera's ground point, and it is the identity when
    /// R_v = R_w.
    /// </summary>
    [TestFixture]
    public sealed class GlobeLensTests
    {
        private const double Rw = 12000.0;
        private const double Rv = 1000000.0;

        [Test]
        public void Lens_KeepsDistanceBearingAndHeight()
        {
            var rng = new Random(11);
            for (int c = 0; c < 20; c++)
            {
                GlobePose cam = RandomPose(rng);
                var lens = new GlobeLens(cam.Position, cam.Heading, Rw, Rv);
                for (int i = 0; i < 200; i++)
                {
                    double bearing = rng.NextDouble() * 2.0 * Math.PI;
                    double s = 0.5 + rng.NextDouble() * 20000.0;
                    double h = -50.0 + rng.NextDouble() * 900.0;
                    Vec3d xh = GlobeGeodesy.Step(cam.Position, cam.Turned(bearing).Heading, s / Rw).Normalized();

                    double walked = Rw * GlobeGeodesy.Angle(cam.Position, xh);
                    double walkedBearing = Wrap(GlobeGeodesy.BearingOf(cam.Position, GlobeGeodesy.Towards(cam.Position, xh))
                                                - GlobeGeodesy.BearingOf(cam.Position, cam.Heading));

                    LensPoint p = lens.Apply(xh, h);
                    Vec3d fromCentre = p.Local + new Vec3d(0.0, Rv, 0.0); // the drawn globe's centre is Rv below the ground point
                    double drawnHeight = fromCentre.Length - Rv;
                    double drawnDistance = Rv * Math.Atan2(Math.Sqrt(p.Local.X * p.Local.X + p.Local.Z * p.Local.Z), fromCentre.Y);
                    double drawnBearing = Wrap(Math.Atan2(p.Local.X, -p.Local.Z));

                    Assert.That(p.Distance, Is.EqualTo(walked).Within(1e-6), "the lens reports the walked distance");
                    Assert.That(drawnHeight, Is.EqualTo(h).Within(1e-4), "height kept");
                    Assert.That(drawnDistance, Is.EqualTo(walked).Within(1e-4), "geodesic distance kept");
                    Assert.That(AngleDiff(drawnBearing, walkedBearing), Is.LessThan(1e-9), "bearing kept");
                }
            }
        }

        [Test]
        public void Lens_IsTheIdentity_WhenTheDrawnRadiusIsTheWalkedRadius()
        {
            var rng = new Random(12);
            for (int c = 0; c < 20; c++)
            {
                GlobePose cam = RandomPose(rng);
                var lens = new GlobeLens(cam.Position, cam.Heading, Rw, Rw);
                for (int i = 0; i < 200; i++)
                {
                    Vec3d xh = GlobeGeodesy.Step(cam.Position, cam.Turned(rng.NextDouble() * 6.3).Heading, rng.NextDouble() * 2.5).Normalized();
                    double h = rng.NextDouble() * 900.0;
                    Vec3d truth = lens.ToLocal(xh * (Rw + h) - cam.Position * Rw);
                    Vec3d drawn = lens.Apply(xh, h).Local;
                    Assert.That((drawn - truth).Length, Is.LessThan(1e-6), "R_v = R_w draws the true curve");
                }
            }
        }

        [Test]
        public void HorizonDip_IsTheDrawnGlobes()
        {
            // An eye 1.7 m up: the drawn horizon dips acos(R / (R + 1.7)) below level.
            Assert.That(GlobeLens.HorizonDip(Rv, 1.7) / GlobeGeodesy.Degrees, Is.EqualTo(0.1057).Within(1e-3));
            Assert.That(GlobeLens.HorizonDip(Rw, 1.7) / GlobeGeodesy.Degrees, Is.EqualTo(0.9645).Within(1e-3));
        }

        internal static GlobePose RandomPose(Random rng)
        {
            double lat = (rng.NextDouble() * 2.0 - 1.0) * 85.0;
            double lon = (rng.NextDouble() * 2.0 - 1.0) * 180.0;
            return GlobePose.AtLatLon(lat, lon, rng.NextDouble() * 360.0);
        }

        private static double Wrap(double a)
        {
            a %= 2.0 * Math.PI;
            return a < 0.0 ? a + 2.0 * Math.PI : a;
        }

        private static double AngleDiff(double a, double b)
        {
            double d = Math.Abs(Wrap(a) - Wrap(b));
            return Math.Min(d, 2.0 * Math.PI - d);
        }
    }
}
