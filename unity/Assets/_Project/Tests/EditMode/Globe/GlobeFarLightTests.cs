namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;

    /// <summary>
    /// Light from afar as a point (GlobeFarLight): candela over distance squared times the haze's
    /// transmission; the soft disc carries exactly that light whatever the field of view; the
    /// near form and the point share the light as they hand over; a torch across the water
    /// outshines the brightest star, a cottage's windows are a star; the stars give their lux;
    /// and from the orrery's distance thirty torches are under a tenth of the brightest star.
    /// </summary>
    [TestFixture]
    public sealed class GlobeFarLightTests
    {
        private const double Deg = Math.PI / 180.0;

        [Test]
        public void Illuminance_IsCandelaOverDistanceSquared_TimesTheHazesTransmission()
        {
            Assert.AreEqual(6.667e-5, GlobeFarLight.Illuminance(150.0, 1500.0, 1.0), 1e-8, "150 cd at 1.5 km");
            Assert.AreEqual(6.667e-5 * 0.376, GlobeFarLight.Illuminance(150.0, 1500.0, 0.376), 1e-8);
            Assert.AreEqual(GlobeFarLight.Illuminance(400.0, 1000.0, 1.0) / 4.0, GlobeFarLight.Illuminance(400.0, 2000.0, 1.0), 1e-15, "twice as far, a quarter");
        }

        [TestCase(60.0)]
        [TestCase(8.0)]
        public void TheDisc_CarriesTheLightAtTheEye_AtAnyFieldOfView(double fovDegrees)
        {
            const double Game = 1.7e-7; // lux x game units per lux
            double omega = GlobeFarLight.PixelSolidAngle(fovDegrees * Deg, 900);
            double peak = GlobeFarLight.DrawnPeak(Game, omega);

            // Sum the drawn values over the pixels the disc covers (centred on a pixel and off it):
            // each pixel's value times its solid angle, over pi, is the light at the eye.
            foreach (double offset in new[] { 0.0, 0.5, 0.3 })
            {
                double sum = 0.0;
                for (int y = -3; y <= 3; y++)
                {
                    for (int x = -3; x <= 3; x++)
                    {
                        // Each pixel sampled 16 x 16 times (as the profile varies within it).
                        for (int sy = 0; sy < 16; sy++)
                        {
                            for (int sx = 0; sx < 16; sx++)
                            {
                                double px = x + (sx + 0.5) / 16.0 - 0.5 - offset, py = y + (sy + 0.5) / 16.0 - 0.5;
                                sum += peak * GlobeFarLight.Profile(Math.Sqrt(px * px + py * py)) / 256.0;
                            }
                        }
                    }
                }

                Assert.AreEqual(Game, sum * omega / Math.PI, Game * 0.01, "the light at the eye, offset " + offset);
            }

            Assert.That(2.0 * GlobeFarLight.FootprintRadiusPixels, Is.InRange(1.5, 2.5 + 1e-9), "a few pixels across, the same at any lens");
        }

        [Test]
        public void TheNearFormAndThePoint_ShareTheLight_AsTheyHandOver()
        {
            for (double px = 0.5; px < 6.0; px += 0.1)
            {
                double point = GlobeFarLight.PointWeight(px, 1.0);
                double card = GlobeNoise.SmoothStep(GlobeFarLight.CardFadeEndPixels, GlobeFarLight.CardFadeStartPixels, px);
                Assert.AreEqual(1.0, point + card, 1e-12, "the two always add up to the whole, at " + px + " px");
            }

            Assert.AreEqual(1.0, GlobeFarLight.PointWeight(1.5, 1.0), 1e-12, "under 2 px: only the point");
            Assert.AreEqual(0.0, GlobeFarLight.PointWeight(4.0, 1.0), 1e-12, "over 3.5 px: only the card");
        }

        [Test]
        public void AcrossTheWater_ATorchOutshinesTheBrightestStar_ACottagesWindowsAreAStar_AndTheOrreryShowsNothing()
        {
            double transmission = Math.Exp(-3.912 / 6000.0 * 1500.0);
            double torch = GlobeFarLight.Illuminance(GlobeFire.Candela(GlobeFireKind.TorchPost), 1500.0, transmission);
            double campfire = GlobeFarLight.Illuminance(GlobeFire.Candela(GlobeFireKind.Campfire), 1500.0, transmission);
            double windows = GlobeFarLight.Illuminance(GlobeFarLight.BuildingCandela(GlobeAsset.Cottage), 1500.0, transmission);
            Assert.Greater(torch, 2.0 * GlobeFarLight.BrightestStarLux, "a torch at 1.5 km, through the haze, outshines the brightest star");
            Assert.Greater(campfire, torch);
            Assert.That(windows / GlobeFarLight.BrightestStarLux, Is.InRange(0.03, 1.0), "a cottage's windows: a star, not the brightest");

            // Thirty torches from six walked radii (72 km): under a tenth of the brightest star.
            double orrery = GlobeFarLight.Illuminance(30.0 * GlobeFire.Candela(GlobeFireKind.TorchPost), 6.0 * 12000.0, 1.0);
            Assert.Less(orrery, 0.1 * GlobeFarLight.BrightestStarLux);
        }

        [Test]
        public void TheStars_GiveTheirLuxAtTheEye()
        {
            const double K = 0.0056;
            foreach (double size in new[] { 0.0009, 0.0015, 0.0021 })
            {
                double peak = GlobeFarLight.StarPeak(GlobeFarLight.BrightestStarLux, K, size);

                // Integrate the drawn star over the sky: value x solid angle, over pi and k, is lux.
                const int N = 4000;
                double sum = 0.0;
                for (int i = 0; i < N; i++)
                {
                    double r = (i + 0.5) / N * size;
                    sum += peak * GlobeFarLight.StarShape(r / size) * 2.0 * Math.PI * r * (size / N);
                }

                Assert.AreEqual(GlobeFarLight.BrightestStarLux, sum / (Math.PI * K), GlobeFarLight.BrightestStarLux * 0.002, "size " + size);
            }
        }
    }
}
