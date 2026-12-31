namespace Tarrock.Editor
{
    using System.IO;
    using Tarrock.Regions.Globe;
    using UnityEditor;
    using UnityEngine;

    /// <summary>
    /// Finds the globe asset pack's imported meshes and textures by the pack's names
    /// (Models/&lt;Asset&gt;.fbx holding &lt;Asset&gt;_LOD0.., Textures/&lt;Asset&gt;_BaseColor.png), and makes
    /// the authored scenes' materials on GlobePlaced.shader. Used by the generators only.
    /// </summary>
    internal static class GlobeArtLibrary
    {
        public const string ModelDirectory = GlobeArtImporter.Folder + "Models/";
        public const string TextureDirectory = GlobeArtImporter.Folder + "Textures/";
        public const string MaterialDirectory = "Assets/_Project/Materials/Globe/";
        public const string PlacedShaderPath = "Assets/_Project/Shaders/Globe/GlobePlaced.shader";

        public static Mesh Mesh(GlobeAsset asset, int lod)
        {
            string name = GlobeArtSet.FileName(asset);
            string wanted = name + "_LOD" + lod;
            foreach (Object o in AssetDatabase.LoadAllAssetsAtPath(ModelDirectory + name + ".fbx"))
            {
                if (o is Mesh m && m.name == wanted)
                {
                    return m;
                }
            }

            return null;
        }

        public static Texture2D Texture(string name)
        {
            var t = AssetDatabase.LoadAssetAtPath<Texture2D>(TextureDirectory + name + ".png");
            if (t == null)
            {
                throw new FileNotFoundException("Missing texture " + TextureDirectory + name + ".png");
            }

            return t;
        }

        public const string StockDirectory = MaterialDirectory + "Stock/";

        /// <summary>
        /// A stock URP Lit material for an asset, for the stock-material experiment
        /// (GlobeStockPlaced): the pack's own base colour texture (imported sRGB, as the globe
        /// shaders read it too), no specular reflection of any kind (the globe shaders have
        /// none). Written once, then reused.
        /// </summary>
        public static Material StockMaterial(GlobeAsset asset)
        {
            Directory.CreateDirectory(StockDirectory);
            string path = StockDirectory + "StockLit_" + GlobeArtSet.FileName(asset) + ".mat";
            Material mat = StockLit(path);
            mat.SetTexture("_BaseMap", Texture(GlobeArtSet.TextureName(asset)));
            mat.SetColor("_BaseColor", Color.white);
            EditorUtility.SetDirty(mat);
            return mat;
        }

        /// <summary>A plain-coloured stock URP Lit material (the stand-in figure, the walker). <paramref name="colour"/> is a display (sRGB) colour.</summary>
        public static Material StockColour(string name, Color colour)
        {
            Directory.CreateDirectory(StockDirectory);
            Material mat = StockLit(StockDirectory + "StockLit_" + name + ".mat");
            mat.SetTexture("_BaseMap", null);
            mat.SetColor("_BaseColor", colour);
            EditorUtility.SetDirty(mat);
            return mat;
        }

        private static Material StockLit(string path)
        {
            Shader lit = Shader.Find("Universal Render Pipeline/Lit");
            if (lit == null)
            {
                throw new FileNotFoundException("Missing shader Universal Render Pipeline/Lit");
            }

            var mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null)
            {
                mat = new Material(lit);
                AssetDatabase.CreateAsset(mat, path);
            }

            mat.shader = lit;

            // The specular workflow with a black specular colour: pure Lambert, as the globe
            // shaders light (the metallic workflow keeps 4% for a dielectric's reflection).
            mat.SetFloat("_WorkflowMode", 0f);
            mat.EnableKeyword("_SPECULAR_SETUP");
            mat.SetColor("_SpecColor", Color.black);
            mat.SetFloat("_Smoothness", 0f);
            mat.SetFloat("_Metallic", 0f);
            mat.SetFloat("_SpecularHighlights", 0f);
            mat.SetFloat("_EnvironmentReflections", 0f);
            mat.EnableKeyword("_SPECULARHIGHLIGHTS_OFF");
            mat.EnableKeyword("_ENVIRONMENTREFLECTIONS_OFF");
            mat.enableInstancing = false;
            return mat;
        }

        /// <summary>An asset's night-glow mask (Textures/&lt;its colour texture&gt;_Emission.png), or null if it has none.</summary>
        public static Texture2D GlowMask(GlobeAsset asset) =>
            AssetDatabase.LoadAssetAtPath<Texture2D>(TextureDirectory + GlobeArtSet.TextureName(asset) + "_Emission.png");

        /// <summary>Where a light fixture's flame sits: its model's FlamePoint empty, model frame (zero if it has none).</summary>
        public static Vector3 FlamePoint(GlobeAsset asset)
        {
            var root = AssetDatabase.LoadAssetAtPath<GameObject>(ModelDirectory + GlobeArtSet.FileName(asset) + ".fbx");
            if (root == null)
            {
                return Vector3.zero;
            }

            foreach (Transform t in root.GetComponentsInChildren<Transform>(true))
            {
                if (t.name == FlamePointName)
                {
                    return root.transform.InverseTransformPoint(t.position);
                }
            }

            return Vector3.zero;
        }

        /// <summary>The name of the empty that marks a fixture's flame (MANIFEST.md).</summary>
        public const string FlamePointName = "FlamePoint";

        /// <summary>The flame's mesh: the one mesh of Models/Flame.fbx.</summary>
        public static Mesh FlameMesh()
        {
            foreach (Object o in AssetDatabase.LoadAllAssetsAtPath(ModelDirectory + "Flame.fbx"))
            {
                if (o is Mesh m)
                {
                    return m;
                }
            }

            throw new FileNotFoundException("Missing mesh in " + ModelDirectory + "Flame.fbx");
        }

        /// <summary>The mean over Flame_Color.png of its brightness (Rec. 709) times its opacity: the share of a card that glows.</summary>
        public static float FlameShape()
        {
            byte[] png = File.ReadAllBytes(TextureDirectory + "Flame_Color.png");
            var tex = new Texture2D(2, 2, TextureFormat.RGBA32, false, true);
            try
            {
                if (!tex.LoadImage(png, false))
                {
                    throw new IOException("Could not read Flame_Color.png");
                }

                double sum = 0.0;
                Color32[] px = tex.GetPixels32();
                foreach (Color32 c in px)
                {
                    sum += (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255.0 * (c.a / 255.0);
                }

                return (float)(sum / px.Length);
            }
            finally
            {
                Object.DestroyImmediate(tex);
            }
        }

        /// <summary>
        /// The authored scenes' material for an asset: GlobePlaced.shader with its base colour and,
        /// if <paramref name="glows"/>, its night-glow mask (written once, then reused). The twins
        /// of the stock-material experiment do not glow, so their walls compare like for like.
        /// </summary>
        public static Material PlacedMaterial(GlobeAsset asset, bool glows = true)
        {
            Directory.CreateDirectory(MaterialDirectory);
            Texture2D mask = glows ? GlowMask(asset) : null;
            string path = MaterialDirectory + "GlobePlaced_" + GlobeArtSet.FileName(asset) + (glows ? string.Empty : "_Dark") + ".mat";
            var shader = AssetDatabase.LoadAssetAtPath<Shader>(PlacedShaderPath);
            if (shader == null)
            {
                throw new FileNotFoundException("Missing " + PlacedShaderPath);
            }

            var mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null)
            {
                mat = new Material(shader);
                AssetDatabase.CreateAsset(mat, path);
            }

            mat.shader = shader;
            mat.SetTexture("_BaseMap", Texture(GlobeArtSet.TextureName(asset)));
            mat.SetVector("_Tint", Vector4.one);
            mat.SetTexture("_EmissionMap", mask);
            mat.SetFloat("_GlowKind", mask != null ? (float)GlobeAssetInfo.GlowKind(asset) : 0f);
            mat.enableInstancing = false;
            EditorUtility.SetDirty(mat);
            return mat;
        }
    }
}
