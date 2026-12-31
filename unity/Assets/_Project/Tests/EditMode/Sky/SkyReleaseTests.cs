namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Sky;

    /// <summary>
    /// The three offices' releases (world.md §Time, "three offices, three motions"):
    /// every order and every bound/free combination, and no jump in the sky at a release
    /// (technical.md §The sky and the world underneath, "Test surfaces").
    /// </summary>
    [TestFixture]
    public sealed class SkyReleaseTests
    {
        [TestCase("SDM")]
        [TestCase("SMD")]
        [TestCase("DSM")]
        [TestCase("DMS")]
        [TestCase("MSD")]
        [TestCase("MDS")]
        public void SunAndMoon_DoNotJumpAtAnyRelease(string order)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            ReleaseStamps stamps = SkyTestPlaces.InOrder(order);
            const double Epsilon = 1e-9;
            foreach (double stamp in new[] { stamps.Sun.Value, stamps.Death.Value, stamps.Moon.Value })
            {
                foreach (GlobePlace place in SkyTestPlaces.Spread)
                {
                    SkyAnswer before = SkyQuery.At(sky, stamps, place, stamp - Epsilon);
                    SkyAnswer at = SkyQuery.At(sky, stamps, place, stamp);
                    SkyAnswer after = SkyQuery.At(sky, stamps, place, stamp + Epsilon);
                    Assert.Less(SkyTestPlaces.Distance(before.SunDirection, at.SunDirection), 1e-7, order + " sun at " + stamp);
                    Assert.Less(SkyTestPlaces.Distance(at.SunDirection, after.SunDirection), 1e-7, order + " sun at " + stamp);
                    Assert.Less(SkyTestPlaces.Distance(before.MoonDirection, at.MoonDirection), 1e-7, order + " moon at " + stamp);
                    Assert.Less(SkyTestPlaces.Distance(at.MoonDirection, after.MoonDirection), 1e-7, order + " moon at " + stamp);
                    Assert.Less(Math.Abs(before.MoonShadow - after.MoonShadow), 1e-6, order + " shadow at " + stamp);
                    Assert.Less(SkyTestPlaces.AngleGap(before.SpinAngle, after.SpinAngle), 1e-7, order + " spin at " + stamp);
                }
            }
        }

        [TestCase("SDM")]
        [TestCase("SMD")]
        [TestCase("DSM")]
        [TestCase("DMS")]
        [TestCase("MSD")]
        [TestCase("MDS")]
        public void EachOrder_LetsGoOneMotionAtEachStamp(string order)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            ReleaseStamps stamps = SkyTestPlaces.InOrder(order);
            double[] slots = { 2.5, 6.5, 11.5 };
            bool sun = false, death = false, moon = false;
            AssertMotions(sky, stamps, 0.4, sun, death, moon, order + " before any release");
            for (int i = 0; i < 3; i++)
            {
                switch (order[i])
                {
                    case 'S': sun = true; break;
                    case 'D': death = true; break;
                    default: moon = true; break;
                }

                double after = slots[i] + 0.05;
                AssertMotions(sky, stamps, after, sun, death, moon, order + " after release " + (i + 1));
            }
        }

        [TestCase(false, false, false)]
        [TestCase(true, false, false)]
        [TestCase(false, true, false)]
        [TestCase(false, false, true)]
        [TestCase(true, true, false)]
        [TestCase(true, false, true)]
        [TestCase(false, true, true)]
        [TestCase(true, true, true)]
        public void EachCombination_MovesExactlyItsFreedMotions(bool sun, bool death, bool moon)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(
                sun ? SkyTestPlaces.SunSlot : (double?)null,
                death ? SkyTestPlaces.DeathSlot : (double?)null,
                moon ? SkyTestPlaces.MoonSlot : (double?)null);
            AssertMotions(sky, stamps, 20.0, sun, death, moon, "combination " + sun + death + moon);
        }

        [TestCase(false)]
        [TestCase(true)]
        public void HeldSunAndBoundMoon_TheMoonHangsRedOverTheMirrormarsh(bool death)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(null, death ? SkyTestPlaces.DeathSlot : (double?)null, null);
            for (double t = 0.0; t < 30.0; t += 0.37)
            {
                SkyAnswer a = SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, t);
                Assert.IsTrue(a.IsMoonRed, "red moon at " + t);
                Assert.AreEqual(MoonPhase.Full, a.MoonPhase);
                Assert.AreEqual(Math.PI / 2.0, a.MoonAltitude, 1e-12, "the bound moon stands overhead");
            }
        }

        [TestCase(false)]
        [TestCase(true)]
        public void SunTurnedMoonBound_RedHourAtClockNoon(bool death)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, death ? SkyTestPlaces.DeathSlot : (double?)null, null);
            for (int day = 3; day < 40; day++)
            {
                Assert.IsTrue(SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, day + 0.5).IsMoonRed, "red at clock noon, day " + day);
                Assert.IsFalse(SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, day + 0.0).IsMoonRed, "shining at clock midnight, day " + day);
                Assert.IsFalse(SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, day + 0.25).IsMoonRed, "shining at dawn, day " + day);
            }
        }

        [Test]
        public void SunTurnedMoonBoundYearHeld_TotalEclipseOverTheMirrormarshAtClockMidnight()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, null);
            for (int day = 3; day < 10; day++)
            {
                Assert.AreEqual(1.0, SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, day).EclipseCoverage, "day " + day);
                Assert.AreEqual(0.0, SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, day + 0.5).EclipseCoverage);
                Assert.AreEqual(0.0, SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, day + 0.5).EclipseCoverage);
                Assert.AreEqual(SkyBand.Day, SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, day).Band);
            }
        }

        [Test]
        public void MoonFreedFirst_SometimesEclipsesTheHeldSunOverTheNoonlands()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(null, null, SkyTestPlaces.MoonSlot);
            int eclipsedSteps = 0;
            for (double t = SkyTestPlaces.MoonSlot; t < SkyTestPlaces.MoonSlot + 48.0; t += 0.01)
            {
                if (SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, t).EclipseCoverage > 0.0)
                {
                    eclipsedSteps++;
                }
            }

            Assert.Greater(eclipsedSteps, 0, "the free moon crosses the frozen sun in some cycles");
            Assert.AreEqual(0.0, SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, SkyTestPlaces.MoonSlot + 4.0).EclipseCoverage, "an eclipse is local");
        }

        [Test]
        public void MoonReleasedAtTheMirrormarshMidnight_StartsInTheShadowAndSlidesOut()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, SkyTestPlaces.MoonSlot);
            // It leaves the shadow by its own motion round the world, not by the ground's
            // turning: let go at perigee, it outruns the turning world and the shadow (about
            // 7.9 radians a day at first against a shadow all but fixed among the stars), so
            // it slides out within the hour, about half an hour after the release.
            Func<double, double> shadow = dt => SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, SkyTestPlaces.MoonSlot + dt).MoonShadow;
            Assert.AreEqual(1.0, shadow(0.0), "at the release");
            Assert.AreEqual(1.0, shadow(0.01), "still wholly in a quarter-hour on");
            Assert.Greater(shadow(0.018), 0.0, "sliding out");
            Assert.Less(shadow(0.018), 1.0, "sliding out");
            Assert.AreEqual(0.0, shadow(0.03), "out within three quarters of an hour");
            Assert.IsFalse(SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, SkyTestPlaces.MoonSlot + 1.0).IsMoonRed, "out of the shadow");
        }

        private static void AssertMotions(SkyDefinition sky, ReleaseStamps stamps, double t, bool sun, bool death, bool moon, string label)
        {
            GlobePlace place = SkyTestPlaces.Degrees(30.0, 45.0);
            SkyAnswer now = SkyQuery.At(sky, stamps, place, t);
            SkyAnswer soon = SkyQuery.At(sky, stamps, place, t + 0.2);
            double sunLongitudeNow = Math.Atan2(now.SunDirection.X, now.SunDirection.Z);
            double sunLongitudeSoon = Math.Atan2(soon.SunDirection.X, soon.SunDirection.Z);

            if (sun)
            {
                Assert.Greater(Math.Abs(sunLongitudeSoon - sunLongitudeNow), 0.5, label + ": the sun turns");
            }
            else
            {
                Assert.AreEqual(0.0, sunLongitudeNow, 0.0, label + ": the sun stands over the Noonlands");
                Assert.AreEqual(0.0, sunLongitudeSoon, 0.0, label + ": the sun stands over the Noonlands");
            }

            if (death)
            {
                Assert.AreNotEqual(Season.None, now.Season, label + ": the year turns");
                Assert.AreNotEqual(now.SunDirection.Y, soon.SunDirection.Y, label + ": the sun's height drifts with the year");
            }
            else
            {
                Assert.AreEqual(Season.None, now.Season, label + ": no seasons");
                Assert.AreEqual(0.0, now.SunDirection.Y, 0.0, label + ": held at the equinox");
            }

            Vec3d bound = new Vec3d(Math.Sin(Math.PI), 0.0, Math.Cos(Math.PI));
            if (moon)
            {
                Assert.Greater(SkyTestPlaces.Distance(now.MoonDirection, soon.MoonDirection), 1e-3, label + ": the moon keeps its own orbit");
            }
            else
            {
                Assert.AreEqual(bound, now.MoonDirection, label + ": the bound moon hangs over the Mirrormarsh");
                Assert.AreEqual(bound, soon.MoonDirection, label + ": the bound moon hangs over the Mirrormarsh");
            }
        }
    }
}
