namespace Tarrock.Editor
{
    using System;
    using UnityEditor;
    using UnityEditor.SceneManagement;
    using UnityEngine;

    /// <summary>
    /// Batch entry points for the globe prototype (a new file: <see cref="Ci"/> is not edited).
    /// <code>
    /// Unity -batchmode [-nographics] -projectPath unity -executeMethod Tarrock.Editor.GlobeCi.Build    -logFile &lt;log&gt;
    /// Unity -batchmode -nographics   -projectPath unity -executeMethod Tarrock.Editor.GlobeCi.Validate -logFile &lt;log&gt;
    /// Unity -batchmode               -projectPath unity -executeMethod Tarrock.Editor.GlobeCi.Capture  -logFile &lt;log&gt;
    /// </code>
    /// No <c>-quit</c>: each session ends itself. Build: 0 = scene written, 2 = it threw.
    /// Validate: the scene, then every EditMode test (Ci's exit codes). Capture: needs graphics
    /// (no <c>-nographics</c>); enters play mode, shoots the review frames as 1600x900 PNGs into
    /// <c>$TARROCK_CAPTURE_DIR</c> and measures frame time; 0 = done, 1 = a shot failed, 2 = it threw.
    /// </summary>
    public static class GlobeCi
    {
        public static void Build()
        {
            try
            {
                GlobeHamletGenerator.Generate();
                GlobeProtoGenerator.Generate();
                EditorApplication.Exit(0);
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] Build failed: " + e);
                EditorApplication.Exit(2);
            }
        }

        public static void Validate()
        {
            try
            {
                GlobeHamletGenerator.Generate();
                GlobeProtoGenerator.Generate();
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] Build failed before tests: " + e);
                EditorApplication.Exit(2);
                return;
            }

