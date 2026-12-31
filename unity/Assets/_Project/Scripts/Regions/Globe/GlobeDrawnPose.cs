using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Where the lens draws an object's origin and which way its axes point there, so an
    /// ordinary renderer (a stock material, no lens shader) can be stood in the walked view by
    /// its transform: <see cref="Position"/>, and the drawn east, up and north for its x, y and
    /// z. The object is drawn rigid; the lens shaders bend every vertex. Near the camera the
    /// two agree to well under a millimetre (<see cref="Stood"/> is the shaders' way, in
    /// doubles, for comparing). Plain C#.
    /// </summary>
    public readonly struct GlobeDrawnPose
    {
        /// <param name="place">The object's place (unit, ground frame).</param>
        /// <param name="north">North at that place (unit tangent): the object's +z before its own turn.</param>
        /// <param name="baseHeight">The height of its origin above the walked sphere, metres.</param>
        public GlobeDrawnPose(in GlobeLens lens, Vec3d place, Vec3d north, double baseHeight)
        {
            LensPoint at = lens.Apply(place, baseHeight);
            Position = at.Unity;
            Up = lens.AttachedToUnity(place, at);
            North = lens.AttachedToUnity(north, at);
            East = lens.AttachedToUnity(Vec3d.Cross(north, place), at);
            Distance = at.Distance;
        }

        /// <summary>The origin, drawn (Unity frame, camera-relative).</summary>
        public Vec3d Position { get; }

        public Vec3d Up { get; }

        public Vec3d North { get; }

        public Vec3d East { get; }

        /// <summary>Ground distance from the camera's ground point, metres.</summary>
        public double Distance { get; }

        /// <summary>A point of the object (metres east, up, north of its origin) drawn rigidly with the origin.</summary>
        public Vec3d Rigid(Vec3d local) => Position + East * local.X + Up * local.Y + North * local.Z;

        /// <summary>
        /// The same point as the lens shaders draw it (GlobeMeshCommon.hlsl GlobeStand, then
        /// GlobeLens): stood on the walked sphere at its own place, then through the lens.
        /// </summary>
        public static Vec3d Stood(in GlobeLens lens, Vec3d place, Vec3d north, double baseHeight, Vec3d local)
        {
            double rw = lens.WalkedRadius;
            Vec3d right = Vec3d.Cross(north, place);
            double rr = rw + baseHeight + local.Y;
            Vec3d off = right * local.X + north * local.Z;
            double q = Vec3d.Dot(off, off) / (rr * rr);
            Vec3d xh = (place + off * (1.0 / rr)) * (1.0 / System.Math.Sqrt(1.0 + q));
            double h = baseHeight + local.Y + rr * q / (System.Math.Sqrt(1.0 + q) + 1.0);
            return lens.Apply(xh, h).Unity;
        }
    }
}
