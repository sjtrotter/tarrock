using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A black body's colour and light, worked out from Planck's law and the CIE 1931 2-degree
    /// colour matching functions (the multi-lobe fit of Wyman, Sloan and Shirley, 2013): its
    /// chromaticity, its colour as an eye adapted to another black body sees it (Bradford
    /// adaptation, then linear sRGB), and the luminous efficacy of its light. Plain C#; used for
    /// the colour of firelight against the sun's white and for the sun's lumens per watt.
    /// </summary>
    public static class GlobeBlackBody
    {
        private const double H = 6.62607015e-34;
        private const double C = 2.99792458e8;
        private const double K = 1.380649e-23;

        // CIE XYZ to linear sRGB (D65).
        private static readonly double[,] XyzToRgb =
        {
            { 3.2404542, -1.5371385, -0.4985314 },
            { -0.9692660, 1.8760108, 0.0415560 },
            { 0.0556434, -0.2040259, 1.0572252 },
        };

        private static readonly double[,] Bradford =
        {
            { 0.8951, 0.2664, -0.1614 },
            { -0.7502, 1.7135, 0.0367 },
            { 0.0389, -0.0685, 1.0296 },
        };

        private static readonly double[,] BradfordInverse = Invert(Bradford);

        /// <summary>The D65 white (sRGB's), XYZ with Y = 1.</summary>
        public static readonly Vec3d D65 = new Vec3d(0.95047, 1.0, 1.08883);

        /// <summary>Spectral radiance of a black body at <paramref name="kelvin"/>, wavelength in nanometres (W sr^-1 m^-3).</summary>
        public static double Planck(double nanometres, double kelvin)
        {
            double l = nanometres * 1e-9;
            return 2.0 * H * C * C / (l * l * l * l * l) / (Math.Exp(H * C / (l * K * kelvin)) - 1.0);
        }

        /// <summary>The CIE 1931 x-bar, y-bar, z-bar at a wavelength (nm), the multi-lobe fit.</summary>
        public static Vec3d MatchingFunctions(double nm)
        {
            double x = 1.056 * Lobe(nm, 599.8, 37.9, 31.0) + 0.362 * Lobe(nm, 442.0, 16.0, 26.7) - 0.065 * Lobe(nm, 501.1, 20.4, 26.2);
            double y = 0.821 * Lobe(nm, 568.8, 46.9, 40.5) + 0.286 * Lobe(nm, 530.9, 16.3, 31.1);
            double z = 1.217 * Lobe(nm, 437.0, 11.8, 36.0) + 0.681 * Lobe(nm, 459.0, 26.0, 13.8);
            return new Vec3d(x, y, z);
        }

        /// <summary>The black body's colour, XYZ scaled to Y = 1.</summary>
        public static Vec3d Xyz(double kelvin)
        {
            double x = 0.0, y = 0.0, z = 0.0;
            for (double nm = 360.0; nm <= 830.0; nm += 1.0)
            {
                double p = Planck(nm, kelvin);
                Vec3d m = MatchingFunctions(nm);
                x += p * m.X;
                y += p * m.Y;
                z += p * m.Z;
            }

            return new Vec3d(x / y, 1.0, z / y);
        }

        /// <summary>
        /// The colour of a black body at <paramref name="kelvin"/> as an eye fully adapted to a
        /// black body at <paramref name="whiteKelvin"/> sees it, linear sRGB, scaled to Rec. 709
        /// luminance 1 (so a light of this colour and strength s gives luminance s). Its own
        /// white comes out white.
        /// </summary>
        public static Vec3d RelativeTo(double kelvin, double whiteKelvin)
        {
            Vec3d adapted = Adapt(Xyz(kelvin), Xyz(whiteKelvin), D65);
            Vec3d rgb = Mul(XyzToRgb, adapted);
            rgb = new Vec3d(Math.Max(0.0, rgb.X), Math.Max(0.0, rgb.Y), Math.Max(0.0, rgb.Z));
            double lum = 0.2126 * rgb.X + 0.7152 * rgb.Y + 0.0722 * rgb.Z;
            return rgb * (1.0 / lum);
        }

        /// <summary>
        /// The colour of a black body at <paramref name="kelvin"/> as an eye half adapted to it sees
        /// it (the eye's white halfway, in XYZ, between sRGB's D65 and the body's own white; Bradford),
        /// display (sRGB-encoded) values with the largest channel 1. At 3,500 K it gives (1, 0.881,
        /// 0.715), the warm white the sun's tint was first set to by eye (1, 0.88, 0.75).
        /// </summary>
        public static Vec3d HalfAdaptedDisplay(double kelvin)
        {
            Vec3d w = Xyz(kelvin);
            Vec3d eye = (w + D65) * 0.5;
            Vec3d rgb = Mul(XyzToRgb, Adapt(w, eye, D65));
            double max = Math.Max(rgb.X, Math.Max(rgb.Y, rgb.Z));
            return new Vec3d(Encode(Math.Max(0.0, rgb.X) / max), Encode(Math.Max(0.0, rgb.Y) / max), Encode(Math.Max(0.0, rgb.Z) / max));
        }

        /// <summary>Luminous efficacy of a black body's whole radiation, lumens per watt (683 x the V-weighted share).</summary>
        public static double Efficacy(double kelvin)
        {
            double all = 0.0, seen = 0.0;
            for (double nm = 50.0; nm <= 200000.0; nm += nm < 2000.0 ? 1.0 : 20.0)
            {
                double step = nm < 2000.0 ? 1.0 : 20.0;
                double p = Planck(nm, kelvin) * step;
                all += p;
                seen += p * MatchingFunctions(nm).Y;
            }

            return 683.0 * seen / all;
        }

        /// <summary>Bradford chromatic adaptation of <paramref name="xyz"/> from white <paramref name="from"/> to white <paramref name="to"/>.</summary>
        public static Vec3d Adapt(Vec3d xyz, Vec3d from, Vec3d to)
        {
            Vec3d s = Mul(Bradford, from), d = Mul(Bradford, to), c = Mul(Bradford, xyz);
            return Mul(BradfordInverse, new Vec3d(c.X * d.X / s.X, c.Y * d.Y / s.Y, c.Z * d.Z / s.Z));
        }

        private static double Encode(double x) => x <= 0.0031308 ? 12.92 * x : 1.055 * Math.Pow(x, 1.0 / 2.4) - 0.055;

        private static double Lobe(double x, double mu, double below, double above)
        {
            double t = (x - mu) / (x < mu ? below : above);
            return Math.Exp(-0.5 * t * t);
        }

        private static Vec3d Mul(double[,] m, Vec3d v) => new Vec3d(
            m[0, 0] * v.X + m[0, 1] * v.Y + m[0, 2] * v.Z,
            m[1, 0] * v.X + m[1, 1] * v.Y + m[1, 2] * v.Z,
            m[2, 0] * v.X + m[2, 1] * v.Y + m[2, 2] * v.Z);

        private static double[,] Invert(double[,] m)
        {
            double a = m[0, 0], b = m[0, 1], c = m[0, 2], d = m[1, 0], e = m[1, 1], f = m[1, 2], g = m[2, 0], h = m[2, 1], i = m[2, 2];
            double det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
            return new[,]
            {
                { (e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det },
                { (f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det },
                { (d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det },
            };
        }
    }
}
