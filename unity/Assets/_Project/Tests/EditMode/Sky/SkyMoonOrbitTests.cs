namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using NUnit.Framework;
    using Tarrock.Sky;

    /// <summary>
    /// The moon the physics gives (world.md §Time, "The moon"; technical.md §Time, "The sky
    /// port"), checked directly: its numbers derived from the world's gravity, the bound moon's
    /// distance and what follows from it (the red hour, the red moon through the year), the
    /// free moon's ellipse against Kepler's laws, the sun's slow turning of it, and the
    /// eclipses that follow. These are checks of the physics, not values forced into it:
    /// expected figures are worked from the formulas by hand.
    /// </summary>
    [TestFixture]
    public sealed class SkyMoonOrbitTests
    {
        private const double Deg = Math.PI / 180.0;
        private const double Minute = 1.0 / 1440.0;

        [Test]
        public void Prototype_DerivesTheMoonFromTheWorldsGravity()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            Assert.AreEqual(84.35, sky.SurfaceOrbitDays * 1440.0, 0.01, "a surface orbit of 84.35 minutes: the Earth's density");
            Assert.AreEqual(28.0 / 29.0, sky.SiderealTurnDays, 1e-15, "the world's turn among the stars, both let go");
            Assert.AreEqual(6.4769, sky.BoundMoonDistance, 5e-5, "the synchronous distance: (0.965517 / 0.058574)^(2/3)");
            Assert.AreEqual(12.21, sky.MoonSemiMajorAxis, 0.005, "(2.5 / 0.058574)^(2/3)");
            Assert.AreEqual(0.4697, sky.MoonEccentricity, 1e-4, "1 - 6.4769 / 12.213");
            Assert.AreEqual(17.95, sky.MoonFarDistance, 0.005, "a (1 + e)");
            Assert.AreEqual(8.0 * Deg, sky.MoonOrbitTilt, 1e-15, "it lies in the world's equator");
            Assert.AreEqual(-0.02243, sky.MoonNodeRate, 1e-5, "the node creeps back");
            Assert.AreEqual(280.1, 2.0 * Math.PI / -sky.MoonNodeRate, 0.1, "one turn of the node, days");
            Assert.AreEqual(0.01327, sky.MoonPerigeeRate, 1e-5, "the perigee creeps on");
            Assert.AreEqual(473.6, 2.0 * Math.PI / sky.MoonPerigeeRate, 0.1, "one turn of the perigee, days");
            Assert.AreEqual(42.39, sky.HillRadius, 0.01, "the world's Hill radius");
            Assert.AreEqual(20.75, sky.MoonFarLimit, 0.01, "as far as the sun lets a moon stay");
            Assert.Less(sky.MoonFarDistance, sky.MoonFarLimit);
            Assert.Greater(sky.BoundMoonDistance, SkyDefinition.MoonBreakUpDistance);
        }

        [Test]
        public void MassRatio_IsKeplersLawForBothOrbits()
        {
            // Kepler: P^2 = 4 pi^2 r^3 / (G M). The surface orbit round the world (r = 1) and the
            // world's year round the sun (r = D) give m / M = (year / P0)^2 / D^3.
            SkyDefinition sky = SkyDefinition.Prototype();
            double fourPiSquaredOverG = 1.0; // cancels
            double worldMass = fourPiSquaredOverG * 1.0 / (sky.SurfaceOrbitDays * sky.SurfaceOrbitDays);
            double sunMass = fourPiSquaredOverG * Math.Pow(sky.SunDistance, 3.0) / (sky.YearLengthDays * sky.YearLengthDays);
            Assert.AreEqual(worldMass / sunMass, sky.WorldToSunMassRatio, 1e-18);
            Assert.AreEqual(sky.SunDistance * Math.Pow(worldMass / sunMass / 3.0, 1.0 / 3.0), sky.HillRadius, 1e-9);
        }

        [Test]
        public void MoonRadius_FirstEclipseIsTotalAtTheNoonlandsHeart()
        {
            // The rule for the moon's size (SkyDefinition.Prototype): the people at the
            // Noonlands' heart see the sun go out the first time the free moon passes it.
            SkyDefinition sky = SkyDefinition.Prototype();
            Assert.AreEqual(0.29, sky.MoonRadius, 0.0);
            Assert.GreaterOrEqual(FirstEclipsePeak(sky), 0.999, "total at 0.29");
        }

        [Test]
        public void MoonRadius_AHundredthLess_LeavesTheFirstEclipsePartial()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            double peak = FirstEclipsePeak(Make(sky.SurfaceOrbitDays, sky.MoonRadius - 0.01, sky.MoonMonthDays));
            Assert.Less(peak, 0.999, "0.28 leaves a sliver");
            Assert.AreEqual(0.9975, peak, 5e-4, "99.75% hidden");
        }

        [Test]
        public void Definition_RefusesAMoonThePhysicsDoesNotAllow()
        {
            Assert.DoesNotThrow(() => Make(0.058574, 0.29, 2.5));
            Assert.DoesNotThrow(() => Make(0.058574, 0.29, 2.6));
            Assert.Throws<ArgumentOutOfRangeException>(() => Make(0.058574, 0.29, 3.0), "the far point past where the sun lets it stay");
            Assert.Throws<ArgumentOutOfRangeException>(() => Make(0.058574, 0.29, 0.9), "a month shorter than the world's turn");
            Assert.Throws<ArgumentOutOfRangeException>(() => Make(0.2, 0.22, 2.5), "a light world: the bound moon inside the break-up distance");
            Assert.Throws<ArgumentOutOfRangeException>(() => Make(0.058574, 5.6, 2.5), "a moon that does not clear the world");
            Assert.Throws<ArgumentOutOfRangeException>(() => Make(0.0, 0.22, 2.5));
        }

        [TestCase("S")]
        [TestCase("D")]
        [TestCase("M")]
        [TestCase("SM")]
        [TestCase("MS")]
        [TestCase("DM")]
        [TestCase("MD")]
        [TestCase("SDM")]
        [TestCase("SMD")]
        [TestCase("DSM")]
        [TestCase("DMS")]
        [TestCase("MSD")]
        [TestCase("MDS")]
        public void FreeMoon_StartsWhereTheBoundMoonHangs(string order)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            ReleaseStamps stamps = SkyTestPlaces.InOrder(order);
            if (!stamps.Moon.HasValue)
            {
                Assert.AreEqual(sky.BoundMoonDistance, SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, 20.0).MoonDistance);
                return;
            }

            double t = stamps.Moon.Value;
            Vec3d bound = SkyMath.BoundMoonPosition(sky);
            SkyAnswer at = SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, t);
            Assert.Less(SkyTestPlaces.Distance(bound, at.MoonCentre), 1e-12, order + ": the free moon starts where it hung");
            Assert.AreEqual(sky.BoundMoonDistance, at.MoonDistance, 1e-12, order + ": at perigee");
            SkyAnswer before = SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, t - 1e-9);
            Assert.AreEqual(bound, before.MoonCentre, order + ": bound just before");
        }

        [Test]
        public void BoundMoon_SunTurningYearHeld_TheRedHour()
        {
            // The umbra is 0.920 radii wide at 6.477 radii; the bound moon (0.29 radii) crosses
            // it at 2 pi 6.477 radii a day: partly in for 2 (0.920 + 0.29) / 40.70 days (86
            // minutes), wholly in for 2 (0.920 - 0.29) / 40.70 (45 minutes).
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, null);
            Assert.AreEqual(0.920, SkyMath.UmbraRadiusAt(sky, sky.BoundMoonDistance), 0.001);
            double step = 0.1 * Minute;
            double partly = 0.0, wholly = 0.0, red = 0.0;
            for (double t = 3.0; t < 4.0; t += step)
            {
                double shadow = SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, t).MoonShadow;
                partly += shadow > 0.0 ? step : 0.0;
                wholly += shadow >= 1.0 ? step : 0.0;
                red += shadow > 0.5 ? step : 0.0;
            }

            Assert.AreEqual(86.0, partly / Minute, 3.0, "partly in the umbra, minutes");
            Assert.AreEqual(45.0, wholly / Minute, 3.0, "wholly in, minutes");
            Assert.AreEqual(2.0 * 0.920 / (2.0 * Math.PI * sky.BoundMoonDistance) * 1440.0, red / Minute, 1.0, "red, minutes");
        }

        [Test]
        public void BoundMoon_SunHeldDeathTurning_NoSeasonCarriesItOut()
        {
            // At the solstices the shadow's axis is 8 degrees off the equator: 6.477 sin 8 =
            // 0.901 radii off the moon's centre, inside the umbra's 0.921 there. This is the
            // other half of the rule for the moon's size: 0.29 radii keeps 0.509 of it in.
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(null, SkyTestPlaces.DeathSlot, null);
            double least = double.PositiveInfinity;
            for (double t = SkyTestPlaces.DeathSlot; t <= SkyTestPlaces.DeathSlot + sky.YearLengthDays; t += 0.001)
            {
                least = Math.Min(least, SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, t).MoonShadow);
            }

            Assert.Greater(least, 0.5, "red at every instant of the year");
            Assert.Less(least, 0.6, "but only just, at the solstices");
        }

        [Test]
        public void MoonReleasedFirst_FirstPassesTheSunHalfAMonthOn_AtTheFarPoint()
        {
            // Let go at the Mirrormarsh's midnight, at perigee opposite the held sun, the moon
            // reaches the sun's side half a month on, at apogee. Without the sun's turning of
            // its orbit (the node on the sun at the release) the two centres would meet over
            // the Noonlands; the node's creep back in those 1.25 days (0.028 radians) lifts the
            // orbit 0.23 degrees off the sun there, and the moon (0.98 degrees in radius from
            // the heart) is wide enough to cover the sun all the same.
            SkyDefinition sky = SkyDefinition.Prototype();
            double stamp = SkyTestPlaces.MoonSlot;
            var stamps = new ReleaseStamps(null, null, stamp);
            double best = 0.0, closest = double.PositiveInfinity, closestT = stamp;
            for (double t = stamp; t < stamp + sky.MoonMonthDays; t += 0.2 * Minute)
            {
                SkyAnswer a = SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, t);
                best = Math.Max(best, a.EclipseCoverage);
                Vec3d toMoon = (a.MoonCentre - SkyTestPlaces.Noonlands.Up).Normalized();
                double apart = Math.Acos(SkyMath.Clamp1(Vec3d.Dot(toMoon, a.SunDirection)));
                if (apart < closest)
                {
                    closest = apart;
                    closestT = t;
                }
            }

            Assert.AreEqual(stamp + 0.5 * sky.MoonMonthDays, closestT, 0.05, "half a month on");
            Assert.AreEqual(sky.MoonFarDistance, SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, closestT).MoonDistance, 0.01, "at the far point");
            Assert.AreEqual(0.23, closest / Deg, 0.01, "the centres the node's creep apart");
            Assert.AreEqual(1.0, best, "total all the same");

            // Without the turning: the moon's centre dead on the sun's at apogee: total.
            MoonOrbit still = SkyMath.BuildMoonOrbit(sky, stamps, stamp).WithoutTurning();
            SunState held = SkyMath.SunAt(sky, null, null, stamp);
            Vec3d up = SkyTestPlaces.Noonlands.Up;
            double apogee = stamp + 0.5 * sky.MoonMonthDays;
            Vec3d moon = SkyMath.MoonFreeAt(sky, still, apogee, held);
            Assert.AreEqual(1.0, SkyMath.EclipseCoverage(sky, held.Sun, moon - up), "total without the turning");
        }

        [Test]
        public void MoonReleasedFirst_EclipsesComeInRunsAsTheNodeTurns()
        {
            // The node lies on the held sun at the release, so the first laps eclipse it over
            // the Noonlands (the first total, then three partial), less each lap as the node
            // creeps away; then none until the other
            // node comes round to the sun, half the node's turn later (about 140 days, less the
            // run's own half-width).
            SkyDefinition sky = SkyDefinition.Prototype();
            double stamp = SkyTestPlaces.MoonSlot;
            var stamps = new ReleaseStamps(null, null, stamp);
            var runs = new List<double>();
            bool inside = false;
            double next = double.NaN;
            for (double t = stamp; t < stamp + 160.0; t += 1.0 * Minute)
            {
                double c = SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, t).EclipseCoverage;
                if (c > 0.0 && !inside)
                {
                    if (t - stamp < 20.0)
                    {
                        runs.Add(0.0);
                    }
                    else if (double.IsNaN(next))
                    {
                        next = t - stamp;
                    }
                }

                if (c > 0.0 && t - stamp < 20.0)
                {
                    runs[runs.Count - 1] = Math.Max(runs[runs.Count - 1], c);
                }

                inside = c > 0.0;
            }

            Assert.AreEqual(4, runs.Count, "four laps in a row: " + string.Join(", ", runs));
            Assert.AreEqual(1.0, runs[0], "the first total");
            Assert.Greater(runs[0], runs[1]);
            Assert.Greater(runs[1], runs[2]);
            Assert.Greater(runs[2], runs[3]);
            Assert.Less(runs[1], 0.999, "the rest partial");
            Assert.Greater(next, 120.0, "the next run waits for the other node");
            Assert.Less(next, 140.0, "the next run waits for the other node");
        }

        [Test]
        public void FreeMoon_KeplersLaws_WithTheTurningHeld()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            double stamp = SkyTestPlaces.MoonSlot;
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, SkyTestPlaces.DeathSlot, stamp);
            MoonOrbit orbit = SkyMath.BuildMoonOrbit(sky, stamps, stamp).WithoutTurning();
            double a = sky.MoonSemiMajorAxis, e = sky.MoonEccentricity, period = sky.MoonMonthDays;
            double arealExpected = 2.0 * Math.PI / period * a * a * Math.Sqrt(1.0 - e * e);
            Vec3d perigee = orbit.Perigee;
            double near = double.PositiveInfinity, far = 0.0;
            double arealLow = double.PositiveInfinity, arealHigh = 0.0;
            const double H = 1e-5;
            for (double t = stamp; t < stamp + period; t += 0.001)
            {
                Vec3d p = SkyMath.MoonInertialAt(orbit, t);
                double r = p.Length;
                near = Math.Min(near, r);
                far = Math.Max(far, r);

                // Kepler's first law: an ellipse with the world at a focus.
                double theta = Math.Atan2(Vec3d.Dot(Vec3d.Cross(perigee, p), Vec3d.UnitY), Vec3d.Dot(perigee, p));
                Assert.AreEqual(a * (1.0 - e * e) / (1.0 + e * Math.Cos(theta)), r, 1e-9, "an ellipse at " + t);
                Assert.AreEqual(0.0, p.Y, 1e-12, "in the world's equator");

                // The third: the same place a month on, among the stars.
                Assert.Less(SkyTestPlaces.Distance(p, SkyMath.MoonInertialAt(orbit, t + period)), 1e-9, "a lap is a month");

                // The second: r^2 dtheta/dt = |r x v| is the same everywhere; prograde (about +Y).
                Vec3d v = (SkyMath.MoonInertialAt(orbit, t + H) - SkyMath.MoonInertialAt(orbit, t - H)) * (0.5 / H);
                Vec3d areal = Vec3d.Cross(p, v);
                Assert.Greater(areal.Y, 0.0, "prograde");
                arealLow = Math.Min(arealLow, areal.Length);
                arealHigh = Math.Max(arealHigh, areal.Length);
            }

            Assert.AreEqual(sky.BoundMoonDistance, SkyMath.MoonInertialAt(orbit, stamp).Length, 1e-12, "nearest at the release");
            Assert.AreEqual(sky.MoonFarDistance, SkyMath.MoonInertialAt(orbit, stamp + 0.5 * period).Length, 1e-9, "farthest half a month on");
            Assert.AreEqual(6.477, near, 5e-4);
            Assert.AreEqual(17.95, far, 5e-3);
            Assert.Less((arealHigh - arealLow) / arealLow, 1e-6, "equal areas in equal times");
            Assert.AreEqual(arealExpected, arealLow, 1e-6 * arealExpected, "n a^2 sqrt(1 - e^2)");
        }

        [Test]
        public void SunsPull_TurnsTheNodeBackAndThePerigeeOn()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            double stamp = SkyTestPlaces.MoonSlot;
            var stamps = new ReleaseStamps(null, null, stamp);
            MoonOrbit orbit = SkyMath.BuildMoonOrbit(sky, stamps, stamp);
            Vec3d pole = SkyMath.EclipticPole(sky);
            Vec3d equinox = new Vec3d(0.0, 0.0, 1.0);
            Vec3d quarter = Vec3d.Cross(pole, equinox);

            // Measured from the orbit itself: its plane (position across velocity) and its
            // perigee (where it is a whole number of months on).
            double Longitude(Vec3d v) => Math.Atan2(Vec3d.Dot(v, quarter), Vec3d.Dot(v, equinox));
            Vec3d Normal(double t)
            {
                Vec3d v = SkyMath.MoonInertialAt(orbit, t + 1e-5) - SkyMath.MoonInertialAt(orbit, t - 1e-5);
                return Vec3d.Cross(SkyMath.MoonInertialAt(orbit, t), v).Normalized();
            }

            double NodeLongitude(double t) => Longitude(Vec3d.Cross(pole, Normal(t)));

            // The plane the moon moves in at any instant is the equator of the release turned
            // about the ecliptic's pole by the node's rate times the time since.
            double days = 40.0 * sky.MoonMonthDays;
            for (double t = stamp + days; t < stamp + days + sky.MoonMonthDays; t += 0.01)
            {
                Vec3d plane = Vec3d.UnitY.RotateAbout(pole, sky.MoonNodeRate * (t - stamp));
                Vec3d p = SkyMath.MoonInertialAt(orbit, t);
                Assert.AreEqual(0.0, Vec3d.Dot(p, plane) / p.Length, 1e-12, "in the turned plane at " + t);
            }

            // Measured from the motion (the plane's own slow turn tilts the measured normal by
            // up to 0.003 radians, so the node is measured to 0.03).
            Vec3d late = Normal(stamp + days);
            Assert.AreEqual(sky.Tilt, Math.Acos(Vec3d.Dot(late, pole)), 5e-3, "the tilt to the ecliptic stays the world's");
            Assert.AreEqual(sky.MoonNodeRate * days, Wrap(NodeLongitude(stamp + days) - NodeLongitude(stamp)), 0.03, "the node, back");
            double perigeeTurn = Wrap(Longitude(SkyMath.MoonInertialAt(orbit, stamp + days)) - Longitude(SkyMath.MoonInertialAt(orbit, stamp)));
            Assert.AreEqual(sky.MoonPerigeeRate * days, perigeeTurn, 0.01, "the perigee, on");
            Assert.AreEqual(sky.BoundMoonDistance, SkyMath.MoonInertialAt(orbit, stamp + days).Length, 1e-9, "still at perigee each month");
        }

        /// <summary>
        /// The greatest share of the held sun the free moon hides from the Noonlands' heart in its
        /// first month, the Moon released alone: a scan every 0.2 minutes, then every 0.002
        /// minutes about the best.
        /// </summary>
        private static double FirstEclipsePeak(SkyDefinition sky)
        {
            double stamp = SkyTestPlaces.MoonSlot;
            var stamps = new ReleaseStamps(null, null, stamp);
            double best = 0.0, bestT = stamp;
            for (double t = stamp; t < stamp + sky.MoonMonthDays; t += 0.2 * Minute)
            {
                double c = SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, t).EclipseCoverage;
                if (c > best)
                {
                    best = c;
                    bestT = t;
                }
            }

            double centre = bestT;
            for (double t = centre - 0.2 * Minute; t <= centre + 0.2 * Minute; t += 0.002 * Minute)
            {
                best = Math.Max(best, SkyQuery.At(sky, stamps, SkyTestPlaces.Noonlands, t).EclipseCoverage);
            }

            return best;
        }

        private static double Wrap(double angle) => Math.Atan2(Math.Sin(angle), Math.Cos(angle));

        private static SkyDefinition Make(double surfaceOrbitDays, double moonRadius, double moonMonthDays) =>
            new SkyDefinition(1.0, 28.0, 8.0 * Deg, 0.0, surfaceOrbitDays, moonRadius, moonMonthDays, 0.0,
                0.7246 * Deg, 2986.0, 34.0 / 60.0 * Deg, -18.0 * Deg);
    }
}
