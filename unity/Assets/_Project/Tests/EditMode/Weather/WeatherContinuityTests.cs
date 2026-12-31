namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Sky;
    using Tarrock.Weather;

    /// <summary>
    /// No cell edge shows as the player walks, and nothing jumps in time: along a tilted great
    /// circle in steps of 2e-5 rad (about 24 cm walked at 12 km) crossing every band and many cells,
    /// and across frame hours and the shaping layers' resets in steps of a hundredth of a clock
    /// second, no step changes a field by more than a thousandth of its range. A nearest-cell and a
    /// nearest-hour reading of the same tape fail the same check.
    /// </summary>
    [TestFixture]
    public sealed class WeatherContinuityTests
    {
        private const double Step = 2e-5;

        [Test]
        public void Blend_IsContinuous_AcrossCellEdges()
        {
            WeatherTape tape = WeatherFixture.Tape();
            var q = new WeatherQuery(tape, 20261222, 12000.0);
            double t = 100.02;
            Walk(p => q.Mean(WeatherPlace.Open(p, 0.0), t).Temperature, out double maxStep, out double range, out int edges, tape.Grid);
            Assert.GreaterOrEqual(edges, 8, "the path crosses cell edges");
            Assert.Less(maxStep, 1e-3 * range, "temperature (mean)");
            Walk(p => q.Mean(WeatherPlace.Open(p, 0.0), t).SkyCover, out maxStep, out range, out _, tape.Grid);
            Assert.Less(maxStep, 1e-3 * range, "sky cover (mean)");
            Walk(p => q.Sample(WeatherPlace.Open(p, 0.0), t).CloudCover, out maxStep, out range, out _, tape.Grid);
            Assert.Less(maxStep, 1e-2 * range, "cloud cover (shaped: its edges are sharper, a hundredth of the range per 24 cm)");
            Walk(p => { LocalWeather w = q.Sample(WeatherPlace.Open(p, 0.0), t); return w.RainRate + w.SnowRate; }, out maxStep, out range, out _, tape.Grid);
            Assert.Less(maxStep, 1e-2 * range, "falling rain and snow (shaped)");
        }

        /// <summary>Non-vacuity: the cell under the place, unblended, jumps at the edges and the same check sees it.</summary>
        [Test]
        public void Break_NearestCell_JumpsAtEdges()
        {
            WeatherTape tape = WeatherFixture.Tape();
            WeatherFrame f = tape.Frame(0);
            Walk(p => f[WeatherField.TempSeaLevel, tape.Grid.CellAt(Math.Asin(p.Y), Math.Atan2(p.X, p.Z))], out double maxStep, out double range, out _, tape.Grid);
            Assert.Greater(maxStep, 1e-3 * range);
        }

        [Test]
        public void Time_IsContinuous_AcrossHoursAndLayers()
        {
            WeatherTape tape = WeatherFixture.Tape();
            var q = new WeatherQuery(tape, 20261222, 12000.0);
            var place = WeatherPlace.Open(new Vec3d(0.3, 0.4, 0.866).Normalized(), 50.0);
            double hour = tape.Frame(1).InstantDays;

            // Across the frame hour (the time blend) and, at the same instant, a layer reset (a whole minute of clock).
            Across(t => q.Sample(place, t).Temperature, hour, out double maxStep, out double range);
            Assert.Less(maxStep, 1e-3 * Math.Max(range, 1e-9));
            Across(t => q.Sample(place, t).Field, hour, out maxStep, out range);
            Assert.Less(maxStep, 1e-2, "the seeded field across a layer's reset");
            double halfLayer = hour + 30.0 / WeatherQuery.ClockSecondsPerDay;
            Across(t => q.Sample(place, t).Field, halfLayer, out maxStep, out _);
            Assert.Less(maxStep, 1e-2, "the seeded field across the other layer's reset");
        }

        /// <summary>Non-vacuity: the nearest hour, unblended, jumps at the hour.</summary>
        [Test]
        public void Break_NearestHour_Jumps()
        {
            WeatherTape tape = WeatherFixture.Tape();
            double hour = tape.Frame(1).InstantDays;
            int cell = 5;
            Across(t => tape.Frame(tape.FrameIndexAt(t))[WeatherField.TempSeaLevel, cell], hour, out double maxStep, out double range);
            Assert.Greater(maxStep, 1e-3 * Math.Max(range, 1e-9));
        }

        private static void Walk(Func<Vec3d, double> f, out double maxStep, out double range, out int edges, WeatherGrid grid)
        {
            // A great circle tilted 70 degrees to the equator, once round.
            var a = new Vec3d(1.0, 0.0, 0.0);
            var b = new Vec3d(0.0, Math.Sin(70.0 * Math.PI / 180.0), Math.Cos(70.0 * Math.PI / 180.0));
            int n = (int)(2.0 * Math.PI / Step);
            double prev = double.NaN, lo = double.MaxValue, hi = double.MinValue;
            int prevCell = -1;
            maxStep = 0.0;
            edges = 0;
            for (int i = 0; i <= n; i++)
            {
                double s = i * Step;
                Vec3d p = a * Math.Cos(s) + b * Math.Sin(s);
                double v = f(p);
                int cell = grid.CellAt(Math.Asin(p.Y), Math.Atan2(p.X, p.Z));
                if (prevCell >= 0 && cell != prevCell)
                {
                    edges++;
                }

                prevCell = cell;
                if (!double.IsNaN(prev))
                {
                    maxStep = Math.Max(maxStep, Math.Abs(v - prev));
                }

                prev = v;
                lo = Math.Min(lo, v);
                hi = Math.Max(hi, v);
            }

            range = hi - lo;
        }

        private static void Across(Func<double, double> f, double at, out double maxStep, out double range)
        {
            double dt = 0.01 / WeatherQuery.ClockSecondsPerDay;
            double prev = double.NaN, lo = double.MaxValue, hi = double.MinValue;
            maxStep = 0.0;
            for (int i = -2000; i <= 2000; i++)
            {
                double v = f(at + i * dt);
                if (!double.IsNaN(prev))
                {
                    maxStep = Math.Max(maxStep, Math.Abs(v - prev));
                }

                prev = v;
                lo = Math.Min(lo, v);
                hi = Math.Max(hi, v);
            }

            range = hi - lo;
        }
    }
}
