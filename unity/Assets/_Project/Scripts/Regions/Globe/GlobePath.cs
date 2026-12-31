using System;
using System.Collections.Generic;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A path on the walked globe (a road, a footpath): a polyline of great-circle arcs
    /// between unit vectors, measured in angle, so the same path lies in the same place on
    /// every walked radius. Plain C#; the terrain field, the layout and the ground paint all
    /// ask it the same questions (where is the point at this distance along; how far to the
    /// side of the path is this place).
    /// </summary>
    public sealed class GlobePath
    {
        private const int ChunkSegments = 8;

        private readonly Vec3d[] _points;
        private readonly double[] _along;
        private readonly Vec3d[] _chunkCentre;
        private readonly double[] _chunkRadius;

        public GlobePath(IReadOnlyList<Vec3d> points)
        {
            if (points == null || points.Count < 2)
            {
                throw new ArgumentException("A path needs at least two points", nameof(points));
            }

            _points = new Vec3d[points.Count];
            _along = new double[points.Count];
            for (int i = 0; i < points.Count; i++)
            {
                _points[i] = points[i].Normalized();
                _along[i] = i == 0 ? 0.0 : _along[i - 1] + GlobeGeodesy.Angle(_points[i - 1], _points[i]);
            }

            int chunks = (SegmentCount + ChunkSegments - 1) / ChunkSegments;
            _chunkCentre = new Vec3d[chunks];
            _chunkRadius = new double[chunks];
            for (int c = 0; c < chunks; c++)
            {
                int first = c * ChunkSegments, last = Math.Min(SegmentCount, first + ChunkSegments);
                Vec3d sum = Vec3d.Zero;
                for (int i = first; i <= last; i++)
                {
                    sum = sum + _points[i];
                }

                Vec3d centre = sum.Normalized();
                double r = 0.0;
                for (int i = first; i <= last; i++)
                {
                    r = Math.Max(r, GlobeGeodesy.Angle(centre, _points[i]));
                }

                _chunkCentre[c] = centre;
                _chunkRadius[c] = r;
            }

            Vec3d all = Vec3d.Zero;
            for (int i = 0; i < _points.Length; i++)
            {
                all = all + _points[i];
            }

            Centre = all.Normalized();
            double reach = 0.0;
            for (int i = 0; i < _points.Length; i++)
            {
                reach = Math.Max(reach, GlobeGeodesy.Angle(Centre, _points[i]));
            }

            Reach = reach;
        }

        public int Count => _points.Length;

        public int SegmentCount => _points.Length - 1;

        /// <summary>Total length, radians of arc.</summary>
        public double Length => _along[_along.Length - 1];

        /// <summary>A unit vector at the middle of the path's points, and the angle that reaches all of them.</summary>
        public Vec3d Centre { get; }

        public double Reach { get; }

        public Vec3d this[int index] => _points[index];

        /// <summary>Radians along the path at vertex <paramref name="index"/>.</summary>
        public double AlongAt(int index) => _along[index];

        public Vec3d PointAt(double along)
        {
            int i = SegmentAt(along);
            double len = _along[i + 1] - _along[i];
            double t = len > 0.0 ? Math.Min(1.0, Math.Max(0.0, (along - _along[i]) / len)) : 0.0;
            return Slerp(_points[i], _points[i + 1], t, len);
        }

        /// <summary>The unit tangent of travel at a distance along (the segment's direction there).</summary>
        public Vec3d TangentAt(double along)
        {
            int i = SegmentAt(along);
            Vec3d p = PointAt(along);
            return GlobeGeodesy.Tangentize(_points[i + 1] - _points[i], p);
        }

        /// <summary>The place <paramref name="lateral"/> radians to the right (negative: left) of the path at <paramref name="along"/>.</summary>
        public Vec3d Offset(double along, double lateral)
        {
            Vec3d p = PointAt(along);
            Vec3d right = GlobeGeodesy.RightOf(p, TangentAt(along));
            return GlobeGeodesy.Step(p, right, lateral).Normalized();
        }

        /// <summary>
        /// The signed angle from <paramref name="d"/> to the nearest point of the path (positive
        /// on the right of travel), and how far along that nearest point is. Beyond either end
        /// the distance is to the end point. Exact for great-circle segments.
        /// </summary>
        public double Nearest(Vec3d d, out double along)
        {
            double best = double.MaxValue;
            double bestSigned = 0.0;
            along = 0.0;
            for (int c = 0; c < _chunkCentre.Length; c++)
            {
                double gap = GlobeGeodesy.Angle(d, _chunkCentre[c]) - _chunkRadius[c];
                if (gap > best)
                {
                    continue;
                }

                int first = c * ChunkSegments, last = Math.Min(SegmentCount, first + ChunkSegments);
                for (int i = first; i < last; i++)
                {
                    double a = SegmentDistance(i, d, out double signed, out double t);
                    if (a < best)
                    {
                        best = a;
                        bestSigned = signed;
                        along = _along[i] + t;
                    }
                }
            }

            return bestSigned;
        }

        /// <summary>The unsigned angle to the path (see <see cref="Nearest"/>).</summary>
        public double DistanceTo(Vec3d d) => Math.Abs(Nearest(d, out _));

        private double SegmentDistance(int i, Vec3d d, out double signed, out double t)
        {
            Vec3d a = _points[i], b = _points[i + 1];
            double len = _along[i + 1] - _along[i];
            Vec3d left = Vec3d.Cross(a, b);
            double ll = left.Length;
            if (ll < 1e-15)
            {
                t = 0.0;
                double e = GlobeGeodesy.Angle(d, a);
                signed = e;
                return e;
            }

            left = left * (1.0 / ll);
            double side = Vec3d.Dot(d, left);
            Vec3d q = d - left * side;
            double ql = q.Length;
            double angleFromA = ql > 1e-15 ? Math.Atan2(Vec3d.Dot(Vec3d.Cross(a, q * (1.0 / ql)), left), Vec3d.Dot(a, q * (1.0 / ql))) : 0.0;
            double lateral = -Math.Asin(Math.Max(-1.0, Math.Min(1.0, side)));
            if (angleFromA < 0.0)
            {
                t = 0.0;
                double e = GlobeGeodesy.Angle(d, a);
                signed = lateral >= 0.0 ? e : -e;
                return e;
            }

            if (angleFromA > len)
            {
                t = len;
                double e = GlobeGeodesy.Angle(d, b);
                signed = lateral >= 0.0 ? e : -e;
                return e;
            }

            t = angleFromA;
            signed = lateral;
            return Math.Abs(lateral);
        }

        private int SegmentAt(double along)
        {
            if (along <= 0.0)
            {
                return 0;
            }

            if (along >= Length)
            {
                return SegmentCount - 1;
            }

            int lo = 0, hi = SegmentCount - 1;
            while (lo < hi)
            {
                int mid = (lo + hi + 1) / 2;
                if (_along[mid] <= along)
                {
                    lo = mid;
                }
                else
                {
                    hi = mid - 1;
                }
            }

            return lo;
        }

        private static Vec3d Slerp(Vec3d a, Vec3d b, double t, double angle)
        {
            if (angle < 1e-12)
            {
                return a;
            }

            double s = Math.Sin(angle);
            return (a * (Math.Sin((1.0 - t) * angle) / s) + b * (Math.Sin(t * angle) / s)).Normalized();
        }
    }
}
