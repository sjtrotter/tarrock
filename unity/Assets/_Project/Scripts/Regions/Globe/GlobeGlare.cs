using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The eye's glare round a bright light at night: light scattered inside the eye lays a
    /// veil round the source, by the CIE disability-glare law (Stiles-Holladay): veiling
    /// luminance 10 E / theta^2 cd/m^2 for E lux at the eye and theta degrees from the source
    /// (1 degree out); inside 1 degree the CIE general glare function's core, 10 E / theta^3,
    /// which meets it at 1 degree; inside 0.1 degree (where that function stops) held flat. The
    /// veil is drawn out to where it falls under <see cref="VisibleShare"/> of the adapted
    /// level (a white surface under the sky's level light), so by day, when that level is
    /// thousands of times higher, it shrinks to nothing by the arithmetic alone. Veils add.
    /// Plain C#, mirrored by GlobeFarLight.shader's veil pass.
    /// </summary>
    public static class GlobeGlare
    {
        /// <summary>The veil is drawn while it is at least this share of the adapted level.</summary>
        public const double VisibleShare = 0.02;

        /// <summary>Inside this angle (degrees) the veil is held flat (where the CIE function stops).</summary>
        public const double InnerDegrees = 0.1;

        /// <summary>The widest a veil is drawn, pixels (a near fire's veil reaches tens of degrees: it is cut here, faded over its outer part so no edge shows).</summary>
        public const double MaxRadiusPixels = 200.0;

        /// <summary>The veiling luminance, cd/m^2, <paramref name="thetaDegrees"/> from a source giving <paramref name="lux"/> at the eye.</summary>
        public static double VeilLuminance(double lux, double thetaDegrees)
        {
            double t = Math.Max(thetaDegrees, InnerDegrees);
            return t >= 1.0 ? 10.0 * lux / (t * t) : 10.0 * lux / (t * t * t);
        }

        /// <summary>The adapted level as a luminance, cd/m^2: a white surface under <paramref name="levelLux"/>.</summary>
        public static double AdaptedLuminance(double levelLux) => levelLux / Math.PI;

        /// <summary>A veil reaching no farther than this (degrees) lies under its source's own spot (the far point's few pixels, the flame): it is not drawn.</summary>
        public const double MinDrawnDegrees = 0.2;

        /// <summary>
        /// How far out (degrees) the veil of a source giving <paramref name="lux"/> stays at
        /// least <see cref="VisibleShare"/> of the level <paramref name="levelLux"/> adapts the
        /// eye to, by the law alone; 0 if not even its flat middle does.
        /// </summary>
        public static double LawRadiusDegrees(double lux, double levelLux)
        {
            double q = 10.0 * lux / (VisibleShare * AdaptedLuminance(levelLux));
            if (q >= 1.0)
            {
                return Math.Sqrt(q);
            }

            double t = Math.Pow(q, 1.0 / 3.0);
            return t >= InnerDegrees ? t : 0.0;
        }

        /// <summary>The veil's drawn radius, degrees: the law's, or 0 if that lies under the source's own spot (<see cref="MinDrawnDegrees"/>).</summary>
        public static double RadiusDegrees(double lux, double levelLux)
        {
            double r = LawRadiusDegrees(lux, levelLux);
            return r >= MinDrawnDegrees ? r : 0.0;
        }
    }
}
