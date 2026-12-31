using System;

namespace Tarrock.Weather
{
    /// <summary>
    /// One zone of an office hold: inside <see cref="Reach"/> walked metres of the hold's centre the
    /// held fields stand; across the next <see cref="Edge"/> metres they blend into the model's
    /// (smoothstep, monotonic); beyond, nothing changes. A zone with an <see cref="InnerReach"/> is a
    /// ring: it holds only outside that radius too, blending in across <see cref="InnerEdge"/> metres
    /// outward from it. Immutable.
    /// </summary>
    public sealed class WeatherHoldZone
    {
        public WeatherHoldZone(double reach, double edge, WeatherHeld held)
            : this(reach, edge, held, 0.0, 0.0)
        {
        }

        public WeatherHoldZone(double reach, double edge, WeatherHeld held, double innerReach, double innerEdge)
        {
            if (!(reach >= 0.0) || !(edge > 0.0))
            {
                throw new ArgumentOutOfRangeException(nameof(reach), "a zone needs a reach of at least 0 m and an edge over 0 m");
            }

            if (!(innerReach >= 0.0) || (innerReach > 0.0 && !(innerEdge > 0.0)) || innerReach + innerEdge > reach)
            {
                throw new ArgumentOutOfRangeException(nameof(innerReach), "a ring's inner radius and edge lie inside its reach, the edge over 0 m");
            }

            Reach = reach;
            Edge = edge;
            Held = held ?? throw new ArgumentNullException(nameof(held));
            InnerReach = innerReach;
            InnerEdge = innerEdge;
        }

        /// <summary>A ring's inner radius, m (0: the zone runs in to the centre).</summary>
        public double InnerReach { get; }

        /// <summary>A ring's inner blend, m outward from <see cref="InnerReach"/>.</summary>
        public double InnerEdge { get; }

        public double Reach { get; }

        public double Edge { get; }

        public WeatherHeld Held { get; }

        /// <summary>How fully the zone holds at <paramref name="distance"/> walked metres from the centre: 1 inside the reach, 0 past the edge, smoothstep between.</summary>
        public double Weight(double distance) => Blend(distance, Reach) * Inner(distance);

        /// <summary>How fully the zone's clearing holds the cloud at <paramref name="heightAboveBase"/> metres above the cloud's base (the clearing's foot): the reach widened by that height x the clearing's slope; at and below the base, the reach.</summary>
        public double CloudWeight(double distance, double heightAboveBase) => Blend(distance, Reach + Math.Max(0.0, heightAboveBase) * Held.ClearingSlope) * Inner(distance);

        private double Blend(double distance, double reach)
        {
            double x = WeatherMath.Clamp((distance - reach) / Edge, 0.0, 1.0);
            return 1.0 - x * x * (3.0 - 2.0 * x);
        }

        private double Inner(double distance)
        {
            if (!(InnerReach > 0.0))
            {
                return 1.0;
            }

            double x = WeatherMath.Clamp((distance - InnerReach) / InnerEdge, 0.0, 1.0);
            return x * x * (3.0 - 2.0 * x);
        }
    }
}
