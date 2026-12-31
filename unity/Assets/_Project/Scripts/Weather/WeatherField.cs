namespace Tarrock.Weather
{
    /// <summary>
    /// The fields a climate model hands the game per cell and per game hour (technical.md §The
    /// world in layers, layer 2), in a tape's order: the twelve every tape carries, then the sea's six
    /// (tape version 2). Units: <see cref="WeatherFields.Unit"/>.
    /// </summary>
    public enum WeatherField
    {
        /// <summary>Surface air temperature reduced to sea level, degrees C: at height h it is this less the lapse rate times h.</summary>
        TempSeaLevel = 0,
        WindEast = 1,
        WindNorth = 2,

        /// <summary>The column's relative humidity as the model has it (may pass 1).</summary>
        Humidity = 3,
        CloudFraction = 4,

        /// <summary>Column cloud water, mm.</summary>
        CloudWater = 5,

        /// <summary>Rain over the hour ending at the frame, mm/h.</summary>
        Rain = 6,

        /// <summary>Snow over the same hour, mm/h water equivalent.</summary>
        Snow = 7,

        /// <summary>Lying snow on the cell's land, mm water equivalent.</summary>
        SnowDepth = 8,

        /// <summary>Sea ice thickness on the cell's sea, m.</summary>
        SeaIce = 9,

        /// <summary>Soil water over its capacity, on the cell's land (0 to 1).</summary>
        SoilWetness = 10,

        /// <summary>River discharge over its settled mean (-1: no river).</summary>
        RiverRatio = 11,

        /// <summary>Sea surface water temperature, degrees C (NaN where the cell has no sea). Version-2 tapes only, as are the five below.</summary>
        SeaSurfaceTemp = 12,

        /// <summary>Sea-ice cover of the cell's sea (0 to 1).</summary>
        SeaIceFraction = 13,

        /// <summary>Sea-ice thickness, m (the model's metres).</summary>
        SeaIceThickness = 14,

        /// <summary>Surface ocean current, east, m/s (0 on land).</summary>
        CurrentEast = 15,

        /// <summary>Surface ocean current, north, m/s (0 on land).</summary>
        CurrentNorth = 16,

        /// <summary>River discharge out of the cell, m3/s.</summary>
        RiverDischarge = 17,
    }
}
