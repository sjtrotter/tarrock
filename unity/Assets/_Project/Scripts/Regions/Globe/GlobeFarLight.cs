using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Light seen from afar as a point (GlobeFarLight.shader). A flame, a lantern or a building's
    /// lit windows, once smaller than a few pixels, is drawn as a point source: its light at the
    /// eye is its candela over the distance squared, times the haze's transmission (lux),
    /// turned into game units by GlobePhysicalLight.GameUnitsPerLux like everything else, and
    /// spread over a fixed soft disc of <see cref="FootprintRadiusPixels"/> so it keeps its light
    /// at any distance and any field of view. Its near form (the flame card, the window mask)
    /// gives way to it between <see cref="CardFadeStartPixels"/> and
    /// <see cref="CardFadeEndPixels"/>, each carrying the same light, so nothing pops. The stars
    /// are put on the same scale (<see cref="BrightestStarLux"/>). Plain C#, mirrored by the
    /// shaders.
    /// </summary>
    public static class GlobeFarLight
    {
        /// <summary>The soft disc's radius, pixels: about 2.5 pixels across, whatever the distance or the lens.</summary>
        public const double FootprintRadiusPixels = 1.25;

        /// <summary>Above this many pixels tall a source is drawn whole (the card, the mask).</summary>
        public const double CardFadeStartPixels = 3.5;

        /// <summary>Below this many pixels tall it is drawn only as a point.</summary>
        public const double CardFadeEndPixels = 2.0;

        /// <summary>The brightest star's light on the ground, lux (Sirius gives about 1e-5).</summary>
        public const double BrightestStarLux = 1.0e-5;

        /// <summary>A candle-lit window through its glass, candela (GlobeFire.WindowLuminance over about half a square metre).</summary>
        public const double WindowCandela = 3.0;

        /// <summary>The integral of the disc's profile over the disc, square pixels (pi R^2 / 2).</summary>
        public static double FootprintPixels => Math.PI * FootprintRadiusPixels * FootprintRadiusPixels / 2.0;

        /// <summary>The disc's profile at <paramref name="rPixels"/> from its middle: 1 - r^2/R^2, 1 in the middle, 0 at the rim.</summary>
        public static double Profile(double rPixels)
        {
            double q = rPixels / FootprintRadiusPixels;
            return q >= 1.0 ? 0.0 : 1.0 - q * q;
        }

        /// <summary>A point source's light at the eye, lux: candela over metres squared, times the haze's transmission.</summary>
        public static double Illuminance(double candela, double metres, double transmission) =>
            candela * transmission / (metres * metres);

        /// <summary>The solid angle one pixel subtends at the middle of a picture <paramref name="screenHeight"/> pixels tall with vertical field <paramref name="fovYRadians"/>, steradians.</summary>
        public static double PixelSolidAngle(double fovYRadians, int screenHeight)
        {
            double a = 2.0 * Math.Tan(0.5 * fovYRadians) / screenHeight;
            return a * a;
        }

        /// <summary>
        /// The value drawn at the disc's middle (linear game units, before the eye) for light
        /// <paramref name="illuminanceGame"/> at the eye (lux times game units per lux): a
        /// surface of luminance L seen over solid angle W gives L W at the eye, and the game
        /// draws luminance L as pi k L, so the value is pi E / W spread by the profile.
        /// </summary>
        public static double DrawnPeak(double illuminanceGame, double pixelSolidAngle) =>
            Math.PI * illuminanceGame / (pixelSolidAngle * FootprintPixels);

        /// <summary>How much of a source of <paramref name="sizeMetres"/> is drawn as the point (the rest as its card or mask), at <paramref name="metresPerPixel"/>.</summary>
        public static double PointWeight(double sizeMetres, double metresPerPixel) =>
            1.0 - GlobeNoise.SmoothStep(CardFadeEndPixels, CardFadeStartPixels, sizeMetres / metresPerPixel);

        /// <summary>A building's lit windows summed into one point, candela (the cottage's two windows, the inn's eight seen from a side); 0 if it has none.</summary>
        public static double BuildingCandela(GlobeAsset asset) =>
            asset == GlobeAsset.Cottage ? 2.0 * WindowCandela : asset == GlobeAsset.Inn ? 8.0 * WindowCandela : 0.0;

        /// <summary>The star field's shape (smoothstep from its size in to 0.35 of it) integrated over the sky, in units of its size squared.</summary>
        public static readonly double StarShapeArea = IntegrateStarShape();

        /// <summary>
        /// The value at a star's middle (linear game units, before the eye) for a star of
        /// <paramref name="lux"/> drawn with angular size <paramref name="sizeRadians"/>.
        /// </summary>
        public static double StarPeak(double lux, double unitsPerLux, double sizeRadians) =>
            Math.PI * lux * unitsPerLux / (StarShapeArea * sizeRadians * sizeRadians);

        /// <summary>The star shape's value at <paramref name="r"/> sizes from its middle (GlobeSky.shader Stars).</summary>
        public static double StarShape(double r) => GlobeNoise.SmoothStep(1.0, 0.35, r);

        private static double IntegrateStarShape()
        {
            const int N = 20000;
            double sum = 0.0;
            for (int i = 0; i < N; i++)
            {
                double r = (i + 0.5) / N;
                sum += StarShape(r) * r;
            }

            return 2.0 * Math.PI * sum / N;
        }
    }
}
