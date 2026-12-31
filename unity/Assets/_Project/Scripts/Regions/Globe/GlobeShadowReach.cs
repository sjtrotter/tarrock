using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Which things outside the view must still be drawn into the main light's shadow map: a
    /// caster within the shadow distance whose shadow, thrown away from the light, can reach the
    /// view. The CPU culls the globe's objects through the lens (the engine cannot), so without
    /// this a tree just behind the camera with the sun ahead would lose its shadow. The shadow
    /// of a thing <c>h</c> high falls at most <c>h / sin(altitude)</c> along the light, and
    /// never past the shadow distance. Plain C#; default (distance 0) keeps nothing extra.
    /// </summary>
    public readonly struct GlobeShadowReach
    {
        /// <summary>Below this sine (about 3 degrees) the light's altitude counts as this, and the shadow distance bounds the reach.</summary>
        public const double MinSine = 0.05;

        /// <param name="towardLight">Towards the main light, walked view (Unity frame), unit.</param>
        /// <param name="sine">The sine of the light's altitude at the camera's place.</param>
        /// <param name="distance">The shadow distance, metres (0: no shadows).</param>
        public GlobeShadowReach(Vec3d towardLight, double sine, double distance)
        {
            TowardLight = towardLight;
            Sine = sine;
            Distance = Math.Max(0.0, distance);
        }

        public Vec3d TowardLight { get; }

        public double Sine { get; }

        /// <summary>The shadow distance, metres; 0 when nothing casts.</summary>
        public double Distance { get; }

        public bool IsSet => Distance > 0.0;

        /// <summary>How far, and which way, the shadow of a thing <paramref name="height"/> metres high can reach (drawn frame).</summary>
        public Vec3d Sweep(double height)
        {
            if (!IsSet)
            {
                return Vec3d.Zero;
            }

            double length = Math.Min(Distance, Math.Max(0.0, height) / Math.Max(Sine, MinSine));
            return TowardLight * -length;
        }

        /// <summary>
        /// Whether a caster bounded by a sphere at <paramref name="centre"/> (drawn) of
        /// <paramref name="radius"/>, <paramref name="height"/> high, whose nearest point is
        /// <paramref name="nearMetres"/> along the ground, can throw its shadow into the view:
        /// within the shadow distance, and the sphere swept along its shadow touches the frustum.
        /// </summary>
        public bool Reaches(in ViewFrustum frustum, Vec3d centre, double radius, double height, double nearMetres)
        {
            if (!IsSet || nearMetres > Distance)
            {
                return false;
            }

            Vec3d sweep = Sweep(height);
            return frustum.IntersectsSphere(centre + sweep * 0.5, radius + 0.5 * sweep.Length);
        }
    }
}
