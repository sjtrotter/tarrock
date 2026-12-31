using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// THE LENS (technical.md §The walked globe and the lens; bench globe-lens.html, the GLSL
    /// <c>lens()</c> and <c>lensCPU()</c>). Play happens on the walked globe of radius R_w; the
    /// picture is drawn as if on a globe of radius R_v. Each point keeps its geodesic distance,
    /// its bearing and its height from the camera's ground point and is redrawn on the R_v
    /// sphere, with the drop in its stable form, 2 (R_v + h) sin²(s / 2R_v), never
    /// R_v cos − R_v. With R_v = R_w it is the identity (the true curve). This is the CPU copy
    /// of the vertex shaders' <c>GlobeLens</c> (GlobeCommon.hlsl), in doubles, for tests and
    /// culling; nothing outside drawing reads R_v.
    /// </summary>
    public readonly struct GlobeLens
    {
        public GlobeLens(Vec3d groundPoint, Vec3d heading, double walkedRadius, double lensRadius)
        {
            if (!(walkedRadius > 0.0) || !(lensRadius > 0.0))
            {
                throw new ArgumentOutOfRangeException(nameof(walkedRadius));
            }

            C = groundPoint.Normalized();
            N = GlobeGeodesy.Tangentize(heading, C);
            E = GlobeGeodesy.RightOf(C, N);
            WalkedRadius = walkedRadius;
            LensRadius = lensRadius;
        }

        /// <summary>The camera's ground point (unit, ground frame).</summary>
        public Vec3d C { get; }

        /// <summary>The camera's heading (forward, unit tangent at C).</summary>
        public Vec3d N { get; }

        /// <summary>The camera's right (N × C).</summary>
        public Vec3d E { get; }

        public double WalkedRadius { get; }
        public double LensRadius { get; }

        /// <summary>Draw the point at unit direction <paramref name="xh"/> and height <paramref name="h"/> above the walked sphere.</summary>
        public LensPoint Apply(Vec3d xh, double h)
        {
            Vec3d d = xh - C;
            double aw = 2.0 * Math.Asin(Math.Min(1.0, 0.5 * d.Length));
            double s = WalkedRadius * aw;
            Vec3d t = d - C * Vec3d.Dot(d, C);
            double tl = t.Length;
            double dx = tl > 1e-15 ? Vec3d.Dot(t, E) / tl : 0.0;
            double dn = tl > 1e-15 ? Vec3d.Dot(t, N) / tl : 0.0;
            double rv = LensRadius;
            double av = s / rv;
            double sh = Math.Sin(0.5 * av);
            double horizontal = (rv + h) * Math.Sin(av);
            var local = new Vec3d(horizontal * dx, h - 2.0 * (rv + h) * sh * sh, -horizontal * dn);
            Vec3d axis = tl > 1e-15 ? Vec3d.Cross(C, t) * (1.0 / tl) : new Vec3d(1.0, 0.0, 0.0);
            return new LensPoint(local, s, axis, av - aw);
        }

        /// <summary>
        /// The inverse of <see cref="Apply"/> in closed form: from a drawn point (Unity
        /// walked-view frame) back to the unit vector of the walked-globe place under it and
        /// its height. Exact for every point not straight above or below the camera's ground
        /// point's antipode.
        /// </summary>
        public Vec3d Invert(Vec3d unityPoint, out double height)
        {
            Vec3d local = GlobeFrame.FromUnity(unityPoint);
            double rv = LensRadius;
            double rho = Math.Sqrt(local.X * local.X + local.Z * local.Z);
            double up = local.Y + rv;
            height = Math.Sqrt(up * up + rho * rho) - rv;
            double av = Math.Atan2(rho, up);
            double aw = av * rv / WalkedRadius;
            if (rho < 1e-12)
            {
                return C;
            }

            Vec3d t = E * (local.X / rho) + N * (-local.Z / rho);
            return (C * Math.Cos(aw) + t * Math.Sin(aw)).Normalized();
        }

        /// <summary>A ground-frame direction in the camera's right-handed frame (bench toCam): x right, y up, z backwards.</summary>
        public Vec3d ToLocal(Vec3d groundVector) =>
            new Vec3d(Vec3d.Dot(groundVector, E), Vec3d.Dot(groundVector, C), -Vec3d.Dot(groundVector, N));

        /// <summary>A ground-frame direction in Unity's walked-view frame (x right, y up, z forwards).</summary>
        public Vec3d ToUnity(Vec3d groundVector) => GlobeFrame.ToUnity(ToLocal(groundVector));

        /// <summary>A vector attached at a lensed point (a normal, an up), turned as the lens turns the ground there.</summary>
        public Vec3d AttachedToUnity(Vec3d groundVector, LensPoint at) =>
            ToUnity(groundVector.RotateAbout(at.Axis, at.DeltaAngle));

        /// <summary>The drawn horizon's dip below level, radians, for an eye <paramref name="eye"/> metres above the drawn sphere.</summary>
        public static double HorizonDip(double lensRadius, double eye) =>
            Math.Acos(lensRadius / (lensRadius + Math.Max(eye, 0.01)));
    }
}
