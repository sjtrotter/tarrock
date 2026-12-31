namespace Tarrock.Weather
{
    /// <summary>
    /// What the weather is at one place and instant (<see cref="WeatherQuery"/>): what the Fool
    /// feels and sees there. Plain numbers; <see cref="Kind"/> is derived from them. The ground's
    /// water (<see cref="GroundWater"/>, <see cref="Wetness"/>, <see cref="Puddles"/>) is filled by
    /// <see cref="WeatherQuery.At"/> only (it looks back 48 game hours); the lighter calls leave
    /// it 0 and <see cref="HasGround"/> false.
    /// </summary>
    public readonly struct LocalWeather
    {
        internal LocalWeather(
            double temperature, double freezingLevel, double humidity, double dewPoint,
            double windEast, double windNorth, double windSpeed, double gust, double turbulence,
            double skyCover, double cloudCover, double opticalDepth, double cloudWater, double cloudBase, double cloudTop,
            double rainRate, double snowRate, double snowFraction, double fog, double visibility,
            double snowDepth, double snowCover, double seaIce, double soilWetness, double riverRatio,
            double field, double melt, bool hasGround, double groundWater, double wetness, double puddles, WeatherKind kind)
        {
            Temperature = temperature;
            FreezingLevel = freezingLevel;
            Humidity = humidity;
            DewPoint = dewPoint;
            WindEast = windEast;
            WindNorth = windNorth;
            WindSpeed = windSpeed;
            Gust = gust;
            Turbulence = turbulence;
            SkyCover = skyCover;
            CloudCover = cloudCover;
            OpticalDepth = opticalDepth;
            CloudWater = cloudWater;
            CloudBase = cloudBase;
            CloudTop = cloudTop;
            RainRate = rainRate;
            SnowRate = snowRate;
            SnowFraction = snowFraction;
            Fog = fog;
            Visibility = visibility;
            SnowDepth = snowDepth;
            SnowCover = snowCover;
            SeaIce = seaIce;
            SoilWetness = soilWetness;
            RiverRatio = riverRatio;
            Field = field;
            Melt = melt;
            HasGround = hasGround;
            GroundWater = groundWater;
            Wetness = wetness;
            Puddles = puddles;
            Kind = kind;
        }

        /// <summary>Air temperature at the place's height, degrees C.</summary>
        public double Temperature { get; }

        /// <summary>Where the air reaches 0 C, m above sea level.</summary>
        public double FreezingLevel { get; }

        /// <summary>Relative humidity at the place (0 to 1).</summary>
        public double Humidity { get; }

        public double DewPoint { get; }

        /// <summary>The mean wind toward the east, m/s.</summary>
        public double WindEast { get; }

        public double WindNorth { get; }

        public double WindSpeed { get; }

        /// <summary>The peak gust, m/s (the mean times 1 + 3 x the turbulence).</summary>
        public double Gust { get; }

        /// <summary>The turbulence intensity over the place's ground, 1 / ln(10 m / roughness).</summary>
        public double Turbulence { get; }

        /// <summary>The share of the sky clouded over the cells round the place (the model's cloud fraction, blended).</summary>
        public double SkyCover { get; }

        /// <summary>How clouded the sky straight above the place is (0 to 1): the sub-cell shape.</summary>
        public double CloudCover { get; }

        /// <summary>The cloud's optical depth straight above the place.</summary>
        public double OpticalDepth { get; }

        /// <summary>The cells' column cloud water, mm.</summary>
        public double CloudWater { get; }

        /// <summary>The cloud base, m above sea level (the ground's height in fog).</summary>
        public double CloudBase { get; }

        /// <summary>
        /// The cloud's top, m above sea level: its base plus its depth, the in-cloud water path over a
        /// cumulus's liquid water content (<see cref="WeatherQuery.LiquidWaterContent"/>), 150 m to
        /// 3 km, half as deep again where the cells rain 5 mm/h or more.
        /// </summary>
        public double CloudTop { get; }

        /// <summary>Rain falling at the place, mm/h.</summary>
        public double RainRate { get; }

        /// <summary>Snow falling at the place, mm/h water equivalent.</summary>
        public double SnowRate { get; }

        /// <summary>The share of what falls that falls as snow at the place's temperature.</summary>
        public double SnowFraction { get; }

        /// <summary>Fog at the place (0 to 1).</summary>
        public double Fog { get; }

        /// <summary>How far one sees, m (haze, rain, snow and fog together).</summary>
        public double Visibility { get; }

        /// <summary>Lying snow, mm water equivalent.</summary>
        public double SnowDepth { get; }

        /// <summary>The share of the ground the snow covers (0 to 1).</summary>
        public double SnowCover { get; }

        /// <summary>Sea ice cover over water (0 to 1).</summary>
        public double SeaIce { get; }

        public double SoilWetness { get; }

        /// <summary>The river's flow over its settled mean (negative: no river; rivers are drawn nowhere yet: TBD).</summary>
        public double RiverRatio { get; }

        /// <summary>The seeded shaping field at the place (mean 0, variance 1; 0 for a mean answer).</summary>
        public double Field { get; }

        /// <summary>Snow melting off the cells' land, mm/h water equivalent.</summary>
        public double Melt { get; }

        /// <summary>Whether the ground's water was worked out (WeatherQuery.At).</summary>
        public bool HasGround { get; }

        /// <summary>Water standing on the ground, mm.</summary>
        public double GroundWater { get; }

        /// <summary>How wet the ground looks (0 to 1).</summary>
        public double Wetness { get; }

        /// <summary>The share of trodden level ground under puddles: 0 below 1 mm of standing water, up to WeatherQuery.PuddleMax at 5 mm.</summary>
        public double Puddles { get; }

        public WeatherKind Kind { get; }

        internal LocalWeather WithGround(double groundWater, double wetness, double puddles) => new LocalWeather(
            Temperature, FreezingLevel, Humidity, DewPoint, WindEast, WindNorth, WindSpeed, Gust, Turbulence,
            SkyCover, CloudCover, OpticalDepth, CloudWater, CloudBase, CloudTop, RainRate, SnowRate, SnowFraction, Fog, Visibility,
            SnowDepth, SnowCover, SeaIce, SoilWetness, RiverRatio, Field, Melt, true, groundWater, wetness, puddles, Kind);
    }
}
