namespace Tarrock.Editor
{
    using System;
    using System.Collections;
    using System.Collections.Generic;
    using System.Diagnostics;
    using System.Globalization;
    using System.IO;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using Tarrock.Weather;
    using UnityEngine;
    using Debug = UnityEngine.Debug;

    /// <summary>
    /// The weather run (GlobeCi.CaptureWeather): the tapes' sky against the game's, a scan of every
    /// tape at the hamlet for each kind of weather, the hamlet and the wood under each (with the
    /// query's inputs overridden, and labelled so, where no tape gives it there), a shower as six
    /// frames, overcast and rain at night by firelight, the far sky, calm and gale over the wood and
    /// the sea, the held sun's storm country, the two films' frames, and what each layer costs on the
    /// whole road. Parts by <c>$TARROCK_WEATHER_PARTS</c> (scan, shots, shower, night, far, wind,
    /// storm, films, measure, conservation; all by default).
    /// </summary>
    internal static partial class GlobeCaptureRun
    {
        private const string WeatherPartsVariable = "TARROCK_WEATHER_PARTS";

        private sealed class WeatherMoment
        {
            public int Tape;
            public double Day;
            public double Score = double.NegativeInfinity;
            public bool Found => !double.IsNegativeInfinity(Score);
        }

        /// <summary>Whether the comma-separated list names this part (whole names: "films" is not "orbitfilms").</summary>
        private static bool Part(string parts, string name) => Array.IndexOf(parts.Split(','), name) >= 0;

