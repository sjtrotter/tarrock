namespace Tarrock.Editor
{
    using System;
    using System.Collections;
    using System.Diagnostics;
    using System.Globalization;
    using System.IO;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using Tarrock.Weather;
    using Debug = UnityEngine.Debug;

    /// <summary>
    /// The Noonlands' heart hold (technical.md §Architecture, "Office holds on the weather"; the
    /// prototype stand-in values of GlobeHoldAssets) on climate5's held world: from the centre looking
    /// out level on four bearings, a slow pan at the centre, looking up, the wall from 200 m inside the
    /// rim, the lit heart from inside the curtain, the ring's steam, the walk in from the ring through
    /// the steam and the curtain to the centre (from 1,800 m, 40 s), the release watched from the centre
    /// (its ten-second close, then a minute of the storm at four times), the holds-off pair at the
    /// centre, and the hole from orbit. Every name and caption says where the camera stands. Part hold.
    /// </summary>
    internal static partial class GlobeCaptureRun
    {
        // Round 14's set: the stills, the pan and the walk only (no orbit, no release).
        private static readonly bool HoldFilmsOnly = true;

        private static IEnumerator HoldRound(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            if (b.WeatherHolds.Count == 0)
            {
                Debug.LogError("[GlobeWeather] no weather holds in the scene");
                _failures++;
                yield break;
            }

            WeatherHold hold = b.WeatherHolds[0];
            Vec3d c = hold.Centre;
            double rw = b.World.Radius;
            int held = TapeNamed(b, "climate5-held");
            double t = wx.Tape.FirstDay + 1.0;
            Use(b, held, t);
            GlobeWeatherMaps.Axes(c, out Vec3d east, out Vec3d north);
            double reach = hold.Zones[hold.Zones.Count - 1].Reach;

            // The model's weather round the heart (no holds) and the held, for the record.
            foreach (double d in new[] { 0.0, 800.0, 1200.0, 2000.0, 3000.0 })
            {
                Vec3d p = GlobeWeatherMaps.PlaceAt(c, east, north, d, 0.0, rw);
                LocalWeather m = wx.Query.Sample(GlobeWeatherMaps.PlaceOf(b.World.Atlas, p), t);
                LocalWeather h = wx.ActiveHolds.Apply(m, p, rw);
                Debug.Log(string.Format(ci, "[GlobeWeather] HOLD {0} at {1:F0} m from its centre: the model {2} cover {3:P0} rain {4:F2} mm/h fog {5:F2} {6:F1} C base {13:F0} m; held {7} cover {8:P0} rain {9:F2} fog {10:F2} {11:F1} C visibility {12:F0} m",
                    hold.Name, d, m.Kind, m.SkyCover, m.RainRate + m.SnowRate, m.Fog, m.Temperature, h.Kind, h.SkyCover, h.RainRate + h.SnowRate, h.Fog, h.Temperature, h.Visibility, m.CloudBase));
            }

            // The approach: the bearing from the centre with the most land out to 1,800 m (the centre was
            // moved to the coast nearest the sun's point, so part of its heart may be sea).
            HeightAtlas atlas = b.World.Atlas;
            double bestB = 0.0;
            int bestLand = -1;
            for (int k = 0; k < 24; k++)
            {
                double bb = 2.0 * Math.PI * k / 24.0;
                int land = 0;
                for (double m = 0.0; m <= 1800.0; m += 90.0)
                {
                    land += atlas.HeightAt(GlobeWeatherMaps.PlaceAt(c, east, north, m * Math.Sin(bb), m * Math.Cos(bb), rw)) > 0.5 ? 1 : 0;
                }

                if (land > bestLand)
                {
                    bestLand = land;
                    bestB = bb;
                }
            }

            double sb = Math.Sin(bestB), cb = Math.Cos(bestB);
            Vec3d At(double m) => GlobeWeatherMaps.PlaceAt(c, east, north, m * sb, m * cb, rw);
            Vec3d Bearing(double degrees, double m)
            {
                double a = bestB + degrees * GlobeGeodesy.Degrees;
                return GlobeWeatherMaps.PlaceAt(c, east, north, m * Math.Sin(a), m * Math.Cos(a), rw);
            }

            int approachDeg = (int)Math.Round(bestB / GlobeGeodesy.Degrees);
            Debug.Log(string.Format(ci, "[GlobeWeather] HOLD approach: bearing {0} deg from the centre, {1} of 21 points to 1,800 m on land; heart reach {2:F0} m", approachDeg, bestLand, reach));
            b.SetEyeView(true);

            Debug.Log(string.Format(ci, "[GlobeWeather] SHAFT the clearing's shaft: depth {0:F0} m, foot {1:F0} m over the ground; the wall's radiance over the open sky's {2:F2}; fluxes in {3:G4}, onto the foot unbounced {4:G4}, onto the wall first {5:G4} (level luminance x m^2)",
                wx.ShaftDepthAndBase.x, wx.ShaftDepthAndBase.y, wx.ShaftWallOverSky, wx.ShaftFluxes.x, wx.ShaftFluxes.y, wx.ShaftFluxes.z));
            foreach (double outside in new[] { 0.0, 200.0, 400.0, 800.0, 1600.0 })
            {
                double r = reach + outside, hb = wx.ShaftDepthAndBase.y, dp = wx.ShaftDepthAndBase.x;
                double foot = HoldShaftLight.FootShare(r, reach, hb), sky = HoldShaftLight.SkyShare(r, reach, hb, dp, Math.Tan(55.0 * Math.PI / 180.0), 96);
                Debug.Log(string.Format(ci, "[GlobeWeather] SHAFT {0:F0} m outside the rim: through the foot {1:F3}, open sky through the shaft {2:F3}, wall {3:F3}; seen sideways {4:F3} (round 13: {1:F3})",
                    outside, foot, sky, foot - Math.Min(sky, foot), HoldShaftLight.Sideways(foot, sky, wx.ShaftWallOverSky)));
            }

            // ---- Stills, each named for where the camera stands (no readout over the picture: its figures go to the log).
            {
                yield return Settle(b, Looking(c, At(3000.0)));
                b.SetPitch(0f);
                yield return Shoot(b, string.Format(ci, "h01-at-the-centre-0m-looking-out-level-bearing-{0:000}deg", approachDeg), false);
                double inside = reach - 200.0;
                yield return Settle(b, Looking(At(inside), At(3000.0)));
                b.SetPitch(4f);
                yield return Shoot(b, string.Format(ci, "h07-200m-inside-the-rim-{0:F0}m-from-the-centre-looking-out-at-the-wall", inside), false);
                yield return Settle(b, Looking(At(1200.0), c));
                b.SetPitch(4f);
                yield return Shoot(b, "h08-inside-the-curtain-1200m-from-the-centre-looking-in-at-the-heart", false);
                yield return ProbeLinear(b, "h08", PatchPoints);
                yield return Settle(b, Looking(At(1200.0), Bearing(8.0, 1200.0)));
                b.SetPitch(4f);
                yield return Shoot(b, "h08b-inside-the-curtain-1200m-from-the-centre-looking-along-it", false);
                yield return Settle(b, Looking(At(2000.0), At(3000.0)));
                b.SetPitch(2f);
                yield return Shoot(b, "h09-in-the-rings-steam-2000m-from-the-centre-looking-out", false);

                // The rim crossings, looking in at the heart: the sky seen through the opening must not jump.
                foreach (double m in new[] { 1410.0, 1390.0, 1010.0, 990.0 })
                {
                    yield return Settle(b, Looking(At(m), c));
                    b.SetPitch(4f);
                    string name = string.Format(ci, "r{0:0000}-{0:F0}m-from-the-centre-looking-in-at-the-heart", m);
                    yield return Shoot(b, name, false);
                    yield return ProbeLinear(b, name, PatchPoints);
                }

                // The shaft's wall from the centre, 45 degrees up: on the bearing whose face the sun strikes
                // most squarely (the face across from the sun) and on the opposite one.
                WeatherTape tp = wx.Tape;
                Vec3d sunDir = tp.Frame(tp.FrameIndexAt(t)).SubSolar;
                double sunBearing = Math.Atan2(Vec3d.Dot(sunDir, east), Vec3d.Dot(sunDir, north));
                // All four bearings, a quarter turn apart (round 16): across from the sun, a quarter round
                // either way, and on the sun's side; each with the face's band measured (WallBand), with its
                // form and without (the smooth face's light, as round 15 drew it).
                foreach ((string tag, double bearing) in new[]
                {
                    ("the-face-the-sun-strikes-most-squarely", sunBearing + Math.PI),
                    ("a-quarter-round-from-the-square-face", sunBearing + 1.5 * Math.PI),
                    ("the-face-on-the-suns-side", sunBearing),
                    ("the-other-quarter-round-from-the-square-face", sunBearing + 0.5 * Math.PI),
                })
                {
                    Vec3d look = GlobeWeatherMaps.PlaceAt(c, east, north, 3000.0 * Math.Sin(bearing), 3000.0 * Math.Cos(bearing), rw);
                    yield return Settle(b, Looking(c, look));
                    b.SetSkyPitch(45f);
                    double deg = ((bearing / GlobeGeodesy.Degrees) % 360.0 + 360.0) % 360.0;
                    string name = string.Format(ci, "w-at-the-centre-looking-up-45deg-bearing-{0:000}deg-at-{1}", deg, tag);
                    // The face's estimate there: the sun's term by the cosine on the face's mean normal
                    // (leaning back at the funnel's slope), over the even term.
                    UnityEngine.Vector4 wall = UnityEngine.Shader.GetGlobalVector("_GlobeHoldWall");
                    double cl = 1.0 / Math.Sqrt(1.0 + wall.z * wall.z), sl = wall.z * cl;
                    double cosI = -Math.Sin(bearing) * cl * Vec3d.Dot(sunDir, east) - Math.Cos(bearing) * cl * Vec3d.Dot(sunDir, north) + sl * Vec3d.Dot(sunDir, c);
                    double estimate = wx.ShaftFaceLight.x * Math.Max(cosI, 0.0) + wx.ShaftFaceLight.y;
                    foreach (bool formOff in new[] { true, false })
                    {
                        wx.WallFormOff = formOff;
                        yield return Shoot(b, formOff ? name + "-SMOOTH-FACE-AS-ROUND-15" : name, false);
                        yield return WallBand(b, string.Format(ci, "{0:000} deg {1}{2}; estimate {3:F2} (sun on the face's mean normal, cos {4:F3})", deg, tag, formOff ? " (form off)" : " (form on)", estimate, cosI));
                    }

                    wx.WallFormOff = false;
                    yield return ProbeLinear(b, name, ColumnPoints);
                }

                Debug.Log(string.Format(ci, "[GlobeWeather] SHAFT faces: the sun's term {0:F2} per unit cosine, the even term {1:F2} (multiples of the open sky's mean radiance); sun on level ground {2:G4}, sky {3:G4} (game units); open sky through the shaft at the axis {4:F3}, the foot {5:F3}",
                    wx.ShaftFaceLight.x, wx.ShaftFaceLight.y, wx.ShaftSunAndSky.x, wx.ShaftSunAndSky.y, wx.ShaftSkyAt(0.0), HoldShaftLight.FootShare(0.0, reach, wx.ShaftDepthAndBase.y)));
            }

            if (Environment.GetEnvironmentVariable("TARROCK_HOLD_STILLS") == "1")
            {
                b.SetEyeView(false);
                yield break;
            }

            // ---- A slow pan standing at the centre: half a turn in 15 s, looking a little up.
            {
                string dir = Path.Combine(_dir, "film-hold-pan-at-the-centre");
                Directory.CreateDirectory(dir);
                const int frames = 360;
                for (int i = 0; i < frames; i++)
                {
                    double a = Math.PI * i / (frames - 1);
                    Vec3d look = GlobeWeatherMaps.PlaceAt(c, east, north, 3000.0 * Math.Sin(bestB - 0.5 * Math.PI + a), 3000.0 * Math.Cos(bestB - 0.5 * Math.PI + a), rw);
                    b.Teleport(Looking(c, look));
                    b.SetPitch(10f);
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)),
                        () => FilmLabel(b, string.Format(ci, "standing at the heart's centre, turning   holds {0}", HoldsText(wx))), 8);
                }
            }

            // ---- Walking in: from 1,800 m out (the ring's steam) through the curtain to the centre in 40 s.
            {
                string dir = Path.Combine(_dir, "film-hold-walking-in-from-1800m-through-the-steam-and-the-curtain-to-the-centre");
                Directory.CreateDirectory(dir);
                Vec3d start = At(1800.0);
                yield return Settle(b, Looking(start, c));
                const int frames = 960;
                for (int i = 0; i < frames; i++)
                {
                    double along = 1800.0 * i / (frames - 1);
                    Vec3d p = At(1800.0 - along);
                    b.Teleport(Looking(p, At(-1000.0)));
                    b.SetPitch(6f);
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)),
                        () => FilmLabel(b, string.Format(ci, "walking in to the heart: the camera {0:F0} m from its centre   holds {1}", 1800.0 - along, HoldsText(wx))), 8);
                }
            }

            b.SetEyeView(false);

            if (HoldFilmsOnly)
            {
                b.SetEyeView(false);
                yield break;
            }

            // ---- From orbit: the sun's side, close, over the heart; the walker a quarter of the way round.
            {
                b.Teleport(Looking(east, north));
                b.SetOrrery(true);
                yield return OrbitShot(b, "h11-from-orbit-over-the-heart-the-walker-a-quarter-of-the-world-away", c, 3.2f);
                b.Orrery.Facing = null;
                b.SetOrrery(false);
            }

            // ---- The release watched from the heart: two seconds before the Sun's release, its ten-second
            // close (one frame a twenty-fourth of a second), then a minute of the storm at four times.
            {
                int release = TapeNamed(b, "climate5-release");
                WeatherTape tape = wx.Tape;
                Use(b, release, tape.FirstDay);
                ReleaseStamps st = b.Sky.Stamps;
                double stamp = st.Sun ?? tape.FirstDay;
                Use(b, release, stamp - 2.0 / 1440.0);
                b.Sky.Rate = ClockRate.X1;
                b.SetEyeView(true);
                yield return Settle(b, Looking(c, At(3000.0)));
                b.SetPitch(10f);
                string dir = Path.Combine(_dir, "film-hold-the-release-at-the-centre");
                Directory.CreateDirectory(dir);
                const int close = 288, storm = 240;
                for (int i = 0; i < close + storm; i++)
                {
                    float dt = i < close ? 1f / 24f : 0.25f;
                    int frame = i;
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)),
                        () => FilmLabel(b, string.Format(ci, "the release, standing at the heart's centre{0}   holds {1}", frame < close ? string.Empty : "   (a minute at four times)", HoldsText(wx))), 8, dt);
                }

                Debug.Log(string.Format(ci, "[GlobeWeather] FILM the release from the heart: {0} frames ({1} at real time through the ten-second close, {2} at four times), the Sun released at day {3:F4}",
                    close + storm, close, storm, stamp));
                b.SetEyeView(false);
            }
        }

        /// <summary>
        /// What the hold costs, on whatever machine this runs: the CPU's apply (per call), and frames at
        /// the heart's edge (looking across the wall) with the holds on and off, alternated, 120 frames
        /// each, three rounds, the load average logged. Part holdcost.
        /// </summary>
        private static IEnumerator HoldCost(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            WeatherHold hold = b.WeatherHolds[0];
            Vec3d c = hold.Centre;
            double rw = b.World.Radius;
            int held = TapeNamed(b, "climate5-held");
            double t = wx.Tape.FirstDay + 1.0;
            Use(b, held, t);
            b.Sky.Rate = ClockRate.Paused;
            GlobeWeatherMaps.Axes(c, out Vec3d east, out Vec3d north);
            LocalWeather m = wx.Query.Sample(GlobeWeatherMaps.PlaceOf(b.World.Atlas, c), t);
            var watch = Stopwatch.StartNew();
            const int calls = 200000;
            double sink = 0.0;
            WeatherHoldSet set = wx.ActiveHolds;
            for (int i = 0; i < calls; i++)
            {
                Vec3d p = GlobeWeatherMaps.PlaceAt(c, east, north, 2.0 * (i % 900), 0.0, rw);
                sink += set.Apply(m, p, rw).SkyCover;
            }

            double us = watch.Elapsed.TotalMilliseconds * 1000.0 / calls;
            Debug.Log(string.Format(ci, "[GlobeWeather] HOLDCOST the CPU's apply {0:F3} us a call ({1:G3})", us, sink));
            b.SetEyeView(true);
            b.WaitForWeather = false;
            double reach = hold.Zones[hold.Zones.Count - 1].Reach;
            GlobeWeatherLayers all = wx.Layers;
            var views = new[]
            {
                ("200m-inside-the-rim", GlobeWeatherMaps.PlaceAt(c, east, north, reach - 200.0, 0.0, rw), GlobeWeatherMaps.PlaceAt(c, east, north, 3000.0, 0.0, rw)),
                ("inside-the-curtain", GlobeWeatherMaps.PlaceAt(c, east, north, 1200.0, 0.0, rw), GlobeWeatherMaps.PlaceAt(c, east, north, 1200.0, 170.0, rw)),
            };
            var changes = new (string Name, Action<bool> Set)[]
            {
                ("RAIN (front veil and grain together)", off => { wx.ShaftsOff = off; wx.RainGrainOff = off; }),
                ("FRONTVEIL", off => wx.ShaftsOff = off),
                ("GRAIN", off => wx.RainGrainOff = off),
                ("SKYLIGHT", off => wx.SideSkylightOff = off),
                ("WEATHER (all of it)", off => wx.Enabled = !off),
                ("layer CLOUD", off => wx.Layers = off ? all & ~GlobeWeatherLayers.Cloud : all),
                ("layer PRECIPITATION", off => wx.Layers = off ? all & ~GlobeWeatherLayers.Precipitation : all),
                ("layer GROUND", off => wx.Layers = off ? all & ~GlobeWeatherLayers.Ground : all),
                ("layer FOG", off => wx.Layers = off ? all & ~GlobeWeatherLayers.Fog : all),
                ("layer WIND", off => wx.Layers = off ? all & ~GlobeWeatherLayers.Wind : all),
            };
            if (Environment.GetEnvironmentVariable("TARROCK_COST_SET") == "rain")
            {
                changes = Array.FindAll(changes, ch => ch.Name.StartsWith("RAIN") || ch.Name == "FRONTVEIL" || ch.Name == "GRAIN");
            }

            var frame = new Stopwatch();
            foreach (var view in views)
            {
                yield return Settle(b, Looking(view.Item2, view.Item3));
                b.SetPitch(8f);
                foreach (var change in changes)
                {
                    for (int round = 0; round < 3; round++)
                    {
                        // 120 frames each way, in blocks of 20 alternated (the frame time swings between
                        // two levels every few frames, unrelated to either), each way's median.
                        string load = File.Exists("/proc/loadavg") ? File.ReadAllText("/proc/loadavg").Trim() : "?";
                        var onMs = new System.Collections.Generic.List<double>();
                        var offMs = new System.Collections.Generic.List<double>();
                        for (int block = 0; block < 12; block++)
                        {
                            bool isOff = (block & 1) == 1;
                            change.Set(isOff);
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

                        change.Set(false);
                        onMs.Sort();
                        offMs.Sort();
                        double on = onMs[onMs.Count / 2], off = offMs[offMs.Count / 2];
                        Debug.Log(string.Format(ci, "[GlobeWeather] COST {0} at {1} round {2}: median frame {3:F2} ms with it, {4:F2} ms without (+{5:F2} ms); load average {6}",
                            change.Name, view.Item1, round + 1, on, off, on - off, load));
                    }
                }
            }

            wx.Layers = all;
            wx.Enabled = true;
            b.WaitForWeather = true;
            b.Sky.Rate = ClockRate.X1;
            b.SetEyeView(false);
        }


        /// <summary>
        /// A heavier curtain for comparison (a capture's stand-in; the asset keeps its rate): the curtain
        /// held at 60 mm/h, the same view from the centre and from 200 m inside the rim. Part holdcompare.
        /// </summary>
        private static IEnumerator HoldCompare(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            WeatherHold hold = b.WeatherHolds[0];
            Vec3d c = hold.Centre;
            double rw = b.World.Radius;
            int held = TapeNamed(b, "climate5-held");
            Use(b, held, wx.Tape.FirstDay + 1.0);
            GlobeWeatherMaps.Axes(c, out Vec3d east, out Vec3d north);
            double reach = hold.Zones[hold.Zones.Count - 1].Reach;
            const double bearing = 150.0 * GlobeGeodesy.Degrees;
            Vec3d At(double m) => GlobeWeatherMaps.PlaceAt(c, east, north, m * Math.Sin(bearing), m * Math.Cos(bearing), rw);
            WeatherHoldZone curtain = hold.Zones[1];
            WeatherHeld h = curtain.Held;
            var heavy = new WeatherHold(hold.Name + " (curtain 60 mm/h, comparison)", c, new[]
            {
                hold.Zones[0],
                new WeatherHoldZone(curtain.Reach, curtain.Edge, new WeatherHeld(h.ClearSky, h.PrecipitationScale, h.Fog, h.Temperature, h.WindScale, h.DryGround, h.ClearingHalfAngleDegrees, 60.0)),
                hold.Zones[2],
            });
            b.SetEyeView(true);
            foreach (bool compare in new[] { false, true })
            {
                b.HoldsOverride = compare ? new WeatherHoldSet(new[] { heavy }, new[] { 1.0 }) : null;
                string tag = compare ? "-CURTAIN-60mmh-COMPARISON" : "-curtain-as-held";
                yield return Settle(b, Looking(c, At(3000.0)));
                b.SetPitch(10f);
                yield return Shoot(b, "x01-at-the-centre-0m-looking-out-bearing-150deg" + tag, true);
                LogVeilColumn(wx, 150.0, tag);
                yield return Settle(b, Looking(At(reach - 200.0), At(3000.0)));
                b.SetPitch(10f);
                yield return Shoot(b, string.Format(ci, "x02-200m-inside-the-rim-{0:F0}m-from-the-centre-looking-out{1}", reach - 200.0, tag), true);
            }

            b.HoldsOverride = null;
            b.SetEyeView(false);
        }

        // The patch through the opening and the cloud's underside below it (looking in at the heart, pitch 4).
        private static readonly (string, int, int)[] PatchPoints =
        {
            ("patch", 800, 60), ("patch-left", 600, 60), ("patch-right", 1000, 60), ("cloud-under", 800, 200), ("cloud-low", 800, 300),
        };

        // A column down the middle of the frame, 30 px apart.
        private static readonly (string, int, int)[] ColumnPoints = MakeColumn();

        private static (string, int, int)[] MakeColumn()
        {
            var list = new System.Collections.Generic.List<(string, int, int)>();
            for (int y = 15; y < 900; y += 30)
            {
                list.Add(("y" + y.ToString(CultureInfo.InvariantCulture), 800, y));
            }

            return list.ToArray();
        }

        // The frame's linear scene values, before the eye's step (its exposure and tone curve), at the
        // given pixels (x right, y down), logged; then the veil's opacity there by the probe (sky: the sky
        // veil's), and the sky's colour without the veil.
        private static IEnumerator ProbeLinear(GlobeProtoBootstrap b, string tag, (string, int, int)[] points)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            bool eye = b.Eye != null && b.Eye.Enabled;
            foreach (int mode in new[] { 0, 2 })
            {
                UnityEngine.Shader.SetGlobalVector("_GlobeWxProbe", new UnityEngine.Vector4(mode, 0f, 0f, 0f));
                if (b.Eye != null)
                {
                    b.Eye.Enabled = false;
                }

                try
                {
                    UnityEngine.Camera cam = PrepareCamera(b);
                    for (int i = 0; i < 4; i++)
                    {
                        b.Frame(0f);
                        cam.Render();
                    }

                    UnityEngine.RenderTexture previous = UnityEngine.RenderTexture.active;
                    UnityEngine.RenderTexture.active = _rt;
                    _hdr.ReadPixels(new UnityEngine.Rect(0, 0, Width, Height), 0, 0, false);
                    UnityEngine.RenderTexture.active = previous;
                    var line = new System.Text.StringBuilder();
                    foreach ((string label, int x, int y) in points)
                    {
                        UnityEngine.Color px = _hdr.GetPixel(x, Height - 1 - y);
                        line.AppendFormat(ci, "{0}({1},{2}) {3:G4} {4:G4} {5:G4}; ", label, x, y, px.r, px.g, px.b);
                    }

                    Debug.Log("[GlobeWeather] PROBE " + tag + (mode == 0 ? " linear scene values: " : " veil opacity: ") + line);
                }
                finally
                {
                    if (b.Eye != null)
                    {
                        b.Eye.Enabled = eye;
                    }

                    UnityEngine.Shader.SetGlobalVector("_GlobeWxProbe", UnityEngine.Vector4.zero);
                }

                yield return null;
            }
        }

        // The shaft's lit face in the frame Shoot has just read (its display values, after the eye's
        // exposure and tone curve): the face is where the cloud's march drew the wall's light (a probe
        // frame, 6, of the wall's share); over it, the linear scene values (before the eye's step) and
        // the display ones, lowest and highest (2nd and 98th percentiles of luminance) and mean; the
        // open sky's mean (all the frame's clear sky through the opening, and the 30 rows just above the
        // face's top edge, as round 15 read it); the face's mean over each.
        private static IEnumerator WallBand(GlobeProtoBootstrap b, string tag)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            int count = Width * Height;
            var display = new float[count];
            var linear = new float[count];
            var mask = new float[count];
            for (int k = 0; k < count; k++)
            {
                UnityEngine.Color px = _hdr.GetPixel(k % Width, k / Width);
                display[k] = 0.2126f * px.r + 0.7152f * px.g + 0.0722f * px.b;
            }

            bool eye = b.Eye != null && b.Eye.Enabled;
            foreach (int mode in new[] { 0, 6 })
            {
                UnityEngine.Shader.SetGlobalVector("_GlobeWxProbe", new UnityEngine.Vector4(mode, 0f, 0f, 0f));
                if (b.Eye != null)
                {
                    b.Eye.Enabled = false;
                }

                try
                {
                    UnityEngine.Camera cam = PrepareCamera(b);
                    // (The cloud's history started over on the probe's frames, and again after them.)
                    if (mode == 6)
                    {
                        b.Weather.CloudPass?.ResetHistory();
                    }

                    for (int i = 0; i < 12; i++)
                    {
                        b.Frame(0f);
                        cam.Render();
                    }

                    UnityEngine.RenderTexture previous = UnityEngine.RenderTexture.active;
                    UnityEngine.RenderTexture.active = _rt;
                    _hdr.ReadPixels(new UnityEngine.Rect(0, 0, Width, Height), 0, 0, false);
                    UnityEngine.RenderTexture.active = previous;
                    for (int k = 0; k < count; k++)
                    {
                        UnityEngine.Color px = _hdr.GetPixel(k % Width, k / Width);
                        if (mode == 0)
                        {
                            linear[k] = 0.2126f * px.r + 0.7152f * px.g + 0.0722f * px.b;
                        }
                        else
                        {
                            mask[k] = px.r;
                        }
                    }
                }
                finally
                {
                    if (b.Eye != null)
                    {
                        b.Eye.Enabled = eye;
                    }

                    UnityEngine.Shader.SetGlobalVector("_GlobeWxProbe", UnityEngine.Vector4.zero);
                    if (mode == 6)
                    {
                        b.Weather.CloudPass?.ResetHistory();
                    }
                }

                yield return null;
            }

            // The face: the wall's share over a half; the open sky: none of it, and above the face's top
            // edge in its column (texture rows run up the frame).
            var faceLin = new System.Collections.Generic.List<float>();
            var faceDisp = new System.Collections.Generic.List<float>();
            double skySum = 0.0, rimSum = 0.0;
            int skyN = 0, rimN = 0;
            for (int x = 0; x < Width; x += 2)
            {
                int top = -1;
                for (int y = 0; y < Height; y += 1)
                {
                    int k = y * Width + x;
                    if (mask[k] > 0.5f)
                    {
                        faceLin.Add(linear[k]);
                        faceDisp.Add(display[k]);
                        top = y;
                    }
                }

                for (int y = Height - 1; y > top && top >= 0; y--)
                {
                    int k = y * Width + x;
                    if (mask[k] < 0.02f)
                    {
                        skySum += linear[k];
                        skyN++;
                        if (y <= top + 30)
                        {
                            rimSum += linear[k];
                            rimN++;
                        }
                    }
                }
            }

            if (faceLin.Count < 100 || skyN == 0 || rimN == 0)
            {
                Debug.Log("[GlobeWeather] WALLBAND " + tag + ": no face found in the frame (" + faceLin.Count + " pixels)");
                yield break;
            }

            faceLin.Sort();
            faceDisp.Sort();
            double Mean(System.Collections.Generic.List<float> v)
            {
                double s = 0.0;
                foreach (float f in v)
                {
                    s += f;
                }

                return s / v.Count;
            }

            float P(System.Collections.Generic.List<float> v, double q) => v[(int)Math.Min(v.Count - 1, Math.Max(0, Math.Round(q * (v.Count - 1))))];
            double sky = skySum / skyN, rim = rimSum / rimN, face = Mean(faceLin);
            Debug.Log(string.Format(ci, "[GlobeWeather] WALLBAND {0}: face {1} px; linear scene lowest {2:G4} highest {3:G4} (2nd/98th pct; min {4:G4} max {5:G4}) mean {6:G4}; display (after the eye's exposure and tone curve) lowest {7:G4} highest {8:G4} mean {9:G4}; open sky's mean {10:G4} (just above the face {11:G4}); the face over the open sky {12:F2} (over the sky just above it {13:F2})",
                tag, faceLin.Count, P(faceLin, 0.02), P(faceLin, 0.98), faceLin[0], faceLin[faceLin.Count - 1], face, P(faceDisp, 0.02), P(faceDisp, 0.98), Mean(faceDisp), sky, rim, face / sky, face / rim));
        }

        // The same frame with the sideways skylight off, then with the rain's grain off (each change alone).
        private static IEnumerator Variants(GlobeProtoBootstrap b, string name)
        {
            GlobeWeather wx = b.Weather;
            wx.SideSkylightOff = true;
            yield return Shoot(b, name + "-SIDEWAYS-SKYLIGHT-OFF", false);
            wx.SideSkylightOff = false;
            wx.RainGrainOff = true;
            yield return Shoot(b, name + "-RAIN-GRAIN-OFF", false);
            wx.RainGrainOff = false;
        }

        // The veil's table along one bearing (degrees from the maps' north), read back: rain, air, seen
        // light, fog optical depths summed out to each row's distance; with the veil's globals.
        private static void LogVeilColumn(GlobeWeather wx, double bearingDegrees, string tag)
        {
            UnityEngine.RenderTexture rt = wx.Maps.VeilTable;
            if (rt == null)
            {
                return;
            }

            var prev = UnityEngine.RenderTexture.active;
            UnityEngine.RenderTexture.active = rt;
            var tex = new UnityEngine.Texture2D(rt.width, rt.height, UnityEngine.TextureFormat.RGBAFloat, false, true);
            tex.ReadPixels(new UnityEngine.Rect(0, 0, rt.width, rt.height), 0, 0);
            tex.Apply(false);
            UnityEngine.RenderTexture.active = prev;
            int x = (int)Math.Round((bearingDegrees / 360.0 + 0.5) % 1.0 * rt.width) % rt.width;
            var line = new System.Text.StringBuilder();
            for (int y = 0; y < rt.height; y += Math.Max(1, rt.height / 16))
            {
                double sEnd = 50.0 * Math.Pow(600.0, (y + 0.5) / rt.height);
                UnityEngine.Color c = tex.GetPixel(x, y);
                line.AppendFormat(CultureInfo.InvariantCulture, "{0:F0}m r{1:F2} a{2:F2} d{3:F2} f{4:F2}; ", sEnd, c.r, c.g, c.b, c.a);
            }

            UnityEngine.Object.DestroyImmediate(tex);
            Debug.Log("[GlobeWeather] VEIL column " + bearingDegrees.ToString("F0", CultureInfo.InvariantCulture) + " deg" + tag + ": " + line
                + " _GlobeParams " + UnityEngine.Shader.GetGlobalVector("_GlobeParams") + " _GlobeWxVeil " + UnityEngine.Shader.GetGlobalVector("_GlobeWxVeil")
                + " _GlobeWxSkyLight " + UnityEngine.Shader.GetGlobalVector("_GlobeWxSkyLight") + " _GlobeWxRain " + UnityEngine.Shader.GetGlobalVector("_GlobeWxRain")
                + " _GlobeWxCloud " + UnityEngine.Shader.GetGlobalVector("_GlobeWxCloud") + " _GlobeHazeColor " + UnityEngine.Shader.GetGlobalVector("_GlobeHazeColor"));
        }

        /// <summary>
        /// Distant showers standing as shafts under their cloud, away from the hold, on climate5's turning
        /// world: two places and hours where the camera's sky is dry and fairly open and the shaped showers
        /// fall 5 to 20 km off, each shot toward the rain with the shafts on and off. Part shafts.
        /// </summary>
        private static IEnumerator ShaftStills(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            int turning = TapeNamed(b, "climate5-turning");
            if (turning < 0)
            {
                Debug.LogError("[GlobeWeather] no climate5-turning tape");
                _failures++;
                yield break;
            }

            Use(b, turning, wx.Tape.FirstDay);
            WeatherTape tape = wx.Tape;
            WeatherQuery q = wx.Query;
            HeightAtlas atlas = b.World.Atlas;
            double rw = b.World.Radius;
            Vec3d holdCentre = b.WeatherHolds.Count > 0 ? b.WeatherHolds[0].Centre : Vec3d.UnitY;
            var picks = new System.Collections.Generic.List<(Vec3d Place, double Day, double Bearing, double Km, double Rate, double Score)>();
            for (int pass = 0; pass < 2; pass++)
            {
                (Vec3d Place, double Day, double Bearing, double Km, double Rate, double Score) best = (Vec3d.UnitY, 0.0, 0.0, 0.0, 0.0, -1.0);
                double span = Math.Min(tape.LastDay - tape.FirstDay, 4.0);
                for (double day = tape.FirstDay + 0.05; day < tape.FirstDay + span; day += 1.0 / 24.0)
                {
                    for (int i = 0; i < 120; i++)
                    {
                        double y = 1.0 - 2.0 * (i + 0.5) / 120.0, r = Math.Sqrt(1.0 - y * y), ph = i * 2.399963229728653;
                        var up = new Vec3d(r * Math.Sin(ph), y, r * Math.Cos(ph));
                        if (atlas.HeightAt(up) < 5.0 || GlobeGeodesy.Angle(up, holdCentre) * rw < 4000.0)
                        {
                            continue;
                        }

                        bool near = false;
                        foreach (var p in picks)
                        {
                            near |= GlobeGeodesy.Angle(up, p.Place) * rw < 5000.0 || Math.Abs(p.Day - day) < 0.3;
                        }

                        if (near || Vec3d.Dot(tape.Frame(tape.FrameIndexAt(day)).SubSolar, up) < 0.25)
                        {
                            continue;
                        }

                        LocalWeather here = q.Sample(GlobeWeatherMaps.PlaceOf(atlas, up), day);
                        if (here.RainRate + here.SnowRate > 0.0 || here.SkyCover > 0.7 || here.Fog > 0.1)
                        {
                            continue;
                        }

                        GlobeWeatherMaps.Axes(up, out Vec3d e, out Vec3d n);
                        for (int k = 0; k < 24; k++)
                        {
                            double bb = 2.0 * Math.PI * k / 24.0;
                            for (double km = 5.0; km <= 20.0; km += 0.5)
                            {
                                Vec3d p = GlobeWeatherMaps.PlaceAt(up, e, n, 1000.0 * km * Math.Sin(bb), 1000.0 * km * Math.Cos(bb), rw);
                                LocalWeather w = q.Sample(GlobeWeatherMaps.PlaceOf(atlas, p), day);
                                double rate = w.RainRate + w.SnowRate;
                                double score = Math.Min(rate, 15.0) * (1.0 - 0.7 * here.SkyCover);
                                if (score > best.Score)
                                {
                                    best = (up, day, bb, km, rate, score);
                                }
                            }
                        }
                    }
                }

                if (best.Score > 0.0)
                {
                    picks.Add(best);
                }
            }

            b.SetEyeView(true);
            int shot = 1;
            foreach (var p in picks)
            {
                Use(b, turning, p.Day);
                double lat = Math.Asin(Math.Max(-1.0, Math.Min(1.0, p.Place.Y))) / GlobeGeodesy.Degrees;
                double lon = Math.Atan2(p.Place.X, p.Place.Z) / GlobeGeodesy.Degrees;
                GlobeWeatherMaps.Axes(p.Place, out Vec3d e, out Vec3d n);
                Vec3d look = GlobeWeatherMaps.PlaceAt(p.Place, e, n, 3000.0 * Math.Sin(p.Bearing), 3000.0 * Math.Cos(p.Bearing), rw);
                yield return Settle(b, Looking(p.Place, look));
                b.SetPitch(4f);
                string name = string.Format(ci, "s0{0}-camera-at-lat{1:F1}-lon{2:F1}-looking-{3:F0}deg-at-rain-{4:F0}km-off-{5:F1}mmh-day{6:F2}", shot, lat, lon, p.Bearing / GlobeGeodesy.Degrees, p.Km, p.Rate, p.Day);
                yield return Shoot(b, name, true);
                LogVeilColumn(wx, p.Bearing / GlobeGeodesy.Degrees, " " + name);
                wx.ShaftsOff = true;
                yield return Shoot(b, name + "-SHAFTS-OFF", true);
                wx.ShaftsOff = false;
                shot++;
            }

            b.SetEyeView(false);
        }

        private static string HoldsText(GlobeWeather wx)
        {
            if (wx.HoldsOff)
            {
                return "OFF";
            }

            var s = new System.Text.StringBuilder();
            foreach (System.Collections.Generic.KeyValuePair<string, double> h in wx.HoldsHere)
            {
                s.AppendFormat(CultureInfo.InvariantCulture, "{0} {1:F0}% ", h.Key, h.Value * 100.0);
            }

            return s.Length > 0 ? s.ToString().Trim() : "none here";
        }
    }
}