            Ci.TestsOnly();
        }

        /// <summary>Log every mesh of the globe asset pack: name, bounds (m), triangles. 0 = done.</summary>
        public static void ProbeArt()
        {
            try
            {
                AssetDatabase.Refresh();
                foreach (string guid in AssetDatabase.FindAssets("t:Model", new[] { "Assets/_Project/Art/GlobeProto/Models" }))
                {
                    string path = AssetDatabase.GUIDToAssetPath(guid);
                    foreach (UnityEngine.Object o in AssetDatabase.LoadAllAssetsAtPath(path))
                    {
                        if (o is Mesh m)
                        {
                            Bounds b = m.bounds;
                            Debug.Log(string.Format(System.Globalization.CultureInfo.InvariantCulture,
                                "[GlobeArt] {0} {1}: size {2:F3} x {3:F3} x {4:F3} (x y z), y {5:F3}..{6:F3}, x {7:F3}..{8:F3}, z {9:F3}..{10:F3}, {11} tris, uv3 {12}",
                                path, m.name, b.size.x, b.size.y, b.size.z, b.min.y, b.max.y, b.min.x, b.max.x, b.min.z, b.max.z,
                                m.GetIndexCount(0) / 3, m.HasVertexAttribute(UnityEngine.Rendering.VertexAttribute.TexCoord3)));
                        }
                        else if (o is GameObject g && g.transform.parent == null)
                        {
                            foreach (Transform t in g.GetComponentsInChildren<Transform>())
                            {
                                Debug.Log("[GlobeArt] node " + t.name + " pos " + t.localPosition.ToString("F3") + " rot " + t.localEulerAngles.ToString("F1") + " scale " + t.localScale.ToString("F3"));
                            }
                        }
                    }
                }

                EditorApplication.Exit(0);
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] ProbeArt failed: " + e);
                EditorApplication.Exit(2);
            }
        }

        /// <summary>
        /// Log where the buildings' front walls stand (the model's -Z, door side): for bands of
        /// height, the largest -Z of the mesh's vertices within a metre or two of the middle, so
        /// a wall torch can be hung on the wall rather than in it. 0 = done.
        /// </summary>
        public static void ProbeWalls()
        {
            try
            {
                foreach (Tarrock.Regions.Globe.GlobeAsset asset in new[] { Tarrock.Regions.Globe.GlobeAsset.Cottage, Tarrock.Regions.Globe.GlobeAsset.Inn })
                {
                    Mesh m = GlobeArtLibrary.Mesh(asset, 0);
                    Vector3[] v = m.vertices;
                    for (float y = 0.25f; y < 4.0f; y += 0.25f)
                    {
                        foreach (float x in new[] { -1.3f, 0f, 1.3f, 2.0f })
                        {
                            float front = 0f;
                            foreach (Vector3 p in v)
                            {
                                if (Mathf.Abs(p.y - y) < 0.13f && Mathf.Abs(p.x - x) < 0.3f && p.z < front)
                                {
                                    front = p.z;
                                }
                            }

                            Debug.Log(string.Format(System.Globalization.CultureInfo.InvariantCulture, "[GlobeWall] {0} x {1:F1} y {2:F2}: frontmost z {3:F3}", asset, x, y, front));
                        }
                    }
                }

                EditorApplication.Exit(0);
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] ProbeWalls failed: " + e);
                EditorApplication.Exit(2);
            }
        }

        /// <summary>
        /// The near-field lights experiment (Unity's lights and URP shadows near the player,
        /// stock materials beside the globe's): its frames and measurements
        /// (GlobeCaptureRun.Lights.cs). <c>$TARROCK_LIGHTS_PARTS</c> picks parts
        /// (shots, depth, measure; all by default).
        /// </summary>
        public static void CaptureLights()
        {
            try
            {
                GlobeHamletGenerator.Generate();
                GlobeProtoGenerator.Generate();
                EditorSceneManager.OpenScene(GlobeProtoGenerator.ScenePath, OpenSceneMode.Single);
                GlobeCaptureRun.Arm("lights");
                EditorApplication.EnterPlaymode();
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] CaptureLights failed to start: " + e);
                EditorApplication.Exit(2);
            }
        }

        /// <summary>
        /// The firelight run (GlobeCaptureRun.Fire.cs): the settlements after dark and what the
        /// fires, the eye's step and URP's post-processing cost. <c>$TARROCK_FIRE_PARTS</c> picks
        /// parts (shots, measure; both by default).
        /// </summary>
        public static void CaptureFire()
        {
            try
            {
                GlobeHamletGenerator.Generate();
                GlobeProtoGenerator.Generate();
                EditorSceneManager.OpenScene(GlobeProtoGenerator.ScenePath, OpenSceneMode.Single);
                GlobeCaptureRun.Arm("fire");
                EditorApplication.EnterPlaymode();
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] CaptureFire failed to start: " + e);
                EditorApplication.Exit(2);
            }
        }

        /// <summary>
        /// The prototype's land for the climate reference model (GlobeTerrainExport): a 0.25
        /// degree raster of the main walked globe's heights into
        /// <c>$TARROCK_TERRAIN_DIR</c> (default tools/climate-vectors/tapes). 0 = written, 2 = it threw.
        /// </summary>
        public static void ExportTerrain()
        {
            try
            {
                string dir = Environment.GetEnvironmentVariable("TARROCK_TERRAIN_DIR");
                if (string.IsNullOrEmpty(dir))
                {
                    dir = System.IO.Path.GetFullPath(System.IO.Path.Combine(Application.dataPath, "..", "..", "tools", "climate-vectors", "tapes"));
                }

                GlobeTerrainExport.Write(dir, Tarrock.Regions.Globe.GlobeProtoBootstrap.DefaultSeed, Tarrock.Regions.Globe.GlobeProtoBootstrap.WalkedRadiusMain);
                EditorApplication.Exit(0);
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] ExportTerrain failed: " + e);
                EditorApplication.Exit(2);
            }
        }

        /// <summary>
        /// The weather run (GlobeCaptureRun.Weather.cs): the hamlet and the wood under each kind of
        /// weather the tapes give (or with the query's inputs overridden, labelled), a shower, night,
        /// the far sky, wind, the two films' frames, and what each layer costs. <c>$TARROCK_WEATHER_PARTS</c>
        /// picks parts (shots, films, measure; all by default).
        /// </summary>
        public static void CaptureWeather()
        {
            try
            {
                GlobeHamletGenerator.Generate();
                GlobeProtoGenerator.Generate();
                EditorSceneManager.OpenScene(GlobeProtoGenerator.ScenePath, OpenSceneMode.Single);
                GlobeCaptureRun.Arm("weather");
                EditorApplication.EnterPlaymode();
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] CaptureWeather failed to start: " + e);
                EditorApplication.Exit(2);
            }
        }

        public static void Capture()
        {
            try
            {
                GlobeHamletGenerator.Generate();
                GlobeProtoGenerator.Generate();
                EditorSceneManager.OpenScene(GlobeProtoGenerator.ScenePath, OpenSceneMode.Single);
                GlobeCaptureRun.Arm();
                EditorApplication.EnterPlaymode();
            }
            catch (Exception e)
            {
                Debug.LogError("[GlobeCi] Capture failed to start: " + e);
                EditorApplication.Exit(2);
            }
        }
    }
}
