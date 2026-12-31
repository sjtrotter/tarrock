namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Sky;

    /// <summary>
    /// The physical sky's rules checked directly, not through the fixture (technical.md §Time,
    /// "The sky port"; world.md §Time, "The sun"): the day's and the night's edges, the
    /// overlap of two discs, the world's shadow as a cone, and the eclipse of the sun as the
    /// moon's disc over the sun's. Expected values are worked by hand from the ruled figures.
    /// </summary>
    [TestFixture]
    public sealed class SkyPhysicsTests
    {
        private const double Deg = Math.PI / 180.0;

        [Test]
        public void Prototype_CarriesTheRuledSun()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            Assert.AreEqual(1.449, 2.0 * sky.SunAngularRadius / Deg, 0.0005, "the disc is 1.449 degrees wide");
            Assert.AreEqual(2986.0, sky.SunDistance);
            Assert.AreEqual(34.0, sky.HorizonRefraction / Deg * 60.0, 1e-9, "34 arcminutes of bending at the horizon");
            Assert.AreEqual(37.76, sky.SunRadius, 0.01, "the sun's radius in world radii");
            Assert.AreEqual(-1.2913, sky.DayMinAltitude / Deg, 0.00005, "day while any of the disc shows");
            Assert.AreEqual(-18.0, sky.NightMaxAltitude / Deg, 1e-12);
            Assert.AreEqual(81.2, sky.UmbraLength, 0.05, "the umbra's tip");
        }

        [TestCase(-1.2903, SkyBand.Day)]
        [TestCase(-1.2923, SkyBand.Twilight)]
        [TestCase(-17.999, SkyBand.Twilight)]
        [TestCase(-18.001, SkyBand.Night)]
        [TestCase(0.0, SkyBand.Day)]
        [TestCase(-1.0, SkyBand.Day)]
        [TestCase(-1.5, SkyBand.Twilight)]
        public void Band_TurnsAtTheRuledEdges(double sunAltitudeDegrees, SkyBand expected)
        {
            // The held sun stands over longitude 0 on the equator: on the equator at longitude
            // 90 - h degrees it stands h degrees up.
            SkyDefinition sky = SkyDefinition.Prototype();
            var place = new GlobePlace(0.0, (90.0 - sunAltitudeDegrees) * Deg);
            SkyAnswer a = SkyQuery.At(sky, ReleaseStamps.AllBound, place, 0.75);
            Assert.AreEqual(sunAltitudeDegrees, a.SunAltitude / Deg, 1e-9);
            Assert.AreEqual(expected, a.Band);
        }

        [Test]
        public void CircleOverlap_ApartTouchingContainedAndPartial()
        {
            Assert.AreEqual(0.0, SkyMath.CircleOverlapArea(1.0, 1.0, 2.5), "apart");
            Assert.AreEqual(0.0, SkyMath.CircleOverlapArea(1.0, 1.0, 2.0), "touching");
            Assert.AreEqual(Math.PI, SkyMath.CircleOverlapArea(1.0, 3.0, 1.0), 1e-12, "the small one inside the big one");
            Assert.AreEqual(Math.PI, SkyMath.CircleOverlapArea(3.0, 1.0, 1.0), 1e-12, "either order");
            Assert.AreEqual(Math.PI * 0.25, SkyMath.CircleOverlapArea(1.0, 0.5, 0.2), 1e-12, "annular: the small one wholly inside");
            Assert.AreEqual(Math.PI, SkyMath.CircleOverlapArea(1.0, 1.0, 0.0), 1e-12, "the same circle");

            // Two unit circles a radius apart: 2 pi / 3 - sqrt(3) / 2. And root 2 apart: pi / 2 - 1.
            Assert.AreEqual(2.0 * Math.PI / 3.0 - Math.Sqrt(3.0) / 2.0, SkyMath.CircleOverlapArea(1.0, 1.0, 1.0), 1e-12);
            Assert.AreEqual(Math.PI / 2.0 - 1.0, SkyMath.CircleOverlapArea(1.0, 1.0, Math.Sqrt(2.0)), 1e-12);
            Assert.AreEqual(SkyMath.CircleOverlapArea(0.3, 1.1, 1.0), SkyMath.CircleOverlapArea(1.1, 0.3, 1.0), 1e-15, "symmetric");
        }

        [Test]
        public void Umbra_IsAConeClosingBehindTheWorld()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            Assert.AreEqual(0.918, SkyMath.UmbraRadiusAt(sky, 6.63), 0.001, "0.92 radii wide at 6.63 radii out");
            Assert.AreEqual(0.0, SkyMath.UmbraRadiusAt(sky, sky.UmbraLength), 1e-12, "nothing at the tip");
            Assert.AreEqual(1.0, SkyMath.UmbraRadiusAt(sky, 0.0), 1e-3, "about the world's own width at its centre");
            Assert.Less(SkyMath.UmbraRadiusAt(sky, 10.0), SkyMath.UmbraRadiusAt(sky, 5.0), "narrowing");
        }

        [Test]
        public void MoonShadow_IsTheShareOfTheMoonInsideTheUmbra()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var sun = new Vec3d(0.0, 0.0, 1.0);
            var across = new Vec3d(1.0, 0.0, 0.0);
            double d = sky.BoundMoonDistance;
            Assert.AreEqual(1.0, SkyMath.MoonShadow(sky, -sun * d, sun), "on the axis: wholly in");
            Assert.AreEqual(0.0, SkyMath.MoonShadow(sky, sun * d, sun), "on the sunward side: none");

            // Off the axis by angle b: behind by D cos b, off by D sin b.
            Func<double, double> at = b => SkyMath.MoonShadow(sky, (-sun * Math.Cos(b) + across * Math.Sin(b)) * d, sun);
            double edge = Math.Asin(SkyMath.UmbraRadiusAt(sky, d) / d); // about where the moon's centre meets the umbra's edge
            Assert.AreEqual(1.0, at(edge - 0.06), "just inside, wholly in");
            Assert.AreEqual(0.0, at(edge + 0.06), "just outside, none");
            double half = at(edge);
            Assert.Greater(half, 0.4);
            Assert.Less(half, 0.6);
            Assert.Greater(at(edge - 0.02), half, "deeper in, more of it");
        }

        [Test]
        public void Eclipse_MoonDeadInFrontOfTheSun_CoversItAll()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var sun = new Vec3d(0.0, 0.6, 0.8);
            // At this distance the moon is 4.66 degrees in radius, wider than the sun's 0.72.
            double d = WideDistance(sky);
            Assert.AreEqual(1.0, SkyMath.EclipseCoverage(sky, sun, sun * d));
            Vec3d side = Vec3d.Cross(sun, new Vec3d(1.0, 0.0, 0.0)).Normalized();
            double rm = Math.Asin(sky.MoonRadius / d);
            double inside = rm - sky.SunAngularRadius - 1e-6;
            Assert.AreEqual(1.0, SkyMath.EclipseCoverage(sky, sun, Toward(sun, side, inside) * d), "still wholly covered off-centre");
        }

        [Test]
        public void Eclipse_DiscsJustTouching_HideNothing()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var sun = new Vec3d(0.0, 0.6, 0.8);
            Vec3d side = Vec3d.Cross(sun, new Vec3d(1.0, 0.0, 0.0)).Normalized();
            double d = WideDistance(sky);
            double rm = Math.Asin(sky.MoonRadius / d);
            double touch = rm + sky.SunAngularRadius;
            Assert.AreEqual(0.0, SkyMath.EclipseCoverage(sky, sun, Toward(sun, side, touch + 1e-9) * d));
            Assert.Greater(SkyMath.EclipseCoverage(sky, sun, Toward(sun, side, touch - 1e-4) * d), 0.0, "a hair closer, a sliver hidden");
        }

        [Test]
        public void Eclipse_Partial_MatchesTheHandWorkedOverlap()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var sun = new Vec3d(0.0, 0.6, 0.8);
            Vec3d side = Vec3d.Cross(sun, new Vec3d(1.0, 0.0, 0.0)).Normalized();

            // The moon 4.6604 degrees in radius, its centre 0.3 degrees beyond touching the
            // sun's centre: two circular segments over pi * 0.7246^2, worked separately to 0.2322844.
            double d = WideDistance(sky);
            double rm = Math.Asin(sky.MoonRadius / d);
            Assert.AreEqual(0.2322844402, SkyMath.EclipseCoverage(sky, sun, Toward(sun, side, rm + 0.3 * Deg) * d), 1e-9);

            // Discs of equal size a radius apart: 2/3 - sqrt(3) / (2 pi) of the sun hidden.
            double equal = sky.MoonRadius / Math.Sin(sky.SunAngularRadius);
            Assert.AreEqual(2.0 / 3.0 - Math.Sqrt(3.0) / (2.0 * Math.PI),
                SkyMath.EclipseCoverage(sky, sun, Toward(sun, side, sky.SunAngularRadius) * equal), 1e-9);
        }

        [Test]
        public void Eclipse_Annular_HidesTheMoonsShareOfTheDisc()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var sun = new Vec3d(0.0, 0.6, 0.8);
            Vec3d side = Vec3d.Cross(sun, new Vec3d(1.0, 0.0, 0.0)).Normalized();
            double far = sky.MoonRadius / Math.Sin(0.5 * sky.SunAngularRadius); // the moon half the sun's width
            Assert.AreEqual(0.25, SkyMath.EclipseCoverage(sky, sun, sun * far), 1e-9, "centred: a ring of fire");
            Assert.AreEqual(0.25, SkyMath.EclipseCoverage(sky, sun, Toward(sun, side, 0.3 * sky.SunAngularRadius) * far), 1e-9, "off-centre, still inside");
        }

        [Test]
        public void Eclipse_IsZeroOutsideTheDay()
        {
            // The bound moon over the Mirrormarsh, the turning sun behind it at clock midnight:
            // total there (day, the sun overhead); none at clock noon (night there).
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, null);
            Assert.AreEqual(1.0, SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, 4.0).EclipseCoverage);
            SkyAnswer noon = SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, 4.5);
            Assert.AreEqual(SkyBand.Night, noon.Band);
            Assert.AreEqual(0.0, noon.EclipseCoverage);
        }

        [Test]
        public void Definition_RefusesASunThatCastsNoClosingShadow()
        {
            // A sun no wider than the world: its shadow never closes, so the cone rule has no tip.
            Assert.Throws<ArgumentOutOfRangeException>(() => Make(0.7246 * Deg, 50.0));
            Assert.Throws<ArgumentOutOfRangeException>(() => Make(0.0, 2986.0));
            Assert.DoesNotThrow(() => Make(0.7246 * Deg, 2986.0));
        }

        private static SkyDefinition Make(double sunAngularRadius, double sunDistance) =>
            new SkyDefinition(1.0, 28.0, 8.0 * Deg, 0.0, 0.058574, 0.22, 2.5, 0.0,
                sunAngularRadius, sunDistance, 34.0 / 60.0 * Deg, -18.0 * Deg);

        /// <summary>The distance at which the moon's disc is asin(0.13 / 1.6) = 4.6604 degrees in radius (the hand-worked cases).</summary>
        private static double WideDistance(SkyDefinition sky) => sky.MoonRadius * 1.6 / 0.13;

        private static Vec3d Toward(Vec3d from, Vec3d side, double angle) => from * Math.Cos(angle) + side * Math.Sin(angle);
    }
}
