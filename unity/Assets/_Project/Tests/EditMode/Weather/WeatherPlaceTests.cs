namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Sky;
    using Tarrock.Weather;

    /// <summary>
    /// The place's own refinements and the derived rules: the freezing level decides rain or snow
    /// at the place's height; the ground's water rises with rain and dries faster warm, windy and
    /// dry; the kind follows the numbers.
    /// </summary>
    [TestFixture]
    public sealed class WeatherPlaceTests
    {
        [Test]
        public void FreezingLevel_SwitchesRainToSnow()
        {
            Assert.IsTrue(FindWetWarm(out WeatherQuery q, out Vec3d up, out double t, out LocalWeather sea), "the fixture rains somewhere above freezing at sea level");
            Assert.Greater(sea.RainRate, 0.0);
            Assert.AreEqual(0.0, sea.SnowRate, 0.0);
            double high = sea.FreezingLevel + 400.0;
            LocalWeather hill = q.Sample(WeatherPlace.Open(up, high), t);
            Assert.Greater(hill.SnowRate, 0.0, "snow above the freezing level");
            Assert.AreEqual(0.0, hill.RainRate, 0.0, "no rain 400 m above it");
            Assert.AreEqual(sea.RainRate + sea.SnowRate, hill.RainRate + hill.SnowRate, 1e-12, "the same water falls; only its phase changes");
            Assert.Less(hill.Temperature, -1.0);
        }

        /// <summary>Non-vacuity: at the same height there is no switch, and the check above would fail.</summary>
        [Test]
        public void Break_SameHeight_NoSwitch()
        {
            Assert.IsTrue(FindWetWarm(out WeatherQuery q, out Vec3d up, out double t, out LocalWeather sea));
            LocalWeather same = q.Sample(WeatherPlace.Open(up, 0.0), t);
            Assert.AreEqual(0.0, same.SnowRate, 0.0);
        }

        [Test]
        public void GroundWater_RainsIn_DriesBySky()
        {
            WeatherTape tape = WeatherFixture.Tape();
            var q = new WeatherQuery(tape, 20261222, 12000.0);
            LocalWeather rainy = Wx(q, 12.0, 0.9, 2.0, 2.0);
            double s = WeatherQuery.StepWater(0.0, rainy, 1.0);
            Assert.Greater(s, 0.5, "an hour of 2 mm/h wets the ground");
            double warmDry = s, coldDamp = s;
            for (int i = 0; i < 6; i++)
            {
                warmDry = WeatherQuery.StepWater(warmDry, Wx(q, 24.0, 0.35, 6.0, 0.0), 1.0);
                coldDamp = WeatherQuery.StepWater(coldDamp, Wx(q, 3.0, 0.95, 0.5, 0.0), 1.0);
            }

            UnityEngine.Debug.Log("[WeatherTests] " + $"after an hour of 2 mm/h: {s:F2} mm; six hours later, warm dry windy {warmDry:F3} mm, cold damp calm {coldDamp:F3} mm");
            Assert.Less(warmDry, 0.1 * s, "warm, dry and windy dries in a few hours");
            Assert.Greater(coldDamp, 0.4 * s, "cold, damp and calm stays wet");
            Assert.AreEqual(5.0, WeatherQuery.StepWater(0.0, Wx(q, 12.0, 0.9, 2.0, 200.0), 10.0), 1e-12, "capped: the rest runs off");
        }

        [Test]
        public void Kind_FollowsTheNumbers()
        {
            Assert.AreEqual(WeatherKind.Clear, WeatherQuery.KindOf(0, 0, 0, 3, 20000, 0.2));
            Assert.AreEqual(WeatherKind.Cloud, WeatherQuery.KindOf(0, 0, 0, 3, 20000, 0.6));
            Assert.AreEqual(WeatherKind.Rain, WeatherQuery.KindOf(1, 0, 0, 3, 8000, 0.9));
            Assert.AreEqual(WeatherKind.HeavyRain, WeatherQuery.KindOf(6, 0, 0, 3, 3000, 1));
            Assert.AreEqual(WeatherKind.Snow, WeatherQuery.KindOf(0, 0.5, 1, 3, 3000, 1));
            Assert.AreEqual(WeatherKind.Blizzard, WeatherQuery.KindOf(0, 2, 1, 12, 300, 1));
            Assert.AreEqual(WeatherKind.Fog, WeatherQuery.KindOf(0, 0, 0, 1, 400, 0.3));
        }

        // A LocalWeather with the numbers the water's step reads (through the internal constructor's twin: a mean answer, re-made).
        private static LocalWeather Wx(WeatherQuery q, double temperature, double humidity, double wind, double rain) =>
            WeatherTestWeather.Make(temperature, humidity, wind, rain);

        private static bool FindWetWarm(out WeatherQuery q, out Vec3d up, out double t, out LocalWeather sea)
        {
            WeatherTape tape = WeatherFixture.Tape();
            q = new WeatherQuery(tape, 20261222, 12000.0);
            for (int i = 0; i < 20000; i++)
            {
                double z = 2.0 * ((i * 0.6180339887) % 1.0) - 1.0, az = (i * 2.39996323) % (2.0 * Math.PI);
                double r = Math.Sqrt(1.0 - z * z);
                up = new Vec3d(r * Math.Cos(az), z, r * Math.Sin(az));
                t = tape.FirstDay + (i % 40) / 1000.0;
                sea = q.Sample(WeatherPlace.Open(up, 0.0), t);
                if (sea.RainRate > 0.2 && sea.Temperature > 4.0 && sea.FreezingLevel < 2500.0)
                {
                    return true;
                }
            }

            up = default;
            t = 0;
            sea = default;
            return false;
        }
    }
}
