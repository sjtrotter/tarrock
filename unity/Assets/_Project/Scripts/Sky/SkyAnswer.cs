namespace Tarrock.Sky
{
    /// <summary>
    /// The sky at one place and instant (<see cref="SkyQuery.At"/>). Directions are unit
    /// vectors in the ground frame (<see cref="Vec3d"/>); angles are radians. Altitude is
    /// above the place's horizon; azimuth runs from north through east, 0 to 2 pi.
    /// </summary>
    public readonly struct SkyAnswer
    {
        internal SkyAnswer(
            Vec3d sunDirection,
            double sunAltitude,
            double sunAzimuth,
            SkyBand band,
            Season season,
            Vec3d moonDirection,
            double moonDistance,
            double moonAltitude,
            double moonAzimuth,
            double moonPhaseAngle,
            double moonShadow,
            double eclipseCoverage,
            double spinAngle)
        {
            SunDirection = sunDirection;
            SunAltitude = sunAltitude;
            SunAzimuth = sunAzimuth;
            Band = band;
            Season = season;
            MoonDirection = moonDirection;
            MoonDistance = moonDistance;
            MoonAltitude = moonAltitude;
            MoonAzimuth = moonAzimuth;
            MoonPhaseAngle = moonPhaseAngle;
            MoonShadow = moonShadow;
            EclipseCoverage = eclipseCoverage;
            SpinAngle = spinAngle;
        }

        /// <summary>
        /// The direction to the sun's centre, the same from every place: the sun is 2,986 world
        /// radii out, so its parallax is negligible. It is a disc, not a point
        /// (<see cref="SkyDefinition.SunAngularRadius"/>).
        /// </summary>
        public Vec3d SunDirection { get; }

        public double SunAltitude { get; }
        public double SunAzimuth { get; }

        /// <summary>
        /// Day, twilight or night here, from the sun's centre altitude: day while any of its
        /// disc shows above the horizon, lifted by the air (<see cref="SkyDefinition.DayMinAltitude"/>),
        /// night below <see cref="SkyDefinition.NightMaxAltitude"/>, twilight between.
        /// </summary>
        public SkyBand Band { get; }

        /// <summary>The season here; <see cref="Sky.Season.None"/> while Death holds the year.</summary>
        public Season Season { get; }

        /// <summary>The direction from the world's centre to the moon's centre.</summary>
        public Vec3d MoonDirection { get; }

        /// <summary>
        /// The moon's distance from the world's centre at this instant, in world radii: the
        /// bound distance while it is bound, between its nearest and farthest points once free
        /// (<see cref="SkyDefinition.BoundMoonDistance"/>, <see cref="SkyDefinition.MoonFarDistance"/>).
        /// </summary>
        public double MoonDistance { get; }

        /// <summary>The moon's centre from the world's centre, in world radii (ground frame).</summary>
        public Vec3d MoonCentre => MoonDirection * MoonDistance;

        /// <summary>The moon's altitude as seen from this place (the moon is near: this is not the centre's view).</summary>
        public double MoonAltitude { get; }

        /// <summary>The moon's azimuth as seen from this place.</summary>
        public double MoonAzimuth { get; }

        /// <summary>The moon's angle past new, 0 to 2 pi; pi is full, under pi is waxing.</summary>
        public double MoonPhaseAngle { get; }

        public MoonPhase MoonPhase => SkyMath.PhaseOf(MoonPhaseAngle);

        /// <summary>
        /// How much of the moon's disc lies in the world's full shadow (the umbra, a cone that
        /// narrows away from the sun), 0 to 1: a lunar eclipse's depth.
        /// </summary>
        public double MoonShadow { get; }

        /// <summary>The moon is red: more than half of it lies in the world's shadow.</summary>
        public bool IsMoonRed => MoonShadow > 0.5;

        /// <summary>
        /// How much of the sun's disc the moon hides from this place, 0 to 1, anywhere between:
        /// the overlap of the two discs as seen from here, as a share of the sun's. 1 when the
        /// moon covers the whole disc; 0 outside the day band (a sun that does not show).
        /// </summary>
        public double EclipseCoverage { get; }

        /// <summary>
        /// The ground frame's turn about the pole against the fixed stars, in radians: turn a
        /// ground-frame vector by minus this about +Y to get it among the stars.
        /// </summary>
        public double SpinAngle { get; }
    }
}
