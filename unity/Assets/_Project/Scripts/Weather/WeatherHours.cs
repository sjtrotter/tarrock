namespace Tarrock.Weather
{
    /// <summary>
    /// The two game hours of a source that bracket an instant, and how far between them it lies
    /// (0: the earlier, 1: the later). At either end of a tape both are the same frame's
    /// neighbours and the weight is held at 0 or 1.
    /// </summary>
    public readonly struct WeatherHours
    {
        public WeatherHours(WeatherFrame earlier, WeatherFrame later, double weight)
        {
            Earlier = earlier;
            Later = later;
            Weight = weight;
        }

        public WeatherFrame Earlier { get; }
        public WeatherFrame Later { get; }
        public double Weight { get; }
    }
}
