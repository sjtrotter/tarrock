using System;
using System.Threading.Tasks;
using Tarrock.Sky;
using Tarrock.Weather;
using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The tape's cloud over the whole world, for the orrery (GlobeOrbitCloud.shader). Two maps,
    /// both laid out as cube atlases (GlobeCubeAtlas: no pole, no wedge-shaped texels):
    /// <list type="bullet">
    /// <item>the cells' fields as the query blends them (WeatherQuery.Mean, cells and hours): the
    /// cover, the in-cloud optical depth, the rain and the cloud's top above the ground; and the
    /// wind as a vector along the ground (a latitude-longitude map's east and north turn about a
    /// pole and drew spokes there). Baked off the main thread (on it when asked to wait), again
    /// whenever the tape's instant has moved ten game minutes or the inputs change.</item>
    /// <item>the query's own seeded field g over the whole sphere, drawn on the GPU every frame from
    /// the same waves, carried by the cells' wind (GlobeWxField.shader pass 2).</item>
    /// </list>
    /// The shell draws the world at the lens's scale: the cells' cover as smooth partial cloud, the
    /// field's texture only where its waves, shrunk to that scale, are wider than a pixel; a dev
    /// view draws the field at walked scale (spots).
    /// </summary>
    public sealed class GlobeWeatherOrbit : IDisposable
    {
        /// <summary>Texels on a face of the cells' atlas, and their border.</summary>
        public const int CellsFace = 48;
        public const int CellsPad = 2;

        /// <summary>Texels on a face of the field's atlas, and their border.</summary>
        public const int FieldFace = 256;
        public const int FieldPad = 2;

        private static readonly int CellsId = Shader.PropertyToID("_GlobeOrbitCells");
        private static readonly int OrbitHoldsId = Shader.PropertyToID("_GlobeOrbitHolds");
        private static readonly int OrbitHoldSizesId = Shader.PropertyToID("_GlobeOrbitHoldSizes");
        private static readonly int OrbitHoldCountId = Shader.PropertyToID("_GlobeOrbitHoldCount");
        private const int MaxOrbitHolds = 4;
        private readonly Vector4[] _orbitHolds = new Vector4[MaxOrbitHolds];
        private readonly Vector4[] _orbitHoldSizes = new Vector4[MaxOrbitHolds];
        private static readonly int WindId = Shader.PropertyToID("_GlobeOrbitWind");
        private static readonly int FieldId = Shader.PropertyToID("_GlobeOrbitField");
        private static readonly int OrbitId = Shader.PropertyToID("_GlobeOrbitCloud");
        private static readonly int AtlasId = Shader.PropertyToID("_GlobeOrbitAtlas");
        private static readonly int WavesId = Shader.PropertyToID("_GlobeWxWaves");
        private static readonly int LayersId = Shader.PropertyToID("_GlobeWxLayers");
        private static readonly int RadiusId = Shader.PropertyToID("_GlobeWxRadius");
        private static readonly int LensWavesId = Shader.PropertyToID("_GlobeOrbitWaves");
        private static readonly int LensLayersId = Shader.PropertyToID("_GlobeOrbitLayers");
        private static readonly int SurfaceId = Shader.PropertyToID("_GlobeOrbitSurface");
        private static readonly int CurrentId = Shader.PropertyToID("_GlobeOrbitCurrent");
        private static readonly int SurfaceOnId = Shader.PropertyToID("_GlobeOrbitSurfaceOn");

        /// <summary>
        /// The currents' dev view: its streaks move at this many times the current's speed, in walked
        /// metres per real second (a 0.05 m/s current's streaks move 400 m, about 2 degrees of the walked
        /// world, a second). The true drift, 0.05 to 0.5 m/s, cannot be seen at the lens's scale.
        /// </summary>
        public const double CurrentExaggeration = 8000.0;

        private readonly Material _fieldMaterial;
        private readonly Texture2D _cells;
        private readonly Texture2D _wind;
        private readonly Texture2D _surface;
        private readonly Texture2D _current;
        private readonly RenderTexture _field;
        private readonly int _cw = GlobeCubeAtlas.Width(CellsFace, CellsPad);
        private readonly int _ch = GlobeCubeAtlas.Height(CellsFace, CellsPad);
        private readonly float[] _bakeCells;
        private readonly float[] _bakeWind;
        private readonly float[] _bakeSurface;
        private readonly float[] _bakeCurrent;
        private readonly ushort[] _half;
        private readonly float[] _waves = new float[8 * WeatherQuery.ShapeWaves];
        private readonly Vector4[] _waveVectors = new Vector4[2 * WeatherQuery.ShapeWaves];
        private Task _job;
        private WeatherQuery _bakedQuery;
        private WeatherHoldSet _bakedHolds;
        private double _bakedInstant = double.NaN;
        private bool _uploaded;

        public GlobeWeatherOrbit(Shader fieldShader)
        {
            _bakeCells = new float[4 * _cw * _ch];
            _bakeWind = new float[4 * _cw * _ch];
            _bakeSurface = new float[4 * _cw * _ch];
            _bakeCurrent = new float[4 * _cw * _ch];
            _half = new ushort[4 * _cw * _ch];
            if (fieldShader == null)
            {
                return;
            }

            _fieldMaterial = new Material(fieldShader) { name = "GlobeWxOrbitField", hideFlags = HideFlags.DontSave };
            _cells = MakeMap("GlobeOrbitCells");
            _wind = MakeMap("GlobeOrbitWind");
            _surface = MakeMap("GlobeOrbitSurface");
            _current = MakeMap("GlobeOrbitCurrent");
            _field = new RenderTexture(GlobeCubeAtlas.Width(FieldFace, FieldPad), GlobeCubeAtlas.Height(FieldFace, FieldPad), 0, RenderTextureFormat.RHalf, RenderTextureReadWrite.Linear)
            {
                name = "GlobeOrbitField",
                filterMode = FilterMode.Bilinear,
                wrapMode = TextureWrapMode.Clamp,
                useMipMap = false,
                hideFlags = HideFlags.DontSave,
            };
            _field.Create();
            Shader.SetGlobalTexture(CellsId, _cells);
            Shader.SetGlobalTexture(WindId, _wind);
            Shader.SetGlobalTexture(SurfaceId, _surface);
            Shader.SetGlobalTexture(CurrentId, _current);
            Shader.SetGlobalVector(SurfaceOnId, Vector4.zero);
            Shader.SetGlobalTexture(FieldId, _field);
            Shader.SetGlobalVector(AtlasId, new Vector4(CellsFace, CellsPad, FieldFace, FieldPad));
            Shader.SetGlobalVector(OrbitId, Vector4.zero);
        }

        /// <summary>Whether a map has been uploaded (the shell has something to show).</summary>
        public bool Ready => _uploaded;

        /// <summary>Milliseconds the last bake took (off the main thread unless waited for).</summary>
        public double LastBakeMs { get; private set; }

        /// <summary>
        /// Show the tape's cloud at <paramref name="instantDays"/> on the orrery's shell. With
        /// <paramref name="wait"/> the map is baked now (the capture's frames). The orrery shows the
        /// world at the lens's scale (radius <paramref name="drawnRadius"/>): the cells' cover as
        /// smooth partial cloud, with the seeded field's waves, shrunk by walked over drawn radius,
        /// as a faint texture only where they are still wider than a pixel. With
        /// <paramref name="spotted"/> (a dev view) the field is drawn at walked scale instead.
        /// <para>The same bake carries the ground's sea ice (cover, the ocean query) and lying snow (the
        /// cells' cover, as the walked view draws it), drawn on the orrery's ground. The cloud's shell is
        /// shown with <paramref name="cloud"/>; with <paramref name="currents"/> the sea's currents are
        /// drawn as streaks moved at <see cref="CurrentExaggeration"/> times their speed over
        /// <paramref name="viewSeconds"/> (a dev view).</para>
        /// </summary>
        public void Update(WeatherQuery query, WeatherHoldSet holds, double instantDays, HeightAtlas atlas, double walkedRadius, double drawnRadius, bool wait, bool spotted, bool cloud, bool currents, double viewSeconds)
        {
            if (_fieldMaterial == null || query == null)
            {
                Hide();
                return;
            }

            if (_job != null && _job.IsCompleted)
            {
                Upload();
            }

            bool stale = query != _bakedQuery || holds != _bakedHolds || double.IsNaN(_bakedInstant) || Math.Abs(instantDays - _bakedInstant) > 10.0 / 1440.0;
            if (stale && (_job == null || _job.IsCompleted))
            {
                _bakedQuery = query;
                _bakedHolds = holds;
                _bakedInstant = instantDays;
                double t = instantDays;
                WeatherHoldSet h = holds ?? WeatherHoldSet.Empty;
                double rw = walkedRadius;
                _job = Task.Run(() => Bake(query, h, t, atlas, rw));
                if (wait)
                {
                    _job.Wait();
                    Upload();
                }
            }

            if (!_uploaded)
            {
                Hide();
                return;
            }

            SetHoldGlobals(holds ?? WeatherHoldSet.Empty, walkedRadius);

            query.ShapeLayers(instantDays, _waves, out double w0, out double a0, out double w1, out double a1);
            for (int i = 0; i < _waveVectors.Length; i++)
            {
                _waveVectors[i] = new Vector4(_waves[4 * i], _waves[4 * i + 1], _waves[4 * i + 2], _waves[4 * i + 3]);
            }

            if (spotted)
            {
                _fieldMaterial.SetVectorArray(WavesId, _waveVectors);
                _fieldMaterial.SetVector(LayersId, new Vector4((float)w0, (float)a0, (float)w1, (float)a1));
                _fieldMaterial.SetFloat(RadiusId, (float)walkedRadius);
                Graphics.Blit(null, _field, _fieldMaterial, 2);
            }
            else
            {
                // The same waves for the lens-scale texture, evaluated in the shell's own shader.
                Shader.SetGlobalVectorArray(LensWavesId, _waveVectors);
                Shader.SetGlobalVector(LensLayersId, new Vector4((float)w0, (float)a0, (float)w1, (float)a1));
            }

            Shader.SetGlobalVector(OrbitId, cloud ? new Vector4(1f, spotted ? 1f : 0f, (float)drawnRadius, 0f) : Vector4.zero);
            // x: the surface map is shown; y: the currents' dev view; z: its clock (real seconds, wrapped); w: its
            // exaggeration over the walked radius (radians of streak travel per real second per m/s).
            Shader.SetGlobalVector(SurfaceOnId, new Vector4(1f, currents ? 1f : 0f, (float)(viewSeconds % 3600.0), (float)(CurrentExaggeration / walkedRadius)));
        }

        /// <summary>No cloud on the orrery's shell, and no ice, snow or currents on its ground.</summary>
        public void Hide()
        {
            Shader.SetGlobalVector(OrbitId, Vector4.zero);
            Shader.SetGlobalVector(SurfaceOnId, Vector4.zero);
        }

        /// <summary>The cover, in-cloud optical depth and rain the cells give over the day side at the last bake (for the report): min, median, max of each.</summary>
        public void DaySideFigures(Vec3d sun, out double[] cover, out double[] tau, out double[] rain)
        {
            var c = new System.Collections.Generic.List<double>();
            var t = new System.Collections.Generic.List<double>();
            var r = new System.Collections.Generic.List<double>();
            for (int y = 0; y < _ch; y++)
            {
                for (int x = 0; x < _cw; x++)
                {
                    int tile = CellsFace + 2 * CellsPad;
                    int lx = x % tile, ly = y % tile;
                    if (lx < CellsPad || ly < CellsPad || lx >= CellsPad + CellsFace || ly >= CellsPad + CellsFace)
                    {
                        continue;
                    }

                    if (Vec3d.Dot(GlobeCubeAtlas.DirectionOf(x, y, CellsFace, CellsPad), sun) <= 0.0)
                    {
                        continue;
                    }

                    int k = 4 * (y * _cw + x);
                    c.Add(_bakeCells[k]);
                    t.Add(_bakeCells[k + 1]);
                    r.Add(_bakeCells[k + 2]);
                }
            }

            cover = Spread(c);
            tau = Spread(t);
            rain = Spread(r);
        }

        public void Dispose()
        {
            _job?.Wait();
            if (_field != null)
            {
                _field.Release();
                UnityEngine.Object.Destroy(_field);
            }

            if (_cells != null)
            {
                UnityEngine.Object.Destroy(_cells);
            }

            if (_wind != null)
            {
                UnityEngine.Object.Destroy(_wind);
            }

            if (_surface != null)
            {
                UnityEngine.Object.Destroy(_surface);
            }

            if (_current != null)
            {
                UnityEngine.Object.Destroy(_current);
            }

            if (_fieldMaterial != null)
            {
                UnityEngine.Object.Destroy(_fieldMaterial);
            }
        }

        private static double[] Spread(System.Collections.Generic.List<double> v)
        {
            if (v.Count == 0)
            {
                return new[] { 0.0, 0.0, 0.0 };
            }

            v.Sort();
            return new[] { v[0], v[v.Count / 2], v[v.Count - 1] };
        }

        private Texture2D MakeMap(string name) =>
            new Texture2D(_cw, _ch, TextureFormat.RGBAHalf, false, true)
            {
                name = name,
                filterMode = FilterMode.Bilinear,
                wrapMode = TextureWrapMode.Clamp,
                hideFlags = HideFlags.DontSave,
            };

        // The holds' clearings for the orbit's cloud, per pixel: each clearing zone's centre (planet frame)
        // and strength, and its reach and edge as angles; the edge widened to a third of the reach at
        // least, so the hole is soft like any gap in the cloud at this scale.
        private void SetHoldGlobals(WeatherHoldSet set, double walkedRadius)
        {
            int n = 0;
            for (int h = 0; h < set.Count && n < MaxOrbitHolds; h++)
            {
                double s = set.Strength(h);
                if (!(s > 0.0))
                {
                    continue;
                }

                WeatherHold hold = set.Hold(h);
                foreach (WeatherHoldZone z in hold.Zones)
                {
                    if (n >= MaxOrbitHolds || !z.Held.ClearSky)
                    {
                        continue;
                    }

                    _orbitHolds[n] = new Vector4((float)hold.Centre.X, (float)hold.Centre.Y, (float)hold.Centre.Z, (float)s);
                    _orbitHoldSizes[n] = new Vector4((float)(z.Reach / walkedRadius), (float)(Math.Max(z.Edge, z.Reach / 3.0) / walkedRadius), 0f, 0f);
                    n++;
                }
            }

            Shader.SetGlobalVectorArray(OrbitHoldsId, _orbitHolds);
            Shader.SetGlobalVectorArray(OrbitHoldSizesId, _orbitHoldSizes);
            Shader.SetGlobalFloat(OrbitHoldCountId, n);
        }

        private void Bake(WeatherQuery q, WeatherHoldSet holds, double t, HeightAtlas atlas, double walkedRadius)
        {
            var watch = System.Diagnostics.Stopwatch.StartNew();
            Parallel.For(0, _ch, new ParallelOptions { MaxDegreeOfParallelism = 4 }, y =>
            {
                for (int x = 0; x < _cw; x++)
                {
                    Vec3d up = GlobeCubeAtlas.DirectionOf(x, y, CellsFace, CellsPad);
                    WeatherPlace place = GlobeWeatherMaps.PlaceOf(atlas, up);
                    // The office holds laid over the model's cells for their rain; their cover and depth
                    // stay the model's, the holds' clearings drawn over them per pixel (GlobeOrbitWeather.hlsl
                    // GlobeOrbitHoldClear), round and soft, not as a few cells' texels.
                    LocalWeather m = q.Mean(place, t);
                    LocalWeather w = holds.Apply(m, up, walkedRadius, 0.0);
                    int k = 4 * (y * _cw + x);
                    _bakeCells[k] = (float)m.SkyCover;
                    _bakeCells[k + 1] = (float)Math.Min(WeatherQuery.TauMax, WeatherQuery.TauPerMm * m.CloudWater / Math.Max(m.SkyCover, 0.02));
                    _bakeCells[k + 2] = (float)(w.RainRate + w.SnowRate);
                    _bakeCells[k + 3] = (float)Math.Max(100.0, w.CloudTop - Math.Max(place.GroundHeight, 0.0));
                    Vec3d wind = GlobeCubeAtlas.WindVector(up, w.WindEast, w.WindNorth);
                    _bakeWind[k] = (float)wind.X;
                    _bakeWind[k + 1] = (float)wind.Y;
                    _bakeWind[k + 2] = (float)wind.Z;
                    _bakeWind[k + 3] = 0f;
                    SeaState sea = q.Ocean(up, t);
                    _bakeSurface[k] = (float)(sea.Sea > 0.0 ? sea.IceFraction : 0.0);
                    _bakeSurface[k + 1] = (float)w.SnowCover;
                    _bakeSurface[k + 2] = (float)(sea.Known ? Math.Sqrt(sea.CurrentEast * sea.CurrentEast + sea.CurrentNorth * sea.CurrentNorth) : 0.0);
                    _bakeSurface[k + 3] = 0f;
                    Vec3d current = GlobeCubeAtlas.WindVector(up, sea.CurrentEast, sea.CurrentNorth);
                    _bakeCurrent[k] = (float)current.X;
                    _bakeCurrent[k + 1] = (float)current.Y;
                    _bakeCurrent[k + 2] = (float)current.Z;
                    _bakeCurrent[k + 3] = 0f;
                }
            });
            LastBakeMs = watch.Elapsed.TotalMilliseconds;
        }

        private void Upload()
        {
            Put(_cells, _bakeCells);
            Put(_wind, _bakeWind);
            Put(_surface, _bakeSurface);
            Put(_current, _bakeCurrent);
            _uploaded = true;
            _job = null;
        }

        private void Put(Texture2D tex, float[] data)
        {
            for (int k = 0; k < data.Length; k++)
            {
                _half[k] = Mathf.FloatToHalf(data[k]);
            }

            tex.SetPixelData(_half, 0);
            tex.Apply(false, false);
        }
    }
}
