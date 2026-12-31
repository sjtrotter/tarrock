namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using UnityEditor.SceneManagement;
    using UnityEngine.SceneManagement;

    /// <summary>
    /// The authored scene's anchor: metres east / north / up at a latitude and longitude go to
    /// a place on the walked globe, through the lens and back again; the loader's index agrees
    /// with the scene's own anchor; and loading has hysteresis.
    /// </summary>
    [TestFixture]
    public sealed class GlobeAnchorTests
    {
        [TestCase(12000.0, 1000000.0)]
        [TestCase(12000.0, 12000.0)]
        [TestCase(8000.0, 1000000.0)]
        public void AnchorMaths_RoundTripsThroughTheGlobeAndTheLens(double radius, double lensRadius)
        {
            var frame = new GlobeAnchorFrame(28.79, -66.33);
            GlobePose camera = new GlobePose(frame.Place, frame.North).Forward(-60.0, radius).Turned(0.3);
            var lens = new GlobeLens(camera.Position, camera.Heading, radius, lensRadius);
            double[][] points =
            {
                new[] { 0.0, 0.0, 0.0 }, new[] { 12.5, -3.0, 1.2 }, new[] { -40.0, 33.0, 6.7 },
                new[] { 150.0, 210.0, 0.0 }, new[] { -800.0, -15.0, 30.0 }, new[] { 2.0, 1900.0, 2.0 },
            };

            foreach (double[] enu in points)
            {
                Vec3d place = frame.PlaceOf(enu[0], enu[1], radius);
                Assert.That(radius * GlobeGeodesy.Angle(frame.Place, place), Is.EqualTo(Math.Sqrt(enu[0] * enu[0] + enu[1] * enu[1])).Within(1e-6),
                    "ground distance from the anchor is kept");
                double height = 3.0 + enu[2];
                LensPoint drawn = lens.Apply(place, height);
                Vec3d back = lens.Invert(drawn.Unity, out double backHeight);
                frame.Offset(back, radius, out double east, out double north);
                Assert.That(east, Is.EqualTo(enu[0]).Within(1e-3), "east, metres");
                Assert.That(north, Is.EqualTo(enu[1]).Within(1e-3), "north, metres");
                Assert.That(backHeight, Is.EqualTo(height).Within(1e-3), "up, metres");
            }

            // North carried to a place stays a unit tangent there.
            Vec3d far = frame.PlaceOf(300.0, -200.0, radius);
            Vec3d n = frame.NorthAt(far);
            Assert.That(n.Length, Is.EqualTo(1.0).Within(1e-12));
            Assert.That(Vec3d.Dot(n, far), Is.EqualTo(0.0).Within(1e-12));
        }

        [Test]
        public void TheLoadersIndex_AgreesWithTheHamletScenesAnchor()
        {
            const string proto = "Assets/_Project/Scenes/Sandbox/GlobeProto.unity";
            const string hamlet = "Assets/_Project/Scenes/Sandbox/GlobeHamlet.unity";
            Scene a = EditorSceneManager.OpenScene(proto, OpenSceneMode.Additive);
            Scene b = EditorSceneManager.OpenScene(hamlet, OpenSceneMode.Additive);
            try
            {
                GlobeProtoBootstrap bootstrap = null;
                foreach (var root in a.GetRootGameObjects())
                {
                    bootstrap = bootstrap != null ? bootstrap : root.GetComponentInChildren<GlobeProtoBootstrap>(true);
                }

                GlobeAnchor anchor = null;
                foreach (var root in b.GetRootGameObjects())
                {
                    anchor = anchor != null ? anchor : root.GetComponentInChildren<GlobeAnchor>(true);
                }

                Assert.That(bootstrap, Is.Not.Null);
                Assert.That(anchor, Is.Not.Null);
                var so = new UnityEditor.SerializedObject(bootstrap);
                UnityEditor.SerializedProperty places = so.FindProperty("_authoredPlaces");
                Assert.That(places.arraySize, Is.EqualTo(1));
                UnityEditor.SerializedProperty place = places.GetArrayElementAtIndex(0);
                Assert.That(place.FindPropertyRelative("_sceneName").stringValue, Is.EqualTo(b.name));
                Assert.That(place.FindPropertyRelative("_latitudeDegrees").doubleValue, Is.EqualTo(anchor.LatitudeDegrees).Within(1e-9));
                Assert.That(place.FindPropertyRelative("_longitudeDegrees").doubleValue, Is.EqualTo(anchor.LongitudeDegrees).Within(1e-9));
                Assert.That(anchor.GetComponentsInChildren<GlobePlacedObject>(true).Length, Is.GreaterThanOrEqualTo(6));
                Assert.That(anchor.GetComponentsInChildren<GlobeGroundMark>(true).Length, Is.GreaterThanOrEqualTo(1));
            }
            finally
            {
                EditorSceneManager.CloseScene(b, true);
                EditorSceneManager.CloseScene(a, true);
            }
        }

        [Test]
        public void SceneLoading_HasHysteresis()
        {
            var streamer = new GlobeSceneStreamer(1500.0, 2000.0);
            Assert.That(streamer.Update(2500.0), Is.False);
            Assert.That(streamer.Update(1600.0), Is.False, "not loaded before the load distance");
            Assert.That(streamer.Update(1490.0), Is.True, "loaded inside it");

            // Turning on the spot just outside the load distance never lets it go.
            for (int i = 0; i < 100; i++)
            {
                Assert.That(streamer.Update(1490.0 + (i % 2) * 40.0 + (i % 7)), Is.True);
            }

            Assert.That(streamer.Update(1999.0), Is.True, "kept until past the unload distance");
            Assert.That(streamer.Update(2001.0), Is.False, "let go past it");
            Assert.That(streamer.Update(1700.0), Is.False, "not taken back before the load distance");
            Assert.That(streamer.Changes, Is.EqualTo(2), "one load and one unload");

            Assert.Throws<ArgumentOutOfRangeException>(() => new GlobeSceneStreamer(1500.0, 1500.0));
        }
    }
}
