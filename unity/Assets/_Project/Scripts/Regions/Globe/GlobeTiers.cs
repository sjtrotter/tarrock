using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The detail tiers' distance bands (bench BANDS and TREE_T, re-cut for the asset pack's
    /// LOD0 / LOD1 / LOD2): a block draws tier 0 while its nearest point is inside the first
    /// band, tier 1 inside the second, and so on, and nothing past the last band or past the
    /// view distance. Tier 3 is the far woods: the trees' LOD2 without the bushes, which are
    /// too small to see out there. Distances are walked metres. Prototype values, set by eye
    /// and by the integrated-GPU measurement, not canon.
    /// </summary>
    public static class GlobeTiers
    {
        /// <summary>Tier value for "not drawn".</summary>
        public const int None = 4;

        public const int Count = 4;

        // Upper bound of tiers 0, 1, 2 for each band set (metres from the cluster's nearest point).
        private static readonly double[,] Bands =
        {
            { 40.0, 200.0, 650.0, 4200.0 },   // woods: full detail in the block you stand in; none past 4.2 km, where the haze has taken 93% of a tree
            { 260.0, 1.0e7, 1.0e7, 1.0e7 },   // buildings: LOD0 near, LOD1 out to the view distance
            { 420.0, 1.0e7, 1.0e7, 1.0e7 },   // the Card House: keeps detail farther out
            { 140.0, 650.0, 650.0, 650.0 },   // wells, the shrine: gone beyond 650 m
            { 150.0, 600.0, 600.0, 600.0 },   // distance posts
            { 60.0, 320.0, 320.0, 320.0 },    // scattered rocks
        };

        /// <summary>The tier for a cluster whose nearest point is <paramref name="nearMetres"/> away.</summary>
        public static int Choose(GlobeBandSet set, double nearMetres)
        {
            int s = (int)set;
            for (int t = 0; t < Count; t++)
            {
                if (nearMetres < Bands[s, t])
                {
                    return t;
                }
            }

            return None;
        }

        /// <summary>The farthest any tier of <paramref name="set"/> is drawn (before the view distance).</summary>
        public static double Reach(GlobeBandSet set) => Bands[(int)set, Count - 1];

        /// <summary>The upper bound of tier <paramref name="tier"/> of a band set.</summary>
        public static double UpperBound(GlobeBandSet set, int tier)
        {
            if (tier < 0 || tier >= Count)
            {
                throw new ArgumentOutOfRangeException(nameof(tier));
            }

            return Bands[(int)set, tier];
        }
    }
}
