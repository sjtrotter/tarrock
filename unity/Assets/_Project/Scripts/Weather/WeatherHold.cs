using System;
using System.Collections.Generic;
using Tarrock.Sky;

namespace Tarrock.Weather
{
    /// <summary>
    /// An office's hold on the weather (technical.md §Architecture, "Office holds on the weather"):
    /// a centre on the globe and one or more zones round it. The climate model never carries a hold;
    /// it is applied after the query (<see cref="WeatherHoldSet"/>) and dropped when its office is
    /// broken. Immutable; its zones are kept widest first (an inner zone is laid over an outer one).
    /// </summary>
    public sealed class WeatherHold
    {
        private readonly WeatherHoldZone[] _zones;

        public WeatherHold(string name, Vec3d centre, IReadOnlyList<WeatherHoldZone> zones)
        {
            if (zones == null || zones.Count == 0)
            {
                throw new ArgumentException("a hold needs at least one zone", nameof(zones));
            }

            Name = name ?? string.Empty;
            Centre = centre.Normalized();
            _zones = new WeatherHoldZone[zones.Count];
            for (int i = 0; i < zones.Count; i++)
            {
                _zones[i] = zones[i] ?? throw new ArgumentException("a null zone", nameof(zones));
            }

            Array.Sort(_zones, (a, b) => (b.Reach + b.Edge).CompareTo(a.Reach + a.Edge));
        }

        /// <summary>What the hold is (developer text: the readout).</summary>
        public string Name { get; }

        /// <summary>Its centre, unit, ground frame.</summary>
        public Vec3d Centre { get; }

        /// <summary>Its zones, widest first.</summary>
        public IReadOnlyList<WeatherHoldZone> Zones => _zones;

        /// <summary>Walked metres from the centre to <paramref name="up"/> along the ground.</summary>
        public double Distance(Vec3d up, double walkedRadius)
        {
            Vec3d u = up.Normalized();
            return 2.0 * Math.Asin(Math.Min(1.0, (u - Centre).Length / 2.0)) * walkedRadius;
        }
    }
}
