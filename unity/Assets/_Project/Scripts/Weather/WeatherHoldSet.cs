using System;
using System.Collections.Generic;
using Tarrock.Sky;

namespace Tarrock.Weather
{
    /// <summary>
    /// The office holds in force and how strongly each holds (1 fully; 0 ended: it changes nothing;
    /// between while a release fades it out), and the one function that lays them over the model's
    /// weather (technical.md §Architecture, "Office holds on the weather"): inside a zone's reach the
    /// held values stand, across its edge they blend into the model's, outside nothing changes. Every
    /// reader of the weather goes through it (the camera's query, the weather maps' reads, the ground,
    /// the readout, the orbit's map) so the drawing agrees with the numbers. Pure and immutable: it
    /// reads a <see cref="LocalWeather"/> and returns another; it never touches the source.
    /// </summary>
    public sealed class WeatherHoldSet
    {
        public static readonly WeatherHoldSet Empty = new WeatherHoldSet(Array.Empty<WeatherHold>(), Array.Empty<double>());

        private readonly WeatherHold[] _holds;
        private readonly double[] _strengths;

        public WeatherHoldSet(IReadOnlyList<WeatherHold> holds, IReadOnlyList<double> strengths)
        {
            if (holds == null || strengths == null || holds.Count != strengths.Count)
            {
                throw new ArgumentException("one strength per hold");
            }

            _holds = new WeatherHold[holds.Count];
            _strengths = new double[holds.Count];
            for (int i = 0; i < holds.Count; i++)
            {
                _holds[i] = holds[i] ?? throw new ArgumentException("a null hold", nameof(holds));
                _strengths[i] = WeatherMath.Clamp(strengths[i], 0.0, 1.0);
            }
        }

        public int Count => _holds.Length;

        public WeatherHold Hold(int index) => _holds[index];

        /// <summary>How strongly hold <paramref name="index"/> holds (0: ended).</summary>
        public double Strength(int index) => _strengths[index];

        /// <summary>What the holds do at <paramref name="up"/> (unit, ground frame) on a world of walked radius <paramref name="walkedRadius"/>, the cloud taken at its base.</summary>
        public WeatherHoldEffect Effect(Vec3d up, double walkedRadius) => Effect(up, walkedRadius, 0.0);

        /// <summary>
        /// What the holds do at <paramref name="up"/>, the cloud's fields taken at <paramref name="heightAboveBase"/>
        /// metres above the cloud's base (a clearing that opens upward is wider there; its foot is the
        /// base); the rain, fog, warmth, wind and ground keep the zones' radius.
        /// </summary>
        public WeatherHoldEffect Effect(Vec3d up, double walkedRadius, double heightAboveBase)
        {
            double clearA = 1.0, pA = 1.0, pB = 0.0, fogA = 1.0, fogB = 0.0, tA = 1.0, tB = 0.0, wind = 1.0, dry = 1.0, strongest = 0.0;
            for (int h = 0; h < _holds.Length; h++)
            {
                double s = _strengths[h];
                if (!(s > 0.0))
                {
                    continue;
                }

                WeatherHold hold = _holds[h];
                double d = hold.Distance(up, walkedRadius);
                IReadOnlyList<WeatherHoldZone> zones = hold.Zones;
                for (int z = 0; z < zones.Count; z++)
                {
                    WeatherHoldZone zone = zones[z];
                    WeatherHeld held = zone.Held;
                    double w = s * zone.Weight(d);
                    double wc = held.ClearSky ? s * zone.CloudWeight(d, heightAboveBase) : 0.0;
                    if (!(w > 0.0) && !(wc > 0.0))
                    {
                        continue;
                    }

                    strongest = Math.Max(strongest, Math.Max(w, wc));
                    if (held.ClearSky)
                    {
                        clearA *= 1.0 - wc;
                    }

                    if (held.PrecipitationRate.HasValue)
                    {
                        pA *= 1.0 - w;
                        pB = pB * (1.0 - w) + held.PrecipitationRate.Value * w;
                    }

                    if (held.PrecipitationScale.HasValue)
                    {
                        double k = 1.0 + (held.PrecipitationScale.Value - 1.0) * w;
                        pA *= k;
                        pB *= k;
                    }

                    if (held.Fog.HasValue)
                    {
                        fogA *= 1.0 - w;
                        fogB = fogB * (1.0 - w) + held.Fog.Value * w;
                    }

                    if (held.Temperature.HasValue)
                    {
                        tA *= 1.0 - w;
                        tB = tB * (1.0 - w) + held.Temperature.Value * w;
                    }

                    if (held.WindScale.HasValue)
                    {
                        wind *= 1.0 + (held.WindScale.Value - 1.0) * w;
                    }

                    if (held.DryGround)
                    {
                        dry *= 1.0 - w;
                    }
                }
            }

            return strongest > 0.0 ? new WeatherHoldEffect(clearA, pA, pB, fogA, fogB, tA, tB, wind, dry, strongest) : WeatherHoldEffect.None;
        }

