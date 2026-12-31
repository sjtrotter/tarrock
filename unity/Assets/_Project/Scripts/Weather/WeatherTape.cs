using System;
using System.IO;
using System.Text;
using Tarrock.Sky;

namespace Tarrock.Weather
{
    /// <summary>
    /// A recorded run of a climate model (tools/climate-vectors/tape.mjs): its grid and an hourly
    /// frame of every field for every cell, read whole into memory. The binary layout is
    /// tape.mjs's (little-endian): a 256-byte header ("TRKTAPE1", version, bands, cells, fields,
    /// frames, the model's seed, the frame step in days, the lapse rate, the first frame's time,
    /// the model's and the tape's names, the terrain's checksum), the grid, then per frame eight
    /// doubles (time, the Sun's and Death's stamps or NaN, the sub-solar direction, the spin
    /// regime, reserved) and the fields as float32, field-major. Immutable once read.
    /// </summary>
    public sealed class WeatherTape : IWeatherSource
    {
        public const string Magic = "TRKTAPE1";

        /// <summary>The newest layout this reader reads: version 1 carries <see cref="WeatherFields.Count"/> fields, version 2 also the sea's (<see cref="WeatherFields.CountWithSea"/>).</summary>
        public const int Version = 2;
        private const int HeaderBytes = 256;
        private const int FrameMetaBytes = 64;

        private readonly WeatherFrame[] _frames;

        private WeatherTape(string name, string model, string terrainMd5, int modelSeed, WeatherGrid grid, double lapse, double stepDays, WeatherFrame[] frames)
        {
            Name = name;
            Model = model;
            TerrainMd5 = terrainMd5;
            ModelSeed = modelSeed;
            Grid = grid;
            LapseRate = lapse;
            StepDays = stepDays;
            _frames = frames;
        }

        public string Name { get; }

        /// <summary>The layout it was read from (1, or 2: with the sea's fields).</summary>
        public int FormatVersion { get; private set; } = 1;

        /// <summary>Whether it carries the sea's fields (currents, sea temperature, ice cover).</summary>
        public bool HasSea => FormatVersion >= 2;

        /// <summary>The model that made it (climate3, climate4 preset hybrid, ...).</summary>
        public string Model { get; }

        /// <summary>The md5 of the terrain raster the model ran on (hex).</summary>
        public string TerrainMd5 { get; }

        public int ModelSeed { get; }

        public WeatherGrid Grid { get; }

        public double LapseRate { get; }

        /// <summary>Days between frames (an hour: 1/24).</summary>
        public double StepDays { get; }

        public int FrameCount => _frames.Length;

        public double FirstDay => _frames[0].InstantDays;

        public double LastDay => _frames[_frames.Length - 1].InstantDays;

        public WeatherFrame Frame(int index) => _frames[index];

        /// <summary>The index of the frame at or before <paramref name="instantDays"/> (held at the ends).</summary>
        public int FrameIndexAt(double instantDays)
        {
            double f = (instantDays - FirstDay) / StepDays;
            if (!(f > 0.0))
            {
                return 0;
            }

            return (int)Math.Min(_frames.Length - 1, Math.Floor(f + 1e-9));
        }

        public WeatherHours Hours(double instantDays)
        {
            int n = _frames.Length;
            if (n == 1)
            {
                return new WeatherHours(_frames[0], _frames[0], 0.0);
            }

            double f = (instantDays - FirstDay) / StepDays;
            if (!(f > 0.0))
            {
                f = 0.0;
            }

            if (f > n - 1)
            {
                f = n - 1;
            }

            int i0 = (int)Math.Floor(f);
            if (i0 > n - 2)
            {
                i0 = n - 2;
            }

            return new WeatherHours(_frames[i0], _frames[i0 + 1], f - i0);
        }

        public static WeatherTape Load(string path) => Read(File.ReadAllBytes(path));

