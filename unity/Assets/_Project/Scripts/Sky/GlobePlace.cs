using System;

namespace Tarrock.Sky
{
    /// <summary>
    /// A place on the globe: latitude and longitude in radians (longitude 0 is the
    /// Noonlands, positive east) and its unit up vector in the ground frame (see
    /// <see cref="Vec3d"/>).
    /// </summary>
    public readonly struct GlobePlace
    {
        public GlobePlace(double latitude, double longitude)
        {
            if (double.IsNaN(latitude) || latitude < -Math.PI / 2.0 || latitude > Math.PI / 2.0)
            {
                throw new ArgumentOutOfRangeException(nameof(latitude));
            }

            if (double.IsNaN(longitude) || double.IsInfinity(longitude))
            {
                throw new ArgumentOutOfRangeException(nameof(longitude));
            }

            Latitude = latitude;
            Longitude = longitude;
            double c = Math.Cos(latitude);
            Up = new Vec3d(c * Math.Sin(longitude), Math.Sin(latitude), c * Math.Cos(longitude));
        }

        public double Latitude { get; }
        public double Longitude { get; }

        /// <summary>The unit vector from the world's centre through this place.</summary>
        public Vec3d Up { get; }

        /// <summary>
        /// The local east: the direction of increasing longitude. Defined from the
        /// longitude, so it stays defined at the poles.
        /// </summary>
        public Vec3d East => new Vec3d(Math.Cos(Longitude), 0.0, -Math.Sin(Longitude));

        /// <summary>The local north, completing the east-north-up frame.</summary>
        public Vec3d North
        {
            get
            {
                double s = Math.Sin(Latitude);
                return new Vec3d(-s * Math.Sin(Longitude), Math.Cos(Latitude), -s * Math.Cos(Longitude));
            }
        }

        /// <summary>The place under a direction from the world's centre (need not be unit length).</summary>
        public static GlobePlace FromDirection(Vec3d direction)
        {
            Vec3d u = direction.Normalized();
            double y = u.Y < -1.0 ? -1.0 : (u.Y > 1.0 ? 1.0 : u.Y);
            return new GlobePlace(Math.Asin(y), Math.Atan2(u.X, u.Z));
        }
    }
}
