namespace Tarrock.Weather
{
    /// <summary>
    /// The sea at a place and instant (<see cref="WeatherQuery.Ocean(in WeatherPlace, double)"/>):
    /// its surface current, its surface temperature and its ice cover. Immutable.
    /// </summary>
    public readonly struct SeaState
    {
        public SeaState(bool known, double sea, double currentEast, double currentNorth, double seaTemperature, double iceFraction)
        {
            Known = known;
            Sea = sea;
            CurrentEast = currentEast;
            CurrentNorth = currentNorth;
            SeaTemperature = seaTemperature;
            IceFraction = iceFraction;
        }

        /// <summary>Whether the source carries the sea's fields (a version-2 tape); if not, only <see cref="IceFraction"/> is read (from the ice's thickness).</summary>
        public bool Known { get; }

        /// <summary>The summed sea weight of the four blended cells (0: no sea there at all).</summary>
        public double Sea { get; }

        /// <summary>Surface current toward the east, m/s.</summary>
        public double CurrentEast { get; }

        /// <summary>Surface current toward the north, m/s.</summary>
        public double CurrentNorth { get; }

        /// <summary>Sea surface temperature, degrees C (NaN: none known).</summary>
        public double SeaTemperature { get; }

        /// <summary>Sea-ice cover, 0 to 1.</summary>
        public double IceFraction { get; }
    }
}
