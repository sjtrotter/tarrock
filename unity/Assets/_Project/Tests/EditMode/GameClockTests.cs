namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Core;

    /// <summary>The game clock's rules (technical.md, Unity §Time; world.md §Time).</summary>
    [TestFixture]
    public sealed class GameClockTests
    {
        [Test]
        public void SixtyClockSecondsAreAGameHour_AndADayIsTwentyFourRealMinutes()
        {
            var clock = new GameClock();
            Assert.AreEqual(0.0, clock.Seconds);
            clock.Tick(60.0);
            Assert.AreEqual(1.0, clock.HourOfDay, 1e-12);
            for (int i = 0; i < 23 * 60; i++)
            {
                clock.Tick(1.0);
            }

            Assert.AreEqual(1.0, clock.InstantDays, 1e-12);
            Assert.AreEqual(1L, clock.Day);
            Assert.AreEqual(1440.0, GameClock.SecondsPerDay);
        }

        [Test]
        public void ClockNoon_IsHourTwelveAndHalfADay()
        {
            var clock = new GameClock();
            clock.SetOnLoad(2 * GameClock.SecondsPerDay + 720.0);
            Assert.AreEqual(12.0, clock.HourOfDay, 1e-12);
            Assert.AreEqual(2.5, clock.InstantDays, 1e-12);
            Assert.AreEqual(2L, clock.Day);
        }

        [Test]
        public void Pauses_AreCounted()
        {
            var clock = new GameClock();
            clock.Pause();
            clock.Pause();
            clock.Tick(10.0);
            clock.Resume();
            clock.Tick(10.0);
            Assert.AreEqual(0.0, clock.Seconds, "still paused by the other");
            clock.Resume();
            clock.Tick(10.0);
            Assert.AreEqual(10.0, clock.Seconds);
            Assert.Throws<InvalidOperationException>(() => clock.Resume());
        }

        [Test]
        public void AnEncounter_HoldsTheHourWhilePlayRunsOn()
        {
            var clock = new GameClock();
            clock.Tick(720.0);
            clock.BeginEncounterHold();
            Assert.IsFalse(clock.IsRunning);
            for (int i = 0; i < 600; i++)
            {
                clock.Tick(0.016);
            }

            Assert.AreEqual(720.0, clock.Seconds, "the release stamps the hour the encounter began");
            Assert.Throws<InvalidOperationException>(() => clock.BeginEncounterHold());
            Assert.Throws<InvalidOperationException>(() => clock.AdvanceTo(2000.0));
            clock.EndEncounterHold();
            clock.Tick(1.0);
            Assert.AreEqual(721.0, clock.Seconds, "runs on from the held hour");
            Assert.Throws<InvalidOperationException>(() => clock.EndEncounterHold());
        }

        [Test]
        public void NeverRewindsDuringPlay()
        {
            var clock = new GameClock();
            clock.Tick(100.0);
            clock.Tick(-50.0);
            clock.Tick(double.NaN);
            clock.Tick(double.PositiveInfinity);
            clock.Tick(0.0);
            Assert.AreEqual(100.0, clock.Seconds);
            Assert.Throws<ArgumentOutOfRangeException>(() => clock.AdvanceTo(99.0));
            Assert.AreEqual(100.0, clock.Seconds);
        }

        [Test]
        public void ARest_MovesForwardEvenFromAMenu()
        {
            var clock = new GameClock();
            clock.Tick(100.0);
            clock.Pause();
            clock.AdvanceTo(GameClock.SecondsPerDay + 6 * GameClock.SecondsPerHour);
            Assert.AreEqual(6.0, clock.HourOfDay, 1e-12);
            Assert.IsTrue(clock.IsPaused);
        }

        [Test]
        public void ALoad_IsTheOnePlaceTheClockIsSet()
        {
            var clock = new GameClock();
            clock.Tick(5000.0);
            clock.SetOnLoad(30.0);
            Assert.AreEqual(30.0, clock.Seconds);
            Assert.Throws<ArgumentOutOfRangeException>(() => clock.SetOnLoad(-1.0));
            Assert.Throws<ArgumentOutOfRangeException>(() => clock.SetOnLoad(double.NaN));
            Assert.AreEqual(30.0, clock.Seconds);
        }
    }
}
