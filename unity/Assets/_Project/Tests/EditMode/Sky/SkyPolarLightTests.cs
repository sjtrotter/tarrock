namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Sky;

    /// <summary>Polar light (world.md §Time, "The tilt and the poles").</summary>
    [TestFixture]
    public sealed class SkyPolarLightTests
    {
        [Test]
        public void HeldSky_BothPolesKeepTheSunOnTheHorizon()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            foreach (GlobePlace pole in new[] { SkyTestPlaces.NorthPole, SkyTestPlaces.SouthPole })
            {
                for (double t = 0.0; t < 3.0; t += 0.13)
                {
                    SkyAnswer a = SkyQuery.At(sky, ReleaseStamps.AllBound, pole, t);
                    Assert.AreEqual(0.0, a.SunAltitude, 1e-12);

                    // The disc sits on the horizon, more than half of it showing: that is day
                    // (world.md §Time, The sun: the twilight ring lies just inside the day).
                    Assert.AreEqual(SkyBand.Day, a.Band);
                }
            }
        }

        [Test]
        public void SunTurnsYearHeld_ThePoleSunWalksTheHorizonOnceADay()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, null);
            foreach (GlobePlace pole in new[] { SkyTestPlaces.NorthPole, SkyTestPlaces.SouthPole })
            {
                var octants = new bool[8];
                for (int hour = 0; hour < 24; hour++)
                {
                    SkyAnswer a = SkyQuery.At(sky, stamps, pole, 5.0 + hour / 24.0);
                    Assert.AreEqual(0.0, a.SunAltitude, 1e-12);
                    octants[(int)(a.SunAzimuth / (Math.PI / 4.0)) % 8] = true;
                }

                Assert.IsTrue(Array.TrueForAll(octants, seen => seen), "the sun goes all the way round");
            }
        }

        [TestCase(false)]
        [TestCase(true)]
        public void YearTurns_PolesSeeLowSummersAndTwilightWintersNeverNight(bool sun)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(sun ? SkyTestPlaces.SunSlot : (double?)null, SkyTestPlaces.DeathSlot, null);
            foreach (GlobePlace pole in new[] { SkyTestPlaces.NorthPole, SkyTestPlaces.SouthPole })
            {
                double highest = double.NegativeInfinity, lowest = double.PositiveInfinity;
                for (double t = SkyTestPlaces.DeathSlot; t < SkyTestPlaces.DeathSlot + sky.YearLengthDays; t += 0.05)
                {
                    SkyAnswer a = SkyQuery.At(sky, stamps, pole, t);
                    highest = Math.Max(highest, a.SunAltitude);
                    lowest = Math.Min(lowest, a.SunAltitude);
                    Assert.AreNotEqual(SkyBand.Night, a.Band, "a pole is never fully dark");
                }

                Assert.LessOrEqual(highest, sky.Tilt + 1e-12, "never higher than the tilt");
                Assert.GreaterOrEqual(lowest, -sky.Tilt - 1e-12, "never lower than the tilt");
                Assert.Greater(highest, sky.Tilt - 1e-3);
                Assert.Less(lowest, -sky.Tilt + 1e-3);
            }

            // Mid northern summer (a season and a half after Death's spring equinox).
            double midSummer = SkyTestPlaces.DeathSlot + 1.5 * sky.SeasonLengthDays;
            SkyAnswer north = SkyQuery.At(sky, stamps, SkyTestPlaces.NorthPole, midSummer);
            SkyAnswer south = SkyQuery.At(sky, stamps, SkyTestPlaces.SouthPole, midSummer);
            Assert.AreEqual(Season.Summer, north.Season);
            Assert.AreEqual(Season.Winter, south.Season);
            Assert.Greater(north.SunAltitude, 0.0);
            Assert.Less(south.SunAltitude, 0.0);
        }
    }
}
