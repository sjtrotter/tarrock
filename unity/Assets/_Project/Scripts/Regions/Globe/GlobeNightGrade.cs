using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The night's grade by the eye's state of adaptation (ruling, 2026-12-23): how colourless,
    /// blue and flat the picture looks belongs to how much light the eye works in, not to the sky's
    /// "night band". Mesopic vision spans roughly 0.005 to 5 cd/m2 of scene luminance (CIE 191:2010
    /// takes the mesopic range as about 0.005 to 5 cd/m2): below it the rods alone see (no colour),
    /// above it the cones alone (full colour). The grade's weight is 1 at the scotopic end, 0 at the
    /// photopic end, smooth in log luminance between.
    /// <para>
    /// For ordinary ground (albedo about 0.2, diffuse: L = albedo E / pi) that is an illuminance of
    /// about 0.08 to 80 lux: a full moon's ground (0.1 to 0.3 lux) sits deep in the rod end and is
    /// nearly colourless, a campfire's lit ground a few metres off (tens of lux) is in colour. The
    /// eye's step reads each pixel's own luminance (local adaptation), so both show in one frame; on
    /// ground lit evenly that luminance is the adapted illuminance's. The weight is a function of
    /// luminance (so of lux) only: the same lux from the moon or from twilight grades the same.
    /// GlobeEye.shader carries the same curve. Plain C#.
    /// </para>
    /// </summary>
    public static class GlobeNightGrade
    {
        /// <summary>The mesopic range's dark end, cd/m2: below it, rod vision only.</summary>
        public const double ScotopicLuminance = 0.005;

        /// <summary>The mesopic range's bright end, cd/m2: above it, cone vision only.</summary>
        public const double PhotopicLuminance = 5.0;

        /// <summary>Ordinary ground's albedo, for stating the range in lux.</summary>
        public const double GroundAlbedo = 0.2;

        /// <summary>The grade's weight (1 colourless and blue, 0 none) for a scene luminance in cd/m2.</summary>
        public static double Weight(double luminance)
        {
            double lo = Math.Log10(ScotopicLuminance), hi = Math.Log10(PhotopicLuminance);
            return 1.0 - GlobeNoise.SmoothStep(lo, hi, Math.Log10(Math.Max(luminance, 1e-9)));
        }

        /// <summary>The luminance (cd/m2) of diffuse ground of <paramref name="albedo"/> lit at <paramref name="lux"/>.</summary>
        public static double GroundLuminance(double lux, double albedo = GroundAlbedo) => albedo * lux / Math.PI;

        /// <summary>The grade's weight for ordinary ground lit at <paramref name="lux"/>.</summary>
        public static double WeightAtLux(double lux) => Weight(GroundLuminance(lux));

        /// <summary>The illuminance (lux) at which ordinary ground shows <paramref name="luminance"/> cd/m2.</summary>
        public static double LuxFor(double luminance, double albedo = GroundAlbedo) => Math.PI * luminance / albedo;
    }
}
