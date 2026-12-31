namespace Tarrock.Editor
{
    using System;
    using System.Collections;
    using System.Collections.Generic;
    using System.Globalization;
    using Tarrock.Regions.Globe;
    using Unity.Profiling;
    using Unity.Profiling.LowLevel.Unsafe;
    using UnityEngine;
    using Debug = UnityEngine.Debug;

    /// <summary>
    /// What the editor gives for timing the GPU per pass in batchmode: the device, whether GPU
    /// recorders are supported, the render markers available, and a trial read of each over 60 frames.
    /// Part gpuprobe.
    /// </summary>
    internal static partial class GlobeCaptureRun
    {
        private static IEnumerator GpuProbe(GlobeProtoBootstrap b)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            Debug.Log(string.Format(ci, "[GlobeGpu] device {0} ({1}), {2}; supportsGpuRecorder {3}; frame timing {4}; resolution {5}x{6}",
                SystemInfo.graphicsDeviceName, SystemInfo.graphicsDeviceType, SystemInfo.graphicsDeviceVersion, SystemInfo.supportsGpuRecorder,
                FrameTimingManager.IsFeatureEnabled(), Width, Height));
            var handles = new List<ProfilerRecorderHandle>();
            ProfilerRecorderHandle.GetAvailable(handles);
            var names = new List<string>();
            foreach (ProfilerRecorderHandle h in handles)
            {
                ProfilerRecorderDescription d = ProfilerRecorderHandle.GetDescription(h);
                string n = d.Name;
                if (d.Category == ProfilerCategory.Render && (n.IndexOf("Globe", StringComparison.Ordinal) >= 0 || n.IndexOf("Opaque", StringComparison.Ordinal) >= 0
                    || n.IndexOf("Sky", StringComparison.Ordinal) >= 0 || n.IndexOf("Blit", StringComparison.Ordinal) >= 0 || n.IndexOf("Transparent", StringComparison.Ordinal) >= 0))
                {
                    names.Add(n + " [" + d.Flags + "]");
                }
            }

            Debug.Log("[GlobeGpu] render markers: " + string.Join("; ", names));
            string[] trial = { "Globe cloud march", "Globe cloud accumulate", "Globe cloud blur", "Globe cloud composite", "DrawOpaqueObjects", "Draw Opaque Objects", "Render Opaques", "DrawSkybox", "Draw Skybox" };
            var recs = new List<ProfilerRecorder>();
            foreach (string n in trial)
            {
                recs.Add(ProfilerRecorder.StartNew(ProfilerCategory.Render, n, 1, ProfilerRecorderOptions.GpuRecorder | ProfilerRecorderOptions.StartImmediately | ProfilerRecorderOptions.SumAllSamplesInFrame));
            }

            Camera cam = PrepareCamera(b);
            for (int i = 0; i < 60; i++)
            {
                b.Frame(1f / 60f);
                cam.Render();
                FrameTimingManager.CaptureFrameTimings();
                yield return null;
            }

            var timings = new FrameTiming[1];
            uint got = FrameTimingManager.GetLatestTimings(1, timings);
            var line = new System.Text.StringBuilder();
            for (int i = 0; i < trial.Length; i++)
            {
                line.AppendFormat(ci, "{0}: valid {1} last {2:G4} ms; ", trial[i], recs[i].Valid, recs[i].Valid ? recs[i].LastValue * 1e-6 : -1.0);
                recs[i].Dispose();
            }

            handles.Clear();
            ProfilerRecorderHandle.GetAvailable(handles);
            var gpuNames = new List<string>();
            foreach (ProfilerRecorderHandle h in handles)
            {
                ProfilerRecorderDescription d = ProfilerRecorderHandle.GetDescription(h);
                if (d.Flags.ToString().IndexOf("SampleGPU", StringComparison.Ordinal) >= 0 || d.Name.StartsWith("Globe", StringComparison.Ordinal) || d.Name.IndexOf("Draw", StringComparison.Ordinal) >= 0
                    || d.Name.IndexOf("Sky", StringComparison.Ordinal) >= 0 || d.Name.IndexOf("Shadow", StringComparison.Ordinal) >= 0)
                {
                    gpuNames.Add(d.Category.Name + "/" + d.Name + " [" + d.Flags + "]");
                }
            }

            Debug.Log("[GlobeGpu] markers after rendering: " + string.Join("; ", gpuNames));
            Debug.Log("[GlobeGpu] GPU recorders: " + line + string.Format(ci, " frame timing: {0} got, gpu {1:G4} ms, cpu {2:G4} ms", got, got > 0 ? timings[0].gpuFrameTime : -1.0, got > 0 ? timings[0].cpuFrameTime : -1.0));
        }
    }
}
