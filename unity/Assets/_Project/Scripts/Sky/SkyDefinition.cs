using System;

namespace Tarrock.Sky
{
    /// <summary>
    /// The sky's immutable inputs (technical.md §The sky and the world underneath). Every
    /// length of time is in game days (one game day = one clock day = 1,440 clock seconds);
    /// every angle is in radians; the moon's and the sun's distances and radii are in world
    /// radii. The day's edge and the world's shadow are derived from the sun's inputs, and
    /// the moon's distances and its orbit's shape and turning from the world's gravity and
    /// the moon's month, not set (technical.md §Time, "The sky port").
    /// </summary>
    public sealed class SkyDefinition
    {
        private const double Degrees = Math.PI / 180.0;

        /// <summary>
        /// Where the world's pull would break a moon up (its Roche limit), in world radii:
        /// 2.44 times the cube root of the world's density over the moon's, taken at 2.9.
        /// The moon's nearest point must lie outside it.
        /// </summary>
        public const double MoonBreakUpDistance = 2.9;

        /// <summary>
        /// The share of the world's Hill radius inside which a prograde moon's orbit stays bound
        /// against the sun's pull (0.4895). The moon's farthest point must lie inside it.
        /// </summary>
        public const double StableHillShare = 0.4895;

        public SkyDefinition(
            double dayLengthDays,
            double yearLengthDays,
            double tilt,
            double yearStartAngle,
            double surfaceOrbitDays,
            double moonRadius,
            double moonMonthDays,
            double boundMoonOffset,
            double sunAngularRadius,
            double sunDistance,
            double horizonRefraction,
            double nightMaxAltitude)
        {
            RequirePositive(dayLengthDays, nameof(dayLengthDays));
            RequirePositive(yearLengthDays, nameof(yearLengthDays));
            RequireFinite(tilt, nameof(tilt));
            RequireFinite(yearStartAngle, nameof(yearStartAngle));
            RequirePositive(surfaceOrbitDays, nameof(surfaceOrbitDays));
            RequirePositive(moonRadius, nameof(moonRadius));
            RequirePositive(moonMonthDays, nameof(moonMonthDays));
            RequireFinite(boundMoonOffset, nameof(boundMoonOffset));
            if (!(sunAngularRadius > 0.0 && sunAngularRadius < Math.PI / 2.0))
            {
                throw new ArgumentOutOfRangeException(nameof(sunAngularRadius));
            }

            // The world's shadow is a cone that closes behind it only if the sun is wider than
            // the world; and the world must lie outside the sun.
            RequirePositive(sunDistance, nameof(sunDistance));
            double sunRadius = sunDistance * Math.Sin(sunAngularRadius);
            if (!(sunRadius > 1.0) || !(sunDistance > sunRadius + 1.0))
            {
                throw new ArgumentOutOfRangeException(nameof(sunDistance));
            }

            if (!(horizonRefraction >= 0.0 && horizonRefraction < Math.PI / 2.0))
            {
                throw new ArgumentOutOfRangeException(nameof(horizonRefraction));
            }

            RequireFinite(nightMaxAltitude, nameof(nightMaxAltitude));
            double dayMinAltitude = -(sunAngularRadius + horizonRefraction);
            if (!(nightMaxAltitude <= dayMinAltitude))
            {
                throw new ArgumentOutOfRangeException(nameof(nightMaxAltitude));
            }

            // The moon the physics gives (world.md §Time, "The moon"; technical.md §Time, "The
            // sky port"). Kepler's third law in world radii and days: a circular orbit of radius
            // r has period surfaceOrbitDays * r^1.5.
            double siderealTurn = 1.0 / (1.0 / dayLengthDays + 1.0 / yearLengthDays);
            double bound = OrbitRadius(siderealTurn, surfaceOrbitDays);
            double semiMajor = OrbitRadius(moonMonthDays, surfaceOrbitDays);
            if (!(bound > MoonBreakUpDistance))
            {
                throw new ArgumentOutOfRangeException(nameof(surfaceOrbitDays), "the bound moon would lie inside the world's break-up distance");
            }

            if (!(moonRadius < bound - 1.0))
            {
                throw new ArgumentOutOfRangeException(nameof(moonRadius), "the moon does not clear the world at its nearest point");
            }

            // The free moon's nearest point is where it hangs at the release, so its month must
            // be longer than the world's turn among the stars (an orbit wider than the bound one).
            if (!(semiMajor > bound))
            {
                throw new ArgumentOutOfRangeException(nameof(moonMonthDays), "the free moon's month must be longer than the world's turn among the stars");
            }

            double eccentricity = 1.0 - bound / semiMajor;
            double massRatio = Math.Pow(yearLengthDays / surfaceOrbitDays, 2.0) / Math.Pow(sunDistance, 3.0);
            double hill = sunDistance * Math.Pow(massRatio / 3.0, 1.0 / 3.0);
            double far = semiMajor * (1.0 + eccentricity);
            if (!(far < StableHillShare * hill))
            {
                throw new ArgumentOutOfRangeException(nameof(moonMonthDays), "the free moon's farthest point lies beyond where the sun lets it stay");
            }

            double yearRate = 2.0 * Math.PI / yearLengthDays;
            double monthRate = 2.0 * Math.PI / moonMonthDays;
            double secular = 0.75 * yearRate * yearRate / monthRate;
            double rootOneMinusE2 = Math.Sqrt(1.0 - eccentricity * eccentricity);

            DayLengthDays = dayLengthDays;
            YearLengthDays = yearLengthDays;
            Tilt = tilt;
            YearStartAngle = yearStartAngle;
            SurfaceOrbitDays = surfaceOrbitDays;
            MoonRadius = moonRadius;
            MoonMonthDays = moonMonthDays;
            BoundMoonOffset = boundMoonOffset;
            SunAngularRadius = sunAngularRadius;
            SunDistance = sunDistance;
            HorizonRefraction = horizonRefraction;
            SunRadius = sunRadius;
            DayMinAltitude = dayMinAltitude;
            NightMaxAltitude = nightMaxAltitude;
            UmbraHalfAngle = Math.Asin((sunRadius - 1.0) / sunDistance);
            UmbraLength = sunDistance / (sunRadius - 1.0);
            SiderealTurnDays = siderealTurn;
            BoundMoonDistance = bound;
            MoonSemiMajorAxis = semiMajor;
            MoonEccentricity = eccentricity;
            MoonFarDistance = far;
            WorldToSunMassRatio = massRatio;
            HillRadius = hill;
            MoonNodeRate = -secular * (1.0 + 1.5 * eccentricity * eccentricity) / rootOneMinusE2 * Math.Cos(tilt);
            MoonPerigeeRate = secular * rootOneMinusE2;
        }

