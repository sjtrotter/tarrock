using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// One fire on the walked globe: where its flame point is (a unit vector and its height
    /// above the walked sphere), which way its fixture faces, what kind it is and its seed
    /// (GlobeFire: its delay after dusk and its flicker). Plain C#.
    /// </summary>
    public readonly struct GlobeFireSite
    {
        public GlobeFireSite(Vec3d place, double height, Vec3d forward, GlobeFireKind kind, double seed)
        {
            Place = place.Normalized();
            Height = height;
            Forward = GlobeGeodesy.Tangentize(forward, Place);
            Kind = kind;
            Seed = seed;
        }

        public Vec3d Place { get; }

        /// <summary>The flame point's height above the walked sphere, metres.</summary>
        public double Height { get; }

        public Vec3d Forward { get; }

        public GlobeFireKind Kind { get; }

        public double Seed { get; }

        /// <summary>
        /// The fire of a fixture stood at <paramref name="up"/> facing <paramref name="forward"/>
        /// with its origin <paramref name="baseHeight"/> m above the walked sphere of
        /// <paramref name="radius"/>: its model-frame flame point (metres, x right, y up, z
        /// forward, times <paramref name="scale"/>) stood as the lens shaders stand a model's
        /// vertex (GlobeMeshCommon.hlsl GlobeStand).
        /// </summary>
        public static GlobeFireSite Stood(Vec3d up, Vec3d forward, double baseHeight, double scale, Vec3d flamePoint, double radius, GlobeFireKind kind, double seed)
        {
            Vec3d u = up.Normalized();
            Vec3d f = GlobeGeodesy.Tangentize(forward, u);
            Vec3d right = Vec3d.Cross(f, u);
            Vec3d local = flamePoint * scale;
            double rr = radius + baseHeight + local.Y;
            Vec3d off = right * local.X + f * local.Z;
            double q = Vec3d.Dot(off, off) / (rr * rr);
            Vec3d xh = (u + off * (1.0 / rr)) * (1.0 / Math.Sqrt(1.0 + q));
            double h = baseHeight + local.Y + rr * q / (Math.Sqrt(1.0 + q) + 1.0);
            return new GlobeFireSite(xh, h, f, kind, seed);
        }
    }
}
