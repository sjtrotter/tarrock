namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// What an asset's night-glow mask glows with (GlobeMeshCommon.hlsl GlobeGlowFor): nothing,
    /// lit windows, a lantern's horn panes, or coals. The value is the shaders' _GlowKind.
    /// </summary>
    public enum GlobeGlowKind
    {
        None = 0,
        Windows = 1,
        Lantern = 2,
        Coals = 3
    }
}
