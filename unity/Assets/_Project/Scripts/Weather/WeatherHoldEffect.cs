namespace Tarrock.Weather
{
    /// <summary>
    /// What the active holds do at one place and height above the cloud's base (<see cref="WeatherHoldSet.Effect"/>):
    /// affine maps and factors on the model's fields, composed zone by zone (widest first, so an inner
    /// zone wins): cloud cover c x <see cref="ClearK"/> (its optical depth and water scaled with it),
    /// precipitation P x <see cref="PrecipitationK"/> + <see cref="PrecipitationB"/>,
    /// fog x <see cref="FogA"/> + <see cref="FogB"/>, temperature T x <see cref="TemperatureA"/> +
    /// <see cref="TemperatureB"/>, wind x <see cref="WindK"/>, the ground's water and snow x
    /// <see cref="DryK"/>. The shaders compose the same (GlobeHold.hlsl GlobeHoldAt).
    /// </summary>
    public readonly struct WeatherHoldEffect
    {
        public static readonly WeatherHoldEffect None = new WeatherHoldEffect(1.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0);

        public WeatherHoldEffect(double clearK, double precipitationK, double precipitationB, double fogA, double fogB, double temperatureA, double temperatureB, double windK, double dryK, double strongest)
        {
            ClearK = clearK;
            PrecipitationK = precipitationK;
            PrecipitationB = precipitationB;
            FogA = fogA;
            FogB = fogB;
            TemperatureA = temperatureA;
            TemperatureB = temperatureB;
            WindK = windK;
            DryK = dryK;
            Strongest = strongest;
        }

        public double ClearK { get; }
        public double PrecipitationK { get; }
        public double PrecipitationB { get; }
        public double FogA { get; }
        public double FogB { get; }
        public double TemperatureA { get; }
        public double TemperatureB { get; }
        public double WindK { get; }
        public double DryK { get; }

        /// <summary>The largest weight of any zone here (0: no hold reaches the place).</summary>
        public double Strongest { get; }

        /// <summary>Whether it changes nothing.</summary>
        public bool IsNone => Strongest <= 0.0;
    }
}
