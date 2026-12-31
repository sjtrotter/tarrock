using System;
using System.Collections.Generic;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Lux is lux (ruling, 2026-12-23): the eye's exposure is set by the light that reaches it,
    /// whatever the source. The display level the eye gives a white surface lit at L lux is one
    /// monotone function f(L), the one the sky already implies: the prototype's own eye
    /// (GlobeSkyLight.Exposure with its night adaptation) times the sky's level light, against the
    /// sky's level lux (GlobePhysicalLight.LevelLux), sampled over the sky's own states (day,
    /// twilight, the far and the near moon in every phase, starlight) and made monotone (pool
    /// adjacent violators, in log-log). No new tuning constant.
    /// <para>
    /// The gain from lux to display at adaptation illuminance L_a is f(L_a) / L_a, so a surface at
    /// L lux shows at f(L_a) L / L_a whether the sky or a fire lights it. The gain has a ceiling: the
    /// eye is fully dark-adapted at clear starlight (the darkest sky state), so a darker scene (an
    /// overcast moonless night) shows darker by just that much more. Plain C#.
    /// </para>
    /// </summary>
    public sealed class GlobeEyeLaw
    {
        private const double BinWidth = 0.05; // log10 lux

        private readonly double[] _logLux;
        private readonly double[] _logDisplay;

        private GlobeEyeLaw(double[] logLux, double[] logDisplay)
        {
            _logLux = logLux;
            _logDisplay = logDisplay;
        }

        /// <summary>The darkest sky level the table holds, lux: clear starlight, where the eye's gain stops rising.</summary>
        public double FloorLux => Math.Pow(10.0, _logLux[0]);

        public int Points => _logLux.Length;

        /// <summary>
        /// The law from the sky's own states at a place: the three offices released at day 0, the sky
        /// sampled every 0.01 day for <paramref name="days"/> days (all phases and distances of the
        /// free moon, every sun altitude).
        /// </summary>
        public static GlobeEyeLaw FromSky(SkyDefinition sky, Vec3d place, double days = 60.0)
        {
            var stamps = new ReleaseStamps(0.0, 0.0, 0.0);
            GlobePlace gp = GlobePlace.FromDirection(place);
            var bins = new SortedDictionary<int, (double sum, int n)>();
            for (double t = 0.005; t < days; t += 0.01)
            {
                SkyAnswer a = SkyQuery.At(sky, stamps, gp, t);
                Sample(place, a, sky, out double lux, out double display);
                int k = (int)Math.Floor(Math.Log10(lux) / BinWidth);
                bins.TryGetValue(k, out (double sum, int n) v);
                bins[k] = (v.sum + Math.Log10(display), v.n + 1);
            }

            // Pool adjacent violators: the mean log display per bin, made non-decreasing in lux.
            var x = new List<double>();
            var y = new List<double>();
            var w = new List<double>();
            foreach (KeyValuePair<int, (double sum, int n)> b in bins)
            {
                x.Add((b.Key + 0.5) * BinWidth);
                y.Add(b.Value.sum / b.Value.n);
                w.Add(b.Value.n);
                while (y.Count > 1 && y[y.Count - 1] < y[y.Count - 2])
                {
                    int i = y.Count - 1;
                    double ww = w[i] + w[i - 1];
                    double yy = (y[i] * w[i] + y[i - 1] * w[i - 1]) / ww;
                    double xx = (x[i] * w[i] + x[i - 1] * w[i - 1]) / ww;
                    y.RemoveAt(i);
                    w.RemoveAt(i);
                    x.RemoveAt(i);
                    y[i - 1] = yy;
                    w[i - 1] = ww;
                    x[i - 1] = xx;
                }
            }

            return new GlobeEyeLaw(x.ToArray(), y.ToArray());
        }

        /// <summary>What the prototype's eye showed a sky state, before this law: level lux, and the display level (linear) of level ground.</summary>
        public static void Sample(Vec3d place, in SkyAnswer a, SkyDefinition sky, out double lux, out double display)
        {
            double scale = GlobeSkyLight.SunScale(a);
            Vec3d level = GlobeSkyLight.LevelLight(place, a, sky, scale);
            double night = GlobeSkyLight.NightWeight(GlobeSkyLight.NightShare(place, a, sky, scale));
            lux = GlobePhysicalLight.LevelLux(place, a, sky);
            display = GlobeSkyLight.Exposure(level, night) * GlobeSkyLight.Luminance(level);
        }

        /// <summary>f(L): the display level (linear luminance) of a white surface lit at <paramref name="lux"/> with the eye adapted to it.</summary>
        public double Display(double lux)
        {
            double floor = FloorLux;
            if (!(lux > floor))
            {
                // Fully dark-adapted: no more gain, the picture just darkens.
                return Math.Pow(10.0, _logDisplay[0]) * Math.Max(lux, 0.0) / floor;
            }

            double lx = Math.Log10(lux);
            int n = _logLux.Length;
            if (lx >= _logLux[n - 1])
            {
                double slope = n > 1 ? (_logDisplay[n - 1] - _logDisplay[n - 2]) / (_logLux[n - 1] - _logLux[n - 2]) : 0.0;
                return Math.Pow(10.0, _logDisplay[n - 1] + slope * (lx - _logLux[n - 1]));
            }

            int i = 0;
            while (i < n - 2 && lx > _logLux[i + 1])
            {
                i++;
            }

            double u = (lx - _logLux[i]) / (_logLux[i + 1] - _logLux[i]);
            return Math.Pow(10.0, _logDisplay[i] + (_logDisplay[i + 1] - _logDisplay[i]) * u);
        }

        /// <summary>The eye's gain from lux to display level at adaptation illuminance <paramref name="adaptLux"/> (lux): f(L_a) / L_a, held at the floor's below it.</summary>
        public double Gain(double adaptLux)
        {
            double l = Math.Max(adaptLux, FloorLux);
            return Display(l) / l;
        }

        /// <summary>
        /// The eye's exposure (linear, what the eye's step multiplies the game's light by) for
        /// adaptation illuminance <paramref name="adaptLux"/>, the game's light being
        /// <paramref name="unitsPerLux"/> units per lux (GlobePhysicalLight.GameUnitsPerLux).
        /// </summary>
        public double Exposure(double adaptLux, double unitsPerLux) => Gain(adaptLux) / Math.Max(unitsPerLux, 1e-12);
    }
}
