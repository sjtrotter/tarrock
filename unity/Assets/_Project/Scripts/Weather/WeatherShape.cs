using System;
using System.Threading;
using Tarrock.Sky;

namespace Tarrock.Weather
{
    /// <summary>
    /// The seeded field that shapes the weather inside a cell (layer 3): g, a Gaussian random
    /// field of mean 0 and variance 1, made of <see cref="Waves"/> plane waves of wavelengths
    /// <see cref="LambdaMin"/> to <see cref="LambdaMax"/> walked metres, seeded per layer. Two
    /// layers, each living <see cref="LayerPeriod"/> clock seconds, are carried by the place's
    /// wind for their life and cross-faded by sin weights whose squares sum to 1, so g keeps
    /// unit variance at every instant and nothing is integrated over time: a pure function of
    /// the seed, the place, the wind there and the instant. Thread-safe (its cache only saves
    /// recomputing a layer's waves; a race recomputes the same numbers).
    /// </summary>
    internal sealed class WeatherShape
    {
        public const double LayerPeriod = 60.0;
        public const int Waves = 16;
        public const double LambdaMin = 300.0;
        public const double LambdaMax = 2400.0;
        public const int Salt = 7001;
        private const int CacheSlots = 16;

        private readonly int _seed;
        private readonly Layer[] _cache = new Layer[CacheSlots];

        public WeatherShape(int seed)
        {
            _seed = seed;
        }

        /// <summary>g at walked position <paramref name="p"/> (m, ground frame), carried by the wind <paramref name="wind"/> (m/s, tangent), at clock second <paramref name="clockSeconds"/>.</summary>
        public double Field(Vec3d p, Vec3d wind, double clockSeconds)
        {
            double g = 0.0;
            double amp = Math.Sqrt(2.0 / Waves);
            for (int k = 0; k < 2; k++)
            {
                double x = clockSeconds / LayerPeriod + 0.5 * k;
                double jf = Math.Floor(x);
                double s = x - jf;
                double wk = Math.Sin(Math.PI * s);
                double age = s * LayerPeriod;
                double px = p.X - wind.X * age, py = p.Y - wind.Y * age, pz = p.Z - wind.Z * age;
                double[] w = WavesOf(2 * (int)jf + k);
                double sum = 0.0;
                for (int i = 0; i < Waves; i++)
                {
                    sum += Math.Cos(w[4 * i] * px + w[4 * i + 1] * py + w[4 * i + 2] * pz + w[4 * i + 3]);
                }

                g += wk * amp * sum;
            }

            return g;
        }

        /// <summary>
        /// The two layers alive at <paramref name="clockSeconds"/>: each one's weight (its cross-fade
        /// times the waves' common amplitude: g = sum over layers of weight x sum of cos), its age
        /// (clock seconds the wind has carried it) and its waves (wave vector x, y, z in 1/m and
        /// phase, per wave), written into <paramref name="waves"/> (2 x Waves x 4 floats), so a GPU
        /// can evaluate the very same field.
        /// </summary>
        public void Layers(double clockSeconds, float[] waves, out double weight0, out double age0, out double weight1, out double age1)
        {
            double amp = Math.Sqrt(2.0 / Waves);
            weight0 = age0 = weight1 = age1 = 0.0;
            for (int k = 0; k < 2; k++)
            {
                double x = clockSeconds / LayerPeriod + 0.5 * k;
                double jf = Math.Floor(x);
                double s = x - jf;
                double[] w = WavesOf(2 * (int)jf + k);
                for (int i = 0; i < 4 * Waves; i++)
                {
                    waves[k * 4 * Waves + i] = (float)w[i];
                }

                if (k == 0)
                {
                    weight0 = Math.Sin(Math.PI * s) * amp;
                    age0 = s * LayerPeriod;
                }
                else
                {
                    weight1 = Math.Sin(Math.PI * s) * amp;
                    age1 = s * LayerPeriod;
                }
            }
        }

        private double[] WavesOf(int layer)
        {
            int slot = ((layer % CacheSlots) + CacheSlots) % CacheSlots;
            Layer cached = Volatile.Read(ref _cache[slot]);
            if (cached != null && cached.Index == layer)
            {
                return cached.Waves;
            }

            double[] w = MakeWaves(_seed, Salt, layer, LambdaMin, LambdaMax, Waves);
            Volatile.Write(ref _cache[slot], new Layer(layer, w));
            return w;
        }

        /// <summary>
        /// A layer's plane waves (wave vector x, y, z in 1/m and phase, per wave): directions uniform
        /// on the sphere, wavelengths log-uniform from <paramref name="lambdaMin"/> to
        /// <paramref name="lambdaMax"/> walked metres, phases uniform; keyed on the seed, a salt and
        /// the layer's index. The weather's shaping field uses salt <see cref="Salt"/>; the sea
        /// ice's floes another (WeatherQuery.FloeWaves).
        /// </summary>
        internal static double[] MakeWaves(int seed, int salt, int layer, double lambdaMin, double lambdaMax, int count)
        {
            var w = new double[count * 4];
            double ratio = lambdaMax / lambdaMin;
            for (int i = 0; i < count; i++)
            {
                double z = 2.0 * WeatherMath.Uniform(seed, salt, layer, 8 * i) - 1.0;
                double az = WeatherMath.Tau * WeatherMath.Uniform(seed, salt, layer, 8 * i + 1);
                double lambda = lambdaMin * Math.Pow(ratio, WeatherMath.Uniform(seed, salt, layer, 8 * i + 2));
                double s = Math.Sqrt(Math.Max(0.0, 1.0 - z * z));
                double kk = WeatherMath.Tau / lambda;
                w[4 * i] = kk * s * Math.Cos(az);
                w[4 * i + 1] = kk * s * Math.Sin(az);
                w[4 * i + 2] = kk * z;
                w[4 * i + 3] = WeatherMath.Tau * WeatherMath.Uniform(seed, salt, layer, 8 * i + 3);
            }

            return w;
        }

        private sealed class Layer
        {
            public Layer(int index, double[] waves)
            {
                Index = index;
                Waves = waves;
            }

            public int Index { get; }
            public double[] Waves { get; }
        }
    }
}
