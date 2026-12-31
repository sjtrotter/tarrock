using System;

namespace Tarrock.Weather
{
    /// <summary>
    /// The small maths of the weather query, operation for operation as
    /// tools/climate-vectors/weather-query.mjs writes it (the golden answers depend on it).
    /// </summary>
    internal static class WeatherMath
    {
        public const double Tau = 2.0 * Math.PI;
        private const double Sqrt2 = 1.4142135623730951;

        public static double Clamp(double x, double a, double b) => x < a ? a : (x > b ? b : x);

        /// <summary>
        /// The share of the sky's hemisphere (cosine-weighted) a level place sees through a round
        /// opening of radius <paramref name="openingRadius"/> m at <paramref name="height"/> m above it,
        /// its axis <paramref name="distance"/> m away along the ground: the view factor from a
        /// differential level element to a parallel disc, F = 1/2 [1 - (1 + H^2 - Q^2) / sqrt((1 + H^2 + Q^2)^2 - 4 Q^2)],
        /// H = h / r, Q = R / r (written in metres, so it holds on the axis, where F = R^2 / (R^2 + h^2)).
        /// </summary>
        public static double DiskViewFactor(double distance, double openingRadius, double height)
        {
            double r2 = distance * distance, R2 = openingRadius * openingRadius, h2 = Math.Max(height, 1e-6) * Math.Max(height, 1e-6);
            double a = r2 + h2;
            double den = Math.Sqrt(Math.Max((a + R2) * (a + R2) - 4.0 * R2 * r2, 1e-24));
            return Clamp(0.5 * (1.0 - (a - R2) / den), 0.0, 1.0);
        }

        public static double SmoothStep(double a, double b, double x)
        {
            double t = Clamp((x - a) / (b - a), 0.0, 1.0);
            return t * t * (3.0 - 2.0 * t);
        }

        /// <summary>Numerical Recipes' erfcc: fractional error under 1.2e-7 everywhere.</summary>
        public static double Erfc(double x)
        {
            double z = Math.Abs(x), t = 1.0 / (1.0 + 0.5 * z);
            double r = t * Math.Exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807
                + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
            return x >= 0.0 ? r : 2.0 - r;
        }

        /// <summary>The standard normal density.</summary>
        public static double Density(double x) => Math.Exp(-0.5 * x * x) / Math.Sqrt(Tau);

        /// <summary>The standard normal distribution function.</summary>
        public static double Cdf(double x) => 0.5 * Erfc(-x / Sqrt2);

        /// <summary>Its inverse (Acklam: relative error under 1.2e-9).</summary>
        public static double InverseCdf(double p)
        {
            const double a0 = -3.969683028665376e+01, a1 = 2.209460984245205e+02, a2 = -2.759285104469687e+02, a3 = 1.383577518672690e+02, a4 = -3.066479806614716e+01, a5 = 2.506628277459239e+00;
            const double b0 = -5.447609879822406e+01, b1 = 1.615858368580409e+02, b2 = -1.556989798598866e+02, b3 = 6.680131188771972e+01, b4 = -1.328068155288572e+01;
            const double c0 = -7.784894002430293e-03, c1 = -3.223964580411365e-01, c2 = -2.400758277161838e+00, c3 = -2.549732539343734e+00, c4 = 4.374664141464968e+00, c5 = 2.938163982698783e+00;
            const double d0 = 7.784695709041462e-03, d1 = 3.224671290700398e-01, d2 = 2.445134137142996e+00, d3 = 3.754408661907416e+00;
            const double lo = 0.02425, hi = 1.0 - lo;
            if (p < lo)
            {
                double q = Math.Sqrt(-2.0 * Math.Log(p));
                return (((((c0 * q + c1) * q + c2) * q + c3) * q + c4) * q + c5) / ((((d0 * q + d1) * q + d2) * q + d3) * q + 1.0);
            }

            if (p > hi)
            {
                double q = Math.Sqrt(-2.0 * Math.Log(1.0 - p));
                return -(((((c0 * q + c1) * q + c2) * q + c3) * q + c4) * q + c5) / ((((d0 * q + d1) * q + d2) * q + d3) * q + 1.0);
            }

            double qq = p - 0.5, r = qq * qq;
            return (((((a0 * r + a1) * r + a2) * r + a3) * r + a4) * r + a5) * qq / (((((b0 * r + b1) * r + b2) * r + b3) * r + b4) * r + 1.0);
        }

        /// <summary>E[max(0, g - theta)] for a standard normal g, closed form.</summary>
        public static double Excess(double theta) => Density(theta) - theta * 0.5 * Erfc(theta / Sqrt2);

        /// <summary>Saturation vapour pressure over water (Magnus, as the model's qsat), Pa.</summary>
        public static double SaturationPressure(double t) => 611.2 * Math.Exp(17.67 * t / (t + 243.5));

        // climate3.js fmix / hashU / uni: integer maths, exact on every machine.
        private static uint Fmix(uint h)
        {
            unchecked
            {
                h ^= h >> 16;
                h *= 0x85ebca6bu;
                h ^= h >> 13;
                h *= 0xc2b2ae35u;
                h ^= h >> 16;
                return h;
            }
        }

        public static uint Hash(int seed, int a, int b, int c)
        {
            unchecked
            {
                uint h = Fmix((uint)seed ^ 0x9e3779b9u);
                h = Fmix((h + 0x7f4a7c15u) ^ (uint)a);
                h = Fmix((h + 0x165667b1u) ^ (uint)b);
                h = Fmix((h + 0x27d4eb2fu) ^ (uint)c);
                return h;
            }
        }

        /// <summary>A uniform number in (0, 1) from the hash.</summary>
        public static double Uniform(int seed, int a, int b, int c) => (Hash(seed, a, b, c) + 0.5) / 4294967296.0;
    }
}
