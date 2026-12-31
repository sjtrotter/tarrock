namespace Tarrock.Weather
{
    /// <summary>The fields' count and units (developer text, for the readout and the tape's checks).</summary>
    public static class WeatherFields
    {
        /// <summary>The fields every tape carries (version 1: the air's and the land's).</summary>
        public const int Count = 12;

        /// <summary>The fields of a version-2 tape: <see cref="Count"/> and then the sea's six.</summary>
        public const int CountWithSea = 18;

        public static string Unit(WeatherField field)
        {
            switch (field)
            {
                case WeatherField.TempSeaLevel:
                case WeatherField.SeaSurfaceTemp: return "C";
                case WeatherField.CurrentEast:
                case WeatherField.CurrentNorth: return "m/s";
                case WeatherField.SeaIceThickness: return "m";
                case WeatherField.RiverDischarge: return "m3/s";
                case WeatherField.WindEast:
                case WeatherField.WindNorth: return "m/s";
                case WeatherField.CloudWater:
                case WeatherField.SnowDepth: return "mm";
                case WeatherField.Rain:
                case WeatherField.Snow: return "mm/h";
                case WeatherField.SeaIce: return "m";
                default: return "1";
            }
        }
    }
}
