using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A building's lit windows as one far point (GlobeFarLight): where (a unit vector, and the
    /// height above the walked sphere its windows stand at), their summed candela, and the seed
    /// its window glow is lit by (GlobeFire). Plain C#.
    /// </summary>
    public readonly struct GlobeWindowSite
    {
        public GlobeWindowSite(Vec3d place, double height, double candela, double seed)
        {
            Place = place.Normalized();
            Height = height;
            Candela = candela;
            Seed = seed;
        }

        public Vec3d Place { get; }

        public double Height { get; }

        public double Candela { get; }

        public double Seed { get; }

        /// <summary>How high above its base a building's windows stand, metres.</summary>
        public const double WindowHeight = 1.5;
    }
}
