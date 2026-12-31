using System;
using System.Collections.Generic;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// CDLOD node selection over the cube-sphere quadtree (bench: visit, selectTerrain).
    /// Each frame it walks the six face trees from the root, drops nodes beyond the ground
    /// cap or outside the view (tested where the lens draws them), subdivides while a node is
    /// nearer than the next level's range, and emits the rest as patches. No geometry is ever
    /// rebuilt; the vertex shader reads heights from the atlas and morphs each patch's odd
    /// vertices onto the coarser grid as it nears its range, so neighbouring levels never
    /// crack. Allocation-free per frame once the node cache is warm.
    /// </summary>
    public sealed class CdlodSelector
    {
        /// <summary>Cells along one patch edge (the bench's GRID_N).</summary>
        public const int GridCells = 8;

        private const int CacheCapacity = 65536;
        private const int CacheClearAt = 60000;
        private const double FinestPatchMetres = 40.0;
        private const double RangeFactor = 6.4;
        private const double MorphStartFraction = 0.8;
        private const double DrownedBelow = -15.0;
        private const double CullSlack = 40.0;

        private readonly AtlasBounds _bounds;
        private readonly Dictionary<long, NodeInfo> _cache = new Dictionary<long, NodeInfo>(CacheCapacity);
        private readonly double _radius;

        private GlobeLens _lens;
        private ViewFrustum _frustum;
        private double _cap;
        private double _lodHeight;
        private bool _skipDrowned;
        private CdlodNode[] _output;
        private int _count;

        public CdlodSelector(HeightAtlas atlas, AtlasBounds bounds)
        {
            if (atlas == null)
            {
                throw new ArgumentNullException(nameof(atlas));
            }

            _bounds = bounds ?? throw new ArgumentNullException(nameof(bounds));
            _radius = atlas.Radius;
            FaceLength = _radius * Math.PI / 2.0;
            MaxDepth = Math.Max(1, (int)Math.Ceiling(Math.Log(FaceLength / FinestPatchMetres, 2.0)));
        }

        /// <summary>Metres along a cube face's edge on the walked globe.</summary>
        public double FaceLength { get; }

        public int MaxDepth { get; }

        /// <summary>Patches that did not fit in the output array on the last selection.</summary>
        public int Overflow { get; private set; }

        /// <summary>The distance inside which a node of this depth is split (bench rangeAt).</summary>
        public double RangeAt(int depth) => RangeFactor * FaceLength / (1 << depth);

        /// <summary>
        /// Select the patches to draw. <paramref name="frustum"/> may be default (no view culling).
        /// Returns the number written to <paramref name="output"/>.
        /// </summary>
        public int Select(
            in GlobeLens lens,
            in ViewFrustum frustum,
            double capMetres,
            double lodHeight,
            bool skipDrowned,
            CdlodNode[] output)
        {
            _lens = lens;
            _frustum = frustum;
            _cap = capMetres;
            _lodHeight = Math.Max(1.0, lodHeight);
            _skipDrowned = skipDrowned;
            _output = output ?? throw new ArgumentNullException(nameof(output));
            _count = 0;
            Overflow = 0;
            if (_cache.Count > CacheClearAt)
            {
                _cache.Clear();
            }

            for (int face = 0; face < 6; face++)
            {
                Visit(face, 0, 0, 0);
            }

            _output = null;
            return _count;
        }

        private void Visit(int face, int depth, int ix, int iy)
        {
            NodeInfo nd = Node(face, depth, ix, iy);
            double sC = _radius * GlobeGeodesy.Angle(_lens.C, nd.Centre);
            double minS = Math.Max(0.0, sC - nd.Radius);
            if (minS > _cap)
            {
                return;
            }

            if (_frustum.IsSet)
            {
                LensPoint drawn = _lens.Apply(nd.Centre, 0.5 * (nd.HeightMin + nd.HeightMax));
                double sFar = Math.Min(sC + nd.Radius, Math.PI * _radius * 0.98);
                double sw = _radius * Math.Sin(sFar / _radius);
                double rv = _lens.LensRadius;
                double stretch = sw > 1.0 ? Math.Min(4.0, Math.Max(1.0, rv * Math.Sin(sFar / rv) / sw)) : 4.0;
                double r = nd.Radius * stretch + 0.5 * (nd.HeightMax - nd.HeightMin) + CullSlack;
                if (!_frustum.IntersectsSphere(drawn.Unity, r))
                {
                    return;
                }
            }

            if (depth < MaxDepth && Math.Sqrt(minS * minS + _lodHeight * _lodHeight) < RangeAt(depth + 1))
            {
                Visit(face, depth + 1, ix * 2, iy * 2);
                Visit(face, depth + 1, ix * 2 + 1, iy * 2);
                Visit(face, depth + 1, ix * 2, iy * 2 + 1);
                Visit(face, depth + 1, ix * 2 + 1, iy * 2 + 1);
                return;
            }

            if (_skipDrowned && nd.HeightMax < DrownedBelow)
            {
                return; // wholly under the sea: the sea covers it
            }

            if (_count >= _output.Length)
            {
                Overflow++;
                return;
            }

            double span = 2.0 / (1 << depth);
            _output[_count++] = new CdlodNode(
                (float)(-1.0 + ix * span),
                (float)(-1.0 + iy * span),
                (float)span,
                face,
                (float)(MorphStartFraction * RangeAt(depth)),
                (float)RangeAt(depth));
        }

        private NodeInfo Node(int face, int depth, int ix, int iy)
        {
            long key = ((long)face << 60) | ((long)depth << 52) | ((long)ix << 26) | (long)iy;
            if (_cache.TryGetValue(key, out NodeInfo nd))
            {
                return nd;
            }

            double span = 2.0 / (1 << depth);
            double a0 = -1.0 + ix * span, b0 = -1.0 + iy * span;
            Vec3d c = HeightAtlas.FaceDirection(face, a0 + span / 2.0, b0 + span / 2.0);
            double rad = 0.0;
            for (int j = 0; j <= 1; j++)
            {
                for (int i = 0; i <= 1; i++)
                {
                    rad = Math.Max(rad, GlobeGeodesy.Angle(c, HeightAtlas.FaceDirection(face, a0 + span * i, b0 + span * j)));
                }
            }

            _bounds.Range(face, depth, ix, iy, out float hmin, out float hmax);
            nd = new NodeInfo(c, rad * _radius * 1.02, hmin, hmax);
            _cache[key] = nd;
            return nd;
        }

        private readonly struct NodeInfo
        {
            public NodeInfo(Vec3d centre, double radius, float heightMin, float heightMax)
            {
                Centre = centre;
                Radius = radius;
                HeightMin = heightMin;
                HeightMax = heightMax;
            }

            public Vec3d Centre { get; }
            public double Radius { get; }
            public float HeightMin { get; }
            public float HeightMax { get; }
        }
    }
}
