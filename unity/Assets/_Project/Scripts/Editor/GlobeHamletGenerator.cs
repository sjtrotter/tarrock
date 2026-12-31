namespace Tarrock.Editor
{
    using System;
    using System.IO;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using UnityEditor;
    using UnityEditor.SceneManagement;
    using UnityEngine;
    using UnityEngine.Rendering;

    /// <summary>
    /// Writes the spawn hamlet, GlobeHamlet.unity: the globe prototype's one hand-authored
    /// place, loaded additively on top of the generated globe (GlobeAuthoredScenes). A
    /// <see cref="GlobeAnchor"/> at the scene's origin pins it to the latitude and longitude
    /// of the road slice's hamlet site; four cottages either side of the road, a well, a dirt
    /// yard, a few bushes and rocks stand round it in metres east (x), up (y) and north (z), as
    /// ordinary objects with mesh renderers on GlobePlaced.shader that a designer can move.
    /// Its fires are placed by hand: a wall torch beside each cottage's door, a torch post at
    /// the road, a lantern post at the well and a campfire in the yard, each fixture a placed
    /// object with a <see cref="GlobeFirePoint"/> at its flame point.
    /// The positions are worked out here once from the road's line through the site, as a
    /// person laying out the hamlet would; after that the scene is just a scene. The only
    /// writer of that scene; never hand-edit its YAML.
    /// </summary>
    public static class GlobeHamletGenerator
    {
        public const string ScenePath = "Assets/_Project/Scenes/Sandbox/GlobeHamlet.unity";
        public const string SceneName = "GlobeHamlet";
        public const float LoadMetres = 1500f;
        public const float UnloadMetres = 2000f;

        private const double R = GlobeTerrainField.ReferenceRadius;

        /// <summary>
        /// The stock-material experiment's twins (GlobeStockPlaced), in metres along the road
        /// from the hamlet's centre and to its right: a cottage and a tree on the globe shader
        /// and the same on stock URP Lit, side by side, and a stock 1.8 m stand-in figure. The
        /// capture run frames them from these figures.
        /// </summary>
        public const double TwinCottageAlong = -40.0;
        public const double TwinCottageLateral = 25.0;
        public const double TwinCottageSpacing = 13.0;
        public const double TwinTreeAlong = -44.0;
        public const double TwinTreeLateral = 11.5;
        public const double TwinTreeSpacing = 8.0;
        public const double FigureAlong = -40.5;
        public const double FigureLateral = 16.0;

        /// <summary>The torch post at the road (metres along the road from the hamlet's centre and to its right): the capture run stands the walker by it.</summary>
        public const double RoadTorchAlong = 3.0;
        public const double RoadTorchLateral = -3.8;

        /// <summary>The campfire in the yard.</summary>
        public const double CampfireAlong = 3.5;
        public const double CampfireLateral = 10.0;

        // Where a wall torch hangs on a cottage, metres in the cottage's own frame: to the right
        // of its door, up, and on its front wall (the door is on the model's -Z; MANIFEST.md).
        private static readonly Vector3 CottageTorch = new Vector3(0.8f, 1.4f, -(float)GlobeAssetInfo.FrontWall(GlobeAsset.Cottage));

        /// <summary>The anchor's latitude and longitude, degrees: the road slice's hamlet site for the seed.</summary>
        public static void Site(int seed, out double latitudeDegrees, out double longitudeDegrees)
        {
            Site(GlobeRoute.Plan(seed), out latitudeDegrees, out longitudeDegrees);
        }

        public static void Site(GlobeRoute route, out double latitudeDegrees, out double longitudeDegrees)
        {
            Vec3d place = route.Site(GlobeSiteKind.Hamlet).Place;
            latitudeDegrees = GlobeGeodesy.LatitudeOf(place) / GlobeGeodesy.Degrees;
            longitudeDegrees = GlobeGeodesy.LongitudeOf(place) / GlobeGeodesy.Degrees;
        }

        [MenuItem("Tarrock/Globe/Generate GlobeHamlet Scene")]
        public static void Generate()
        {
            GlobeRoute route = GlobeRoute.Plan(GlobeProtoBootstrap.DefaultSeed);
            Site(route, out double lat, out double lon);
            var frame = new GlobeAnchorFrame(lat, lon);

            Directory.CreateDirectory(Path.GetDirectoryName(ScenePath) ?? "Assets");
            UnityEngine.SceneManagement.Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var root = new GameObject("GlobeHamlet");
            var anchor = root.AddComponent<GlobeAnchor>();
            var so = new SerializedObject(anchor);
            so.FindProperty("_latitudeDegrees").doubleValue = lat;
            so.FindProperty("_longitudeDegrees").doubleValue = lon;
            so.ApplyModifiedPropertiesWithoutUndo();

            // The road's line through the hamlet, in the scene's metres.
            GlobePath road = route.Road;
            double centre = GlobeRoute.HamletAlongMetres / R;

            // Cottages either side of the road, set back, doors to the road.
            Cottage(root, frame, road, centre, -34.0, -17.0, 0, 0.04);
            Cottage(root, frame, road, centre, 14.0, -19.5, 1, -0.06);
            Cottage(root, frame, road, centre, -16.0, 18.0, 2, 0.05);
            Cottage(root, frame, road, centre, 33.0, 16.5, 3, -0.03);

            // The well in a trodden yard between the two cottages on the right.
            Vector3 yard = Enu(frame, road.Offset(centre + 8.5 / R, 13.0 / R));
            Placed(root, "Well", GlobeAsset.Well, yard, 25f, GlobeBandSet.Small);

            // Its fires: a torch post at the road, a lantern post at the well, a campfire in the yard.
            Vector3 roadTorch = Enu(frame, road.Offset(centre + RoadTorchAlong / R, RoadTorchLateral / R));
            Fixture(root, "RoadTorch", GlobeAsset.TorchPost, roadTorch, 15f, 1);
            Fixture(root, "WellLantern", GlobeAsset.LanternPost, yard + new Vector3(2.2f, 0f, -1.4f), 200f, 2);
            Fixture(root, "YardCampfire", GlobeAsset.Campfire, Enu(frame, road.Offset(centre + CampfireAlong / R, CampfireLateral / R)), 0f, 3);
            var mark = new GameObject("Yard");
            mark.transform.SetParent(root.transform, false);
            mark.transform.localPosition = yard;
            var markComponent = mark.AddComponent<GlobeGroundMark>();
            var mso = new SerializedObject(markComponent);
            mso.FindProperty("_radiusMetres").floatValue = 11f;
            mso.FindProperty("_cobbled").boolValue = false;
            mso.ApplyModifiedPropertiesWithoutUndo();

            // Hedgerow bushes against the cottages.
            Shrub(root, frame, road, centre, -40.0, -11.5, 20f, 1.0f);
            Shrub(root, frame, road, centre, -28.0, -25.0, 140f, 1.2f);
            Shrub(root, frame, road, centre, 20.0, -26.0, 200f, 0.9f);
            Shrub(root, frame, road, centre, -10.0, 26.0, 75f, 1.15f);
            Shrub(root, frame, road, centre, 39.0, 9.5, 300f, 1.0f);

            // Rocks by the roadside and among the cottages, let a little into the ground.
            Rock(root, frame, road, centre, -48.0, 5.5, GlobeAsset.RockB, 30f, 1.1f, -0.12f);
            Rock(root, frame, road, centre, -45.0, 7.0, GlobeAsset.RockA, 75f, 1.2f, -0.03f);
            Rock(root, frame, road, centre, 4.0, -9.5, GlobeAsset.RockC, 160f, 0.9f, -0.22f);
            Rock(root, frame, road, centre, 26.0, -6.0, GlobeAsset.RockA, 230f, 1.0f, -0.03f);
            Rock(root, frame, road, centre, 52.0, 8.0, GlobeAsset.RockB, 300f, 1.25f, -0.15f);
            Rock(root, frame, road, centre, -3.0, 24.0, GlobeAsset.RockA, 10f, 0.9f, -0.02f);

            Twins(root, frame, road, centre);

            if (!EditorSceneManager.SaveScene(scene, ScenePath))
            {
                throw new IOException("Could not save " + ScenePath);
            }

            Debug.Log(string.Format(System.Globalization.CultureInfo.InvariantCulture,
                "[GlobeProto] Generated {0}: anchor lat {1:F6} lon {2:F6}", ScenePath, lat, lon));
        }

        private static void Cottage(GameObject root, GlobeAnchorFrame frame, GlobePath road, double centre, double alongMetres, double lateralMetres, int index, double turn)
        {
            double u = centre + alongMetres / R;
            Vec3d place = road.Offset(u, lateralMetres / R);
            Vec3d toRoad = GlobeGeodesy.Towards(place, road.PointAt(u));

            // The door is on the model's -Z: its forward points away from the road.
            Vector3 away = EnuDirection(frame, place, -toRoad);
            float yaw = Mathf.Atan2(away.x, away.z) * Mathf.Rad2Deg + (float)(turn * Mathf.Rad2Deg);
            Vector3 at = Enu(frame, place);
            Placed(root, "Cottage" + index, GlobeAsset.Cottage, at, yaw, GlobeBandSet.Buildings, 100 + index);

            // Its wall torch beside the door, turned as the cottage is: the pack's wall torch
            // reaches out of the wall along its own -Z, the side the door faces.
            Fixture(root, "Cottage" + index + "Torch", GlobeAsset.WallTorch, at + Quaternion.Euler(0f, yaw, 0f) * CottageTorch, yaw, 10 + index);
        }

        /// <summary>A light fixture and its fire numbered <paramref name="number"/> in the scene: the placed fixture, and a GlobeFirePoint at its flame point (the model's FlamePoint).</summary>
        private static void Fixture(GameObject root, string name, GlobeAsset asset, Vector3 position, float yaw, int number)
        {
            Placed(root, name, asset, position, yaw, GlobeBandSet.Posts, number);
            var fire = new GameObject(name + "Flame");
            fire.transform.SetParent(root.transform, false);
            fire.transform.localPosition = position + Quaternion.Euler(0f, yaw, 0f) * GlobeArtLibrary.FlamePoint(asset);
            var light = fire.AddComponent<GlobeFirePoint>();
            var so = new SerializedObject(light);
            so.FindProperty("_kind").enumValueIndex = (int)GlobeAssetInfo.FireKind(asset);
            so.FindProperty("_number").intValue = number;
            so.ApplyModifiedPropertiesWithoutUndo();
        }

        /// <summary>
        /// The globe-shader twins (globe first, nearer the hamlet's start) and their stock-Lit
        /// twins, and the stock stand-in figure.
        /// </summary>
        private static void Twins(GameObject root, GlobeAnchorFrame frame, GlobePath road, double centre)
        {
            double u = centre + TwinCottageAlong / R;
            Vec3d globeCottage = road.Offset(u, TwinCottageLateral / R);
            Vec3d toRoad = GlobeGeodesy.Towards(globeCottage, road.PointAt(u));
            Vector3 away = EnuDirection(frame, globeCottage, -toRoad);
            float yaw = Mathf.Atan2(away.x, away.z) * Mathf.Rad2Deg;
            Placed(root, "TwinCottageGlobe", GlobeAsset.Cottage, Enu(frame, globeCottage), yaw, GlobeBandSet.Buildings, -1, false);
            Vec3d stockCottage = road.Offset(centre + (TwinCottageAlong + TwinCottageSpacing) / R, TwinCottageLateral / R);
            Stock(root, "TwinCottageStock", GlobeArtLibrary.Mesh(GlobeAsset.Cottage, 0), GlobeArtLibrary.StockMaterial(GlobeAsset.Cottage),
                Enu(frame, stockCottage), yaw, Vector3.one);

            Vec3d globeTree = road.Offset(centre + TwinTreeAlong / R, TwinTreeLateral / R);
            Placed(root, "TwinTreeGlobe", GlobeAsset.TreeBroadleaf, Enu(frame, globeTree), 40f, GlobeBandSet.Trees);
            Vec3d stockTree = road.Offset(centre + (TwinTreeAlong + TwinTreeSpacing) / R, TwinTreeLateral / R);
            Stock(root, "TwinTreeStock", GlobeArtLibrary.Mesh(GlobeAsset.TreeBroadleaf, 0), GlobeArtLibrary.StockMaterial(GlobeAsset.TreeBroadleaf),
                Enu(frame, stockTree), 40f, Vector3.one);

            // A 1.8 m capsule standing in for a character: Unity's capsule is 2 m tall, 1 m across, its origin at its middle.
            var probe = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            Mesh capsule = probe.GetComponent<MeshFilter>().sharedMesh;
            UnityEngine.Object.DestroyImmediate(probe);
            Vector3 figure = Enu(frame, road.Offset(centre + FigureAlong / R, FigureLateral / R));
            figure.y = 0.9f;
            Stock(root, "StandInFigure", capsule, GlobeArtLibrary.StockColour("Figure", new Color(0.78f, 0.22f, 0.16f)), figure, 0f, new Vector3(0.7f, 0.9f, 0.7f));
        }

        private static void Stock(GameObject root, string name, Mesh mesh, Material material, Vector3 position, float yaw, Vector3 scale)
        {
            if (mesh == null)
            {
                throw new FileNotFoundException("Missing mesh for " + name);
            }

            var go = new GameObject(name);
            go.transform.SetParent(root.transform, false);
            go.transform.localPosition = position;
            go.transform.localRotation = Quaternion.Euler(0f, yaw, 0f);
            go.transform.localScale = scale;
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = material;
            r.shadowCastingMode = ShadowCastingMode.On;
            r.receiveShadows = true;
            r.lightProbeUsage = LightProbeUsage.BlendProbes;
            r.reflectionProbeUsage = ReflectionProbeUsage.Off;
            r.motionVectorGenerationMode = MotionVectorGenerationMode.ForceNoMotion;
            go.AddComponent<GlobeStockPlaced>();
        }

        private static void Rock(GameObject root, GlobeAnchorFrame frame, GlobePath road, double centre, double alongMetres, double lateralMetres, GlobeAsset asset, float yaw, float scale, float sink)
        {
            Vec3d place = road.Offset(centre + alongMetres / R, lateralMetres / R);
            Vector3 p = Enu(frame, place);
            p.y = sink;
            GameObject go = Placed(root, asset.ToString(), asset, p, yaw, GlobeBandSet.Rocks);
            go.transform.localScale = Vector3.one * scale;
        }

        private static void Shrub(GameObject root, GlobeAnchorFrame frame, GlobePath road, double centre, double alongMetres, double lateralMetres, float yaw, float scale)
        {
            Vec3d place = road.Offset(centre + alongMetres / R, lateralMetres / R);
            GameObject go = Placed(root, "Bush", GlobeAsset.Bush, Enu(frame, place), yaw, GlobeBandSet.Small);
            go.transform.localScale = Vector3.one * scale;
        }

        private static GameObject Placed(GameObject root, string name, GlobeAsset asset, Vector3 position, float yaw, GlobeBandSet bands, int glowNumber = -1, bool glows = true)
        {
            Mesh lod0 = GlobeArtLibrary.Mesh(asset, 0);
            Mesh lod1 = GlobeArtLibrary.Mesh(asset, 1);
            if (lod0 == null)
            {
                throw new FileNotFoundException("Missing mesh " + GlobeArtSet.FileName(asset) + "_LOD0");
            }

            var go = new GameObject(name);
            go.transform.SetParent(root.transform, false);
            go.transform.localPosition = position;
            go.transform.localRotation = Quaternion.Euler(0f, yaw, 0f);
            go.AddComponent<MeshFilter>().sharedMesh = lod0;
            var r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = GlobeArtLibrary.PlacedMaterial(asset, glows);
            r.shadowCastingMode = ShadowCastingMode.Off;
            r.receiveShadows = false;
            r.lightProbeUsage = LightProbeUsage.Off;
            r.reflectionProbeUsage = ReflectionProbeUsage.Off;
            r.motionVectorGenerationMode = MotionVectorGenerationMode.ForceNoMotion;
            r.allowOcclusionWhenDynamic = false;
            var placed = go.AddComponent<GlobePlacedObject>();
            var so = new SerializedObject(placed);
            so.FindProperty("_lod0").objectReferenceValue = lod0;
            so.FindProperty("_lod1").objectReferenceValue = lod1;
            so.FindProperty("_bands").enumValueIndex = (int)bands;
            so.FindProperty("_footprintMetres").floatValue = (float)GlobeAssetInfo.Footprint(asset);
            so.FindProperty("_heightMetres").floatValue = (float)GlobeAssetInfo.Height(asset);
            so.FindProperty("_glowNumber").intValue = glowNumber;
            so.FindProperty("_windowCandela").floatValue = glows && glowNumber >= 0 ? (float)GlobeFarLight.BuildingCandela(asset) : 0f;
            so.ApplyModifiedPropertiesWithoutUndo();
            return go;
        }

        /// <summary>A place as metres east (x) and north (z) of the anchor, on the reference globe.</summary>
        private static Vector3 Enu(GlobeAnchorFrame frame, Vec3d place)
        {
            frame.Offset(place, R, out double east, out double north);
            return new Vector3((float)east, 0f, (float)north);
        }

        /// <summary>A ground-frame tangent at a place as a scene direction (x east, z north).</summary>
        private static Vector3 EnuDirection(GlobeAnchorFrame frame, Vec3d place, Vec3d tangent)
        {
            Vec3d north = frame.NorthAt(place);
            Vec3d east = Vec3d.Cross(north, place);
            return new Vector3((float)Vec3d.Dot(tangent, east), 0f, (float)Vec3d.Dot(tangent, north)).normalized;
        }
    }
}
