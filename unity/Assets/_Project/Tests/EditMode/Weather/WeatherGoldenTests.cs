namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using System.Text;
    using NUnit.Framework;
    using Tarrock.Weather;

    /// <summary>
    /// The C# query matches the reference query (tools/climate-vectors/weather-query.mjs) on the
    /// fixture: every number within the fixture's tolerance (the port repeats the reference's
    /// arithmetic; only libm's last bits differ), and the kind exactly.
    /// </summary>
    [TestFixture]
    public sealed class WeatherGoldenTests
    {
        [Test]
        public void Query_MatchesTheReference()
        {
            Dictionary<string, object> v = WeatherFixture.Vectors();
            var q = new WeatherQuery(WeatherFixture.Tape(), WeatherFixture.Seed(v), WeatherFixture.Radius(v));
            var report = new StringBuilder();
            int bad = Compare(q, v, report, out int compared);
            Assert.Greater(compared, 3000, "the fixture holds the cases");
            Assert.AreEqual(0, bad, report.ToString());
        }

        /// <summary>Non-vacuity: another seed shapes the weather differently, and the comparison sees it.</summary>
        [Test]
        public void Break_AnotherSeed_Fails()
        {
            Dictionary<string, object> v = WeatherFixture.Vectors();
            var q = new WeatherQuery(WeatherFixture.Tape(), WeatherFixture.Seed(v) + 1, WeatherFixture.Radius(v));
            int bad = Compare(q, v, new StringBuilder(), out _);
            Assert.Greater(bad, 100, "a different seed must break many shaped answers");
        }

        internal static LocalWeather Answer(WeatherQuery q, string kind, in WeatherPlace place, double t)
        {
            switch (kind)
            {
                case "at": return q.At(place, t);
                case "sample": return q.Sample(place, t);
                default: return q.Mean(place, t);
            }
        }

        internal static double Value(in LocalWeather a, string key)
        {
            switch (key)
            {
                case "temperature": return a.Temperature;
                case "freezingLevel": return a.FreezingLevel;
                case "humidity": return a.Humidity;
                case "dewPoint": return a.DewPoint;
                case "windEast": return a.WindEast;
                case "windNorth": return a.WindNorth;
                case "windSpeed": return a.WindSpeed;
                case "gust": return a.Gust;
                case "turbulence": return a.Turbulence;
                case "skyCover": return a.SkyCover;
                case "cloudCover": return a.CloudCover;
                case "opticalDepth": return a.OpticalDepth;
                case "cloudBase": return a.CloudBase;
                case "cloudTop": return a.CloudTop;
                case "rainRate": return a.RainRate;
                case "snowRate": return a.SnowRate;
                case "fog": return a.Fog;
                case "visibility": return a.Visibility;
                case "snowDepth": return a.SnowDepth;
                case "snowCover": return a.SnowCover;
                case "seaIce": return a.SeaIce;
                case "soilWetness": return a.SoilWetness;
                case "riverRatio": return a.RiverRatio;
                case "field": return a.Field;
                case "groundWater": return a.GroundWater;
                case "wetness": return a.Wetness;
                case "puddles": return a.Puddles;
                default: throw new ArgumentException(key);
            }
        }

        internal static WeatherKind KindOf(string label)
        {
            switch (label)
            {
                case "clear": return WeatherKind.Clear;
                case "cloud": return WeatherKind.Cloud;
                case "rain": return WeatherKind.Rain;
                case "heavy rain": return WeatherKind.HeavyRain;
                case "snow": return WeatherKind.Snow;
                case "blizzard": return WeatherKind.Blizzard;
                default: return WeatherKind.Fog;
            }
        }

        private static int Compare(WeatherQuery q, Dictionary<string, object> v, StringBuilder report, out int compared)
        {
            double tol = (double)v["tolerance"];
            int bad = 0;
            compared = 0;
            foreach (object o in (List<object>)v["cases"])
            {
                var c = (Dictionary<string, object>)o;
                string kind = (string)c["kind"];
                double t = (double)c["t"];
                WeatherPlace place = WeatherFixture.Place(c);
                LocalWeather a = Answer(q, kind, place, t);
                foreach (KeyValuePair<string, object> e in (Dictionary<string, object>)c["answer"])
                {
                    double want = (double)e.Value, got = Value(a, e.Key);
                    compared++;
                    if (!(Math.Abs(got - want) <= tol * Math.Max(1.0, Math.Abs(want))))
                    {
                        bad++;
                        if (bad <= 20)
                        {
                            report.AppendFormat(System.Globalization.CultureInfo.InvariantCulture, "{0} t {1:F5} {2}: want {3:R}, got {4:R}\n", kind, t, e.Key, want, got);
                        }
                    }
                }

                compared++;
                if (a.Kind != KindOf((string)c["label"]))
                {
                    bad++;
                    report.AppendFormat("{0} t {1}: kind want {2}, got {3}\n", kind, t, c["label"], a.Kind);
                }
            }

            return bad;
        }
    }
}
