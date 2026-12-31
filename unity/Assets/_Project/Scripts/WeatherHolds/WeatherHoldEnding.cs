namespace Tarrock.WeatherHolds
{
    /// <summary>
    /// The state whose coming ends a hold (the prototype's own sky states: the bodies' releases; the
    /// game's world-state flags take their place when the hold is wired to the WorldState service).
    /// </summary>
    public enum WeatherHoldEnding
    {
        /// <summary>Never ends (a test's hold).</summary>
        Never = 0,

        /// <summary>The Sun's release (the Sun's office broken).</summary>
        SunReleased = 1,

        /// <summary>Death's release.</summary>
        DeathReleased = 2,

        /// <summary>The Moon's release.</summary>
        MoonReleased = 3,
    }
}
