using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A perspective view volume as six inward-facing planes, in the walked view's Unity
    /// frame, in doubles, so terrain culling runs in plain C# and is testable without a camera.
    /// </summary>
    public readonly struct ViewFrustum
    {
        private readonly Vec3d _n0, _n1, _n2, _n3, _n4, _n5;
        private readonly double _d0, _d1, _d2, _d3, _d4, _d5;

        private ViewFrustum(Vec3d position, Vec3d forward, Vec3d n2, Vec3d n3, Vec3d n4, Vec3d n5, double near, double far)
        {
            _n0 = forward;
            _n1 = -forward;
            _n2 = n2;
            _n3 = n3;
            _n4 = n4;
            _n5 = n5;
            _d0 = -Vec3d.Dot(_n0, position + forward * near);
            _d1 = -Vec3d.Dot(_n1, position + forward * far);
            _d2 = -Vec3d.Dot(_n2, position);
            _d3 = -Vec3d.Dot(_n3, position);
            _d4 = -Vec3d.Dot(_n4, position);
            _d5 = -Vec3d.Dot(_n5, position);
            IsSet = true;
        }

        /// <summary>False for the default value: <see cref="IntersectsSphere"/> then accepts everything.</summary>
        public bool IsSet { get; }

        /// <summary>
        /// The frustum of a camera at <paramref name="position"/> looking along unit
        /// <paramref name="forward"/> with unit <paramref name="up"/> (left-handed: right = up × forward),
        /// vertical field of view <paramref name="fovY"/> radians.
        /// </summary>
        public static ViewFrustum Perspective(Vec3d position, Vec3d forward, Vec3d up, double fovY, double aspect, double near, double far)
        {
            // Unity is left-handed: right = up × forward.
            Vec3d right = Vec3d.Cross(up, forward).Normalized();
            Vec3d u = Vec3d.Cross(forward, right).Normalized();
            double ty = Math.Tan(0.5 * fovY), tx = ty * aspect;
            return new ViewFrustum(
                position,
                forward,
                (forward * tx + right).Normalized(), // left plane, facing inwards
                (forward * tx - right).Normalized(), // right plane
                (forward * ty + u).Normalized(), // bottom plane
                (forward * ty - u).Normalized(), // top plane
                near,
                far);
        }

        public bool IntersectsSphere(Vec3d centre, double radius)
        {
            if (!IsSet)
            {
                return true;
            }

            return Vec3d.Dot(_n0, centre) + _d0 >= -radius
                   && Vec3d.Dot(_n1, centre) + _d1 >= -radius
                   && Vec3d.Dot(_n2, centre) + _d2 >= -radius
                   && Vec3d.Dot(_n3, centre) + _d3 >= -radius
                   && Vec3d.Dot(_n4, centre) + _d4 >= -radius
                   && Vec3d.Dot(_n5, centre) + _d5 >= -radius;
        }

        public bool Contains(Vec3d point) => IntersectsSphere(point, 0.0);
    }
}