        private static IEnumerator RunWeather(GlobeProtoBootstrap b)
        {
            yield return Begin(b);
            if (_failures > 0)
            {
                yield break;
            }

            GlobeWeather wx = b.Weather;
            if (wx.TapeCount == 0)
            {
                Debug.LogError("[GlobeWeather] no tapes in " + wx.TapeDirectory + ": run node tools/climate-vectors/tape.mjs");
                _failures++;
                yield break;
            }

            string parts = Environment.GetEnvironmentVariable(WeatherPartsVariable);
            if (string.IsNullOrEmpty(parts))
            {
                parts = "scan,shots,shower,night,far,wind,storm,nightfire,puddles,cloudbelow,lowsun,hillcloud,grazing,core,orbit,films,orbitfilms,measure,conservation";
            }

            CultureInfo ci = CultureInfo.InvariantCulture;
            wx.Enabled = true;
            b.WaitForWeather = true;
            GlobeRoute route = b.Route;
            GlobePath road = route.Road;
            GlobePose hamletView = RoadPose(road, 40.0, 0.0);
            Vec3d hamlet = HamletPlace(road, 0.0, 0.0);
            Vec3d campfire = HamletPlace(road, GlobeHamletGenerator.CampfireAlong, GlobeHamletGenerator.CampfireLateral);
            GlobePose yardView = Looking(HamletPlace(road, GlobeHamletGenerator.CampfireAlong - 4.5, GlobeHamletGenerator.CampfireLateral - 2.0), campfire);
            GlobePose woodView = WoodNear(b, hamlet);
            Debug.Log(string.Format(ci, "[GlobeWeather] parts {0}; {1} tapes in {2}; the hamlet at lat {3:F3} lon {4:F3}; the road {5:F0} m from lat {6:F2} lon {7:F2} to lat {8:F2} lon {9:F2}",
                parts, wx.TapeCount, wx.TapeDirectory, GlobeGeodesy.LatitudeOf(hamlet) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(hamlet) / GlobeGeodesy.Degrees,
                road.Length * R, GlobeGeodesy.LatitudeOf(road.PointAt(0.0)) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(road.PointAt(0.0)) / GlobeGeodesy.Degrees,
                GlobeGeodesy.LatitudeOf(road.PointAt(road.Length)) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(road.PointAt(road.Length)) / GlobeGeodesy.Degrees));

            // ---- Each tape's sky against the game's: the sky set to the tape's stamps, the sun compared at every frame.
            for (int k = 0; k < wx.TapeCount; k++)
            {
                wx.SelectTape(k, b.Sky);
                WeatherTape tape = wx.Tape;
                Debug.Log(string.Format(ci, "[GlobeWeather] tape {0}: {1}; days {2:F3} to {3:F3}; sun against the sky query: largest {4:E2} deg over {5} frames",
                    wx.TapeName, tape.Model, tape.FirstDay, tape.LastDay, wx.SkyResidualMaxDegrees, tape.FrameCount));
            }

            // ---- What the query costs per call, at the hamlet.
            {
                wx.SelectTape(0, b.Sky);
                WeatherQuery q = wx.Query;
                WeatherPlace place = PlaceAt(b, hamlet);
                var watch = Stopwatch.StartNew();
                const int n = 4000;
                double sink = 0.0;
                for (int i = 0; i < n; i++)
                {
                    sink += q.Sample(place, wx.Tape.FirstDay + i * 0.0003).RainRate;
                }

                double sampleUs = watch.Elapsed.TotalMilliseconds * 1000.0 / n;
                watch.Restart();
                for (int i = 0; i < n; i++)
                {
                    sink += q.Mean(place, wx.Tape.FirstDay + i * 0.0003).RainRate;
                }

                double meanUs = watch.Elapsed.TotalMilliseconds * 1000.0 / n;
                watch.Restart();
                for (int i = 0; i < 100; i++)
                {
                    sink += q.At(place, wx.Tape.FirstDay + 1.0 + i * 0.003).GroundWater;
                }

                double atUs = watch.Elapsed.TotalMilliseconds * 1000.0 / 100;
                Debug.Log(string.Format(ci, "[GlobeWeather] QUERY COST: Sample {0:F2} us, Mean {1:F2} us, At (with the ground's 48 h of water) {2:F0} us per call ({3:G3}); a frame makes 1 At and 2 Samples (the sun's and the moon's light through the cloud) on the main thread; a map bake makes {4} Means off it (the seeded field is drawn on the GPU from the query's waves)",
                    sampleUs, meanUs, atUs, sink, GlobeWeatherMaps.MapSize * GlobeWeatherMaps.MapSize));
            }

            if (Part(parts, "conservation"))
            {
                LogConservation(b);
            }

            // ---- The scan: every tape at the hamlet every 10 game minutes.
            var found = new Dictionary<string, WeatherMoment>();
            foreach (string kind in new[] { "clear", "broken", "overcast", "light-rain", "heavy-rain", "after-rain", "fog", "snow", "night-overcast", "night-rain", "calm", "gale" })
            {
                found[kind] = new WeatherMoment();
            }

            var shower = new WeatherMoment();
            double showerStart = 0.0, showerEnd = 0.0;
            if (Part(parts, "scan") || Part(parts, "shots") || Part(parts, "films"))
            {
                for (int k = 0; k < wx.TapeCount; k++)
                {
                    wx.SelectTape(k, b.Sky);
                    ScanTape(b, k, hamlet, found, shower, ref showerStart, ref showerEnd);
                    yield return null;
                }

                foreach (KeyValuePair<string, WeatherMoment> e in found)
                {
                    Debug.Log(string.Format(ci, "[GlobeWeather] SCAN {0}: {1}", e.Key, e.Value.Found
                        ? string.Format(ci, "tape {0} day {1:F4} (score {2:F2})", Path.GetFileNameWithoutExtension(TapeNameOf(wx, e.Value.Tape)), e.Value.Day, e.Value.Score)
                        : "not given by any tape at the hamlet"));
                }

                Debug.Log(string.Format(ci, "[GlobeWeather] SCAN shower at the hamlet: {0}", shower.Found
                    ? string.Format(ci, "tape {0} from day {1:F4} to {2:F4} ({3:F0} game minutes)", TapeNameOf(wx, shower.Tape), showerStart, showerEnd, (showerEnd - showerStart) * 1440.0)
                    : "none found"));
            }

            Camera cam = b.ActiveCamera;
            float fov = cam.fieldOfView;
            if (Part(parts, "shots"))
            {
                int n = 1;
                foreach (string kind in new[] { "clear", "broken", "overcast", "light-rain", "heavy-rain", "after-rain", "fog", "snow" })
                {
                    yield return WeatherShots(b, found[kind], kind, string.Format(ci, "w{0:00}-{1}", n++, kind), hamletView, woodView);
                }
            }

            if (Part(parts, "shower") && shower.Found)
            {
                Use(b, shower.Tape, showerStart);
                for (int i = 0; i < 6; i++)
                {
                    double t = showerStart - 0.35 * (showerEnd - showerStart) + i / 5.0 * 1.7 * (showerEnd - showerStart);
                    wx.LoadSky(b.Sky, t, false);
                    b.SetEyeView(true);
                    yield return Settle(b, hamletView);
                    b.SetPitch(4f);
                    yield return Shoot(b, string.Format(ci, "w20-shower-{0}", i + 1), true);
                }

                b.SetEyeView(false);
            }

            if (Part(parts, "night"))
            {
                foreach (string kind in new[] { "night-overcast", "night-rain" })
                {
                    WeatherMoment m = found[kind];
                    if (!m.Found)
                    {
                        // The turning tape's first night at the hamlet, the inputs overridden (labelled).
                        m = NightAt(b, hamlet);
                        Use(b, m.Tape, m.Day);
                        Override(b, kind == "night-rain" ? "rain" : "overcast");
                    }
                    else
                    {
                        Use(b, m.Tape, m.Day);
                    }

                    b.SetEyeView(true);
                    yield return Settle(b, yardView);
                    b.SetPitch(-6f);
                    yield return Shoot(b, "w30-" + kind + "-firelight", true);
                    b.SetEyeView(false);
                    b.Weather.Override(null, null);
                }
            }

            if (Part(parts, "far"))
            {
                yield return FarSkyShots(b, hamlet, hamletView);
            }

            if (Part(parts, "wind"))
            {
                // At the water's edge, looking out to sea.
                GlobePose seaOut = b.World.Field.Spawn.Turned(Math.PI);
                Vec3d shore = GlobeGeodesy.Step(seaOut.Position, seaOut.Heading, 27.0 / R).Normalized();
                var seaView = new GlobePose(shore, GlobeGeodesy.Tangentize(seaOut.Heading, shore));
                foreach (string kind in new[] { "calm", "gale" })
                {
                    WeatherMoment m = found[kind];
                    bool overridden = !m.Found || (kind == "gale" && GaleSpeed(b, m) < 15.0);
                    if (!m.Found)
                    {
                        m = found["broken"].Found ? found["broken"] : new WeatherMoment { Tape = 0, Day = b.Weather.Tape.FirstDay, Score = 0 };
                    }

                    Use(b, m.Tape, m.Day);
                    if (overridden)
                    {
                        Override(b, kind);
                    }

                    b.SetEyeView(true);
                    yield return Settle(b, woodView);
                    b.SetPitch(2f);
                    yield return Shoot(b, "w40-wind-" + kind + "-wood", true);
                    yield return Settle(b, seaView);
                    b.SetPitch(-9f);
                    yield return Shoot(b, "w41-wind-" + kind + "-sea", true);
                    b.SetEyeView(false);
                    b.Weather.Override(null, null);
                }
            }

            if (Part(parts, "storm"))
            {
                yield return StormCountry(b);
            }

            if (Part(parts, "nightfire"))
            {
                yield return NightFire(b, road, campfire, yardView);
            }

            if (Part(parts, "puddles"))
            {
                // Puddles at 2 and 5 mm of ground water, while it rains (rings) and after it.
                b.SetEyeView(true);
                foreach (string when in new[] { "raining", "after-rain" })
                {
                    WeatherMoment m = when == "raining" ? found["heavy-rain"] : (found["after-rain"].Found ? found["after-rain"] : found["heavy-rain"]);
                    Use(b, m.Tape, m.Day);
                    if (when == "raining")
                    {
                        Override(b, "heavy-rain");
                    }

                    foreach (double mm in new[] { 2.0, 5.0 })
                    {
                        wx.GroundWaterOverride = mm;
                        yield return Settle(b, hamletView);
                        b.SetPitch(-24f);
                        yield return Shoot(b, string.Format(ci, "w70-puddles-{0:F0}mm-{1}", mm, when), true);
                    }

                    wx.Override(null, null);
                }

                wx.GroundWaterOverride = null;
                b.SetEyeView(false);
            }

            if (Part(parts, "grazing"))
            {
                // A far bank of broken cloud at grazing angles: the view raised 1, 5 and 12 degrees.
                wx.SelectTape(0, b.Sky);
                Use(b, 0, wx.Tape.FirstDay + 0.3);
                HoldCloud(b, 0.6, 0.0);
                b.SetEyeView(true);
                foreach (float pitch in new[] { 1f, 5f, 12f })
                {
                    yield return Settle(b, hamletView);
                    b.SetPitch(pitch);
                    yield return Shoot(b, string.Format(ci, "w74-grazing-cloud-bank-{0:F0}deg", pitch), true);
                }

                wx.Override(null, null);
                b.SetPitch(0f);
                b.SetEyeView(false);
            }

            if (Part(parts, "core"))
            {
                // An overcast with a raining core overhead: heavy rain held, looking up and level.
                wx.SelectTape(0, b.Sky);
                Use(b, 0, wx.Tape.FirstDay + 0.3);
                Override(b, "heavy-rain");
                b.SetEyeView(true);
                yield return Settle(b, hamletView);
                b.SetSkyPitch(60f);
                yield return Shoot(b, "w75-raining-core-overhead", true);
                b.SetPitch(3f);
                yield return Shoot(b, "w75-raining-core-level", true);
                HoldCloud(b, 0.98, 0.0);
                b.SetSkyPitch(60f);
                yield return Shoot(b, "w76-overcast-overhead", true);
                wx.Override(null, null);
                b.SetPitch(0f);
                b.SetEyeView(false);
            }

            if (Part(parts, "orbit"))
            {
                yield return OrbitStills(b);
            }

            if (Part(parts, "orbitfilms"))
            {
                yield return OrbitFilms(b);
            }

            if (Part(parts, "hold"))
            {
                yield return HoldRound(b);
            }

            if (Part(parts, "holdcost"))
            {
                yield return HoldCost(b);
            }

            if (Part(parts, "gputimer"))
            {
                yield return GpuTimerCases(b, road);
            }

            if (Part(parts, "gpuprobe"))
            {
                b.SetEyeView(true);
                yield return Settle(b, hamletView);
                yield return GpuProbe(b);
                b.SetEyeView(false);
            }

            if (Part(parts, "roadcost"))
            {
                // Where the weather's time goes on the road: each piece on and off in alternated blocks, medians.
                GlobeWeather w = b.Weather;
                int held = Math.Max(0, TapeNamed(b, "climate5-held"));
                Use(b, held, w.Tape.FirstDay + 0.25);
                b.Sky.Rate = ClockRate.Paused;
                b.WaitForWeather = false;
                GlobeWeatherLayers all = w.Layers;
                var pieces = new (string Name, Action<bool> Set)[]
                {
                    ("WEATHER", off => w.Enabled = !off),
                    ("layer CLOUD", off => w.Layers = off ? all & ~GlobeWeatherLayers.Cloud : all),
                    ("layer GROUND", off => w.Layers = off ? all & ~GlobeWeatherLayers.Ground : all),
                    ("layer WIND", off => w.Layers = off ? all & ~GlobeWeatherLayers.Wind : all),
                    ("CLOUDSKIP", off => w.CloudSkip = !off),
                    ("FAROVERCAST", off => w.FarOvercastOff = off),
                    ("SIDEWAYS", off => w.SideSkylightOff = off),
                    ("FRONTVEIL", off => w.ShaftsOff = off),
                };
                foreach (string kind in new[] { "clear-at-reference-haze", "heavy-rain" })
                {
                    Override(b, kind);
                    b.SetEyeView(false);
                    b.Teleport(RoadPose(road, road.Length * R * 0.5, 0.0));
                    yield return null;
                    var frame = new Stopwatch();
                    foreach (var piece in pieces)
                    {
                        var deltas = new List<double>();
                        for (int round = 0; round < 3; round++)
                        {
                            var onMs = new List<double>();
                            var offMs = new List<double>();
                            for (int block = 0; block < 12; block++)
                            {
                                bool isOff = (block & 1) == 1;
                                piece.Set(isOff);
                                for (int i = 0; i < 24; i++)
                                {
                                    double ms = TimedFrame(b, 1f / 60f, frame);
                                    if (i >= 4)
                                    {
                                        (isOff ? offMs : onMs).Add(ms);
                                    }

                                    if ((i & 7) == 0)
                                    {
                                        yield return null;
                                    }
                                }
                            }

                            piece.Set(false);
                            onMs.Sort();
                            offMs.Sort();
                            deltas.Add(onMs[onMs.Count / 2] - offMs[offMs.Count / 2]);
                        }

                        string load = File.Exists("/proc/loadavg") ? File.ReadAllText("/proc/loadavg").Trim() : "?";
                        Debug.Log(string.Format(ci, "[GlobeWeather] ROADCOST {0} {1}: +{2:F2} / +{3:F2} / +{4:F2} ms (medians of alternated blocks); load average {5}",
                            kind, piece.Name, deltas[0], deltas[1], deltas[2], load));
                    }
                }

                w.Override(null, null);
                w.Layers = all;
                b.WaitForWeather = true;
                b.Sky.Rate = ClockRate.X1;
            }

            if (Part(parts, "cloudskip"))
            {
                // The cloud's skips must not change the look: three cloudy cases, the same camera and clock,
                // with the skips on and off.
                GlobeWeather w = b.Weather;
                int held = Math.Max(0, TapeNamed(b, "climate5-held"));
                Use(b, held, w.Tape.FirstDay + 0.25);
                b.Sky.Rate = ClockRate.Paused;
                b.SetEyeView(true);
                foreach (string kind in new[] { "broken", "overcast", "heavy-rain" })
                {
                    Override(b, kind);
                    // (On, off, and on again: the last against the first is the frames' own noise, the march's
                    // jitter, which the difference against off is to be read beside.)
                    int n = 0;
                    foreach (bool skip in new[] { true, false, true })
                    {
                        w.CloudSkip = skip;
                        yield return Settle(b, hamletView);
                        b.SetPitch(12f);
                        yield return Shoot(b, "k-" + kind + (skip ? (n == 0 ? "-skips-on" : "-skips-on-again") : "-skips-off"), false, 24);
                        n++;
                    }
                }

                w.CloudSkip = true;
                w.Override(null, null);
                b.Sky.Rate = ClockRate.X1;
                b.SetEyeView(false);
            }

            if (Part(parts, "holdcompare"))
            {
                yield return HoldCompare(b);
            }

            if (Part(parts, "shafts"))
            {
                yield return ShaftStills(b);
            }

            if (Part(parts, "c5") || Part(parts, "c5orbit") || Part(parts, "c5films") || Part(parts, "c5currents") || Part(parts, "c5ground") || Part(parts, "c5shores") || Part(parts, "c5ice"))
            {
                yield return Climate5Round(b, parts, route);
            }

            if (Part(parts, "gcm") || Part(parts, "gcmorbit") || Part(parts, "gcmfilms") || Part(parts, "gcmground") || Part(parts, "gcmdaylight"))
            {
                yield return GcmRound(b, parts, route, hamletView, hamlet);
            }

            if (Part(parts, "taa"))
            {
                yield return CloudAccumulation(b, hamletView);
            }

            if (Part(parts, "cloudbelow"))
            {
                wx.SelectTape(0, b.Sky);
                Use(b, 0, wx.Tape.FirstDay + 0.3);
                b.SetEyeView(true);
                foreach (double cover in new[] { 0.2, 0.5, 0.8 })
                {
                    HoldCloud(b, cover, 0.0);
                    yield return Settle(b, hamletView);
                    b.SetSkyPitch(55f);
                    yield return Shoot(b, string.Format(ci, "w71-cloud-from-below-{0:F0}pc", cover * 100.0), true);
                }

                b.Weather.Override(null, null);
                b.SetPitch(0f);
                b.SetEyeView(false);
            }

            if (Part(parts, "lowsun"))
            {
                yield return LowSun(b, hamlet);
            }

            if (Part(parts, "hillcloud"))
            {
                wx.SelectTape(0, b.Sky);
                Use(b, 0, wx.Tape.FirstDay + 0.3);
                HoldCloud(b, 0.85, 0.90);
                GlobeTerrainField field = b.World.Field;
                Vec3d peak = field.PeakPlace(0);
                Vec3d from = ClearSight(b.World.Atlas, field.Spawn.Position, peak);
                b.SetEyeView(true);
                yield return Settle(b, new GlobePose(from, GlobeGeodesy.Towards(from, peak)));
                b.SetPitch(4f);
                yield return Shoot(b, "w72-far-hill-into-cloud", true);
                b.Weather.Override(null, null);
                b.SetEyeView(false);
            }

            if (Part(parts, "films"))
            {
                yield return Films(b, shower, showerStart, showerEnd, hamletView, route);
            }

            if (Part(parts, "measure"))
            {
                yield return WeatherMeasure(b, road, found);
            }

            if (Part(parts, "pairs"))
            {
                yield return WeatherPairs(b, road, null, false);
            }

            if (Part(parts, "costsnow"))
            {
                yield return SnowCost(b, road);
            }

            if (Part(parts, "pairs5"))
            {
                // climate5-held with the ground layer, its sea ice left out (what the ice costs against "pairs").
                b.Weather.SeaIceOff = true;
                yield return WeatherPairs(b, road, "climate5-held", false);
                b.Weather.SeaIceOff = false;
            }

            if (Part(parts, "pairs3"))
            {
                // The same pairs on the tape round 5 measured on (climate3-held), and on climate5-held without the ground layer (its lying snow, wet ground and sea ice).
                yield return WeatherPairs(b, road, "climate3-held", false);
                yield return WeatherPairs(b, road, "climate5-held", true);
            }

            if (Part(parts, "probe"))
            {
                yield return CloudProbe(b, road);
            }

            b.WaitForWeather = false;
        }

