using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Conservative height bounds for every quadtree node of the atlas: the lowest and highest
    /// texel a node's bilinear surface can reach. A bilinear patch never leaves the range of
    /// its corner texels, so these bounds are exact enough for culling and never miss a peak
    /// (the bench sampled nine points per node, which can). Coarse levels come from a
    /// min/max pyramid; fine levels scan their few texels directly.
    /// </summary>
    public sealed class AtlasBounds
    {
        private const int ScanTexels = 16;

        private readonly HeightAtlas _atlas;
        private readonly int _intervals;
        private readonly int _pyramidLevels;
        private readonly float[][] _min;
        private readonly float[][] _max;

        public AtlasBounds(HeightAtlas atlas)
        {
            _atlas = atlas ?? throw new ArgumentNullException(nameof(atlas));
            _intervals = atlas.TexelsPerFace - 1;
            if ((_intervals & (_intervals - 1)) != 0)
            {
                throw new ArgumentException("TexelsPerFace must be a power of two plus one", nameof(atlas));
            }

            int scanLevel = 0;
            while ((_intervals >> scanLevel) > ScanTexels)
            {
                scanLevel++;
            }

            _pyramidLevels = scanLevel + 1;
            _min = new float[_pyramidLevels][];
            _max = new float[_pyramidLevels][];
            for (int level = scanLevel; level >= 0; level--)
            {
                int count = 1 << level;
                _min[level] = new float[6 * count * count];
                _max[level] = new float[6 * count * count];
                for (int face = 0; face < 6; face++)
                {
                    for (int iy = 0; iy < count; iy++)
                    {
                        for (int ix = 0; ix < count; ix++)
                        {
                            int k = (face * count + iy) * count + ix;
                            float lo, hi;
                            if (level == scanLevel)
                            {
                                Scan(face, level, ix, iy, out lo, out hi);
                            }
                            else
                            {
                                int c = count * 2;
                                lo = float.MaxValue;
                                hi = float.MinValue;
                                for (int q = 0; q < 4; q++)
                                {
                                    int ck = (face * c + iy * 2 + q / 2) * c + ix * 2 + q % 2;
                                    lo = Math.Min(lo, _min[level + 1][ck]);
                                    hi = Math.Max(hi, _max[level + 1][ck]);
                                }
                            }

                            _min[level][k] = lo;
                            _max[level][k] = hi;
                        }
                    }
                }
            }
        }

        /// <summary>The height range of node (face, depth, ix, iy), whose face parameters span 2 / 2^depth.</summary>
        public void Range(int face, int depth, int ix, int iy, out float min, out float max)
        {
            if (depth < _pyramidLevels)
            {
                int count = 1 << depth;
                int k = (face * count + iy) * count + ix;
                min = _min[depth][k];
                max = _max[depth][k];
                return;
            }

            Scan(face, depth, ix, iy, out min, out max);
        }

        private void Scan(int face, int depth, int ix, int iy, out float min, out float max)
        {
            double per = (double)_intervals / (1L << depth);
            int i0 = Math.Max(0, (int)Math.Floor(ix * per)), i1 = Math.Min(_intervals, (int)Math.Ceiling((ix + 1) * per));
            int j0 = Math.Max(0, (int)Math.Floor(iy * per)), j1 = Math.Min(_intervals, (int)Math.Ceiling((iy + 1) * per));
            if (i1 == i0)
            {
                i1 = Math.Min(_intervals, i0 + 1);
            }

            if (j1 == j0)
            {
                j1 = Math.Min(_intervals, j0 + 1);
            }

            min = float.MaxValue;
            max = float.MinValue;
            for (int j = j0; j <= j1; j++)
            {
                for (int i = i0; i <= i1; i++)
                {
                    float h = _atlas.TexelHeight(face, i, j);
                    if (h < min)
                    {
                        min = h;
                    }

                    if (h > max)
                    {
                        max = h;
                    }
                }
            }
        }
    }
}
