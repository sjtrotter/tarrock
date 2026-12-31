namespace Tarrock.Editor
{
    using System.IO;
    using Tarrock.WeatherHolds;
    using UnityEditor;
    using UnityEngine;

    /// <summary>
    /// The prototype's office holds as definition assets, written from here (never by hand): the
    /// Noonlands' heart and its ring (director ruling 2026-12-23: the very centre of the country under
    /// the sun is an exception to the climate by its held office; technical.md §Architecture, "Office
    /// holds on the weather"). The sizes and values are prototype stand-ins: canon has not set them.
    /// </summary>
    internal static class GlobeHoldAssets
    {
        public const string NoonHeartPath = "Assets/_Project/Data/Weather/NoonHeartHold.asset";

        /// <summary>Write (or rewrite) the Noonlands' heart hold and return it.</summary>
        public static WeatherHoldDefinition NoonHeart()
        {
            var def = AssetDatabase.LoadAssetAtPath<WeatherHoldDefinition>(NoonHeartPath);
            if (def == null)
            {
                Directory.CreateDirectory(Path.GetDirectoryName(NoonHeartPath) ?? "Assets");
                AssetDatabase.Refresh();
                def = ScriptableObject.CreateInstance<WeatherHoldDefinition>();
                AssetDatabase.CreateAsset(def, NoonHeartPath);
            }

            var so = new SerializedObject(def);
            so.FindProperty("_id").stringValue = "noon-heart";
            so.FindProperty("_latitudeDegrees").doubleValue = 0.0;
            so.FindProperty("_longitudeDegrees").doubleValue = 0.0;
            so.FindProperty("_centreOnNearestLand").boolValue = true;
            so.FindProperty("_endsWith").enumValueIndex = (int)WeatherHoldEnding.SunReleased;
            so.FindProperty("_developerNote").stringValue =
                "PROTOTYPE STAND-IN values (canon has not set the sizes; the heart is a picture's 'flat out to a far rim'): the Noonlands' heart under the held sun. " +
                "Heart: 1,000 m reach, 80 m edge: sky clear (the clearing's foot at the cloud's base, opening upward above it at 55 degrees from the vertical: a storm's eye), no rain, no fog, ground dry, air 27 C, the wind halved. " +
                "Curtain: from the heart's reach out to 1,400 m, 60 m outer edge: rain held at a steady 30 mm/h (a tropical downpour), no steam, under the model's cloud: the rain standing round the heart as a wall. " +
                "Ring: from the curtain's outer edge (1,400 m, blending in over 60 m) to 2,600 m, 250 m edge: air 45 C and ground steam (fog 0.7); rain and cloud the model's. " +
                "Centre: the sun's point (latitude 0, longitude 0), moved at run time to the nearest land. Ends with the Sun's release.";
            SerializedProperty zones = so.FindProperty("_zones");
            zones.arraySize = 3;
            Zone(zones.GetArrayElementAtIndex(0), 1000.0, 80.0, clearSky: true, precipitation: 0.0, fog: 0.0, temperature: 27.0, wind: 0.5, dry: true, halfAngle: 55.0, rate: null, inner: 0.0, innerEdge: 0.0);
            Zone(zones.GetArrayElementAtIndex(1), 1400.0, 60.0, clearSky: false, precipitation: null, fog: 0.0, temperature: null, wind: null, dry: false, halfAngle: null, rate: 30.0, inner: 0.0, innerEdge: 0.0);
            Zone(zones.GetArrayElementAtIndex(2), 2600.0, 250.0, clearSky: false, precipitation: null, fog: 0.7, temperature: 45.0, wind: null, dry: false, halfAngle: null, rate: null, inner: 1400.0, innerEdge: 60.0);
            so.ApplyModifiedPropertiesWithoutUndo();
            EditorUtility.SetDirty(def);
            AssetDatabase.SaveAssets();
            return def;
        }

        private static void Zone(SerializedProperty z, double reach, double edge, bool clearSky, double? precipitation, double? fog, double? temperature, double? wind, bool dry, double? halfAngle, double? rate, double inner, double innerEdge)
        {
            z.FindPropertyRelative("_clearingOpensUpward").boolValue = halfAngle.HasValue;
            z.FindPropertyRelative("_clearingHalfAngleDegrees").doubleValue = halfAngle ?? 0.0;
            z.FindPropertyRelative("_holdPrecipitationRate").boolValue = rate.HasValue;
            z.FindPropertyRelative("_precipitationRate").doubleValue = rate ?? 0.0;
            z.FindPropertyRelative("_innerReach").doubleValue = inner;
            z.FindPropertyRelative("_innerEdge").doubleValue = innerEdge;
            z.FindPropertyRelative("_reach").doubleValue = reach;
            z.FindPropertyRelative("_edge").doubleValue = edge;
            z.FindPropertyRelative("_clearSky").boolValue = clearSky;
            z.FindPropertyRelative("_holdPrecipitation").boolValue = precipitation.HasValue;
            z.FindPropertyRelative("_precipitationScale").doubleValue = precipitation ?? 1.0;
            z.FindPropertyRelative("_holdFog").boolValue = fog.HasValue;
            z.FindPropertyRelative("_fog").doubleValue = fog ?? 0.0;
            z.FindPropertyRelative("_holdTemperature").boolValue = temperature.HasValue;
            z.FindPropertyRelative("_temperature").doubleValue = temperature ?? 20.0;
            z.FindPropertyRelative("_holdWind").boolValue = wind.HasValue;
            z.FindPropertyRelative("_windScale").doubleValue = wind ?? 1.0;
            z.FindPropertyRelative("_dryGround").boolValue = dry;
        }
    }
}
