using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The sky's colours by the sun's altitude at the camera's own place (bench PAL and
    /// palette()): zenith, horizon, the horizon on the sun's side, and the sun's disc.
    /// Colours are display (sRGB) values, as the bench writes them; the shaders convert.
    /// The sun's own colour (<see cref="SunTint"/>) lives here too.
    /// </summary>
    public static class SkyPalette
    {
        /// <summary>The sun's temperature: the amber dwarf, 3,432 K (3,500 K x 0.925^0.25: the same radius and distance, 0.925 of the luminosity, the director's ruling; climate5's star, 1,259 W/m2 at the world).</summary>
        public const double StarKelvin = 3432.0;

        /// <summary>
        /// The sun's colour at high sun, relative to the bench's white sun: the black body at
        /// <see cref="StarKelvin"/> seen by a half-adapted eye (GlobeBlackBody.HalfAdaptedDisplay:
        /// 1, 0.876, 0.703 at 3,432 K), a warm white; the full black-body colour would read too
        /// orange. It tints the sun's disc and its direct light (GlobeLight in GlobeCommon.hlsl
        /// reads it as _GlobeSunTint); the low sun's reddening is laid on top. The final look is the
        /// art direction's to settle (art-audio.md).
        /// </summary>
        public static readonly Vec3d SunTint = GlobeBlackBody.HalfAdaptedDisplay(StarKelvin);

        // The direct sun's colour by the sun's height, before the tint (the bench's shade()):
        // red-orange at the horizon to white by about 24 degrees up.
        private static readonly Vec3d LowSun = new Vec3d(1.0, 0.46, 0.22);
        private static readonly Vec3d HighSun = new Vec3d(1.0, 0.95, 0.86);

        private static readonly double[] Altitudes = { -18.0, -10.0, -4.0, 0.0, 5.0, 20.0, 90.0 };

        private static readonly double[,] Table =
        {
            // zenith rgb, horizon rgb, sun-side horizon rgb, sun disc rgb
            { 0.010, 0.014, 0.035, 0.030, 0.034, 0.060, 0.040, 0.036, 0.060, 0.0, 0.0, 0.0 },
            { 0.030, 0.045, 0.110, 0.10, 0.10, 0.17, 0.22, 0.13, 0.15, 0.0, 0.0, 0.0 },
            { 0.08, 0.12, 0.27, 0.38, 0.31, 0.37, 0.78, 0.40, 0.28, 0.3, 0.1, 0.05 },
            { 0.16, 0.24, 0.47, 0.74, 0.58, 0.50, 1.00, 0.56, 0.30, 1.0, 0.55, 0.25 },
            { 0.24, 0.37, 0.65, 0.84, 0.77, 0.67, 1.00, 0.74, 0.46, 1.0, 0.80, 0.55 },
            { 0.27, 0.45, 0.77, 0.78, 0.83, 0.86, 0.93, 0.90, 0.82, 1.0, 0.95, 0.85 },
            { 0.25, 0.43, 0.78, 0.76, 0.82, 0.87, 0.86, 0.88, 0.88, 1.0, 0.97, 0.90 },
        };

        /// <summary>
        /// The direct sunlight's colour at a place where the sun stands at sine
        /// <paramref name="sinAltitude"/>: the low sun's reddening over <see cref="SunTint"/>
        /// (mirror of GlobeLight in GlobeCommon.hlsl).
        /// </summary>
        public static Vec3d DirectSun(double sinAltitude)
        {
            double warm = GlobeNoise.SmoothStep(0.0, 0.4, sinAltitude);
            Vec3d c = LowSun + (HighSun - LowSun) * warm;
            return new Vec3d(c.X * SunTint.X, c.Y * SunTint.Y, c.Z * SunTint.Z);
        }

        /// <summary>The sun's disc at a sun altitude in degrees: the table's disc colour, tinted.</summary>
        public static Vec3d SunDisc(double sunAltitudeDegrees)
        {
            Vec3d c = Evaluate(sunAltitudeDegrees, 3);
            return new Vec3d(c.X * SunTint.X, c.Y * SunTint.Y, c.Z * SunTint.Z);
        }

        /// <summary>Colour <paramref name="slot"/> (0 zenith, 1 horizon, 2 sun-side horizon, 3 disc, untinted) at a sun altitude in degrees.</summary>
        public static Vec3d Evaluate(double sunAltitudeDegrees, int slot)
        {
            int i = 0;
            while (i < Altitudes.Length - 2 && sunAltitudeDegrees > Altitudes[i + 1])
            {
                i++;
            }

            double t = Math.Min(1.0, Math.Max(0.0, (sunAltitudeDegrees - Altitudes[i]) / (Altitudes[i + 1] - Altitudes[i])));
            int c = slot * 3;
            return new Vec3d(
                Table[i, c] + (Table[i + 1, c] - Table[i, c]) * t,
                Table[i, c + 1] + (Table[i + 1, c + 1] - Table[i, c + 1]) * t,
                Table[i, c + 2] + (Table[i + 1, c + 2] - Table[i, c + 2]) * t);
        }
    }
}
