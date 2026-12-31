using System;

namespace Tarrock.Sky
{
    /// <summary>
    /// The three sky offices' release instants, in game days (world.md §Global states,
    /// RELEASE_STAMPS). A missing stamp means that office still holds its motion: the Sun
    /// the spin, Death the year, the Moon the moon's orbit.
    /// </summary>
    public readonly struct ReleaseStamps
    {
        public ReleaseStamps(double? sun, double? death, double? moon)
        {
            Require(sun, nameof(sun));
            Require(death, nameof(death));
            Require(moon, nameof(moon));
            Sun = sun;
            Death = death;
            Moon = moon;
        }

        /// <summary>No office released: the held sky.</summary>
        public static ReleaseStamps AllBound => default;

        public double? Sun { get; }
        public double? Death { get; }
        public double? Moon { get; }

        public bool IsSunReleasedAt(double instantDays) => Sun.HasValue && instantDays >= Sun.Value;
        public bool IsDeathReleasedAt(double instantDays) => Death.HasValue && instantDays >= Death.Value;
        public bool IsMoonReleasedAt(double instantDays) => Moon.HasValue && instantDays >= Moon.Value;

        private static void Require(double? value, string name)
        {
            if (value.HasValue && (double.IsNaN(value.Value) || double.IsInfinity(value.Value)))
            {
                throw new ArgumentOutOfRangeException(name);
            }
        }
    }
}
