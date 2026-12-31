namespace Tarrock.Sky
{
    /// <summary>
    /// The free moon's orbit, fixed at the Moon's release (world.md §Time, "The moon";
    /// technical.md §Time, "The sky port"): an ellipse in the world's equatorial plane as
    /// it stands at the release, its nearest point (perigee) where the bound moon hangs at
    /// that instant, so the moon does not jump; prograde, the way the world turns. The sun's
    /// pull turns it slowly about the ecliptic's pole from the release on: the node
    /// backwards, the perigee forwards. Vectors are in the inertial frame.
    /// </summary>
    internal readonly struct MoonOrbit
    {
        public MoonOrbit(
            double stamp,
            Vec3d perigee,
            Vec3d ahead,
            Vec3d eclipticPole,
            double semiMajorAxis,
            double eccentricity,
            double meanMotion,
            double nodeRate,
            double perigeeRate)
        {
            Stamp = stamp;
            Perigee = perigee;
            Ahead = ahead;
            EclipticPole = eclipticPole;
            SemiMajorAxis = semiMajorAxis;
            Eccentricity = eccentricity;
            MeanMotion = meanMotion;
            NodeRate = nodeRate;
            PerigeeRate = perigeeRate;
        }

        /// <summary>The Moon's release instant, in game days: the moon is at perigee then.</summary>
        public double Stamp { get; }

        /// <summary>Unit vector to the perigee at the release (where the bound moon hangs).</summary>
        public Vec3d Perigee { get; }

        /// <summary>Unit vector a quarter turn ahead of the perigee in the orbit's plane, the way the moon moves.</summary>
        public Vec3d Ahead { get; }

        /// <summary>The axis the sun's pull turns the orbit about.</summary>
        public Vec3d EclipticPole { get; }

        public double SemiMajorAxis { get; }
        public double Eccentricity { get; }

        /// <summary>Radians of mean anomaly a game day: 2 pi / month.</summary>
        public double MeanMotion { get; }

        /// <summary>The node's turn about <see cref="EclipticPole"/>, radians a game day (negative: backwards).</summary>
        public double NodeRate { get; }

        /// <summary>The perigee's longitude's turn about <see cref="EclipticPole"/>, radians a game day.</summary>
        public double PerigeeRate { get; }

        /// <summary>The same orbit without the sun's slow turning (a test seam for Kepler's laws).</summary>
        public MoonOrbit WithoutTurning() =>
            new MoonOrbit(Stamp, Perigee, Ahead, EclipticPole, SemiMajorAxis, Eccentricity, MeanMotion, 0.0, 0.0);
    }
}
