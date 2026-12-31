namespace Tarrock.Weather
{
    /// <summary>
    /// What an office hold's zone holds (technical.md §Architecture, "Office holds on the weather"):
    /// each field held is stood in place of the model's inside the zone's reach. A null value (or
    /// false) leaves the field the model's. Immutable.
    /// </summary>
    public sealed class WeatherHeld
    {
        public WeatherHeld(bool clearSky, double? precipitationScale, double? fog, double? temperature, double? windScale, bool dryGround)
            : this(clearSky, precipitationScale, fog, temperature, windScale, dryGround, null, null)
        {
        }

        public WeatherHeld(bool clearSky, double? precipitationScale, double? fog, double? temperature, double? windScale, bool dryGround,
            double? clearingHalfAngleDegrees, double? precipitationRate)
        {
            ClearSky = clearSky;
            PrecipitationScale = precipitationScale;
            Fog = fog;
            Temperature = temperature;
            WindScale = windScale;
            DryGround = dryGround;
            ClearingHalfAngleDegrees = clearingHalfAngleDegrees;
            PrecipitationRate = precipitationRate;
        }

        /// <summary>
        /// How the clearing opens upward (with <see cref="ClearSky"/>): its half-angle from the vertical,
        /// degrees. The clearing's foot is the cloud's base: at and below it the clearing's radius is
        /// the zone's reach (below the base there is no cloud to clear), and at z above the base it is
        /// the reach plus z tan(angle), so the cloud's inner edge stands over the zone's rim and leans
        /// back above it (a storm's eye). Null: a vertical clearing.
        /// </summary>
        public double? ClearingHalfAngleDegrees { get; }

        /// <summary>Rain (and snow, by the air's warmth) held at this rate, mm/h, steady: it does not depend on where the model's showers fall.</summary>
        public double? PrecipitationRate { get; }

        /// <summary>The clearing's widening: tan of its half-angle (0: vertical).</summary>
        public double ClearingSlope => ClearingHalfAngleDegrees.HasValue ? System.Math.Tan(ClearingHalfAngleDegrees.Value * System.Math.PI / 180.0) : 0.0;

        /// <summary>No cloud above: cover, optical depth and cloud water held at none.</summary>
        public bool ClearSky { get; }

        /// <summary>Rain and snow scaled by this (0: none falls).</summary>
        public double? PrecipitationScale { get; }

        /// <summary>The fog (0 to 1) held at this (steam: raised; a clear heart: 0).</summary>
        public double? Fog { get; }

        /// <summary>The air's temperature held at this, degrees C (the vapour kept: the humidity follows).</summary>
        public double? Temperature { get; }

        /// <summary>The wind scaled by this (its direction the model's).</summary>
        public double? WindScale { get; }

        /// <summary>The ground held dry: no standing water, wetness, puddles or lying snow.</summary>
        public bool DryGround { get; }
    }
}
