using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>A yard painted on the ground: a disc of dirt or cobble (GlobeGround.hlsl). Radius in walked metres.</summary>
    public readonly struct GlobeYard
    {
        public GlobeYard(Vec3d centre, double radiusMetres, bool cobbled)
        {
            Centre = centre.Normalized();
            RadiusMetres = radiusMetres;
            Cobbled = cobbled;
        }

        public Vec3d Centre { get; }
        public double RadiusMetres { get; }
        public bool Cobbled { get; }
    }
}
