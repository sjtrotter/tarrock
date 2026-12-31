using System;
using System.Collections.Generic;

namespace Tarrock.Weather
{
    /// <summary>
    /// A source with some of its fields held at stated values everywhere (a review tool: a
    /// weather the tapes never give at a place is shown by overriding the query's inputs, and
    /// labelled so). Every other field, the grid and the times are the wrapped source's. The
    /// query runs on it unchanged, so all drawing stays consistent with the numbers shown.
    /// </summary>
    public sealed class WeatherOverride : IWeatherSource
    {
        private readonly IWeatherSource _inner;
        private readonly double?[] _values = new double?[WeatherFields.Count];
        private readonly Dictionary<WeatherFrame, WeatherFrame> _made = new Dictionary<WeatherFrame, WeatherFrame>();
        private readonly object _lock = new object();

        public WeatherOverride(IWeatherSource inner, IEnumerable<KeyValuePair<WeatherField, double>> values, string label)
        {
            _inner = inner ?? throw new ArgumentNullException(nameof(inner));
            foreach (KeyValuePair<WeatherField, double> v in values)
            {
                _values[(int)v.Key] = v.Value;
            }

            Label = label ?? string.Empty;
        }

        /// <summary>What was overridden (developer text for the readout).</summary>
        public string Label { get; }

        public string Name => _inner.Name + " (inputs overridden: " + Label + ")";

        public WeatherGrid Grid => _inner.Grid;

        public double LapseRate => _inner.LapseRate;

        public double FirstDay => _inner.FirstDay;

        public double LastDay => _inner.LastDay;

        public WeatherHours Hours(double instantDays)
        {
            WeatherHours h = _inner.Hours(instantDays);
            return new WeatherHours(Made(h.Earlier), Made(h.Later), h.Weight);
        }

        private WeatherFrame Made(WeatherFrame f)
        {
            lock (_lock)
            {
                if (_made.TryGetValue(f, out WeatherFrame m))
                {
                    return m;
                }

                int n = _inner.Grid.CellCount;
                int fields = f.FieldCount;
                var values = new float[fields * n];
                for (int k = 0; k < fields; k++)
                {
                    bool held = k < WeatherFields.Count && _values[k].HasValue;
                    for (int c = 0; c < n; c++)
                    {
                        values[k * n + c] = held ? (float)_values[k].Value : f[(WeatherField)k, c];
                    }
                }

                m = new WeatherFrame(f.InstantDays, f.SunStamp, f.DeathStamp, f.SubSolar, values, n);
                _made[f] = m;
                return m;
            }
        }
    }
}
