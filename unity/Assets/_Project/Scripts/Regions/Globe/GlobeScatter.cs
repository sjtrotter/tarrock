using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Detail tiers and culling for the generated layout, on the CPU (bench updateTrees; the
    /// engine's LOD groups and frustum culling are not used, because the lens moves everything
    /// in the vertex stage). Each frame every block of every cluster (a 100 m square of a
    /// 300 m wood cell, or a whole stop) gets one state: a tier, or not drawn (beyond its last
    /// band, not wholly inside the view distance, or outside the view, tested where the lens
    /// draws it). A list per asset and level of detail is refilled from the blocks' instance
    /// runs only when a block entering or leaving it changed state: a copy, never a rebuild,
    /// and nothing at all while no block changes. Plain C#.
    /// </summary>
    public sealed class GlobeScatter
    {
        public const int LodSlots = 3;
        public const int ListCount = GlobeAssetInfo.AssetCount * LodSlots;

        private const double CullSlack = 30.0;

        private readonly GlobeLayout _layout;
        private readonly GlobeBlock[] _blocks;
        private readonly int[] _blockCluster;
        private readonly int[] _state;
        private readonly GlobeInstance[][] _lists;
        private readonly int[] _counts;
        private readonly bool[] _dirty;
        private readonly bool[] _uploaded;
        private readonly bool[] _refilledLast;
        private readonly bool[] _clusterChanged;
        private GlobeInstance[] _instances;
        private double[] _blockBase;

        public GlobeScatter(GlobeLayout layout)
        {
            _layout = layout ?? throw new ArgumentNullException(nameof(layout));
            var blocks = new System.Collections.Generic.List<GlobeBlock>();
            var owners = new System.Collections.Generic.List<int>();
            for (int c = 0; c < layout.Clusters.Count; c++)
            {
                foreach (GlobeBlock b in layout.Clusters[c].Blocks)
                {
                    if (b.Total > 0)
                    {
                        blocks.Add(b);
                        owners.Add(c);
                    }
                }
            }

            _blocks = blocks.ToArray();
            _blockCluster = owners.ToArray();
            _clusterChanged = new bool[layout.Clusters.Count];
            _state = new int[_blocks.Length];
            _lists = new GlobeInstance[ListCount][];
            _counts = new int[ListCount];
            _dirty = new bool[ListCount];
            _uploaded = new bool[ListCount];
            _refilledLast = new bool[ListCount];
            for (int a = 0; a < GlobeAssetInfo.AssetCount; a++)
            {
                int n = layout.CountOf((GlobeAsset)a);
                for (int lod = 0; lod < LodSlots; lod++)
                {
                    _lists[a * LodSlots + lod] = new GlobeInstance[lod < GlobeAssetInfo.LodCount((GlobeAsset)a) ? Math.Max(1, n) : 1];
                }
            }

            for (int c = 0; c < _state.Length; c++)
            {
                _state[c] = GlobeTiers.None;
            }
        }

        public GlobeLayout Layout => _layout;

        /// <summary>Lists refilled since construction (a list refill copies the blocks of every cluster drawing into it).</summary>
        public int ListRefills { get; private set; }

        /// <summary>Block runs copied since construction.</summary>
        public int BlockCopies { get; private set; }

        /// <summary>Clusters with a block whose state changed on the last <see cref="Update"/>.</summary>
        public int Changed { get; private set; }

        /// <summary>The blocks the scatter tiers (non-empty ones, cluster by cluster).</summary>
        public int BlockCount => _blocks.Length;

        public GlobeBlock Block(int index) => _blocks[index];

        /// <summary>The cluster that block <paramref name="index"/> belongs to.</summary>
        public int ClusterOfBlock(int index) => _blockCluster[index];

        /// <summary>Whether cluster <paramref name="cluster"/> had a block change state on the last update.</summary>
        public bool ClusterChanged(int cluster) => _clusterChanged[cluster];

        /// <summary>Instances in all lists after the last update.</summary>
        public int InstanceCount { get; private set; }

        public static int ListIndex(GlobeAsset asset, int lod) => (int)asset * LodSlots + lod;

        /// <summary>The state of block <paramref name="block"/>: its tier, or <see cref="GlobeTiers.None"/>.</summary>
        public int StateOf(int block) => _state[block];

        public int CountOf(int list) => _counts[list];

        /// <summary>Whether list <paramref name="list"/> was refilled by the last <see cref="Update"/>.</summary>
        public bool RefilledLastUpdate(int list) => _refilledLast[list];

        /// <summary>The list's instances (the first <see cref="CountOf"/> are live). Do not modify.</summary>
        public GlobeInstance[] List(int list) => _lists[list];

        /// <summary>True once per refill: the renderer uploads the list and clears the flag.</summary>
        public bool TakeUpload(int list)
        {
            if (_uploaded[list])
            {
                return false;
            }

            _uploaded[list] = true;
            return true;
        }

        /// <summary>Use another walked globe's instances (same layout, its own base heights). Every list refills.</summary>
        public void SetWorld(GlobeInstance[] instances, HeightAtlas atlas)
        {
            if (instances == null || instances.Length != _layout.Placements.Count)
            {
                throw new ArgumentException("Instances do not match the layout", nameof(instances));
            }

            _instances = instances;
            _blockBase = new double[_blocks.Length];
            for (int b = 0; b < _blocks.Length; b++)
            {
                _blockBase[b] = atlas.GroundAt(_blocks[b].Centre);
                _state[b] = GlobeTiers.None;
            }

            for (int i = 0; i < ListCount; i++)
            {
                _counts[i] = 0;
                _dirty[i] = true;
            }
        }

        /// <summary>
        /// Choose every cluster's state for a camera, then refill the lists that changed.
        /// <paramref name="frustum"/> may be default (no view culling).
        /// </summary>
        public void Update(in GlobeLens lens, in ViewFrustum frustum, double viewDistance) =>
            Update(lens, frustum, viewDistance, default);

        /// <summary>
        /// As <see cref="Update(in GlobeLens, in ViewFrustum, double)"/>, keeping a block out of
        /// view whose shadow can reach the view (<paramref name="shadows"/>): it is drawn (the
        /// main pass clips it away) so it casts into the shadow map.
        /// </summary>
        public void Update(in GlobeLens lens, in ViewFrustum frustum, double viewDistance, in GlobeShadowReach shadows)
        {
            if (_instances == null)
            {
                return;
            }

            double radius = lens.WalkedRadius;
            int changed = 0;
            Array.Clear(_clusterChanged, 0, _clusterChanged.Length);
            for (int b = 0; b < _state.Length; b++)
            {
                GlobeBlock blk = _blocks[b];
                int tier = Choose(blk, _layout.Clusters[_blockCluster[b]].Bands, b, lens, frustum, radius, viewDistance, shadows);
                if (tier == _state[b])
                {
                    continue;
                }

                if (!_clusterChanged[_blockCluster[b]])
                {
                    _clusterChanged[_blockCluster[b]] = true;
                    changed++;
                }

                MarkLists(blk, _state[b]);
                MarkLists(blk, tier);
                _state[b] = tier;
            }

            Changed = changed;
            int total = 0;
            for (int list = 0; list < ListCount; list++)
            {
                _refilledLast[list] = _dirty[list];
                if (_dirty[list])
                {
                    Refill(list);
                }

                total += _counts[list];
            }

            InstanceCount = total;
        }

        private int Choose(GlobeBlock cl, GlobeBandSet bands, int b, in GlobeLens lens, in ViewFrustum frustum, double radius, double viewDistance, in GlobeShadowReach shadows)
        {
            double s = radius * GlobeGeodesy.Angle(lens.C, cl.Centre);
            double r = radius * cl.Radius;
            if (s + r > viewDistance)
            {
                return GlobeTiers.None; // never past the view distance, not even in part
            }

            int tier = GlobeTiers.Choose(bands, Math.Max(0.0, s - r));
            if (tier == GlobeTiers.None || !frustum.IsSet)
            {
                return tier;
            }

            // Cull where the lens draws the cluster: its bounding sphere, stretched as the lens
            // stretches the ground out there (as CdlodSelector does for terrain nodes).
            LensPoint drawn = lens.Apply(cl.Centre, _blockBase[b] + 0.5 * cl.Height);
            double sFar = Math.Min(s + r, Math.PI * radius * 0.98);
            double sw = radius * Math.Sin(sFar / radius);
            double rv = lens.LensRadius;
            double stretch = sw > 1.0 ? Math.Min(4.0, Math.Max(1.0, rv * Math.Sin(sFar / rv) / sw)) : 4.0;
            double bound = r * stretch + 0.5 * cl.Height + CullSlack;
            if (frustum.IntersectsSphere(drawn.Unity, bound))
            {
                return tier;
            }

            return shadows.Reaches(frustum, drawn.Unity, bound, cl.Height, Math.Max(0.0, s - r)) ? tier : GlobeTiers.None;
        }

        private void MarkLists(GlobeBlock blk, int tier)
        {
            for (int a = 0; a < GlobeAssetInfo.AssetCount; a++)
            {
                int lod = GlobeAssetInfo.LodFor((GlobeAsset)a, tier);
                if (lod >= 0 && blk.Count[a] > 0)
                {
                    _dirty[ListIndex((GlobeAsset)a, lod)] = true;
                }
            }
        }

        private void Refill(int list)
        {
            int asset = list / LodSlots, lod = list % LodSlots;
            GlobeInstance[] dst = _lists[list];
            int n = 0;
            for (int b = 0; b < _state.Length; b++)
            {
                int tier = _state[b];
                GlobeBlock cl = _blocks[b];
                int count = cl.Count[asset];
                if (count == 0 || GlobeAssetInfo.LodFor((GlobeAsset)asset, tier) != lod)
                {
                    continue;
                }

                Array.Copy(_instances, cl.Start[asset], dst, n, count);
                n += count;
                BlockCopies++;
            }

            _counts[list] = n;
            _dirty[list] = false;
            _uploaded[list] = false;
            ListRefills++;
        }
    }
}
