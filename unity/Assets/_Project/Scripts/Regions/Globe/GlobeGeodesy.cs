using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Geometry on the walked globe (technical.md §The walked globe and the lens), in the
    /// sky's right-handed ground frame (<see cref="Vec3d"/>). Places are unit vectors and
    /// headings are unit tangents, so the poles are not singular; latitude and longitude are
    /// only a readout. Ported from the reference bench (globe-lens.html, "PLAY SIDE").
    /// </summary>
    public static class GlobeGeodesy
    {
        public const double Degrees = Math.PI / 180.0;

        /// <summary>The globe's north pole: +Y in the ground frame.</summary>
        public static Vec3d NorthPole => Vec3d.UnitY;

        /// <summary>The part of <paramref name="v"/> tangent to the globe at <paramref name="p"/>, made unit.</summary>
        public static Vec3d Tangentize(Vec3d v, Vec3d p) => (v - p * Vec3d.Dot(v, p)).Normalized();

        /// <summary>The angle between two unit vectors, in the form that stays exact for small angles.</summary>
        public static double Angle(Vec3d a, Vec3d b) => 2.0 * Math.Asin(Math.Min(1.0, (a - b).Length / 2.0));

        /// <summary>Local north at <paramref name="p"/>; at a pole, an arbitrary but fixed tangent.</summary>
        public static Vec3d NorthAt(Vec3d p)
        {
            Vec3d t = NorthPole - p * Vec3d.Dot(NorthPole, p);
            return t.Length < 1e-9 ? Tangentize(new Vec3d(0.0, 0.0, 1.0), p) : t.Normalized();
        }

        /// <summary>Local east at <paramref name="p"/>: north × up, in the right-handed ground frame.</summary>
        public static Vec3d EastAt(Vec3d p) => Vec3d.Cross(NorthAt(p), p);

        /// <summary>The right-hand side of a heading: heading × up. East of north, as on a map.</summary>
        public static Vec3d RightOf(Vec3d p, Vec3d heading) => Vec3d.Cross(heading, p);

        /// <summary>The unit tangent at <paramref name="p"/> on a bearing (radians, clockwise from north).</summary>
        public static Vec3d BearingVector(Vec3d p, double bearing)
        {
            Vec3d n = NorthAt(p);
            Vec3d e = Vec3d.Cross(n, p);
            return n * Math.Cos(bearing) + e * Math.Sin(bearing);
        }

        /// <summary>The bearing of tangent <paramref name="t"/> at <paramref name="p"/>, radians in [0, 2 pi).</summary>
        public static double BearingOf(Vec3d p, Vec3d t)
        {
            Vec3d n = NorthAt(p);
            Vec3d e = Vec3d.Cross(n, p);
            double b = Math.Atan2(Vec3d.Dot(t, e), Vec3d.Dot(t, n));
            return b < 0.0 ? b + 2.0 * Math.PI : b;
        }

        /// <summary>The tangent at <paramref name="p"/> pointing along the great circle towards <paramref name="target"/>.</summary>
        public static Vec3d Towards(Vec3d p, Vec3d target) => Tangentize(target - p, p);

        /// <summary>Step <paramref name="angle"/> radians from <paramref name="p"/> along unit tangent <paramref name="t"/>.</summary>
        public static Vec3d Step(Vec3d p, Vec3d t, double angle) => p * Math.Cos(angle) + t * Math.Sin(angle);

        /// <summary>The unit vector of a latitude and longitude (radians), as <see cref="GlobePlace"/> defines it.</summary>
        public static Vec3d FromLatLon(double latitude, double longitude) => new GlobePlace(latitude, longitude).Up;

        public static double LatitudeOf(Vec3d p) => Math.Asin(Math.Max(-1.0, Math.Min(1.0, p.Y)));

        public static double LongitudeOf(Vec3d p) => Math.Atan2(p.X, p.Z);
    }
}
