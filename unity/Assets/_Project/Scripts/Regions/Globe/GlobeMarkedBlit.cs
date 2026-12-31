using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A full-screen blit of a material's pass into a render texture, issued through a command buffer
    /// under a named sample, so the GPU's time for it can be read by name (a profiler recorder) as for
    /// the render graph's passes. One per owner (its command buffer is reused).
    /// </summary>
    public sealed class GlobeMarkedBlit : System.IDisposable
    {
        private readonly CommandBuffer _buffer = new CommandBuffer();

        public void Blit(string name, RenderTexture destination, Material material, int pass)
        {
            _buffer.Clear();
            _buffer.name = name;
            _buffer.BeginSample(name);
            _buffer.Blit((Texture)null, new RenderTargetIdentifier(destination), material, pass);
            _buffer.EndSample(name);
            Graphics.ExecuteCommandBuffer(_buffer);
        }

        public void Dispose() => _buffer.Release();
    }
}
