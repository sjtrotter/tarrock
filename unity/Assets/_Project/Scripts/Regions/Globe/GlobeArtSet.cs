using System;
using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The asset pack as the scene holds it (Art/GlobeProto/): each model's meshes by level of
    /// detail, its base colour and its night-glow mask (if it has one), where a light fixture's
    /// flame sits (its FlamePoint, model frame), the flame itself (mesh, texture, and the mean
    /// of its texture's shape), the five ground textures and the moon. Filled by the scene's
    /// generator (GlobeProtoGenerator) from the imported FBX sub-assets; never edited by hand.
    /// </summary>
    [Serializable]
    public sealed class GlobeArtSet
    {
        public const int LodSlots = GlobeScatter.LodSlots;

        [SerializeField] private Mesh[] _meshes = new Mesh[GlobeAssetInfo.AssetCount * LodSlots];
        [SerializeField] private Texture2D[] _baseColors = new Texture2D[GlobeAssetInfo.AssetCount];
        [SerializeField] private Texture2D[] _glowMasks = new Texture2D[GlobeAssetInfo.AssetCount];
        [SerializeField] private Vector3[] _flamePoints = new Vector3[GlobeAssetInfo.AssetCount];
        [SerializeField] private Mesh _flame;
        [SerializeField] private Texture2D _flameTexture;
        [SerializeField] private float _flameShape = 0.25f;
        [SerializeField] private Texture2D _grass;
        [SerializeField] private Texture2D _dirt;
        [SerializeField] private Texture2D _rock;
        [SerializeField] private Texture2D _sand;
        [SerializeField] private Texture2D _cobble;
        [SerializeField] private Texture2D _moon;

        public Texture2D Grass => _grass;
        public Texture2D Dirt => _dirt;
        public Texture2D Rock => _rock;
        public Texture2D Sand => _sand;
        public Texture2D Cobble => _cobble;
        public Texture2D Moon => _moon;

        /// <summary>The flame's crossed cards (Flame.fbx), origin at its base.</summary>
        public Mesh Flame => _flame;

        public Texture2D FlameTexture => _flameTexture;

        /// <summary>The mean over the flame texture of its brightness times its opacity: the share of a card that glows.</summary>
        public float FlameShape => _flameShape;

        /// <summary>The asset's night-glow mask (white glows), or null.</summary>
        public Texture2D GlowMask(GlobeAsset asset)
        {
            int i = (int)asset;
            return _glowMasks != null && i < _glowMasks.Length ? _glowMasks[i] : null;
        }

        /// <summary>Where a light fixture's flame sits, model frame metres (its FlamePoint); zero for anything else.</summary>
        public Vector3 FlamePoint(GlobeAsset asset)
        {
            int i = (int)asset;
            return _flamePoints != null && i < _flamePoints.Length ? _flamePoints[i] : Vector3.zero;
        }

        /// <summary>The asset's mesh at a level of detail, or null if it has no such level.</summary>
        public Mesh Mesh(GlobeAsset asset, int lod)
        {
            int i = (int)asset * LodSlots + lod;
            return _meshes != null && i < _meshes.Length ? _meshes[i] : null;
        }

        public Texture2D BaseColor(GlobeAsset asset)
        {
            int i = (int)asset;
            return _baseColors != null && i < _baseColors.Length ? _baseColors[i] : null;
        }

        /// <summary>True when every model has its levels and its colour, and every texture is there.</summary>
        public bool IsComplete
        {
            get
            {
                for (int a = 0; a < GlobeAssetInfo.AssetCount; a++)
                {
                    for (int lod = 0; lod < GlobeAssetInfo.LodCount((GlobeAsset)a); lod++)
                    {
                        if (Mesh((GlobeAsset)a, lod) == null)
                        {
                            return false;
                        }
                    }

                    if (BaseColor((GlobeAsset)a) == null)
                    {
                        return false;
                    }
                }

                return _grass != null && _dirt != null && _rock != null && _sand != null && _cobble != null && _moon != null
                    && _flame != null && _flameTexture != null;
            }
        }

        /// <summary>The pack's file name of an asset (Models/&lt;name&gt;.fbx, meshes &lt;name&gt;_LOD0..).</summary>
        public static string FileName(GlobeAsset asset)
        {
            switch (asset)
            {
                case GlobeAsset.TreeBroadleaf: return "Tree_Broadleaf";
                case GlobeAsset.TreeBroadleafB: return "Tree_Broadleaf_B";
                case GlobeAsset.TreeConifer: return "Tree_Conifer";
                case GlobeAsset.Bush: return "Bush";
                case GlobeAsset.RockA: return "Rock_A";
                case GlobeAsset.RockB: return "Rock_B";
                case GlobeAsset.RockC: return "Rock_C";
                case GlobeAsset.Cottage: return "Cottage";
                case GlobeAsset.Inn: return "Inn";
                case GlobeAsset.Stable: return "Stable";
                case GlobeAsset.Well: return "Well";
                case GlobeAsset.Shrine: return "Shrine";
                case GlobeAsset.DistancePost: return "DistancePost";
                case GlobeAsset.CardHouse: return "CardHouse";
                case GlobeAsset.TorchPost: return "TorchPost";
                case GlobeAsset.WallTorch: return "WallTorch";
                case GlobeAsset.Brazier: return "Brazier";
                case GlobeAsset.Campfire: return "Campfire";
                case GlobeAsset.LanternPost: return "LanternPost";
                default: return "Boat";
            }
        }

        /// <summary>The asset's base colour texture name (the three rocks share one).</summary>
        public static string TextureName(GlobeAsset asset) =>
            GlobeAssetInfo.IsRock(asset) ? "Rocks_BaseColor" : FileName(asset) + "_BaseColor";
    }
}
