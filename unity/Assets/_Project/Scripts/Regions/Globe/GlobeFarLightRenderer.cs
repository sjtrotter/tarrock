using System;
using System.Runtime.InteropServices;
using Tarrock.Sky;
using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Draws the far points (GlobeFarLight.shader): one procedural instanced draw of a small
    /// quad per source, filled each frame by GlobeFirelight, submitted as the walked view's
    /// camera begins to render. The shader decides per source how much of it is the point (its
    /// near form's pixel size) and how much light reaches the eye.
    /// </summary>
    public sealed class GlobeFarLightRenderer : IDisposable
    {
        private static readonly int PointsId = Shader.PropertyToID("_GlobeFarPoints");
        private static readonly int ParamsId = Shader.PropertyToID("_GlobeFarParams");
        private static readonly Bounds Everywhere = new Bounds(Vector3.zero, Vector3.one * 2.0e6f);

        private readonly Camera _camera;
        private readonly Material _material;
        private readonly MaterialPropertyBlock _block = new MaterialPropertyBlock();
        private FarPoint[] _points = new FarPoint[128];
        private GraphicsBuffer _buffer;
        private RenderParams _params;
        private int _count;

        public GlobeFarLightRenderer(Shader shader, Camera camera)
        {
            _camera = camera;
            if (shader != null)
            {
                _material = new Material(shader) { name = "GlobeFarLight", hideFlags = HideFlags.DontSave };
                Allocate(_points.Length);
            }

            // The hand-over thresholds are read by the flame, mesh and far-light shaders alike.
            Shader.SetGlobalVector(ParamsId, new Vector4(
                (float)GlobeFarLight.FootprintRadiusPixels, (float)GlobeFarLight.CardFadeStartPixels, (float)GlobeFarLight.CardFadeEndPixels, 0f));
            RenderPipelineManager.beginCameraRendering += OnBeginCamera;
        }

        /// <summary>Points submitted on the last <see cref="End"/>.</summary>
        public int Count => _count;

        /// <summary>When false, nothing is drawn.</summary>
        public bool Visible { get; set; } = true;

        public void Begin() => _count = 0;

        /// <summary>A source at <paramref name="place"/> (unit), <paramref name="height"/> m up, of light <paramref name="light"/> (colour x candela x game units per lux), its near form <paramref name="sizeMetres"/> across.</summary>
        public void Add(Vec3d place, double height, Vec3d light, double sizeMetres)
        {
            if (_count == _points.Length)
            {
                Array.Resize(ref _points, _points.Length * 2);
            }

            _points[_count++] = new FarPoint
            {
                UpX = (float)place.X,
                UpY = (float)place.Y,
                UpZ = (float)place.Z,
                Height = (float)height,
                LightR = (float)light.X,
                LightG = (float)light.Y,
                LightB = (float)light.Z,
                Size = (float)sizeMetres,
            };
        }

        public void End()
        {
            if (_material == null)
            {
                return;
            }

            if (_buffer.count < _points.Length)
            {
                Allocate(_points.Length);
            }

            if (_count > 0)
            {
                _buffer.SetData(_points, 0, 0, _count);
            }
        }

        public void Dispose()
        {
            RenderPipelineManager.beginCameraRendering -= OnBeginCamera;
            _buffer?.Dispose();
            if (_material != null)
            {
                UnityEngine.Object.Destroy(_material);
            }
        }

        private void Allocate(int n)
        {
            _buffer?.Dispose();
            _buffer = new GraphicsBuffer(GraphicsBuffer.Target.Structured, n, FarPoint.Stride);
            _block.SetBuffer(PointsId, _buffer);
            _params = new RenderParams(_material)
            {
                worldBounds = Everywhere,
                camera = _camera,
                matProps = _block,
                shadowCastingMode = ShadowCastingMode.Off,
                receiveShadows = false,
                lightProbeUsage = LightProbeUsage.Off,
                reflectionProbeUsage = ReflectionProbeUsage.Off,
                motionVectorMode = MotionVectorGenerationMode.ForceNoMotion,
            };
        }

        private void OnBeginCamera(ScriptableRenderContext context, Camera camera)
        {
            if (camera != _camera || _material == null || _count == 0 || !Visible)
            {
                return;
            }

            Graphics.RenderPrimitives(in _params, MeshTopology.Triangles, 6, _count);
        }

        /// <summary>One source as GlobeFarLight.shader reads it (32 bytes).</summary>
        [StructLayout(LayoutKind.Sequential)]
        private struct FarPoint
        {
            public const int Stride = 32;

            public float UpX;
            public float UpY;
            public float UpZ;
            public float Height;
            public float LightR;
            public float LightG;
            public float LightB;
            public float Size;
        }
    }
}
