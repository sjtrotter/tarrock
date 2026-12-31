using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Value noise for the generated globe, ported from the reference bench (hash3, noise3,
    /// fbm) with a seed folded into the hash. Pure and thread-safe: the atlas is built in
    /// parallel.
    /// </summary>
    public static class GlobeNoise
    {
        public static double Hash3(int x, int y, int z, int seed)
        {
            unchecked
            {
                int h = x * 374761393 + y * 668265263 + z * 1440662683 + seed * 1274126177;
                h = (h ^ (int)((uint)h >> 13)) * 1274126177;
                return (uint)(h ^ (int)((uint)h >> 16)) / 4294967295.0;
            }
        }

        public static double Noise3(double x, double y, double z, int seed)
        {
            double fx0 = Math.Floor(x), fy0 = Math.Floor(y), fz0 = Math.Floor(z);
            int ix = (int)fx0, iy = (int)fy0, iz = (int)fz0;
            double fx = x - fx0, fy = y - fy0, fz = z - fz0;
            double ux = fx * fx * (3.0 - 2.0 * fx), uy = fy * fy * (3.0 - 2.0 * fy), uz = fz * fz * (3.0 - 2.0 * fz);
            double a = Lerp(Hash3(ix, iy, iz, seed), Hash3(ix + 1, iy, iz, seed), ux);
            double b = Lerp(Hash3(ix, iy + 1, iz, seed), Hash3(ix + 1, iy + 1, iz, seed), ux);
            double c = Lerp(Hash3(ix, iy, iz + 1, seed), Hash3(ix + 1, iy, iz + 1, seed), ux);
            double d = Lerp(Hash3(ix, iy + 1, iz + 1, seed), Hash3(ix + 1, iy + 1, iz + 1, seed), ux);
            return Lerp(Lerp(a, b, uy), Lerp(c, d, uy), uz);
        }

        /// <summary>Fractal sum of <paramref name="octaves"/> octaves, normalised to [0, 1].</summary>
        public static double Fbm(double x, double y, double z, int octaves, int seed)
        {
            double s = 0.0, a = 0.55, w = 0.0, f = 1.0;
            for (int i = 0; i < octaves; i++)
            {
                s += a * Noise3(x * f + i * 7.1, y * f - i * 3.3, z * f + i * 5.7, seed);
                w += a;
                a *= 0.5;
                f *= 2.03;
            }

            return s / w;
        }

        /// <summary>Ridged fractal noise in [0, 1]: sharp crests where the value noise crosses its middle.</summary>
        public static double Ridged(double x, double y, double z, int octaves, int seed)
        {
            double s = 0.0, a = 0.6, w = 0.0, f = 1.0, prev = 1.0;
            for (int i = 0; i < octaves; i++)
            {
                double n = 1.0 - Math.Abs(2.0 * Noise3(x * f + i * 3.7, y * f + i * 9.1, z * f - i * 4.3, seed) - 1.0);
                n *= n;
                s += a * n * prev;
                prev = n;
                w += a;
                a *= 0.5;
                f *= 2.11;
            }

            return s / w;
        }

        public static double SmoothStep(double a, double b, double x)
        {
            double t = Math.Min(1.0, Math.Max(0.0, (x - a) / (b - a)));
            return t * t * (3.0 - 2.0 * t);
        }

        private static double Lerp(double a, double b, double t) => a + (b - a) * t;
    }
}
