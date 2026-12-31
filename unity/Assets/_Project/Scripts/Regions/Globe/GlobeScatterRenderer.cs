using System;
using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Draws the generated layout: one indirect instanced draw per model and level of detail
    /// (GlobeProp.shader), each reading its own instance buffer, refilled only when
    /// <see cref="GlobeScatter"/> refilled that list. The draws are submitted as the walked
    /// view's camera begins each render (immediate-mode draws last for one render, and a
    /// capture renders the camera many times a frame); the instance counts live in GPU
    /// argument buffers. The near tier's materials carry the ink outline pass, switched on only
    /// while <see cref="OutlinesOn"/> (off at the start); the others never draw it. Unity's culling is given unbounded bounds: what to draw was decided
    /// on the CPU, through the lens.
    /// </summary>
    public sealed class GlobeScatterRenderer : IDisposable
    {
        private const string OutlinePass = "SRPDefaultUnlit";
        private static readonly int SwayId = Shader.PropertyToID("_Sway");
        private static readonly int SwayHeightId = Shader.PropertyToID("_SwayHeight");

        private static readonly Bounds Everywhere = new Bounds(Vector3.zero, Vector3.one * 2.0e6f);

        private readonly GlobeScatter _scatter;
        private readonly Mesh[] _meshes = new Mesh[GlobeScatter.ListCount];
        private readonly int[] _triangles = new int[GlobeScatter.ListCount];
        private readonly GraphicsBuffer[] _instances = new GraphicsBuffer[GlobeScatter.ListCount];
        private readonly GraphicsBuffer[] _args = new GraphicsBuffer[GlobeScatter.ListCount];
        private readonly RenderParams[] _params = new RenderParams[GlobeScatter.ListCount];
        private readonly Material[] _materials;
        private readonly GraphicsBuffer.IndirectDrawIndexedArgs[] _argData = new GraphicsBuffer.IndirectDrawIndexedArgs[1];
        private readonly Camera _camera;

        /// <param name="camera">The walked view's camera: the only camera that draws the layout (not the orrery's).</param>
        public GlobeScatterRenderer(GlobeScatter scatter, GlobeArtSet art, Shader shader, Camera camera)
        {
            _scatter = scatter ?? throw new ArgumentNullException(nameof(scatter));
            if (art == null || shader == null)
            {
                throw new ArgumentNullException(art == null ? nameof(art) : nameof(shader));
            }

            _camera = camera;
            _materials = new Material[GlobeAssetInfo.AssetCount * 2];
            for (int a = 0; a < GlobeAssetInfo.AssetCount; a++)
            {
                var asset = (GlobeAsset)a;
                for (int near = 0; near < 2; near++)
                {
                    var m = new Material(shader) { name = "GlobeProp_" + asset + (near == 1 ? "_Near" : "_Far"), hideFlags = HideFlags.DontSave };
                    m.SetTexture(GlobeShaderIds.BaseMap, art.BaseColor(asset));
                    Texture2D glow = art.GlowMask(asset);
                    m.SetTexture(GlobeShaderIds.EmissionMap, glow);
                    m.SetFloat(GlobeShaderIds.GlowKind, glow != null ? (float)GlobeAssetInfo.GlowKind(asset) : 0f);
                    m.SetShaderPassEnabled(OutlinePass, false);
                    m.SetFloat(SwayId, (float)GlobeSway.Amount(asset));
                    Mesh tallest = art.Mesh(asset, 0);
                    m.SetFloat(SwayHeightId, tallest != null ? Mathf.Max(0.5f, tallest.bounds.max.y) : 1f);
                    _materials[a * 2 + near] = m;
                }

                for (int lod = 0; lod < GlobeAssetInfo.LodCount(asset); lod++)
                {
                    int list = GlobeScatter.ListIndex(asset, lod);
                    Mesh mesh = art.Mesh(asset, lod);
                    if (mesh == null)
                    {
                        continue;
                    }

                    _meshes[list] = mesh;
                    _triangles[list] = (int)(mesh.GetIndexCount(0) / 3);
                    int capacity = scatter.List(list).Length;
                    _instances[list] = new GraphicsBuffer(GraphicsBuffer.Target.Structured, capacity, GlobeInstance.Stride);
                    _args[list] = new GraphicsBuffer(GraphicsBuffer.Target.IndirectArguments, 1, GraphicsBuffer.IndirectDrawIndexedArgs.size);
                    var block = new MaterialPropertyBlock();
                    block.SetBuffer(GlobeShaderIds.Instances, _instances[list]);
                    _params[list] = new RenderParams(_materials[a * 2 + (lod == 0 ? 1 : 0)])
                    {
                        worldBounds = Everywhere,
                        camera = camera,
                        matProps = block,
                        shadowCastingMode = ShadowCastingMode.Off,
                        receiveShadows = false,
                        lightProbeUsage = LightProbeUsage.Off,
                        reflectionProbeUsage = ReflectionProbeUsage.Off,
                        motionVectorMode = MotionVectorGenerationMode.ForceNoMotion,
                    };
                    WriteArgs(list, 0);
                }
            }

            RenderPipelineManager.beginCameraRendering += OnBeginCamera;
        }

        /// <summary>The finest levels of detail cast into the main light's shadow map (LOD0 and LOD1: everything within the shadow distance).</summary>
        public const int CastingLods = 2;

        /// <summary>Whether the near levels' draws cast into the main light's shadow map.</summary>
        public bool ShadowsOn { get; private set; }

        /// <summary>Draws submitted that cast (each is drawn once per cascade), after the last upload.</summary>
        public int ShadowDraws { get; private set; }

        /// <summary>Triangles those draws submit to one cascade (instances past the caster distance collapse in the vertex stage).</summary>
        public long ShadowTriangles { get; private set; }

        /// <summary>Instances in the casting draws.</summary>
        public int ShadowInstances { get; private set; }

        /// <summary>The near levels' draws cast shadows, or not.</summary>
        public void SetShadows(bool on)
        {
            ShadowsOn = on;
            for (int list = 0; list < GlobeScatter.ListCount; list++)
            {
                if (_meshes[list] != null && list % GlobeScatter.LodSlots < CastingLods)
                {
                    _params[list].shadowCastingMode = on ? ShadowCastingMode.On : ShadowCastingMode.Off;
                }
            }
        }

        /// <summary>When false, nothing is submitted (the orrery is showing).</summary>
        public bool Visible { get; set; } = true;

        /// <summary>Whether the near tier draws its ink outline pass (false at the start).</summary>
        public bool OutlinesOn { get; private set; }

        /// <summary>Switch the near tier's ink outline pass on or off.</summary>
        public void SetOutlines(bool on)
        {
            OutlinesOn = on;
            for (int a = 0; a < GlobeAssetInfo.AssetCount; a++)
            {
                _materials[a * 2 + 1].SetShaderPassEnabled(OutlinePass, on);
            }
        }

        /// <summary>Draws (and outline passes) with instances, after the last upload.</summary>
        public int DrawCalls { get; private set; }

        public int Instances { get; private set; }

        /// <summary>Triangles drawn by the layout, outline passes included.</summary>
        public long Triangles { get; private set; }

        /// <summary>GPU bytes held by the instance and argument buffers.</summary>
        public long BufferBytes
        {
            get
            {
                long n = 0;
                for (int i = 0; i < GlobeScatter.ListCount; i++)
                {
                    if (_instances[i] != null)
                    {
                        n += (long)_instances[i].count * GlobeInstance.Stride + GraphicsBuffer.IndirectDrawIndexedArgs.size;
                    }
                }

                return n;
            }
        }

        /// <summary>Upload the lists the scatter refilled since the last upload.</summary>
        public void Upload()
        {
            int draws = 0, instances = 0, shadowDraws = 0, shadowInstances = 0;
            long tris = 0, shadowTris = 0;
            for (int list = 0; list < GlobeScatter.ListCount; list++)
            {
                if (_instances[list] == null)
                {
                    continue;
                }

                int count = _scatter.CountOf(list);
                if (_scatter.TakeUpload(list))
                {
                    if (count > 0)
                    {
                        _instances[list].SetData(_scatter.List(list), 0, 0, count);
                    }

                    WriteArgs(list, count);
                }

                if (count > 0)
                {
                    bool inked = OutlinesOn && list % GlobeScatter.LodSlots == 0;
                    draws += inked ? 2 : 1;
                    instances += count;
                    tris += (long)count * _triangles[list] * (inked ? 2 : 1);
                    if (ShadowsOn && list % GlobeScatter.LodSlots < CastingLods)
                    {
                        shadowDraws++;
                        shadowInstances += count;
                        shadowTris += (long)count * _triangles[list];
                    }
                }
            }

            ShadowDraws = shadowDraws;
            ShadowInstances = shadowInstances;
            ShadowTriangles = shadowTris;
            DrawCalls = draws;
            Instances = instances;
            Triangles = tris;
        }

        private void OnBeginCamera(ScriptableRenderContext context, Camera camera)
        {
            if (camera != _camera || !Visible)
            {
                return;
            }

            for (int list = 0; list < GlobeScatter.ListCount; list++)
            {
                if (_meshes[list] != null && _scatter.CountOf(list) > 0)
                {
                    Graphics.RenderMeshIndirect(in _params[list], _meshes[list], _args[list]);
                }
            }
        }

        public void Dispose()
        {
            RenderPipelineManager.beginCameraRendering -= OnBeginCamera;
            for (int i = 0; i < GlobeScatter.ListCount; i++)
            {
                _instances[i]?.Dispose();
                _args[i]?.Dispose();
            }

            foreach (Material m in _materials)
            {
                if (m != null)
                {
                    UnityEngine.Object.Destroy(m);
                }
            }
        }

        private void WriteArgs(int list, int count)
        {
            Mesh mesh = _meshes[list];
            _argData[0] = new GraphicsBuffer.IndirectDrawIndexedArgs
            {
                indexCountPerInstance = mesh.GetIndexCount(0),
                instanceCount = (uint)count,
                startIndex = mesh.GetIndexStart(0),
                baseVertexIndex = mesh.GetBaseVertex(0),
                startInstance = 0,
            };
            _args[list].SetData(_argData);
        }
    }
}
