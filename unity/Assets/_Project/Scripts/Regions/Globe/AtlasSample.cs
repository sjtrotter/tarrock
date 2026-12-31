using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>One bilinear read of the height atlas: height above sea level (metres) and the ground's world normal.</summary>
    public readonly struct AtlasSample
    {
        public AtlasSample(double height, Vec3d normal)
        {
            Height = height;
            Normal = normal;
        }

        public double Height { get; }

        /// <summary>The unnormalised bilinear blend of the texel normals (the shader normalises it).</summary>
        public Vec3d Normal { get; }
    }
}
