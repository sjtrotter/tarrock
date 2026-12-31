namespace Tarrock.Sky
{
    /// <summary>The reference's skyAt answer for one instant (climate2.js).</summary>
    internal readonly struct SunState
    {
        public SunState(bool spinOn, bool yearOn, double orbit, double declination, double sunLongitude, Vec3d sun)
        {
            SpinOn = spinOn;
            YearOn = yearOn;
            Orbit = orbit;
            Declination = declination;
            SunLongitude = sunLongitude;
            Sun = sun;
        }

        public bool SpinOn { get; }
        public bool YearOn { get; }

        /// <summary>The world's angle round its orbit; the year start angle while the year is held.</summary>
        public double Orbit { get; }

        public double Declination { get; }

        /// <summary>The longitude under the sun.</summary>
        public double SunLongitude { get; }

        /// <summary>The direction to the sun in the ground frame.</summary>
        public Vec3d Sun { get; }
    }
}