        /// <summary>Game days per turn of the sun across the sky once the Sun is released (1).</summary>
        public double DayLengthDays { get; }

        /// <summary>Game days in the year once Death is released (28; world.md §Time).</summary>
        public double YearLengthDays { get; }

        /// <summary>Game days in a season: a quarter of the year.</summary>
        public double SeasonLengthDays => YearLengthDays / 4.0;

        /// <summary>The world's lean on its axis (about 8 degrees; world.md §Time).</summary>
        public double Tilt { get; }

        /// <summary>
        /// Where the held world stands on its orbit, and where Death's year starts from:
        /// 0 is the northern spring equinox (world.md §Time).
        /// </summary>
        public double YearStartAngle { get; }

        /// <summary>
        /// The world's gravity as one number: the period, in game days, of a circular orbit
        /// skimming the surface (0.058574, 84.35 minutes: a world of the Earth's density). With
        /// Kepler's third law it sets every orbit: radius r world radii, period
        /// SurfaceOrbitDays * r^1.5 (world.md §Time, "The moon"; technical.md §Time, "The sky port").
        /// </summary>
        public double SurfaceOrbitDays { get; }

        /// <summary>The moon's radius, in world radii.</summary>
        public double MoonRadius { get; }

        /// <summary>
        /// Game days for one lap of the free moon, perigee to perigee (2.5): its lap among the
        /// stars but for the slow turning of its orbit (<see cref="MoonNodeRate"/>, <see cref="MoonPerigeeRate"/>).
        /// </summary>
        public double MoonMonthDays { get; }

        /// <summary>How far east of the Mirrormarsh's zenith the bound moon hangs.</summary>
        public double BoundMoonOffset { get; }

        /// <summary>
        /// The world's turn among the stars once the Sun and Death are both let go, in game
        /// days: 1 / (1 / day + 1 / year) (0.965517).
        /// </summary>
        public double SiderealTurnDays { get; }

        /// <summary>
        /// The bound moon's distance from the world's centre, in world radii: the synchronous
        /// distance of the whole moving world, (SiderealTurnDays / SurfaceOrbitDays)^(2/3)
        /// (6.4769). It is also the free moon's nearest point, where it hangs at the release.
        /// The free moon's distance changes: read <see cref="SkyAnswer.MoonDistance"/>.
        /// </summary>
        public double BoundMoonDistance { get; }

        /// <summary>The free moon's semi-major axis (its mean distance), (MoonMonthDays / SurfaceOrbitDays)^(2/3) world radii (12.21).</summary>
        public double MoonSemiMajorAxis { get; }

        /// <summary>The free moon's eccentricity, 1 - BoundMoonDistance / MoonSemiMajorAxis (0.4696): its nearest point is the bound distance.</summary>
        public double MoonEccentricity { get; }

        /// <summary>The free moon's farthest point, semi-major axis * (1 + eccentricity) world radii (17.95).</summary>
        public double MoonFarDistance { get; }

        /// <summary>
        /// The free moon's orbit's tilt to the ecliptic: it lies in the world's equator as that
        /// stands at the release, so this is the world's own tilt (derived, not an input).
        /// </summary>
        public double MoonOrbitTilt => Tilt;

        /// <summary>
        /// The world's mass over the sun's, from Kepler's law for both orbits:
        /// (YearLengthDays / SurfaceOrbitDays)^2 / SunDistance^3.
        /// </summary>
        public double WorldToSunMassRatio { get; }

