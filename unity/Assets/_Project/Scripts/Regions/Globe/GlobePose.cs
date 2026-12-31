using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A walker's place and heading on the walked globe: a unit vector and a unit tangent,
    /// in doubles, in the ground frame. Moving carries the heading along the great circle
    /// (parallel transport), as the reference bench's moveAlong does.
    /// </summary>
    public readonly struct GlobePose
    {
        public GlobePose(Vec3d position, Vec3d heading)
        {
            Position = position.Normalized();
            Heading = GlobeGeodesy.Tangentize(heading, Position);
        }

        public Vec3d Position { get; }
        public Vec3d Heading { get; }

        /// <summary>The right-hand side of the heading (heading × up).</summary>
        public Vec3d Right => GlobeGeodesy.RightOf(Position, Heading);

        /// <summary>The heading as a bearing, radians clockwise from north in [0, 2 pi).</summary>
        public double Bearing => GlobeGeodesy.BearingOf(Position, Heading);

        /// <summary>
        /// Move <paramref name="metres"/> along unit tangent <paramref name="direction"/> on a globe of
        /// <paramref name="radius"/> metres, carrying the heading with the move.
        /// </summary>
        public GlobePose Moved(Vec3d direction, double metres, double radius)
        {
            if (metres == 0.0)
            {
                return this;
            }

            Vec3d axis = Vec3d.Cross(Position, direction).Normalized();
            double angle = metres / radius;
            Vec3d p = Position.RotateAbout(axis, angle).Normalized();
            Vec3d f = GlobeGeodesy.Tangentize(Heading.RotateAbout(axis, angle), p);
            return new GlobePose(p, f);
        }

        /// <summary>Move along the heading.</summary>
        public GlobePose Forward(double metres, double radius) => Moved(Heading, metres, radius);

        /// <summary>Turn on the spot; positive turns right (the bearing grows).</summary>
        public GlobePose Turned(double radians) =>
            new GlobePose(Position, GlobeGeodesy.Tangentize(Heading.RotateAbout(Position, -radians), Position));

        /// <summary>Face a bearing (radians clockwise from north).</summary>
        public GlobePose Facing(double bearing) => new GlobePose(Position, GlobeGeodesy.BearingVector(Position, bearing));

        /// <summary>Face along the great circle towards a place.</summary>
        public GlobePose FacingTowards(Vec3d target) => new GlobePose(Position, GlobeGeodesy.Towards(Position, target));

        public static GlobePose AtLatLon(double latitudeDegrees, double longitudeDegrees, double bearingDegrees)
        {
            Vec3d p = GlobeGeodesy.FromLatLon(latitudeDegrees * GlobeGeodesy.Degrees, longitudeDegrees * GlobeGeodesy.Degrees);
            return new GlobePose(p, GlobeGeodesy.BearingVector(p, bearingDegrees * GlobeGeodesy.Degrees));
        }

        public override string ToString() => string.Format(
            System.Globalization.CultureInfo.InvariantCulture,
            "lat {0:F4} lon {1:F4} bearing {2:F1}",
            GlobeGeodesy.LatitudeOf(Position) / GlobeGeodesy.Degrees,
            GlobeGeodesy.LongitudeOf(Position) / GlobeGeodesy.Degrees,
            Bearing / GlobeGeodesy.Degrees);
    }
}
