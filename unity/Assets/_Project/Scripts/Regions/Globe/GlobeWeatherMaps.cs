using System;
using System.Threading.Tasks;
using Tarrock.Sky;
using Tarrock.Weather;
using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The weather's maps round the camera for the shaders (GlobeWeather.hlsl).
    /// <list type="bullet">
    /// <item><b>The cells' fields</b>, baked from the weather query's mean answers (WeatherQuery.Mean:
    /// the cells blended, refined by each place, no sub-cell shape) off the main thread and uploaded
    /// when done, 128 px over +-30 km (about 470 m a texel, under a cell): A the cloud's threshold on g (for the cheap reads: shadows, the veil's table; the cloud's body takes the threshold of C's cover instead, smooth between texels: GlobeWxThreshold.hlsl),
    /// its in-cloud optical depth, the cells' precipitation and its shower threshold; B the humid
    /// haze's extinction, lying snow and the wind; C the sea-level temperature, the shower
    /// normaliser E+, the sky's clouded share and the fog; D the sea: its ice cover and surface current (WeatherQuery.Ocean).</item>
    /// <item><b>The seeded field g</b> that shapes them (WeatherQuery's own: the same waves, uploaded
    /// each frame from WeatherQuery.ShapeLayers), drawn on the GPU every frame into two float
    /// textures, 256 px over +-8 km (62 m) and 384 px over +-30 km (156 m; waves under three texels
    /// faded out there), so every shader shapes cloud and rain exactly as the query does, at any
    /// distance, without baking thousands of points on the CPU.</item>
    /// </list>
    /// Places are laid out by true ground distance and bearing from the centre (azimuthal
    /// equidistant), so the maps reach round the walked globe without stretching.
    /// </summary>
    public sealed class GlobeWeatherMaps : IDisposable
    {
        public const int MapSize = 128;
        public const double MapHalf = 30000.0;
        public const int FieldNearSize = 256;
        public const double FieldNearHalf = 8000.0;
        public const int FieldFarSize = 384;

        /// <summary>Clear air's extinction (3.912 / 30 km, at half humidity): what the maps' haze is counted beyond, 1/m.</summary>
        public const double ClearExtinction = 3.912 / 30000.0;

        /// <summary>Thick fog's extinction (150 m visibility), 1/m: the query's fog rule.</summary>
        public const double FogExtinction = 3.912 / 150.0;

        private readonly float[] _a = new float[MapSize * MapSize * 4];
        private readonly float[] _b = new float[MapSize * MapSize * 4];
        private readonly float[] _c = new float[MapSize * MapSize * 4];
        private readonly float[] _d = new float[MapSize * MapSize * 4];
        private readonly float[] _waves = new float[8 * WeatherQuery.ShapeWaves];

        /// <summary>The veil's table: bearings round, and distances on a log scale from 50 m to 30 km (GlobeWeather.hlsl GlobeWxVeil).</summary>
        public const int VeilBearings = 128;
        public const int VeilDistances = 24;
        private readonly Vector4[] _waveVectors = new Vector4[2 * WeatherQuery.ShapeWaves];
        private readonly Material _fieldMaterial;
        private readonly float[] _puddleQuantiles;
        private Task _job;
        private Vec3d _jobCentre;
        private double _jobInstant;
        private double _jobStartedAt;

        public GlobeWeatherMaps(Shader fieldShader)
        {
            A = Make("GlobeWxMapA", MapSize);
            B = Make("GlobeWxMapB", MapSize);
            C = Make("GlobeWxMapC", MapSize);
            D = Make("GlobeWxMapD", MapSize);
            Noise = MakeNoise(128, out Color32[] noise);
            _puddleQuantiles = PuddleRelief(noise, 128);
            if (fieldShader != null)
            {
                _fieldMaterial = new Material(fieldShader) { name = "GlobeWxField", hideFlags = HideFlags.DontSave };
                FieldNear = MakeField("GlobeWxFieldNear", FieldNearSize);
                FieldFar = MakeField("GlobeWxFieldFar", FieldFarSize);
                VeilTable = new RenderTexture(VeilBearings, VeilDistances, 0, RenderTextureFormat.ARGBHalf, RenderTextureReadWrite.Linear)
                {
                    name = "GlobeWxVeilTable",
                    filterMode = FilterMode.Bilinear,
                    wrapModeU = TextureWrapMode.Repeat,
                    wrapModeV = TextureWrapMode.Clamp,
                    useMipMap = false,
                    hideFlags = HideFlags.DontSave,
                };
                VeilTable.Create();
            }
        }

        public Texture2D A { get; }
        public Texture2D B { get; }
        public Texture2D C { get; }

        /// <summary>The sea: r its ice cover (the ocean query), g and b its surface current east and north (m/s), a unused.</summary>
        public Texture2D D { get; }

        /// <summary>Whether any sea in the maps carries ice (the last upload).</summary>
        public bool AnyIce { get; private set; }
        public RenderTexture FieldNear { get; }
        public RenderTexture FieldFar { get; }

        /// <summary>A tiling value-noise texture for drawn detail (the cloud's edges, the puddles' shapes, the rain's shafts).</summary>
        public Texture2D Noise { get; }

        public bool FieldWired => _fieldMaterial != null;

        /// <summary>Whether snow lies anywhere in the uploaded maps (the shaders skip it otherwise).</summary>
        public bool AnySnow { get; private set; }

        /// <summary>The most humid haze on the maps (its extinction over the clear air's, per km).</summary>
        public double MostHaze { get; private set; }

        /// <summary>The most fog on the maps (0 to 1).</summary>
        public double MostFog { get; private set; }

        /// <summary>The humid haze's extinction over the clear air's, per km, at humidity <paramref name="humidity"/> (the maps' rule).</summary>
        public static double HazeExcess(double humidity) => Math.Max(0.0, ClearExtinction * Math.Sqrt(0.5 / Math.Max(1.0 - humidity, 0.02)) - ClearExtinction) * 1000.0;

        /// <summary>Whether rain or snow falls anywhere on the maps: if not, the veil's rain is nothing.</summary>
        public bool AnyFall { get; private set; }

        /// <summary>The veil's table (GlobeWxField.shader pass 1): optical depth of rain and snow, of fog and haze, and of rain weighted by the dark of the cloud above, out along each bearing from the camera.</summary>
        public RenderTexture VeilTable { get; private set; }

        /// <summary>The most cloud cover anywhere on the maps (0: the maps hold no cloud; the cloud's drawing is skipped).</summary>
        public double MostCover { get; private set; }

        /// <summary>Tiles a side of the coarse most-cloud map.</summary>
        public const int CoverMaxSize = 16;

        /// <summary>
        /// The coarse most-cloud map: CoverMaxSize tiles a side over the maps, each the most cover in it
        /// and its eight neighbours, so the cloud's march takes no step where no cloud can be.
        /// </summary>
        public Texture2D CoverMax { get; } = new Texture2D(CoverMaxSize, CoverMaxSize, TextureFormat.RFloat, false, true)
        {
            name = "GlobeWxCoverMax",
            filterMode = FilterMode.Point,
            wrapMode = TextureWrapMode.Clamp,
            hideFlags = HideFlags.DontSave,
        };

        private readonly GlobeMarkedBlit _marked = new GlobeMarkedBlit();
        private readonly float[] _coverTiles = new float[CoverMaxSize * CoverMaxSize];
        private readonly float[] _coverMax = new float[CoverMaxSize * CoverMaxSize];

        private void UploadCoverMax()
        {
            const int per = MapSize / CoverMaxSize;
            Array.Clear(_coverTiles, 0, _coverTiles.Length);
            for (int y = 0; y < MapSize; y++)
            {
                for (int x = 0; x < MapSize; x++)
                {
                    int t = (y / per) * CoverMaxSize + x / per;
                    _coverTiles[t] = Math.Max(_coverTiles[t], _c[4 * (y * MapSize + x) + 2]);
                }
            }

            for (int ty = 0; ty < CoverMaxSize; ty++)
            {
                for (int tx = 0; tx < CoverMaxSize; tx++)
                {
                    float m = 0f;
                    for (int dy = -1; dy <= 1; dy++)
                    {
                        for (int dx = -1; dx <= 1; dx++)
                        {
                            int ux = Math.Min(CoverMaxSize - 1, Math.Max(0, tx + dx)), uy = Math.Min(CoverMaxSize - 1, Math.Max(0, ty + dy));
                            m = Math.Max(m, _coverTiles[uy * CoverMaxSize + ux]);
                        }
                    }

                    _coverMax[ty * CoverMaxSize + tx] = m;
                }
            }

            CoverMax.SetPixelData(_coverMax, 0);
            CoverMax.Apply(false, false);
        }

        /// <summary>Whether a bake has been uploaded.</summary>
        public bool Ready { get; private set; }

        /// <summary>The uploaded bake's centre and axes (ground frame) and the instant it shows.</summary>
        public Vec3d Centre { get; private set; }
        public Vec3d East { get; private set; }
        public Vec3d North { get; private set; }
        public double Instant { get; private set; }

        public bool Busy => _job != null && !_job.IsCompleted;

        /// <summary>Wall-clock milliseconds the last bake took (worker threads).</summary>
        public double LastBakeMs { get; private set; }

        public int Bakes { get; private set; }

        /// <summary>Upload a finished bake; true if one was uploaded.</summary>
        public bool Poll()
        {
            if (_job == null || !_job.IsCompleted)
            {
                return false;
            }

            Task job = _job;
            _job = null;
            if (job.IsFaulted)
            {
                Debug.LogError("[GlobeWeather] a map bake failed: " + job.Exception);
                return false;
            }

            Upload(A, _a);
            Upload(B, _b);
            Upload(C, _c);
            Upload(D, _d);
            double snow = 0.0, haze = 0.0, fog = 0.0, fall = 0.0, ice = 0.0;
            for (int k = 0; k < _b.Length; k += 4)
            {
                snow = Math.Max(snow, _b[k + 1]);
                haze = Math.Max(haze, _b[k]);
                fog = Math.Max(fog, _c[k + 3]);
                fall = Math.Max(fall, _a[k + 2]);
                ice = Math.Max(ice, _d[k]);
            }

            AnyIce = ice > 0.001;
            double cover = 0.0;
            for (int k = 0; k < _c.Length; k += 4)
            {
                cover = Math.Max(cover, _c[k + 2]);
            }

            MostCover = cover;
            UploadCoverMax();

            AnySnow = snow > 0.5;
            MostHaze = haze;
            MostFog = fog;
            AnyFall = fall > 0.0;
            Centre = _jobCentre;
            Axes(_jobCentre, out Vec3d e, out Vec3d n);
            East = e;
            North = n;
            Instant = _jobInstant;
            LastBakeMs = (Time.realtimeSinceStartupAsDouble - _jobStartedAt) * 1000.0;
            Bakes++;
            Ready = true;
            return true;
        }

        /// <summary>Start a bake for <paramref name="centre"/> at <paramref name="instant"/> (nothing if one is running); <paramref name="wait"/>: finish and upload it now.</summary>
        public void Request(WeatherQuery query, Vec3d centre, double instant, HeightAtlas atlas, double walkedRadius, bool wait)
        {
            if (Busy)
            {
                if (!wait)
                {
                    return;
                }

                _job.Wait();
                Poll();
            }

            _jobCentre = centre.Normalized();
            _jobInstant = instant;
            _jobStartedAt = Time.realtimeSinceStartupAsDouble;
            Vec3d c = _jobCentre;
            _job = Task.Run(() => Bake(query, c, instant, atlas, walkedRadius));
            if (wait)
            {
                _job.Wait();
                Poll();
            }
        }

        /// <summary>Draw the seeded field g at <paramref name="instant"/> into the field textures (GPU, now), round the uploaded bake's centre.</summary>
        /// <param name="near">Redraw the near field (every eighth frame at run time, between the far field's: in that time it drifts about a metre).</param>
        /// <param name="far">Redraw the far field and the veil's table (every eighth frame).</param>
        public void DrawField(WeatherQuery query, double instant, double walkedRadius, Vec3d camera, double snowShare, double cameraHaze, bool near, bool far)
        {
            if (_fieldMaterial == null || !Ready)
            {
                return;
            }

            query.ShapeLayers(instant, _waves, out double w0, out double a0, out double w1, out double a1);
            for (int i = 0; i < _waveVectors.Length; i++)
            {
                _waveVectors[i] = new Vector4(_waves[4 * i], _waves[4 * i + 1], _waves[4 * i + 2], _waves[4 * i + 3]);
            }

            _fieldMaterial.SetVectorArray(WavesId, _waveVectors);
            _fieldMaterial.SetVector(LayersId, new Vector4((float)w0, (float)a0, (float)w1, (float)a1));
            _fieldMaterial.SetFloat(RadiusId, (float)walkedRadius);
            if (near)
            {
                _fieldMaterial.SetVector(FieldId, new Vector4((float)FieldNearHalf, (float)(2.0 * FieldNearHalf / FieldNearSize), FieldNearSize, 0f));
                _marked.Blit("Globe weather field near", FieldNear, _fieldMaterial, 0);
            }

            if (far)
            {
                _fieldMaterial.SetVector(FieldId, new Vector4((float)MapHalf, (float)(2.0 * MapHalf / FieldFarSize), FieldFarSize, 0f));
                _marked.Blit("Globe weather field far", FieldFar, _fieldMaterial, 0);
            }

            // The veil's table, from the camera's place on the maps: with the far field (it sums the air
            // over kilometres, so a few frames' walk does not show in it).
            if (!far)
            {
                return;
            }

            Vec3d d = camera - Centre * Vec3d.Dot(camera, Centre);
            double ang = GlobeGeodesy.Angle(camera, Centre) * walkedRadius;
            double cx = 0.0, cy = 0.0;
            if (d.Length > 1e-12)
            {
                cx = ang * Vec3d.Dot(d, East) / d.Length;
                cy = ang * Vec3d.Dot(d, North) / d.Length;
            }

            _fieldMaterial.SetVector(VeilParamsId, new Vector4((float)cx, (float)cy, (float)snowShare, (float)cameraHaze));
            _fieldMaterial.SetVector(VeilSizeId, new Vector4(VeilBearings, VeilDistances, 0f, 0f));
            _marked.Blit("Globe veil table", VeilTable, _fieldMaterial, 1);
        }

        public void Dispose()
        {
            _job?.Wait();
            Destroy(A);
            Destroy(B);
            Destroy(C);
            Destroy(D);
            Destroy(Noise);
            if (VeilTable != null)
            {
                VeilTable.Release();
                Destroy(VeilTable);
            }
            Destroy(_fieldMaterial);
            if (FieldNear != null)
            {
                FieldNear.Release();
                Destroy(FieldNear);
            }

            if (FieldFar != null)
            {
                FieldFar.Release();
                Destroy(FieldFar);
            }
        }

        /// <summary>
        /// The ground's micro-relief value (GlobeTerrain.shader's pn: three readings of the noise at 23,
        /// 7.3 and 2.1 m) above which a share <paramref name="cover"/> of trodden ground lies: puddles
        /// fill the hollows to that share. From 20,000 seeded readings of the same noise. 2 (none) at 0.
        /// </summary>
        public double PuddleThreshold(double cover)
        {
            if (!(cover > 1e-4))
            {
                return 2.0;
            }

            int n = _puddleQuantiles.Length;
            int i = (int)Math.Min(n - 1, Math.Max(0, Math.Round((1.0 - cover) * (n - 1))));
            return _puddleQuantiles[i];
        }

        private static float[] PuddleRelief(Color32[] px, int size)
        {
            double Read(double u, double v, int ch)
            {
                double fx = (u - Math.Floor(u)) * size - 0.5, fy = (v - Math.Floor(v)) * size - 0.5;
                int x0 = (int)Math.Floor(fx), y0 = (int)Math.Floor(fy);
                double ax = fx - x0, ay = fy - y0;
                double C(int x, int y)
                {
                    Color32 c = px[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
                    return (ch == 0 ? c.r : ch == 1 ? c.g : c.a) / 255.0;
                }

                return (C(x0, y0) * (1 - ax) + C(x0 + 1, y0) * ax) * (1 - ay) + (C(x0, y0 + 1) * (1 - ax) + C(x0 + 1, y0 + 1) * ax) * ay;
            }

            var values = new float[20000];
            for (int k = 0; k < values.Length; k++)
            {
                double x = GlobeNoise.Hash3(k, 1, 77, 5) * 5000.0, y = GlobeNoise.Hash3(k, 2, 77, 5) * 5000.0;
                double rx = 0.8 * x - 0.6 * y, ry = 0.6 * x + 0.8 * y;
                values[k] = (float)(0.5 * Read(x / 4.5, y / 4.5, 2) + 0.3 * Read(rx / 1.6 + 0.37, ry / 1.6 + 0.37, 0) + 0.2 * Read(x / 0.55 + 0.71, y / 0.55 + 0.71, 1));
            }

            Array.Sort(values);
            return values;
        }

        /// <summary>The east and north axes at a place (ground frame; north is +Y's direction along the surface).</summary>
        public static void Axes(Vec3d c, out Vec3d east, out Vec3d north)
        {
            east = Vec3d.Cross(Vec3d.UnitY, c);
            if (east.Length < 1e-9)
            {
                east = new Vec3d(1.0, 0.0, 0.0);
            }

            east = east.Normalized();
            north = Vec3d.Cross(c, east).Normalized();
        }

        /// <summary>
        /// The maps' plane coordinates of <paramref name="up"/> (X metres east, Y metres north of
        /// <paramref name="c"/> along the ground, azimuthal equidistant; Z 0): the inverse of
        /// <see cref="PlaceAt"/> and the CPU mirror of GlobeWeather.hlsl GlobeWxMapXY.
        /// </summary>
        public static Vec3d MapXY(Vec3d c, Vec3d east, Vec3d north, Vec3d up, double walkedRadius)
        {
            Vec3d d = up.Normalized() - c;
            double s = walkedRadius * 2.0 * Math.Asin(Math.Min(1.0, 0.5 * d.Length));
            Vec3d t = d - c * Vec3d.Dot(d, c);
            double tl = t.Length;
            return tl > 1e-12 ? new Vec3d(s * Vec3d.Dot(t, east) / tl, s * Vec3d.Dot(t, north) / tl, 0.0) : Vec3d.Zero;
        }

        /// <summary>
        /// The model's cells as the last uploaded bake holds them at <paramref name="up"/> (bilinear
        /// between texels, as the shaders read them): the sky's clouded share, the cells' precipitation
        /// (mm/h) and the fog. The holds are not in the maps: every reader lays them over (the shaders
        /// in GlobeHoldAt, the CPU through WeatherHoldSet), so false before the first upload.
        /// </summary>
        public bool ModelAt(Vec3d up, double walkedRadius, out double skyCover, out double precipitation, out double fog)
        {
            skyCover = precipitation = fog = 0.0;
            if (!Ready)
            {
                return false;
            }

            Vec3d xy = MapXY(Centre, East, North, up, walkedRadius);
            double fx = (xy.X / MapHalf * 0.5 + 0.5) * MapSize - 0.5, fy = (xy.Y / MapHalf * 0.5 + 0.5) * MapSize - 0.5;
            int x0 = (int)Math.Floor(fx), y0 = (int)Math.Floor(fy);
            double ax = fx - x0, ay = fy - y0;
            double Read(float[] a, int ch)
            {
                double v = 0.0;
                for (int j = 0; j < 2; j++)
                {
                    for (int i = 0; i < 2; i++)
                    {
                        int x = Math.Max(0, Math.Min(MapSize - 1, x0 + i)), y = Math.Max(0, Math.Min(MapSize - 1, y0 + j));
                        v += a[4 * (y * MapSize + x) + ch] * (i == 0 ? 1.0 - ax : ax) * (j == 0 ? 1.0 - ay : ay);
                    }
                }

                return v;
            }

            skyCover = Read(_c, 2);
            precipitation = Read(_a, 2);
            fog = Read(_c, 3);
            return true;
        }

        /// <summary>The place <paramref name="x"/> m east and <paramref name="y"/> m north of <paramref name="c"/> along the ground (azimuthal equidistant).</summary>
        public static Vec3d PlaceAt(Vec3d c, Vec3d east, Vec3d north, double x, double y, double walkedRadius)
        {
            double s = Math.Sqrt(x * x + y * y);
            if (s < 1e-6)
            {
                return c;
            }

            double a = s / walkedRadius;
            Vec3d dir = (east * x + north * y) * (1.0 / s);
            return (c * Math.Cos(a) + dir * Math.Sin(a)).Normalized();
        }

        /// <summary>The cloud's threshold on g for a mean cover (held at +-6 where the sky is clear or full).</summary>
        public static double CloudThreshold(double cover) =>
            cover <= 1e-6 ? 6.0 : (cover >= 1.0 - 1e-6 ? -6.0 : Math.Max(-6.0, Math.Min(6.0, WeatherQuery.CloudThreshold(cover))));

        private void Bake(WeatherQuery q, Vec3d c, double t, HeightAtlas atlas, double rw)
        {
            Axes(c, out Vec3d e, out Vec3d n);

            // Four workers at most, so a bake never starves the main and render threads (a frame's worst grew with more).
            Parallel.For(0, MapSize, new ParallelOptions { MaxDegreeOfParallelism = 4 }, j =>
            {
                for (int i = 0; i < MapSize; i++)
                {
                    double x = ((i + 0.5) / MapSize * 2.0 - 1.0) * MapHalf, y = ((j + 0.5) / MapSize * 2.0 - 1.0) * MapHalf;
                    Vec3d up = PlaceAt(c, e, n, x, y, rw);
                    LocalWeather w = q.Mean(PlaceOf(atlas, up), t);
                    SeaState sea = q.Ocean(up, t);
                    int k = 4 * (j * MapSize + i);
                    double rate = w.RainRate + w.SnowRate;
                    double thRain = 6.0, excess = 1.0;
                    if (rate > 0.0)
                    {
                        thRain = InverseNormal(1.0 - WeatherQuery.RainArea(w.SkyCover, rate));
                        excess = Excess(thRain);
                    }

                    _a[k] = (float)CloudThreshold(w.SkyCover);
                    _a[k + 1] = (float)Math.Min(WeatherQuery.TauMax, WeatherQuery.TauPerMm * w.CloudWater / Math.Max(w.SkyCover, 0.02));
                    _a[k + 2] = (float)rate;
                    _a[k + 3] = (float)thRain;
                    _b[k] = (float)HazeExcess(w.Humidity);
                    _b[k + 1] = (float)w.SnowDepth;
                    _b[k + 2] = (float)w.WindEast;
                    _b[k + 3] = (float)w.WindNorth;
                    _c[k] = (float)(w.FreezingLevel * q.Source.LapseRate);
                    _c[k + 1] = (float)excess;
                    _c[k + 2] = (float)w.SkyCover;
                    _c[k + 3] = (float)w.Fog;
                    _d[k] = (float)(sea.Sea > 0.0 ? sea.IceFraction : 0.0);
                    _d[k + 1] = (float)sea.CurrentEast;
                    _d[k + 2] = (float)sea.CurrentNorth;
                    _d[k + 3] = 0f;
                }
            });
        }

        /// <summary>The extinction rain and snow add (the shaders work it from the rate), 1/m.</summary>
        public static double RainExtinction(in LocalWeather w) => 2.5e-4 * Math.Pow(w.RainRate, 0.63) + 1.3e-3 * Math.Pow(w.SnowRate, 0.7);

        /// <summary>A map texel's place: its ground (sea below 0), open ground or water (no hollow: the camera's own weather reads its hollow).</summary>
        public static WeatherPlace PlaceOf(HeightAtlas atlas, Vec3d up)
        {
            double h = atlas != null ? atlas.HeightAt(up) : 0.0;
            return new WeatherPlace(up, h, h < 0.0, 0.0, h < 0.0 ? 0.0002 : 0.1);
        }

        // The query's closed forms, again here for the map (the weather assembly keeps its maths internal).
        private static double Excess(double th) => Math.Exp(-0.5 * th * th) / Math.Sqrt(2.0 * Math.PI) - th * (1.0 - Cdf(th));

        private static double Cdf(double x)
        {
            double z = Math.Abs(x) / Math.Sqrt(2.0), t = 1.0 / (1.0 + 0.5 * z);
            double r = t * Math.Exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807
                + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
            return x >= 0.0 ? 1.0 - 0.5 * r : 0.5 * r;
        }

        private static double InverseNormal(double p)
        {
            double lo = -8.0, hi = 8.0;
            for (int i = 0; i < 60; i++)
            {
                double m = 0.5 * (lo + hi);
                if (Cdf(m) < p)
                {
                    lo = m;
                }
                else
                {
                    hi = m;
                }
            }

            return 0.5 * (lo + hi);
        }

        // Half floats: a float map filters at a quarter of the rate on the integrated GPU, and every map
        // value fits a half's range and precision (thresholds to 0.004, optical depth to 0.06 at 150).
        private ushort[] _half = new ushort[MapSize * MapSize * 4];

        private void Upload(Texture2D tex, float[] data)
        {
            if (_half.Length != data.Length)
            {
                _half = new ushort[data.Length];
            }

            for (int i = 0; i < data.Length; i++)
            {
                _half[i] = Half(data[i]);
            }

            tex.SetPixelData(_half, 0);
            tex.Apply(false, false);
        }

        /// <summary>A float as a half float's bits (round to nearest; out of range to infinity; under the smallest normal to 0).</summary>
        public static ushort Half(float f)
        {
            uint x = BitConverter.ToUInt32(BitConverter.GetBytes(f), 0);
            uint sign = (x >> 16) & 0x8000u;
            int exp = (int)((x >> 23) & 0xff) - 127 + 15;
            uint mant = x & 0x7fffffu;
            if (exp <= 0)
            {
                return (ushort)sign;
            }

            if (exp >= 31)
            {
                return (ushort)(sign | 0x7c00u);
            }

            uint h = sign | ((uint)exp << 10) | (mant >> 13);
            if ((mant & 0x1000u) != 0)
            {
                h++;
            }

            return (ushort)h;
        }

        private static Texture2D Make(string name, int size)
        {
            return new Texture2D(size, size, TextureFormat.RGBAHalf, false, true)
            {
                name = name,
                filterMode = FilterMode.Bilinear,
                wrapMode = TextureWrapMode.Clamp,
                hideFlags = HideFlags.DontSave,
            };
        }

        private static RenderTexture MakeField(string name, int size)
        {
            var rt = new RenderTexture(size, size, 0, RenderTextureFormat.RHalf, RenderTextureReadWrite.Linear)
            {
                name = name,
                filterMode = FilterMode.Bilinear,
                wrapMode = TextureWrapMode.Clamp,
                useMipMap = false,
                hideFlags = HideFlags.DontSave,
            };
            rt.Create();
            return rt;
        }

        private static Texture2D MakeNoise(int size, out Color32[] pixels)
        {
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, true, true)
            {
                name = "GlobeWxNoise",
                filterMode = FilterMode.Trilinear,
                wrapMode = TextureWrapMode.Repeat,
                hideFlags = HideFlags.DontSave,
            };
            var px = new Color32[size * size];
            for (int j = 0; j < size; j++)
            {
                for (int i = 0; i < size; i++)
                {
                    // Three octaves of tiling value noise per channel (lattices 4, 8 and 16 across), smoothstepped.
                    byte Ch(int salt)
                    {
                        double v = 0.5 * Tile(i, j, size, 4, salt) + 0.3 * Tile(i, j, size, 8, salt + 7) + 0.2 * Tile(i, j, size, 16, salt + 13);
                        return (byte)Math.Max(0, Math.Min(255, (int)Math.Round(v * 255.0)));
                    }

                    px[j * size + i] = new Color32(Ch(1), Ch(2), Ch(3), Ch(4));
                }
            }

            tex.SetPixels32(px);
            tex.Apply(true, false);
            pixels = px;
            return tex;
        }

        private static double Tile(int i, int j, int size, int cells, int salt)
        {
            double fx = (double)i / size * cells, fy = (double)j / size * cells;
            int x0 = (int)Math.Floor(fx), y0 = (int)Math.Floor(fy);
            double ax = fx - x0, ay = fy - y0;
            ax = ax * ax * ax * (ax * (ax * 6 - 15) + 10);
            ay = ay * ay * ay * (ay * (ay * 6 - 15) + 10);
            double H(int x, int y) => GlobeNoise.Hash3(((x % cells) + cells) % cells, ((y % cells) + cells) % cells, salt, 911);
            return (H(x0, y0) * (1 - ax) + H(x0 + 1, y0) * ax) * (1 - ay) + (H(x0, y0 + 1) * (1 - ax) + H(x0 + 1, y0 + 1) * ax) * ay;
        }

        private static void Destroy(UnityEngine.Object o)
        {
            if (o == null)
            {
                return;
            }

            if (Application.isPlaying)
            {
                UnityEngine.Object.Destroy(o);
            }
            else
            {
                UnityEngine.Object.DestroyImmediate(o);
            }
        }

        private static readonly int WavesId = Shader.PropertyToID("_GlobeWxWaves");
        private static readonly int LayersId = Shader.PropertyToID("_GlobeWxLayers");
        private static readonly int RadiusId = Shader.PropertyToID("_GlobeWxRadius");
        private static readonly int FieldId = Shader.PropertyToID("_GlobeWxFieldExtent");
        private static readonly int VeilParamsId = Shader.PropertyToID("_GlobeWxVeilParams");
        private static readonly int VeilSizeId = Shader.PropertyToID("_GlobeWxVeilSize");
    }
}