        /// <summary>The world's Hill radius in world radii: SunDistance * (WorldToSunMassRatio / 3)^(1/3) (about 42.4).</summary>
        public double HillRadius { get; }

        /// <summary>How far out the sun lets a prograde moon stay: <see cref="StableHillShare"/> of the Hill radius (about 20.7 world radii).</summary>
        public double MoonFarLimit => StableHillShare * HillRadius;

        /// <summary>
        /// How fast the sun's pull turns the free moon's node about the ecliptic's pole, in
        /// radians a game day (negative: backwards). First-order secular theory with
        /// n_p = 2 pi / year, n = 2 pi / month, e the eccentricity and i the orbit's tilt:
        /// -(3/4)(n_p^2 / n)(1 + 1.5 e^2) / sqrt(1 - e^2) cos i (about -0.02243: one turn in 280 days).
        /// </summary>
        public double MoonNodeRate { get; }

        /// <summary>
        /// How fast the sun's pull turns the free moon's perigee forwards (its longitude, about
        /// the ecliptic's pole), in radians a game day: (3/4)(n_p^2 / n) sqrt(1 - e^2) (about
        /// 0.01327: one turn in 474 days).
        /// </summary>
        public double MoonPerigeeRate { get; }

        /// <summary>Half the width of the sun's disc in the sky (its apparent angular radius).</summary>
        public double SunAngularRadius { get; }

        /// <summary>The sun's distance from the world's centre, in world radii.</summary>
        public double SunDistance { get; }

        /// <summary>How far the air lifts the sun's image at the horizon (the bending of light there).</summary>
        public double HorizonRefraction { get; }

        /// <summary>The sun's own radius, in world radii: its distance times the sine of its angular radius.</summary>
        public double SunRadius { get; }

        /// <summary>
        /// The sun's centre altitude from which a place counts as in the day: any part of the
        /// disc showing, lifted by the air. Derived: minus (angular radius + horizon refraction).
        /// </summary>
        public double DayMinAltitude { get; }

        /// <summary>The sun's centre altitude below which a place counts as in the night.</summary>
        public double NightMaxAltitude { get; }

        /// <summary>
        /// Half the opening angle of the world's full shadow (the umbra), a cone narrowing away
        /// from the sun: its sine is (sun radius - 1) / sun distance.
        /// </summary>
        public double UmbraHalfAngle { get; }

        /// <summary>How far behind the world's centre the umbra's tip lies, in world radii (1 / sin of the half angle).</summary>
        public double UmbraLength { get; }

        /// <summary>
        /// The globe prototype's sky. Canon values: day, year, tilt and the equinox start
        /// (world.md §Time); the sun's size, distance and the air's bending (world.md §Time,
        /// "The sun"; technical.md §Time, "The sky port": an amber dwarf, now 3,432 K (SkyPalette.StarKelvin), with the
        /// world 2,986 radii out), and twilight's end at 18 degrees down. The moon follows the
        /// physics (world.md §Time, "The moon"; technical.md §Time, "The sky port"): the
        /// world's gravity, the moon's size and its month; its distances and its orbit's slow
        /// turning are derived.
        /// </summary>
        public static SkyDefinition Prototype()
        {
            return new SkyDefinition(
                dayLengthDays: 1.0,
                yearLengthDays: 28.0,
                tilt: 8.0 * Degrees,
                yearStartAngle: 0.0,
                surfaceOrbitDays: 0.058574, // 84.35 minutes: a world of the Earth's density
                // The smallest figure, to two decimals, for which the moon's first eclipse of the held
                // sun (the Moon released alone) is total at the Noonlands' heart, latitude 0, longitude 0
                // (world.md §Time, "The moon": they see it go out), while the bound moon stays more
                // than half inside the world's shadow at every instant of Death's year. 0.29 covers it
                // (0.28 hides 99.8%); its least share of the shadow through the year is 0.509.
                moonRadius: 0.29,
                moonMonthDays: 2.5,
                boundMoonOffset: 0.0, // it hangs straight over the Mirrormarsh
                sunAngularRadius: 0.7246 * Degrees, // world.md §Time, The sun: a disc 1.449 degrees wide
                sunDistance: 2986.0, // technical.md §Time, The sky port: 0.127 AU, in world radii
                horizonRefraction: 34.0 / 60.0 * Degrees, // technical.md §Time, The sky port: 34 arcminutes
                nightMaxAltitude: -18.0 * Degrees); // world.md §Time, The sun: night from 18 degrees down
        }

        /// <summary>The radius of a circular orbit of the given period, by Kepler's third law: (period / surface period)^(2/3).</summary>
        private static double OrbitRadius(double periodDays, double surfaceOrbitDays) =>
            Math.Pow(periodDays / surfaceOrbitDays, 2.0 / 3.0);

        private static void RequireFinite(double value, string name)
        {
            if (double.IsNaN(value) || double.IsInfinity(value))
            {
                throw new ArgumentOutOfRangeException(name);
            }
        }

        private static void RequirePositive(double value, string name)
        {
            if (!(value > 0.0) || double.IsInfinity(value))
            {
                throw new ArgumentOutOfRangeException(name);
            }
        }
    }
}
