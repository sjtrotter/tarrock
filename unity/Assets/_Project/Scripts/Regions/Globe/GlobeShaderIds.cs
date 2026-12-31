using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>Shader property IDs for the globe shaders (GlobeCommon.hlsl and friends). Names live here once.</summary>
    public static class GlobeShaderIds
    {
        public static readonly int C = Shader.PropertyToID("_GlobeC");
        public static readonly int E = Shader.PropertyToID("_GlobeE");
        public static readonly int N = Shader.PropertyToID("_GlobeN");
        public static readonly int Radii = Shader.PropertyToID("_GlobeRadii");
        public static readonly int Params = Shader.PropertyToID("_GlobeParams");
        public static readonly int Sun = Shader.PropertyToID("_GlobeSun");
        public static readonly int SunView = Shader.PropertyToID("_GlobeSunView");
        public static readonly int HazeColor = Shader.PropertyToID("_GlobeHazeColor");
        public static readonly int HazeSunColor = Shader.PropertyToID("_GlobeHazeSunColor");
        public static readonly int AmbDay = Shader.PropertyToID("_GlobeAmbDay");
        public static readonly int AmbNight = Shader.PropertyToID("_GlobeAmbNight");
        public static readonly int Height = Shader.PropertyToID("_GlobeHeight");
        public static readonly int Nt = Shader.PropertyToID("_GlobeNt");
        public static readonly int Nodes = Shader.PropertyToID("_GlobeNodes");
        public static readonly int GridN = Shader.PropertyToID("_GlobeGridN");
        public static readonly int SkyZenith = Shader.PropertyToID("_GlobeSkyZenith");
        public static readonly int SkyZenithOpen = Shader.PropertyToID("_GlobeSkyZenithOpen");
        public static readonly int HazeColorOpen = Shader.PropertyToID("_GlobeHazeColorOpen");
        public static readonly int HazeSunColorOpen = Shader.PropertyToID("_GlobeHazeSunColorOpen");
        public static readonly int SkyGainExposure = Shader.PropertyToID("_GlobeSkyGainExposure");
        public static readonly int SkyDisc = Shader.PropertyToID("_GlobeSkyDisc");
        public static readonly int SunDisc = Shader.PropertyToID("_GlobeSunDisc");
        public static readonly int SunTint = Shader.PropertyToID("_GlobeSunTint");
        public static readonly int SunBalance = Shader.PropertyToID("_GlobeSunBalance");
        public static readonly int SunShown = Shader.PropertyToID("_GlobeSunShown");
        public static readonly int Dip = Shader.PropertyToID("_GlobeDip");
        public static readonly int MoonView = Shader.PropertyToID("_GlobeMoonView");
        public static readonly int MoonParams = Shader.PropertyToID("_GlobeMoonParams");
        public static readonly int MoonCentre = Shader.PropertyToID("_GlobeMoonCentre");
        public static readonly int Umbra = Shader.PropertyToID("_GlobeUmbra");
        public static readonly int Spin = Shader.PropertyToID("_GlobeSpin");
        public static readonly int StarK = Shader.PropertyToID("_GlobeStarK");
        public static readonly int StarScale = Shader.PropertyToID("_GlobeStarScale");
        public static readonly int Veil = Shader.PropertyToID("_GlobeVeil");
        public static readonly int SunSpace = Shader.PropertyToID("_GlobeSunSpace");
        public static readonly int LogDepthK = Shader.PropertyToID("_GlobeLogDepthK");
        public static readonly int LogDepth = Shader.PropertyToID("_BodyLogDepth");
        public static readonly int MoonPos = Shader.PropertyToID("_GlobeMoonPos");
        public static readonly int MoonLight = Shader.PropertyToID("_GlobeMoonLight");
        public static readonly int MoonTex = Shader.PropertyToID("_GlobeMoonTex");
        public static readonly int Exposure = Shader.PropertyToID("_GlobeExposure");
        public static readonly int Outline = Shader.PropertyToID("_GlobeOutline");
        public static readonly int Live = Shader.PropertyToID("_GlobeLive");
        public static readonly int Instances = Shader.PropertyToID("_GlobeInstances");
        public static readonly int GroundGrass = Shader.PropertyToID("_GlobeGroundGrass");
        public static readonly int GroundDirt = Shader.PropertyToID("_GlobeGroundDirt");
        public static readonly int GroundRock = Shader.PropertyToID("_GlobeGroundRock");
        public static readonly int GroundSand = Shader.PropertyToID("_GlobeGroundSand");
        public static readonly int GroundCobble = Shader.PropertyToID("_GlobeGroundCobble");
        public static readonly int NoiseTex = Shader.PropertyToID("_GlobeNoiseTex");
        public static readonly int GroundParams = Shader.PropertyToID("_GlobeGroundParams");
        public static readonly int PathSegs = Shader.PropertyToID("_GlobePathSegs");
        public static readonly int PathCaps = Shader.PropertyToID("_GlobePathCaps");
        public static readonly int PathInfo = Shader.PropertyToID("_GlobePathInfo");
        public static readonly int Yards = Shader.PropertyToID("_GlobeYards");
        public static readonly int YardKinds = Shader.PropertyToID("_GlobeYardKinds");
        public static readonly int YardCount = Shader.PropertyToID("_GlobeYardCount");
        public static readonly int BaseMap = Shader.PropertyToID("_BaseMap");
        public static readonly int Tint = Shader.PropertyToID("_Tint");
        public static readonly int EmissionMap = Shader.PropertyToID("_EmissionMap");
        public static readonly int GlowKind = Shader.PropertyToID("_GlowKind");
        public static readonly int PlaceUp = Shader.PropertyToID("_GlobePlaceUp");
        public static readonly int PlaceNorth = Shader.PropertyToID("_GlobePlaceNorth");
        public static readonly int PlaceOrigin = Shader.PropertyToID("_GlobePlaceOrigin");

        public static readonly int ShadowParams = Shader.PropertyToID("_GlobeShadow");
        public static readonly int DepthMode = Shader.PropertyToID("_GlobeDepthMode");

        /// <summary>Compiled in: the hardware's own depth, none written per fragment (GlobeDepthMode.Hardware).</summary>
        public static readonly GlobalKeyword HardwareDepth = GlobalKeyword.Create("GLOBE_HW_DEPTH");

        public static readonly int SkyMode = Shader.PropertyToID("_SkyMode");
        public static readonly int Exaggeration = Shader.PropertyToID("_Exaggeration");
        public static readonly int BaseColor = Shader.PropertyToID("_BodyColor");
        public static readonly int Ambient = Shader.PropertyToID("_BodyAmbient");
        public static readonly int SunColor = Shader.PropertyToID("_BodySunColor");
        public static readonly int LightDir = Shader.PropertyToID("_BodyLightDir");
        public static readonly int Shadow = Shader.PropertyToID("_BodyShadow");
        public static readonly int Emission = Shader.PropertyToID("_BodyEmission");
    }
}
