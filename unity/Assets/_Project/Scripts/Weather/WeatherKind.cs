namespace Tarrock.Weather
{
    /// <summary>
    /// What the weather at a place is called, derived from its numbers (LocalWeather.Kind). No
    /// thunder: the Tower holds the lightning until its unbinding (world.md §The world underneath).
    /// </summary>
    public enum WeatherKind
    {
        Clear = 0,
        Cloud = 1,
        Rain = 2,
        HeavyRain = 3,
        Snow = 4,
        Blizzard = 5,
        Fog = 6,
    }
}
