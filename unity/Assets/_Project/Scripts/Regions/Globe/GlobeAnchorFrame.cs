using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The maths that pins an authored scene to the walked globe (GlobeAnchor). The scene is
    /// authored in metres east, north and up of its anchor, which stands at a latitude and
    /// longitude. A point east / north of the anchor is the place that far away on that bearing
    /// along the ground (the azimuthal equidistant map round the anchor, so every distance and
    /// bearing from the anchor is true on any walked radius); things stand upright on their own
    /// place, with north carried to them. Plain C#.
    /// </summary>
    public readonly struct GlobeAnchorFrame
    {
        public GlobeAnchorFrame(double latitudeDegrees, double longitudeDegrees)
        {
            Place = GlobeGeodesy.FromLatLon(latitudeDegrees * GlobeGeodesy.Degrees, longitudeDegrees * GlobeGeodesy.Degrees);
            North = GlobeGeodesy.NorthAt(Place);
            East = GlobeGeodesy.EastAt(Place);
        }

        /// <summary>The anchor's place (unit vector, ground frame).</summary>
        public Vec3d Place { get; }

        public Vec3d North { get; }

        public Vec3d East { get; }

        /// <summary>The place <paramref name="east"/>, <paramref name="north"/> metres from the anchor on a globe of <paramref name="radius"/> metres.</summary>
        public Vec3d PlaceOf(double east, double north, double radius)
        {
            double dist = Math.Sqrt(east * east + north * north);
            if (dist < 1e-9)
            {
                return Place;
            }

            Vec3d t = (East * east + North * north) * (1.0 / dist);
            return GlobeGeodesy.Step(Place, t, dist / radius).Normalized();
        }

        /// <summary>The inverse of <see cref="PlaceOf"/>: metres east and north of the anchor.</summary>
        public void Offset(Vec3d place, double radius, out double east, out double north)
        {
            double angle = GlobeGeodesy.Angle(Place, place);
            if (angle < 1e-15)
            {
                east = 0.0;
                north = 0.0;
                return;
            }

            Vec3d t = GlobeGeodesy.Tangentize(place - Place, Place);
            east = angle * radius * Vec3d.Dot(t, East);
            north = angle * radius * Vec3d.Dot(t, North);
        }

        /// <summary>North at a place near the anchor: the anchor's north carried there along the ground.</summary>
        public Vec3d NorthAt(Vec3d place)
        {
            double angle = GlobeGeodesy.Angle(Place, place);
            if (angle < 1e-12)
            {
                return North;
            }

            Vec3d axis = Vec3d.Cross(Place, place).Normalized();
            return GlobeGeodesy.Tangentize(North.RotateAbout(axis, angle), place);
        }
    }
}
