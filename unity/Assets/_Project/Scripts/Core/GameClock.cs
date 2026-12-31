using System;

namespace Tarrock.Core
{
    /// <summary>
    /// The one game clock: world time (technical.md, Unity §Time; world.md §Time). It
    /// advances from the scaled frame delta, 60 clock seconds to a game hour and 1,440 to a
    /// day (24 real minutes). Menus, dialogue and the Spread pause it (counted, so they may
    /// overlap); an Arcanum's encounter holds it from its start until its release or until
    /// the Fool leaves it unfinished. It never rewinds during play; a load is the one place
    /// it is set. Plain C#: the bootstrap owns one and ticks it.
    /// </summary>
    public sealed class GameClock
    {
        public const double SecondsPerHour = 60.0;
        public const double HoursPerDay = 24.0;
        public const double SecondsPerDay = SecondsPerHour * HoursPerDay;

        private double _seconds;
        private int _pauseCount;
        private bool _encounterHeld;

        /// <summary>Clock seconds since the Fool's first step.</summary>
        public double Seconds => _seconds;

        /// <summary>The instant in game days, as the sky query takes it (day 0 starts at midnight).</summary>
        public double InstantDays => _seconds / SecondsPerDay;

        /// <summary>The whole days lived: 0 on the first day.</summary>
        public long Day => (long)Math.Floor(InstantDays);

        /// <summary>The clock's hour of the day, 0 (midnight) up to 24; 12 is clock noon.</summary>
        public double HourOfDay => _seconds % SecondsPerDay / SecondsPerHour;

        public bool IsPaused => _pauseCount > 0;
        public bool IsEncounterHeld => _encounterHeld;

        /// <summary>Whether a frame's delta moves the clock now.</summary>
        public bool IsRunning => _pauseCount == 0 && !_encounterHeld;

        /// <summary>Advance by one frame's scaled delta. Ignored while paused or held, and for a delta that is not positive and finite.</summary>
        public void Tick(double scaledDeltaSeconds)
        {
            if (!IsRunning || !(scaledDeltaSeconds > 0.0) || double.IsInfinity(scaledDeltaSeconds))
            {
                return;
            }

            _seconds += scaledDeltaSeconds;
        }

        /// <summary>A menu, dialogue or the Spread opens. Every Pause needs one Resume.</summary>
        public void Pause()
        {
            _pauseCount++;
        }

        public void Resume()
        {
            if (_pauseCount == 0)
            {
                throw new InvalidOperationException(nameof(Resume) + " without a matching " + nameof(Pause));
            }

            _pauseCount--;
        }

        /// <summary>An Arcanum's encounter begins: the clock holds its hour while play runs on.</summary>
        public void BeginEncounterHold()
        {
            if (_encounterHeld)
            {
                throw new InvalidOperationException(nameof(BeginEncounterHold) + " while an encounter already holds the clock");
            }

            _encounterHeld = true;
        }

        /// <summary>The encounter ends, released or left unfinished: the clock runs on from the held hour.</summary>
        public void EndEncounterHold()
        {
            if (!_encounterHeld)
            {
                throw new InvalidOperationException(nameof(EndEncounterHold) + " without an encounter holding the clock");
            }

            _encounterHeld = false;
        }

        /// <summary>
        /// Move the clock forward to a later instant: a rest or a wait. Allowed while paused
        /// (a rest is taken from a menu), never under an encounter's hold, never backwards.
        /// </summary>
        public void AdvanceTo(double seconds)
        {
            if (_encounterHeld)
            {
                throw new InvalidOperationException(nameof(AdvanceTo) + " while an encounter holds the clock");
            }

            if (double.IsNaN(seconds) || double.IsInfinity(seconds) || seconds < _seconds)
            {
                throw new ArgumentOutOfRangeException(nameof(seconds));
            }

            _seconds = seconds;
        }

        /// <summary>Set the time from a save. The only way the clock goes anywhere but forward.</summary>
        public void SetOnLoad(double seconds)
        {
            if (double.IsNaN(seconds) || double.IsInfinity(seconds) || seconds < 0.0)
            {
                throw new ArgumentOutOfRangeException(nameof(seconds));
            }

            _seconds = seconds;
        }
    }
}
