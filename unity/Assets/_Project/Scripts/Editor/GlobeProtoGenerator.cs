namespace Tarrock.Editor
{
    using System.IO;
    using Tarrock.Regions.Globe;
    using UnityEditor;
    using UnityEditor.SceneManagement;
    using UnityEngine;
    using UnityEngine.InputSystem;
    using UnityEngine.Rendering;
    using UnityEngine.Rendering.Universal;

    /// <summary>
    /// Writes the globe prototype scene, GlobeProto.unity, from nothing: the composition root
    /// (<see cref="GlobeProtoBootstrap"/>), its developer overlay, the walked-view camera and the
    /// orrery camera, the asset pack's meshes and textures (the bootstrap's art set) and the
    /// loader's index of authored scenes (the spawn hamlet, GlobeHamletGenerator). Everything
    /// else (the globes, their atlases, the road slice's plan and layout) is generated at load
    /// from the seed, so the scene holds no content. It also lists both scenes in the build
    /// settings, which additive loading needs. The only writer of that scene; never hand-edit
    /// its YAML.
    /// </summary>
    public static class GlobeProtoGenerator
    {
        public const string ScenePath = "Assets/_Project/Scenes/Sandbox/GlobeProto.unity";

        private const string ShaderDirectory = "Assets/_Project/Shaders/Globe/";
        private const string ActionsPath = "Assets/_Project/Input/GlobeProtoActions.inputactions";

        /// <summary>The scene's post-processing profile (written here): URP's own effects held neutral, bloom for the trial.</summary>
        public const string PostProfilePath = "Assets/_Project/Scenes/Sandbox/GlobeProtoPost.asset";

        [MenuItem("Tarrock/Globe/Generate GlobeProto Scene")]
        public static void Generate()
        {
            Directory.CreateDirectory(Path.GetDirectoryName(ScenePath) ?? "Assets");
            UnityEngine.SceneManagement.Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            RenderSettings.skybox = null;
            RenderSettings.ambientMode = AmbientMode.Flat;
            RenderSettings.ambientLight = Color.black;
            RenderSettings.fog = false;

            Camera walk = MakeCamera("WalkCamera", 60f, 0.2f, 100000f, true);
            walk.gameObject.tag = "MainCamera";
            walk.gameObject.AddComponent<AudioListener>();
            Camera orrery = MakeCamera("OrreryCamera", 40f, 0.01f, 200f, false);

            // Unity's own lights for the near field, aimed and coloured each frame by the sky at
            // the camera's place (GlobeLightRig); the walked view draws URP's main-light shadows.
            walk.GetUniversalAdditionalCameraData().renderShadows = true;
            Light sun = MakeLight("SunLight");
            Light moon = MakeLight("MoonLight");

            var root = new GameObject("GlobeProto");
            var bootstrap = root.AddComponent<GlobeProtoBootstrap>();
            var overlay = root.AddComponent<GlobeDevOverlay>();

            var so = new SerializedObject(bootstrap);
            so.FindProperty("_walkCamera").objectReferenceValue = walk;
            so.FindProperty("_orreryCamera").objectReferenceValue = orrery;
            so.FindProperty("_actions").objectReferenceValue = Require<InputActionAsset>(ActionsPath);
            so.FindProperty("_terrainShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeTerrain.shader");
            so.FindProperty("_seaShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeSea.shader");
            so.FindProperty("_skyShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeSky.shader");
            so.FindProperty("_orreryShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeOrrery.shader");
            so.FindProperty("_bodyShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeBody.shader");
            so.FindProperty("_propShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeProp.shader");
            so.FindProperty("_eyeShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeEye.shader");
            so.FindProperty("_flameShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeFlame.shader");
            so.FindProperty("_farLightShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeFarLight.shader");
            so.FindProperty("_precipShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobePrecip.shader");
            so.FindProperty("_weatherFieldShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeWxField.shader");
            so.FindProperty("_cloudShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeCloud.shader");
            so.FindProperty("_orbitCloudShader").objectReferenceValue = Require<Shader>(ShaderDirectory + "GlobeOrbitCloud.shader");
            so.FindProperty("_walkerMaterial").objectReferenceValue = GlobeArtLibrary.StockColour("Walker", new Color(0.78f, 0.22f, 0.16f));
            so.FindProperty("_postVolume").objectReferenceValue = MakeVolume();
            so.FindProperty("_sunLight").objectReferenceValue = sun;
            so.FindProperty("_moonLight").objectReferenceValue = moon;
            SerializedProperty holds = so.FindProperty("_weatherHolds");
            holds.arraySize = 1;
            holds.GetArrayElementAtIndex(0).objectReferenceValue = GlobeHoldAssets.NoonHeart();
            WireArt(so.FindProperty("_art"));
            GlobeHamletGenerator.Site(GlobeProtoBootstrap.DefaultSeed, out double lat, out double lon);
            SerializedProperty places = so.FindProperty("_authoredPlaces");
            places.arraySize = 1;
            SerializedProperty hamlet = places.GetArrayElementAtIndex(0);
            hamlet.FindPropertyRelative("_sceneName").stringValue = GlobeHamletGenerator.SceneName;
            hamlet.FindPropertyRelative("_latitudeDegrees").doubleValue = lat;
            hamlet.FindPropertyRelative("_longitudeDegrees").doubleValue = lon;
            hamlet.FindPropertyRelative("_loadMetres").floatValue = GlobeHamletGenerator.LoadMetres;
            hamlet.FindPropertyRelative("_unloadMetres").floatValue = GlobeHamletGenerator.UnloadMetres;
            so.ApplyModifiedPropertiesWithoutUndo();

            var overlaySo = new SerializedObject(overlay);
            overlaySo.FindProperty("_bootstrap").objectReferenceValue = bootstrap;
            overlaySo.ApplyModifiedPropertiesWithoutUndo();

            if (!EditorSceneManager.SaveScene(scene, ScenePath))
            {
                throw new IOException("Could not save " + ScenePath);
            }

            Debug.Log("[GlobeProto] Generated " + ScenePath);
            EnsureInBuild(ScenePath);
            EnsureInBuild(GlobeHamletGenerator.ScenePath);
        }

        private static void WireArt(SerializedProperty art)
        {
            SerializedProperty meshes = art.FindPropertyRelative("_meshes");
            meshes.arraySize = GlobeAssetInfo.AssetCount * GlobeArtSet.LodSlots;
            SerializedProperty colours = art.FindPropertyRelative("_baseColors");
            colours.arraySize = GlobeAssetInfo.AssetCount;
            SerializedProperty masks = art.FindPropertyRelative("_glowMasks");
            masks.arraySize = GlobeAssetInfo.AssetCount;
            SerializedProperty flamePoints = art.FindPropertyRelative("_flamePoints");
            flamePoints.arraySize = GlobeAssetInfo.AssetCount;
            for (int a = 0; a < GlobeAssetInfo.AssetCount; a++)
            {
                var asset = (GlobeAsset)a;
                for (int lod = 0; lod < GlobeArtSet.LodSlots; lod++)
                {
                    Mesh mesh = lod < GlobeAssetInfo.LodCount(asset) ? GlobeArtLibrary.Mesh(asset, lod) : null;
                    if (lod < GlobeAssetInfo.LodCount(asset) && mesh == null)
                    {
                        throw new FileNotFoundException("Missing mesh " + GlobeArtSet.FileName(asset) + "_LOD" + lod);
                    }

                    meshes.GetArrayElementAtIndex(a * GlobeArtSet.LodSlots + lod).objectReferenceValue = mesh;
                }

                colours.GetArrayElementAtIndex(a).objectReferenceValue = GlobeArtLibrary.Texture(GlobeArtSet.TextureName(asset));
                masks.GetArrayElementAtIndex(a).objectReferenceValue = GlobeArtLibrary.GlowMask(asset);
                flamePoints.GetArrayElementAtIndex(a).vector3Value = GlobeAssetInfo.IsLightProp(asset) ? GlobeArtLibrary.FlamePoint(asset) : Vector3.zero;
            }

            // The layout and the hamlet hang wall torches turned as their buildings, so the torch
            // must reach out along its -Z, the doors' side.
            if (!(GlobeArtLibrary.FlamePoint(GlobeAsset.WallTorch).z < 0f))
            {
                throw new InvalidDataException("WallTorch's FlamePoint must lie on its -Z (out of the wall, the doors' side) as imported");
            }

            art.FindPropertyRelative("_flame").objectReferenceValue = GlobeArtLibrary.FlameMesh();
            art.FindPropertyRelative("_flameTexture").objectReferenceValue = GlobeArtLibrary.Texture("Flame_Color");
            art.FindPropertyRelative("_flameShape").floatValue = GlobeArtLibrary.FlameShape();

            art.FindPropertyRelative("_grass").objectReferenceValue = GlobeArtLibrary.Texture("Ground_Grass");
            art.FindPropertyRelative("_dirt").objectReferenceValue = GlobeArtLibrary.Texture("Ground_Dirt");
            art.FindPropertyRelative("_rock").objectReferenceValue = GlobeArtLibrary.Texture("Ground_Rock");
            art.FindPropertyRelative("_sand").objectReferenceValue = GlobeArtLibrary.Texture("Ground_Sand");
            art.FindPropertyRelative("_cobble").objectReferenceValue = GlobeArtLibrary.Texture("Ground_Cobble");
            art.FindPropertyRelative("_moon").objectReferenceValue = GlobeArtLibrary.Texture("Moon_Albedo");
        }

        /// <summary>
        /// The scene's global post-processing volume. The eye's step (exposure, tone curve, night
        /// grade) is the globe's own pass (GlobeEyePass); URP's post-processing is off on the
        /// cameras, and if it is turned on (the bloom trial) this volume holds URP's own tone
        /// mapping, vignette and bloom neutral over the pipeline asset's sample profile, bloom
        /// waiting at a threshold for the trial to raise its intensity.
        /// </summary>
        private static Volume MakeVolume()
        {
            var profile = AssetDatabase.LoadAssetAtPath<VolumeProfile>(PostProfilePath);
            if (profile == null)
            {
                profile = ScriptableObject.CreateInstance<VolumeProfile>();
                AssetDatabase.CreateAsset(profile, PostProfilePath);
            }

            Tonemapping tone = profile.TryGet(out Tonemapping t) ? t : profile.Add<Tonemapping>(false);
            tone.mode.Override(TonemappingMode.None);
            Vignette vignette = profile.TryGet(out Vignette v) ? v : profile.Add<Vignette>(false);
            vignette.intensity.Override(0f);
            Bloom bloom = profile.TryGet(out Bloom bl) ? bl : profile.Add<Bloom>(false);
            bloom.intensity.Override(0f);
            bloom.threshold.Override(0.9f);
            bloom.scatter.Override(0.6f);
            bloom.highQualityFiltering.Override(false);
            foreach (VolumeComponent c in profile.components)
            {
                if (!AssetDatabase.Contains(c))
                {
                    AssetDatabase.AddObjectToAsset(c, profile);
                }

                c.hideFlags = HideFlags.HideInInspector | HideFlags.HideInHierarchy;
                EditorUtility.SetDirty(c);
            }

            EditorUtility.SetDirty(profile);
            AssetDatabase.SaveAssets();

            var go = new GameObject("GlobePostVolume");
            var volume = go.AddComponent<Volume>();
            volume.isGlobal = true;
            volume.priority = 100f;
            volume.sharedProfile = profile;
            return volume;
        }

        private static void EnsureInBuild(string path)
        {
            EditorBuildSettingsScene[] scenes = EditorBuildSettings.scenes;
            foreach (EditorBuildSettingsScene s in scenes)
            {
                if (s.path == path)
                {
                    return;
                }
            }

            var list = new System.Collections.Generic.List<EditorBuildSettingsScene>(scenes) { new EditorBuildSettingsScene(path, true) };
            EditorBuildSettings.scenes = list.ToArray();
        }

        private static Light MakeLight(string name)
        {
            var go = new GameObject(name);
            var light = go.AddComponent<Light>();
            light.type = LightType.Directional;
            light.shadows = LightShadows.None;
            light.intensity = 0f;
            light.enabled = false;
            go.AddComponent<UniversalAdditionalLightData>();
            return light;
        }

        private static Camera MakeCamera(string name, float fov, float near, float far, bool enabled)
        {
            var go = new GameObject(name);
            var cam = go.AddComponent<Camera>();
            cam.fieldOfView = fov;
            cam.nearClipPlane = near;
            cam.farClipPlane = far;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = Color.black;
            cam.allowMSAA = true;
            cam.allowHDR = true;
            cam.enabled = enabled;
            var data = go.AddComponent<UniversalAdditionalCameraData>();
            data.renderPostProcessing = false;
            data.antialiasing = AntialiasingMode.None;
            data.renderShadows = false;
            data.requiresDepthOption = CameraOverrideOption.Off;
            data.requiresColorOption = CameraOverrideOption.Off;
            return cam;
        }

        private static T Require<T>(string path)
            where T : Object
        {
            var asset = AssetDatabase.LoadAssetAtPath<T>(path);
            if (asset == null)
            {
                throw new FileNotFoundException("Missing " + typeof(T).Name + " at " + path);
            }

            return asset;
        }
    }
}
