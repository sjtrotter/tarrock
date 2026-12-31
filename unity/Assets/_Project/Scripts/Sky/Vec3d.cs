using System;
using System.Globalization;

namespace Tarrock.Sky
{
    /// <summary>
    /// An immutable double-precision 3-vector. The sky's frame is the reference's ground
    /// (body) frame: +Y is the north pole, longitude 0 (the Noonlands) lies on +Z and
    /// longitude +90 degrees (east) on +X. That frame is right-handed; Unity's is
    /// left-handed, so a renderer maps it deliberately (for example by negating Z).
    /// </summary>
    public readonly struct Vec3d : IEquatable<Vec3d>
    {
        public Vec3d(double x, double y, double z)
        {
            X = x;
            Y = y;
            Z = z;
        }

        public double X { get; }
        public double Y { get; }
        public double Z { get; }

        public static Vec3d Zero => new Vec3d(0.0, 0.0, 0.0);
        public static Vec3d UnitY => new Vec3d(0.0, 1.0, 0.0);

        public double Length => Math.Sqrt(X * X + Y * Y + Z * Z);

        public static Vec3d operator +(Vec3d a, Vec3d b) => new Vec3d(a.X + b.X, a.Y + b.Y, a.Z + b.Z);
        public static Vec3d operator -(Vec3d a, Vec3d b) => new Vec3d(a.X - b.X, a.Y - b.Y, a.Z - b.Z);
        public static Vec3d operator -(Vec3d a) => new Vec3d(-a.X, -a.Y, -a.Z);
        public static Vec3d operator *(Vec3d a, double s) => new Vec3d(a.X * s, a.Y * s, a.Z * s);
        public static Vec3d operator *(double s, Vec3d a) => new Vec3d(a.X * s, a.Y * s, a.Z * s);

        public static double Dot(Vec3d a, Vec3d b) => a.X * b.X + a.Y * b.Y + a.Z * b.Z;

        public static Vec3d Cross(Vec3d a, Vec3d b) =>
            new Vec3d(a.Y * b.Z - a.Z * b.Y, a.Z * b.X - a.X * b.Z, a.X * b.Y - a.Y * b.X);

        /// <summary>This vector scaled to unit length; the zero vector stays zero.</summary>
        public Vec3d Normalized()
        {
            double length = Length;
            return this * (1.0 / (length == 0.0 ? 1.0 : length));
        }

        /// <summary>
        /// This vector turned by <paramref name="angle"/> radians about the unit
        /// <paramref name="axis"/> (right-hand rule), through a unit quaternion with the same
        /// arithmetic as the reference page's THREE.js r128 applyAxisAngle.
        /// </summary>
        public Vec3d RotateAbout(Vec3d axis, double angle)
        {
            double halfAngle = angle / 2.0;
            double s = Math.Sin(halfAngle);
            double qx = axis.X * s, qy = axis.Y * s, qz = axis.Z * s, qw = Math.Cos(halfAngle);
            double ix = qw * X + qy * Z - qz * Y;
            double iy = qw * Y + qz * X - qx * Z;
            double iz = qw * Z + qx * Y - qy * X;
            double iw = -qx * X - qy * Y - qz * Z;
            return new Vec3d(
                ix * qw + iw * -qx + iy * -qz - iz * -qy,
                iy * qw + iw * -qy + iz * -qx - ix * -qz,
                iz * qw + iw * -qz + ix * -qy - iy * -qx);
        }

        public bool Equals(Vec3d other) => X.Equals(other.X) && Y.Equals(other.Y) && Z.Equals(other.Z);

        public override bool Equals(object obj) => obj is Vec3d other && Equals(other);

        public override int GetHashCode()
        {
            unchecked
            {
                int hash = X.GetHashCode();
                hash = (hash * 397) ^ Y.GetHashCode();
                return (hash * 397) ^ Z.GetHashCode();
            }
        }

        public override string ToString() =>
            string.Format(CultureInfo.InvariantCulture, "({0:R}, {1:R}, {2:R})", X, Y, Z);
    }
}
