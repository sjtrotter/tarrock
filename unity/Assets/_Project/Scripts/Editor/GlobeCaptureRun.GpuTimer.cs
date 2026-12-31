namespace Tarrock.Editor
{
    using System;
    using System.Collections;
    using System.Collections.Generic;
    using System.Globalization;
    using System.IO;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using Tarrock.Weather;
    using Unity.Profiling;
    using UnityEngine;
    using Debug = UnityEngine.Debug;

    /// <summary>
    /// The GPU's time per pass, read by name from the profiler's GPU recorders (Vulkan: OpenGL gives
    /// none): the camera's whole frame, the opaque and transparent draws, the cloud's four passes, the
    /// weather's blits (its fields, the veil's table, the sky's veil table) and the eye's step. Medians over
    /// many frames; a cost inside another pass as on/off pairs of that pass's time in alternated blocks.
    /// Part gputimer: the eight cases of rounds 14 and 15 at fixed views.
    /// </summary>
    internal static partial class GlobeCaptureRun
    {
        private static readonly string[] PassMarkers =
        {
            "Camera.Render", "DrawOpaqueObjects", "DrawTransparentObjects", "Globe cloud march", "Globe cloud accumulate", "Globe cloud blur",
            "Globe cloud composite", "Globe sky veil table", "Globe veil table", "Globe weather field near", "Globe weather field far", "Globe eye",
            "MainLightShadow", "Draw Main Light Shadowmap", "DrawDepthNormalPrepass", "CopyDepth", "Copy Depth", "CopyColor", "FinalBlit", "Draw Transparents",
        };

        // Each marker's GPU time this window: the median over the frames it was sampled in (ms), 0 if none.
        private static IEnumerator MeasurePasses(GlobeProtoBootstrap b, int frames, Dictionary<string, double> result)
        {
            var recs = new List<ProfilerRecorder>();
            foreach (string n in PassMarkers)
            {
                // (The weather's blits run from scripts, outside the camera: their samples are not Render's.)
                ProfilerCategory cat = n.StartsWith("Globe sky veil", StringComparison.Ordinal) || n.StartsWith("Globe veil", StringComparison.Ordinal) || n.StartsWith("Globe weather field", StringComparison.Ordinal)
                    ? ProfilerCategory.Scripts : ProfilerCategory.Render;
                recs.Add(ProfilerRecorder.StartNew(cat, n, frames + 32, ProfilerRecorderOptions.GpuRecorder | ProfilerRecorderOptions.StartImmediately | ProfilerRecorderOptions.SumAllSamplesInFrame));
            }

            // One render a tick: the GPU's times arrive with the profiler's frames, a few behind; each
            // tick's last completed value is read.
            Camera cam = PrepareCamera(b);
            var values = new List<double>[PassMarkers.Length];
            for (int k = 0; k < values.Length; k++)
            {
                values[k] = new List<double>();
            }

            for (int i = 0; i < frames + 6; i++)
            {
                b.Frame(1f / 60f);
                cam.Render();
                // (The GPU's timings are gathered with the frame timings: without this they stay at nought.)
                FrameTimingManager.CaptureFrameTimings();
                yield return null;
            }

            // The window's samples, a few ticks after the last render (the GPU's times come late).
            for (int i = 0; i < 4; i++)
            {
                FrameTimingManager.CaptureFrameTimings();
                yield return null;
            }

            var samples = new List<ProfilerRecorderSample>();
            for (int k = 0; k < PassMarkers.Length; k++)
            {
                samples.Clear();
                if (recs[k].Valid)
                {
                    recs[k].CopyTo(samples);
                }

                foreach (ProfilerRecorderSample sm in samples)
                {
                    if (sm.Value > 0)
                    {
                        values[k].Add(sm.Value * 1e-6);
                    }
                }
            }

            if (Environment.GetEnvironmentVariable("TARROCK_GPU_DEBUG") == "1")
            {
                for (int k = 0; k < PassMarkers.Length; k++)
                {
                    Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeGpu] DEBUG {0}: valid {1} count {2} last {3} current {4} samples {5}",
                        PassMarkers[k], recs[k].Valid, recs[k].Count, recs[k].LastValue, recs[k].CurrentValue, values[k].Count));
                }
            }

            for (int k = 0; k < PassMarkers.Length; k++)
            {
                values[k].Sort();
                result[PassMarkers[k]] = values[k].Count > 0 ? values[k][values[k].Count / 2] : 0.0;
                recs[k].Dispose();
            }
        }

        // The frame's time with the GPU waited for: each render followed by a one-pixel read-back that
        // blocks until the GPU has drawn it, timed from before the frame's step to after the wait (CPU
        // and GPU in series, no overlap to blur a pair). The median over the frames (ms).
        private static IEnumerator MeasureSync(GlobeProtoBootstrap b, int frames, List<double> result)
        {
            Camera cam = PrepareCamera(b);
            var sw = new System.Diagnostics.Stopwatch();
            var v = new List<double>();
            for (int i = 0; i < frames + 4; i++)
            {
                sw.Restart();
                b.Frame(1f / 60f);
                cam.Render();
                UnityEngine.Rendering.AsyncGPUReadbackRequest req = UnityEngine.Rendering.AsyncGPUReadback.Request(cam.targetTexture, 0, 0, 1, 0, 1, 0, 1);
                req.WaitForCompletion();
                double ms = sw.Elapsed.TotalMilliseconds;
                if (i >= 4)
                {
                    v.Add(ms);
                }

                if ((i & 7) == 0)
                {
                    yield return null;
                }
            }

            v.Sort();
            result.Add(v[v.Count / 2]);
        }

        // A change's cost in the waited frame: blocks of 40 frames alternated on and off, the median of each
        // way's block medians, on less off (ms); the blocks' spread reported too.
        private static IEnumerator PairSync(GlobeProtoBootstrap b, Action<bool> off, int blocks, List<double> outDelta)
        {
            var on = new List<double>();
            var offs = new List<double>();
            for (int block = 0; block < blocks; block++)
            {
                bool isOff = (block & 1) == 1;
                off(isOff);
                yield return MeasureSync(b, 40, isOff ? offs : on);
            }

            off(false);
            on.Sort();
            offs.Sort();
            outDelta.Add(on[on.Count / 2] - offs[offs.Count / 2]);
            outDelta.Add(on[on.Count / 2]);
            outDelta.Add(offs[offs.Count / 2]);
        }

        // A change's cost in each marker: blocks of 40 frames alternated with it on and off, each block's
        // median, the median of the blocks' each way, on less off (ms).
        private static IEnumerator PairPasses(GlobeProtoBootstrap b, Action<bool> off, int blocks, Dictionary<string, double> delta)
        {
            var on = new Dictionary<string, List<double>>();
            var offs = new Dictionary<string, List<double>>();
            foreach (string n in PassMarkers)
            {
                on[n] = new List<double>();
                offs[n] = new List<double>();
            }

            var window = new Dictionary<string, double>();
            for (int block = 0; block < blocks; block++)
            {
                bool isOff = (block & 1) == 1;
                off(isOff);
                yield return MeasurePasses(b, 40, window);
                foreach (string n in PassMarkers)
                {
                    (isOff ? offs : on)[n].Add(window[n]);
                }
            }

            off(false);
            foreach (string n in PassMarkers)
            {
                on[n].Sort();
                offs[n].Sort();
                delta[n] = on[n][on[n].Count / 2] - offs[n][offs[n].Count / 2];
            }
        }

        private static string PassLine(Dictionary<string, double> d)
        {
            var s = new System.Text.StringBuilder();
            foreach (string n in PassMarkers)
            {
                s.AppendFormat(CultureInfo.InvariantCulture, "{0} {1:F3}; ", n, d[n]);
            }

            return s.ToString();
        }

        private static IEnumerator GpuTimerCases(GlobeProtoBootstrap b, GlobePath road)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            string load = File.Exists("/proc/loadavg") ? File.ReadAllText("/proc/loadavg").Trim() : "?";
            Debug.Log(string.Format(ci, "[GlobeGpu] TIMER device {0} ({1}); render {2}x{3}; load average {4}", SystemInfo.graphicsDeviceName, SystemInfo.graphicsDeviceType, Width, Height, load));
            b.WaitForWeather = false;
            // (The GPU recorders count frames only with the profiler running.)
            UnityEngine.Profiling.Profiler.enabled = true;
            for (int i = 0; i < 30; i++)
            {
                Camera c0 = PrepareCamera(b);
                b.Frame(1f / 60f);
                c0.Render();
                FrameTimingManager.CaptureFrameTimings();
                yield return null;
            }

            // (As the probe found: the recorders count frames once the markers have been listed.)
            var handles = new List<Unity.Profiling.LowLevel.Unsafe.ProfilerRecorderHandle>();
            Unity.Profiling.LowLevel.Unsafe.ProfilerRecorderHandle.GetAvailable(handles);
            GlobeWeatherLayers all = GlobeWeatherLayers.All;
            string only = Environment.GetEnvironmentVariable("TARROCK_GPU_CASES") ?? string.Empty;
            string pairList = Environment.GetEnvironmentVariable("TARROCK_GPU_PAIRS") ?? string.Empty;
            // (A run of the code as it stood before the shaft's face had its form: the form held off throughout.)
            bool formOffRun = Environment.GetEnvironmentVariable("TARROCK_GPU_FORM_OFF") == "1";
            wx.WallFormOff = formOffRun;
            string[] pairs = pairList.Length > 0 ? pairList.Split(',') : new string[0];
            var cases = new (string Name, string Tape, string Kind, bool NoGround, int View)[]
            {
                ("snowy-clear-c5", "climate5-held", "clear-at-reference-haze", false, 0),
                ("heavy-c5", "climate5-held", "heavy-rain", false, 0),
                ("clear-c3", "climate3-held", "clear-at-reference-haze", false, 0),
                ("heavy-c3", "climate3-held", "heavy-rain", false, 0),
                ("clear-c5-noground", "climate5-held", "clear-at-reference-haze", true, 0),
                ("heavy-c5-noground", "climate5-held", "heavy-rain", true, 0),
                ("hold-rim", "climate5-held", null, false, 1),
                ("hold-curtain", "climate5-held", null, false, 2),
                ("hold-wall", "climate5-held", null, false, 3),
            };
            foreach (var cs in cases)
            {
                if (only.Length > 0 && Array.IndexOf(only.Split(','), cs.Name) < 0)
                {
                    continue;
                }

                int tape = Math.Max(0, TapeNamed(b, cs.Tape));
                Use(b, tape, cs.View == 0 ? wx.Tape.FirstDay + 0.25 : wx.Tape.FirstDay + 1.0);
                b.Sky.Rate = ClockRate.Paused;
                GlobeWeatherLayers layers = cs.NoGround ? all & ~GlobeWeatherLayers.Ground : all;
                wx.Layers = layers;
                if (cs.Kind != null)
                {
                    Override(b, cs.Kind);
                }
                else
                {
                    wx.Override(null, null);
                }

                // (The walker's eye on every case: the other view's camera gave the GPU recorders nothing.)
                b.SetEyeView(true);
                if (cs.View == 0)
                {
                    b.Teleport(RoadPose(road, road.Length * R * 0.5, 0.0));
                    b.SetPitch(4f);
                }
                else
                {
                    WeatherHold hold = b.WeatherHolds[0];
                    Vec3d c = hold.Centre;
                    GlobeWeatherMaps.Axes(c, out Vec3d e, out Vec3d n);
                    double rw = b.World.Radius;
                    Vec3d at = cs.View == 1 ? GlobeWeatherMaps.PlaceAt(c, e, n, 800.0, 0.0, rw) : cs.View == 2 ? GlobeWeatherMaps.PlaceAt(c, e, n, 1200.0, 0.0, rw) : c;
                    Vec3d look = cs.View == 1 ? GlobeWeatherMaps.PlaceAt(c, e, n, 3000.0, 0.0, rw) : cs.View == 2 ? GlobeWeatherMaps.PlaceAt(c, e, n, 1200.0, 170.0, rw) : GlobeWeatherMaps.PlaceAt(c, e, n, 3000.0, 0.0, rw);
                    b.SetEyeView(true);
                    b.Teleport(Looking(at, look));
                    b.SetPitch(8f);
                    if (cs.View == 3)
                    {
                        // (From the centre, 45 degrees up at the shaft's face to the east.)
                        b.SetSkyPitch(45f);
                    }
                }

                if (Environment.GetEnvironmentVariable("TARROCK_GPU_DEBUG") == "1")
                {
                    yield return GpuProbe(b);
                }

                if (Environment.GetEnvironmentVariable("TARROCK_GPU_SYNC_ONLY") == "1")
                {
                    var warmSync = new List<double>();
                    yield return MeasureSync(b, 40, warmSync);
                    goto Sync;
                }

                // Warm the shaders (a first use compiles), then the passes with all the weather on.
                var warm = new Dictionary<string, double>();
                yield return MeasurePasses(b, 30, warm);
                var passes = new Dictionary<string, double>();
                yield return MeasurePasses(b, 180, passes);
                Debug.Log(string.Format(ci, "[GlobeGpu] CASE {0} passes (weather on, median ms): {1}", cs.Name, PassLine(passes)));
                var weather = new Dictionary<string, double>();
                yield return PairPasses(b, isOff => wx.Enabled = !isOff, 8, weather);
                Debug.Log(string.Format(ci, "[GlobeGpu] CASE {0} weather on less off (ms): {1}", cs.Name, PassLine(weather)));
                foreach ((string label, GlobeWeatherLayers layer) in new[] { ("ground", GlobeWeatherLayers.Ground), ("wind", GlobeWeatherLayers.Wind), ("cloud", GlobeWeatherLayers.Cloud), ("precipitation", GlobeWeatherLayers.Precipitation) })
                {
                    if ((layers & layer) == 0)
                    {
                        continue;
                    }

                    var d = new Dictionary<string, double>();
                    yield return PairPasses(b, isOff => wx.Layers = isOff ? layers & ~layer : layers, 8, d);
                    Debug.Log(string.Format(ci, "[GlobeGpu] CASE {0} layer {1} on less off (ms): {2}", cs.Name, label, PassLine(d)));
                }

                if (cs.View != 0)
                {
                    var form = new Dictionary<string, double>();
                    yield return PairPasses(b, isOff => wx.WallFormOff = isOff || formOffRun, 8, form);
                    Debug.Log(string.Format(ci, "[GlobeGpu] CASE {0} layer wall-form on less off (ms): {1}", cs.Name, PassLine(form)));
                }

                if (Environment.GetEnvironmentVariable("TARROCK_GPU_NO_SYNC") == "1")
                {
                    wx.Layers = all;
                    continue;
                }

            Sync:
                // The waited frame: the whole weather, the cloud's passes, and each layer, on less off.
                var syncLine = new System.Text.StringBuilder();
                foreach ((string label, Action<bool> set) in new (string, Action<bool>)[]
                {
                    ("weather", isOff => wx.Enabled = !isOff),
                    ("cloud-passes", isOff => wx.CloudPass.Drawn = !isOff),
                    ("layer-cloud", isOff => wx.Layers = isOff ? layers & ~GlobeWeatherLayers.Cloud : layers),
                    ("layer-ground", isOff => wx.Layers = isOff ? layers & ~GlobeWeatherLayers.Ground : layers),
                    ("layer-wind", isOff => wx.Layers = isOff ? layers & ~GlobeWeatherLayers.Wind : layers),
                    ("layer-precipitation", isOff => wx.Layers = isOff ? layers & ~GlobeWeatherLayers.Precipitation : layers),
                    ("layer-fog", isOff => wx.Layers = isOff ? layers & ~GlobeWeatherLayers.Fog : layers),
                    ("sky-veil-table", isOff => wx.SkyVeilTableOff = isOff),
                    ("far-overcast", isOff => wx.FarOvercastOff = isOff),
                    ("probe-sway", isOff => wx.CostProbe = isOff ? 16 : 0),
                    ("probe-sea-waves", isOff => wx.CostProbe = isOff ? 32 : 0),
                    ("probe-march-own", isOff => wx.CostProbe = isOff ? 64 : 0),
                    ("wall-form", isOff => wx.WallFormOff = isOff),
                })
                {
                    if (pairs.Length > 0 && Array.IndexOf(pairs, label) < 0)
                    {
                        continue;
                    }

                    var d = new List<double>();
                    yield return PairSync(b, set, 10, d);
                    syncLine.AppendFormat(ci, "{0} +{1:F3} (on {2:F2}, off {3:F2}); ", label, d[0], d[1], d[2]);
                }

                Debug.Log(string.Format(ci, "[GlobeGpu] SYNC {0}: {1}", cs.Name, syncLine));
                var cpu = new List<double>();
                for (int i = 0; i < 60; i++)
                {
                    b.Frame(1f / 60f);
                    PrepareCamera(b).Render();
                    cpu.Add(wx.LastCpuMs);
                    yield return null;
                }

                cpu.Sort();
                Debug.Log(string.Format(ci, "[GlobeGpu] CPU {0}: the weather's own frame (median of 60) {1:F3} ms; the maps' last bake {2:F1} ms (a worker's, off the frame)", cs.Name, cpu[30], b.Weather.MapsBakeMs));
                wx.Layers = all;
            }

            wx.Override(null, null);
            wx.WallFormOff = false;
            b.WaitForWeather = true;
            b.Sky.Rate = ClockRate.X1;
            b.SetEyeView(false);
            UnityEngine.Profiling.Profiler.enabled = false;
            load = File.Exists("/proc/loadavg") ? File.ReadAllText("/proc/loadavg").Trim() : "?";
            Debug.Log("[GlobeGpu] TIMER done; load average " + load);
        }
    }
}
