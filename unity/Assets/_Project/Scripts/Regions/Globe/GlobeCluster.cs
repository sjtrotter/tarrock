using System.Collections.Generic;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A group of placements that is refilled together (bench "clusters" and tree cells): a
    /// 300 m cell of woods, a stop on the road, a distance post. A wood cell is split into nine
    /// 100 m blocks that choose their tiers on their own; any other cluster is one block. A
    /// cluster is refilled only when one of its blocks changes tier.
    /// </summary>
    public sealed class GlobeCluster
    {
        private readonly List<GlobeBlock> _blocks = new List<GlobeBlock>();

        public GlobeCluster(Vec3d centre, GlobeBandSet bands)
        {
            Centre = centre;
            Bands = bands;
        }

        /// <summary>The middle of the cluster (unit vector).</summary>
        public Vec3d Centre { get; internal set; }

        /// <summary>The angle from the centre that reaches every placement's footprint.</summary>
        public double Radius { get; internal set; }

        public GlobeBandSet Bands { get; }

        public IReadOnlyList<GlobeBlock> Blocks => _blocks;

        public int Total { get; internal set; }

        /// <summary>How many placements of an asset the cluster holds (all blocks).</summary>
        public int CountOf(GlobeAsset asset)
        {
            int n = 0;
            foreach (GlobeBlock b in _blocks)
            {
                n += b.Count[(int)asset];
            }

            return n;
        }

        internal int AddBlock(Vec3d centre)
        {
            _blocks.Add(new GlobeBlock(centre));
            return _blocks.Count - 1;
        }
    }
}
