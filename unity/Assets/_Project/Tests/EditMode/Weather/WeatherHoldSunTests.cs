namespace Tarrock.Tests.EditMode
{
    using System;
    using System.IO;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using Tarrock.Weather;
    using Tarrock.WeatherHolds;
    using UnityEditor;
    using UnityEngine;

    /// <summary>
    /// The first office hold (the Noonlands' heart, its definition asset) on climate5's held tape and the
    /// prototype's terrain: the sun reaches the ground all over the heart (the clearing's foot is the
    /// cloud's base and it opens upward, so a sun 10 degrees off the zenith comes down its middle) out
    /// to the rim less the crescent the rim's cloud shades on the sun's side (reach - base x tan of the
    /// sun's zenith angle - 50 m); and that crescent is shaded. With its non-vacuity break (the same
    /// places under the model's storm). Skipped where the generated tape is missing.
    /// </summary>
    [TestFixture]
    public sealed class WeatherHoldSunTests
    {
        private const string HoldAsset = "Assets/_Project/Data/Weather/NoonHeartHold.asset";
        private const string HeldTape = "../tools/climate-vectors/tapes/climate5-held.tape";
        private const double R = GlobeProtoBootstrap.WalkedRadiusMain;

        private static GlobeWorld _world;

        [Test]
        public void TheSun_ReachesTheGround_AllOverTheHeart_AndTheRimShadesItsSunwardCrescent()
        {
            Arrange(true, out WeatherQuery q, out WeatherHoldSet set, out Vec3d centre, out Vec3d sun, out double t, out double reach, out double lit);
            int under = Transmissions(q, set, centre, sun, t, lit, out string report);
            Assert.AreEqual(0, under, "the sun's light through the cloud at ten places within " + lit.ToString("F0") + " m of the centre is at least 0.95:\n" + report);

            // 50 m inside the rim on the sun's side: the ray to the sun leaves the heart under the rim's
            // cloud at its base. (On the far side the ray runs back over the heart, clear.)
            Vec3d toward = (sun - centre * Vec3d.Dot(sun, centre)).Normalized();
            Vec3d sunward = GlobeGeodesy.Step(centre, toward, (reach - 50.0) / R).Normalized();
            Vec3d away = GlobeGeodesy.Step(centre, toward * -1.0, (reach - 50.0) / R).Normalized();
            double near = GlobeWeather.SunThroughAt(q, set, GlobeWeatherMaps.PlaceOf(_world.Atlas, sunward), sun, t, R);
            double far = GlobeWeather.SunThroughAt(q, set, GlobeWeatherMaps.PlaceOf(_world.Atlas, away), sun, t, R);
            var line = new System.Text.StringBuilder();
            foreach (double d in new[] { reach - 150.0, reach - 100.0, reach - 50.0, reach, reach + 50.0, reach + 100.0 })
            {
                Vec3d p = GlobeGeodesy.Step(centre, toward, d / R).Normalized();
                line.AppendFormat(System.Globalization.CultureInfo.InvariantCulture, "{0:F0} m sunward: {1:F3}; ", d, GlobeWeather.SunThroughAt(q, set, GlobeWeatherMaps.PlaceOf(_world.Atlas, p), sun, t, R));
            }

            UnityEngine.Debug.Log("[WeatherHoldSunTests] " + line + "far side " + (reach - 50.0).ToString("F0") + " m: " + far.ToString("F3"));
            // The clearing widens at 55 degrees above the base while the ray leans out at the sun's zenith
            // angle, so the rim's cloud the ray crosses is a thin wedge at the base: a penumbra, not a
            // full shadow (the far side is in full sun).
            Assert.Less(near, far - 0.03, "the rim's cloud shades the ground 50 m inside the rim on the sun's side: " + near.ToString("F3") + " against the far side's " + far.ToString("F3") + "; " + line);
        }

        /// <summary>Non-vacuity: without the hold the same places lie under the storm (the check would see a sun that does not get down).</summary>
        [Test]
        public void Break_WithoutTheHold_TheStormHidesTheSun()
        {
            Arrange(false, out WeatherQuery q, out WeatherHoldSet set, out Vec3d centre, out Vec3d sun, out double t, out _, out double lit);
            Assert.Greater(Transmissions(q, set, centre, sun, t, lit, out _), 5);
        }

        private static void Arrange(bool held, out WeatherQuery q, out WeatherHoldSet set, out Vec3d centre, out Vec3d sun, out double t, out double reach, out double lit)
        {
            string path = Path.GetFullPath(Path.Combine(Application.dataPath, "..", HeldTape));
            if (!File.Exists(path))
            {
                Assert.Ignore("no climate5 held tape at " + path + " (node tools/climate-vectors/tape.mjs --model climate5)");
            }

            var def = AssetDatabase.LoadAssetAtPath<WeatherHoldDefinition>(HoldAsset);
            Assert.IsNotNull(def, "the hold's definition asset");
            WeatherTape tape = WeatherTape.Load(path);
            _world = _world ?? GlobeWorld.Build(GlobeProtoBootstrap.DefaultSeed, R, 513);
            centre = GlobeHoldPlacement.Centre(_world.Atlas, def.RequestedCentre, R);
            WeatherHold hold = def.ToHold(centre);
            set = held ? new WeatherHoldSet(new[] { hold }, new[] { 1.0 }) : WeatherHoldSet.Empty;
            q = new WeatherQuery(tape, GlobeProtoBootstrap.DefaultSeed, R);
            t = tape.FirstDay + 1.0;
            sun = tape.Frame(tape.FrameIndexAt(t)).SubSolar;
            // The heart's reach: its narrowest zone (zones run widest first).
            reach = hold.Zones[hold.Zones.Count - 1].Reach;
            WeatherPlace at = GlobeWeatherMaps.PlaceOf(_world.Atlas, centre);
            double baseAbove = GlobeWeather.CloudBaseAbove(q.Sample(at, t), at.GroundHeight);
            double zenith = Math.Acos(Math.Min(1.0, Vec3d.Dot(sun, centre)));
            lit = reach - baseAbove * Math.Tan(zenith) - 50.0;
        }

        private static int Transmissions(WeatherQuery q, WeatherHoldSet set, Vec3d centre, Vec3d sun, double t, double lit, out string report)
        {
            GlobeWeatherMaps.Axes(centre, out Vec3d east, out Vec3d north);
            int under = 0;
            var text = new System.Text.StringBuilder();
            for (int i = 0; i < 10; i++)
            {
                double d = lit * i / 9.0, b = i * 2.399963229728653;
                Vec3d up = GlobeWeatherMaps.PlaceAt(centre, east, north, d * Math.Sin(b), d * Math.Cos(b), R);
                WeatherPlace place = GlobeWeatherMaps.PlaceOf(_world.Atlas, up);
                double through = GlobeWeather.SunThroughAt(q, set, place, sun, t, R);
                text.AppendFormat(System.Globalization.CultureInfo.InvariantCulture, "{0:F0} m: {1:F3}\n", d, through);
                under += through < 0.95 ? 1 : 0;
            }

            report = text.ToString();
            return under;
        }
    }
}
