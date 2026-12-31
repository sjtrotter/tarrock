using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The settlements' fires (world rule, prototype): what each kind of light is, when it
    /// burns, and how it flickers. Plain C#, mirrored by GlobeFire.hlsl.
    /// <list type="bullet">
    /// <item><b>When.</b> A light burns while the sun's centre is below the day's limit at its
    /// place (<see cref="SkyDefinition.DayMinAltitude"/>, the sky query's day band), read as
    /// the sun stood a seeded delay ago (up to <see cref="MaxDelayMinutes"/> game minutes), so a
    /// village lights one flame at a time and the night side under the held sun burns always.
    /// An eclipse does not light them: only the sun's altitude is read, never the daylight. No
    /// clock hour is read.</item>
    /// <item><b>Colour.</b> A wood or pitch flame is a black body of about
    /// <see cref="FlameKelvin"/> K, coals of about <see cref="CoalKelvin"/> K; their colour is
    /// worked out against the picture's white, the sun's (an amber dwarf of
    /// <see cref="SkyPalette.StarKelvin"/> K, GlobeBlackBody), then shown as the sun's own light is.</item>
    /// <item><b>Strength.</b> Real figures in candela (<see cref="Candela"/>), set in the game's
    /// units by <see cref="GlobePhysicalLight.GameUnitsPerLux"/>.</item>
    /// <item><b>Flicker.</b> Seeded per light, smooth, within +-<see cref="FlickerDepth"/> of its
    /// strength, wandering a few centimetres; the same for the same light and time.</item>
    /// </list>
    /// </summary>
    public static class GlobeFire
    {
        /// <summary>The seeds' salt for the generated layout's fires and glows (seeded by placement).</summary>
        public const int LayoutSalt = 1;

        /// <summary>The seeds' salt for an authored scene's fires and glows (seeded by the generator's numbering).</summary>
        public const int AuthoredSalt = 2;

        /// <summary>The longest seeded delay after the sun crosses the day's limit, game minutes.</summary>
        public const double MaxDelayMinutes = 20.0;

        public const double MaxDelayDays = MaxDelayMinutes / 1440.0;

        /// <summary>A pitch torch's or a wood fire's flame, kelvin.</summary>
        public const double FlameKelvin = 1900.0;

        /// <summary>Glowing coals and embers, kelvin.</summary>
        public const double CoalKelvin = 1300.0;

        /// <summary>How far a flame's strength swings either way (a share of it).</summary>
        public const double FlickerDepth = 0.15;

        /// <summary>How far a flame wanders from its point, metres.</summary>
        public const double WanderMetres = 0.025;

        /// <summary>The sun's light colour the picture shows sunlit white as (high sun, linear, luminance 1).</summary>
        public static readonly Vec3d SunWhite = Normalised(GlobeSkyLight.SunLight(1.0, 1.0));

        /// <summary>A flame's light colour, linear, luminance 1: the black body against the sun's white, shown as the sun's light is.</summary>
        public static readonly Vec3d FlameColour = Against(FlameKelvin);

        /// <summary>Coals' glow colour, linear, luminance 1.</summary>
        public static readonly Vec3d CoalColour = Against(CoalKelvin);

        /// <summary>
        /// Luminous intensity, candela: a pitch torch 150 (of the order of 100 to 200), a brazier
        /// 300 and a campfire 400 (several hundred), a horn lantern 10 (a candle or small oil
        /// lamp seen through horn).
        /// </summary>
        public static double Candela(GlobeFireKind kind)
        {
            switch (kind)
            {
                case GlobeFireKind.Brazier: return 300.0;
                case GlobeFireKind.Campfire: return 400.0;
                case GlobeFireKind.LanternPost: return 10.0;
                default: return 150.0;
            }
        }

        /// <summary>Whether a kind burns sheltered from the rain: a wall torch under the eaves, a lantern behind its horn.</summary>
        public static bool Sheltered(GlobeFireKind kind) => kind == GlobeFireKind.WallTorch || kind == GlobeFireKind.LanternPost;

        /// <summary>
        /// How much of its light a fire keeps in rain or snow falling at <paramref name="rate"/> mm/h
        /// (water): exp(-rate x exposure / r0), r0 by its fuel (a campfire's open logs 4 mm/h, a
        /// brazier 6, a pitch torch 12), exposure 1 in the open and 0.15 sheltered; a lantern
        /// behind its horn keeps all of it. A downpour all but puts out a campfire; a torch under
        /// the eaves gutters a little.
        /// </summary>
        public static double RainKeeps(GlobeFireKind kind, double rate)
        {
            if (kind == GlobeFireKind.LanternPost || !(rate > 0.0))
            {
                return 1.0;
            }

            double r0 = kind == GlobeFireKind.Campfire ? 4.0 : kind == GlobeFireKind.Brazier ? 6.0 : 12.0;
            return Math.Exp(-rate * (Sheltered(kind) ? 0.15 : 1.0) / r0);
        }

        /// <summary>A candle-lit window's luminance through the glass, cd/m^2 (a few candela through about half a square metre of pane).</summary>
        public const double WindowLuminance = 6.0;

        /// <summary>A horn lantern's panes, cd/m^2 (its 10 cd through about 0.08 m^2 of horn).</summary>
        public const double LanternPaneLuminance = 120.0;

        /// <summary>Glowing coals, cd/m^2.</summary>
        public const double CoalLuminance = 400.0;

        /// <summary>The size of the flame card drawn for a kind (the pack's Flame is 0.35 m tall at 1); 0: no flame card (the lantern's light is its panes).</summary>
        public static double FlameScale(GlobeFireKind kind)
        {
            switch (kind)
            {
                case GlobeFireKind.Brazier: return 1.8;
                case GlobeFireKind.Campfire: return 2.4;
                case GlobeFireKind.LanternPost: return 0.0;
                default: return 1.0;
            }
        }

        /// <summary>How far a kind's real light reaches, metres (where URP's window takes it to nothing).</summary>
        public static double Range(GlobeFireKind kind)
        {
            switch (kind)
            {
                case GlobeFireKind.Brazier: return 40.0;
                case GlobeFireKind.Campfire: return 45.0;
                case GlobeFireKind.LanternPost: return 12.0;
                default: return 30.0;
            }
        }

        /// <summary>A light's seed (0 to 1) from its identity: <paramref name="salt"/> keeps sources apart (the layout, an authored scene).</summary>
        public static double Seed(int salt, int id) => GlobeNoise.Hash3(id, salt, 4099, 20261222);

        /// <summary>The light's delay after the sun crosses the day's limit, days.</summary>
        public static double DelayDays(double seed) => seed * MaxDelayDays;

        /// <summary>
        /// Exactly whether a light of seed <paramref name="seed"/> at <paramref name="place"/>
        /// burns at <paramref name="instantDays"/>: the sky query a delay ago.
        /// </summary>
        public static bool LitExact(SkyDefinition sky, ReleaseStamps stamps, GlobePlace place, double instantDays, double seed)
        {
            SkyAnswer then = SkyQuery.At(sky, stamps, place, instantDays - DelayDays(seed));
            return then.SunAltitude < sky.DayMinAltitude;
        }

        /// <summary>
        /// How lit (0 to 1) a light of seed <paramref name="seed"/> at <paramref name="place"/>
        /// is, from the sun's direction now and how it moves (<paramref name="sunRatePerDay"/>,
        /// ground frame): the sun a delay ago, below the day's limit, with a ramp of a twentieth
        /// of a degree of the sun. What the shaders and the flames use (GlobeFire.hlsl).
        /// </summary>
        public static double Lit(Vec3d place, Vec3d sun, Vec3d sunRatePerDay, double seed, double dayMinAltitude)
        {
            Vec3d then = (sun - sunRatePerDay * DelayDays(seed)).Normalized();
            double s = Vec3d.Dot(place, then);
            double limit = Math.Sin(dayMinAltitude);
            return GlobeNoise.SmoothStep(limit + RampSine, limit - RampSine, s);
        }

        /// <summary>Half the lit rule's ramp, as a sine (a twentieth of a degree of the sun, about 12 game seconds).</summary>
        public const double RampSine = 0.00087;

        /// <summary>The sun's direction's rate of change, per day, at <paramref name="instantDays"/> (a minute either side).</summary>
        public static Vec3d SunRate(SkyDefinition sky, ReleaseStamps stamps, double instantDays)
        {
            const double h = 1.0 / 1440.0;
            var any = GlobePlace.FromDirection(new Vec3d(0.0, 0.0, 1.0));
            Vec3d a = SkyQuery.At(sky, stamps, any, instantDays - h).SunDirection;
            Vec3d b = SkyQuery.At(sky, stamps, any, instantDays + h).SunDirection;
            return (b - a) * (1.0 / (2.0 * h));
        }

        /// <summary>The flicker of a light of seed <paramref name="seed"/> at <paramref name="seconds"/>: 1 +- <see cref="FlickerDepth"/>, smooth.</summary>
        public static double Flicker(double seed, double seconds)
        {
            double p = seed * 2.0 * Math.PI;
            double n = 0.5 * Math.Sin(2.0 * Math.PI * 1.31 * seconds + p * 7.0)
                     + 0.3 * Math.Sin(2.0 * Math.PI * 2.93 * seconds + p * 13.0)
                     + 0.2 * Math.Sin(2.0 * Math.PI * 6.07 * seconds + p * 29.0);
            return 1.0 + FlickerDepth * n;
        }

        /// <summary>How far the flame has wandered from its point (east-ish, up, north-ish in its own frame), metres, within <see cref="WanderMetres"/> each way.</summary>
        public static Vec3d Wander(double seed, double seconds)
        {
            double p = seed * 2.0 * Math.PI;
            double x = 0.6 * Math.Sin(2.0 * Math.PI * 0.71 * seconds + p * 3.0) + 0.4 * Math.Sin(2.0 * Math.PI * 1.93 * seconds + p * 11.0);
            double y = 0.6 * Math.Sin(2.0 * Math.PI * 0.89 * seconds + p * 5.0) + 0.4 * Math.Sin(2.0 * Math.PI * 2.41 * seconds + p * 17.0);
            double z = 0.6 * Math.Sin(2.0 * Math.PI * 0.67 * seconds + p * 19.0) + 0.4 * Math.Sin(2.0 * Math.PI * 1.79 * seconds + p * 23.0);
            return new Vec3d(x, y, z) * WanderMetres;
        }

        private static Vec3d Against(double kelvin)
        {
            Vec3d c = GlobeBlackBody.RelativeTo(kelvin, SkyPalette.StarKelvin);
            return Normalised(new Vec3d(c.X * SunWhite.X, c.Y * SunWhite.Y, c.Z * SunWhite.Z));
        }

        private static Vec3d Normalised(Vec3d c) => c * (1.0 / GlobeSkyLight.Luminance(c));
    }
}
