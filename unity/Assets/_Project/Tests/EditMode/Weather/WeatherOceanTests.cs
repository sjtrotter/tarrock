namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using System.IO;
    using System.Text;
    using NUnit.Framework;
    using Tarrock.Sky;
    using Tarrock.Weather;

    /// <summary>
    /// Tape version 2 (the sea's fields appended) and the ocean query: the version-2 fixture reads
    /// back bit for bit, its air answers are the version-1 fixture's exactly (the twelve fields are
    /// unchanged), and <see cref="WeatherQuery.Ocean(in WeatherPlace, double)"/> matches the reference
    /// (weather-query.mjs ocean) on both fixtures, the version-1 fallback included.
    /// </summary>
    [TestFixture]
    public sealed class WeatherOceanTests
    {
        [Test]
        public void V2Tape_ReadsBack_AllEighteenFields()
        {
            WeatherTape tape = WeatherFixture.TapeV2();
            Assert.AreEqual(2, tape.FormatVersion);
            Assert.IsTrue(tape.HasSea);
            Assert.IsTrue(tape.Frame(0).HasSea);
            Assert.IsFalse(WeatherFixture.Tape().HasSea, "the version-1 fixture still loads, without the sea");
            Assert.AreEqual(0, Mismatches(tape, WeatherFixture.OceanVectors()));
        }

        /// <summary>Non-vacuity: a changed current in the frame block shows; a version-2 tape that claims version 1 is refused.</summary>
        [Test]
        public void Break_V2Tape_ChangedOrMislabelled_IsCaught()
        {
            byte[] bytes = WeatherFixture.TapeV2Bytes();
            Dictionary<string, object> v = WeatherFixture.OceanVectors();
            WeatherTape good = WeatherTape.Read(bytes);
            var readback = (Dictionary<string, object>)v["readback"];
            int cell = (int)(double)readback["cell"], frame = (int)(double)readback["frame"];
            int n = good.Grid.CellCount;
            int frameBytes = 64 + 4 * WeatherFields.CountWithSea * n;
            int offset = bytes.Length - (good.FrameCount - frame) * frameBytes + 64 + 4 * ((int)WeatherField.CurrentEast * n + cell);
            var broken = (byte[])bytes.Clone();
            broken[offset + 2] ^= 0x40;
            Assert.Greater(Mismatches(WeatherTape.Read(broken), v), 0, "a changed current must show");
            var mislabelled = (byte[])bytes.Clone();
            BitConverter.GetBytes(1).CopyTo(mislabelled, 8);
            Assert.Throws<InvalidDataException>(() => WeatherTape.Read(mislabelled));
        }

        [Test]
        public void V2Tape_AirAnswers_AreTheV1Tapes()
        {
            Assert.AreEqual(0, AirDifferences(WeatherFixture.TapeV2(), out int compared));
            Assert.Greater(compared, 40);
        }

        /// <summary>Non-vacuity: a version-2 tape whose cloud differs gives different air answers, and the comparison sees it.</summary>
        [Test]
        public void Break_V2Tape_WithOtherCloud_Differs()
        {
            byte[] bytes = WeatherFixture.TapeV2Bytes();
            WeatherTape good = WeatherTape.Read(bytes);
            int n = good.Grid.CellCount;
            int frameBytes = 64 + 4 * WeatherFields.CountWithSea * n;
            var broken = (byte[])bytes.Clone();
            for (int k = 0; k < good.FrameCount; k++)
            {
                for (int c = 0; c < n; c++)
                {
                    int o = bytes.Length - (good.FrameCount - k) * frameBytes + 64 + 4 * ((int)WeatherField.CloudFraction * n + c);
                    BitConverter.GetBytes(0.5f).CopyTo(broken, o);
                }
            }

            Assert.Greater(AirDifferences(WeatherTape.Read(broken), out _), 10);
        }

        [Test]
        public void Ocean_MatchesTheReference_OnBothVersions()
        {
            var report = new StringBuilder();
            Dictionary<string, object> v = WeatherFixture.OceanVectors();
            int bad = Compare(new WeatherQuery(WeatherFixture.TapeV2(), 1, 12000.0), v, "v2", report, out int compared)
                + Compare(new WeatherQuery(WeatherFixture.Tape(), 1, 12000.0), v, "v1", report, out int compared1);
            Assert.Greater(compared + compared1, 400, "the fixture holds the cases");
            Assert.AreEqual(0, bad, report.ToString());
            Assert.Greater(SkippedSeaTemperatures(WeatherFixture.TapeV2(), v), 0, "some cases blend a sea cell that has no sea temperature (the skip is reached)");
        }

        /// <summary>Non-vacuity: the version-2 answers are not the version-1 fallback's (the comparison tells them apart).</summary>
        [Test]
        public void Break_OceanOnTheWrongVersion_Fails()
        {
            Dictionary<string, object> v = WeatherFixture.OceanVectors();
            int bad = Compare(new WeatherQuery(WeatherFixture.Tape(), 1, 12000.0), v, "v2", new StringBuilder(), out _);
            Assert.Greater(bad, 40, "the version-1 fallback must not pass as the version-2 answers");
        }

        private static int Compare(WeatherQuery q, Dictionary<string, object> v, string version, StringBuilder report, out int compared)
        {
            double tol = (double)v["tolerance"];
            int bad = 0;
            compared = 0;
            foreach (object o in (List<object>)v["cases"])
            {
                var c = (Dictionary<string, object>)o;
                var want = (Dictionary<string, object>)c[version];
                SeaState s = q.Ocean(WeatherFixture.Place(c), (double)c["t"]);
                if ((bool)want["known"] != s.Known)
                {
                    bad++;
                    report.AppendLine("known " + s.Known);
                }

                foreach (string key in new[] { "sea", "currentEast", "currentNorth", "seaTemperature", "iceFraction" })
                {
                    compared++;
                    double got = Value(s, key);
                    object w = want[key];
                    bool ok = w == null ? double.IsNaN(got) : Math.Abs(got - (double)w) <= tol * Math.Max(1.0, Math.Abs((double)w));
                    if (!ok)
                    {
                        bad++;
                        if (bad < 20)
                        {
                            report.AppendLine(version + " " + key + ": " + got + " vs " + (w ?? "NaN"));
                        }
                    }
                }
            }

            return bad;
        }

        private static double Value(in SeaState s, string key)
        {
            switch (key)
            {
                case "sea": return s.Sea;
                case "currentEast": return s.CurrentEast;
                case "currentNorth": return s.CurrentNorth;
                case "seaTemperature": return s.SeaTemperature;
                case "iceFraction": return s.IceFraction;
                default: throw new ArgumentException(key);
            }
        }

        private static int SkippedSeaTemperatures(WeatherTape tape, Dictionary<string, object> v)
        {
            int n = 0;
            foreach (object o in (List<object>)v["cases"])
            {
                var c = (Dictionary<string, object>)o;
                Vec3d up = WeatherFixture.Place(c).Up;
                WeatherBlend bw = tape.Grid.Blend(Math.Asin(Math.Max(-1.0, Math.Min(1.0, up.Y))), Math.Atan2(up.X, up.Z));
                WeatherHours h = tape.Hours((double)c["t"]);
                for (int q = 0; q < 4; q++)
                {
                    int cell = bw.Cell(q);
                    if (bw.Weight(q) * (1.0 - tape.Grid.LandFraction(cell)) > 0.0 && float.IsNaN(h.Earlier[WeatherField.SeaSurfaceTemp, cell]))
                    {
                        n++;
                        break;
                    }
                }
            }

            return n;
        }

        private static int AirDifferences(WeatherTape v2, out int compared)
        {
            Dictionary<string, object> v = WeatherFixture.OceanVectors();
            var q1 = new WeatherQuery(WeatherFixture.Tape(), 7, 12000.0);
            var q2 = new WeatherQuery(v2, 7, 12000.0);
            int bad = 0;
            compared = 0;
            foreach (object o in (List<object>)v["cases"])
            {
                var c = (Dictionary<string, object>)o;
                WeatherPlace place = WeatherFixture.Place(c);
                double t = (double)c["t"];
                LocalWeather a = q1.Sample(place, t), b = q2.Sample(place, t);
                compared++;
                if (a.Temperature != b.Temperature || a.CloudCover != b.CloudCover || a.RainRate != b.RainRate || a.SnowRate != b.SnowRate
                    || a.WindSpeed != b.WindSpeed || a.Humidity != b.Humidity || a.SeaIce != b.SeaIce || a.SnowDepth != b.SnowDepth || a.Kind != b.Kind)
                {
                    bad++;
                }
            }

            return bad;
        }

        private static int Mismatches(WeatherTape tape, Dictionary<string, object> v)
        {
            var readback = (Dictionary<string, object>)v["readback"];
            int cell = (int)(double)readback["cell"], frame = (int)(double)readback["frame"];
            var values = (List<object>)readback["values"];
            int bad = 0;
            for (int f = 0; f < WeatherFields.CountWithSea; f++)
            {
                float got = tape.Frame(frame)[(WeatherField)f, cell];
                bool same = values[f] == null ? float.IsNaN(got) : (float)(double)values[f] == got;
                if (!same)
                {
                    bad++;
                }
            }

            return bad;
        }
    }
}
