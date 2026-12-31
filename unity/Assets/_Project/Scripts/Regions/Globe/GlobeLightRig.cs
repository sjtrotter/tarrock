using System;
using Tarrock.Sky;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Unity's own lights for the near field: a directional light for the sun and one for the
    /// moon, aimed and coloured each frame from the sky at the camera's place
    /// (<see cref="GlobeNearLighting"/>), the scene's ambient light from the same figures, and
    /// URP's main-light shadows. Whichever body lights level ground more is the main light
    /// (RenderSettings.sun), so the moon casts the shadows by night. Stock materials (URP Lit)
    /// read these lights directly; the globe shaders keep lighting every vertex at its own
    /// place and only take the main light's shadow map from URP.
    /// <para>
    /// The shadow distance, cascade count and shadow map size live on the URP asset, which the
    /// Cliff scenes share: the rig sets them while the prototype runs and puts the asset's own
    /// values back when disposed, and never marks the asset dirty.
    /// </para>
    /// </summary>
    public sealed class GlobeLightRig : IDisposable
    {
        private readonly Light _sun;
        private readonly Light _moon;
        private readonly UniversalAdditionalCameraData _cameraData;
        private readonly UniversalRenderPipelineAsset _asset;
        private readonly float _assetDistance;
        private readonly int _assetCascades;
        private readonly int _assetResolution;
        private readonly Vector3 _assetCascade4;
        private readonly Vector2 _assetCascade3;
        private readonly float _assetCascade2;
        private readonly double _linearBandGain;
        private readonly System.Collections.Generic.List<ScriptableRendererFeature> _occlusion = new System.Collections.Generic.List<ScriptableRendererFeature>();
        private readonly System.Collections.Generic.List<bool> _occlusionWas = new System.Collections.Generic.List<bool>();

        public GlobeLightRig(Light sun, Light moon, Camera camera)
        {
            _sun = sun;
            _moon = moon;
            _cameraData = camera != null ? camera.GetUniversalAdditionalCameraData() : null;
            _asset = GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset;
            if (_asset != null)
            {
                _assetDistance = _asset.shadowDistance;
                _assetCascades = _asset.shadowCascadeCount;
                _assetResolution = _asset.mainLightShadowmapResolution;
                _assetCascade2 = _asset.cascade2Split;
                _assetCascade3 = _asset.cascade3Split;
                _assetCascade4 = _asset.cascade4Split;
            }

            _linearBandGain = LinearBandGain();
            if (_asset != null)
            {
                foreach (ScriptableRendererData data in _asset.rendererDataList)
                {
                    if (data == null)
                    {
                        continue;
                    }

                    foreach (ScriptableRendererFeature f in data.rendererFeatures)
                    {
                        if (f != null && f.GetType().Name == OcclusionFeatureName)
                        {
                            _occlusion.Add(f);
                            _occlusionWas.Add(f.isActive);
                        }
                    }
                }
            }
            foreach (Light l in new[] { _sun, _moon })
            {
                if (l != null)
                {
                    l.type = LightType.Directional;
                    l.shadows = LightShadows.None;
                    l.cullingMask = ~0;
                }
            }

        }

        public bool IsWired => _sun != null && _moon != null;

        /// <summary>Whether the camera draws URP's main-light shadows.</summary>
        public bool ShadowsOn { get; private set; }

        /// <summary>The body that was the main light on the last <see cref="Apply"/>.</summary>
        public GlobeLightBody Main { get; private set; }

        /// <summary>The main light's intensity (linear) on the last <see cref="Apply"/>.</summary>
        public float MainIntensity { get; private set; }

        public float ShadowDistance => _asset != null ? _asset.shadowDistance : 0f;

        public int Cascades => _asset != null ? _asset.shadowCascadeCount : 0;

        public int ShadowResolution => _asset != null ? _asset.mainLightShadowmapResolution : 0;

        public Light SunLight => _sun;

        public Light MoonLight => _moon;

        /// <summary>The camera draws URP's main-light shadows, or not.</summary>
        public void SetShadows(bool on)
        {
            ShadowsOn = on;
            if (_cameraData != null)
            {
                _cameraData.renderShadows = on;
            }
        }

        /// <summary>The shadow distance (m), cascade count (1 to 4) and map size, for the prototype's run only.</summary>
        public void SetShadowSettings(float distance, int cascades, int resolution)
        {
            if (_asset == null)
            {
                return;
            }

            _asset.shadowDistance = distance;
            _asset.shadowCascadeCount = Mathf.Clamp(cascades, 1, 4);
            _asset.mainLightShadowmapResolution = resolution;

            // Splits as fractions of the distance: the first cascade about 12 m whatever the distance.
            float first = Mathf.Clamp(12f / Mathf.Max(distance, 1f), 0.03f, 0.3f);
            _asset.cascade2Split = Mathf.Max(first, 0.2f);
            _asset.cascade3Split = new Vector2(first, Mathf.Max(0.3f, first * 3f));
            _asset.cascade4Split = new Vector3(first, Mathf.Max(first * 2.5f, 0.16f), 0.42f);
        }

        // URP's screen-space ambient occlusion feature (its type is internal to URP, so it is found by name).
        private const string OcclusionFeatureName = "ScreenSpaceAmbientOcclusion";

        /// <summary>Whether URP's screen-space ambient occlusion runs (the renderer's own setting until set).</summary>
        public bool ScreenSpaceOcclusion { get; private set; } = true;

        /// <summary>
        /// URP's screen-space ambient occlusion on or off while the prototype runs: the lens
        /// shaders draw no depth-normals, so URP's occlusion sees no ground and darkens only the
        /// stock objects, for about 2.8 ms. Set on the renderer features at run time and put back
        /// as they were when disposed, never saved.
        /// </summary>
        public void SetScreenSpaceOcclusion(bool on)
        {
            ScreenSpaceOcclusion = on;
            foreach (ScriptableRendererFeature f in _occlusion)
            {
                f.SetActive(on);
            }
        }

        /// <summary>The soft-shadow filter of both lights (the pipeline's own setting by default).</summary>
        public SoftShadowQuality SoftShadows { get; private set; } = SoftShadowQuality.UsePipelineSettings;

        /// <summary>The soft-shadow filter of both lights, on the lights themselves (the shared pipeline asset keeps its own).</summary>
        public void SetSoftShadowQuality(SoftShadowQuality quality)
        {
            SoftShadows = quality;
            foreach (Light l in new[] { _sun, _moon })
            {
                if (l != null)
                {
                    l.GetUniversalAdditionalLightData().softShadowQuality = quality;
                }
            }
        }

        /// <summary>Aim, colour and choose the lights, and set the ambient light and the stock materials' fog.</summary>
        public void Apply(in GlobeNearLighting lighting, Vec3d fogLinear, double fogDensity)
        {
            if (!IsWired)
            {
                return;
            }

            Main = lighting.Main;
            float sunI = Set(_sun, lighting.SunDirection, lighting.SunLinear, Main == GlobeLightBody.Sun);
            float moonI = Set(_moon, lighting.MoonDirection, lighting.MoonLinear, Main == GlobeLightBody.Moon);
            MainIntensity = Main == GlobeLightBody.Sun ? sunI : moonI;
            RenderSettings.sun = Main == GlobeLightBody.Sun ? _sun : _moon;

            // The sky's light as the ambient probe, exactly the globe shaders' rule: a face takes
            // the up-facing light and the down-facing light in proportion to how far it faces up,
            // linear in its normal's height, so the probe's constant and linear bands hold it
            // whole (Unity's three-colour ambient bends it through the quadratic band too). A
            // directional light's projection added from above and taken away from below leaves
            // exactly its linear band, scaled by the probe's own gain for it (measured once).
            Vec3d up = lighting.AmbientUpLinear;
            Vec3d down = lighting.AmbientDownLinear;
            Vec3d mid = (up + down) * 0.5;
            Vec3d half = (up - down) * 0.5;
            var probe = new SphericalHarmonicsL2();
            probe.AddAmbientLight(Linear(mid));
            probe.AddDirectionalLight(Vector3.up, Linear(half * (1.0 / _linearBandGain)), 1f);
            probe.AddDirectionalLight(Vector3.down, Linear(half * (-1.0 / _linearBandGain)), 1f);
            RenderSettings.ambientMode = AmbientMode.Custom;
            RenderSettings.ambientIntensity = 1f;
            RenderSettings.ambientProbe = probe;

            RenderSettings.fog = fogDensity > 0.0;
            RenderSettings.fogMode = FogMode.Exponential;
            RenderSettings.fogDensity = (float)fogDensity;
            RenderSettings.fogColor = new Color((float)fogLinear.X, (float)fogLinear.Y, (float)fogLinear.Z).gamma;
        }

        public void Dispose()
        {
            for (int i = 0; i < _occlusion.Count; i++)
            {
                _occlusion[i].SetActive(_occlusionWas[i]);
            }

            if (_asset == null)
            {
                return;
            }

            _asset.shadowDistance = _assetDistance;
            _asset.shadowCascadeCount = _assetCascades;
            _asset.mainLightShadowmapResolution = _assetResolution;
            _asset.cascade2Split = _assetCascade2;
            _asset.cascade3Split = _assetCascade3;
            _asset.cascade4Split = _assetCascade4;
        }

        // What a probe made of a unit directional light from above less one from below gives a
        // face looking straight up (ideally 1: the linear band of the light's projection).
        private static double LinearBandGain()
        {
            var probe = new SphericalHarmonicsL2();
            probe.AddDirectionalLight(Vector3.up, Color.white, 1f);
            probe.AddDirectionalLight(Vector3.down, new Color(-1f, -1f, -1f, 1f), 1f);
            var result = new Color[1];
            probe.Evaluate(new[] { Vector3.up }, result);
            return result[0].g > 1e-6f ? result[0].g : 1.0;
        }

        /// <summary>What the ambient probe's linear band gives a unit up-and-down light (1 would need no correction).</summary>
        public double LinearBandGainMeasured => _linearBandGain;

        private static Color Linear(Vec3d linear) => new Color((float)linear.X, (float)linear.Y, (float)linear.Z);

        private float Set(Light light, Vec3d toward, Vec3d linear, bool main)
        {
            float m = (float)Math.Max(linear.X, Math.Max(linear.Y, linear.Z));
            if (!(m > 1e-5f))
            {
                light.enabled = false;
                return 0f;
            }

            light.enabled = true;
            var forward = new Vector3((float)-toward.X, (float)-toward.Y, (float)-toward.Z);
            Vector3 hint = Mathf.Abs(forward.y) > 0.99f ? Vector3.forward : Vector3.up;
            light.transform.rotation = Quaternion.LookRotation(forward, hint);
            light.color = new Color((float)linear.X / m, (float)linear.Y / m, (float)linear.Z / m).gamma;
            light.intensity = m;
            light.shadows = main && ShadowsOn ? LightShadows.Soft : LightShadows.None;
            return m;
        }
    }
}
