using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The one handedness conversion between the sky's ground frame and Unity
    /// (technical.md, Unity §Time, "the sky port"). The ground frame is right-handed: north
    /// pole +Y, longitude 0 on +Z, east towards +X. Unity is left-handed. Everything the globe
    /// draws goes through <see cref="ToUnity"/>: the orrery takes ground-frame vectors
    /// straight through it, and the walked view takes the lens's right-handed camera frame
    /// (x = right, y = up, z = backwards, the reference bench's frame) through it. The HLSL
    /// mirror is <c>GlobeToUnity</c> in GlobeCommon.hlsl and must stay identical.
    /// </summary>
    public static class GlobeFrame
    {
        /// <summary>Flip Z: the only place the globe crosses from right- to left-handed.</summary>
        public static Vec3d ToUnity(Vec3d rightHanded) => new Vec3d(rightHanded.X, rightHanded.Y, -rightHanded.Z);

        /// <summary>The inverse of <see cref="ToUnity"/> (a flip is its own inverse).</summary>
        public static Vec3d FromUnity(Vec3d unity) => new Vec3d(unity.X, unity.Y, -unity.Z);
    }
}
