using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Where the lens draws one point (<see cref="GlobeLens.Apply"/>). <see cref="Local"/> is in
    /// the camera ground point's right-handed frame (x right, y up, z backwards: the bench's
    /// three.js frame); <see cref="Unity"/> is the same point in Unity's left-handed frame
    /// (x right, y up, z forwards), through <see cref="GlobeFrame.ToUnity"/>.
    /// </summary>
    public readonly struct LensPoint
    {
        public LensPoint(Vec3d local, double distance, Vec3d axis, double deltaAngle)
        {
            Local = local;
            Distance = distance;
            Axis = axis;
            DeltaAngle = deltaAngle;
        }

        public Vec3d Local { get; }

        public Vec3d Unity => GlobeFrame.ToUnity(Local);

        /// <summary>The geodesic distance on the walked globe from the camera's ground point, metres.</summary>
        public double Distance { get; }

        /// <summary>The ground-frame axis about which attached vectors (normals) turn by <see cref="DeltaAngle"/>.</summary>
        public Vec3d Axis { get; }

        /// <summary>How much less the drawn globe curves to this point than the walked one, radians.</summary>
        public double DeltaAngle { get; }
    }
}
