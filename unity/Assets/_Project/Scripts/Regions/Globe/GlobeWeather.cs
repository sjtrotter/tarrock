using System;
using System.Collections.Generic;
using System.IO;
using Tarrock.Sky;
using Tarrock.Weather;
using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The weather in the globe prototype: recorded tapes of a climate model's fields
    /// (Tarrock.Weather's WeatherTape, through IWeatherSource), the weather query at the camera's
    /// place, the maps round the camera for the shaders (<see cref="GlobeWeatherMaps"/>), the
    /// falling rain and snow (<see cref="GlobePrecipitation"/>), and the shaders' weather globals
    /// (GlobeWeather.hlsl). Everything drawn reads WeatherQuery and nothing else.
    /// <para>
    /// Tape time either follows the game clock (the prototype's sky is then set to the tape's own
    /// release stamps and instant, so the sun stands where the model had it) or is scrubbed on its
    /// own for review. Each drawn layer can be switched off.
    /// </para>
    /// </summary>
    public sealed class GlobeWeather : IDisposable
    {
        /// <summary>Clock seconds per game day (GameClock): the shaping field and the drift run in clock time.</summary>
        private const double ClockSecondsPerDay = 1440.0;

        /// <summary>How long the cells' maps may show one instant before they are baked again, clock seconds (a game minute: the cells change hourly).</summary>
        private const double RebakeSeconds = 1.0;

        /// <summary>How far the camera may move from the maps' centre before they are baked round it again, m.</summary>
        private const double RecentreMetres = 1500.0;

        /// <summary>How many frames the camera's full query (WeatherQuery.At) is kept for at most.</summary>
        private const int HereEveryFrames = 4;

        private readonly List<string> _paths = new List<string>();
        private readonly Dictionary<int, WeatherTape> _loaded = new Dictionary<int, WeatherTape>();
        private readonly int _seed;
        private readonly GlobeWeatherMaps _maps;
        private readonly GlobeWeatherOrbit _orbit;
        private readonly GlobePrecipitation _precip;
        private WeatherQuery _query;
        private IWeatherSource _source;
        private double _scrubDays;
        private double _lastBakeClock = double.NegativeInfinity;
        private double _walkedRadius;
        private int _frames;
        private WeatherQuery _hereQuery;
        private double _hereT = double.NaN;
        private Vec3d _hereC;
        private WeatherPlace _herePlace;
        private int _hereAge;
        private double _cloudBaseAsl = double.PositiveInfinity;
        private double _cloudClock = double.NaN;
        private double _currentViewSeconds;
        private LocalWeather _hereModel;
        private readonly Vector4[] _holdZones = new Vector4[MaxHoldZones];
        private readonly Vector4[] _holdFx = new Vector4[MaxHoldZones];
        private readonly Vector4[] _holdFx2 = new Vector4[MaxHoldZones];
        private readonly Vector4[] _holdRing = new Vector4[MaxHoldZones];
        private double _rainSeconds;
        private Texture2D _grain;
        private RenderTexture _skyVeilTab;
        private readonly GlobeMarkedBlit _marked = new GlobeMarkedBlit();
        private WeatherHoldZone _shaftZone;
        private Vec3d _shaftCentre;
        private double _shaftDepth = -1.0, _shaftBase = -1.0, _shaftReach = -1.0, _shaftSlope = -1.0;
        private readonly double[] _shaftSky = new double[ShaftTable];
        private readonly Vector4[] _shaftSkyV = new Vector4[ShaftTable / 4];

        /// <summary>The most hold zones the shaders lay over the weather maps (GlobeWeather.hlsl GlobeHoldAt).</summary>
        public const int MaxHoldZones = 4;
        private readonly float[] _floeWaves = new float[4 * WeatherQuery.FloeWaveCount];
        private readonly Vector4[] _floeVectors = new Vector4[WeatherQuery.FloeWaveCount];
        private WeatherQuery _floeQuery;
        private double _cloudT = double.NaN;
        private Vec3d _cloudC;
        private WeatherQuery _cloudQuery;
        private GlobeWeatherLayers _cloudLayers;
        private readonly Camera _camera;
        private readonly Material _cloudMaterial;

        /// <summary>The cloud's body (GlobeCloud.shader): null if the shader is not wired.</summary>
        public GlobeCloudPass CloudPass { get; }

        public GlobeWeather(string tapeDirectory, int seed, double walkedRadius, Shader precipShader, Shader fieldShader, Shader cloudShader, Camera camera)
        {
            _seed = seed;
            _walkedRadius = walkedRadius;
            TapeDirectory = tapeDirectory;
            if (!string.IsNullOrEmpty(tapeDirectory) && Directory.Exists(tapeDirectory))
            {
                var files = new List<string>(Directory.GetFiles(tapeDirectory, "*.tape"));
                files.Sort(CompareTapes);
                _paths.AddRange(files);
            }

            _maps = new GlobeWeatherMaps(fieldShader);
            _orbit = new GlobeWeatherOrbit(fieldShader);
            _precip = new GlobePrecipitation(precipShader, camera);
            _camera = camera;
            if (cloudShader != null)
            {
                _cloudMaterial = new Material(cloudShader) { name = "GlobeCloud", hideFlags = HideFlags.DontSave };
                CloudPass = new GlobeCloudPass(_cloudMaterial);
            }

            UnityEngine.Rendering.RenderPipelineManager.beginCameraRendering += OnBeginCamera;
            Shader.SetGlobalTexture(MapAId, _maps.A);
            Shader.SetGlobalTexture(MapBId, _maps.B);
            Shader.SetGlobalTexture(MapCId, _maps.C);
            Shader.SetGlobalTexture(CoverMaxId, _maps.CoverMax);
            Shader.SetGlobalTexture(MapDId, _maps.D);
            Shader.SetGlobalTexture(NoiseId, _maps.Noise);
            if (_maps.VeilTable != null)
            {
                Shader.SetGlobalTexture(VeilTableId, _maps.VeilTable);
            }
            if (_maps.FieldWired)
            {
                Shader.SetGlobalTexture(FieldNearId, _maps.FieldNear);
                Shader.SetGlobalTexture(FieldFarId, _maps.FieldFar);
                Shader.SetGlobalVector(FieldSizesId, new Vector4(GlobeWeatherMaps.FieldNearSize, GlobeWeatherMaps.FieldFarSize, GlobeWeatherMaps.VeilBearings, 0f));
            }
            else
            {
                Debug.LogWarning("[GlobeWeather] no field shader wired: cloud and rain are drawn as the cells' means, unshaped");
            }
            SetOff();
        }

        public string TapeDirectory { get; }

        /// <summary>Whether weather is drawn at all (off: the clear world, as before the weather).</summary>
        public bool Enabled { get; set; } = true;

        /// <summary>Which drawn layers are on.</summary>
        public GlobeWeatherLayers Layers { get; set; } = GlobeWeatherLayers.All;

        /// <summary>Whether tape time follows the game clock (true) or is scrubbed on its own.</summary>
        public bool FollowClock { get; private set; } = true;

        public int TapeCount => _paths.Count;

        public int TapeIndex { get; private set; } = -1;

        public string TapeName => TapeIndex >= 0 ? Path.GetFileNameWithoutExtension(_paths[TapeIndex]) : "none";

        /// <summary>The tape now playing (null: none).</summary>
        public WeatherTape Tape => TapeIndex >= 0 && _loaded.TryGetValue(TapeIndex, out WeatherTape t) ? t : null;

        /// <summary>What the query reads: the tape, or the tape with inputs overridden (<see cref="Override"/>).</summary>
        public IWeatherSource Source => _source;

        public WeatherQuery Query => _query;

        /// <summary>Whether weather is being drawn now.</summary>
        public bool Active => Enabled && _query != null;

        /// <summary>The instant the weather is read at, days.</summary>
        public double TapeDays { get; private set; }

        /// <summary>The tape's frame at or before <see cref="TapeDays"/>.</summary>
        public int FrameIndex => Tape != null ? Tape.FrameIndexAt(TapeDays) : -1;

        /// <summary>The weather at the camera's place, everything (WeatherQuery.At).</summary>
        public LocalWeather Here { get; private set; }

        /// <summary>The angle between the tape's sub-solar direction and the sky query's at the tape's frame, degrees (NaN: not checked).</summary>
        public double SkyResidualDegrees { get; private set; } = double.NaN;

        /// <summary>The largest such angle over the whole tape when it was loaded into the sky, degrees.</summary>
        public double SkyResidualMaxDegrees { get; private set; } = double.NaN;

        /// <summary>Main-thread milliseconds spent on the weather last frame (query, light, globals, uploads).</summary>
        public double LastCpuMs { get; private set; }

        /// <summary>Milliseconds the camera's own query took last frame (WeatherQuery.At).</summary>
        public double LastQueryMs { get; private set; }

        public GlobeWeatherMaps Maps => _maps;

        public GlobePrecipitation Precipitation => _precip;

        /// <summary>The direct light's transmission through the cloud at the camera (sun, moon) and the cloud's share of the sky round it.</summary>
        public double SunThrough { get; private set; } = 1.0;
        public double MoonThrough { get; private set; } = 1.0;
        public double CoverAround { get; private set; }
        public double TauInCloud { get; private set; }

        /// <summary>Standing water on the ground held at this many mm for review (null: the query's), labelled in the readout.</summary>
        public double? GroundWaterOverride { get; set; }

        /// <summary>A label shown while the query's inputs are overridden (null: the tape as recorded).</summary>
        public string OverrideLabel => (_source as WeatherOverride)?.Label;

        public bool Has(GlobeWeatherLayers layer) => Active && (Layers & layer) != 0;

        /// <summary>Play tape <paramref name="index"/>; in clock-following mode the sky is set to the tape's.</summary>
        public void SelectTape(int index, GlobeSkyClock sky)
        {
            if (_paths.Count == 0)
            {
                return;
            }

            index = ((index % _paths.Count) + _paths.Count) % _paths.Count;
            if (!_loaded.TryGetValue(index, out WeatherTape tape))
            {
                var watch = System.Diagnostics.Stopwatch.StartNew();
                tape = WeatherTape.Load(_paths[index]);
                _loaded[index] = tape;
                Debug.Log(string.Format(System.Globalization.CultureInfo.InvariantCulture,
                    "[GlobeWeather] loaded {0}: {1}, {2} cells, {3} frames (days {4:F3} to {5:F3}) in {6:F0} ms",
                    Path.GetFileName(_paths[index]), tape.Model, tape.Grid.CellCount, tape.FrameCount, tape.FirstDay, tape.LastDay, watch.Elapsed.TotalMilliseconds));
            }

            TapeIndex = index;
            _source = tape;
            _query = new WeatherQuery(_source, _seed, _walkedRadius);
            _scrubDays = tape.FirstDay;
            _lastBakeClock = double.NegativeInfinity;
            if (FollowClock && sky != null)
            {
                LoadSky(sky, tape.FirstDay);
            }
        }

        /// <summary>Hold some of the tape's inputs at stated values (null: none), labelled in the readout.</summary>
        public void Override(IEnumerable<KeyValuePair<WeatherField, double>> values, string label)
        {
            WeatherTape tape = Tape;
            if (tape == null)
            {
                return;
            }

            _source = values == null ? (IWeatherSource)tape : new WeatherOverride(tape, values, label);
            _query = new WeatherQuery(_source, _seed, _walkedRadius);
            _lastBakeClock = double.NegativeInfinity;
        }

        /// <summary>Follow the game clock (the sky is set to the tape's at the clock's instant) or scrub on its own.</summary>
        public void SetFollowClock(bool follow, GlobeSkyClock sky)
        {
            FollowClock = follow;
            WeatherTape tape = Tape;
            if (follow && tape != null && sky != null)
            {
                LoadSky(sky, Clamp(TapeDays, tape.FirstDay, tape.LastDay));
            }
            else
            {
                _scrubDays = TapeDays;
            }
        }

        /// <summary>Move tape time by <paramref name="hours"/> (scrubbing; switches to scrub mode).</summary>
        public void Scrub(double hours)
        {
            WeatherTape tape = Tape;
            if (tape == null)
            {
                return;
            }

            FollowClock = false;
            _scrubDays = Clamp(_scrubDays + hours / 24.0, tape.FirstDay, tape.LastDay);
        }

        /// <summary>Set scrubbed tape time (scrub mode).</summary>
        public void SetTapeDays(double days)
        {
            WeatherTape tape = Tape;
            if (tape == null)
            {
                return;
            }

            FollowClock = false;
            _scrubDays = Clamp(days, tape.FirstDay, tape.LastDay);
        }

        /// <summary>The walked radius changed (the 8 km globe): the shape is laid out in walked metres.</summary>
        public void SetWalkedRadius(double radius)
        {
            _walkedRadius = radius;
            if (_source != null)
            {
                _query = new WeatherQuery(_source, _seed, radius);
                _lastBakeClock = double.NegativeInfinity;
            }
        }

        /// <summary>Put the sky where the tape's model had it: its release stamps and the clock at <paramref name="instantDays"/>. Checks the sun against the tape.</summary>
        public void LoadSky(GlobeSkyClock sky, double instantDays) => LoadSky(sky, instantDays, true);

        /// <summary>As <see cref="LoadSky(GlobeSkyClock, double)"/>; <paramref name="check"/>: compare the sun with every frame's (a capture's film skips it).</summary>
        public void LoadSky(GlobeSkyClock sky, double instantDays, bool check)
        {
            WeatherTape tape = Tape;
            if (tape == null || sky == null)
            {
                return;
            }

            WeatherFrame f = tape.Frame(tape.FrameIndexAt(instantDays));
            sky.Load(new ReleaseStamps(f.SunStamp, f.DeathStamp, null), instantDays);
            if (!check)
            {
                return;
            }

            double worst = 0.0;
            var any = GlobePlace.FromDirection(new Vec3d(0.0, 0.0, 1.0));
            for (int k = 0; k < tape.FrameCount; k++)
            {
                WeatherFrame fk = tape.Frame(k);
                SkyAnswer a = SkyQuery.At(sky.Definition, sky.Stamps, any, fk.InstantDays);
                worst = Math.Max(worst, Angle(a.SunDirection, fk.SubSolar));
            }

            SkyResidualMaxDegrees = worst;
            Debug.Log(string.Format(System.Globalization.CultureInfo.InvariantCulture,
                "[GlobeWeather] sky set to tape {0}: Sun {1}, Death {2}, clock day {3:F4}; sun against the tape's sub-solar direction, largest over {4} frames: {5:E2} deg",
                TapeName, f.SunStamp.HasValue ? f.SunStamp.Value.ToString("F3") : "bound", f.DeathStamp.HasValue ? f.DeathStamp.Value.ToString("F3") : "bound",
                instantDays, tape.FrameCount, worst));
        }

        /// <summary>
        /// One frame: the instant, the weather at the camera's place, the maps (baked off the main
        /// thread; <paramref name="wait"/> bakes now, for a capture), and the shaders' globals.
        /// </summary>
        public void Frame(in GlobeLens lens, GlobeSkyClock sky, HeightAtlas atlas, double clockSeconds, double realDt, bool wait)
        {
            var watch = System.Diagnostics.Stopwatch.StartNew();
            WeatherTape tape = Tape;
            if (!Active || tape == null)
            {
                SetOff();
                _precip.Set(false, default, default, 0.0, default, Vec3d.Zero);
                LastCpuMs = watch.Elapsed.TotalMilliseconds;
                return;
            }

            TapeDays = FollowClock ? Clamp(sky.InstantDays, tape.FirstDay, tape.LastDay) : _scrubDays;
            double t = TapeDays;
            Vec3d c = lens.C;

            // The camera's own place: its ground, whether it is water, its hollow (how far it lies below the
            // ground 250 m round), and the weather there in full. Asked again every fourth frame, or at once
            // when the camera has moved 20 m, the tape's instant has moved a game minute or the inputs changed
            // (walking, the weather changes far slower than that).
            double h = atlas.HeightAt(c);
            bool hereStale = _hereQuery != _query || double.IsNaN(_hereT) || ++_hereAge >= HereEveryFrames
                || Math.Abs(t - _hereT) > 1.0 / 1440.0 || (c - _hereC).Length * lens.WalkedRadius > 20.0;
            if (hereStale)
            {
                double ring = 0.0;
                for (int k = 0; k < 8; k++)
                {
                    double b = k * Math.PI / 4.0;
                    GlobeWeatherMaps.Axes(c, out Vec3d e0, out Vec3d n0);
                    ring += Math.Max(0.0, atlas.HeightAt(GlobeWeatherMaps.PlaceAt(c, e0, n0, 250.0 * Math.Cos(b), 250.0 * Math.Sin(b), lens.WalkedRadius)));
                }

                double hollow = Math.Max(0.0, ring / 8.0 - Math.Max(h, 0.0));
                _herePlace = new WeatherPlace(c, h, h < 0.0, hollow, h < 0.0 ? 0.0002 : 0.1);
                var q0 = System.Diagnostics.Stopwatch.StartNew();
                _hereModel = _query.At(_herePlace, t);
                HereSea = _query.Ocean(_herePlace, t);
                LastQueryMs = q0.Elapsed.TotalMilliseconds;
                _hereQuery = _query;
                _hereT = t;
                _hereC = c;
                _hereAge = 0;
            }

            WeatherPlace place = _herePlace;
            // The office holds laid over the model's weather at the camera every frame (a release fades them).
            Here = ActiveHolds.Apply(_hereModel, place.Up, lens.WalkedRadius);
            HoldsHere = ActiveHolds.At(place.Up, lens.WalkedRadius);

            // The cloud's accumulation over frames: the drift since the last frame (the wind at the
            // camera over the clock's seconds), and a fresh start after a jump (the inputs, the tape's
            // instant by more than two game minutes, the camera by more than 30 m, the layers).
            if (CloudPass != null)
            {
                double dClock = double.IsNaN(_cloudClock) ? 0.0 : clockSeconds - _cloudClock;
                bool jump = _cloudQuery != _query || double.IsNaN(_cloudT) || Math.Abs(t - _cloudT) > 2.0 / 1440.0
                    || (c - _cloudC).Length * lens.WalkedRadius > 30.0 || _cloudLayers != Layers;
                if (jump)
                {
                    CloudPass.ResetHistory();
                }

                CloudPass.Drift = new Vector2((float)(Here.WindEast * dClock), (float)(Here.WindNorth * dClock));
                _cloudClock = clockSeconds;
                _cloudQuery = _query;
                _cloudT = t;
                _cloudC = c;
                _cloudLayers = Layers;
            }

            // The sky's light through the cloud at the camera (GlobeWxDirect's mirror: the optical depth
            // where each body's light crosses the cloud's middle).
            SkyAnswer camSky = sky.At(GlobePlace.FromDirection(c));
            double baseAbove = CloudBaseAbove(Here, h);
            double baseAsl = Math.Max(h, 0.0) + baseAbove, topAsl = baseAsl + Thickness(Here, h);
            SunThrough = Through(place, camSky.SunDirection, baseAsl, topAsl, t, lens.WalkedRadius);
            Vec3d toMoon = (GlobeSkyLight.MoonPosition(camSky) - c).Normalized();
            MoonThrough = Through(place, toMoon, baseAsl, topAsl, t, lens.WalkedRadius);
            CoverAround = Here.SkyCover;
            TauInCloud = Math.Min(WeatherQuery.TauMax, WeatherQuery.TauPerMm * Here.CloudWater / Math.Max(Here.SkyCover, 0.02));
            if (!Has(GlobeWeatherLayers.Cloud))
            {
                SunThrough = 1.0;
                MoonThrough = 1.0;
                CoverAround = 0.0;
            }

            // The maps: upload a finished bake; start another when the shown one is old or off-centre.
            bool uploaded = _maps.Poll();
            double since = clockSeconds - _lastBakeClock;
            bool offCentre = !_maps.Ready || GlobeGeodesy.Angle(_maps.Centre, c) * lens.WalkedRadius > RecentreMetres;
            bool stale = !_maps.Ready || Math.Abs(t - _maps.Instant) * ClockSecondsPerDay > RebakeSeconds || since < 0.0;
            if (wait || ((offCentre || stale) && !_maps.Busy))
            {
                _maps.Request(_query, c, t, atlas, lens.WalkedRadius, wait);
                _lastBakeClock = clockSeconds;
            }

            _rainSeconds = (_rainSeconds + Math.Max(0.0, realDt)) % 3600.0;
            UpdateShaft(atlas, camSky, t, lens.WalkedRadius);
            OpenSkyHere = SidewaysAt(c, lens.WalkedRadius, baseAbove) * Here.SkyCover;
            SetGlobals(lens, camSky, h, baseAbove, t);
            // The fields every eighth frame each, staggered (the cloud drifts about a metre in that
            // time), and both at once when new maps arrive (their centre may have moved).
            bool fresh = wait || uploaded;
            _maps.DrawField(_query, t, lens.WalkedRadius, c, Here.SnowFraction, GlobeWeatherMaps.HazeExcess(Here.Humidity), fresh || (_frames++ & 7) == 0, fresh || (_frames & 7) == 4);
            _precip.Set(Has(GlobeWeatherLayers.Precipitation), Here, lens, realDt, camSky, VeilLight(camSky, c));
            LastCpuMs = watch.Elapsed.TotalMilliseconds;
        }

        /// <summary>Nothing of the weather this frame (the orrery is showing).</summary>
        /// <summary>The tape's cloud over the whole world on the orrery's shell (GlobeWeatherOrbit), at the tape's instant.</summary>
        public void Orbit(GlobeSkyClock sky, HeightAtlas atlas, double drawnRadius, bool wait, double realDt, Vec3d? centre)
        {
            WeatherTape tape = Tape;
            if (!Active || tape == null)
            {
                _orbit.Hide();
                OrbitCentre = null;
                return;
            }

            TapeDays = FollowClock ? Clamp(sky.InstantDays, tape.FirstDay, tape.LastDay) : _scrubDays;
            // The weather under the orbit view's centre (the readout's line in orbit).
            OrbitCentre = centre;
            if (centre.HasValue)
            {
                WeatherPlace place = GlobeWeatherMaps.PlaceOf(atlas, centre.Value);
                OrbitHere = ActiveHolds.Apply(_query.Sample(place, TapeDays), centre.Value, _walkedRadius, 0.0);
                OrbitHereSea = _query.Ocean(place, TapeDays);
                HoldsHere = ActiveHolds.At(centre.Value, _walkedRadius);
            }
            else
            {
                HoldsHere = Array.Empty<KeyValuePair<string, double>>();
            }
            _currentViewSeconds += OrbitCurrents ? Math.Max(0.0, realDt) : 0.0;
            _orbit.Update(_query, ActiveHolds, TapeDays, atlas, _walkedRadius, drawnRadius, wait, OrbitSpotted, Has(GlobeWeatherLayers.Cloud) && !OrbitCurrents, OrbitCurrents, _currentViewSeconds);
        }

        /// <summary>
        /// A comparison switch (captures): rain and steam drawn as before round 12, along the ground
        /// distance only, not standing up the view ray to the cloud base (GlobeCommon.hlsl GlobeWxSkyVeil).
        /// </summary>
        public bool ShaftsOff { get; set; }

        /// <summary>A comparison switch (captures): no open sky seen sideways through a hold's clearing (GlobeHold.hlsl GlobeHoldOpenSky).</summary>
        public bool SideSkylightOff { get; set; }

        /// <summary>A comparison switch (captures): the standing rain without its falling grain (GlobeCommon.hlsl GlobeWxRainGrain).</summary>
        public bool RainGrainOff { get; set; }

        /// <summary>Cover under which the maps hold no cloud to draw.</summary>
        public const double NoCloud = 0.0005;

        /// <summary>A comparison switch (captures): skip the cloud's drawing where none can be (the whole draw with no cloud on the maps; each step of the march in a tile with none). On in play.</summary>
        public bool CloudSkip { get; set; } = true;

        private bool _cloudSkipped;
        private bool _wallKeyword;
        private double _underOverVeil = 1.0;

        /// <summary>A measuring switch (captures): the far sky not greyed by the cover each ray meets (GlobeSky.shader OvercastFar).</summary>
        public bool FarOvercastOff { get; set; }

        /// <summary>A trial switch (captures): the rain's streaks leaning in the wind across the view (a shear by elevation).</summary>
        public bool RainLean { get; set; }

        /// <summary>The cloud shader's pass that draws the sky's veil's table (GlobeCloud.shader "GlobeWxSkyVeilTable").</summary>
        private const int SkyVeilTablePass = 7;

        // The sky's veil's table: bearing (256) by sqrt(elevation / 90 degrees) (128), drawn each frame
        // from the veil table and the camera's air (GlobeCommon.hlsl GlobeWxSkyVeilParts), so the sky and
        // the cloud's full-resolution composite read it in one fetch. Off without the cloud's material.
        private void DrawSkyVeilTable()
        {
            if (_cloudMaterial == null)
            {
                Shader.SetGlobalVector(SkyVeilTabOnId, Vector4.zero);
                return;
            }

            if (_skyVeilTab == null)
            {
                _skyVeilTab = new RenderTexture(256, 128, 0, RenderTextureFormat.ARGBHalf, RenderTextureReadWrite.Linear)
                {
                    name = "GlobeWxSkyVeilTable",
                    wrapModeU = TextureWrapMode.Repeat,
                    wrapModeV = TextureWrapMode.Clamp,
                    filterMode = FilterMode.Bilinear,
                    hideFlags = HideFlags.DontSave,
                };
                _skyVeilTab.Create();
            }

            Shader.SetGlobalVector(SkyVeilTabOnId, Vector4.zero);
            _marked.Blit("Globe sky veil table", _skyVeilTab, _cloudMaterial, SkyVeilTablePass);
            Shader.SetGlobalTexture(SkyVeilTabId, _skyVeilTab);
            Shader.SetGlobalVector(SkyVeilTabOnId, new Vector4(SkyVeilTableOff ? 0f : 1f, 0f, 0f, 0f));
        }

        /// <summary>A comparison switch (captures): the sky's veil worked out per pixel, not read from its table.</summary>
        public bool SkyVeilTableOff { get; set; }

        // The rain's grain: 256 x 256 white noise in one channel, tiling and bilinear (each read a smooth
        // value noise), seeded, made once.
        private Texture2D GrainTexture()
        {
            if (_grain != null)
            {
                return _grain;
            }

            const int size = 256;
            _grain = new Texture2D(size, size, TextureFormat.R8, false, true)
            {
                name = "GlobeWxGrain",
                wrapMode = TextureWrapMode.Repeat,
                filterMode = FilterMode.Bilinear,
                hideFlags = HideFlags.DontSave,
            };
            var rng = new System.Random(20261224);
            var px = new byte[size * size];
            rng.NextBytes(px);
            _grain.LoadRawTextureData(px);
            _grain.Apply(false, true);
            return _grain;
        }

        /// <summary>The open sky the camera's place sees sideways through a hold's clearing, times the cloud over it (the readout's figure).</summary>
        public double OpenSkyHere { get; private set; }

        /// <summary>The orrery's sea currents as streaks (a dev view, key G): advected at <see cref="GlobeWeatherOrbit.CurrentExaggeration"/> times the current, the cloud's shell hidden.</summary>
        public bool OrbitCurrents { get; set; }

        /// <summary>The office holds in force (the bootstrap sets them each frame, their strengths fading on a release).</summary>
        public WeatherHoldSet Holds { get; set; } = WeatherHoldSet.Empty;

        /// <summary>The holds that reach the camera's place (each one's name and weight) at the last frame.</summary>
        public IReadOnlyList<KeyValuePair<string, double>> HoldsHere { get; private set; } = Array.Empty<KeyValuePair<string, double>>();

        /// <summary>All holds left out (a dev view: the model's weather everywhere).</summary>
        public bool HoldsOff { get; set; }

        /// <summary>The holds as drawn: <see cref="Holds"/>, or none while <see cref="HoldsOff"/>.</summary>
        public WeatherHoldSet ActiveHolds => HoldsOff || Holds == null ? WeatherHoldSet.Empty : Holds;

        /// <summary>The ground under the orbit view's centre at the last orbit frame (null: none, or not in orbit).</summary>
        public Vec3d? OrbitCentre { get; private set; }

        /// <summary>The weather under the orbit view's centre (valid while <see cref="OrbitCentre"/> is set).</summary>
        public LocalWeather OrbitHere { get; private set; }

        /// <summary>The sea under the orbit view's centre (valid while <see cref="OrbitCentre"/> is set).</summary>
        public SeaState OrbitHereSea { get; private set; }

        /// <summary>The sea at the camera's place at the last full query (the ocean query: current, sea temperature, ice cover).</summary>
        public SeaState HereSea { get; private set; }

        /// <summary>No cloud on the orrery's shell.</summary>
        public void HideOrbit() => _orbit.Hide();

        /// <summary>
        /// Measurement only (what the ground layer's parts cost): bit 1 leaves lying snow out entirely,
        /// bit 2 the props' lying snow, bit 4 the terrain's snow detail, bit 8 the terrain's per-vertex snow read. 0 in play.
        /// </summary>
        public int CostProbe { get; set; }

        /// <summary>Leave the sea's ice out at the ground (off only to measure what it costs).</summary>
        public bool SeaIceOff { get; set; }

        /// <summary>Leave the sky's own fog and haze out (off only to measure what they cost).</summary>
        public bool SkyAirOff { get; set; }

        /// <summary>The orrery's cloud with the seeded field at walked scale (spots), a dev view; by default it is drawn at the lens's scale.</summary>
        public bool OrbitSpotted { get; set; }

        /// <summary>The cells' cover, in-cloud optical depth and rain over the day side at the last orbit bake: min, median, max.</summary>
        public void OrbitDaySideFigures(Vec3d sun, out double[] cover, out double[] tau, out double[] rain) => _orbit.DaySideFigures(sun, out cover, out tau, out rain);

        /// <summary>The orrery's cloud: its last bake's milliseconds (off the main thread unless waited for).</summary>
        public double OrbitBakeMs => _orbit.LastBakeMs;

        /// <summary>Milliseconds the walked maps' last bake took (a worker's, off the frame).</summary>
        public double MapsBakeMs => _maps.LastBakeMs;

        public void Suspend()
        {
            SetOff();
            _precip.Set(false, default, default, 0.0, default, Vec3d.Zero);
        }

        /// <summary>The near field's light under this frame's cloud (the shaders' GlobeLightSplit under GlobeWeather.hlsl).</summary>
        public GlobeNearLighting UnderCloud(in GlobeNearLighting clear)
        {
            if (!Has(GlobeWeatherLayers.Cloud))
            {
                return clear;
            }

            return clear.UnderCloud(SunThrough, MoonThrough, CoverAround, TauInCloud);
        }

        /// <summary>How much denser the haze is than at the reference humidity (0.6), by the camera's humidity (the query's hygroscopic rule).</summary>
        public double HazeFactor => Has(GlobeWeatherLayers.Fog) ? Math.Sqrt(0.5 / Math.Max(1.0 - Here.Humidity, 0.02)) / Math.Sqrt(0.5 / 0.4) : 1.0;

        public void Dispose()
        {
            _maps.Dispose();
            _orbit.Dispose();
            CloudPass?.Dispose();
            _precip.Dispose();
            UnityEngine.Rendering.RenderPipelineManager.beginCameraRendering -= OnBeginCamera;
            if (_cloudMaterial != null)
            {
                UnityEngine.Object.Destroy(_cloudMaterial);
            }
            SetOff();
        }

        private void OnBeginCamera(UnityEngine.Rendering.ScriptableRenderContext context, Camera camera)
        {
            if (CloudPass == null || !CloudPass.Drawn || camera != _camera || !Has(GlobeWeatherLayers.Cloud) || !_maps.Ready)
            {
                return;
            }

            // No cloud anywhere on the maps: nothing to draw (its history starts afresh when cloud comes).
            if (CloudSkip && _maps.MostCover < NoCloud)
            {
                _cloudSkipped = true;
                return;
            }

            if (_cloudSkipped)
            {
                CloudPass.ResetHistory();
                _cloudSkipped = false;
            }

            // Below the slab the cloud is laid by the depth test; in or above it, against the depth texture.
            CloudPass.UseSceneDepth = camera.transform.position.y >= _cloudBaseAsl - 30.0;
            UnityEngine.Rendering.Universal.UniversalAdditionalCameraData data = UnityEngine.Rendering.Universal.CameraExtensions.GetUniversalAdditionalCameraData(camera);
            data?.scriptableRenderer?.EnqueuePass(CloudPass);
        }

        private double Through(in WeatherPlace place, Vec3d toward, double baseAsl, double topAsl, double t, double rw) => Through(_query, ActiveHolds, place, toward, baseAsl, topAsl, t, rw);

        /// <summary>Steps up the slab for the holds' share of the cloud along a body's ray (denser near the base, where a clearing's rim is).</summary>
        public const int ThroughSteps = 24;

        /// <summary>
        /// The share of a body's light (from <paramref name="toward"/>, unit) that reaches
        /// <paramref name="place"/> through the cloud slab from <paramref name="baseAsl"/> to
        /// <paramref name="topAsl"/> m above sea: Beer's law along the slant through the model's optical
        /// depth where the ray crosses the slab's middle, times the share of the slab the ray crosses
        /// with the office holds' cloud standing (each step taken where the ray is at that height, its
        /// clearing at that height above the base: a clearing that opens upward lets a high sun down its
        /// middle, and its rim's cloud shades the ground just inside the rim on the sun's side).
        /// </summary>
        public static double Through(WeatherQuery query, WeatherHoldSet holds, in WeatherPlace place, Vec3d toward, double baseAsl, double topAsl, double t, double rw)
        {
            Vec3d c = place.Up;
            double mu = Vec3d.Dot(toward, c);
            if (mu <= -0.05)
            {
                return 1.0;
            }

            WeatherHoldSet set = holds ?? WeatherHoldSet.Empty;
            double ground = Math.Max(place.GroundHeight, 0.0);
            Vec3d lt = toward - c * mu;
            bool slant = lt.Length > 1e-5;
            Vec3d dir = slant ? lt.Normalized() : c;
            double perMetre = slant ? lt.Length / Math.Max(mu, 0.08) : 0.0;
            Vec3d At(double asl)
            {
                double reach = Math.Min(Math.Max(asl - ground, 0.0) * perMetre, 12000.0);
                return reach > 0.0 ? GlobeGeodesy.Step(c, dir, reach / rw).Normalized() : c;
            }

            double thick = Math.Max(topAsl - baseAsl, 1.0);
            Vec3d mid = At(0.5 * (baseAsl + topAsl));
            LocalWeather w = query.Sample(new WeatherPlace(mid, place.GroundHeight, place.Water, 0.0, place.Roughness), t);
            double share = 1.0;
            if (set.Count > 0)
            {
                // Heights f^2 up the slab (f at the step's middle), each weighted by its span (2 f df).
                share = 0.0;
                for (int i = 0; i < ThroughSteps; i++)
                {
                    double f = (i + 0.5) / ThroughSteps;
                    double above = f * f * thick;
                    share += 2.0 * f / ThroughSteps * set.Effect(At(baseAsl + above), rw, above).ClearK;
                }
            }

            return Math.Exp(-w.OpticalDepth * share / Math.Max(mu, 0.08));
        }

        /// <summary>
        /// The sun's light through the cloud at <paramref name="place"/>, as a frame works it out at the
        /// camera: the slab from the place's own (model) weather, then
        /// <see cref="Through(WeatherQuery, WeatherHoldSet, in WeatherPlace, Vec3d, double, double, double, double)"/>.
        /// </summary>
        public static double SunThroughAt(WeatherQuery query, WeatherHoldSet holds, in WeatherPlace place, Vec3d sun, double t, double rw)
        {
            LocalWeather here = query.Sample(place, t);
            double h = place.GroundHeight;
            double baseAsl = Math.Max(h, 0.0) + CloudBaseAbove(here, h);
            return Through(query, holds, place, sun, baseAsl, baseAsl + Thickness(here, h), t, rw);
        }

        /// <summary>
        /// The holds' zones for the shaders (GlobeWeather.hlsl GlobeHoldAt), on the weather maps' own
        /// plane (their centre's azimuthal equidistant metres): the maps carry the model's fields (a
        /// 470 m texel cannot carry a 350 m hole) and every shader read of them lays the holds over
        /// them, as <see cref="WeatherHoldSet"/> does on the CPU, so the hole's wall is sharp.
        /// </summary>
        private void SetHoldGlobals(double walkedRadius)
        {
            WeatherHoldSet set = ActiveHolds;
            int n = 0, holds = 0;
            double bound = 0.0, openBound = 0.0;
            Vec3d boundXY = Vec3d.Zero, boundCentre = Vec3d.UnitY;
            // The cloud's depth the clearings widen through (the shaft's, else the deepest drawn).
            double depth = _shaftDepth > 0.0 ? _shaftDepth : 4500.0;
            Vec3d centre = _maps.Ready ? _maps.Centre : Vec3d.UnitY;
            GlobeWeatherMaps.Axes(centre, out Vec3d east, out Vec3d north);
            for (int h = 0; h < set.Count && n < MaxHoldZones; h++)
            {
                double s = set.Strength(h);
                if (!(s > 0.0))
                {
                    continue;
                }

                WeatherHold hold = set.Hold(h);
                Vec3d xy = GlobeWeatherMaps.MapXY(centre, east, north, hold.Centre, walkedRadius);
                holds++;
                boundXY = xy;
                boundCentre = hold.Centre;
                foreach (WeatherHoldZone z in hold.Zones)
                {
                    bound = Math.Max(bound, z.Reach + z.Edge + depth * z.Held.ClearingSlope + 100.0);
                    openBound = Math.Max(openBound, z.Held.ClearSky ? z.Reach + 4000.0 : 0.0);
                }

                foreach (WeatherHoldZone z in hold.Zones)
                {
                    if (n >= MaxHoldZones)
                    {
                        break;
                    }

                    WeatherHeld held = z.Held;
                    _holdZones[n] = new Vector4((float)xy.X, (float)xy.Y, (float)z.Reach, (float)z.Edge);
                    _holdFx[n] = new Vector4((float)s, held.ClearSky ? 1f : 0f, held.PrecipitationScale.HasValue ? (float)held.PrecipitationScale.Value : -1f, held.Fog.HasValue ? (float)held.Fog.Value : -1f);
                    _holdFx2[n] = new Vector4(held.DryGround ? 1f : 0f, (float)held.ClearingSlope, held.PrecipitationRate.HasValue ? (float)held.PrecipitationRate.Value : -1f, 0f);
                    _holdRing[n] = new Vector4((float)z.InnerReach, (float)z.InnerEdge, 0f, 0f);
                    n++;
                }
            }

            Shader.SetGlobalVectorArray(HoldZonesId, _holdZones);
            Shader.SetGlobalVectorArray(HoldFxId, _holdFx);
            Shader.SetGlobalVectorArray(HoldFx2Id, _holdFx2);
            Shader.SetGlobalVectorArray(HoldRingId, _holdRing);
            Shader.SetGlobalVector(HoldBoundDirId, holds == 1
                ? new Vector4((float)boundCentre.X, (float)boundCentre.Y, (float)boundCentre.Z, (float)Math.Cos(Math.Min(bound / walkedRadius, Math.PI)))
                : new Vector4(0f, 1f, 0f, holds == 0 ? 2f : -2f));
            Shader.SetGlobalVector(HoldBoundDir2Id, new Vector4(holds == 1 ? (float)Math.Cos(Math.Min(openBound / walkedRadius, Math.PI)) : (holds == 0 ? 2f : -2f), 0f, 0f, 0f));
            Shader.SetGlobalVector(HoldBoundId, holds == 1
                ? new Vector4((float)boundXY.X, (float)boundXY.Y, (float)bound, (float)openBound)
                : new Vector4(0f, 0f, holds == 0 ? 0f : -1f, holds == 0 ? 0f : -1f));
            Shader.SetGlobalFloat(HoldCountId, Has(GlobeWeatherLayers.Cloud) || Has(GlobeWeatherLayers.Ground) ? n : 0);
        }

        /// <summary>Radii from a clearing's axis at which the open sky seen through the whole shaft is tabled for the shaders (inside and outside its foot).</summary>
        public const int ShaftTable = 48;

        /// <summary>The table's step, m (from the axis outward).</summary>
        public const double ShaftStep = 100.0;

        /// <summary>The shaft's wall's radiance over the open sky's (HoldShaftLight.WallOverSky), this frame; 0 with no clearing in force.</summary>
        public double ShaftWallOverSky { get; private set; }

        /// <summary>The cavity's light in through the top, onto the foot unbounced, and onto the wall first (level-ground luminance x m^2), this frame.</summary>
        public Vector3 ShaftFluxes { get; private set; }

        /// <summary>The shaft's inner face's light (HoldShaftLight.FaceLight): the sun's term per unit cosine and the even term, in multiples of the open sky's mean radiance, this frame.</summary>
        public Vector2 ShaftFaceLight { get; private set; }

        /// <summary>The sun's and the clear sky's light on level ground at the hold (luminance, game units), this frame.</summary>
        public Vector2 ShaftSunAndSky { get; private set; }

        /// <summary>The open sky's share through the whole shaft for a level receiver <paramref name="metres"/> from its axis (the shaders' table).</summary>
        public double ShaftSkyAt(double metres)
        {
            double x = Math.Max(0.0, metres / ShaftStep);
            int i = Math.Min(ShaftTable - 2, (int)x);
            double f = Math.Min(1.0, x - i);
            return _shaftSky[i] + (_shaftSky[i + 1] - _shaftSky[i]) * f;
        }

        /// <summary>The shaft's depth (the cloud's, at the hold) and its foot's height over the ground there, m, this frame.</summary>
        public Vector2 ShaftDepthAndBase { get; private set; }

        // The first clearing in force: its centre, reach and slope; the open sky's share through the whole
        // shaft at ShaftTable radii from its rim outward (recomputed only when the shaft's shape moves
        // by more than 2 %), and the wall's light; handed to the shaders.
        private void UpdateShaft(HeightAtlas atlas, in SkyAnswer camSky, double t, double rw)
        {
            _shaftZone = null;
            WeatherHoldSet set = ActiveHolds;
            for (int h = 0; h < set.Count && _shaftZone == null; h++)
            {
                if (!(set.Strength(h) > 0.0))
                {
                    continue;
                }

                foreach (WeatherHoldZone z in set.Hold(h).Zones)
                {
                    if (z.Held.ClearSky)
                    {
                        _shaftZone = z;
                        _shaftCentre = set.Hold(h).Centre;
                    }
                }
            }

            if (_shaftZone == null)
            {
                ShaftWallOverSky = 0.0;
                Shader.SetGlobalVector(ShaftId, Vector4.zero);
                Shader.SetGlobalVector(WallId, Vector4.zero);
                SetWallKeyword(false);
                return;
            }

            WeatherPlace at = GlobeWeatherMaps.PlaceOf(atlas, _shaftCentre);
            LocalWeather w = _query.Sample(at, t);
            double baseAbove = CloudBaseAbove(w, at.GroundHeight), depth = Thickness(w, at.GroundHeight);
            double reach = _shaftZone.Reach, slope = _shaftZone.Held.ClearingSlope;
            bool moved = Math.Abs(depth - _shaftDepth) > 0.02 * Math.Max(depth, 1.0) || Math.Abs(baseAbove - _shaftBase) > 0.02 * Math.Max(baseAbove, 1.0)
                || reach != _shaftReach || slope != _shaftSlope;
            if (moved)
            {
                _shaftDepth = depth;
                _shaftBase = baseAbove;
                _shaftReach = reach;
                _shaftSlope = slope;
                for (int i = 0; i < ShaftTable; i++)
                {
                    _shaftSky[i] = HoldShaftLight.SkyShare(i * ShaftStep, reach, baseAbove, depth, slope, 64);
                }

                for (int i = 0; i < ShaftTable / 4; i++)
                {
                    _shaftSkyV[i] = new Vector4((float)_shaftSky[4 * i], (float)_shaftSky[4 * i + 1], (float)_shaftSky[4 * i + 2], (float)_shaftSky[4 * i + 3]);
                }
            }

            double se = Vec3d.Dot(_shaftCentre, camSky.SunDirection), scale = GlobeSkyLight.SunScale(camSky);
            double sun = GlobeSkyLight.Luminance(GlobeSkyLight.SunLight(se, scale)) * Math.Max(se, 0.0);
            double sky = GlobeSkyLight.Luminance(GlobeSkyLight.AmbientUp(se, scale));
            ShaftWallOverSky = HoldShaftLight.WallOverSky(sun, sky, Math.Acos(Math.Max(-1.0, Math.Min(1.0, se))), reach, depth, slope, HoldShaftLight.WallAlbedo,
                out double phiIn, out double phiFloor, out double phiWall);
            ShaftFluxes = new Vector3((float)phiIn, (float)phiFloor, (float)phiWall);
            ShaftDepthAndBase = new Vector2((float)depth, (float)baseAbove);
            Shader.SetGlobalVector(ShaftId, new Vector4((float)ShaftWallOverSky, 0f, (float)ShaftStep, ShaftTable));
            Shader.SetGlobalVectorArray(ShaftSkyId, _shaftSkyV);
            HoldShaftLight.FaceLight(sun, sky, Math.Acos(Math.Max(-1.0, Math.Min(1.0, se))), reach, depth, slope, HoldShaftLight.WallAlbedo, out double sunPerCos, out double even);
            ShaftFaceLight = new Vector2((float)sunPerCos, (float)even);
            ShaftSunAndSky = new Vector2((float)sun, (float)sky);
            Shader.SetGlobalVector(WallId, new Vector4((float)sunPerCos, (float)even, (float)slope, 1f));
            Shader.SetGlobalVector(WallFormId, WallFormOff ? Vector4.zero : new Vector4((float)WallFormGain, (float)WallFormMeanHold, 0f, 0f));
            // The march's wall shading compiled in only while the shaft is near the camera (its extra work
            // in the march's loop slowed every cloud on the map).
            SetWallKeyword(GlobeGeodesy.Angle(_hereC, _shaftCentre) * rw < WallKeywordReach);
        }

        /// <summary>The gain of the shaft's face's local facing about the smooth face's (its billows' light).</summary>
        public const double WallFormGain = 1.5;

        /// <summary>
        /// The offset of the face's facing that holds the face's mean light at the smooth face's: the
        /// billows' facing averages about 0.73 of the smooth face's over the face (measured round 16 at
        /// all four bearings, 0.70 to 0.75), so each is lifted by 0.27.
        /// </summary>
        public const double WallFormMeanHold = 0.27;

        /// <summary>A comparison switch (captures): the shaft's face lit as a smooth face, no billows.</summary>
        public bool WallFormOff { get; set; }

        /// <summary>How near a shaft the camera must be for the cloud's march to shade the shaft's wall, m.</summary>
        public const double WallKeywordReach = 12000.0;

        private void SetWallKeyword(bool on)
        {
            if (_cloudMaterial == null || on == _wallKeyword)
            {
                return;
            }

            _wallKeyword = on;
            if (on)
            {
                _cloudMaterial.EnableKeyword("GLOBE_HOLD_WALL");
            }
            else
            {
                _cloudMaterial.DisableKeyword("GLOBE_HOLD_WALL");
            }
        }

        /// <summary>What the camera's place sees sideways through the clearing, as a share of the open sky's light: the sky through the whole shaft and its wall through the rest of the foot.</summary>
        private double SidewaysAt(Vec3d up, double rw, double baseAbove)
        {
            double foot = ActiveHolds.OpenSkySideways(up, rw, baseAbove);
            if (_shaftZone == null || !(foot > 0.0))
            {
                return foot;
            }

            double sky = ShaftSkyAt(GlobeGeodesy.Angle(up, _shaftCentre) * rw);
            return HoldShaftLight.Sideways(foot, sky, ShaftWallOverSky);
        }

        // Whether a hold in force holds steam (fog over none) or a rate of rain somewhere.
        private void HoldVeil(out bool fog, out bool fall)
        {
            fog = false;
            fall = false;
            WeatherHoldSet set = ActiveHolds;
            for (int h = 0; h < set.Count; h++)
            {
                if (!(set.Strength(h) > 0.0))
                {
                    continue;
                }

                foreach (WeatherHoldZone z in set.Hold(h).Zones)
                {
                    fog |= z.Held.Fog.HasValue && z.Held.Fog.Value > 0.002;
                    fall |= z.Held.PrecipitationRate.HasValue && z.Held.PrecipitationRate.Value > 0.0;
                }
            }
        }

        /// <summary>The cloud base above the camera's ground as drawn: the query's, held between 250 m and 2.5 km.</summary>
        public static double CloudBaseAbove(in LocalWeather w, double ground) => Clamp(w.CloudBase - Math.Max(ground, 0.0), 250.0, 2500.0);

        /// <summary>The cloud's drawn thickness from its in-cloud optical depth: 200 m to 2.5 km.</summary>
        /// <summary>The cloud's drawn depth: the query's (its top less its base), 150 m to 4.5 km.</summary>
        private static double Thickness(in LocalWeather w, double ground) => Clamp(w.CloudTop - w.CloudBase, 150.0, 4500.0);

        // The colour of rain and fog seen far off: the light under the cloud on a grey surface, display values.
        private Vec3d VeilLight(in SkyAnswer camSky, Vec3d c) => VeilLight(camSky, c, false, out _);

        // skyShare: the open sky's light on a grey surface over this light (the sideways skylight's
        // scale for the veil's rain and steam: GlobeHold.hlsl _GlobeWxSkySide.x). clear: the light under
        // a clear sky here, the veil's own base (each rung of its table takes the cloud over it: its
        // light is where it stands, not under the cloud over the camera).
        private Vec3d VeilLight(in SkyAnswer camSky, Vec3d c, bool clear, out double skyShare)
        {
            double se = Vec3d.Dot(c, camSky.SunDirection);
            double scale = GlobeSkyLight.SunScale(camSky);
            Vec3d amb = GlobeSkyLight.AmbientUp(se, scale);
            Vec3d level = GlobeSkyLight.SunLight(se, scale) * Math.Max(se, 0.0);
            double td = 1.0 / (1.0 + 0.1125 * TauInCloud);
            double cover = clear ? 0.0 : CoverAround;
            double through = clear ? 1.0 : SunThrough;
            Vec3d light = amb * (1.0 - cover) + (level + amb) * (cover * td * 0.85) + level * ((1.0 - cover) * through * 0.5);
            double grey = GlobeSkyLight.Luminance(light) * 0.75;
            skyShare = Math.Min(20.0, GlobeSkyLight.Luminance(amb) * 0.75 / Math.Max(grey, 1e-9));
            return new Vec3d(grey * 0.96, grey, grey * 1.04);
        }

        private void SetGlobals(in GlobeLens lens, in SkyAnswer camSky, double ground, double baseAbove, double t)
        {
            LocalWeather w = Here;
            Vec3d centre = _maps.Ready ? _maps.Centre : lens.C;
            GlobeWeatherMaps.Axes(centre, out Vec3d east, out Vec3d north);
            Shader.SetGlobalVector(CentreId, V(centre, GlobeWeatherMaps.FieldNearHalf));
            Shader.SetGlobalVector(EastId, V(east, GlobeWeatherMaps.MapHalf));
            Shader.SetGlobalVector(NorthId, V(north, _maps.Ready && _maps.FieldWired ? 1.0 : 0.0));
            Shader.SetGlobalVector(DriftId, new Vector4(0f, 0f, (float)w.WindEast, (float)w.WindNorth));
            double baseAsl = Math.Max(ground, 0.0) + baseAbove;
            Shader.SetGlobalVector(CamLightId, new Vector4((float)SunThrough, (float)MoonThrough, (float)CoverAround, (float)TauInCloud));
            _cloudBaseAsl = baseAsl;
            Shader.SetGlobalVector(CloudId, new Vector4((float)baseAsl, (float)(baseAsl + Thickness(w, ground)), Has(GlobeWeatherLayers.Cloud) && !(CloudSkip && _maps.Ready && _maps.MostCover < NoCloud) ? 1f : 0f, ShaftsOff ? 0f : 1f));
            double wetness = w.Wetness, puddles = w.Puddles;
            if (GroundWaterOverride.HasValue)
            {
                WeatherQuery.GroundOf(GroundWaterOverride.Value, out wetness, out puddles);
            }

            Shader.SetGlobalVector(GroundRainId, new Vector4(Has(GlobeWeatherLayers.Ground) ? (float)w.RainRate : 0f, 0f, 0f, 0f));
            // The sea at the camera (GlobeSea.shader): its surface current, ground frame, m/s (the waves, the
            // foam and the ice ride on it at its true speed), and its ice cover.
            SeaState sea = HereSea;
            Vec3d current = GlobeCubeAtlas.WindVector(lens.C, sea.CurrentEast, sea.CurrentNorth);
            // w: the sea's ice is drawn (its cover per place is map D's, its floes the query's floe field).
            Shader.SetGlobalVector(SeaId, new Vector4((float)current.X, (float)current.Y, (float)current.Z, Has(GlobeWeatherLayers.Ground) && !SeaIceOff && _maps.Ready && _maps.AnyIce ? 1f : 0f));
            SetHoldGlobals(lens.WalkedRadius);
            if (_floeQuery != _query)
            {
                _query.FloeWaves(_floeWaves);
                for (int i = 0; i < WeatherQuery.FloeWaveCount; i++)
                {
                    _floeVectors[i] = new Vector4(_floeWaves[4 * i], _floeWaves[4 * i + 1], _floeWaves[4 * i + 2], _floeWaves[4 * i + 3]);
                }

                Shader.SetGlobalVectorArray(FloeWavesId, _floeVectors);
                _floeQuery = _query;
            }
            Shader.SetGlobalVector(GroundPId, new Vector4((float)wetness, (float)_maps.PuddleThreshold(puddles), Has(GlobeWeatherLayers.Ground) ? 1f : 0f, (float)_query.Source.LapseRate));
            // The veil's air and its rain are each drawn only where the maps hold some (a dry, clear day's
            // veil is nothing, and every pixel of the world would pay a fetch for it).
            Vec3d veil = GlobeSkyLight.ToDisplay(VeilLight(camSky, lens.C, true, out double skyShare));
            // The light under cloud (sun and sky together) over the veil's clear base (the sky and half the sun).
            double seV = Vec3d.Dot(lens.C, camSky.SunDirection), scaleV = GlobeSkyLight.SunScale(camSky);
            Vec3d ambV = GlobeSkyLight.AmbientUp(seV, scaleV), levelV = GlobeSkyLight.SunLight(seV, scaleV) * Math.Max(seV, 0.0);
            _underOverVeil = GlobeSkyLight.Luminance(ambV + levelV) / Math.Max(GlobeSkyLight.Luminance(ambV + levelV * 0.5), 1e-9);
            Shader.SetGlobalVector(SkySideId, new Vector4((float)skyShare, SideSkylightOff ? 0f : 1f, RainGrainOff ? 0f : 1f, (float)_rainSeconds));
            Shader.SetGlobalTexture(GrainTexId, GrainTexture());
            // (The far sky's greying is worth its fetches only where the maps hold more than a few per cent of cloud.)
            bool farOvercast = !FarOvercastOff && _maps.Ready && _maps.MostCover > 0.05;
            Shader.SetGlobalVector(GrainParamsId, new Vector4(RainLean ? 1f : 0f, CloudSkip ? 1f : 0f, farOvercast ? 0f : 1f, (float)_underOverVeil));
            double fogBeta = Has(GlobeWeatherLayers.Fog) && !SkyAirOff ? Math.Max(0.0, 3.912 / w.Visibility - GlobeWeatherMaps.ClearExtinction - GlobeWeatherMaps.RainExtinction(w)) : 0.0;
            // (The sky's own air is the camera's fog, _GlobeWxSkyLight.w, read apart. The world's
            // haze already follows the humidity where the camera stands, HazeFactor: the table's air
            // carries only haze beyond that and fog, and is read only where the maps hold some.)
            // (The maps carry the model's fields: a hold's steam or held rain is not in them, so a hold in
            // force that holds either turns the veil on as well.)
            HoldVeil(out bool holdFog, out bool holdFall);
            bool veilAir = Has(GlobeWeatherLayers.Fog) && (_maps.MostHaze - GlobeWeatherMaps.HazeExcess(w.Humidity) > 0.02 || _maps.MostFog > 0.002 || holdFog);
            bool veilFall = Has(GlobeWeatherLayers.Precipitation) && (_maps.AnyFall || w.RainRate + w.SnowRate > 0.0 || holdFall);
            Shader.SetGlobalVector(VeilId, new Vector4((float)veil.X, (float)veil.Y, (float)veil.Z, veilAir ? 1f : 0f));
            Vec3d sky = VeilLight(camSky, lens.C) * 1.1;
            Shader.SetGlobalVector(SkyLightId, new Vector4((float)sky.X, (float)sky.Y, (float)sky.Z, (float)fogBeta));
            Shader.SetGlobalVector(RainId, new Vector4((float)w.SnowFraction, veilFall ? 1f : 0f, 150f, _maps.AnySnow && (CostProbe & 1) == 0 ? 1f : 0f));
            DrawSkyVeilTable();
            Shader.SetGlobalVector(CostProbeId, new Vector4((CostProbe & 2) != 0 ? 1f : 0f, (CostProbe & 4) != 0 ? 1f : 0f, (CostProbe & 8) != 0 ? 1f : 0f, (float)((CostProbe >> 4) & 7)));
            Vec3d wind3 = WindVector(lens.C, w.WindEast, w.WindNorth);
            bool windOn = Has(GlobeWeatherLayers.Wind);
            Shader.SetGlobalVector(WindId, new Vector4((float)wind3.X, (float)wind3.Y, (float)wind3.Z, (float)w.Turbulence));
            double foam = 3.84e-6 * Math.Pow(Math.Max(w.WindSpeed, 0.0), 3.41);
            Shader.SetGlobalVector(WindParamsId, new Vector4((float)(t * ClockSecondsPerDay % 3600.0), windOn ? 1f : 0f, (float)w.Gust, (float)Math.Min(foam, 0.5)));
        }

        /// <summary>A wind of <paramref name="east"/>, <paramref name="north"/> m/s at place <paramref name="c"/> as a ground-frame vector.</summary>
        public static Vec3d WindVector(Vec3d c, double east, double north)
        {
            GlobeWeatherMaps.Axes(c, out Vec3d e, out Vec3d n);
            return e * east + n * north;
        }

        private void SetOff()
        {
            Shader.SetGlobalVector(NorthId, new Vector4(0f, 1f, 0f, 0f));
            Shader.SetGlobalVector(CloudId, Vector4.zero);
            Shader.SetGlobalVector(GroundPId, Vector4.zero);
            Shader.SetGlobalVector(GroundRainId, Vector4.zero);
            Shader.SetGlobalVector(SeaId, Vector4.zero);
            Shader.SetGlobalFloat(HoldCountId, 0f);
            Shader.SetGlobalVector(VeilId, Vector4.zero);
            Shader.SetGlobalVector(SkyLightId, Vector4.zero);
            Shader.SetGlobalVector(RainId, Vector4.zero);
            Shader.SetGlobalVector(WindId, Vector4.zero);
            Shader.SetGlobalVector(WindParamsId, Vector4.zero);
            SunThrough = 1.0;
            MoonThrough = 1.0;
            CoverAround = 0.0;
        }

        // climate5 first (the set the prototype starts on), then climate3, climate4, gcm; within a model held, turning, release.
        private static int CompareTapes(string a, string b)
        {
            int Rank(string p)
            {
                string n = Path.GetFileNameWithoutExtension(p);
                int model = n.StartsWith("climate5-", StringComparison.Ordinal) ? 0 : n.StartsWith("climate3-", StringComparison.Ordinal) ? 1 : n.StartsWith("gcm-", StringComparison.Ordinal) ? 3 : 2;
                int tape = n.EndsWith("-held", StringComparison.Ordinal) ? 0 : n.EndsWith("-turning", StringComparison.Ordinal) ? 1 : 2;
                return model * 10 + tape;
            }

            int r = Rank(a).CompareTo(Rank(b));
            return r != 0 ? r : string.CompareOrdinal(a, b);
        }

        private static double Angle(Vec3d a, Vec3d b) =>
            Math.Acos(Math.Max(-1.0, Math.Min(1.0, Vec3d.Dot(a.Normalized(), b.Normalized())))) * 180.0 / Math.PI;

        private static double Clamp(double v, double lo, double hi) => v < lo ? lo : (v > hi ? hi : v);

        private static Vector4 V(Vec3d v, double w) => new Vector4((float)v.X, (float)v.Y, (float)v.Z, (float)w);

        private static readonly int MapAId = Shader.PropertyToID("_GlobeWxMapA");
        private static readonly int MapBId = Shader.PropertyToID("_GlobeWxMapB");
        private static readonly int MapCId = Shader.PropertyToID("_GlobeWxMapC");
        private static readonly int CoverMaxId = Shader.PropertyToID("_GlobeWxCoverMax");
        private static readonly int MapDId = Shader.PropertyToID("_GlobeWxMapD");
        private static readonly int CostProbeId = Shader.PropertyToID("_GlobeWxCostProbe");
        private static readonly int HoldZonesId = Shader.PropertyToID("_GlobeHoldZones");
        private static readonly int HoldFxId = Shader.PropertyToID("_GlobeHoldFx");
        private static readonly int HoldFx2Id = Shader.PropertyToID("_GlobeHoldFx2");
        private static readonly int HoldRingId = Shader.PropertyToID("_GlobeHoldRing");
        private static readonly int HoldBoundId = Shader.PropertyToID("_GlobeHoldBound");
        private static readonly int HoldBoundDirId = Shader.PropertyToID("_GlobeHoldBoundDir");
        private static readonly int HoldBoundDir2Id = Shader.PropertyToID("_GlobeHoldBoundDir2");
        private static readonly int SkySideId = Shader.PropertyToID("_GlobeWxSkySide");
        private static readonly int GrainTexId = Shader.PropertyToID("_GlobeWxGrainTex");
        private static readonly int SkyVeilTabId = Shader.PropertyToID("_GlobeWxSkyVeilTab");
        private static readonly int SkyVeilTabOnId = Shader.PropertyToID("_GlobeWxSkyVeilTabOn");
        private static readonly int ShaftId = Shader.PropertyToID("_GlobeHoldShaft");
        private static readonly int ShaftSkyId = Shader.PropertyToID("_GlobeHoldSkyTab");
        private static readonly int WallId = Shader.PropertyToID("_GlobeHoldWall");
        private static readonly int WallFormId = Shader.PropertyToID("_GlobeHoldWallForm");
        private static readonly int GrainParamsId = Shader.PropertyToID("_GlobeWxGrainParams");
        private static readonly int HoldCountId = Shader.PropertyToID("_GlobeHoldCount");
        private static readonly int FloeWavesId = Shader.PropertyToID("_GlobeSeaFloeWaves");
        private static readonly int FieldNearId = Shader.PropertyToID("_GlobeWxFieldNear");
        private static readonly int FieldFarId = Shader.PropertyToID("_GlobeWxFieldFar");
        private static readonly int NoiseId = Shader.PropertyToID("_GlobeWxNoise");
        private static readonly int VeilTableId = Shader.PropertyToID("_GlobeWxVeilTable");
        private static readonly int CentreId = Shader.PropertyToID("_GlobeWxCentre");
        private static readonly int EastId = Shader.PropertyToID("_GlobeWxEast");
        private static readonly int NorthId = Shader.PropertyToID("_GlobeWxNorth");
        private static readonly int DriftId = Shader.PropertyToID("_GlobeWxDrift");
        private static readonly int CloudId = Shader.PropertyToID("_GlobeWxCloud");
        private static readonly int GroundRainId = Shader.PropertyToID("_GlobeWxGroundRain");
        private static readonly int SeaId = Shader.PropertyToID("_GlobeWxSea");
        private static readonly int FieldSizesId = Shader.PropertyToID("_GlobeWxFieldSizes");
        private static readonly int CamLightId = Shader.PropertyToID("_GlobeWxCamLight");
        private static readonly int GroundPId = Shader.PropertyToID("_GlobeWxGroundP");
        private static readonly int VeilId = Shader.PropertyToID("_GlobeWxVeil");
        private static readonly int SkyLightId = Shader.PropertyToID("_GlobeWxSkyLight");
        private static readonly int RainId = Shader.PropertyToID("_GlobeWxRain");
        private static readonly int WindId = Shader.PropertyToID("_GlobeWind");
        private static readonly int WindParamsId = Shader.PropertyToID("_GlobeWindParams");
    }
}
