using System;
using UnityEngine;
using UnityEngine.Experimental.Rendering;
using UnityEngine.Rendering;
using UnityEngine.Rendering.RenderGraphModule;
using UnityEngine.Rendering.Universal;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The weather's cloud as a body (GlobeCloud.shader): marched through its slab at a fraction of
    /// the screen's resolution with an offset that changes every frame, accumulated over frames
    /// (the history carried for the camera's motion through the lens and for the cloud's drift,
    /// and held within the new frame's neighbourhood), then laid over the scene after the opaque
    /// world and the sky and before the transparent things (flames, falling rain), which stand
    /// under the cloud. With the camera below the slab it is laid at the depth where each ray enters
    /// the slab and the scene's own depth test hides it behind what stands nearer (no depth texture:
    /// on this renderer asking for one costs a resolve of the multisampled depth, ~1.4 ms on the
    /// test machine); with the camera in or above the slab each ray is stopped at the scene's depth,
    /// read from URP's depth texture.
    /// </summary>
    public sealed class GlobeCloudPass : ScriptableRenderPass, IDisposable
    {
        private const int AccumulatePass = 6;

        private static readonly int ParamsId = Shader.PropertyToID("_GlobeCloudParams");
        private static readonly int PrevVpId = Shader.PropertyToID("_GlobeCloudPrevVP");
        private static readonly int CurVpId = Shader.PropertyToID("_GlobeCloudCurVP");
        private static readonly int PrevCId = Shader.PropertyToID("_GlobeCloudPrevC");
        private static readonly int PrevEId = Shader.PropertyToID("_GlobeCloudPrevE");
        private static readonly int PrevNId = Shader.PropertyToID("_GlobeCloudPrevN");
        private static readonly int TaaId = Shader.PropertyToID("_GlobeCloudTaa");
        private static readonly int ClampId = Shader.PropertyToID("_GlobeCloudClamp");
        private static readonly int HistoryId = Shader.PropertyToID("_GlobeCloudHistory");
        private static readonly int DistId = Shader.PropertyToID("_GlobeCloudDist");

        private readonly Material _material;
        private readonly RTHandle[] _history = new RTHandle[2];
        private bool _useSceneDepth;
        private int _current;
        private int _frame;
        private bool _havePrev;
        private Matrix4x4 _prevVp;
        private Vector4 _prevC;
        private Vector4 _prevE;
        private Vector4 _prevN;

        public GlobeCloudPass(Material material)
        {
            _material = material;
            renderPassEvent = RenderPassEvent.BeforeRenderingTransparents;
            requiresIntermediateTexture = true;
        }

        /// <summary>
        /// Read the scene's depth (the camera in or above the slab) or lay the cloud by the depth
        /// test (below it). Set before the pass is queued each frame.
        /// </summary>
        public bool UseSceneDepth
        {
            get => _useSceneDepth;
            set
            {
                _useSceneDepth = value;
                ConfigureInput(value ? ScriptableRenderPassInput.Depth : ScriptableRenderPassInput.None);
            }
        }

        /// <summary>How far the march's target is reduced on each side (6: a sixth).</summary>
        public int Downsample { get; set; } = 6;

        /// <summary>Whether the pass is drawn at all (off only to measure what it costs).</summary>
        public bool Drawn { get; set; } = true;

        /// <summary>How many of its three stages are drawn (march, blur, composite; fewer only to measure them).</summary>
        public int Stages { get; set; } = 3;

        /// <summary>Steps along each ray through the slab (the base count; more at grazing angles).</summary>
        public int Steps { get; set; } = 5;

        /// <summary>How much of each new frame goes into the history (the rest is the history carried on).</summary>
        public float Blend { get; set; } = 0.02f;

        /// <summary>How far the history may stand from the new frame's neighbourhood mean, in its sigmas (or its range, if wider).</summary>
        public float ClampSigma { get; set; } = 2.5f;

        /// <summary>The cloud's drift since the last frame, m east and north (the wind at the camera times the clock's seconds).</summary>
        public Vector2 Drift { get; set; }

        /// <summary>Start the history over at the next frame (a scrub, a tape or input change, a jump of the camera).</summary>
        public void ResetHistory() => _havePrev = false;

        public void Dispose()
        {
            for (int i = 0; i < _history.Length; i++)
            {
                _history[i]?.Release();
                _history[i] = null;
            }
        }

        private sealed class PassData
        {
            public Material Material;
            public TextureHandle Source;
            public TextureHandle History;
            public TextureHandle Dist;
            public int Pass;
            public float From;
            public int Width;
            public int Height;
        }

        public override void RecordRenderGraph(RenderGraph renderGraph, ContextContainer frameData)
        {
            if (_material == null)
            {
                return;
            }

            UniversalResourceData resources = frameData.Get<UniversalResourceData>();
            UniversalCameraData cameraData = frameData.Get<UniversalCameraData>();
            TextureHandle depth = _useSceneDepth ? resources.cameraDepthTexture : resources.activeDepthTexture;
            if (!depth.IsValid() || resources.isActiveTargetBackBuffer)
            {
                return;
            }

            // Passes 0-2 read the scene's depth; 3-5 do without it; 6 accumulates.
            int first = _useSceneDepth ? 0 : 3;
            TextureDesc desc = renderGraph.GetTextureDesc(resources.activeColorTexture);
            desc.width = Mathf.Max(1, desc.width / Downsample);
            desc.height = Mathf.Max(1, desc.height / Downsample);
            desc.colorFormat = GraphicsFormat.R16G16B16A16_SFloat;
            desc.msaaSamples = MSAASamples.None;
            desc.depthBufferBits = DepthBits.None;
            desc.filterMode = FilterMode.Bilinear; // the composite reads it filtered (an inline sampler is not honoured on every API)
            desc.clearBuffer = false;
            desc.name = "GlobeCloud";
            TextureHandle cloud = renderGraph.CreateTexture(desc);
            TextureDesc distDesc = desc;
            distDesc.colorFormat = GraphicsFormat.R16_SFloat;
            distDesc.filterMode = FilterMode.Point;
            distDesc.name = "GlobeCloudDist";
            TextureHandle dist = renderGraph.CreateTexture(distDesc);

            // The history, kept from frame to frame (two, read one and write the other).
            for (int i = 0; i < 2; i++)
            {
                if (_history[i] == null || _history[i].rt.width != desc.width || _history[i].rt.height != desc.height)
                {
                    _history[i]?.Release();
                    // Full floats: at a blend of a few percent a frame, half floats round each step
                    // to their last bit, a different way each frame (a flicker of its own).
                    _history[i] = RTHandles.Alloc(desc.width, desc.height, colorFormat: GraphicsFormat.R32G32B32A32_SFloat,
                        filterMode: FilterMode.Bilinear, wrapMode: TextureWrapMode.Clamp, name: "GlobeCloudHistory" + i);
                    _havePrev = false;
                }
            }

            int read = _current, write = 1 - _current;
            _current = write;
            TextureHandle history = renderGraph.ImportTexture(_history[read]);
            TextureHandle accumulated = renderGraph.ImportTexture(_history[write]);

            _frame = (_frame + 1) % 4096;
            _material.SetVector(ParamsId, new Vector4(_frame, Steps, desc.width, desc.height));
            Matrix4x4 vp = GL.GetGPUProjectionMatrix(cameraData.GetProjectionMatrix(), true) * cameraData.GetViewMatrix();
            Vector4 c = Shader.GetGlobalVector(GlobeShaderIds.C), e = Shader.GetGlobalVector(GlobeShaderIds.E), n = Shader.GetGlobalVector(GlobeShaderIds.N);
            _material.SetMatrix(CurVpId, vp);
            _material.SetMatrix(PrevVpId, _havePrev ? _prevVp : vp);
            _material.SetVector(PrevCId, _havePrev ? _prevC : c);
            _material.SetVector(PrevEId, _havePrev ? _prevE : e);
            _material.SetVector(PrevNId, _havePrev ? _prevN : n);
            _material.SetVector(TaaId, new Vector4(Blend, _havePrev ? 0f : 1f, Drift.x, Drift.y));
            _material.SetFloat(ClampId, ClampSigma);
            _prevVp = vp;
            _prevC = c;
            _prevE = e;
            _prevN = n;
            _havePrev = true;

            using (IRasterRenderGraphBuilder builder = renderGraph.AddRasterRenderPass("Globe cloud march", out PassData data))
            {
                data.Material = _material;
                data.Source = depth;
                data.Pass = first;
                if (_useSceneDepth)
                {
                    builder.UseTexture(depth, AccessFlags.Read);
                }

                builder.SetRenderAttachment(cloud, 0, AccessFlags.Write);
                builder.SetRenderAttachment(dist, 1, AccessFlags.Write);
                builder.AllowPassCulling(Stages >= 3);
                if (_useSceneDepth)
                {
                    builder.SetRenderFunc((PassData d, RasterGraphContext ctx) => Blitter.BlitTexture(ctx.cmd, d.Source, new Vector4(1f, 1f, 0f, 0f), d.Material, d.Pass));
                }
                else
                {
                    builder.SetRenderFunc((PassData d, RasterGraphContext ctx) => Blitter.BlitTexture(ctx.cmd, new Vector4(1f, 1f, 0f, 0f), d.Material, d.Pass));
                }
            }

            using (IRasterRenderGraphBuilder builder = renderGraph.AddRasterRenderPass("Globe cloud accumulate", out PassData data))
            {
                data.Material = _material;
                data.Source = cloud;
                data.History = history;
                data.Dist = dist;
                data.Pass = AccumulatePass;
                builder.UseTexture(cloud, AccessFlags.Read);
                builder.UseTexture(history, AccessFlags.Read);
                builder.UseTexture(dist, AccessFlags.Read);
                builder.SetRenderAttachment(accumulated, 0, AccessFlags.Write);
                builder.AllowPassCulling(false);
                builder.SetRenderFunc((PassData d, RasterGraphContext ctx) =>
                {
                    d.Material.SetTexture(HistoryId, (RTHandle)d.History);
                    d.Material.SetTexture(DistId, (RTHandle)d.Dist);
                    Blitter.BlitTexture(ctx.cmd, d.Source, new Vector4(1f, 1f, 0f, 0f), d.Material, d.Pass);
                });
            }

            if (Stages < 2)
            {
                return;
            }

            desc.name = "GlobeCloudBlurred";
            TextureHandle blurred = renderGraph.CreateTexture(desc);
            using (IRasterRenderGraphBuilder builder = renderGraph.AddRasterRenderPass("Globe cloud blur", out PassData data))
            {
                data.Material = _material;
                data.Source = accumulated;
                data.Pass = first + 1;
                builder.UseTexture(accumulated, AccessFlags.Read);
                builder.SetRenderAttachment(blurred, 0, AccessFlags.Write);
                builder.AllowPassCulling(Stages >= 3);
                builder.SetRenderFunc((PassData d, RasterGraphContext ctx) => Blitter.BlitTexture(ctx.cmd, d.Source, new Vector4(1f, 1f, 0f, 0f), d.Material, d.Pass));
            }

            if (Stages < 3)
            {
                return;
            }

            // Below the slab no ray under the horizontal reaches it: the composite is laid only over
            // the screen above the horizon's row (less a margin), where the API's screen runs up from
            // the bottom as its uv does (OpenGL); elsewhere over the whole screen.
            float from = 0f;
            if (!_useSceneDepth && !SystemInfo.graphicsUVStartsAtTop)
            {
                Transform ct = cameraData.camera.transform;
                Vector3 flat = new Vector3(ct.forward.x, 0f, ct.forward.z);
                if (flat.sqrMagnitude > 1e-6f)
                {
                    Vector4 clip = vp * new Vector4(ct.position.x + flat.normalized.x * 1e4f, ct.position.y, ct.position.z + flat.normalized.z * 1e4f, 1f);
                    if (clip.w > 0f)
                    {
                        from = Mathf.Clamp01(0.5f + 0.5f * clip.y / clip.w - 0.02f);
                    }
                }
            }

            int fullHeight = renderGraph.GetTextureDesc(resources.activeColorTexture).height;
            int fullWidth = renderGraph.GetTextureDesc(resources.activeColorTexture).width;
            using (IRasterRenderGraphBuilder builder = renderGraph.AddRasterRenderPass("Globe cloud composite", out PassData data))
            {
                data.Material = _material;
                data.Source = blurred;
                data.Pass = first + 2;
                data.From = from;
                data.Width = fullWidth;
                data.Height = fullHeight;
                builder.UseTexture(blurred, AccessFlags.Read);
                builder.SetRenderAttachment(resources.activeColorTexture, 0, AccessFlags.ReadWrite);
                if (!_useSceneDepth)
                {
                    builder.SetRenderAttachmentDepth(depth, AccessFlags.Read);
                }

                builder.SetRenderFunc((PassData d, RasterGraphContext ctx) =>
                {
                    float from = 0f;
                    if (d.From > 0f)
                    {
                        int y0 = Mathf.FloorToInt(d.From * d.Height);
                        from = (float)y0 / d.Height;
                        ctx.cmd.SetViewport(new Rect(0f, y0, d.Width, d.Height - y0));
                    }

                    Blitter.BlitTexture(ctx.cmd, d.Source, new Vector4(1f, 1f - from, 0f, from), d.Material, d.Pass);
                });
            }
        }
    }
}
