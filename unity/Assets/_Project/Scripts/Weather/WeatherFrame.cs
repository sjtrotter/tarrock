using System;
using Tarrock.Sky;

namespace Tarrock.Weather
{
    /// <summary>
    /// One game hour of a model's fields (every cell), with the instant it stands for, the sky
    /// the model ran under (its release stamps, null while bound) and where the sun stood over
    /// the ground (the sub-solar direction, ground frame). Immutable.
    /// </summary>
    public sealed class WeatherFrame
    {
        private readonly float[] _values;
        private readonly int _cells;

        public WeatherFrame(double instantDays, double? sunStamp, double? deathStamp, Vec3d subSolar, float[] values, int cells)
        {
            if (values == null || cells <= 0 || (values.Length != cells * WeatherFields.Count && values.Length != cells * WeatherFields.CountWithSea))
            {
                throw new ArgumentException(nameof(values));
            }

            FieldCount = values.Length / cells;

            InstantDays = instantDays;
            SunStamp = sunStamp;
            DeathStamp = deathStamp;
            SubSolar = subSolar;
            _values = values;
            _cells = cells;
        }

        /// <summary>The game instant the frame stands for, days.</summary>
        public double InstantDays { get; }

        /// <summary>The Sun's release stamp the model ran under (null: bound).</summary>
        public double? SunStamp { get; }

        /// <summary>Death's release stamp the model ran under (null: bound).</summary>
        public double? DeathStamp { get; }

        /// <summary>Where the sun stood overhead, unit, ground frame.</summary>
        public Vec3d SubSolar { get; }

        /// <summary>How many fields it carries: <see cref="WeatherFields.Count"/>, or <see cref="WeatherFields.CountWithSea"/> with the sea's.</summary>
        public int FieldCount { get; }

        /// <summary>Whether it carries the sea's fields (a version-2 tape's frame).</summary>
        public bool HasSea => FieldCount == WeatherFields.CountWithSea;

        public float this[WeatherField field, int cell] => _values[(int)field * _cells + cell];

        internal float Raw(int index) => _values[index];
    }
}
