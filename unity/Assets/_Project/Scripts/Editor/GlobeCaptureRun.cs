namespace Tarrock.Editor
{
    using System;
    using System.Collections;
    using System.Collections.Generic;
    using System.Diagnostics;
    using System.Globalization;
    using System.IO;
    using System.Text;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using Unity.Profiling;
    using UnityEngine.Experimental.Rendering;
    using UnityEditor;
    using UnityEngine;
    using Debug = UnityEngine.Debug;
    using Object = UnityEngine.Object;

    /// <summary>
    /// The globe prototype's capture and measurement run, continued across the domain reload
    /// that entering play mode causes (armed through <see cref="SessionState"/>). Once the
    /// bootstrap has built its globes it takes over the frame loop and steps a script one
    /// editor tick at a time (so authored scenes can load, and the layout's draws are
    /// submitted once a frame): it poses the walker and the clock for each review frame,
    /// renders the active camera at 1600x900 and writes a PNG; it measures frame time (CPU
    /// frame + render + GPU wait, forced by a one-pixel read back) and what is drawn, walking
    /// from the spawn at R_w 12 km and 8 km and riding the whole road at 12 km. Then it exits.
    /// </summary>
    [InitializeOnLoad]
    internal static partial class GlobeCaptureRun
    {
        private const string ArmedKey = "Tarrock.GlobeCaptureRun.Armed";
        private const string ModeKey = "Tarrock.GlobeCaptureRun.Mode";
        private const string StartKey = "Tarrock.GlobeCaptureRun.Start";
        private const string DirectoryVariable = "TARROCK_CAPTURE_DIR";
        private const string DefaultDirectory = "/tmp/claude-1000/s/968945112312/scratchpad/globe-build3/captures";
        private const int Width = 1600;
        private const int Height = 900;
        private const double TimeoutSeconds = 5400.0;
        private const int WarmFrames = 30;
        private const int MeasuredFrames = 900;
        private const double RideStepMetres = 5.0;
        private const double R = GlobeTerrainField.ReferenceRadius;

        private static readonly Stack<IEnumerator> Script = new Stack<IEnumerator>();
        private static bool _started;
        private static int _failures;
        private static RenderTexture _rt;
        private static Texture2D _shot;
        private static Texture2D _pixel;
        private static Texture2D _hdr;
        private static Color32[] _encoded;
        private static string _dir;
        private static Font _font;
        private static Material _textMaterial;
        private static readonly StringBuilder Text = new StringBuilder(1024);

        static GlobeCaptureRun()
        {
            if (SessionState.GetBool(ArmedKey, false))
            {
                EditorApplication.update += Tick;
            }
        }

        public static void Arm() => Arm(string.Empty);

        /// <summary>Arm a run: the review frames (empty mode) or "lights" (the near-field lights experiment).</summary>
        public static void Arm(string mode)
        {
            SessionState.SetString(ModeKey, mode ?? string.Empty);
            SessionState.SetBool(ArmedKey, true);
            SessionState.SetFloat(StartKey, (float)EditorApplication.timeSinceStartup);
            EditorApplication.update += Tick;
        }

        private static void Tick()
        {
            if (EditorApplication.timeSinceStartup - SessionState.GetFloat(StartKey, 0f) > TimeoutSeconds)
            {
                Finish(2, "timed out");
                return;
            }

            if (!EditorApplication.isPlaying)
            {
                return;
            }

            if (!_started)
            {
                var bootstrap = Object.FindAnyObjectByType<GlobeProtoBootstrap>();
                if (bootstrap == null || !bootstrap.IsBuilt)
                {
                    return;
                }

                string mode = SessionState.GetString(ModeKey, string.Empty);
                Script.Push(mode == "lights" ? RunLights(bootstrap) : mode == "fire" ? RunFire(bootstrap) : mode == "weather" ? RunWeather(bootstrap) : Run(bootstrap));
                _started = true;
            }

            // Step the script to its next "yield return null" (one per editor tick); a yielded
            // enumerator is run as a nested step.
            try
            {
                while (Script.Count > 0)
                {
                    IEnumerator top = Script.Peek();
                    if (top.MoveNext())
                    {
                        if (top.Current is IEnumerator nested)
                        {
                            Script.Push(nested);
                            continue;
                        }

                        return;
                    }

                    Script.Pop();
                }
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCapture] threw: " + e);
                Cleanup();
                Finish(2, "failed");
                return;
            }

            Cleanup();
            Finish(_failures == 0 ? 0 : 1, _failures == 0 ? "done" : "failed");
        }

        private static void Finish(int code, string why)
        {
            EditorApplication.update -= Tick;
            SessionState.SetBool(ArmedKey, false);
            Debug.Log("[GlobeCapture] " + why + ", exit " + code);
            EditorApplication.Exit(code);
        }

        private static void Cleanup()
        {
            var b = Object.FindAnyObjectByType<GlobeProtoBootstrap>();
            if (b != null && b.IsBuilt)
            {
                b.ActiveCamera.targetTexture = null;

                // Put the shared URP asset's shadow settings back before the editor exits.
                b.Lights?.Dispose();
            }

            if (_rt != null)
            {
                _rt.Release();
                Object.DestroyImmediate(_rt);
            }

            if (_shot != null)
            {
                Object.DestroyImmediate(_shot);
            }

            if (_pixel != null)
            {
                Object.DestroyImmediate(_pixel);
            }

            if (_hdr != null)
            {
                Object.DestroyImmediate(_hdr);
            }

            if (_textMaterial != null)
            {
                Object.DestroyImmediate(_textMaterial);
            }
        }

        /// <summary>Check the shaders, make the render target, and let the spawn hamlet load.</summary>
        private static IEnumerator Begin(GlobeProtoBootstrap b)
        {
            ShaderUtil.allowAsyncCompilation = false;
            foreach (string guid in AssetDatabase.FindAssets("t:Shader", new[] { "Assets/_Project/Shaders/Globe" }))
            {
                var shader = AssetDatabase.LoadAssetAtPath<Shader>(AssetDatabase.GUIDToAssetPath(guid));
                if (shader == null || ShaderUtil.ShaderHasError(shader))
                {
                    Debug.LogError("[GlobeCapture] shader has errors: " + AssetDatabase.GUIDToAssetPath(guid));
                    _failures++;
                    yield break;
                }
            }

            _dir = Environment.GetEnvironmentVariable(DirectoryVariable);
            if (string.IsNullOrEmpty(_dir))
            {
                _dir = DefaultDirectory;
            }

            Directory.CreateDirectory(_dir);

            // The earlier runs measure the clear world: the weather is off for them (RunWeather turns it on).
            b.Weather.Enabled = false;
            b.ExternallyDriven = true;
            b.CamerasManual = true;
            b.DrivenMove = Vector2.zero;
            // The camera renders into the pipeline's own HDR colour format, as it does to the screen
            // (URP takes a target texture's format for its whole frame: an 8-bit target would clip
            // the scene's linear light before the eye's step). The eye's step writes linear values
            // whose sRGB encoding is the picture; they are encoded on the CPU for the PNG.
            _rt = new RenderTexture(Width, Height, GraphicsFormat.B10G11R11_UFloatPack32, GraphicsFormat.D24_UNorm_S8_UInt) { antiAliasing = 4 };
            _rt.Create();
            _shot = new Texture2D(Width, Height, TextureFormat.RGB24, false, false);
            _hdr = new Texture2D(Width, Height, TextureFormat.RGBAFloat, false, true);
            _pixel = new Texture2D(1, 1, TextureFormat.RGB24, false, false);
            CultureInfo ci = CultureInfo.InvariantCulture;
            Debug.Log(string.Format(ci, "[GlobeCapture] GPU {0} ({1}, {2}); reversed Z {3}; build {4:F0} ms; atlas {5:F1} MB CPU (same again on the GPU); road slice planned and laid out in {6:F0} ms",
                SystemInfo.graphicsDeviceName, SystemInfo.graphicsDeviceType, SystemInfo.graphicsDeviceVersion,
                SystemInfo.usesReversedZBuffer, b.BuildMilliseconds, b.AtlasMegabytes, b.LayoutMilliseconds));
            LogMemory(b);

            // Let the spawn hamlet load before any frame is taken.
            b.Teleport(b.World.Field.Spawn);
            for (int i = 0; i < 600 && (b.AuthoredScenes.Busy || b.AuthoredScenes.Loaded == 0); i++)
            {
                b.Frame(0f);
                yield return null;
            }

            Debug.Log("[GlobeCapture] authored scenes loaded: " + b.AuthoredScenes.Loaded + " of " + b.AuthoredScenes.Count);
        }

        private static IEnumerator Run(GlobeProtoBootstrap b)
        {
            yield return Begin(b);
            if (_failures > 0)
            {
                yield break;
            }

            GlobeRoute route = b.Route;
            GlobePath road = route.Road;
            GlobeTerrainField field = b.World.Field;
            GlobePose spawn = field.Spawn;
            Vec3d sun = b.Sky.At(GlobePlace.FromDirection(spawn.Position)).SunDirection;
            CultureInfo ci = CultureInfo.InvariantCulture;

            // ---- Piece 2's frames ---------------------------------------------------------
            b.SetLens(true);
            b.Teleport(spawn);
            b.SetPitch(-6f);
            yield return Shoot(b, "01-spawn-day");
            b.SetLens(false);
            yield return Shoot(b, "02-spawn-lens-off");
            b.SetLens(true);
            b.SetWalkedRadius(GlobeProtoBootstrap.WalkedRadiusSmall);
            yield return Shoot(b, "09-spawn-8km");
            b.SetWalkedRadius(GlobeProtoBootstrap.WalkedRadiusMain);
            b.Teleport(spawn.FacingTowards(field.PeakPlace(0)));
            b.SetPitch(1f);
            yield return Shoot(b, "03-toward-mountain");
            b.Teleport(spawn.Turned(Math.PI));
            b.SetPitch(-1f);
            yield return Shoot(b, "03b-sea-horizon");

            double alt0 = b.Sky.At(GlobePlace.FromDirection(spawn.Position)).SunAltitude;
            Vec3d toNight = GlobeGeodesy.Tangentize(-sun, spawn.Position);
            Vec3d dusk = GlobeGeodesy.Step(spawn.Position, toNight, alt0 - 0.8 * GlobeGeodesy.Degrees).Normalized();
            b.Teleport(new GlobePose(dusk, GlobeGeodesy.Tangentize(sun, dusk)));
            b.SetPitch(0f);
            yield return Shoot(b, "04-terminator");

            SkyAnswer probe = b.Sky.At(GlobePlace.FromDirection(spawn.Position));
            Vec3d under = probe.MoonDirection;
            Vec3d away = GlobeGeodesy.NorthAt(under);
            GlobePose night = default;
            for (int deg = 5; deg <= 85; deg++)
            {
                Vec3d q = GlobeGeodesy.Step(under, away, deg * GlobeGeodesy.Degrees).Normalized();
                SkyAnswer a = b.Sky.At(GlobePlace.FromDirection(q));
                night = new GlobePose(q, GlobeGeodesy.BearingVector(q, a.MoonAzimuth));
                if (a.MoonAltitude < 24.0 * GlobeGeodesy.Degrees)
                {
                    break;
                }
            }

            b.Teleport(night);
            b.SetPitch(9f);
            yield return Shoot(b, "05-night-red-moon");
            b.Teleport(spawn);
            b.SetOrrery(true);
            yield return Shoot(b, "07-orrery");
            b.SetOrrery(false);

            // ---- The road slice, all three bound (the held sun: the spawn's light) ---------
            GlobePose hamletView = RoadPose(road, 40.0, 0.0);
            b.SetEyeView(true);
            b.Teleport(hamletView);
            b.SetPitch(-2f);
            yield return Settle(b, hamletView);
            yield return Shoot(b, "10-hamlet-day");
            b.SetLens(false);
            yield return Shoot(b, "21-hamlet-lens-off");
            b.SetLens(true);

            // The inn, stable and well, from the road before them.
            GlobeSite inn = route.Site(GlobeSiteKind.Inn);
            double innAlong = AlongOf(road, inn.Place);
            Vec3d innFrom = road.PointAt(innAlong - 55.0 / R);
            b.Teleport(new GlobePose(innFrom, GlobeGeodesy.Towards(innFrom, inn.Place)).Turned(-12.0 * GlobeGeodesy.Degrees));
            b.SetPitch(-1f);
            yield return Shoot(b, "14-inn-stable-well");

            // The Card House from beside its footpath, a little off its axis.
            GlobeSite card = route.Site(GlobeSiteKind.CardHouse);
            double pathAlong = route.Footpath.Length - 42.0 / R;
            Vec3d onPath = route.Footpath.PointAt(pathAlong);
            Vec3d cardFrom = GlobeGeodesy.Step(onPath, GlobeGeodesy.RightOf(onPath, route.Footpath.TangentAt(pathAlong)), 16.0 / R).Normalized();
            b.Teleport(new GlobePose(cardFrom, GlobeGeodesy.Towards(cardFrom, card.Place)));
            b.SetPitch(7f);
            yield return Shoot(b, "15-cardhouse-footpath");

            // The village from the lookout hill about a kilometre off: from the top, walked out
            // towards the village until the hill's own brow no longer hides it.
            GlobeSite look = route.Site(GlobeSiteKind.Lookout);
            Vec3d villageMiddle = road.PointAt(road.Length - 80.0 / R);
            Vec3d hill = ClearSight(b.World.Atlas, look.Place, villageMiddle);
            b.Teleport(new GlobePose(hill, GlobeGeodesy.Towards(hill, villageMiddle)));
            double drop = b.World.Atlas.GroundAt(hill) - b.World.Atlas.GroundAt(villageMiddle);
            double far = R * GlobeGeodesy.Angle(hill, villageMiddle);
            b.SetPitch((float)(-Math.Atan2(drop, far) / GlobeGeodesy.Degrees) + 4f);
            Debug.Log(string.Format(ci, "[GlobeCapture] lookout {0:F0} m from the village, {1:F0} m above it", far, drop));
            yield return Shoot(b, "16-village-from-hill");

            // The road to the horizon with its posts (the first post 25 m ahead).
            b.Teleport(RoadPose(road, 975.0, -0.4));
            b.SetPitch(-1.5f);
            yield return Shoot(b, "17-road-to-horizon");

            // The ground close up at the road's edge.
            GlobePose verge = RoadPose(road, 1500.0, 3.4);
            b.Teleport(verge);
            b.SetPitch(-58f);
            yield return Shoot(b, "18-ground-closeup");
            b.SetPitch(-24f);
            yield return Shoot(b, "18b-ground-near");

            // The boat from the shore.
            Vec3d shore = GlobeGeodesy.Step(spawn.Position, -spawn.Heading, 12.0 / R).Normalized();
            b.Teleport(new GlobePose(shore, GlobeGeodesy.Towards(shore, route.BoatPlace)));
            b.SetPitch(-2f);
            yield return Shoot(b, "19-boat-from-shore");

            // Woods: inside one, then a wood's edge from 150 m and 600 m across open ground.
            var trees = new TreeIndex(b.Layout);
            b.Teleport(trees.Inside(road));
            b.SetPitch(5f);
            yield return Shoot(b, "11-inside-wood");
            GlobePose near150 = trees.Across(road, 150.0, b.World.Atlas);
            b.Teleport(near150);
            b.SetPitch(1f);
            yield return Shoot(b, "12-wood-150m");

            // The same wood from 600 m: back away from it along the same line.
            Vec3d back600 = GlobeGeodesy.Step(near150.Position, -near150.Heading, 450.0 / R).Normalized();
            Vec3d woodEdge = GlobeGeodesy.Step(near150.Position, near150.Heading, 150.0 / R).Normalized();
            b.Teleport(new GlobePose(back600, GlobeGeodesy.Towards(back600, woodEdge)));
            b.SetPitch(-0.3f);
            yield return Shoot(b, "13-wood-600m");

            b.SetEyeView(false);

            // ---- Measurements, all three bound ---------------------------------------------
            yield return Measure(b, GlobeProtoBootstrap.WalkedRadiusMain, true);
            yield return Measure(b, GlobeProtoBootstrap.WalkedRadiusSmall, true);
            yield return Measure(b, GlobeProtoBootstrap.WalkedRadiusMain, false);
            b.SetWalkedRadius(GlobeProtoBootstrap.WalkedRadiusMain);
            b.SetLens(true);
            yield return Ride(b, road);
            yield return Breakdown(b, RoadPose(road, 1500.0, 0.0));
            yield return Breakdown(b, RoadPose(road, 40.0, 0.0));

            // ---- Released: the sun later; night under the moon; the terminator -------------
            b.Sky.ReleaseSun();
            b.Sky.AdvanceHours(4.0);
            b.Teleport(spawn);
            b.SetPitch(-6f);
            yield return Shoot(b, "06-sun-released-later");

            b.Sky.ReleaseDeath();
            b.Sky.ReleaseMoon();
            b.SetEyeView(true);
            b.Teleport(hamletView);
            b.SetPitch(-2f);
            Vec3d hamlet = route.Site(GlobeSiteKind.Hamlet).Place;
            if (AdvanceUntil(b, hamlet, a => a.Band == SkyBand.Night && a.MoonAltitude > 18.0 * GlobeGeodesy.Degrees
                                                && GlobeSkyLight.LitFraction(a) > 0.55 && a.MoonShadow < 0.2, 0.25, 4000))
            {
                yield return Settle(b, hamletView);
                yield return Shoot(b, "20-hamlet-night-moon");
            }
            else
            {
                Debug.LogError("[GlobeCapture] found no moonlit night at the hamlet");
                _failures++;
            }

            if (AdvanceUntil(b, hamlet, a => a.Band != SkyBand.Night && a.SunAltitude > 1.0 * GlobeGeodesy.Degrees && a.SunAltitude < 4.5 * GlobeGeodesy.Degrees, 0.05, 6000))
            {
                yield return Shoot(b, "22-hamlet-terminator");
            }
            else
            {
                Debug.LogError("[GlobeCapture] found no low sun at the hamlet");
                _failures++;
            }

            b.SetEyeView(false);
            b.Sky.AdvanceHours(36.0);
            b.SetOrrery(true);
            yield return Shoot(b, "08-orrery-released");
            b.SetOrrery(false);

            // ---- The sky physics pass: the sun's disc, the held pole, eclipses, the umbra ----
            yield return SkyPhysicsShots(b, hamletView);

            // ---- The moon orbit pass: the moon the physics gives -----------------------------
            yield return MoonOrbitShots(b, hamletView);
        }

        /// <summary>
        /// The sky physics pass's frames (technical.md §Time, "The sky port"): the sun's disc high
        /// over the hamlet; then the sky started over with all three bound, the held sun on the
        /// south pole's horizon; the Moon released alone and a partial and a total eclipse of the
        /// held sun found ahead and seen from the ground; and the free moon half in the world's
        /// shadow by night. All but the first carry the readout.
        /// </summary>
        private static IEnumerator SkyPhysicsShots(GlobeProtoBootstrap b, GlobePose hamletView)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            double deg = GlobeGeodesy.Degrees;
            b.SetOrrery(false);
            b.SetEyeView(true);

            // (a) The sun high over the hamlet, as the released sky brings it: the first instant
            // ahead it stands 40 degrees up there, or the day's highest if it never climbs so far.
            Vec3d hamlet = hamletView.Position;
            double now = b.Sky.InstantDays;
            Func<double, SkyAnswer> atHamlet = t => SkyQuery.At(b.Sky.Definition, b.Sky.Stamps, GlobePlace.FromDirection(hamlet), t);
            double high = double.NaN, best = double.NegativeInfinity, bestT = now;
            for (double t = now; t < now + 2.0; t += 0.001)
            {
                SkyAnswer a = atHamlet(t);
                if (a.EclipseCoverage > 0.0)
                {
                    continue;
                }

                if (a.SunAltitude >= 40.0 * deg)
                {
                    high = t;
                    break;
                }

                if (a.SunAltitude > best)
                {
                    best = a.SunAltitude;
                    bestT = t;
                }
            }

            AdvanceTo(b, double.IsNaN(high) ? bestT : high);
            SkyAnswer sunHigh = atHamlet(b.Sky.InstantDays);
            b.Teleport(hamletView.Facing(sunHigh.SunAzimuth));
            b.SetPitch((float)Math.Max(0.0, sunHigh.SunAltitude / deg - 22.0));
            yield return Settle(b, b.Walker.Pose);
            yield return Shoot(b, "30-hamlet-high-sun");

            // The same frame with the ink outlines on, for comparison (they are off by default).
            b.SetOutlines(true);
            yield return Shoot(b, "30b-hamlet-high-sun-outlines");
            b.SetOutlines(false);

            // (b) The held sky at the south pole: the sun on the horizon, more than half its disc
            // showing (lifted by the air), and the band says day.
            b.RestartSky();
            Vec3d pole = GlobeGeodesy.FromLatLon(-89.99 * deg, 0.0);
            SkyAnswer atPole = b.Sky.At(GlobePlace.FromDirection(pole));
            b.Teleport(new GlobePose(pole, GlobeGeodesy.BearingVector(pole, atPole.SunAzimuth)));
            b.SetPitch(0.5f);
            yield return Settle(b, b.Walker.Pose);
            yield return Shoot(b, "31-south-pole-held-sun", true);

            // (c, d) The Moon released, the Sun held: the first instant ahead the moon's shadow
            // axis meets the ground where the sun stands 26 to 37 degrees up. That place sees a
            // total eclipse then; a little earlier, the moon has half the sun.
            b.Sky.ReleaseMoon();
            SkyDefinition def = b.Sky.Definition;
            ReleaseStamps stamps = b.Sky.Stamps;
            now = b.Sky.InstantDays;
            double total = double.NaN;
            Vec3d under = default;
            for (double t = now + 0.2; t < now + 80.0 && double.IsNaN(total); t += 0.0005)
            {
                SkyAnswer g = SkyQuery.At(def, stamps, GlobePlace.FromDirection(Vec3d.UnitY), t);
                Vec3d m = g.MoonCentre;
                Vec3d s = g.SunDirection;
                double along = Vec3d.Dot(m, s);
                double off = (m - s * along).Length;
                if (along > 1.0 && off > 0.8 && off < 0.9)
                {
                    total = t;
                    under = (m - s * (along - Math.Sqrt(1.0 - off * off))).Normalized();
                }
            }

            if (double.IsNaN(total))
            {
                Debug.LogError("[GlobeCapture] found no eclipse of the held sun");
                _failures++;
            }
            else
            {
                GlobePlace underPlace = GlobePlace.FromDirection(under);
                double partial = total;
                while (partial > now && SkyQuery.At(def, stamps, underPlace, partial).EclipseCoverage >= 0.5)
                {
                    partial -= 0.00002;
                }

                Debug.Log(string.Format(ci, "[GlobeCapture] eclipse of the held sun: total at day {0:F5} at lat {1:F2} lon {2:F2}; half covered at day {3:F5}",
                    total, underPlace.Latitude / deg, underPlace.Longitude / deg, partial));
                AdvanceTo(b, partial);
                SkyAnswer e = b.Sky.At(underPlace);
                b.Teleport(new GlobePose(under, GlobeGeodesy.BearingVector(under, e.SunAzimuth)));
                b.SetPitch((float)(e.SunAltitude / deg - 12.0));
                yield return Settle(b, b.Walker.Pose);
                yield return Shoot(b, "32-eclipse-partial", true);
                AdvanceTo(b, total);
                yield return Shoot(b, "33-eclipse-maximum", true);
            }

            // (e) The free moon half in the world's shadow, seen by night about 30 degrees up.
            now = b.Sky.InstantDays;
            double halfRed = double.NaN;
            for (double t = now + 0.01; t < now + 80.0 && double.IsNaN(halfRed); t += 0.0005)
            {
                double shadow = SkyQuery.At(def, stamps, GlobePlace.FromDirection(Vec3d.UnitY), t).MoonShadow;
                if (shadow > 0.4 && shadow < 0.6)
                {
                    halfRed = t;
                }
            }

            GlobePose moonView = default;
            bool seen = false;
            if (!double.IsNaN(halfRed))
            {
                SkyAnswer g = SkyQuery.At(def, stamps, GlobePlace.FromDirection(Vec3d.UnitY), halfRed);
                Vec3d below = g.MoonDirection;
                foreach (Vec3d away in new[] { GlobeGeodesy.NorthAt(below), -GlobeGeodesy.NorthAt(below), GlobeGeodesy.EastAt(below), -GlobeGeodesy.EastAt(below) })
                {
                    for (double a = 1.0; a < 80.0 && !seen; a += 0.5)
                    {
                        Vec3d q = GlobeGeodesy.Step(below, away, a * deg).Normalized();
                        SkyAnswer h = SkyQuery.At(def, stamps, GlobePlace.FromDirection(q), halfRed);
                        if (h.MoonAltitude < 30.0 * deg)
                        {
                            if (h.Band == SkyBand.Night)
                            {
                                moonView = new GlobePose(q, GlobeGeodesy.BearingVector(q, h.MoonAzimuth));
                                seen = true;
                            }

                            break;
                        }
                    }

                    if (seen)
                    {
                        break;
                    }
                }
            }

            if (seen)
            {
                AdvanceTo(b, halfRed);
                SkyAnswer h = b.Sky.At(GlobePlace.FromDirection(moonView.Position));
                b.Teleport(moonView);
                b.SetPitch((float)(h.MoonAltitude / deg - 10.0));
                yield return Settle(b, moonView);
                yield return Shoot(b, "34-moon-half-in-shadow", true);
            }
            else
            {
                Debug.LogError("[GlobeCapture] found no night with the moon half in the world's shadow");
                _failures++;
            }

            b.SetEyeView(false);
        }

        /// <summary>
        /// The moon orbit pass's frames (world.md §Time, "The moon"; technical.md §Time, "The sky
        /// port"), all with the readout: (a) the bound red moon overhead at the Mirrormarsh's
        /// place, held sky; (d, e) the Moon let go alone, its first eclipse over the Noonlands at
        /// its greatest and twelve minutes before, looking straight up through a narrow lens;
        /// then the Sun, Death and the Moon let go at one clock noon and, in the order the clock
        /// reaches them: (g) the hamlet by night under the far moon, (b) the near moon high over
        /// the Mirrormarsh's place, (f) the hamlet under the near moon, (c) the far moon high
        /// over the Mirrormarsh's place (b and c alike framed: the same place and lens, centred
        /// on the moon); and (h) the orrery showing the free moon's orbit. The Sun and Death are
        /// let go too because, with the year held, the sun keeps its place among the stars, the
        /// perigee lies on the night side and the apogee by the sun: no night ever sees the far
        /// moon.
        /// </summary>
        private static IEnumerator MoonOrbitShots(GlobeProtoBootstrap b, GlobePose hamletView)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            double deg = GlobeGeodesy.Degrees;
            Camera cam = b.ActiveCamera;
            float fov = cam.fieldOfView;
            b.SetOrrery(false);
            b.SetEyeView(true);
            SkyDefinition def = b.Sky.Definition;
            Vec3d marsh = GlobeGeodesy.FromLatLon(0.0, Math.PI);
            Vec3d noon = GlobeGeodesy.FromLatLon(0.0, 0.0);
            var marshPlace = GlobePlace.FromDirection(marsh);
            var noonPlace = GlobePlace.FromDirection(noon);

            // (a) The bound moon, held sky, straight over the Mirrormarsh's place.
            b.RestartSky();
            b.Teleport(new GlobePose(marsh, GlobeGeodesy.NorthAt(marsh)));
            b.SetSkyPitch(84f);
            yield return Settle(b, b.Walker.Pose);
            yield return Shoot(b, "40-bound-moon-overhead", true);

            // (d, e) The Moon let go alone: its first pass of the held sun, from the Noonlands.
            b.RestartSky();
            b.Sky.ReleaseMoon();
            ReleaseStamps stamps = b.Sky.Stamps;
            double now = b.Sky.InstantDays;
            // Greatest: the most covered, and while the sun is wholly covered, the centres nearest
            // (the middle of totality, not its first instant).
            Vec3d noonEye = noonPlace.Up;
            double greatest = Best(def, stamps, noonPlace, now, now + def.MoonMonthDays, 0.1 / 1440.0, a => a.EclipseCoverage > 0.0,
                a => a.EclipseCoverage - 1e-3 * Math.Acos(Math.Max(-1.0, Math.Min(1.0, Vec3d.Dot((a.MoonCentre - noonEye).Normalized(), a.SunDirection)))));
            if (double.IsNaN(greatest))
            {
                Debug.LogError("[GlobeCapture] found no eclipse over the Noonlands in the first month");
                _failures++;
            }
            else
            {
                double before = greatest - 12.0 / 1440.0;
                SkyAnswer g = SkyQuery.At(def, stamps, noonPlace, greatest);
                Debug.Log(string.Format(ci, "[GlobeCapture] the Moon's first pass of the held sun: greatest {0:F4} days after the release, {1:F3} covered, moon {2:F3} radii out; twelve minutes before, {3:F3}",
                    greatest - now, g.EclipseCoverage, g.MoonDistance, SkyQuery.At(def, stamps, noonPlace, before).EclipseCoverage));
                cam.fieldOfView = 15f;
                b.Teleport(new GlobePose(noon, GlobeGeodesy.NorthAt(noon)));
                b.SetSkyPitch(89f);
                AdvanceTo(b, before);
                yield return Settle(b, b.Walker.Pose);
                yield return Shoot(b, "44-first-eclipse-partial", true);
                AdvanceTo(b, greatest);
                yield return Shoot(b, "43-first-eclipse-greatest", true);
                cam.fieldOfView = fov;
            }

            // The Sun, Death and the Moon let go at one clock noon (the Mirrormarsh's midnight).
            b.RestartSky();
            b.Sky.ReleaseSun();
            b.Sky.ReleaseDeath();
            b.Sky.ReleaseMoon();
            stamps = b.Sky.Stamps;
            now = b.Sky.InstantDays;
            Vec3d hamlet = hamletView.Position;
            var hamletPlace = GlobePlace.FromDirection(hamlet);
            double nearLimit = def.BoundMoonDistance + 0.05, farLimit = def.MoonFarDistance - 0.05;
            Func<SkyAnswer, bool> night = a => a.Band == SkyBand.Night && a.MoonShadow == 0.0;
            Func<SkyAnswer, bool> fullish = a => night(a) && GlobeSkyLight.LitFraction(a) > 0.75 && a.MoonAltitude > 15.0 * deg;
            Func<SkyAnswer, double> height = a => a.MoonAltitude;
            const double Step = 0.5 / 1440.0;
            var frames = new List<KeyValuePair<double, string>>
            {
                new KeyValuePair<double, string>(Best(def, stamps, marshPlace, now, now + 60.0, Step, a => night(a) && a.MoonDistance < nearLimit, height), "41-free-moon-nearest"),
                new KeyValuePair<double, string>(Best(def, stamps, marshPlace, now, now + 60.0, Step, a => night(a) && a.MoonDistance > farLimit, height), "42-free-moon-farthest"),
                new KeyValuePair<double, string>(Best(def, stamps, hamletPlace, now, now + 60.0, Step, a => fullish(a) && a.MoonDistance < def.BoundMoonDistance + 0.25, height), "45-hamlet-near-moon"),
                new KeyValuePair<double, string>(Best(def, stamps, hamletPlace, now, now + 60.0, Step, a => fullish(a) && a.MoonDistance > def.MoonFarDistance - 0.25, height), "46-hamlet-far-moon")
            };
            frames.Sort((x, y) => x.Key.CompareTo(y.Key));
            foreach (KeyValuePair<double, string> frame in frames)
            {
                if (double.IsNaN(frame.Key))
                {
                    Debug.LogError("[GlobeCapture] found no instant for " + frame.Value);
                    _failures++;
                    continue;
                }

                AdvanceTo(b, frame.Key);
                if (frame.Value.Contains("free-moon"))
                {
                    SkyAnswer m = b.Sky.At(marshPlace);
                    b.Teleport(new GlobePose(marsh, GlobeGeodesy.BearingVector(marsh, m.MoonAzimuth)));
                    b.SetSkyPitch((float)(m.MoonAltitude / deg));
                }
                else
                {
                    b.Teleport(hamletView);
                    b.SetPitch(-2f);
                }

                yield return Settle(b, b.Walker.Pose);
                yield return Shoot(b, frame.Value, true);
            }

            // (h) The orrery, the moon free: its orbit drawn whole.
            b.SetEyeView(false);
            b.Teleport(hamletView);
            b.SetOrrery(true);
            yield return Shoot(b, "47-orrery-moon-orbit", true);
            b.SetOrrery(false);
        }

        /// <summary>The instant in [from, to) passing <paramref name="accept"/> with the highest <paramref name="score"/>; NaN if none does.</summary>
        private static double Best(
            SkyDefinition def, ReleaseStamps stamps, GlobePlace place, double from, double to, double step,
            Func<SkyAnswer, bool> accept, Func<SkyAnswer, double> score)
        {
            double best = double.NaN, bestScore = double.NegativeInfinity;
            for (double t = from; t < to; t += step)
            {
                SkyAnswer a = SkyQuery.At(def, stamps, place, t);
                if (accept(a))
                {
                    double v = score(a);
                    if (v > bestScore)
                    {
                        bestScore = v;
                        best = t;
                    }
                }
            }

            return best;
        }

        /// <summary>Move the clock forward to <paramref name="instantDays"/> (never back).</summary>
        private static void AdvanceTo(GlobeProtoBootstrap b, double instantDays)
        {
            double hours = (instantDays - b.Sky.InstantDays) * 24.0;
            if (hours > 0.0)
            {
                b.Sky.AdvanceHours(hours);
            }
        }

        /// <summary>Step the clock until the sky over <paramref name="place"/> passes the test; false if it never does.</summary>
        private static bool AdvanceUntil(GlobeProtoBootstrap b, Vec3d place, Func<SkyAnswer, bool> test, double stepHours, int steps)
        {
            for (int i = 0; i < steps; i++)
            {
                SkyAnswer a = b.Sky.At(GlobePlace.FromDirection(place));
                if (test(a))
                {
                    Debug.Log(string.Format(CultureInfo.InvariantCulture,
                        "[GlobeCapture] sky at the hamlet: band {0}, sun {1:F1} deg, moon {2:F1} deg, {3} lit {4:F2}, shadow {5:F2}, day {6} hour {7:F2}",
                        a.Band, a.SunAltitude / GlobeGeodesy.Degrees, a.MoonAltitude / GlobeGeodesy.Degrees, a.MoonPhase,
                        GlobeSkyLight.LitFraction(a), a.MoonShadow, b.Clock.Day, b.Clock.HourOfDay));
                    return true;
                }

                b.Sky.AdvanceHours(stepHours);
            }

            return false;
        }

        /// <summary>A few frames at a pose, so a scene that comes into reach is loaded and drawn.</summary>
        private static IEnumerator Settle(GlobeProtoBootstrap b, GlobePose pose)
        {
            b.Teleport(pose);
            for (int i = 0; i < 300; i++)
            {
                b.Frame(0f);
                if (!b.AuthoredScenes.Busy && i > 2)
                {
                    break;
                }

                yield return null;
            }
        }

        private static GlobePose RoadPose(GlobePath road, double alongMetres, double lateralMetres)
        {
            double u = alongMetres / R;
            Vec3d p = road.Offset(u, lateralMetres / R);
            return new GlobePose(p, road.TangentAt(u));
        }

        private static double AlongOf(GlobePath road, Vec3d place)
        {
            road.Nearest(place, out double along);
            return along;
        }

        /// <summary>
        /// From <paramref name="top"/> towards <paramref name="target"/>, the first place from
        /// whose eye the target stands at least 2 degrees above the nearer half of the ground between (heights
        /// as the lens draws them: nearly flat).
        /// </summary>
        private static Vec3d ClearSight(HeightAtlas atlas, Vec3d top, Vec3d target)
        {
            Vec3d dir = GlobeGeodesy.Towards(top, target);
            double total = R * GlobeGeodesy.Angle(top, target);
            double targetH = atlas.GroundAt(target) + 4.0;
            for (double m = 0.0; m < 0.6 * total; m += 10.0)
            {
                Vec3d from = GlobeGeodesy.Step(top, dir, m / R).Normalized();
                double eye = atlas.GroundAt(from) + GlobeWalker.EyeHeight;
                double span = total - m;
                double targetAngle = Math.Atan2(targetH - eye, span);
                double ground = double.MinValue;
                for (double t = 5.0; t < 0.5 * span; t += 5.0)
                {
                    Vec3d q = GlobeGeodesy.Step(from, GlobeGeodesy.Towards(from, target), t / R).Normalized();
                    ground = Math.Max(ground, Math.Atan2(atlas.GroundAt(q) - eye, t));
                }

                if (targetAngle - ground > 2.0 * GlobeGeodesy.Degrees)
                {
                    return from;
                }
            }

            return top;
        }

        /// <summary>The layout's trees in 20 m buckets of the plane at the road's middle, for choosing where to stand.</summary>
        private sealed class TreeIndex
        {
            private const double Bucket = 20.0;
            private readonly Dictionary<long, List<Vec3d>> _buckets = new Dictionary<long, List<Vec3d>>();
            private readonly Vec3d _origin;
            private readonly Vec3d _east;
            private readonly Vec3d _north;

            public TreeIndex(GlobeLayout layout)
            {
                _origin = layout.Placements[layout.Placements.Count / 2].Place;
                _east = GlobeGeodesy.EastAt(_origin);
                _north = GlobeGeodesy.NorthAt(_origin);
                foreach (GlobePlacement p in layout.Placements)
                {
                    if (p.Asset > GlobeAsset.TreeConifer)
                    {
                        continue;
                    }

                    long key = Key(p.Place);
                    if (!_buckets.TryGetValue(key, out List<Vec3d> list))
                    {
                        list = new List<Vec3d>();
                        _buckets[key] = list;
                    }

                    list.Add(p.Place);
                }
            }

            /// <summary>Trees within <paramref name="metres"/>, and the nearest one's distance.</summary>
            public int Around(Vec3d d, double metres, out double nearest)
            {
                Local(d, out double x, out double y);
                int r = (int)Math.Ceiling(metres / Bucket);
                int bx = (int)Math.Floor(x / Bucket), by = (int)Math.Floor(y / Bucket);
                int n = 0;
                nearest = double.MaxValue;
                for (int j = by - r; j <= by + r; j++)
                {
                    for (int i = bx - r; i <= bx + r; i++)
                    {
                        if (!_buckets.TryGetValue(((long)i << 32) ^ (uint)j, out List<Vec3d> list))
                        {
                            continue;
                        }

                        foreach (Vec3d q in list)
                        {
                            double m = R * GlobeGeodesy.Angle(d, q);
                            nearest = Math.Min(nearest, m);
                            if (m < metres)
                            {
                                n++;
                            }
                        }
                    }
                }

                return n;
            }

            /// <summary>A spot in the thickest wood with room to stand (no trunk within 4 m), facing deeper in.</summary>
            public GlobePose Inside(GlobePath road)
            {
                GlobePose best = default;
                int bestN = -1;
                for (int i = 0; i < road.Count; i += 4)
                {
                    for (int side = -1; side <= 1; side += 2)
                    {
                        for (double m = 200.0; m <= 900.0; m += 35.0)
                        {
                            Vec3d d = road.Offset(road.AlongAt(i), side * m / R);
                            int n = Around(d, 18.0, out double nearest);
                            if (nearest > 4.0 && n > bestN)
                            {
                                bestN = n;
                                Vec3d deeper = GlobeGeodesy.RightOf(d, road.TangentAt(road.AlongAt(i))) * side;
                                best = new GlobePose(d, deeper).Turned(20.0 * GlobeGeodesy.Degrees);
                            }
                        }
                    }
                }

                Debug.Log("[GlobeCapture] inside a wood: " + bestN + " trees within 18 m");
                return best;
            }

            /// <summary>A place on the road looking square across open ground at a wood whose edge is about <paramref name="metres"/> away.</summary>
            public GlobePose Across(GlobePath road, double metres, HeightAtlas atlas)
            {
                GlobePose best = default;
                double bestScore = double.MinValue;
                for (int i = 2; i < road.Count - 2; i += 2)
                {
                    double u = road.AlongAt(i);
                    Vec3d p = road.PointAt(u);
                    for (int side = -1; side <= 1; side += 2)
                    {
                        Vec3d dir = GlobeGeodesy.RightOf(p, road.TangentAt(u)) * side;
                        double hit = -1.0;
                        Vec3d across = Vec3d.Cross(dir, p);
                        for (double m = 10.0; m <= metres * 1.3 && hit < 0.0; m += 4.0)
                        {
                            // An open sector about 40 degrees wide, so the frame's sides are open too.
                            for (int k = -1; k <= 1; k++)
                            {
                                Vec3d q = (GlobeGeodesy.Step(p, dir, m / R) + across * (k * 0.36 * m / R)).Normalized();
                                Around(q, 5.0, out double nearest);
                                if (nearest < 5.0)
                                {
                                    hit = m;
                                    break;
                                }
                            }
                        }

                        if (hit < 0.85 * metres || hit > 1.2 * metres)
                        {
                            continue;
                        }

                        // The wood must be thick past its edge and seen over the ground between.
                        Vec3d edge = GlobeGeodesy.Step(p, dir, (hit + 45.0) / R).Normalized();
                        double eye = atlas.GroundAt(p) + GlobeWalker.EyeHeight;
                        double treeTop = atlas.GroundAt(edge) + 6.0;
                        bool seen = true;
                        for (double m = 20.0; m < hit && seen; m += 15.0)
                        {
                            Vec3d q = GlobeGeodesy.Step(p, dir, m / R).Normalized();
                            seen = atlas.GroundAt(q) < eye + (treeTop - eye) * m / (hit + 45.0) - 0.5;
                        }

                        if (!seen)
                        {
                            continue;
                        }

                        // Thick woods across the frame, not one clump.
                        double score = -0.2 * Math.Abs(hit - metres);
                        for (int k = -1; k <= 1; k++)
                        {
                            Vec3d e = (GlobeGeodesy.Step(p, dir, (hit + 60.0) / R) + across * (k * 0.3 * hit / R)).Normalized();
                            score += Around(e, 60.0, out _);
                        }
                        if (score > bestScore)
                        {
                            bestScore = score;
                            best = new GlobePose(p, dir);
                        }
                    }
                }

                Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeCapture] a wood across {0:F0} m of open ground (score {1:F0})", metres, bestScore));
                return best;
            }

            private long Key(Vec3d d)
            {
                Local(d, out double x, out double y);
                return ((long)Math.Floor(x / Bucket) << 32) ^ (uint)(int)Math.Floor(y / Bucket);
            }

            private void Local(Vec3d d, out double x, out double y)
            {
                double w = Vec3d.Dot(d, _origin);
                x = R * Vec3d.Dot(d, _east) / w;
                y = R * Vec3d.Dot(d, _north) / w;
            }
        }

        /// <summary>
        /// Frames rendered (the state held) before each still: the cloud's accumulation over frames
        /// (GlobeCloudPass, 2% of each new frame) is within 2% of its settled value after 192.
        /// </summary>
        private const int SettleFrames = 192;

        private static IEnumerator Shoot(GlobeProtoBootstrap b, string name, bool readout = false, int settle = SettleFrames)
        {
            try
            {
                Camera cam = PrepareCamera(b);
                for (int i = 0; i < settle; i++)
                {
                    b.Frame(0f);
                    cam.Render();
                }

                b.Frame(0f);
                cam.Render();
                if (readout)
                {
                    StampText(GlobeReadout.Describe(b, Text));
                }

                RenderTexture previous = RenderTexture.active;
                RenderTexture.active = _rt;
                _hdr.ReadPixels(new Rect(0, 0, Width, Height), 0, 0, false);
                EncodeShot();
                RenderTexture.active = previous;
                if (name != null)
                {
                    string path = Path.Combine(_dir, name + ".png");
                    File.WriteAllBytes(path, _shot.EncodeToPNG());
                    Debug.Log("[GlobeCapture] " + name + " -> " + path + "\n" + GlobeReadout.Describe(b, Text));
                }
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCapture] " + name + " failed: " + e);
                _failures++;
            }

            yield return null;
        }

        /// <summary>The read-back linear frame into the 8-bit shot: the exact sRGB encoding, as an sRGB target would store it.</summary>
        private static void EncodeShot()
        {
            Color[] px = _hdr.GetPixels();
            if (_encoded == null || _encoded.Length != px.Length)
            {
                _encoded = new Color32[px.Length];
            }

            for (int i = 0; i < px.Length; i++)
            {
                Color c = px[i];
                _encoded[i] = new Color32(Encode(c.r), Encode(c.g), Encode(c.b), 255);
            }

            _shot.SetPixels32(_encoded);
            _shot.Apply(false);
        }

        private static byte Encode(float linear)
        {
            float v = linear <= 0f ? 0f : linear >= 1f ? 1f : linear <= 0.0031308f ? linear * 12.92f : 1.055f * Mathf.Pow(linear, 1f / 2.4f) - 0.055f;
            return (byte)Mathf.Clamp(Mathf.RoundToInt(v * 255f), 0, 255);
        }

        /// <summary>
        /// Write the readout over the frame in the render target, as the overlay shows it on
        /// screen (the IMGUI overlay itself is not drawn into a camera's target). Development
        /// text only, as GlobeReadout's is.
        /// </summary>
        private static void StampText(string text)
        {
            const int size = 17;
            if (_font == null)
            {
                _font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            }

            _font.RequestCharactersInTexture(text, size, FontStyle.Normal);
            if (_textMaterial == null)
            {
                _textMaterial = new Material(_font.material);
            }

            _textMaterial.mainTexture = _font.material.mainTexture;
            RenderTexture previous = RenderTexture.active;
            RenderTexture.active = _rt;
            GL.Clear(true, false, Color.clear);
            GL.PushMatrix();
            GL.LoadPixelMatrix(0f, Width, 0f, Height);
            _textMaterial.SetPass(0);
            GL.Begin(GL.QUADS);
            DrawText(text, size, 13f, Height - 13f - size, new Color(0f, 0f, 0f, 0.9f));
            DrawText(text, size, 12f, Height - 12f - size, new Color(1f, 0.97f, 0.88f, 1f));
            GL.End();
            GL.PopMatrix();
            RenderTexture.active = previous;
        }

        private static void DrawText(string text, int size, float left, float baseline, Color colour)
        {
            GL.Color(colour);
            float x = left, y = baseline;
            foreach (char ch in text)
            {
                if (ch == '\n')
                {
                    x = left;
                    y -= size * 1.3f;
                    continue;
                }

                if (!_font.GetCharacterInfo(ch, out CharacterInfo info, size, FontStyle.Normal))
                {
                    continue;
                }

                GL.TexCoord(info.uvBottomLeft);
                GL.Vertex3(x + info.minX, y + info.minY, 0f);
                GL.TexCoord(info.uvTopLeft);
                GL.Vertex3(x + info.minX, y + info.maxY, 0f);
                GL.TexCoord(info.uvTopRight);
                GL.Vertex3(x + info.maxX, y + info.maxY, 0f);
                GL.TexCoord(info.uvBottomRight);
                GL.Vertex3(x + info.maxX, y + info.minY, 0f);
                x += info.advance;
            }
        }

        private static Camera PrepareCamera(GlobeProtoBootstrap b)
        {
            Camera cam = b.ActiveCamera;
            if (cam.targetTexture != _rt)
            {
                cam.targetTexture = _rt;
                cam.aspect = (float)Width / Height;
            }

            return cam;
        }

        /// <summary>One measured frame: CPU frame, render, and a one-pixel read back that waits for the GPU.</summary>
        private static double TimedFrame(GlobeProtoBootstrap b, float dt, Stopwatch watch)
        {
            watch.Restart();
            b.Frame(dt);
            Camera cam = PrepareCamera(b);
            cam.Render();
            RenderTexture previous = RenderTexture.active;
            RenderTexture.active = _rt;
            _pixel.ReadPixels(new Rect(0, 0, 1, 1), 0, 0, false);
            RenderTexture.active = previous;
            return watch.Elapsed.TotalMilliseconds;
        }

        private static IEnumerator Measure(GlobeProtoBootstrap b, double radius, bool lens)
        {
            b.SetOrrery(false);
            b.SetWalkedRadius(radius);
            b.SetLens(lens);
            b.Teleport(b.World.Field.Spawn);
            b.SetPitch(-6f);
            b.Walker.Mode = TravelMode.Horse;
            b.Walker.ResetTravelled();
            b.DrivenMove = new Vector2(0f, 1f);
            const float dt = 1f / 60f;
            var cpu = new List<double>(MeasuredFrames);
            var total = new List<double>(MeasuredFrames);
            var nodes = new List<int>(MeasuredFrames);
            var watch = new Stopwatch();
            for (int i = 0; i < WarmFrames + MeasuredFrames; i++)
            {
                double ms = TimedFrame(b, dt, watch);
                if (i >= WarmFrames)
                {
                    cpu.Add(b.LastFrameCpuMs);
                    total.Add(ms);
                    nodes.Add(b.PatchCount);
                }

                yield return null;
            }

            b.DrivenMove = Vector2.zero;
            b.Walker.Mode = TravelMode.Run;
            cpu.Sort();
            total.Sort();
            int nMin = int.MaxValue, nMax = 0;
            double nSum = 0.0;
            foreach (int n in nodes)
            {
                nMin = Math.Min(nMin, n);
                nMax = Math.Max(nMax, n);
                nSum += n;
            }

            Debug.Log(string.Format(CultureInfo.InvariantCulture,
                "[GlobeCapture] MEASURE R_w {0:F0} km, R_v {1}: {2} frames at 1600x900 walking {3:F0} m. " +
                "Frame (CPU + render + GPU wait) mean {4:F2} / p50 {5:F2} / p95 {6:F2} / max {7:F2} ms. " +
                "CPU frame (input, walker, sky, CDLOD, layout, upload) mean {8:F3} / p95 {9:F3} / max {10:F3} ms. " +
                "Terrain patches min {11} / mean {12:F0} / max {13} ({14} triangles at the max), overflow {15}.",
                radius / 1000.0, lens ? "1000 km" : "off (= R_w)", MeasuredFrames, b.Walker.MetresTravelled,
                Mean(total), total[total.Count / 2], total[(int)(total.Count * 0.95)], total[total.Count - 1],
                Mean(cpu), cpu[(int)(cpu.Count * 0.95)], cpu[cpu.Count - 1],
                nMin, nSum / nodes.Count, nMax, nMax * CdlodSelector.GridCells * CdlodSelector.GridCells * 2, b.PatchOverflow));
        }

        /// <summary>Ride the whole road at R_w 12 km with the lens, a frame every 5 m, and report what each frame cost and drew.</summary>
        private static IEnumerator Ride(GlobeProtoBootstrap b, GlobePath road, string label = "") => Ride(b, road, label, RideStepMetres);

        /// <summary>The last ride's mean frame, ms.</summary>
        private static double _lastRideMs;

        /// <summary>The ride, a frame every <paramref name="stepMetres"/> (the weather run's per-layer rides take a frame every 15 m).</summary>
        private static IEnumerator Ride(GlobeProtoBootstrap b, GlobePath road, string label, double stepMetres)
        {
            int shadowDrawMax = 0, shadowInstMax = 0, shadowOnlyMax = 0;
            long shadowTriMax = 0;
            b.SetOrrery(false);
            b.SetEyeView(false);
            b.SetPitch(-4f);
            var watch = new Stopwatch();
            var total = new List<double>();
            var cpu = new List<double>();
            double worst = 0.0, worstAt = 0.0;
            int worstChanged = 0;
            long triMax = 0, triSum = 0, propTriMax = 0;
            int drawMax = 0, instMax = 0, instSum = 0, changedMax = 0, n = 0, uDrawMax = 0, uTriMax = 0, uSetPassMax = 0;
            int refills0 = b.Scatter.ListRefills, transitions0 = b.AuthoredScenes.Transitions;
            using (ProfilerRecorder draws = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Draw Calls Count"))
            using (ProfilerRecorder setPass = ProfilerRecorder.StartNew(ProfilerCategory.Render, "SetPass Calls Count"))
            using (ProfilerRecorder tris = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Triangles Count"))
            {
                double length = road.Length * R;
                for (double m = 0.0; m <= length; m += stepMetres)
                {
                    b.Teleport(RoadPose(road, m, 0.0));
                    double ms = TimedFrame(b, 1f / 60f, watch);
                    bool measured = m >= WarmFrames * stepMetres;
                    if (measured)
                    {
                        total.Add(ms);
                        cpu.Add(b.LastFrameCpuMs);
                        if (ms > worst)
                        {
                            worst = ms;
                            worstAt = m;
                            worstChanged = b.Scatter.Changed;
                        }

                        long terrainTris = (long)b.PatchCount * CdlodSelector.GridCells * CdlodSelector.GridCells * 2;
                        long props = b.ScatterRenderer.Triangles + b.AuthoredScenes.Triangles;
                        long all = terrainTris + props + SeaAndSkyTriangles;
                        triMax = Math.Max(triMax, all);
                        propTriMax = Math.Max(propTriMax, props);
                        triSum += all;
                        int calls = 4 + b.ScatterRenderer.DrawCalls + 2 * b.AuthoredScenes.ObjectsDrawn;
                        drawMax = Math.Max(drawMax, calls);
                        instMax = Math.Max(instMax, b.ScatterRenderer.Instances);
                        instSum += b.ScatterRenderer.Instances;
                        changedMax = Math.Max(changedMax, b.Scatter.Changed);
                        shadowDrawMax = Math.Max(shadowDrawMax, b.ScatterRenderer.ShadowDraws);
                        shadowInstMax = Math.Max(shadowInstMax, b.ScatterRenderer.ShadowInstances);
                        shadowTriMax = Math.Max(shadowTriMax, b.ScatterRenderer.ShadowTriangles);
                        shadowOnlyMax = Math.Max(shadowOnlyMax, b.AuthoredScenes.ShadowOnly);
                        n++;
                    }

                    yield return null;
                    if (measured)
                    {
                        uDrawMax = Math.Max(uDrawMax, (int)draws.LastValue);
                        uSetPassMax = Math.Max(uSetPassMax, (int)setPass.LastValue);
                        uTriMax = Math.Max(uTriMax, (int)tris.LastValue);
                    }
                }
            }

            total.Sort();
            _lastRideMs = Mean(total);
            cpu.Sort();
            Debug.Log(string.Format(CultureInfo.InvariantCulture,
                "[GlobeCapture] RIDE" + label + " R_w 12 km, lens on: the whole road ({0:F0} m) a frame every {1:F0} m, {2} frames at 1600x900. " +
                "Frame (CPU + render + GPU wait) mean {3:F2} / p50 {4:F2} / p95 {5:F2} / worst {6:F2} ms (at {7:F0} m along, {8} clusters changed state that frame). " +
                "CPU frame mean {9:F3} / p95 {10:F3} / max {11:F3} ms. " +
                "Our draws max {12}; Unity's counters max: draw calls {13}, set-pass {14}, triangles {15}. " +
                "Layout instances mean {16:F0} / max {17}; triangles (terrain + sea + sky + layout + hamlet) mean {18:F0} / max {19} (layout and hamlet max {20}). " +
                "Clusters changing state in one frame max {21}; list refills {22}; hamlet loads/unloads {23}.",
                road.Length * R, stepMetres, n,
                Mean(total), total[total.Count / 2], total[(int)(total.Count * 0.95)], worst, worstAt, worstChanged,
                Mean(cpu), cpu[(int)(cpu.Count * 0.95)], cpu[cpu.Count - 1],
                drawMax, uDrawMax, uSetPassMax, uTriMax,
                (double)instSum / Math.Max(1, n), instMax, (double)triSum / Math.Max(1, n), triMax, propTriMax,
                changedMax, b.Scatter.ListRefills - refills0, b.AuthoredScenes.Transitions - transitions0));
            if (b.ShadowsOn)
            {
                int cascades = b.Lights.Cascades;
                Debug.Log(string.Format(CultureInfo.InvariantCulture,
                    "[GlobeCapture] RIDE" + label + " shadows: {0:F0} m, {1} cascades, {2} map, ground {3}. Layout casting draws max {4} (x{1} cascades = {5} shadow draws), " +
                    "casting instances max {6}, layout triangles into the shadow map max {7} per cascade ({8} over all cascades); hamlet objects drawn for shadows only max {9}; " +
                    "terrain patches submitted to each cascade: all selected (those past the caster distance collapse in the vertex stage).",
                    b.Lights.ShadowDistance, cascades, b.Lights.ShadowResolution, b.TerrainCastsShadows ? "casts" : "does not cast",
                    shadowDrawMax, shadowDrawMax * cascades, shadowInstMax, shadowTriMax, shadowTriMax * cascades, shadowOnlyMax));
            }
        }

        /// <summary>What the parts cost at one pose: everything, then without outlines, without the layout, without ground textures.</summary>
        private static IEnumerator Breakdown(GlobeProtoBootstrap b, GlobePose pose)
        {
            b.SetEyeView(false);
            b.SetPitch(-4f);
            var watch = new Stopwatch();
            var results = new double[4];
            bool outlines = b.OutlinesOn;
            for (int step = 0; step < 4; step++)
            {
                b.SetOutlines(step < 1);
                b.SetLayoutVisible(step < 2);
                b.SetGroundDetail(step < 3);
                double sum = 0.0;
                for (int i = 0; i < 150; i++)
                {
                    b.Teleport(pose);
                    double ms = TimedFrame(b, 0f, watch);
                    if (i >= 30)
                    {
                        sum += ms;
                    }

                    yield return null;
                }

                results[step] = sum / 120.0;
            }

            b.SetOutlines(outlines);
            b.SetLayoutVisible(true);
            b.SetGroundDetail(true);
            Debug.Log(string.Format(CultureInfo.InvariantCulture,
                "[GlobeCapture] BREAKDOWN at {0}: everything {1:F2} ms; outlines off {2:F2}; layout and hamlet off {3:F2}; ground textures off too {4:F2} ms",
                pose, results[0], results[1], results[2], results[3]));
        }

        // The sea's rings and the sky's sphere (GlobeWalkedView), drawn every walked frame.
        private const long SeaAndSkyTriangles = 128 * 3 + 89 * 128 * 2 + 32 * 64 * 2;

        private static void LogMemory(GlobeProtoBootstrap b)
        {
            var seen = new HashSet<Object>();
            long textures = 0, meshes = 0;
            var so = new SerializedObject(b);
            SerializedProperty it = so.FindProperty("_art");
            SerializedProperty end = it.GetEndProperty();
            while (it.NextVisible(true) && !SerializedProperty.EqualContents(it, end))
            {
                if (it.propertyType == SerializedPropertyType.ObjectReference && it.objectReferenceValue != null && seen.Add(it.objectReferenceValue))
                {
                    long bytes = UnityEngine.Profiling.Profiler.GetRuntimeMemorySizeLong(it.objectReferenceValue);
                    if (it.objectReferenceValue is Texture)
                    {
                        textures += bytes;
                    }
                    else
                    {
                        meshes += bytes;
                    }
                }
            }

            int placements = b.Layout.Placements.Count;
            long layoutBytes = (long)placements * (3 * 2 * 3 * 8 + 6 * 4 + 16) + 2L * placements * GlobeInstance.Stride + (long)placements * GlobeInstance.Stride;
            Debug.Log(string.Format(CultureInfo.InvariantCulture,
                "[GlobeCapture] MEMORY added by the asset pack and layout: textures {0:F1} MB, meshes {1:F1} MB (runtime sizes, editor), " +
                "instance and argument buffers {2:F1} MB on the GPU, layout and instance arrays about {3:F1} MB managed ({4} placements)",
                textures / 1048576.0, meshes / 1048576.0, b.ScatterRenderer.BufferBytes / 1048576.0, layoutBytes / 1048576.0, placements));
        }

        private static double Mean(List<double> values)
        {
            double s = 0.0;
            foreach (double v in values)
            {
                s += v;
            }

            return s / values.Count;
        }
    }
}