        public static WeatherTape Read(byte[] bytes)
        {
            if (bytes == null || bytes.Length < HeaderBytes || Encoding.ASCII.GetString(bytes, 0, 8) != Magic)
            {
                throw new InvalidDataException("not a weather tape");
            }

            if (!BitConverter.IsLittleEndian)
            {
                throw new PlatformNotSupportedException("weather tapes are little-endian");
            }

            int version = BitConverter.ToInt32(bytes, 8);
            if (version < 1 || version > Version)
            {
                throw new InvalidDataException("tape version " + version + ", this reader reads 1 to " + Version);
            }

            int m = BitConverter.ToInt32(bytes, 12);
            int n = BitConverter.ToInt32(bytes, 16);
            int fields = BitConverter.ToInt32(bytes, 20);
            int frames = BitConverter.ToInt32(bytes, 24);
            int seed = BitConverter.ToInt32(bytes, 28);
            double step = BitConverter.ToDouble(bytes, 32);
            double lapse = BitConverter.ToDouble(bytes, 40);
            int expected = version == 1 ? WeatherFields.Count : WeatherFields.CountWithSea;
            if (fields != expected || m <= 0 || n <= 0 || frames <= 0 || !(step > 0.0))
            {
                throw new InvalidDataException("tape header: " + m + " bands, " + n + " cells, " + fields + " fields, " + frames + " frames");
            }

            string model = Text(bytes, 64);
            string name = Text(bytes, 96);
            string md5 = Text(bytes, 128);
            int o = HeaderBytes;
            int[] bandCount = Ints(bytes, ref o, m);
            int[] bandStart = Ints(bytes, ref o, m);
            double[] lat = Doubles(bytes, ref o, n);
            double[] lon = Doubles(bytes, ref o, n);
            double[] area = Doubles(bytes, ref o, n);
            double[] land = Doubles(bytes, ref o, n);
            double[] landHeight = Doubles(bytes, ref o, n);
            double[] cellHeight = Doubles(bytes, ref o, n);
            int[] nbOff = Ints(bytes, ref o, n + 1);
            int[] nb = Ints(bytes, ref o, nbOff[n]);
            o = (o + 7) & ~7;
            var grid = new WeatherGrid(bandCount, bandStart, lat, lon, area, land, landHeight, cellHeight, nbOff, nb);
            if (grid.CellCount != n)
            {
                throw new InvalidDataException("tape grid: bands hold " + grid.CellCount + " cells, header says " + n);
            }

            long frameBytes = FrameMetaBytes + 4L * fields * n;
            if (o + frameBytes * frames != bytes.Length)
            {
                throw new InvalidDataException("tape length " + bytes.Length + ", expected " + (o + frameBytes * frames));
            }

            var list = new WeatherFrame[frames];
            for (int k = 0; k < frames; k++)
            {
                int b = o + (int)(k * frameBytes);
                double t = BitConverter.ToDouble(bytes, b);
                double sunT = BitConverter.ToDouble(bytes, b + 8);
                double deathT = BitConverter.ToDouble(bytes, b + 16);
                var sun = new Vec3d(BitConverter.ToDouble(bytes, b + 24), BitConverter.ToDouble(bytes, b + 32), BitConverter.ToDouble(bytes, b + 40));
                var values = new float[fields * n];
                Buffer.BlockCopy(bytes, b + FrameMetaBytes, values, 0, 4 * fields * n);
                list[k] = new WeatherFrame(t, double.IsNaN(sunT) ? (double?)null : sunT, double.IsNaN(deathT) ? (double?)null : deathT, sun, values, n);
            }

            return new WeatherTape(name, model, md5, seed, grid, lapse, step, list) { FormatVersion = version };
        }

        private static string Text(byte[] bytes, int offset)
        {
            int end = offset;
            while (end < offset + 32 && bytes[end] != 0)
            {
                end++;
            }

            return Encoding.ASCII.GetString(bytes, offset, end - offset);
        }

        private static int[] Ints(byte[] bytes, ref int o, int count)
        {
            var a = new int[count];
            Buffer.BlockCopy(bytes, o, a, 0, 4 * count);
            o += 4 * count;
            return a;
        }

        private static double[] Doubles(byte[] bytes, ref int o, int count)
        {
            var a = new double[count];
            Buffer.BlockCopy(bytes, o, a, 0, 8 * count);
            o += 8 * count;
            return a;
        }
    }
}