        /// <summary>From the road at the hamlet, the bearing with the most trees 40 to 220 m off (a wood in the same weather as the hamlet).</summary>
        private static GlobePose WoodNear(GlobeProtoBootstrap b, Vec3d hamlet)
        {
            var places = new List<Vec3d>();
            foreach (GlobePlacement p in b.Layout.Placements)
            {
                if ((p.Asset == GlobeAsset.TreeBroadleaf || p.Asset == GlobeAsset.TreeBroadleafB || p.Asset == GlobeAsset.TreeConifer) && GlobeGeodesy.Angle(p.Place, hamlet) * R < 260.0)
                {
                    places.Add(p.Place);
                }
            }

            double best = -1.0, bestBearing = 0.0;
            for (int k = 0; k < 72; k++)
            {
                double bearing = k * 5.0 * GlobeGeodesy.Degrees;
                Vec3d dir = GlobeGeodesy.BearingVector(hamlet, bearing);
                int n = 0;
                foreach (Vec3d p in places)
                {
                    Vec3d off = (p - hamlet) * R;
                    double along = Vec3d.Dot(off, dir), side = (off - dir * along).Length;
                    if (along > 40.0 && along < 220.0 && side < 0.18 * along)
                    {
                        n++;
                    }
                }

                if (n > best)
                {
                    best = n;
                    bestBearing = bearing;
                }
            }

            Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeWeather] the wood by the hamlet: {0} trees 40 to 220 m off at bearing {1:F0} deg", best, bestBearing / GlobeGeodesy.Degrees));
            // Stand 30 m toward it, so the wood fills the view.
            Vec3d toward = GlobeGeodesy.BearingVector(hamlet, bestBearing);
            Vec3d at = GlobeGeodesy.Step(hamlet, toward, 30.0 / R).Normalized();
            return new GlobePose(at, GlobeGeodesy.BearingVector(at, bestBearing));
        }

        /// <summary>Hold the cloud at a share of the sky (its water to match: the query's cfW of 0.2 mm), optionally the humidity (a low base).</summary>
        private static void HoldCloud(GlobeProtoBootstrap b, double cover, double humidity)
        {
            var v = new List<KeyValuePair<WeatherField, double>>
            {
                new KeyValuePair<WeatherField, double>(WeatherField.CloudFraction, cover),
                new KeyValuePair<WeatherField, double>(WeatherField.CloudWater, -0.2 * Math.Log(1.0 - cover)),
                new KeyValuePair<WeatherField, double>(WeatherField.Rain, 0.0),
                new KeyValuePair<WeatherField, double>(WeatherField.Snow, 0.0),
            };
            if (humidity > 0.0)
            {
                v.Add(new KeyValuePair<WeatherField, double>(WeatherField.Humidity, humidity));
            }

            b.Weather.Override(v, string.Format(CultureInfo.InvariantCulture, "cloud {0:P0}{1}", cover, humidity > 0.0 ? string.Format(CultureInfo.InvariantCulture, ", humidity {0:P0}", humidity) : string.Empty));
        }

        /// <summary>A moonless night at the hamlet (the tapes hold the moon bound, below the hamlet's horizon), from 5, 30 and 150 m of the campfire, clear and overcast; the share of the 5 m frame that clips is logged.</summary>
        private static IEnumerator NightFire(GlobeProtoBootstrap b, GlobePath road, Vec3d campfire, GlobePose yardView)
        {
            WeatherMoment night = NightAt(b, HamletPlace(road, 0.0, 0.0));
            Vec3d away = GlobeGeodesy.Towards(campfire, yardView.Position);
            foreach (string sky in new[] { "clear", "overcast" })
            {
                Use(b, night.Tape, night.Day + 0.05);
                Override(b, sky);
                b.SetEyeView(true);
                foreach (double d in new[] { 5.0, 30.0, 150.0 })
                {
                    Vec3d at = GlobeGeodesy.Step(campfire, away, d / R).Normalized();
                    yield return Settle(b, new GlobePose(at, GlobeGeodesy.Towards(at, campfire)));
                    b.SetPitch(d < 10.0 ? -8f : -1f);
                    for (int i = 0; i < 30; i++)
                    {
                        b.Frame(0.1f);
                    }

                    string name = string.Format(CultureInfo.InvariantCulture, "w80-new-moon-campfire-{0:F0}m-{1}", d, sky);
                    yield return Shoot(b, name, true);
                    Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeWeather] NIGHT {0}: adapted to {1:G3} lux, fire {2:P0} of the sky's, exposure {3:G4}", name, b.AdaptLux, b.FireEyeShare, b.LinearExposure));
                }

                b.Weather.Override(null, null);
                b.SetEyeView(false);
            }

