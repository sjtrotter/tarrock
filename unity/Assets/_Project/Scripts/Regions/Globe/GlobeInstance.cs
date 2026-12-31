using System.Runtime.InteropServices;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// One instance as the lens mesh shader reads it (GlobeMeshCommon.hlsl, StructuredBuffer of
    /// GlobeInstance): the place's unit up and the height of the origin above the walked
    /// sphere, the unit forward (the model's +Z) and the uniform scale, and the colour tint.
    /// 48 bytes, plain floats so the layout stays plain C#.
    /// </summary>
    [StructLayout(LayoutKind.Sequential)]
    public struct GlobeInstance
    {
        public const int Stride = 48;

        public float UpX;
        public float UpY;
        public float UpZ;
        public float BaseHeight;
        public float ForwardX;
        public float ForwardY;
        public float ForwardZ;
        public float Scale;
        public float TintR;
        public float TintG;
        public float TintB;

        /// <summary>The fire's seed (GlobeFire): the delay and flicker of what it lights or glows with.</summary>
        public float Seed;
    }
}
