using System;
using Tarrock.Core;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The prototype's time: the bootstrap's one <see cref="GameClock"/>, a rate (pause, x1,
    /// x60, x600), and the three sky offices' release stamps. The world starts with all
    /// three bound. Releasing Death or the Moon stamps the current instant; releasing the Sun
    /// first advances the clock to the next clock noon (it never goes backwards), then stamps
    /// it, so the sun starts from where it was held (technical.md §Time; SkyMath.SunAt).
    /// </summary>
    public sealed class GlobeSkyClock
    {
        private readonly GameClock _clock;
        private ClockRate _rate = ClockRate.X1;

        public GlobeSkyClock(GameClock clock, SkyDefinition definition)
        {
            _clock = clock ?? throw new ArgumentNullException(nameof(clock));
            Definition = definition ?? throw new ArgumentNullException(nameof(definition));
            Stamps = ReleaseStamps.AllBound;
        }

        public SkyDefinition Definition { get; }
        public ReleaseStamps Stamps { get; private set; }
        public GameClock Clock => _clock;

        public ClockRate Rate
        {
            get => _rate;
            set
            {
                if (value == _rate)
                {
                    return;
                }

                if (_rate == ClockRate.Paused)
                {
                    _clock.Resume();
                }

                if (value == ClockRate.Paused)
                {
                    _clock.Pause();
                }

                _rate = value;
            }
        }

        public double InstantDays => _clock.InstantDays;

        /// <summary>Advance by one real frame's delta at the current rate.</summary>
        public void Tick(double realDeltaSeconds) => _clock.Tick(realDeltaSeconds * (int)_rate);

        /// <summary>Move the clock forward by whole or part hours (a scrub; never backwards).</summary>
        public void AdvanceHours(double hours)
        {
            if (!(hours > 0.0))
            {
                return;
            }

            _clock.AdvanceTo(_clock.Seconds + hours * GameClock.SecondsPerHour);
        }

        /// <summary>The clock seconds of the next clock noon at or after now.</summary>
        public double NextNoonSeconds()
        {
            double s = _clock.Seconds;
            double noon = Math.Floor(s / GameClock.SecondsPerDay) * GameClock.SecondsPerDay + GameClock.SecondsPerDay / 2.0;
            return noon < s ? noon + GameClock.SecondsPerDay : noon;
        }

        /// <summary>Release the Sun at the next clock noon. False if it is already free.</summary>
        public bool ReleaseSun()
        {
            if (Stamps.Sun.HasValue)
            {
                return false;
            }

            _clock.AdvanceTo(NextNoonSeconds());
            Stamps = new ReleaseStamps(_clock.InstantDays, Stamps.Death, Stamps.Moon);
            return true;
        }

        public bool ReleaseDeath()
        {
            if (Stamps.Death.HasValue)
            {
                return false;
            }

            Stamps = new ReleaseStamps(Stamps.Sun, _clock.InstantDays, Stamps.Moon);
            return true;
        }

        public bool ReleaseMoon()
        {
            if (Stamps.Moon.HasValue)
            {
                return false;
            }

            Stamps = new ReleaseStamps(Stamps.Sun, Stamps.Death, _clock.InstantDays);
            return true;
        }

        /// <summary>
        /// Put the sky where a recorded weather tape's model had it (GlobeWeather, clock-following
        /// mode): its release stamps and the clock at <paramref name="instantDays"/>, as a save's load
        /// does (the one way the clock goes anywhere but forward). A prototype control.
        /// </summary>
        public void Load(ReleaseStamps stamps, double instantDays)
        {
            Stamps = stamps;
            _clock.SetOnLoad(instantDays * GameClock.SecondsPerDay);
        }

        /// <summary>The sky over a place now.</summary>
        public SkyAnswer At(GlobePlace place) => SkyQuery.At(Definition, Stamps, place, _clock.InstantDays);
    }
}
