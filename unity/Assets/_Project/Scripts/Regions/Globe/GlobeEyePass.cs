using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.RenderGraphModule;
using UnityEngine.Rendering.RenderGraphModule.Util;
using UnityEngine.Rendering.Universal;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The eye's step as a URP render pass (GlobeEye.shader): one full-screen draw of the
    /// camera's colour through the eye's material, before URP's own post-processing. Enqueued
    /// per camera by <see cref="GlobeEye"/> (no renderer asset holds it). URP's tone mapping
    /// cannot be used for this step: its curves (Neutral, ACES) change the colours below the
    /// knee and act channel by channel, where the globe's look keeps the colours below the knee
    /// and rolls the brightest channel off keeping the hue, and the night's grade must come
    /// after that curve.
    /// </summary>
    public sealed class GlobeEyePass : ScriptableRenderPass
    {
        private const string PassName = "Globe eye";

        private readonly Material _material;

        public GlobeEyePass(Material material)
        {
            _material = material;
            renderPassEvent = RenderPassEvent.BeforeRenderingPostProcessing;
            requiresIntermediateTexture = true;
        }

        /// <summary>The format of the colour the step last read (for checking it is HDR).</summary>
        public string LastSource { get; private set; } = string.Empty;

        public override void RecordRenderGraph(RenderGraph renderGraph, ContextContainer frameData)
        {
            if (_material == null)
            {
                return;
            }

            UniversalResourceData resources = frameData.Get<UniversalResourceData>();
            if (resources.isActiveTargetBackBuffer)
            {
                return;
            }

            TextureHandle source = resources.activeColorTexture;
            TextureDesc desc = renderGraph.GetTextureDesc(source);
            LastSource = desc.colorFormat + " msaa " + desc.msaaSamples;
            desc.name = "GlobeEyeColour";
            desc.clearBuffer = false;
            desc.msaaSamples = MSAASamples.None;
            TextureHandle destination = renderGraph.CreateTexture(desc);
            renderGraph.AddBlitPass(new RenderGraphUtils.BlitMaterialParameters(source, destination, _material, 0), PassName);
            resources.cameraColor = destination;
        }
    }
}
