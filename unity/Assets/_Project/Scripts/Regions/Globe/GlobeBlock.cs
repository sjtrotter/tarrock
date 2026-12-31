using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A part of a <see cref="GlobeCluster"/> that chooses its tier on its own: a 100 m square
    /// of a 300 m wood cell (so the full-detail tier stays close to the walker), or the whole
    /// of any other cluster. Its placements are contiguous in the layout, sorted by asset.
    /// </summary>
    public sealed class GlobeBlock
    {
        public GlobeBlock(Vec3d centre)
        {
            Centre = centre;
            Start = new int[GlobeAssetInfo.AssetCount];
            Count = new int[GlobeAssetInfo.AssetCount];
        }

        public Vec3d Centre { get; internal set; }

        /// <summary>The angle from the centre that reaches every placement's footprint.</summary>
        public double Radius { get; internal set; }

        /// <summary>The tallest thing in the block, metres (for culling).</summary>
        public double Height { get; internal set; }

        /// <summary>Index of the block's first placement of each asset.</summary>
        public int[] Start { get; }

        /// <summary>How many placements of each asset the block holds.</summary>
        public int[] Count { get; }

        public int Total { get; internal set; }
    }
}
