namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using System.IO;
    using System.Runtime.CompilerServices;

    /// <summary>
    /// The golden sky vectors written by tools/sky-vectors/generate.mjs from the reference
    /// implementation (Fixtures/sky-vectors.json).
    /// </summary>
    internal sealed class SkyVectorFixture
    {
        private const string FileName = "sky-vectors.json";

        private readonly Dictionary<string, int> _columns = new Dictionary<string, int>();

        private SkyVectorFixture(Dictionary<string, object> root)
        {
            Tolerance = (double)root["tolerance"];
            Constants = new Dictionary<string, double>();
            foreach (KeyValuePair<string, object> pair in (Dictionary<string, object>)root["constants"])
            {
                Constants[pair.Key] = (double)pair.Value;
            }

            var columns = (List<object>)root["columns"];
            for (int i = 0; i < columns.Count; i++)
            {
                _columns[(string)columns[i]] = i;
            }

            Rows = new List<double?[]>();
            foreach (object rowObject in (List<object>)root["rows"])
            {
                var row = (List<object>)rowObject;
                var values = new double?[row.Count];
                for (int i = 0; i < row.Count; i++)
                {
                    values[i] = row[i] == null ? (double?)null : (double)row[i];
                }

                Rows.Add(values);
            }
        }

        public double Tolerance { get; }
        public Dictionary<string, double> Constants { get; }
        public List<double?[]> Rows { get; }

        public static SkyVectorFixture Load()
        {
            string path = Path.Combine(FixturesDirectory(), FileName);
            return new SkyVectorFixture((Dictionary<string, object>)MiniJson.Parse(File.ReadAllText(path)));
        }

        public int Column(string name)
        {
            if (!_columns.TryGetValue(name, out int index))
            {
                throw new KeyNotFoundException("sky-vectors.json has no column " + name);
            }

            return index;
        }

        // This file sits in Tests/EditMode/Sky; the fixture in Tests/EditMode/Fixtures. The
        // compiler's path for this file is absolute or relative to the Unity project folder
        // (the editor's working directory), so either way it resolves.
        private static string FixturesDirectory([CallerFilePath] string sourcePath = "")
        {
            string sky = Path.GetDirectoryName(sourcePath) ?? string.Empty;
            return Path.Combine(Path.GetDirectoryName(sky) ?? string.Empty, "Fixtures");
        }
    }
}
