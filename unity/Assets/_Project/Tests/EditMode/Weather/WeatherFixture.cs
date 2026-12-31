namespace Tarrock.Tests.EditMode
{
    using System.Collections.Generic;
    using System.IO;
    using System.Runtime.CompilerServices;
    using Tarrock.Sky;
    using Tarrock.Weather;

    /// <summary>
    /// The weather fixture: a tiny tape (Fixtures/weather-fixture.tape: the model's own grid code at
    /// M 4, 20 cells, three hourly frames of stated fields) and the reference query's golden answers
    /// on it (Fixtures/weather-vectors.json); and its version-2 twin with the sea's fields
    /// (weather-fixture-v2.tape) with the ocean query's answers (weather-ocean-vectors.json); all written
    /// by tools/climate-vectors/tape.mjs --fixture.
    /// </summary>
    internal static class WeatherFixture
    {
        public const string TapeFile = "weather-fixture.tape";
        public const string VectorsFile = "weather-vectors.json";

        /// <summary>The same grid and frames as a version-2 tape, the sea's six fields appended (stated).</summary>
        public const string TapeV2File = "weather-fixture-v2.tape";

        /// <summary>The ocean query's golden answers on both fixtures.</summary>
        public const string OceanVectorsFile = "weather-ocean-vectors.json";

        public static byte[] TapeBytes() => File.ReadAllBytes(Path.Combine(Directory(), TapeFile));

        public static WeatherTape Tape() => WeatherTape.Read(TapeBytes());

        public static byte[] TapeV2Bytes() => File.ReadAllBytes(Path.Combine(Directory(), TapeV2File));

        public static WeatherTape TapeV2() => WeatherTape.Read(TapeV2Bytes());

        public static Dictionary<string, object> OceanVectors() =>
            (Dictionary<string, object>)MiniJson.Parse(File.ReadAllText(Path.Combine(Directory(), OceanVectorsFile)));

        public static Dictionary<string, object> Vectors() =>
            (Dictionary<string, object>)MiniJson.Parse(File.ReadAllText(Path.Combine(Directory(), VectorsFile)));

        public static int Seed(Dictionary<string, object> v) => (int)(double)v["seed"];

        public static double Radius(Dictionary<string, object> v) => (double)v["radius"];

        public static WeatherPlace Place(Dictionary<string, object> c)
        {
            var p = (Dictionary<string, object>)c["place"];
            var up = (List<object>)p["up"];
            return new WeatherPlace(new Vec3d((double)up[0], (double)up[1], (double)up[2]), (double)p["height"], (bool)p["water"], (double)p["hollow"], (double)p["roughness"]);
        }

        private static string Directory([CallerFilePath] string sourcePath = "")
        {
            string weather = Path.GetDirectoryName(sourcePath) ?? string.Empty;
            return Path.Combine(Path.GetDirectoryName(weather) ?? string.Empty, "Fixtures");
        }
    }
}
