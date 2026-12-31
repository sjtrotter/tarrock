namespace Tarrock.Tests.EditMode
{
    using NUnit.Framework;
    using Tarrock.Core;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// The prototype's time controls: the Sun's release lands on the next clock noon (the clock
    /// is moved on, never back), Death and the Moon stamp the instant, and rates scale the clock.
    /// </summary>
    [TestFixture]
    public sealed class GlobeSkyClockTests
    {
        [TestCase(3.0, 0.5)]
        [TestCase(12.0, 0.5)]
        [TestCase(13.0, 1.5)]
        public void ReleaseSun_StampsTheNextClockNoon(double hour, double expectedDays)
        {
            var clock = new GameClock();
            var sky = new GlobeSkyClock(clock, SkyDefinition.Prototype());
            sky.AdvanceHours(hour);
            double before = clock.Seconds;
            Assert.That(sky.ReleaseSun(), Is.True);
            Assert.That(sky.Stamps.Sun, Is.EqualTo(expectedDays).Within(1e-12));
            Assert.That(clock.Seconds, Is.GreaterThanOrEqualTo(before), "the clock never goes backwards");
            Assert.That(clock.HourOfDay, Is.EqualTo(12.0).Within(1e-9));
            Assert.That(sky.ReleaseSun(), Is.False, "a free Sun is not released twice");
        }

        [Test]
        public void TheHeldSun_StandsStill_ThenTurnsWithoutAJump()
        {
            var clock = new GameClock();
            var sky = new GlobeSkyClock(clock, SkyDefinition.Prototype());
            GlobePlace place = new GlobePlace(0.5, -1.1);
            double held = sky.At(place).SunAltitude;
            sky.AdvanceHours(5.0);
            Assert.That(sky.At(place).SunAltitude, Is.EqualTo(held).Within(1e-12), "bound: the sun stands still");
            sky.ReleaseSun();
            Assert.That(sky.At(place).SunAltitude, Is.EqualTo(held).Within(1e-9), "released at noon: no jump");
            sky.AdvanceHours(3.0);
            Assert.That(sky.At(place).SunAltitude, Is.Not.EqualTo(held).Within(1e-3), "free: the sun moves");
        }

        [Test]
        public void Rates_ScaleTheClock_AndPauseHoldsIt()
        {
            var clock = new GameClock();
            var sky = new GlobeSkyClock(clock, SkyDefinition.Prototype());
            sky.Rate = ClockRate.X60;
            sky.Tick(1.0);
            Assert.That(clock.Seconds, Is.EqualTo(60.0).Within(1e-12));
            sky.Rate = ClockRate.Paused;
            sky.Tick(1.0);
            Assert.That(clock.Seconds, Is.EqualTo(60.0).Within(1e-12));
            sky.Rate = ClockRate.X600;
            sky.Tick(0.5);
            Assert.That(clock.Seconds, Is.EqualTo(360.0).Within(1e-12));
            Assert.That(sky.ReleaseDeath(), Is.True);
            Assert.That(sky.ReleaseMoon(), Is.True);
            Assert.That(sky.Stamps.Death, Is.EqualTo(360.0 / GameClock.SecondsPerDay).Within(1e-12));
            Assert.That(sky.Stamps.Moon, Is.EqualTo(360.0 / GameClock.SecondsPerDay).Within(1e-12));
        }
    }
}
