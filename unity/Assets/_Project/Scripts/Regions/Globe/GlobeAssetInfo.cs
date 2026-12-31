namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// What the layout needs to know about each model of the pack (MANIFEST.md, measured in
    /// Unity at import): how many detail levels it has, the radius of its footprint (metres,
    /// for keeping trees out of buildings), its height, and how far its origin is let into
    /// the ground. Buildings, posts and roots already reach 0.3 m below their origin; rocks
    /// are lowered by up to a fifth of their height.
    /// </summary>
    public static class GlobeAssetInfo
    {
        public const int AssetCount = 20;

        private static readonly int[] LodCounts = { 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2 };

        // The light fixtures (from the torch post on) are small, so the trees' rule keeps clear of
        // them by their own footprint and their height is above their origin (the wall torch's
        // origin is on the wall, 2 m up).
        private static readonly double[] Footprints =
        {
            3.5, 2.3, 2.5, 1.0, 0.35, 0.65, 1.35, 4.8, 8.6, 4.6, 1.1, 1.8, 0.4, 4.6, 3.2, 0.35, 0.3, 0.6, 0.6, 0.7,
        };

        private static readonly double[] Heights =
        {
            9.0, 11.0, 12.0, 1.4, 0.213, 0.87, 1.52, 6.667, 10.437, 3.891, 2.523, 3.5, 1.2, 11.368, 4.63, 2.4, 0.9, 1.0, 0.6, 1.9,
        };

        /// <summary>Detail levels the asset has (LOD0..LODn-1).</summary>
        public static int LodCount(GlobeAsset asset) => LodCounts[(int)asset];

        /// <summary>The radius of the asset's footprint on the ground, metres.</summary>
        public static double Footprint(GlobeAsset asset) => Footprints[(int)asset];

        /// <summary>The asset's height above its origin, metres.</summary>
        public static double Height(GlobeAsset asset) => Heights[(int)asset];

        /// <summary>
        /// The asset's level of detail for a tier: the tier, or its coarsest level; -1 if it is
        /// not drawn in that tier (bushes in the far woods).
        /// </summary>
        public static int LodFor(GlobeAsset asset, int tier)
        {
            if (tier >= GlobeTiers.None || (asset == GlobeAsset.Bush && tier >= 3) || tier > LightPropFinestTier(asset))
            {
                return -1;
            }

            return tier < LodCounts[(int)asset] ? tier : LodCounts[(int)asset] - 1;
        }

        public static bool IsVegetation(GlobeAsset asset) => asset <= GlobeAsset.Bush;

        /// <summary>The light fixtures: torch post, wall torch, brazier, campfire, lantern post.</summary>
        public static bool IsLightProp(GlobeAsset asset) => asset >= GlobeAsset.TorchPost && asset <= GlobeAsset.LanternPost;

        // The coarsest tier a light fixture is drawn in (a wall torch only near, the others to
        // their LOD1's band); its flame and glow carry it farther. Anything else: every tier.
        private static int LightPropFinestTier(GlobeAsset asset) =>
            !IsLightProp(asset) ? GlobeTiers.Count : asset == GlobeAsset.WallTorch ? 0 : 1;

        /// <summary>The kind of fire a light fixture holds (<see cref="IsLightProp"/> only).</summary>
        public static GlobeFireKind FireKind(GlobeAsset asset)
        {
            switch (asset)
            {
                case GlobeAsset.WallTorch: return GlobeFireKind.WallTorch;
                case GlobeAsset.Brazier: return GlobeFireKind.Brazier;
                case GlobeAsset.Campfire: return GlobeFireKind.Campfire;
                case GlobeAsset.LanternPost: return GlobeFireKind.LanternPost;
                default: return GlobeFireKind.TorchPost;
            }
        }

        /// <summary>What an asset's night-glow mask glows with (GlobeGlowKind), if it has one.</summary>
        public static GlobeGlowKind GlowKind(GlobeAsset asset)
        {
            switch (asset)
            {
                case GlobeAsset.Cottage:
                case GlobeAsset.Inn:
                case GlobeAsset.Stable:
                case GlobeAsset.Shrine:
                case GlobeAsset.CardHouse:
                    return GlobeGlowKind.Windows;
                case GlobeAsset.LanternPost: return GlobeGlowKind.Lantern;
                case GlobeAsset.Brazier:
                case GlobeAsset.Campfire:
                    return GlobeGlowKind.Coals;
                default: return GlobeGlowKind.None;
            }
        }

        /// <summary>
        /// How far a building's front wall (its door side, the model's -Z) stands from its origin,
        /// metres: the face of its timbers beside the door at torch height, measured on the
        /// pack's meshes (GlobeCi.ProbeWalls; MANIFEST.md gives the walls' footprints as 6 x 4.8 m
        /// and 13.5 x 6.6 m); 0 for anything without a door wall to hang a torch on.
        /// </summary>
        public static double FrontWall(GlobeAsset asset) =>
            asset == GlobeAsset.Cottage ? 2.56 : asset == GlobeAsset.Inn ? 3.49 : 0.0;

        public static bool IsRock(GlobeAsset asset) => asset >= GlobeAsset.RockA && asset <= GlobeAsset.RockC;

        public static bool IsBuilding(GlobeAsset asset) =>
            asset == GlobeAsset.Cottage || asset == GlobeAsset.Inn || asset == GlobeAsset.Stable ||
            asset == GlobeAsset.Well || asset == GlobeAsset.Shrine || asset == GlobeAsset.CardHouse;
    }
}
