using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The sky's light on level ground in lux, from real figures, so firelight (given in
    /// candela) can be set in the game's own light units: the game's light is the eye's
    /// rendering of the real light (a day is not forty thousand times a moonlit night on screen),
    /// so a flame's candela are turned into game units by <see cref="GameUnitsPerLux"/>, the
    /// game's level light over the real one at the same place and hour. A torch then stands
    /// to the moonlit ground round it as it would in the world: blinding under the far moon,
    /// plain under the near moon, nothing by day. Plain C#.
    /// <para>
    /// The figures: daylight and twilight on level ground under a clear sky by the sun's
    /// altitude (the usual table for the Earth's sun, from about 105,000 lux overhead through
    /// about 500 lux at sunset, 3.4 lux at the end of civil twilight, 0.008 at the end of
    /// nautical and 0.0008 at the end of astronomical), scaled by the amber dwarf's light against
    /// the sun's (its flux, 0.925 of the Earth's, times its luminous efficacy: <see cref="LightRatio"/>); the full moon overhead at
    /// its mean distance, 0.26 lux for the Earth's moon, scaled by the two moons' apparent
    /// areas, the star's light ratio, the moon's brightness for its distance, its phase (a Lambert
    /// sphere's) and the world's shadow; and 0.002 lux of starlight and airglow.
    /// </para>
    /// </summary>
    public static class GlobePhysicalLight
    {
        /// <summary>The Earth's sun's temperature, for scaling the Earth's figures.</summary>
        public const double SolKelvin = 5772.0;

        /// <summary>The Earth's full moon overhead at its mean distance, lux.</summary>
        public const double EarthFullMoonLux = 0.26;

        /// <summary>The Earth's moon's radius over its mean distance (1,737 km / 384,400 km).</summary>
        public const double EarthMoonAngularRadius = 1737.4 / 384400.0;

        /// <summary>Starlight and airglow on a clear moonless night, lux.</summary>
        public const double StarlightLux = 0.002;

        private static readonly double[] TableAltitudes = { -18.0, -12.0, -9.0, -6.0, -4.0, -2.0, 0.0, 2.0, 5.0, 10.0, 20.0, 30.0, 45.0, 60.0, 90.0 };
        private static readonly double[] TableLux = { 0.0008, 0.008, 0.1, 3.4, 35.0, 160.0, 500.0, 1500.0, 4500.0, 11000.0, 27000.0, 45000.0, 70000.0, 88000.0, 105000.0 };

        /// <summary>The amber dwarf's lumens per watt against the Earth's sun's (about 0.38 at 3,432 K).</summary>
        public static readonly double EfficacyRatio = GlobeBlackBody.Efficacy(SkyPalette.StarKelvin) / GlobeBlackBody.Efficacy(SolKelvin);

        /// <summary>The star's flux at the world against the Earth's sun's at the Earth: 1,259 over 1,361 W/m2 (0.925, the director's ruling; climate5's star).</summary>
        public const double FluxRatio = 0.925;

        /// <summary>The star's light at the world against the Earth's sun's: flux times efficacy (about 0.352; overhead about 37,000 lux).</summary>
        public static readonly double LightRatio = FluxRatio * EfficacyRatio;

        /// <summary>Daylight and twilight on level ground under the Earth's sun at an altitude (degrees), lux, clear sky.</summary>
        public static double EarthDaylightLux(double sunAltitudeDegrees)
        {
            if (sunAltitudeDegrees <= TableAltitudes[0])
            {
                return 0.0;
            }

            int i = 0;
            while (i < TableAltitudes.Length - 2 && sunAltitudeDegrees > TableAltitudes[i + 1])
            {
                i++;
            }

            double t = Math.Min(1.0, (sunAltitudeDegrees - TableAltitudes[i]) / (TableAltitudes[i + 1] - TableAltitudes[i]));
            return Math.Exp(Math.Log(TableLux[i]) + (Math.Log(TableLux[i + 1]) - Math.Log(TableLux[i])) * t);
        }

        /// <summary>The fraction of a full moon's light at a phase angle past new (pi = full): a Lambert sphere's phase law.</summary>
        public static double MoonPhaseLaw(double moonPhaseAngle)
        {
            double past = moonPhaseAngle % (2.0 * Math.PI);
            double a = Math.Min(Math.PI, Math.Abs(Math.PI - (past < 0.0 ? past + 2.0 * Math.PI : past)));
            return (Math.Sin(a) + (Math.PI - a) * Math.Cos(a)) / Math.PI;
        }

        /// <summary>The moon's light on level ground at <paramref name="place"/>, lux.</summary>
        public static double MoonLux(Vec3d place, in SkyAnswer answer, SkyDefinition sky)
        {
            double sine = GlobeSkyLight.MoonSine(place, answer);
            if (sine <= 0.0)
            {
                return 0.0;
            }

            double area = Math.Pow(sky.MoonRadius / sky.MoonSemiMajorAxis / EarthMoonAngularRadius, 2.0);
            double shadow = Math.Min(1.0, Math.Max(0.0, answer.MoonShadow));
            return EarthFullMoonLux * area * LightRatio * GlobeSkyLight.MoonBrightness(sky, answer)
                * MoonPhaseLaw(answer.MoonPhaseAngle) * (1.0 - shadow * 0.9999) * sine;
        }

        /// <summary>The sky's whole light on level ground at <paramref name="place"/>, lux: daylight (less what an eclipse hides), the moon, the stars.</summary>
        public static double LevelLux(Vec3d place, in SkyAnswer answer, SkyDefinition sky)
        {
            double sunAltitude = Math.Asin(Math.Max(-1.0, Math.Min(1.0, Vec3d.Dot(place, answer.SunDirection)))) * 180.0 / Math.PI;
            double day = EarthDaylightLux(sunAltitude) * LightRatio * Math.Max(1e-4, GlobeSkyLight.SunShown(answer));
            return day + MoonLux(place, answer, sky) + StarlightLux;
        }

        /// <summary>The game's linear light units per lux at <paramref name="place"/> now: the game's level light over the real one.</summary>
        public static double GameUnitsPerLux(Vec3d place, in SkyAnswer answer, SkyDefinition sky) =>
            GlobeSkyLight.Luminance(GlobeSkyLight.LevelLight(place, answer, sky, GlobeSkyLight.SunScale(answer))) / LevelLux(place, answer, sky);
    }
}
