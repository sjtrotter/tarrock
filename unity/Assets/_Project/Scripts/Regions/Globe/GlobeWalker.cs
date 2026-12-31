using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The kinematic walker: a pose on the walked globe moved by input, its feet on the
    /// height atlas (CPU, same rule as the shader), no physics engine. Plain C#.
    /// </summary>
    public sealed class GlobeWalker
    {
        public const double EyeHeight = 1.7;

        public GlobeWalker(GlobePose pose)
        {
            Pose = pose;
            Mode = TravelMode.Run;
        }

        public GlobePose Pose { get; private set; }
        public TravelMode Mode { get; set; }
        public bool Sprinting { get; set; }

        /// <summary>Metres moved since start (or the last reset).</summary>
        public double MetresTravelled { get; private set; }

        public double Speed => TravelSpeeds.Of(Mode, Sprinting);

        public void Place(GlobePose pose) => Pose = pose;

        public void ResetTravelled() => MetresTravelled = 0.0;

        /// <summary>
        /// Move for <paramref name="dt"/> seconds with a stick input (forward, right), each in
        /// [-1, 1], on a globe of <paramref name="radius"/> metres.
        /// </summary>
        public void Step(double forward, double right, double dt, double radius)
        {
            double magnitude = Math.Min(1.0, Math.Sqrt(forward * forward + right * right));
            if (magnitude < 1e-3 || !(dt > 0.0))
            {
                return;
            }

            double a = Math.Atan2(right, forward);
            Vec3d m = Pose.Heading * Math.Cos(a) + Pose.Right * Math.Sin(a);
            double ds = magnitude * Speed * dt;
            Pose = Pose.Moved(m, ds, radius);
            MetresTravelled += ds;
        }

        /// <summary>Turn on the spot; positive is to the right.</summary>
        public void Turn(double radians) => Pose = Pose.Turned(radians);

        /// <summary>Where the feet stand on <paramref name="atlas"/>: ground, or the sea's surface.</summary>
        public double FeetAltitude(HeightAtlas atlas) => atlas.GroundAt(Pose.Position);
    }
}