        /// <summary>
        /// The model's weather <paramref name="w"/> at <paramref name="up"/> with the holds laid over it, the
        /// cloud taken at its base (what stands overhead: a clearing's foot).
        /// </summary>
        public LocalWeather Apply(in LocalWeather w, Vec3d up, double walkedRadius) => Apply(w, Effect(up, walkedRadius, 0.0));

        /// <summary>The model's weather with the holds laid over it, the cloud taken at <paramref name="heightAboveBase"/> metres above its base.</summary>
        public LocalWeather Apply(in LocalWeather w, Vec3d up, double walkedRadius, double heightAboveBase) => Apply(w, Effect(up, walkedRadius, heightAboveBase));

        /// <summary>The model's weather <paramref name="w"/> with an effect laid over it (the identity when it is none).</summary>
        public static LocalWeather Apply(in LocalWeather w, in WeatherHoldEffect e)
        {
            if (e.IsNone)
            {
                return w;
            }

            double t0 = w.Temperature;
            double t = t0 * e.TemperatureA + e.TemperatureB;
            // The vapour kept: the humidity follows the air's warmth (the dew point stands).
            double rh = Math.Min(1.0, w.Humidity * WeatherMath.SaturationPressure(t0) / WeatherMath.SaturationPressure(t));
            double sky = WeatherMath.Clamp(w.SkyCover * e.ClearK, 0.0, 1.0);
            double cover = WeatherMath.Clamp(w.CloudCover * e.ClearK, 0.0, 1.0);
            double tau = w.OpticalDepth * e.ClearK;
            double cw = w.CloudWater * e.ClearK;
            double total = Math.Max(0.0, (w.RainRate + w.SnowRate) * e.PrecipitationK + e.PrecipitationB);
            double sf = WeatherMath.Clamp((1.0 - t) / 2.0, 0.0, 1.0);
            double rain = total * (1.0 - sf), snow = total * sf;
            double fog = WeatherMath.Clamp(w.Fog * e.FogA + e.FogB, 0.0, 1.0);
            double ue = w.WindEast * e.WindK, un = w.WindNorth * e.WindK, u = w.WindSpeed * e.WindK;
            double beta = 3.912 / 30000.0 * Math.Sqrt(0.5 / Math.Max(1.0 - rh, 0.02)) + 2.5e-4 * Math.Pow(rain, 0.63)
                + 1.3e-3 * Math.Pow(snow, 0.7) + 3.912 / 150.0 * fog;
            double vis = 3.912 / beta;
            // The cloud's base and top stay the model's: a hold works on the air at the ground and on
            // the cloud's presence (its clearing's foot is that base), not on where the storm's cloud stands.
            double snowDepth = w.SnowDepth * e.DryK;
            WeatherKind kind = WeatherQuery.KindOf(rain, snow, sf, u, vis, sky);
            return new LocalWeather(
                t, w.FreezingLevel + (t - t0) / 0.0065, rh, w.DewPoint, ue, un, u, w.Gust * e.WindK, w.Turbulence,
                sky, cover, tau, cw, w.CloudBase, w.CloudTop,
                rain, snow, sf, fog, vis,
                snowDepth, 1.0 - Math.Exp(-snowDepth / 10.0), w.SeaIce, w.SoilWetness, w.RiverRatio,
                w.Field, w.Melt * e.DryK, w.HasGround, w.GroundWater * e.DryK, w.Wetness * e.DryK, w.Puddles * e.DryK, kind);
        }

        /// <summary>
        /// The share of the open sky a place under cloud sees sideways through the holds' clearings
        /// (<see cref="WeatherMath.DiskViewFactor"/>: each clearing's foot, its zone's reach at the cloud's
        /// base, an opening <paramref name="baseAbove"/> m over the place), times each hold's strength;
        /// the largest. 0 with no hold in force.
        /// </summary>
        public double OpenSkySideways(Vec3d up, double walkedRadius, double baseAbove)
        {
            double best = 0.0;
            for (int h = 0; h < _holds.Length; h++)
            {
                double s = _strengths[h];
                if (!(s > 0.0))
                {
                    continue;
                }

                double d = _holds[h].Distance(up, walkedRadius);
                foreach (WeatherHoldZone z in _holds[h].Zones)
                {
                    if (z.Held.ClearSky)
                    {
                        best = Math.Max(best, s * WeatherMath.DiskViewFactor(d, z.Reach, baseAbove));
                    }
                }
            }

            return best;
        }

        /// <summary>The holds that reach <paramref name="up"/>: each one's name and weight there (its strongest zone), for the readout.</summary>
        public IReadOnlyList<KeyValuePair<string, double>> At(Vec3d up, double walkedRadius)
        {
            var list = new List<KeyValuePair<string, double>>();
            for (int h = 0; h < _holds.Length; h++)
            {
                if (!(_strengths[h] > 0.0))
                {
                    continue;
                }

                double d = _holds[h].Distance(up, walkedRadius), best = 0.0;
                foreach (WeatherHoldZone z in _holds[h].Zones)
                {
                    best = Math.Max(best, _strengths[h] * z.Weight(d));
                }


                if (best > 0.0)
                {
                    list.Add(new KeyValuePair<string, double>(_holds[h].Name, best));
                }
            }

            return list;
        }
    }
}
