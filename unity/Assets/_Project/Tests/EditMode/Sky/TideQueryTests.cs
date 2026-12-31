namespace Tarrock.Tests.EditMode
{
    using NUnit.Framework;
    using Tarrock.Sky;

    /// <summary>
    /// Tides follow the physics (world.md §Time, Tides): a body raises a tide only while it
    /// moves against the ground. The golden vectors check the levels themselves.
    /// </summary>
    [TestFixture]
    public sealed class TideQueryTests
    {
        private const double Sun = 0.46;
        private const double Moon = 1.0;

        [TestCase(false)]
        [TestCase(true)]
        public void SunAndMoonBothHeld_NoTides(bool death)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(null, death ? SkyTestPlaces.DeathSlot : (double?)null, null);
            foreach (GlobePlace shore in SkyTestPlaces.Spread)
            {
                for (double t = 0.0; t < 20.0; t += 0.7)
                {
                    Assert.AreEqual(0.0, TideQuery.LevelAt(sky, stamps, shore, t, Sun, Moon));
                }
            }
        }

        [Test]
        public void SunTurnedMoonBound_ASmallSunTideTwiceADay()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, null);
            GlobePlace shore = SkyTestPlaces.Degrees(20.0, 10.0);
            bool any = false;
            for (double t = 4.0; t < 5.0; t += 0.03)
            {
                double level = TideQuery.LevelAt(sky, stamps, shore, t, Sun, Moon);
                Assert.AreEqual(level, TideQuery.LevelAt(sky, stamps, shore, t + 0.5, Sun, Moon), 1e-9, "twice a clock day");
                Assert.LessOrEqual(System.Math.Abs(level), 1.5 * Sun, "no bigger than the sun's amplitude allows");
                any |= System.Math.Abs(level) > 0.05;
            }

            Assert.IsTrue(any, "the sun raises a tide");
            Assert.AreEqual(0.0, TideQuery.LevelAt(sky, stamps, shore, 4.2, Sun, 0.0) - TideQuery.LevelAt(sky, stamps, shore, 4.2, Sun, Moon), 0.0, "the bound moon adds nothing");
        }

        [Test]
        public void MoonLetGoFirst_SlowTides()
        {
            // The moon circles a still world on its ellipse: its pull peaks at perigee, where it
            // sweeps past, so high water comes as a pair close together once a lap (every 2.5
            // days), not twice a clock day.
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(null, null, SkyTestPlaces.MoonSlot);
            GlobePlace shore = SkyTestPlaces.Degrees(10.0, 60.0);
            double start = SkyTestPlaces.MoonSlot + 1.0;
            var highs = new System.Collections.Generic.List<double>();
            double a = TideQuery.LevelAt(sky, stamps, shore, start, Sun, Moon);
            double b = TideQuery.LevelAt(sky, stamps, shore, start + 0.01, Sun, Moon);
            for (double t = start + 0.02; t < start + 10.0; t += 0.01)
            {
                double c = TideQuery.LevelAt(sky, stamps, shore, t, Sun, Moon);
                if (b > a && b >= c)
                {
                    highs.Add(t - 0.01);
                }

                a = b;
                b = c;
            }

            Assert.GreaterOrEqual(highs.Count, 6, "a pair of high waters each lap");
            Assert.LessOrEqual(highs.Count, 9, "not twice a clock day (that would be 20)");
            for (int i = 2; i < highs.Count; i++)
            {
                Assert.AreEqual(sky.MoonMonthDays, highs[i] - highs[i - 2], 0.05, "the pairs come a lap apart");
            }

            Assert.AreEqual(0.0, TideQuery.LevelAt(sky, stamps, shore, start, 0.46, 0.0), "the held sun adds nothing");
        }

        [Test]
        public void MoonsPull_GoesAsTheInverseCubeOfItsDistance()
        {
            // Sun turning, Moon free: along the equator the moon's mean is the same everywhere
            // (taken round the pole), so the level's spread there is 1.5 (a / r)^3 times the
            // spread of x^2, which is all but 1 (the orbit lies in the equator). The amplitude
            // given is the moon's at its mean distance, the semi-major axis.
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, SkyTestPlaces.MoonSlot);
            double perigee = SkyTestPlaces.MoonSlot + 2.0 * sky.MoonMonthDays;
            double apogee = SkyTestPlaces.MoonSlot + 1.5 * sky.MoonMonthDays;
            double near = System.Math.Pow(sky.MoonSemiMajorAxis / sky.BoundMoonDistance, 3.0);
            double far = System.Math.Pow(sky.MoonSemiMajorAxis / sky.MoonFarDistance, 3.0);
            Assert.AreEqual(1.5 * near, EquatorSpread(sky, stamps, perigee), 0.01 * 1.5 * near, "at perigee");
            Assert.AreEqual(1.5 * far, EquatorSpread(sky, stamps, apogee), 0.01 * 1.5 * far, "at apogee");
            Assert.AreEqual(21.3, near / far, 0.05, "(17.95 / 6.477)^3");
        }

        [TestCase(SkyTestPlaces.MoonSlot + 0.3)]
        [TestCase(SkyTestPlaces.MoonSlot + 1.25)]
        [TestCase(SkyTestPlaces.MoonSlot + 2.5)]
        public void MoonsTide_KeepsTheSeasVolume(double t)
        {
            // Averaged over the whole globe the water neither rises nor falls: the moon's term
            // is the full second-degree form, x^2 - 1/3, weighted by its pull.
            SkyDefinition sky = SkyDefinition.Prototype();
            foreach (ReleaseStamps stamps in new[]
            {
                new ReleaseStamps(null, null, SkyTestPlaces.MoonSlot),
                new ReleaseStamps(SkyTestPlaces.SunSlot, SkyTestPlaces.DeathSlot, SkyTestPlaces.MoonSlot)
            })
            {
                const int Count = 1500;
                double sum = 0.0, spread = 0.0;
                for (int i = 0; i < Count; i++)
                {
                    // Fibonacci points: an even spread over the sphere.
                    double y = 1.0 - (i + 0.5) * 2.0 / Count;
                    double lon = i * System.Math.PI * (3.0 - System.Math.Sqrt(5.0));
                    var shore = new GlobePlace(System.Math.Asin(y), System.Math.Atan2(System.Math.Sin(lon), System.Math.Cos(lon)));
                    double level = TideQuery.LevelAt(sky, stamps, shore, t, 0.0, 1.0);
                    sum += level;
                    spread = System.Math.Max(spread, System.Math.Abs(level));
                }

                Assert.Greater(spread, 0.2, "there is a tide");
                Assert.AreEqual(0.0, sum / Count, 2e-3 * spread, "the sea's volume is kept");
            }
        }

        private static double EquatorSpread(SkyDefinition sky, ReleaseStamps stamps, double t)
        {
            double lo = double.PositiveInfinity, hi = double.NegativeInfinity;
            for (int i = 0; i < 1440; i++)
            {
                var shore = new GlobePlace(0.0, i * System.Math.PI * 2.0 / 1440.0);
                double level = TideQuery.LevelAt(sky, stamps, shore, t, 0.0, 1.0);
                lo = System.Math.Min(lo, level);
                hi = System.Math.Max(hi, level);
            }

            return hi - lo;
        }
    }
}
