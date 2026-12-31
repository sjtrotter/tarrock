namespace Tarrock.Tests.EditMode
{
    using Tarrock.Weather;

    /// <summary>A LocalWeather with stated numbers, for the derived rules' tests (the constructor is internal).</summary>
    internal static class WeatherTestWeather
    {
        public static LocalWeather Make(double temperature, double humidity, double wind, double rain) => new LocalWeather(
            temperature, 0.0, humidity, 0.0, wind, 0.0, wind, wind, 0.2,
            0.5, 0.5, 5.0, 0.1, 1000.0, 1500.0, rain, 0.0, 0.0, 0.0, 10000.0,
            0.0, 0.0, 0.0, 0.5, -1.0, 0.0, 0.0, false, 0.0, 0.0, 0.0, WeatherKind.Rain);
    }
}
