namespace Tarrock.Weather
{
    /// <summary>
    /// The hand-over from a climate model to the game (technical.md §The world in layers, layer
    /// 2 to layer 3): the grid, the lapse rate the model uses, and for any game instant the
    /// fields of the two game hours around it. A recorded tape (<see cref="WeatherTape"/>)
    /// implements it now; the live model will implement it later. Nothing reaches past it.
    /// Implementations are immutable or thread-safe: the query is evaluated off the main thread.
    /// </summary>
    public interface IWeatherSource
    {
        /// <summary>What the source is (developer text: the readout).</summary>
        string Name { get; }

        WeatherGrid Grid { get; }

        /// <summary>The temperature's fall with height the model uses, K/m.</summary>
        double LapseRate { get; }

        /// <summary>The first instant the source holds, days.</summary>
        double FirstDay { get; }

        /// <summary>The last instant the source holds, days.</summary>
        double LastDay { get; }

        /// <summary>The hours around <paramref name="instantDays"/> (held at the ends).</summary>
        WeatherHours Hours(double instantDays);
    }
}
