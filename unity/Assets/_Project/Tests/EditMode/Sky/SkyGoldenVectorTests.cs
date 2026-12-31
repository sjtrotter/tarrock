namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using System.Text;
    using NUnit.Framework;
    using Tarrock.Sky;

    /// <summary>
    /// The C# sky matches the reference implementation's golden vectors
    /// (technical.md §The sky and the world underneath, "Golden test vectors";
    /// tools/sky-vectors/generate.mjs). Continuous values within the fixture's tolerance
    /// (1e-9: the port repeats the reference's arithmetic, so only libm's last-bit
    /// differences remain); discrete values exactly, except within that tolerance of a
    /// boundary, where a last-bit difference may legitimately fall either side. The band,
    /// the moon's shadow, the eclipse, the moon's distance, the free moon's elliptical orbit and
    /// its tide are the physical sky's rules (world.md §Time, "The moon"; technical.md §Time,
    /// "The sky port"), which the generator writes independently of this port.
    /// </summary>
    [TestFixture]
    public sealed class SkyGoldenVectorTests
    {
        private const double Tau = Math.PI * 2.0;

        [Test]
        public void FixtureConstants_MatchThePrototypeSky()
        {
            SkyVectorFixture fixture = SkyVectorFixture.Load();
            SkyDefinition sky = SkyDefinition.Prototype();
            Dictionary<string, double> c = fixture.Constants;
            Assert.AreEqual(c["dayLengthDays"], sky.DayLengthDays);
            Assert.AreEqual(c["yearLengthDays"], sky.YearLengthDays);
            Assert.AreEqual(c["tiltRadians"], sky.Tilt, 1e-15);
            Assert.AreEqual(c["yearStartAngle"], sky.YearStartAngle);
            Assert.AreEqual(c["surfaceOrbitDays"], sky.SurfaceOrbitDays);
            Assert.AreEqual(c["moonRadius"], sky.MoonRadius);
            Assert.AreEqual(c["moonMonthDays"], sky.MoonMonthDays);
            Assert.AreEqual(c["boundMoonOffsetRadians"], sky.BoundMoonOffset);
            Assert.AreEqual(c["siderealTurnDays"], sky.SiderealTurnDays, 1e-15);
            Assert.AreEqual(c["boundMoonDistance"], sky.BoundMoonDistance, 1e-12);
            Assert.AreEqual(c["moonSemiMajorAxis"], sky.MoonSemiMajorAxis, 1e-12);
            Assert.AreEqual(c["moonEccentricity"], sky.MoonEccentricity, 1e-14);
            Assert.AreEqual(c["moonFarDistance"], sky.MoonFarDistance, 1e-12);
            Assert.AreEqual(c["moonNodeRate"], sky.MoonNodeRate, 1e-15);
            Assert.AreEqual(c["moonPerigeeRate"], sky.MoonPerigeeRate, 1e-15);
            Assert.AreEqual(c["hillRadius"], sky.HillRadius, 1e-10);
            Assert.AreEqual(c["sunAngularRadiusRadians"], sky.SunAngularRadius, 1e-15);
            Assert.AreEqual(c["sunDistance"], sky.SunDistance);
            Assert.AreEqual(c["horizonRefractionRadians"], sky.HorizonRefraction, 1e-15);
            Assert.AreEqual(c["sunRadius"], sky.SunRadius, 1e-12);
            Assert.AreEqual(c["umbraLength"], sky.UmbraLength, 1e-10);
            Assert.AreEqual(c["dayMinAltitudeRadians"], sky.DayMinAltitude, 1e-15);
            Assert.AreEqual(c["nightMaxAltitudeRadians"], sky.NightMaxAltitude, 1e-15);
        }

        [Test]
        public void Fixture_CoversEveryCombinationOrderAndLatitude()
        {
            SkyVectorFixture f = SkyVectorFixture.Load();
            var combinations = new HashSet<int>();
            var fullOrders = new HashSet<string>();
            var latitudes = new HashSet<double>();
            int iSun = f.Column("stampSun"), iDeath = f.Column("stampDeath"), iMoon = f.Column("stampMoon");
            int iLat = f.Column("latitude");
            foreach (double?[] row in f.Rows)
            {
                combinations.Add((row[iSun].HasValue ? 1 : 0) | (row[iDeath].HasValue ? 2 : 0) | (row[iMoon].HasValue ? 4 : 0));
                if (row[iSun].HasValue && row[iDeath].HasValue && row[iMoon].HasValue)
                {
                    fullOrders.Add(OrderOf(row[iSun].Value, row[iDeath].Value, row[iMoon].Value));
                }

                latitudes.Add(Math.Round(row[iLat].Value * 180.0 / Math.PI, 6));
            }

            Assert.AreEqual(8, combinations.Count, "bound/free combinations");
            Assert.AreEqual(6, fullOrders.Count, "release orders");
            foreach (double lat in new[] { 90.0, -90.0, 0.0, 30.0, -30.0, 60.0, -60.0 })
            {
                Assert.IsTrue(latitudes.Contains(lat), "latitude " + lat);
            }
        }

        [Test]
        public void Fixture_ExercisesThePhysicalRules()
        {
            SkyVectorFixture f = SkyVectorFixture.Load();
            double dayEdge = f.Constants["dayMinAltitudeRadians"];
            double twoDegrees = 2.0 * Math.PI / 180.0;
            double month = f.Constants["moonMonthDays"];
            double near = f.Constants["boundMoonDistance"];
            double far = f.Constants["moonFarDistance"];
            int partial = 0, total = 0, shadowed = 0, above = 0, below = 0, released = 0, nearest = 0, farthest = 0;
            foreach (double?[] row in f.Rows)
            {
                double? moonStamp = row[f.Column("stampMoon")];
                double distance = row[f.Column("derived:moonDistance")].Value;
                if (moonStamp.HasValue && row[f.Column("instant")].Value >= moonStamp.Value)
                {
                    double laps = (row[f.Column("instant")].Value - moonStamp.Value) / month;
                    released += laps == 0.0 ? 1 : 0;
                    nearest += laps > 0.5 && Math.Abs(distance - near) < 0.01 ? 1 : 0;
                    farthest += Math.Abs(distance - far) < 0.01 ? 1 : 0;
                }

                double cover = row[f.Column("derived:eclipseCoverage")].Value;
                double shadow = row[f.Column("derived:moonShadow")].Value;
                double alt = row[f.Column("derived:sunAltitude")].Value;
                partial += cover > 0.0 && cover < 1.0 ? 1 : 0;
                total += cover == 1.0 ? 1 : 0;
                shadowed += shadow > 0.0 && shadow < 1.0 ? 1 : 0;
                above += alt >= dayEdge && alt < dayEdge + twoDegrees ? 1 : 0;
                below += alt < dayEdge && alt > dayEdge - twoDegrees ? 1 : 0;
            }

            Assert.GreaterOrEqual(partial, 10, "partial eclipses of the sun");
            Assert.GreaterOrEqual(total, 5, "total eclipses of the sun");
            Assert.GreaterOrEqual(shadowed, 10, "the moon partly in the umbra");
            Assert.GreaterOrEqual(above, 10, "the sun just above the day's edge");
            Assert.GreaterOrEqual(below, 10, "the sun just below the day's edge");
            Assert.GreaterOrEqual(released, 100, "the free moon at its release instant");
            Assert.GreaterOrEqual(nearest, 100, "the free moon at its nearest point, laps on");
            Assert.GreaterOrEqual(farthest, 100, "the free moon at its farthest point");
        }

        [Test]
        public void EveryVector_MatchesTheReference()
        {
            SkyVectorFixture f = SkyVectorFixture.Load();
            SkyDefinition sky = SkyDefinition.Prototype();
            double tol = f.Tolerance;
            double sunAmplitude = f.Constants["tideSunAmplitude"];
            double moonAmplitude = f.Constants["tideMoonAmplitude"];
            var failures = new StringBuilder();
            int failed = 0;
            int checkedValues = 0;

            foreach (double?[] row in f.Rows)
            {
                var stamps = new ReleaseStamps(row[f.Column("stampSun")], row[f.Column("stampDeath")], row[f.Column("stampMoon")]);
                var place = new GlobePlace(row[f.Column("latitude")].Value, row[f.Column("longitude")].Value);
                double t = row[f.Column("instant")].Value;
                SkyAnswer a = SkyQuery.At(sky, stamps, place, t);
                double tide = TideQuery.LevelAt(sky, stamps, place, t, sunAmplitude, moonAmplitude);
                string where = "sun " + row[f.Column("stampSun")] + " death " + row[f.Column("stampDeath")] + " moon " +
                    row[f.Column("stampMoon")] + " lat " + place.Latitude + " lon " + place.Longitude + " t " + t;

                void Near(string column, double actual)
                {
                    checkedValues++;
                    double expected = row[f.Column(column)].Value;
                    if (!(Math.Abs(actual - expected) <= tol))
                    {
                        Fail(column, expected, actual);
                    }
                }

                void Angle(string column, double actual)
                {
                    checkedValues++;
                    double expected = row[f.Column(column)].Value;
                    if (!(SkyTestPlaces.AngleGap(actual, expected) <= tol))
                    {
                        Fail(column, expected, actual);
                    }
                }

                void Exact(string column, double actual, double boundaryDistance)
                {
                    checkedValues++;
                    double expected = row[f.Column(column)].Value;
                    if (actual != expected && boundaryDistance > tol)
                    {
                        Fail(column, expected, actual);
                    }
                }

                void Fail(string column, double expected, double actual)
                {
                    failed++;
                    if (failed <= 12)
                    {
                        failures.AppendLine(column + ": expected " + expected.ToString("R") + " got " + actual.ToString("R") + " at " + where);
                    }
                }

                Near("sunX", a.SunDirection.X);
                Near("sunY", a.SunDirection.Y);
                Near("sunZ", a.SunDirection.Z);
                Exact("season", (int)a.Season, SeasonBoundaryDistance(sky, stamps, t));
                Near("moonX", a.MoonDirection.X);
                Near("moonY", a.MoonDirection.Y);
                Near("moonZ", a.MoonDirection.Z);
                Near("derived:moonShadow", a.MoonShadow);
                double phaseEighths = a.MoonPhaseAngle / Tau * 8.0;
                Exact("moonPhase", (int)a.MoonPhase, Math.Abs(phaseEighths - Math.Floor(phaseEighths) - 0.5));
                Near("tide", tide);
                Angle("derived:sunAltitude", a.SunAltitude);
                if (Math.Cos(a.SunAltitude) > 1e-6)
                {
                    Angle("derived:sunAzimuth", a.SunAzimuth);
                }

                double bandDistance = Math.Min(Math.Abs(a.SunAltitude - sky.DayMinAltitude), Math.Abs(a.SunAltitude - sky.NightMaxAltitude));
                Exact("derived:band", (int)a.Band, bandDistance);
                Angle("derived:moonAltitude", a.MoonAltitude);
                if (Math.Cos(a.MoonAltitude) > 1e-6)
                {
                    Angle("derived:moonAzimuth", a.MoonAzimuth);
                }

                // The phase angle runs past new as waxing (east of the sun) or waning: with the
                // moon on the sun's meridian (at a release from where it hung over the Mirrormarsh)
                // that side is a last-bit tie, and either answer stands.
                double east = a.SunDirection.Z * a.MoonDirection.X - a.SunDirection.X * a.MoonDirection.Z;
                if (Math.Abs(east) <= tol && SkyTestPlaces.AngleGap(Tau - a.MoonPhaseAngle, row[f.Column("derived:moonPhaseAngle")].Value) <= tol)
                {
                    checkedValues++;
                }
                else
                {
                    Angle("derived:moonPhaseAngle", a.MoonPhaseAngle);
                }
                Exact("derived:moonRed", a.IsMoonRed ? 1 : 0, Math.Abs(a.MoonShadow - 0.5));
                // Coverage is continuous; only at the day's edge does it step (to 0 outside the day).
                if (bandDistance > tol)
                {
                    Near("derived:eclipseCoverage", a.EclipseCoverage);
                }
                Near("spinAngle", a.SpinAngle);
                Near("derived:moonDistance", a.MoonDistance);
            }

            Assert.AreEqual(0, failed, failed + " of " + checkedValues + " values differ:\n" + failures);
            Assert.Greater(f.Rows.Count, 1000);
        }

        private static string OrderOf(double sun, double death, double moon)
        {
            var bodies = new List<KeyValuePair<double, char>>
            {
                new KeyValuePair<double, char>(sun, 'S'),
                new KeyValuePair<double, char>(death, 'D'),
                new KeyValuePair<double, char>(moon, 'M')
            };
            bodies.Sort((x, y) => x.Key.CompareTo(y.Key));
            return new string(new[] { bodies[0].Value, bodies[1].Value, bodies[2].Value });
        }

        private static double SeasonBoundaryDistance(SkyDefinition sky, ReleaseStamps stamps, double t)
        {
            if (!stamps.Death.HasValue)
            {
                return double.PositiveInfinity;
            }

            double seasons = (t - stamps.Death.Value) / sky.SeasonLengthDays;
            return Math.Min(Math.Abs(seasons - Math.Round(seasons)), Math.Abs(t - stamps.Death.Value));
        }
    }
}
