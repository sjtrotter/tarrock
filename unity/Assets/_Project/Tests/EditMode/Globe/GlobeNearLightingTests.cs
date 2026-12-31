namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using UnityEngine;

    /// <summary>
    /// The near field's Unity lights (GlobeNearLighting, GlobeShadowReach, GlobeDrawnPose) and
    /// the night's adaptation (GlobeSkyLight): which body is the main light, that the light's
    /// direction in the drawn frame is the sky's, that the engine's lights are the sky's own
    /// linear terms (one light model, nothing fitted), that a moonlit night stays night, which out-of-view
    /// casters are kept, and that a stock object stood rigidly sits where the lens shaders draw it.
    /// </summary>
    [TestFixture]
    public sealed class GlobeNearLightingTests
    {
        private const double Rw = 12000.0;
        private const double Rv = 1000000.0;
        private const double Deg = Math.PI / 180.0;

        [Test]
        public void MainBody_IsWhicheverLightsLevelGroundMore()
        {
            Assert.AreEqual(GlobeLightBody.Sun, GlobeNearLighting.MainBody(0.5, 0.2));
            Assert.AreEqual(GlobeLightBody.Moon, GlobeNearLighting.MainBody(0.0, 0.2));
            Assert.AreEqual(GlobeLightBody.Moon, GlobeNearLighting.MainBody(0.01, 0.2), "a sun just below the horizon gives the moon the shadows");
            Assert.AreEqual(GlobeLightBody.Sun, GlobeNearLighting.MainBody(0.0, 0.0), "no light at all: the sun, and it casts nothing");
        }

        [Test]
        public void MainBody_TheSunByDayTheMoonOnAMoonlitNightNeitherOnANewMoonNight()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(0.5, 0.5, 0.5);
            GlobePlace place = SkyTestPlaces.Degrees(20.0, -60.0);
            bool day = false, moonlit = false, dark = false;
            for (double t = 1.0; t < 60.0 && !(day && moonlit && dark); t += 0.01)
            {
                SkyAnswer a = SkyQuery.At(sky, stamps, place, t);
                GlobeNearLighting l = At(place, a, sky);
                if (a.SunAltitude > 25.0 * Deg && a.EclipseCoverage == 0.0)
                {
                    Assert.AreEqual(GlobeLightBody.Sun, l.Main, "by day the sun casts");
                    day = true;
                }
                else if (a.SunAltitude < -12.0 * Deg && a.MoonAltitude > 20.0 * Deg && GlobeSkyLight.LitFraction(a) > 0.5 && a.MoonShadow < 0.1)
                {
                    Assert.AreEqual(GlobeLightBody.Moon, l.Main, "under the moon the moon casts");
                    Assert.Greater(l.MoonOnGround, 0.0);
                    moonlit = true;
                }
                else if (a.SunAltitude < -12.0 * Deg && (a.MoonAltitude < -5.0 * Deg || GlobeSkyLight.LitFraction(a) < 0.001))
                {
                    Assert.AreEqual(0.0, l.SunOnGround, 1e-12);
                    Assert.AreEqual(0.0, l.MoonOnGround, 1e-6, "no moon up: nothing casts");
                    dark = true;
                }
            }

            Assert.IsTrue(day && moonlit && dark, "the sixty days hold a day, a moonlit night and a dark one");
        }

        [Test]
        public void Directions_InTheDrawnFrame_AreTheSkysAtTheCamerasPlace()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(0.5, 0.5, 0.5);
            foreach (GlobePlace place in SkyTestPlaces.Spread)
            {
                if (Math.Abs(place.Latitude) > 80.0 * Deg)
                {
                    continue; // no north to face at a pole
                }

                for (double t = 3.0; t < 9.0; t += 0.37)
                {
                    SkyAnswer a = SkyQuery.At(sky, stamps, place, t);
                    var lens = new GlobeLens(place.Up, GlobeGeodesy.NorthAt(place.Up), Rw, Rv);
                    GlobeNearLighting l = GlobeNearLighting.At(lens, a, sky);
                    Assert.AreEqual(a.SunAltitude, Math.Asin(l.SunDirection.Y), 1e-9, "the sun's altitude");
                    Assert.AreEqual(a.MoonAltitude, Math.Asin(l.MoonDirection.Y), 1e-9, "the moon's altitude, seen from the place");

                    // Facing north, the drawn frame's x is east and z north: the azimuth is atan2(x, z).
                    double azimuth = Math.Atan2(l.SunDirection.X, l.SunDirection.Z);
                    Assert.AreEqual(0.0, Math.IEEERemainder(azimuth - a.SunAzimuth, 2.0 * Math.PI), 1e-6, "the sun's azimuth");
                }
            }
        }

        [Test]
        public void OneLightModel_TheEnginesLightsAreTheSkysLinearTerms_NothingFittedOrExposed()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(0.5, 0.5, 0.5);
            GlobePlace place = SkyTestPlaces.Degrees(20.0, -60.0);
            for (double t = 1.0; t < 6.0; t += 0.13)
            {
                SkyAnswer a = SkyQuery.At(sky, stamps, place, t);
                GlobeNearLighting l = At(place, a, sky);
                double se = Vec3d.Dot(place.Up, a.SunDirection);
                double scale = GlobeSkyLight.SunScale(a);
                double ms = GlobeSkyLight.MoonSine(place.Up, a);
                Vec3d moon = GlobeSkyLight.MoonLightLinear(a, sky, ms);
                AssertNear(GlobeSkyLight.SunLight(se, scale), l.SunLinear, "the sun");
                AssertNear(moon, l.MoonLinear, "the moon");
                AssertNear(GlobeSkyLight.AmbientUp(se, scale) + moon * 0.3, l.AmbientUpLinear, "the sky above");
                AssertNear(GlobeSkyLight.AmbientDown(se, scale), l.AmbientDownLinear, "the sky below");

                // Level ground under the engine's lights (its trilight's top, the sun and moon by their
                // sines) is the shaders' level light: the same figure the eye adapts to.
                Vec3d engineLevel = l.AmbientUpLinear + l.SunLinear * Math.Max(se, 0.0) + l.MoonLinear * Math.Max(ms, 0.0);
                AssertNear(GlobeSkyLight.LevelLight(place.Up, a, sky, scale), engineLevel, "level ground");
            }
        }

        [Test]
        public void NightAdaptation_KeepsMoonlitNightsNight_TheNearMoonBrighterThanTheFar()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(null, null, SkyTestPlaces.MoonSlot);
            GlobePlace marsh = SkyTestPlaces.Mirrormarsh;
            SkyAnswer near = SkyQuery.At(sky, stamps, marsh, SkyTestPlaces.MoonSlot);
            SkyAnswer far = SkyQuery.At(sky, stamps, marsh, SkyTestPlaces.MoonSlot + 0.5 * sky.MoonMonthDays);

            // Level light from the moon alone at the near and far distance (full, overhead), with the starlight floor.
            Vec3d floor = GlobeSkyLight.ToLinear(GlobeSkyLight.StarlightFloor);
            Vec3d nearLight = floor + GlobeSkyLight.ToLinear(GlobeSkyLight.FullMoon * GlobeSkyLight.MoonBrightness(sky, near)) * 1.3;
            Vec3d farLight = floor + GlobeSkyLight.ToLinear(GlobeSkyLight.FullMoon * GlobeSkyLight.MoonBrightness(sky, far)) * 1.3;
            double nearShown = Shown(nearLight, 1.0);
            double farShown = Shown(farLight, 1.0);
            Vec3d reference = GlobeSkyLight.ToLinear(new Vec3d(1, 1, 1) * GlobeSkyLight.ReferenceKey);
            double dayShown = Shown(reference, 0.0);
            Assert.AreEqual(GlobeSkyLight.ReferenceKey, dayShown, 1e-9, "the reference day shows as it is");
            Assert.Greater(nearShown, 1.6 * farShown, "the near moon's night shows clearly brighter than the far moon's");
            Assert.Less(nearShown, 0.5 * dayShown, "the near moon's night shows at most half as bright as the reference day");
            Assert.Greater(farShown, 0.1 * dayShown, "the far moon's night still shows the ground");

            // The day's adaptation alone would make the near moon's night a dull day.
            double oldNear = GlobeSkyLight.ToDisplay(GlobeSkyLight.Luminance(nearLight) * GlobeSkyLight.Exposure(nearLight));
            Assert.Greater(oldNear, 0.75 * dayShown, "(the day's adaptation alone made the near moon's night a dull day)");

            // By day nothing changes.
            Vec3d noon = GlobeSkyLight.ToLinear(new Vec3d(1.1, 1.1, 1.0));
            Assert.AreEqual(GlobeSkyLight.Exposure(noon), GlobeSkyLight.Exposure(noon, 0.0), 1e-12);
            Assert.AreEqual(0.0, GlobeSkyLight.NightWeight(0.2), 1e-12, "a day moon's share does not touch the eye");
            Assert.AreEqual(1.0, GlobeSkyLight.NightWeight(0.95), 1e-12);
        }

        [Test]
        public void NightShare_IsNoneAtNoonAndAllAtMidnight()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            SkyAnswer noon = SkyQuery.At(sky, ReleaseStamps.AllBound, SkyTestPlaces.Noonlands, 1.0);
            SkyAnswer midnight = SkyQuery.At(sky, ReleaseStamps.AllBound, SkyTestPlaces.Mirrormarsh, 1.0);
            Assert.Less(GlobeSkyLight.NightShare(SkyTestPlaces.Noonlands.Up, noon, sky, GlobeSkyLight.SunScale(noon)), 0.2);
            Assert.AreEqual(1.0, GlobeSkyLight.NightShare(SkyTestPlaces.Mirrormarsh.Up, midnight, sky, GlobeSkyLight.SunScale(midnight)), 1e-9);
        }

        [Test]
        public void ShadowReach_KeepsACasterBehindTheCameraOnlyWhenItsShadowFallsIntoView()
        {
            // The camera at the origin, 1.7 m up, looking north (+z); a 10 m tree 20 m behind it.
            ViewFrustum view = ViewFrustum.Perspective(new Vec3d(0, 1.7, 0), new Vec3d(0, 0, 1), new Vec3d(0, 1, 0), 60.0 * Deg, 16.0 / 9.0, 0.2, 100000.0);
            var tree = new Vec3d(0, 5, -20);
            Assert.IsFalse(view.IntersectsSphere(tree, 6.0), "the tree is out of view");

            double sine = Math.Sin(20.0 * Deg), cos = Math.Cos(20.0 * Deg);
            var sunBehind = new GlobeShadowReach(new Vec3d(0, sine, -cos), sine, 150.0);
            var sunAhead = new GlobeShadowReach(new Vec3d(0, sine, cos), sine, 150.0);
            Assert.IsTrue(sunBehind.Reaches(view, tree, 6.0, 10.0, 17.0), "the sun behind throws its shadow ahead, into view");
            Assert.IsFalse(sunAhead.Reaches(view, tree, 6.0, 10.0, 17.0), "the sun ahead throws it further behind");
            Assert.IsFalse(sunBehind.Reaches(view, tree, 6.0, 10.0, 170.0), "past the shadow distance nothing is kept");
            Assert.IsFalse(default(GlobeShadowReach).Reaches(view, tree, 6.0, 10.0, 17.0), "no shadows: nothing kept");

            Assert.AreEqual(10.0 / sine, sunBehind.Sweep(10.0).Length, 1e-9);
            var lowSun = new GlobeShadowReach(new Vec3d(0, 0.01, -1).Normalized(), 0.01, 150.0);
            Assert.AreEqual(150.0, lowSun.Sweep(10.0).Length, 1e-9, "a low sun's shadow is bounded by the shadow distance");
        }

        [Test]
        public void DrawnPose_AStockObjectStoodRigidly_SitsWhereTheLensShadersDrawIt()
        {
            Vec3d camera = GlobeGeodesy.FromLatLon(29.0 * Deg, -66.6 * Deg);
            Vec3d heading = GlobeGeodesy.NorthAt(camera);
            var lens = new GlobeLens(camera, heading, Rw, Rv);
            Vec3d bearing = GlobeGeodesy.BearingVector(camera, 35.0 * Deg);
            foreach (double metres in new[] { 5.0, 100.0, 500.0, 1500.0 })
            {
                Vec3d place = GlobeGeodesy.Step(camera, bearing, metres / Rw).Normalized();
                Vec3d north = GlobeGeodesy.NorthAt(place);
                var pose = new GlobeDrawnPose(lens, place, north, 3.0);

                // A cottage's corners (about 10 by 7 by 9 m), turned 30 degrees.
                double worst = 0.0;
                for (int i = 0; i < 8; i++)
                {
                    var local = new Vec3d((i & 1) == 0 ? -5.0 : 5.0, (i & 2) == 0 ? -0.3 : 6.7, (i & 4) == 0 ? -4.5 : 4.5).RotateAbout(Vec3d.UnitY, 30.0 * Deg);
                    worst = Math.Max(worst, (pose.Rigid(local) - GlobeDrawnPose.Stood(lens, place, north, 3.0, local)).Length);
                }

                // The lens shaders stand a model rigid on the walked globe's tangent plane, whose
                // verticals spread by 1 / R_w (12 km); drawn rigid, they stay parallel. A few
                // millimetres over a cottage, growing about a centimetre a kilometre with the
                // lens's own stretch: always far under a pixel (6 mm at 5 m, 1.9 m at 1,500 m).
                Assert.Less(worst, 0.008 + 1e-5 * metres, "rigid and bent agree at " + metres + " m");
            }

            // Unity's LookRotation(north, up) turns the model's +x to the drawn east (no mirror).
            Vec3d p = GlobeGeodesy.Step(camera, bearing, 40.0 / Rw).Normalized();
            var at = new GlobeDrawnPose(lens, p, GlobeGeodesy.NorthAt(p), 0.0);
            Quaternion q = Quaternion.LookRotation(V(at.North), V(at.Up));
            Assert.Greater(Vector3.Dot(q * Vector3.right, V(at.East)), 0.9999f);
        }

        private static GlobeNearLighting At(GlobePlace place, in SkyAnswer a, SkyDefinition sky)
        {
            var lens = new GlobeLens(place.Up, GlobeGeodesy.NorthAt(place.Up), Rw, Rv);
            return GlobeNearLighting.At(lens, a, sky);
        }

        // What level ground under linear light shows as, in display terms, after the eye.
        private static double Shown(Vec3d light, double nightWeight) =>
            GlobeSkyLight.ToDisplay(GlobeSkyLight.Luminance(light) * GlobeSkyLight.Exposure(light, nightWeight));

        private static void AssertNear(Vec3d expected, Vec3d actual, string what)
        {
            Assert.AreEqual(expected.X, actual.X, 1e-12, what + " (r)");
            Assert.AreEqual(expected.Y, actual.Y, 1e-12, what + " (g)");
            Assert.AreEqual(expected.Z, actual.Z, 1e-12, what + " (b)");
        }

        private static Vector3 V(Vec3d v) => new Vector3((float)v.X, (float)v.Y, (float)v.Z);
    }
}
