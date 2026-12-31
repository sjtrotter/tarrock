using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>The weather's drawn layers, each switched on or off for comparison (GlobeWeather).</summary>
    [Flags]
    public enum GlobeWeatherLayers
    {
        None = 0,

        /// <summary>The cloud in the sky, its light and shadows on the ground.</summary>
        Cloud = 1,

        /// <summary>Rain and snow falling, near and as curtains far off.</summary>
        Precipitation = 2,

        /// <summary>Wet ground, puddles and lying snow.</summary>
        Ground = 4,

        /// <summary>Fog and the humid haze.</summary>
        Fog = 8,

        /// <summary>Plants, the sea and the flames in the wind.</summary>
        Wind = 16,

        All = Cloud | Precipitation | Ground | Fog | Wind,
    }
}
