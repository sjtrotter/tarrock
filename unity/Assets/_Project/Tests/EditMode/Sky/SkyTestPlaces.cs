namespace Tarrock.Tests.EditMode
{
    using System;
    using Tarrock.Sky;

    /// <summary>Shared places, release stamps and comparisons for the sky tests.</summary>
    internal static class SkyTestPlaces
    {
        public const double SunSlot = 2.5;
        public const double DeathSlot = 2.2;
        public const double MoonSlot = 6.5;

        public static GlobePlace Degrees(double latitude, double longitude) =>
            new GlobePlace(latitude * Math.PI / 180.0, longitude * Math.PI / 180.0);

        public static GlobePlace NorthPole => Degrees(90.0, 0.0);
        public static GlobePlace SouthPole => Degrees(-90.0, 0.0);

        /// <summary>Under the held sun (world.md §Time).</summary>
        public static GlobePlace Noonlands => Degrees(0.0, 0.0);

        /// <summary>Under the moon, opposite the Noonlands (world.md §Time).</summary>
        public static GlobePlace Mirrormarsh => Degrees(0.0, 180.0);

        public static GlobePlace[] Spread => new[]
        {
            NorthPole, SouthPole, Noonlands, Mirrormarsh, Degrees(0.0, 90.0), Degrees(0.0, -90.0),
            Degrees(30.0, 45.0), Degrees(-30.0, -135.0), Degrees(60.0, -30.0), Degrees(-60.0, 150.0)
        };

        /// <summary>
        /// The three releases in the given order, one slot each: 2.5, 6.5 and 11.5 days
        /// (clock noons, the noon gate); Death's stamp is set 0.3 days earlier than its slot
        /// because its encounter keeps whatever hour it began.
        /// </summary>
        public static ReleaseStamps InOrder(string order)
        {
            double? sun = null, death = null, moon = null;
            double[] slots = { 2.5, 6.5, 11.5 };
            for (int i = 0; i < order.Length; i++)
            {
                switch (order[i])
                {
                    case 'S': sun = slots[i]; break;
                    case 'D': death = slots[i] - 0.3; break;
                    case 'M': moon = slots[i]; break;
                    default: throw new ArgumentException(order);
                }
            }

            return new ReleaseStamps(sun, death, moon);
        }

        public static double Distance(Vec3d a, Vec3d b) => (a - b).Length;

        /// <summary>The difference between two angles, insensitive to whole turns.</summary>
        public static double AngleGap(double a, double b) =>
            Math.Abs(Math.Sin(a) - Math.Sin(b)) + Math.Abs(Math.Cos(a) - Math.Cos(b));
    }
}