            // The fireless night, for the exposure 150 m off.
            Use(b, night.Tape, night.Day + 0.05);
            Override(b, "clear");
            b.Fire.On = false;
            yield return Settle(b, new GlobePose(GlobeGeodesy.Step(campfire, away, 150.0 / R).Normalized(), away));
            for (int i = 0; i < 30; i++)
            {
                b.Frame(0.1f);
            }

            Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeWeather] NIGHT fireless at 150 m: adapted to {0:G3} lux, exposure {1:G4}", b.AdaptLux, b.LinearExposure));
            b.Fire.On = true;
            b.Weather.Override(null, null);
        }

        /// <summary>A low sun (about 6 degrees) through broken cloud, looking toward it.</summary>
        private static IEnumerator LowSun(GlobeProtoBootstrap b, Vec3d hamlet)
        {
            GlobeWeather wx = b.Weather;
            var gp = GlobePlace.FromDirection(hamlet);
            for (int k = 0; k < wx.TapeCount; k++)
            {
                wx.SelectTape(k, b.Sky);
                if (!wx.TapeName.EndsWith("-turning", StringComparison.Ordinal))
                {
                    continue;
                }

                WeatherTape tape = wx.Tape;
                for (double t = tape.FirstDay; t < tape.LastDay; t += 1.0 / 1440.0)
                {
                    SkyAnswer a = SkyQuery.At(b.Sky.Definition, b.Sky.Stamps, gp, t);
                    if (a.SunAltitude > 5.5 * GlobeGeodesy.Degrees && a.SunAltitude < 7.0 * GlobeGeodesy.Degrees)
                    {
                        Use(b, k, t);
                        HoldCloud(b, 0.5, 0.0);
                        Vec3d toSun = GlobeGeodesy.Tangentize(a.SunDirection, hamlet);
                        b.SetEyeView(true);
                        yield return Settle(b, new GlobePose(hamlet, toSun));
                        b.SetPitch(5f);
                        yield return Shoot(b, "w73-low-sun-through-broken-cloud", true);
                        b.SetEyeView(false);
                        b.Weather.Override(null, null);
                        yield break;
                    }
                }
            }
        }

        private static string TapeNameOf(GlobeWeather wx, int index)
        {
            int was = wx.TapeIndex;
            wx.SelectTape(index, null);
            string name = wx.TapeName;
            wx.SelectTape(was, null);
            return name;
        }

        private static WeatherPlace PlaceAt(GlobeProtoBootstrap b, Vec3d at)
        {
            double h = b.World.Atlas.HeightAt(at);
            return new WeatherPlace(at, h, h < 0.0, 0.0, h < 0.0 ? 0.0002 : 0.1);
        }

        /// <summary>Play tape <paramref name="tape"/> at <paramref name="day"/>, the clock following it and the sky set to the tape's.</summary>
        private static void Use(GlobeProtoBootstrap b, int tape, double day)
        {
            GlobeWeather wx = b.Weather;
            if (wx.TapeIndex != tape)
            {
                wx.SelectTape(tape, b.Sky);
            }

            wx.SetFollowClock(true, b.Sky);
            wx.LoadSky(b.Sky, day, false);
        }

        /// <summary>Hold the query's inputs at a stated weather (the readout labels it).</summary>
        private static void Override(GlobeProtoBootstrap b, string kind)
        {
            var v = new List<KeyValuePair<WeatherField, double>>();
            void Set(WeatherField f, double x) => v.Add(new KeyValuePair<WeatherField, double>(f, x));
            switch (kind)
            {
                case "heavy-rain":
                    Set(WeatherField.CloudFraction, 0.99);
                    Set(WeatherField.CloudWater, 0.8);
                    Set(WeatherField.Rain, 7.0);
                    Set(WeatherField.Snow, 0.0);
                    Set(WeatherField.Humidity, 0.97);
                    break;
                case "rain":
                case "light-rain":
                    Set(WeatherField.CloudFraction, 0.95);
                    Set(WeatherField.CloudWater, 0.45);
                    Set(WeatherField.Rain, 1.2);
                    Set(WeatherField.Snow, 0.0);
                    Set(WeatherField.Humidity, 0.93);
                    break;
                case "overcast":
                    Set(WeatherField.CloudFraction, 0.99);
                    Set(WeatherField.CloudWater, 0.5);
                    Set(WeatherField.Rain, 0.0);
                    Set(WeatherField.Snow, 0.0);
                    break;
                case "broken":
                    Set(WeatherField.CloudFraction, 0.5);
                    Set(WeatherField.CloudWater, 0.14);
                    Set(WeatherField.Rain, 0.0);
                    Set(WeatherField.Snow, 0.0);
                    break;
                case "clear":
                    Set(WeatherField.CloudFraction, 0.03);
                    Set(WeatherField.CloudWater, 0.006);
                    Set(WeatherField.Rain, 0.0);
                    Set(WeatherField.Snow, 0.0);
                    Set(WeatherField.Humidity, 0.5);
                    break;
                case "clear-at-reference-haze":
                    // The clear day for the cost rides: the humidity at which the weather's haze
                    // equals the haze with the weather off (GlobeWeather.HazeFactor = 1 at 60%), so
                    // the ride sees as far as the weather-off ride does and the difference is the
                    // weather's own cost (at 50% the air is clearer, more of the world is in view,
                    // and that drawing was counted against the weather).
                    Set(WeatherField.CloudFraction, 0.03);
                    Set(WeatherField.CloudWater, 0.006);
                    Set(WeatherField.Rain, 0.0);
                    Set(WeatherField.Snow, 0.0);
                    Set(WeatherField.Humidity, 0.6);
                    break;
                case "fog":
                    Set(WeatherField.Humidity, 1.0);
                    Set(WeatherField.WindEast, 0.6);
                    Set(WeatherField.WindNorth, 0.3);
                    Set(WeatherField.CloudFraction, 0.4);
                    Set(WeatherField.CloudWater, 0.1);
                    Set(WeatherField.Rain, 0.0);
                    Set(WeatherField.Snow, 0.0);
                    break;
                case "snow":
                    Set(WeatherField.TempSeaLevel, -4.0);
                    Set(WeatherField.CloudFraction, 0.97);
                    Set(WeatherField.CloudWater, 0.35);
                    Set(WeatherField.Rain, 0.0);
                    Set(WeatherField.Snow, 1.5);
                    Set(WeatherField.SnowDepth, 60.0);
                    Set(WeatherField.Humidity, 0.92);
                    Set(WeatherField.WindEast, 3.0);
                    Set(WeatherField.WindNorth, 1.0);
                    break;
                case "after-rain":
                    // Rain until the instant, then clearing: not expressible as held inputs; the ground's water is the tape's.
                    Set(WeatherField.CloudFraction, 0.45);
                    Set(WeatherField.CloudWater, 0.12);
                    Set(WeatherField.Rain, 0.0);
                    break;
                case "calm":
                    Set(WeatherField.WindEast, 0.2);
                    Set(WeatherField.WindNorth, 0.1);
                    break;
                case "gale":
                    Set(WeatherField.WindEast, 17.0);
                    Set(WeatherField.WindNorth, 6.0);
                    Set(WeatherField.CloudFraction, 0.6);
                    Set(WeatherField.CloudWater, 0.2);
                    Set(WeatherField.Humidity, 0.7);
                    break;
            }

            b.Weather.Override(v, kind);
        }

        private static void ScanTape(GlobeProtoBootstrap b, int k, Vec3d hamlet, Dictionary<string, WeatherMoment> found, WeatherMoment shower, ref double showerStart, ref double showerEnd)
        {
            GlobeWeather wx = b.Weather;
            WeatherTape tape = wx.Tape;
            WeatherQuery q = wx.Query;
            WeatherPlace place = PlaceAt(b, hamlet);
            SkyDefinition def = b.Sky.Definition;
            ReleaseStamps stamps = b.Sky.Stamps;
            var gp = GlobePlace.FromDirection(hamlet);
            double step = 2.0 / 1440.0;
            var counts = new Dictionary<WeatherKind, int>();
            double wetSince = double.NaN, lastRain = double.NegativeInfinity, windMax = 0.0, windMin = double.MaxValue;
            for (double t = tape.FirstDay + 2.0 / 24.0; t <= tape.LastDay; t += step)
            {
                LocalWeather w = q.Sample(place, t);
                counts[w.Kind] = counts.TryGetValue(w.Kind, out int c) ? c + 1 : 1;
                double sun = SkyQuery.At(def, stamps, gp, t).SunAltitude / GlobeGeodesy.Degrees;
                bool day = sun > 8.0, night = sun < -12.0;
                double rate = w.RainRate + w.SnowRate;
                windMax = Math.Max(windMax, w.WindSpeed);
                windMin = Math.Min(windMin, w.WindSpeed);
                double daylight = day ? 1.0 : 0.0;
                if (day)
                {
                    Better(found["clear"], k, t, w.SkyCover < 0.2 && rate == 0.0 && w.Visibility > 5000.0 && SkyRound(q, b, hamlet, t) < 0.25 ? 1.0 - w.SkyCover : double.NaN);
                    Better(found["broken"], k, t, w.SkyCover > 0.35 && w.SkyCover < 0.75 && rate == 0.0 ? 1.0 - Math.Abs(w.SkyCover - 0.55) : double.NaN);
                    Better(found["overcast"], k, t, w.SkyCover > 0.88 && rate < 0.02 ? w.SkyCover + 0.01 * w.OpticalDepth : double.NaN);
                    Better(found["light-rain"], k, t, w.RainRate >= 0.3 && w.RainRate < 2.5 && w.SnowRate == 0.0 ? 2.0 - Math.Abs(w.RainRate - 1.0) : double.NaN);
                    Better(found["heavy-rain"], k, t, w.RainRate >= 4.0 ? w.RainRate : double.NaN);
                    Better(found["fog"], k, t, w.Visibility < 1000.0 ? 1000.0 - w.Visibility : double.NaN);
                    Better(found["snow"], k, t, w.SnowRate > 0.1 && w.SnowDepth > 5.0 ? w.SnowRate + 0.01 * w.SnowDepth : double.NaN);
                    Better(found["calm"], k, t, w.WindSpeed < 1.5 && rate == 0.0 ? 2.0 - w.WindSpeed : double.NaN);
                    Better(found["gale"], k, t, rate < 0.5 ? w.WindSpeed : double.NaN);
                }

                if (night)
                {
                    Better(found["night-overcast"], k, t, w.SkyCover > 0.85 && rate < 0.05 ? w.SkyCover : double.NaN);
                    Better(found["night-rain"], k, t, w.RainRate >= 0.5 ? Math.Min(w.RainRate, 4.0) : double.NaN);
                }

                if (rate > 0.05)
                {
                    // A shower counts only if the 20 game minutes before it were dry.
                    if (double.IsNaN(wetSince) && t - lastRain < 20.0 / 1440.0)
                    {
                        wetSince = double.NegativeInfinity;
                    }

                    lastRain = t;
                    if (double.IsNaN(wetSince))
                    {
                        wetSince = t;
                    }
                }
                else if (!double.IsNaN(wetSince))
                {
                    // A shower just ended: wet for at least 10 and at most 180 game minutes, dry before it.
                    double dur = t - wetSince;
                    bool dryAfter = true;
                    for (double u = t; u < t + 20.0 / 1440.0 && dryAfter; u += step)
                    {
                        LocalWeather wu = q.Sample(place, u);
                        dryAfter = wu.RainRate + wu.SnowRate <= 0.05;
                    }

                    if (day && dryAfter && !double.IsInfinity(wetSince) && dur >= 10.0 / 1440.0 && dur <= 180.0 / 1440.0)
                    {
                        double peak = 0.0;
                        for (double u = wetSince; u < t; u += step)
                        {
                            peak = Math.Max(peak, q.Sample(place, u).RainRate);
                        }

                        double score = peak - Math.Abs(dur * 1440.0 - 60.0) * 0.01;
                        if (score > shower.Score)
                        {
                            shower.Score = score;
                            shower.Tape = k;
                            shower.Day = wetSince;
                            showerStart = wetSince;
                            showerEnd = t;
                        }
                    }

                    wetSince = double.NaN;
                }

                // After rain: dry for 30 to 120 game minutes after rain, the ground still wet, the sky opening.
                double since = t - lastRain;
                if (day && rate == 0.0 && since > 30.0 / 1440.0 && since < 120.0 / 1440.0 && w.SkyCover < 0.8 && Math.Abs((t - tape.FirstDay) * 1440.0 % 10.0) < 2.5)
                {
                    LocalWeather full = q.At(place, t);
                    Better(found["after-rain"], k, t, full.GroundWater > 0.4 ? full.GroundWater + (0.8 - w.SkyCover) : double.NaN);
                }
            }

            var text = new System.Text.StringBuilder();
            foreach (KeyValuePair<WeatherKind, int> e in counts)
            {
                text.AppendFormat(CultureInfo.InvariantCulture, "{0} {1:P0}  ", e.Key, (double)e.Value / Math.Max(1, (tape.LastDay - tape.FirstDay - 2.0 / 24.0) / step));
            }

            Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeWeather] SCAN {0} at the hamlet, every 2 game minutes: {1}; wind {2:F1} to {3:F1} m/s", wx.TapeName, text, windMin, windMax));
        }

        /// <summary>The mean clouded share of the sky at eight places 6 km round (what the view's sky shows).</summary>
        private static double SkyRound(WeatherQuery q, GlobeProtoBootstrap b, Vec3d at, double t)
        {
            GlobeWeatherMaps.Axes(at, out Vec3d e, out Vec3d n);
            double sum = 0.0;
            for (int k = 0; k < 8; k++)
            {
                double a = k * Math.PI / 4.0;
                sum += q.Mean(PlaceAt(b, GlobeWeatherMaps.PlaceAt(at, e, n, 6000.0 * Math.Sin(a), 6000.0 * Math.Cos(a), R)), t).SkyCover;
            }

            return sum / 8.0;
        }

        private static void Better(WeatherMoment m, int tape, double t, double score)
        {
            if (!double.IsNaN(score) && score > m.Score)
            {
                m.Score = score;
                m.Tape = tape;
                m.Day = t;
            }
        }

        private static double GaleSpeed(GlobeProtoBootstrap b, WeatherMoment m)
        {
            GlobeWeather wx = b.Weather;
            int was = wx.TapeIndex;
            wx.SelectTape(m.Tape, null);
            double s = wx.Query.Sample(PlaceAt(b, HamletPlace(b.Route.Road, 0.0, 0.0)), m.Day).WindSpeed;
            wx.SelectTape(was, null);
            return s;
        }

        /// <summary>The turning tape's first instant with the sun well down at the hamlet (for the night frames when no tape gives them).</summary>
        private static WeatherMoment NightAt(GlobeProtoBootstrap b, Vec3d hamlet)
        {
            GlobeWeather wx = b.Weather;
            for (int k = 0; k < wx.TapeCount; k++)
            {
                wx.SelectTape(k, b.Sky);
                if (!wx.TapeName.EndsWith("-turning", StringComparison.Ordinal))
                {
                    continue;
                }

                WeatherTape tape = wx.Tape;
                var gp = GlobePlace.FromDirection(hamlet);
                for (double t = tape.FirstDay; t < tape.LastDay; t += 1.0 / 144.0)
                {
                    if (SkyQuery.At(b.Sky.Definition, b.Sky.Stamps, gp, t).SunAltitude < -15.0 * GlobeGeodesy.Degrees)
                    {
                        return new WeatherMoment { Tape = k, Day = t, Score = 0.0 };
                    }
                }
            }

            return new WeatherMoment { Tape = 0, Day = wx.Tape.FirstDay, Score = 0.0 };
        }

        private static IEnumerator WeatherShots(GlobeProtoBootstrap b, WeatherMoment m, string kind, string name, GlobePose hamletView, GlobePose woodView)
        {
            bool overridden = !m.Found;
            WeatherMoment use = m;
            if (overridden)
            {
                // The tapes never give it at the hamlet in daylight: the held tape's first hour, its inputs overridden (labelled).
                use = new WeatherMoment { Tape = 0, Day = 0.0, Score = 0.0 };
                b.Weather.SelectTape(0, b.Sky);
                use.Day = b.Weather.Tape.FirstDay + 6.0 / 24.0;
            }

            Use(b, use.Tape, use.Day);
            if (overridden)
            {
                Override(b, kind);
            }

            string tag = overridden ? "-OVERRIDDEN" : string.Empty;
            b.SetEyeView(true);
            yield return Settle(b, hamletView);
            b.SetPitch(3f);
            yield return Shoot(b, name + "-hamlet" + tag, true);
            yield return Settle(b, woodView);
            b.SetPitch(2f);
            yield return Shoot(b, name + "-wood" + tag, true);
            b.SetEyeView(false);
            b.Weather.Override(null, null);
        }

        /// <summary>The far sky: rain curtains on the horizon (rain 3 to 12 km off, dry at the camera) and a cloud bank approaching (upwind cloud, clear overhead).</summary>
        private static IEnumerator FarSkyShots(GlobeProtoBootstrap b, Vec3d hamlet, GlobePose hamletView)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            double bestRain = 0.0, bestBank = 0.0, rainT = 0.0, bankT = 0.0, rainBearing = 0.0, bankBearing = 0.0;
            int rainTape = -1, bankTape = -1;
            var gp = GlobePlace.FromDirection(hamlet);
            for (int k = 0; k < wx.TapeCount; k++)
            {
                wx.SelectTape(k, b.Sky);
                WeatherTape tape = wx.Tape;
                WeatherQuery q = wx.Query;
                GlobeWeatherMaps.Axes(hamlet, out Vec3d e, out Vec3d n);
                for (double t = tape.FirstDay + 0.05; t < tape.LastDay; t += 1.0 / 48.0)
                {
                    if (SkyQuery.At(b.Sky.Definition, b.Sky.Stamps, gp, t).SunAltitude < 8.0 * GlobeGeodesy.Degrees)
                    {
                        continue;
                    }

                    LocalWeather here = q.Sample(PlaceAt(b, hamlet), t);
                    if (here.RainRate + here.SnowRate > 0.0)
                    {
                        continue;
                    }

                    for (int j = 0; j < 16; j++)
                    {
                        double bearing = j * Math.PI / 8.0;
                        double rain = 0.0, cloud = 0.0;
                        foreach (double d in new[] { 3000.0, 5000.0, 8000.0, 12000.0 })
                        {
                            Vec3d at = GlobeWeatherMaps.PlaceAt(hamlet, e, n, d * Math.Sin(bearing), d * Math.Cos(bearing), R);
                            LocalWeather w = q.Sample(PlaceAt(b, at), t);
                            rain += w.RainRate + w.SnowRate;
                            cloud += w.SkyCover;
                        }

                        if (rain > bestRain)
                        {
                            bestRain = rain;
                            rainT = t;
                            rainTape = k;
                            rainBearing = bearing;
                        }

                        // Upwind: the bearing the wind comes from.
                        double from = Math.Atan2(-here.WindEast, -here.WindNorth);
                        double off = Math.Abs(Math.IEEERemainder(bearing - from, 2.0 * Math.PI));
                        double bank = off < 0.5 && here.SkyCover < 0.5 ? cloud / 4.0 - here.SkyCover : 0.0;
                        if (bank > bestBank)
                        {
                            bestBank = bank;
                            bankT = t;
                            bankTape = k;
                            bankBearing = bearing;
                        }
                    }
                }
            }

            Debug.Log(string.Format(ci, "[GlobeWeather] FAR rain curtains: {0}; cloud bank: {1}",
                rainTape >= 0 ? string.Format(ci, "tape {0} day {1:F4} bearing {2:F0} deg, rain summed over 3-12 km {3:F2} mm/h", TapeNameOf(wx, rainTape), rainT, rainBearing / GlobeGeodesy.Degrees, bestRain) : "none",
                bankTape >= 0 ? string.Format(ci, "tape {0} day {1:F4} bearing {2:F0} deg, upwind cover less overhead {3:F2}", TapeNameOf(wx, bankTape), bankT, bankBearing / GlobeGeodesy.Degrees, bestBank) : "none"));
            b.SetEyeView(true);
            if (rainTape >= 0)
            {
                Use(b, rainTape, rainT);
                yield return Settle(b, new GlobePose(hamlet, GlobeGeodesy.BearingVector(hamlet, rainBearing)));
                b.SetPitch(4f);
                yield return Shoot(b, "w50-far-rain-curtains", true);
            }

            if (bankTape >= 0)
            {
                Use(b, bankTape, bankT);
                yield return Settle(b, new GlobePose(hamlet, GlobeGeodesy.BearingVector(hamlet, bankBearing)));
                b.SetPitch(8f);
                yield return Shoot(b, "w51-far-cloud-bank", true);
            }

            b.SetEyeView(false);
        }

        /// <summary>The held sun's storm country: the land nearest the sub-solar point, looking up at the storm, under the held tape.</summary>
        private static IEnumerator StormCountry(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            wx.SelectTape(0, b.Sky);
            Use(b, 0, wx.Tape.FirstDay + 0.1);
            var sub = new Vec3d(0.0, 0.0, 1.0);
            HeightAtlas atlas = b.World.Atlas;
            Vec3d best = sub;
            double bestAngle = double.MaxValue, nearestLand = double.MaxValue, bestRain = -1.0;
            for (int i = 0; i < 4000; i++)
            {
                double r = 25.0 * GlobeGeodesy.Degrees * Math.Sqrt((i + 0.5) / 4000.0), a = i * 2.39996323;
                Vec3d p = new Vec3d(Math.Sin(r) * Math.Cos(a), Math.Sin(r) * Math.Sin(a), Math.Cos(r)).Normalized();
                if (atlas.HeightAt(p) > 2.0)
                {
                    nearestLand = Math.Min(nearestLand, r);
                    double rain = wx.Query.Mean(PlaceAt(b, p), wx.TapeDays).RainRate;
                    if (rain > bestRain)
                    {
                        bestRain = rain;
                        bestAngle = r;
                        best = p;
                    }
                }
            }

            Debug.Log(string.Format(ci, "[GlobeWeather] STORM the nearest land to the sub-solar point lies {0:F1} deg off; the wettest land within 25 deg ({1:F2} mm/h, the cells' mean) {2:F1} deg off",
                nearestLand / GlobeGeodesy.Degrees, bestRain, bestAngle / GlobeGeodesy.Degrees));

            Vec3d spawn = b.World.Field.Spawn.Position;
            LocalWeather w = wx.Query.Sample(PlaceAt(b, best), wx.TapeDays);
            Debug.Log(string.Format(ci, "[GlobeWeather] STORM the held sun stands over lat 0 lon 0, {0:F1} deg ({1:F1} km walked) from the spawn; the nearest land to it is {2:F1} deg off at lat {3:F2} lon {4:F2}: {5} {6:F1} C, {7:F1} mm/h, cloud {8:P0}",
                GlobeGeodesy.Angle(spawn, sub) / GlobeGeodesy.Degrees, GlobeGeodesy.Angle(spawn, sub) * R / 1000.0, bestAngle / GlobeGeodesy.Degrees,
                GlobeGeodesy.LatitudeOf(best) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(best) / GlobeGeodesy.Degrees, w.Kind, w.Temperature, w.RainRate, w.SkyCover));
            if (bestAngle < double.MaxValue)
            {
                b.SetEyeView(true);
                yield return Settle(b, new GlobePose(best, GlobeGeodesy.Towards(best, sub)));
                b.SetPitch(6f);
                yield return Shoot(b, "w60-held-storm-country", true);
                b.SetSkyPitch(70f);
                yield return Shoot(b, "w61-held-storm-overhead", true);
                b.SetPitch(0f);
                b.SetEyeView(false);
            }
        }

        // ---- From orbit --------------------------------------------------------------------

        private static int TapeNamed(GlobeProtoBootstrap b, string name)
        {
            GlobeWeather wx = b.Weather;
            for (int k = 0; k < wx.TapeCount; k++)
            {
                wx.SelectTape(k, b.Sky);
                if (wx.TapeName == name)
                {
                    return k;
                }
            }

            return -1;
        }

        private static IEnumerator OrbitShot(GlobeProtoBootstrap b, string name, Vec3d facing, float distance)
        {
            b.Orrery.Facing = facing;
            b.Orrery.FacingDistance = distance;
            for (int i = 0; i < 3; i++)
            {
                b.Frame(0f);
                yield return null;
            }

            yield return Shoot(b, name, true);
            b.Weather.OrbitDaySideFigures(b.WalkerSky.SunDirection, out double[] cover, out double[] tau, out double[] rain);
            Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeWeather] ORBIT {0}: tape {1} ({2}), day {3:F3}{4}; the map baked in {5:F0} ms; the cells over the day side: cover min {6:P0} median {7:P0} max {8:P0}, in-cloud optical depth {9:F1} / {10:F1} / {11:F1}, rain {12:F2} / {13:F2} / {14:F2} mm/h",
                name, b.Weather.TapeName, b.Weather.Tape.Model, b.Weather.TapeDays, b.Weather.OrbitSpotted ? " (SPOTTED dev view)" : string.Empty, b.Weather.OrbitBakeMs,
                cover[0], cover[1], cover[2], tau[0], tau[1], tau[2], rain[0], rain[1], rain[2]));
        }

        /// <summary>The tape's cloud from high orbit: the held world (its storm under the sun; its night side), the turning world, the release tape at 0, 3 and 15 days after its stamp.</summary>
        private static IEnumerator OrbitStills(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            b.SetOrrery(true);
            foreach (string model in new[] { "climate3", "climate4-hybrid" })
            {
                yield return OrbitStillsOf(b, model, true);
            }

            // What the orbit's cloud costs (outside the walk's budget): the held world's day side,
            // 120 frames with the cloud's shell and 120 without.
            {
                int held = TapeNamed(b, "climate3-held");
                Use(b, held, wx.Tape.FirstDay + 0.1);
                b.Orrery.Facing = b.WalkerSky.SunDirection;
                b.WaitForWeather = true;
                b.Frame(0f);
                b.WaitForWeather = false;
                var watch = new Stopwatch();
                double with = 0.0, without = 0.0;
                for (int i = 0; i < 130; i++)
                {
                    double ms = TimedFrame(b, 0f, watch);
                    with += i >= 10 ? ms : 0.0;
                }

                wx.Layers = GlobeWeatherLayers.None;
                for (int i = 0; i < 130; i++)
                {
                    double ms = TimedFrame(b, 0f, watch);
                    without += i >= 10 ? ms : 0.0;
                }

                wx.Layers = GlobeWeatherLayers.All;
                b.WaitForWeather = true;
                Debug.Log(string.Format(ci, "[GlobeWeather] ORBIT COST: the orrery's frame {0:F2} ms with the cloud's shell, {1:F2} ms without (+{2:F2} ms; the whole-sphere field drawn every frame, the cells' map baked in {3:F0} ms off the main thread when the instant moves)",
                    with / 120.0, without / 120.0, (with - without) / 120.0, wx.OrbitBakeMs));
                yield return null;
            }

            b.Orrery.Facing = null;
            b.SetOrrery(false);
        }

        /// <summary>One model's orbit stills: o01 to o03 and o06 on its held tape, o04 on its turning tape, o05 on its release tape at 0, 3 and 15 days after the stamp; o07 (the SPOTTED dev view) if asked.</summary>
        private static IEnumerator OrbitStillsOf(GlobeProtoBootstrap b, string model, bool spotted)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            int held = TapeNamed(b, model + "-held");
            if (held >= 0)
            {
                Use(b, held, wx.Tape.FirstDay + 0.1);
                Vec3d sun = b.WalkerSky.SunDirection;
                yield return OrbitShot(b, "o01-" + model + "-held-under-the-sun", sun, 3.2f);
                Vec3d side = Vec3d.Cross(Vec3d.UnitY, sun);
                side = side.Length > 1e-6 ? side.Normalized() : new Vec3d(1.0, 0.0, 0.0);
                yield return OrbitShot(b, "o02-" + model + "-held-terminator", (sun + side * 1.6).Normalized(), 3.2f);
                yield return OrbitShot(b, "o03-" + model + "-held-night-side", -sun, 3.2f);
                yield return OrbitShot(b, "o06-" + model + "-held-north-pole-straight-down", new Vec3d(0.0, 1.0, 0.0), 3.2f);
                yield return OrbitShot(b, "o06-" + model + "-held-south-pole-straight-down", new Vec3d(0.0, -1.0, 0.0), 3.2f);
                if (spotted)
                {
                    wx.OrbitSpotted = true;
                    yield return OrbitShot(b, "o07-" + model + "-held-under-the-sun-SPOTTED-dev-view", sun, 3.2f);
                    wx.OrbitSpotted = false;
                }
            }

            int turning = TapeNamed(b, model + "-turning");
            if (turning >= 0)
            {
                Use(b, turning, wx.Tape.FirstDay + 2.5);
                Vec3d sun = b.WalkerSky.SunDirection;
                Vec3d side = Vec3d.Cross(Vec3d.UnitY, sun);
                side = side.Length > 1e-6 ? side.Normalized() : new Vec3d(1.0, 0.0, 0.0);
                yield return OrbitShot(b, "o04-" + model + "-turning", (sun + side * 0.8).Normalized(), 3.2f);
                if (spotted)
                {
                    wx.OrbitSpotted = true;
                    yield return OrbitShot(b, "o07-" + model + "-turning-SPOTTED-dev-view", (sun + side * 0.8).Normalized(), 3.2f);
                    wx.OrbitSpotted = false;
                }
            }

            int release = TapeNamed(b, model + "-release");
            if (release >= 0)
            {
                WeatherTape tape = wx.Tape;
                Use(b, release, tape.FirstDay);
                ReleaseStamps st = b.Sky.Stamps;
                double stamp = st.Sun ?? (st.Death ?? tape.FirstDay);
                Debug.Log(string.Format(ci, "[GlobeWeather] ORBIT release tape {0}: days {1:F3} to {2:F3}; stamps sun {3}, death {4}, moon {5}",
                    wx.TapeName, tape.FirstDay, tape.LastDay, st.Sun, st.Death, st.Moon));
                Vec3d facing = b.World.Field.Spawn.Position;
                foreach (double after in new[] { 0.0, 3.0, 15.0 })
                {
                    double day = Math.Min(stamp + after, tape.LastDay);
                    Use(b, release, day);
                    yield return OrbitShot(b, string.Format(ci, "o05-{0}-release-day{1:F0}{2}", model, after, day < stamp + after - 1e-6 ? "-TAPE-ENDS-" + (day - stamp).ToString("F1", ci) : string.Empty), facing, 3.2f);
                }
            }
        }

        /// <summary>
        /// The turning tapes from orbit, over the hamlet's longitude in the world's own frame (the
        /// ground stands still; the weather and the day's edge move): for each model, 20 s of the
        /// full view over the whole tape.
        /// </summary>
        private static IEnumerator OrbitFilms(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            b.SetOrrery(true);
            Vec3d over = b.World.Field.Spawn.Position;
            foreach (string model in new[] { "climate3", "climate4-hybrid" })
            {
                int turning = TapeNamed(b, model + "-turning");
                if (turning < 0)
                {
                    continue;
                }

                WeatherTape tape = wx.Tape;
                double t0 = tape.FirstDay;
                b.Orrery.Facing = over;
                b.Orrery.FacingDistance = 3.2f;

                string dir = Path.Combine(_dir, "film-orbit-" + model + "-turning");
                Directory.CreateDirectory(dir);
                double t1 = tape.LastDay;
                Use(b, turning, t0);
                for (int i = 0; i < FilmFrames; i++)
                {
                    double t = t0 + (t1 - t0) * i / (FilmFrames - 1);
                    wx.LoadSky(b.Sky, t, false);
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)),
                        string.Format(ci, "the turning tape from orbit   {0} ({1})   day {2:F2}   {3:F2} game days a second", wx.TapeName, tape.Model, t, (t1 - t0) / 20.0), 4);
                }

                Debug.Log(string.Format(ci, "[GlobeWeather] FILM orbit {0}: {1} frames, tape day {2:F2} to {3:F2} ({4:F2} game days a second)", wx.TapeName, FilmFrames, t0, t1, (t1 - t0) / 20.0));
            }

            b.Orrery.Facing = null;
            b.SetOrrery(false);
        }

        /// <summary>
        /// The cloud's accumulation: a still view up into overcast taken twice, one frame apart (the
        /// frame-to-frame flicker), and 10 s panning 90 degrees under 80% cloud at 24 frames a
        /// second, one frame rendered per frame (any ghosting shows as trails).
        /// </summary>
        private static IEnumerator CloudAccumulation(GlobeProtoBootstrap b, GlobePose hamletView)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            wx.SelectTape(0, b.Sky);
            Use(b, 0, wx.Tape.FirstDay + 0.3);
            b.Sky.Rate = ClockRate.Paused;
            HoldCloud(b, 0.97, 0.0);
            b.SetEyeView(true);
            yield return Settle(b, hamletView);
            b.SetSkyPitch(60f);
            yield return Shoot(b, "w77-overcast-still-a", true);
            yield return Shoot(b, "w77-overcast-still-b", true, 0);
            // The same pair with no accumulation (each frame its own march) and with a very slow one.
            float blend = wx.CloudPass.Blend;
            wx.CloudPass.Blend = 1f;
            yield return Shoot(b, "w77-probe-blend1-a", true);
            yield return Shoot(b, "w77-probe-blend1-b", true, 0);
            wx.CloudPass.Blend = 0.01f;
            yield return Shoot(b, "w77-probe-blend001-a", true, 300);
            yield return Shoot(b, "w77-probe-blend001-b", true, 0);
            wx.CloudPass.Blend = blend;
            wx.CloudPass.ClampSigma = 1000f;
            yield return Shoot(b, "w77-probe-noclamp-a", true);
            yield return Shoot(b, "w77-probe-noclamp-b", true, 0);
            wx.CloudPass.ClampSigma = 2.5f;
            // The same two frames with the cloud's layer off: what changes frame to frame without it.
            wx.Layers &= ~GlobeWeatherLayers.Cloud;
            yield return Shoot(b, "w77-no-cloud-still-a", true);
            yield return Shoot(b, "w77-no-cloud-still-b", true, 0);
            wx.Layers = GlobeWeatherLayers.All;
            HoldCloud(b, 0.8, 0.0);
            b.SetPitch(10f);
            string dir = Path.Combine(_dir, "film-pan-under-80pc-cloud");
            Directory.CreateDirectory(dir);
            yield return Settle(b, hamletView);
            for (int i = 0; i < 240; i++)
            {
                double turn = 90.0 * i / 239.0 * GlobeGeodesy.Degrees;
                b.Teleport(hamletView.Turned(turn));
                yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)),
                    string.Format(ci, "panning 90 degrees in 10 s under 80% cloud, one frame rendered per frame   {0:F1} deg", turn / GlobeGeodesy.Degrees), 0);
            }

            wx.Override(null, null);
            b.Sky.Rate = ClockRate.X1;
            b.SetPitch(0f);
            b.SetEyeView(false);
        }

        // ---- Films --------------------------------------------------------------------------

        private const int FilmFrames = 480;

        private static IEnumerator Films(GlobeProtoBootstrap b, WeatherMoment shower, double start, double end, GlobePose hamletView, GlobeRoute route)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            if (shower.Found)
            {
                string dir = Path.Combine(_dir, "film-shower");
                Directory.CreateDirectory(dir);
                Use(b, shower.Tape, start);
                double t0 = start - 0.6 * (end - start) - 8.0 / 1440.0, t1 = end + 0.6 * (end - start) + 8.0 / 1440.0;
                WeatherPlace at = PlaceAt(b, hamletView.Position);
                for (int k = 0; k < 120 && wx.Query.Sample(at, t0).RainRate + wx.Query.Sample(at, t0).SnowRate > 0.0; k++)
                {
                    t0 -= 1.0 / 1440.0;
                }

                for (int k = 0; k < 120 && wx.Query.Sample(at, t1).RainRate + wx.Query.Sample(at, t1).SnowRate > 0.0; k++)
                {
                    t1 += 1.0 / 1440.0;
                }

                // A dry minute's margin either side.
                t0 -= 2.0 / 1440.0;
                t1 += 2.0 / 1440.0;
                b.SetEyeView(true);
                yield return Settle(b, hamletView);
                b.SetPitch(4f);
                for (int i = 0; i < FilmFrames; i++)
                {
                    double t = t0 + (t1 - t0) * i / (FilmFrames - 1);
                    wx.LoadSky(b.Sky, t, false);
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)), FilmLabel(b, "a shower at the hamlet"));
                }

                b.SetEyeView(false);
                Debug.Log(string.Format(ci, "[GlobeWeather] FILM shower: {0} frames, tape day {1:F4} to {2:F4} ({3:F0} game minutes in 20 s); falling at the start {4:F2} mm/h, at the end {5:F2} mm/h",
                    FilmFrames, t0, t1, (t1 - t0) * 1440.0, wx.Query.Sample(at, t0).RainRate, wx.Query.Sample(at, t1).RainRate));
            }

            // Walking to the campfire on a moonless night, from 150 m to 3 m (clear sky held).
            {
                string dir = Path.Combine(_dir, "film-walk-to-campfire");
                Directory.CreateDirectory(dir);
                GlobePath road = route.Road;
                Vec3d campfire = HamletPlace(road, GlobeHamletGenerator.CampfireAlong, GlobeHamletGenerator.CampfireLateral);
                Vec3d yard = HamletPlace(road, GlobeHamletGenerator.CampfireAlong - 4.5, GlobeHamletGenerator.CampfireLateral - 2.0);
                Vec3d away = GlobeGeodesy.Towards(campfire, yard);
                WeatherMoment night = NightAt(b, HamletPlace(road, 0.0, 0.0));
                Use(b, night.Tape, night.Day + 0.05);
                Override(b, "clear");
                b.SetEyeView(true);
                yield return Settle(b, new GlobePose(GlobeGeodesy.Step(campfire, away, 150.0 / R).Normalized(), GlobeGeodesy.Towards(GlobeGeodesy.Step(campfire, away, 150.0 / R).Normalized(), campfire)));
                for (int i = 0; i < FilmFrames; i++)
                {
                    double d = 150.0 - 147.0 * i / (FilmFrames - 1);
                    Vec3d at = GlobeGeodesy.Step(campfire, away, d / R).Normalized();
                    b.Teleport(new GlobePose(at, GlobeGeodesy.Towards(at, campfire)));
                    b.SetPitch(d < 10.0 ? -6f : -1f);
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)), string.Format(ci, "to the campfire, moonless night (clear held)   {0:F0} m   eye adapted to {1:G3} lux", d, b.AdaptLux));
                }

                b.Weather.Override(null, null);
                b.SetEyeView(false);
            }

            yield return TurningDayFilm(b, route, "climate3-turning", "film-turning-day");
        }

        /// <summary>A day of a turning tape at the lookout, looking down on the village, the clock running fast (a game day in 20 s), from the tape's day 2.</summary>
        private static IEnumerator TurningDayFilm(GlobeProtoBootstrap b, GlobeRoute route, string tapeName, string dirName)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            int turning = TapeNamed(b, tapeName);
            if (turning >= 0)
            {
                string dir = Path.Combine(_dir, dirName);
                Directory.CreateDirectory(dir);
                wx.SelectTape(turning, b.Sky);
                WeatherTape tape = wx.Tape;
                GlobeSite look = route.Site(GlobeSiteKind.Lookout);
                Vec3d village = route.Road.PointAt(route.Road.Length - 80.0 / R);
                Vec3d from = ClearSight(b.World.Atlas, look.Place, village);
                double t0 = tape.FirstDay + 2.0;
                Use(b, turning, t0);
                b.SetEyeView(true);
                yield return Settle(b, new GlobePose(from, GlobeGeodesy.Towards(from, village)));
                b.SetPitch(6f);
                for (int i = 0; i < FilmFrames; i++)
                {
                    double t = t0 + (double)i / FilmFrames;
                    wx.LoadSky(b.Sky, t, false);
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)), FilmLabel(b, "a day of the turning tape at the lookout"));
                }

                b.SetEyeView(false);
                Debug.Log(string.Format(ci, "[GlobeWeather] FILM turning day: {0} on {1}, {2} frames, tape day {3:F3} to {4:F3}", dirName, tapeName, FilmFrames, t0, t0 + 1.0));
            }
        }

        private static string FilmLabel(GlobeProtoBootstrap b, string what)
        {
            GlobeWeather wx = b.Weather;
            LocalWeather w = wx.Here;
            return string.Format(CultureInfo.InvariantCulture, "{0}   {1}  day {2:F3} hour {3:00.0}   {4}  cloud {5:P0}  rain {6:F1} mm/h  wind {7:F1} m/s",
                what, wx.TapeName, wx.TapeDays, b.Clock.HourOfDay, w.Kind, w.SkyCover, w.RainRate + w.SnowRate, w.WindSpeed);
        }

        /// <summary>Frames rendered with each film frame's state held before it is taken (the cloud's accumulation settling: 24 take it 63% of the way to the new state; the rest carries from the frames before).</summary>
        private const int FilmSettleFrames = 24;

        private static IEnumerator FilmFrame(GlobeProtoBootstrap b, string path, string label, int settle = FilmSettleFrames, float dt = 1f / 24f) =>
            FilmFrame(b, path, () => label, settle, dt);

        // The label made after the frame's step (so the weather it names is the frame's own place's).
        private static IEnumerator FilmFrame(GlobeProtoBootstrap b, string path, Func<string> label, int settle = FilmSettleFrames, float dt = 1f / 24f)
        {
            try
            {
                b.Frame(dt);
                Camera cam = PrepareCamera(b);
                cam.Render();
                for (int i = 0; i < settle; i++)
                {
                    b.Frame(0f);
                    cam.Render();
                }

                StampText(label());
                RenderTexture previous = RenderTexture.active;
                RenderTexture.active = _rt;
                _hdr.ReadPixels(new Rect(0, 0, Width, Height), 0, 0, false);
                EncodeShot();
                RenderTexture.active = previous;
                File.WriteAllBytes(path, _shot.EncodeToPNG());
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeWeather] film frame failed: " + e);
                _failures++;
            }

            yield return null;
        }

        // ---- Measurement ----------------------------------------------------------------------

        /// <summary>
        /// The weather's cost on a loaded machine: weather off then on, back to back, for the clear
        /// day and for heavy rain, three times over (a frame every 10 m), each pair's difference
        /// logged with the machine's load average at its start.
        /// </summary>
        private static IEnumerator WeatherPairs(GlobeProtoBootstrap b, GlobePath road, string tapeName, bool noGround)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            b.WaitForWeather = false;
            int tapeIndex = tapeName == null ? 0 : Math.Max(0, TapeNamed(b, tapeName));
            wx.SelectTape(tapeIndex, b.Sky);
            Use(b, tapeIndex, wx.Tape.FirstDay + 0.25);
            GlobeWeatherLayers layers = noGround ? GlobeWeatherLayers.All & ~GlobeWeatherLayers.Ground : GlobeWeatherLayers.All;
            b.Sky.Rate = ClockRate.Paused;
            // Warm the shaders' variants first (a first-use compile is a long frame).
            foreach (string kind in new[] { "clear-at-reference-haze", "heavy-rain" })
            {
                Override(b, kind);
                foreach (double along in new[] { 0.0, road.Length * R * 0.5, road.Length * R - 10.0 })
                {
                    b.Teleport(RoadPose(road, along, 0.0));
                    TimedFrame(b, 1f / 60f, new Stopwatch());
                    yield return null;
                }
            }

            for (int round = 0; round < 3; round++)
            {
                foreach (string kind in new[] { "clear-at-reference-haze", "heavy-rain" })
                {
                    Override(b, kind);
                    string load = File.Exists("/proc/loadavg") ? File.ReadAllText("/proc/loadavg").Trim() : "?";
                    wx.Enabled = false;
                    yield return Ride(b, road, "-pair-" + kind + "-off", 10.0);
                    double off = _lastRideMs;
                    wx.Enabled = true;
                    wx.Layers = layers;
                    yield return Ride(b, road, "-pair-" + kind + "-on", 10.0);
                    double on = _lastRideMs;
                    Debug.Log(string.Format(ci, "[GlobeWeather] PAIR {0} on {6}{7} round {1}: off {2:F2} ms, on {3:F2} ms, weather +{4:F2} ms; load average at the start {5}",
                        kind, round + 1, off, on, on - off, load, wx.TapeName, (noGround ? " (no ground layer: no lying snow, wet ground or sea ice)" : string.Empty) + (wx.SeaIceOff ? " (sea ice left out)" : string.Empty)));
                }
            }

            // The largest contributor: each layer left out in turn, against all of them on.
            foreach (string kind in new[] { "clear-at-reference-haze", "heavy-rain" })
            {
                Override(b, kind);
                wx.Enabled = true;
                wx.Layers = layers;
                yield return Ride(b, road, "-part-" + kind + "-all", 10.0);
                double full = _lastRideMs;
                foreach (GlobeWeatherLayers layer in new[] { GlobeWeatherLayers.Cloud, GlobeWeatherLayers.Precipitation, GlobeWeatherLayers.Ground, GlobeWeatherLayers.Fog, GlobeWeatherLayers.Wind })
                {
                    if ((layers & layer) == 0)
                    {
                        continue;
                    }

                    wx.Layers = layers & ~layer;
                    yield return Ride(b, road, "-part-" + kind + "-no-" + layer, 10.0);
                    Debug.Log(string.Format(ci, "[GlobeWeather] PAIRPART {0} on {1}: all layers {2:F2} ms, without {3} {4:F2} ms (it costs {5:F2} ms)",
                        kind, wx.TapeName, full, layer, _lastRideMs, full - _lastRideMs));
                }

                wx.Layers = layers;
            }

            wx.Override(null, null);
            wx.Layers = GlobeWeatherLayers.All;
            b.Sky.Rate = ClockRate.X1;
            b.WaitForWeather = true;
        }

        /// <summary>
        /// The ground layer's cost on a snowy world taken apart (climate5-held, clear held, a quiet
        /// machine): three rounds of weather off, on, and on with each part of the lying snow left out.
        /// </summary>
        private static IEnumerator SnowCost(GlobeProtoBootstrap b, GlobePath road)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            b.WaitForWeather = false;
            int tape = Math.Max(0, TapeNamed(b, "climate5-held"));
            wx.SelectTape(tape, b.Sky);
            Use(b, tape, wx.Tape.FirstDay + 0.25);
            b.Sky.Rate = ClockRate.Paused;
            foreach (string kind in new[] { "clear-at-reference-haze", "heavy-rain" })
            {
                Override(b, kind);
                b.Teleport(RoadPose(road, 0.0, 0.0));
                TimedFrame(b, 1f / 60f, new Stopwatch());
                yield return null;
            }

            for (int round = 0; round < 2; round++)
            {
                foreach (string kind in new[] { "clear-at-reference-haze" })
                {
                    Override(b, kind);
                    string load = File.Exists("/proc/loadavg") ? File.ReadAllText("/proc/loadavg").Trim() : "?";
                    var ms = new System.Collections.Generic.List<string>();
                    wx.Enabled = false;
                    yield return Ride(b, road, "-snow-" + kind + "-off", 10.0);
                    double off = _lastRideMs;
                    wx.Enabled = true;
                    foreach (int probe in new[] { 0, 1, 4 })
                    {
                        wx.CostProbe = probe;
                        yield return Ride(b, road, "-snow-" + kind + "-probe" + probe, 10.0);
                        ms.Add(string.Format(ci, "probe {0}: +{1:F2}", probe, _lastRideMs - off));
                    }

                    wx.CostProbe = 0;
                    Debug.Log(string.Format(ci, "[GlobeWeather] SNOWCOST {0} round {1} on {2}: off {3:F2} ms; weather {4} ms (probe 1 no lying snow, 4 no terrain snow detail); load {5}",
                        kind, round + 1, wx.TapeName, off, string.Join(", ", ms), load));
                }
            }

            wx.Override(null, null);
            b.Sky.Rate = ClockRate.X1;
            b.WaitForWeather = true;
        }

        /// <summary>The cloud layer's cost on a clear day taken apart: its pass drawn or not, marched or not.</summary>
        private static IEnumerator CloudProbe(GlobeProtoBootstrap b, GlobePath road)
        {
            GlobeWeather wx = b.Weather;
            b.WaitForWeather = false;
            wx.SelectTape(0, b.Sky);
            Use(b, 0, wx.Tape.FirstDay + 0.25);
            Override(b, "clear-at-reference-haze");
            b.Sky.Rate = ClockRate.Paused;
            wx.Layers = GlobeWeatherLayers.None;
            yield return Ride(b, road, "-probe-none", 15.0);
            wx.Layers = GlobeWeatherLayers.Cloud;
            yield return Ride(b, road, "-probe-cloud", 15.0);
            wx.CloudPass.Drawn = false;
            yield return Ride(b, road, "-probe-cloud-pass-not-drawn", 15.0);
            wx.CloudPass.Drawn = true;
            int steps = wx.CloudPass.Steps;
            wx.CloudPass.Steps = 0;
            yield return Ride(b, road, "-probe-cloud-not-marched", 15.0);
            wx.CloudPass.Steps = steps;
            wx.CloudPass.Stages = 1;
            yield return Ride(b, road, "-probe-cloud-march-only", 15.0);
            wx.CloudPass.Stages = 2;
            yield return Ride(b, road, "-probe-cloud-march-and-blur", 15.0);
            wx.CloudPass.Stages = 3;
            wx.Layers = GlobeWeatherLayers.Fog;
            yield return Ride(b, road, "-probe-fog", 15.0);
            wx.SkyAirOff = true;
            yield return Ride(b, road, "-probe-fog-without-the-sky-air", 15.0);
            wx.SkyAirOff = false;
            wx.Layers = GlobeWeatherLayers.None;
            yield return Ride(b, road, "-probe-none-again", 15.0);
            wx.Layers = GlobeWeatherLayers.All;
            wx.Override(null, null);
            b.Sky.Rate = ClockRate.X1;
            b.WaitForWeather = true;
        }

        private static IEnumerator WeatherMeasure(GlobeProtoBootstrap b, GlobePath road, Dictionary<string, WeatherMoment> found)
        {
            GlobeWeather wx = b.Weather;
            b.WaitForWeather = false;

            // A clear day (the best clear instant found, else the held tape's first hour with clear inputs).
            WeatherMoment clear = found["clear"];
            bool clearOverridden = !clear.Found;
            if (clearOverridden)
            {
                wx.SelectTape(0, b.Sky);
                clear = new WeatherMoment { Tape = 0, Day = wx.Tape.FirstDay + 0.25, Score = 0 };
            }

            Use(b, clear.Tape, clear.Day);
            if (clearOverridden)
            {
                Override(b, "clear-at-reference-haze");
            }

            // Warm every weather variant first (a frame under each held weather, here and at the road's far end).
            var warm = Stopwatch.StartNew();
            foreach (string kind in new[] { "clear", "heavy-rain", "snow", "fog", "overcast" })
            {
                Override(b, kind);
                foreach (double along in new[] { 0.0, road.Length * R * 0.5, road.Length * R - 10.0 })
                {
                    b.Teleport(RoadPose(road, along, 0.0));
                    TimedFrame(b, 1f / 60f, new Stopwatch());
                    yield return null;
                }
            }

            Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeWeather] warmed the weather's variants in {0:F0} ms", warm.Elapsed.TotalMilliseconds));
            wx.Override(null, null);
            Use(b, clear.Tape, clear.Day);
            if (clearOverridden)
            {
                Override(b, "clear-at-reference-haze");
            }

            b.Sky.Rate = ClockRate.Paused;
            wx.Enabled = false;
            yield return Ride(b, road, "-weather-off-clear-instant");
            wx.Enabled = true;
            wx.Layers = GlobeWeatherLayers.All;
            yield return Ride(b, road, "-weather-on-clear-day" + (clearOverridden ? "-OVERRIDDEN" : string.Empty));
            LogWeatherCost(b, "clear day");

            // The same clear day a layer at a time (a frame every 15 m), against the weather's base.
            wx.Layers = GlobeWeatherLayers.None;
            yield return Ride(b, road, "-clear-layers-none", 15.0);
            foreach (GlobeWeatherLayers layer in new[] { GlobeWeatherLayers.Cloud, GlobeWeatherLayers.Ground, GlobeWeatherLayers.Fog, GlobeWeatherLayers.Wind })
            {
                wx.Layers = layer;
                yield return Ride(b, road, "-clear-layers-only-" + layer, 15.0);
            }

            wx.Layers = GlobeWeatherLayers.All;

            // Heavy rain (inputs overridden on the whole globe, so the whole ride is in it).
            Override(b, "heavy-rain");
            wx.Enabled = false;
            yield return Ride(b, road, "-weather-off-heavy-rain-instant");
            wx.Enabled = true;
            yield return Ride(b, road, "-weather-on-heavy-rain-OVERRIDDEN");
            LogWeatherCost(b, "heavy rain");

            // Each layer on its own in the same heavy rain (a frame every 15 m): what it adds to the weather's
            // base (everything on but no layer: the camera's query, the maps, the field, the veil's table).
            wx.Enabled = false;
            yield return Ride(b, road, "-layers-weather-off", 15.0);
            wx.Enabled = true;
            wx.Layers = GlobeWeatherLayers.None;
            yield return Ride(b, road, "-layers-none", 15.0);
            foreach (GlobeWeatherLayers layer in new[] { GlobeWeatherLayers.Cloud, GlobeWeatherLayers.Precipitation, GlobeWeatherLayers.Ground, GlobeWeatherLayers.Fog, GlobeWeatherLayers.Wind })
            {
                wx.Layers = layer;
                yield return Ride(b, road, "-layers-only-" + layer, 15.0);
            }

            wx.Layers = GlobeWeatherLayers.All;
            yield return Ride(b, road, "-layers-all", 15.0);
            wx.Layers = GlobeWeatherLayers.All;
            wx.Override(null, null);
            b.Sky.Rate = ClockRate.X1;
            b.WaitForWeather = true;
        }

        private static void LogWeatherCost(GlobeProtoBootstrap b, string label)
        {
            GlobeWeather wx = b.Weather;
            Debug.Log(string.Format(CultureInfo.InvariantCulture,
                "[GlobeWeather] COST {0}: weather main-thread {1:F3} ms last frame (the camera's query {2:F3} ms); map bakes {3} so far, the last {4:F1} ms on worker threads; drops drawn {5}",
                label, wx.LastCpuMs, wx.LastQueryMs, wx.Maps.Bakes, wx.Maps.LastBakeMs, wx.Precipitation.Shown));
        }

        /// <summary>The conservation of the sub-cell shape on the real tape's own cells (each about 0.8 km walked): area means of the shaped cloud and rain against the cells' blend, over the cells round the road.</summary>
        private static void LogConservation(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            for (int k = 0; k < wx.TapeCount; k++)
            {
                wx.SelectTape(k, null);
                WeatherTape tape = wx.Tape;
                WeatherQuery q = wx.Query;
                WeatherGrid grid = tape.Grid;
                Vec3d mid = b.Route.Road.PointAt(0.5 * b.Route.Road.Length);
                double sumC = 0, sumCb = 0, sumR = 0, sumRb = 0, errC = 0, errR = 0;
                int nC = 0, nR = 0, cells = 0;
                for (int c = 0; c < grid.CellCount; c++)
                {
                    var up = new Vec3d(Math.Cos(grid.Latitude(c)) * Math.Sin(grid.Longitude(c)), Math.Sin(grid.Latitude(c)), Math.Cos(grid.Latitude(c)) * Math.Cos(grid.Longitude(c)));
                    if (GlobeGeodesy.Angle(up, mid) > 25.0 * GlobeGeodesy.Degrees)
                    {
                        continue;
                    }

                    cells++;
                    int band = 0;
                    while (band + 1 < grid.Bands && grid.BandStart(band + 1) <= c)
                    {
                        band++;
                    }

                    double ps = -Math.PI / 2 + band * Math.PI / grid.Bands, pn = ps + Math.PI / grid.Bands;
                    double dl = 2.0 * Math.PI / grid.BandCount(band);
                    int j = c - grid.BandStart(band);
                    for (int h = 0; h < 24; h++)
                    {
                        double t = tape.FirstDay + (h * 2 + 0.5) / 24.0;
                        double sc = 0, scb = 0, sr = 0, srb = 0;
                        const int kk = 16;
                        for (int u = 0; u < kk; u++)
                        {
                            double lat = Math.Asin(Math.Sin(ps) + (Math.Sin(pn) - Math.Sin(ps)) * (u + 0.5) / kk);
                            for (int v = 0; v < kk; v++)
                            {
                                double lon = (j + (v + 0.5) / kk) * dl;
                                var p = new Vec3d(Math.Cos(lat) * Math.Sin(lon), Math.Sin(lat), Math.Cos(lat) * Math.Cos(lon));
                                var place = WeatherPlace.Open(p, 0.0);
                                LocalWeather s = q.Sample(place, t), m = q.Mean(place, t);
                                sc += s.CloudCover;
                                scb += m.SkyCover;
                                sr += s.RainRate + s.SnowRate;
                                srb += m.RainRate + m.SnowRate;
                            }
                        }

                        sumC += sc;
                        sumCb += scb;
                        sumR += sr;
                        sumRb += srb;
                        if (scb > 0.05 * kk * kk)
                        {
                            errC += Math.Abs(sc / scb - 1.0);
                            nC++;
                        }

                        if (srb > 0.05 * kk * kk)
                        {
                            errR += Math.Abs(sr / srb - 1.0);
                            nR++;
                        }
                    }
                }

                Debug.Log(string.Format(ci, "[GlobeWeather] CONSERVATION {0}: {1} cells within 25 deg of the road, 24 instants two game hours apart, 256 points a cell: all cells, shaped / blend: cloud {2:F4}, rain {3:F4}; one cell at one instant, mean |error|: cloud {4:P1} ({5} cell-instants), rain {6:P1} ({7})",
                    wx.TapeName, cells, sumC / Math.Max(sumCb, 1e-9), sumR / Math.Max(sumRb, 1e-9), errC / Math.Max(1, nC), nC, errR / Math.Max(1, nR), nR));
            }

            wx.SelectTape(0, b.Sky);
        }
    }
}
