namespace Tarrock.Editor
{
    using System;
    using System.IO;
    using System.Text;
    using System.Threading.Tasks;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// Writes the prototype's own land (<see cref="GlobeTerrainField.HeightAt"/>, the road slice
    /// cut in, at the main walked radius) on a 0.25 degree raster, for the climate reference
    /// model's terrain sampler (tools/climate-vectors/tape.mjs). Little-endian:
    /// <code>
    /// 0   8 bytes  "TRKTERR1"
    /// 8   int32    width (1440: longitude 0 to 360 east, column centres at (i + 0.5) x res)
    /// 12  int32    height (720: latitude 90 north to 90 south, row centres at 90 - (j + 0.5) x res)
    /// 16  float64  res, degrees
    /// 24  int32    world seed
    /// 28  int32    reserved (0)
    /// 32  float64  walked radius the heights were taken at, metres
    /// 40  float64  lowest height, metres
    /// 48  float64  highest height, metres
    /// 56  float64  share of the samples that are land (height >= 0)
    /// 64  float32  heights[height][width], metres above sea level (negative: sea)
    /// </code>
    /// Directions are the sky's ground frame: x = cos(lat) sin(lon), y = sin(lat), z = cos(lat) cos(lon).
    /// </summary>
    public static class GlobeTerrainExport
    {
        public const double ResolutionDegrees = 0.25;
        public const string FileName = "prototype-terrain.f32";

        public static string Write(string directory, int seed, double radius)
        {
            int width = (int)Math.Round(360.0 / ResolutionDegrees);
            int height = (int)Math.Round(180.0 / ResolutionDegrees);
            var field = new GlobeTerrainField(seed, radius, GlobeRoute.Plan(seed));
            var heights = new float[width * height];
            Parallel.For(0, height, j =>
            {
                double lat = (90.0 - (j + 0.5) * ResolutionDegrees) * Math.PI / 180.0;
                double cl = Math.Cos(lat), sl = Math.Sin(lat);
                for (int i = 0; i < width; i++)
                {
                    double lon = (i + 0.5) * ResolutionDegrees * Math.PI / 180.0;
                    var d = new Vec3d(cl * Math.Sin(lon), sl, cl * Math.Cos(lon));
                    heights[j * width + i] = (float)field.HeightAt(d);
                }
            });

            double lo = double.MaxValue, hi = double.MinValue;
            long land = 0;
            foreach (float h in heights)
            {
                lo = Math.Min(lo, h);
                hi = Math.Max(hi, h);
                if (h >= 0f)
                {
                    land++;
                }
            }

            Directory.CreateDirectory(directory);
            string path = Path.Combine(directory, FileName);
            using (var w = new BinaryWriter(File.Create(path)))
            {
                w.Write(Encoding.ASCII.GetBytes("TRKTERR1"));
                w.Write(width);
                w.Write(height);
                w.Write(ResolutionDegrees);
                w.Write(seed);
                w.Write(0);
                w.Write(radius);
                w.Write(lo);
                w.Write(hi);
                w.Write((double)land / heights.Length);
                var bytes = new byte[heights.Length * 4];
                Buffer.BlockCopy(heights, 0, bytes, 0, bytes.Length);
                w.Write(bytes);
            }

            UnityEngine.Debug.Log(string.Format(System.Globalization.CultureInfo.InvariantCulture,
                "[GlobeTerrainExport] {0}: {1}x{2} at {3} deg, seed {4}, radius {5:F0} m, heights {6:F1} to {7:F1} m, land {8:P1}",
                path, width, height, ResolutionDegrees, seed, radius, lo, hi, (double)land / heights.Length));
            return path;
        }
    }
}
