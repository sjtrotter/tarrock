using System;

namespace Tarrock.Sky
{
    /// <summary>
    /// The equilibrium tide at a shore (globe-v2.html "the tides": tideMeans and
    /// tideSeries, for the form and for the sun): how far the water stands above or below
    /// its own mean, in units of the amplitudes given. A body raises a tide only while it
    /// moves against the ground, so the held sun and the bound moon add nothing (world.md
    /// §Time, Tides). The mean is taken over the sky as it stands at the instant asked
    /// about. The moon's pull goes as the inverse cube of its distance, so its term is
    /// weighted by (a / r)^3 (a its mean distance, the semi-major axis), sample by sample,
    /// in the level and in the mean alike; with that weight the tide's constant part no
    /// longer cancels, so the moon's term is the whole second-degree form, x^2 - 1/3, whose
    /// average over the globe is nil (the sea's volume is kept).
    /// </summary>
    public static class TideQuery
    {
        private const int SunSamples = 48;
        private const int MoonSamples = 240;
        private const double RegimeShift = 1000.0;
        private const double OneThird = 1.0 / 3.0;

        /// <param name="sunAmplitude">The sun's equilibrium amplitude (TBD per tide site; the reference's placeholder is 0.46).</param>
        /// <param name="moonAmplitude">
        /// The moon's equilibrium amplitude with the moon at its mean distance, the semi-major
        /// axis (TBD per tide site; the reference's placeholder is 1).
        /// </param>
        public static double LevelAt(
            SkyDefinition sky,
            ReleaseStamps stamps,
            GlobePlace shore,
            double instantDays,
            double sunAmplitude,
            double moonAmplitude)
        {
            if (sky == null)
            {
                throw new ArgumentNullException(nameof(sky));
            }

            if (double.IsNaN(instantDays) || double.IsInfinity(instantDays))
            {
                throw new ArgumentOutOfRangeException(nameof(instantDays));
            }

            double t = instantDays;
            Vec3d n = shore.Up;
            SunState now = SkyMath.SunAt(sky, stamps.Sun, stamps.Death, t);

            // The sky as it stands at t, carried back and forward unchanged (regimeSky): whole
            // days and whole years earlier, so no phase moves.
            double? regimeSun = now.SpinOn ? stamps.Sun.Value - RegimeShift * sky.DayLengthDays : (double?)null;
            double? regimeDeath = now.YearOn ? stamps.Death.Value - sky.YearLengthDays * RegimeShift : (double?)null;

            double sunTerm = 0.0;
            if (now.SpinOn)
            {
                double x = Vec3d.Dot(n, now.Sun);
                SymmetricMean mean = SunMean(sky, regimeSun, regimeDeath, t - sky.DayLengthDays / 2.0, sky.DayLengthDays);
                sunTerm = x * x - mean.Quad(n);
            }

            double moonTerm = 0.0;
            if (stamps.IsMoonReleasedAt(t))
            {
                MoonOrbit orbit = SkyMath.BuildMoonOrbit(sky, stamps, stamps.Moon.Value);
                Vec3d m = SkyMath.MoonFreeAt(sky, orbit, t, now);
                double r = m.Length;
                double x = Vec3d.Dot(n, m) / r;
                double pull = Cube(orbit.SemiMajorAxis / r);
                double spin = SkyMath.SpinAngle(sky, now);
                SymmetricMean mean = MoonMean(orbit, spin, t, out double meanPull);
                if (now.SpinOn || now.YearOn)
                {
                    // The ground turns under the moon's orbit, and the two motions never fall
                    // into step (the ellipse's pull peaks at perigee), so the long-run mean is
                    // the lap's mean turned all the way round the pole.
                    mean = mean.AboutThePole();
                }

                moonTerm = pull * (x * x - OneThird) - (mean.Quad(n) - meanPull * OneThird);
            }

            return 1.5 * moonAmplitude * moonTerm + 1.5 * sunAmplitude * sunTerm;
        }

        private static SymmetricMean SunMean(SkyDefinition sky, double? sunStamp, double? deathStamp, double start, double span)
        {
            var sum = new SymmetricMean();
            for (int i = 0; i < SunSamples; i++)
            {
                double tt = start + (i + 0.5) / SunSamples * span;
                sum = sum.Add(SkyMath.SunAt(sky, sunStamp, deathStamp, tt).Sun);
            }

            return sum.Divide(SunSamples);
        }

        /// <summary>
        /// The moon's pull-weighted mean outer product over one lap centred on
        /// <paramref name="t"/> (perigee to perigee, so the weight's own cycle is whole), its
        /// positions carried into the ground as it stands at t (turned by
        /// <paramref name="spin"/>); <paramref name="meanPull"/> is the weight's mean.
        /// </summary>
        private static SymmetricMean MoonMean(in MoonOrbit orbit, double spin, double t, out double meanPull)
        {
            var sum = new SymmetricMean();
            double pull = 0.0;
            double span = SkyMath.Tau / orbit.MeanMotion;
            double start = t - span / 2.0;
            for (int i = 0; i < MoonSamples; i++)
            {
                double tt = start + (i + 0.5) / MoonSamples * span;
                Vec3d m = SkyMath.MoonInertialAt(orbit, tt).RotateAbout(Vec3d.UnitY, -spin);
                double r = m.Length;
                double w = Cube(orbit.SemiMajorAxis / r);
                sum = sum.Add(m * (1.0 / r), w);
                pull += w;
            }

            meanPull = pull / MoonSamples;
            return sum.Divide(MoonSamples);
        }

        private static double Cube(double x) => x * x * x;

        /// <summary>A mean outer product b bᵀ, kept as its six distinct entries (meanBB, quadBB).</summary>
        private readonly struct SymmetricMean
        {
            private readonly double _xx, _yy, _zz, _xy, _xz, _yz;

            private SymmetricMean(double xx, double yy, double zz, double xy, double xz, double yz)
            {
                _xx = xx;
                _yy = yy;
                _zz = zz;
                _xy = xy;
                _xz = xz;
                _yz = yz;
            }

            public SymmetricMean Add(Vec3d b) => Add(b, 1.0);

            public SymmetricMean Add(Vec3d b, double w) => new SymmetricMean(
                _xx + w * b.X * b.X, _yy + w * b.Y * b.Y, _zz + w * b.Z * b.Z,
                _xy + w * b.X * b.Y, _xz + w * b.X * b.Z, _yz + w * b.Y * b.Z);

            /// <summary>The mean of this turned through every angle about the pole (+Y).</summary>
            public SymmetricMean AboutThePole()
            {
                double side = 0.5 * (_xx + _zz);
                return new SymmetricMean(side, _yy, side, 0.0, 0.0, 0.0);
            }

            public SymmetricMean Divide(int n) => new SymmetricMean(_xx / n, _yy / n, _zz / n, _xy / n, _xz / n, _yz / n);

            public double Quad(Vec3d n) =>
                _xx * n.X * n.X + _yy * n.Y * n.Y + _zz * n.Z * n.Z + 2.0 * (_xy * n.X * n.Y + _xz * n.X * n.Z + _yz * n.Y * n.Z);
        }
    }
}
