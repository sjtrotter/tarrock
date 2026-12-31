namespace Tarrock.Editor
{
    using System.Collections.Generic;
    using UnityEditor;
    using UnityEngine;

    /// <summary>
    /// Import settings for the globe prototype's asset pack (Art/GlobeProto/), applied in code
    /// so a fresh checkout imports it the same way; the FBX and PNG files are never edited.
    /// Models: scale 1 from the file's metres, axis conversion baked in, no materials, cameras,
    /// lights, animation or colliders; each mesh gets its smoothed normals in UV channel 3
    /// for the ink outline (an inverted hull needs one normal per position, and the pack's
    /// meshes split normals at every hard edge). Textures: the pack's colours are sRGB and
    /// import as sRGB, decoded to linear as they are read, for the globe shaders and stock
    /// materials alike (both light in linear light); the night-glow masks
    /// (&lt;texture&gt;_Emission.png) are data and import linear, one channel; the flame keeps
    /// its straight alpha and clamps; mipmaps, trilinear, anisotropic; the ground textures and
    /// the moon repeat, the moon clamps at the poles.
    /// </summary>
    public sealed class GlobeArtImporter : AssetPostprocessor
    {
        public const string Folder = "Assets/_Project/Art/GlobeProto/";

        /// <summary>UV channel holding each vertex's smoothed (per-position) normal.</summary>
        public const int OutlineNormalChannel = 3;

        private const int Version = 4;

        public override uint GetVersion() => Version;

        private static bool InPack(string path) => path.Replace('\\', '/').StartsWith(Folder, System.StringComparison.Ordinal);

        private void OnPreprocessModel()
        {
            if (!InPack(assetPath))
            {
                return;
            }

            var mi = (ModelImporter)assetImporter;
            mi.globalScale = 1f;
            mi.useFileScale = true;
            mi.bakeAxisConversion = true;
            mi.materialImportMode = ModelImporterMaterialImportMode.None;
            mi.importAnimation = false;
            mi.animationType = ModelImporterAnimationType.None;
            mi.importCameras = false;
            mi.importLights = false;
            mi.importBlendShapes = false;
            mi.importVisibility = false;
            mi.importConstraints = false;
            mi.addCollider = false;
            mi.isReadable = false;
            mi.meshCompression = ModelImporterMeshCompression.Off;
            mi.optimizeMeshPolygons = true;
            mi.optimizeMeshVertices = true;
            mi.importNormals = ModelImporterNormals.Import;
            mi.importTangents = ModelImporterTangents.None;
            mi.generateSecondaryUV = false;
            mi.preserveHierarchy = false;
        }

        private void OnPostprocessModel(GameObject root)
        {
            if (!InPack(assetPath))
            {
                return;
            }

            foreach (MeshFilter mf in root.GetComponentsInChildren<MeshFilter>(true))
            {
                if (mf.sharedMesh != null)
                {
                    WriteSmoothedNormals(mf.sharedMesh);
                }
            }
        }

        private void OnPreprocessTexture()
        {
            if (!InPack(assetPath))
            {
                return;
            }

            var ti = (TextureImporter)assetImporter;
            string file = System.IO.Path.GetFileNameWithoutExtension(assetPath);
            bool ground = file.StartsWith("Ground_", System.StringComparison.Ordinal);
            bool moon = file.StartsWith("Moon_", System.StringComparison.Ordinal);
            bool mask = file.EndsWith("_Emission", System.StringComparison.Ordinal);
            bool flame = file.StartsWith("Flame_", System.StringComparison.Ordinal);
            ti.textureType = mask ? TextureImporterType.SingleChannel : TextureImporterType.Default;
            ti.textureShape = TextureImporterShape.Texture2D;
            ti.sRGBTexture = !mask;
            ti.alphaSource = flame ? TextureImporterAlphaSource.FromInput : TextureImporterAlphaSource.None;
            ti.alphaIsTransparency = flame;
            if (mask)
            {
                var settings = new TextureImporterSettings();
                ti.ReadTextureSettings(settings);
                settings.singleChannelComponent = TextureImporterSingleChannelComponent.Red;
                ti.SetTextureSettings(settings);
            }
            ti.isReadable = false;
            ti.mipmapEnabled = true;
            ti.mipmapFilter = TextureImporterMipFilter.KaiserFilter;
            ti.streamingMipmaps = false;
            ti.filterMode = FilterMode.Trilinear;
            ti.anisoLevel = ground ? 8 : 4;
            ti.maxTextureSize = 2048;
            ti.textureCompression = TextureImporterCompression.CompressedHQ;
            ti.npotScale = TextureImporterNPOTScale.None;
            if (moon)
            {
                ti.wrapModeU = TextureWrapMode.Repeat;
                ti.wrapModeV = TextureWrapMode.Clamp;
            }
            else if (flame)
            {
                ti.wrapMode = TextureWrapMode.Clamp;
            }
            else
            {
                ti.wrapMode = TextureWrapMode.Repeat;
            }
        }

        /// <summary>Average the normals of all vertices sharing a position (to 0.1 mm) into UV channel 3.</summary>
        private static void WriteSmoothedNormals(Mesh mesh)
        {
            Vector3[] positions = mesh.vertices;
            Vector3[] normals = mesh.normals;
            if (normals == null || normals.Length != positions.Length)
            {
                return;
            }

            var sums = new Dictionary<Vector3Int, Vector3>(positions.Length);
            var keys = new Vector3Int[positions.Length];
            for (int i = 0; i < positions.Length; i++)
            {
                Vector3 p = positions[i] * 10000f;
                var key = new Vector3Int(Mathf.RoundToInt(p.x), Mathf.RoundToInt(p.y), Mathf.RoundToInt(p.z));
                keys[i] = key;
                sums.TryGetValue(key, out Vector3 s);
                sums[key] = s + normals[i];
            }

            var smoothed = new List<Vector3>(positions.Length);
            for (int i = 0; i < positions.Length; i++)
            {
                Vector3 s = sums[keys[i]];
                smoothed.Add(s.sqrMagnitude > 1e-12f ? s.normalized : normals[i]);
            }

            mesh.SetUVs(OutlineNormalChannel, smoothed);
        }
    }
}
