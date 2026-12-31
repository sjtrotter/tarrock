namespace Tarrock.Tests.EditMode
{
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// The sky as a light (GlobeSkyLight): the moon's light goes with its apparent area, 1 at
    /// its mean distance; the sun's glint goes with the share of its disc still showing.
    /// </summary>
    [TestFixture]
    public sealed class GlobeSkyLightTests
    {
        [Test]
        public void MoonLight_GoesWithTheMoonsApparentArea()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(null, null, SkyTestPlaces.MoonSlot);
            SkyAnswer near = SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, SkyTestPlaces.MoonSlot);
            SkyAnswer far = SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, SkyTestPlaces.MoonSlot + 0.5 * sky.MoonMonthDays);
            double nearK = GlobeSkyLight.MoonBrightness(sky, near);
            double farK = GlobeSkyLight.MoonBrightness(sky, far);
            Assert.AreEqual(7.68, nearK / farK, 0.01, "(17.95 / 6.477)^2");
            Assert.AreEqual(3.556, nearK, 0.001, "the near (and the bound) moon: (12.21 / 6.477)^2");

            SkyAnswer bound = SkyQuery.At(sky, ReleaseStamps.AllBound, SkyTestPlaces.Mirrormarsh, 1.0);
            Assert.AreEqual(nearK, GlobeSkyLight.MoonBrightness(sky, bound), 1e-12, "bound, it hangs at the nearest distance");

            // The colour is the old one times phase times brightness: at the mean distance, the old one.
            Vec3d light = GlobeSkyLight.MoonLight(far, sky);
            double expected = GlobeSkyLight.LitFraction(far) * farK * (1.0 - far.MoonShadow);
            Assert.AreEqual(GlobeSkyLight.FullMoon.Y * expected + GlobeSkyLight.RedMoon.Y * GlobeSkyLight.LitFraction(far) * farK * far.MoonShadow, light.Y, 1e-12);
        }

        [Test]
        public void SunGlint_FallsToNothingAtTotality()
        {
            // The bound moon over the Mirrormarsh at its noon (clock midnight): total.
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, null);
            SkyAnswer total = SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, 4.0);
            Assert.AreEqual(1.0, total.EclipseCoverage);
            Assert.AreEqual(0.0, GlobeSkyLight.SunShown(total), "no disc, no glint");
            Assert.AreEqual(GlobeSkyLight.TotalityLight, GlobeSkyLight.SunScale(total), 1e-12, "the daylight keeps its floor");
        }
    }
}
