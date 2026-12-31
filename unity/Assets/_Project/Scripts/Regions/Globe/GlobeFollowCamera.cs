using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The follow camera's place on the walked globe: a few metres behind the walker along
    /// its great circle, above both the walker's head and the ground under the camera. The
    /// lens is centred on this camera's ground point. Plain C#.
    /// </summary>
    public sealed class GlobeFollowCamera
    {
        public GlobeFollowCamera(double distanceBehind, double heightAboveFeet, double clearance)
        {
            DistanceBehind = distanceBehind;
            HeightAboveFeet = heightAboveFeet;
            Clearance = clearance;
        }

        public double DistanceBehind { get; set; }
        public double HeightAboveFeet { get; set; }
        public double Clearance { get; set; }

        /// <summary>The camera's ground point and heading (the walker's heading carried back along the great circle).</summary>
        public GlobePose Pose { get; private set; }

        /// <summary>The camera's altitude above sea level, metres.</summary>
        public double EyeAltitude { get; private set; }

        /// <summary>The camera's height above the ground under it (the CDLOD distance's vertical term).</summary>
        public double HeightAboveGround { get; private set; }

        public void Follow(GlobePose walker, double radius, HeightAtlas atlas)
        {
            Pose = walker.Forward(-DistanceBehind, radius);
            double ground = atlas.GroundAt(Pose.Position);
            double feet = atlas.GroundAt(walker.Position);
            EyeAltitude = Math.Max(feet + HeightAboveFeet, ground + Clearance);
            HeightAboveGround = EyeAltitude - ground;
        }
    }
}
