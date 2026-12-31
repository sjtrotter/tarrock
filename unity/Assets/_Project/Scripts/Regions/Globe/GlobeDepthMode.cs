namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// How the walked view writes depth (GlobeCommon.hlsl GlobeLogDepth): logarithmic per
    /// fragment everywhere (no reversed float depth, OpenGL); the hardware's own depth near the
    /// camera and logarithmic past a hand-over distance, so stock materials sort against the
    /// near field; or the hardware's own depth everywhere, nothing written per fragment
    /// (reversed float depth: Vulkan, D3D, Metal).
    /// </summary>
    public enum GlobeDepthMode
    {
        Logarithmic = 0,
        Hybrid = 1,
        Hardware = 2
    }
}
