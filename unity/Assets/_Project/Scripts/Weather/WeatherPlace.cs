using Tarrock.Sky;

namespace Tarrock.Weather
{
    /// <summary>
    /// A place as the weather query reads it: its direction (unit, ground frame), the ground's
    /// height there (m above sea level; negative is sea bed), whether it is open water, how far
    /// the ground lies below its surroundings (m, a hollow or valley; 0 on open or high ground)
    /// and the surface's roughness length (m: sea 0.0002, grass 0.03, scrub 0.1, wood or village
    /// 0.8). The baked per-place factors of layer 3, read from the terrain by the caller.
    /// </summary>
    public readonly struct WeatherPlace
    {
        public WeatherPlace(Vec3d up, double groundHeight, bool water, double hollow, double roughness)
        {
            Up = up.Normalized();
            GroundHeight = groundHeight;
            Water = water;
            Hollow = hollow;
            Roughness = roughness;
        }

        public Vec3d Up { get; }
        public double GroundHeight { get; }
        public bool Water { get; }
        public double Hollow { get; }
        public double Roughness { get; }

        /// <summary>Open ground at sea level: grass, no hollow.</summary>
        public static WeatherPlace Open(Vec3d up, double groundHeight) => new WeatherPlace(up, groundHeight, groundHeight < 0.0, 0.0, groundHeight < 0.0 ? 0.0002 : 0.03);
    }
}
