using System;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The eye's step for the globe's cameras: owns the eye's material (GlobeEye.shader) and
    /// its pass (<see cref="GlobeEyePass"/>), enqueues the pass on the walked view's and the
    /// orrery's cameras as each begins to render, and takes the frame's figures from the
    /// bootstrap: the exposure (linear, by the eye's law: <see cref="GlobeEyeLaw"/>), whether the
    /// night's grade runs, and the game's units per lux, by which the grade reads each pixel's
    /// luminance (<see cref="GlobeNightGrade"/>). With <see cref="Enabled"/> off the cameras show linear light unexposed (for
    /// measuring what the step costs).
    /// </summary>
    public sealed class GlobeEye : IDisposable
    {
        private static readonly int EyeId = Shader.PropertyToID("_GlobeEye");

        private readonly Material _material;
        private readonly GlobeEyePass _pass;
        private readonly Camera[] _cameras;

        public GlobeEye(Shader shader, params Camera[] cameras)
        {
            _cameras = cameras ?? Array.Empty<Camera>();
            if (shader != null)
            {
                _material = new Material(shader) { name = "GlobeEye", hideFlags = HideFlags.DontSave };
                _pass = new GlobeEyePass(_material);
            }

            RenderPipelineManager.beginCameraRendering += OnBeginCamera;
        }

        /// <summary>Whether the step runs (it always should; off only to measure it).</summary>
        public bool Enabled { get; set; } = true;

        public bool IsWired => _material != null;

        /// <summary>The format of the colour the step last read.</summary>
        public string LastSource => _pass != null ? _pass.LastSource : string.Empty;

        /// <summary>
        /// The figures for the next render: linear exposure, whether the night's grade runs, and the
        /// game's linear units per lux (so the step reads each pixel's luminance in cd/m2).
        /// </summary>
        public void Set(double exposure, bool grade, double unitsPerLux)
        {
            if (_material == null)
            {
                return;
            }

            _material.SetVector(EyeId, new Vector4((float)exposure, grade ? 1f : 0f, (float)(1.0 / (Math.PI * Math.Max(unitsPerLux, 1e-12))), 0f));
        }

        public void Dispose()
        {
            RenderPipelineManager.beginCameraRendering -= OnBeginCamera;
            if (_material != null)
            {
                UnityEngine.Object.Destroy(_material);
            }
        }

        private void OnBeginCamera(ScriptableRenderContext context, Camera camera)
        {
            if (_pass == null || !Enabled || Array.IndexOf(_cameras, camera) < 0)
            {
                return;
            }

            UniversalAdditionalCameraData data = camera.GetUniversalAdditionalCameraData();
            data?.scriptableRenderer?.EnqueuePass(_pass);
        }
    }
}
