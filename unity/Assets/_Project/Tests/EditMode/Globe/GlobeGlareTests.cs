namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;

    /// <summary>
    /// The eye's glare (GlobeGlare): the CIE disability-glare law, 10 E / theta^2 past 1 degree,
    /// the general function's 10 E / theta^3 core inside it, flat inside 0.1 degree; drawn out to
    /// where it falls to 2% of the adapted level; gone by day by the arithmetic alone; veils add.
    /// </summary>
    [TestFixture]
    public sealed class GlobeGlareTests
    {
        [Test]
        public void Veil_IsTheCieLaw_AndItsCoreJoinsItAtOneDegree()
        {
            const double E = 4.0e-4;
            Assert.AreEqual(10.0 * E / 25.0, GlobeGlare.VeilLuminance(E, 5.0), 1e-15, "Stiles-Holladay at 5 degrees");
            Assert.AreEqual(10.0 * E / 0.125, GlobeGlare.VeilLuminance(E, 0.5), 1e-12, "the 1/theta^3 core at half a degree");
            Assert.AreEqual(GlobeGlare.VeilLuminance(E, 1.0 - 1e-9), GlobeGlare.VeilLuminance(E, 1.0 + 1e-9), 1e-9, "the two meet at 1 degree");
            Assert.AreEqual(GlobeGlare.VeilLuminance(E, 0.1), GlobeGlare.VeilLuminance(E, 0.01), 1e-15, "flat inside 0.1 degree");
            Assert.AreEqual(2.0 * GlobeGlare.VeilLuminance(E, 3.0), GlobeGlare.VeilLuminance(2.0 * E, 3.0), 1e-15, "veils add: twice the light, twice the veil");
        }

        [TestCase(0.06, 1.1)]
        [TestCase(4.0e-4, 1.1)]
        [TestCase(2.5e-5, 8.2)]
        [TestCase(0.06, 8.2)]
        public void Radius_IsWhereTheVeilFallsToTwoPercentOfTheAdaptedLevel(double lux, double level)
        {
            double r = GlobeGlare.LawRadiusDegrees(lux, level);
            double threshold = GlobeGlare.VisibleShare * GlobeGlare.AdaptedLuminance(level);
            if (r == 0.0)
            {
                Assert.Less(GlobeGlare.VeilLuminance(lux, 0.0), threshold, "no veil drawn only when even its flat middle is under the share");
                return;
            }

            Assert.AreEqual(threshold, GlobeGlare.VeilLuminance(lux, r), threshold * 1e-9);
        }

        [Test]
        public void ByDay_TheVeilIsGone_ByTheArithmeticAlone_AndTheBrightestStarsIsNegligible()
        {
            double torch50 = GlobeFarLight.Illuminance(150.0, 50.0, 1.0);
            Assert.Greater(GlobeGlare.RadiusDegrees(torch50, 1.1), 3.0, "a torch at 50 m under the far moon: a veil of several degrees");
            Assert.Less(GlobeGlare.LawRadiusDegrees(torch50, 30000.0), GlobeGlare.MinDrawnDegrees, "by day the law's veil stays under the source's own spot");
            Assert.AreEqual(0.0, GlobeGlare.RadiusDegrees(torch50, 30000.0), "by day: nothing drawn");
            Assert.AreEqual(0.0, GlobeGlare.RadiusDegrees(GlobeFarLight.Illuminance(150.0, 1500.0, 0.38), 400.0), "at dusk, a far torch: nothing");

            // The brightest star under the far moon: at 1 degree its veil is under a thousandth of the adapted level.
            Assert.Less(GlobeGlare.VeilLuminance(GlobeFarLight.BrightestStarLux, 1.0), 0.001 * GlobeGlare.AdaptedLuminance(1.1));
        }
    }
}
