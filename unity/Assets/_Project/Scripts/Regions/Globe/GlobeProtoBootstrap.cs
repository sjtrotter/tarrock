using System;
using System.Diagnostics;
using Tarrock.Core;
using Tarrock.Sky;
using Tarrock.Weather;
using Tarrock.WeatherHolds;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The globe prototype's composition root (technical.md, Unity §Architecture principles 4):
    /// it owns the one <see cref="GameClock"/>, the sky's release stamps, the walked globes
    /// (12 km and 8 km, built at load), the walker and the follow camera, and each frame it
    /// reads input, moves the walker, ticks the clock, asks the sky query about the camera's
    /// and the walker's places, sets the shaders' globals and draws either the walked view
    /// (through the lens) or the orrery. No static state; everything is plain C# below it.
    /// </summary>
    public sealed class GlobeProtoBootstrap : MonoBehaviour
    {
        public const double WalkedRadiusMain = 12000.0;
        public const double WalkedRadiusSmall = 8000.0;
        public const double LensRadius = 1000000.0;

        private const float MinPitch = -80f;
        private const float MaxPitch = 60f;
        private const float SkyMaxPitch = 89f;

        [SerializeField] private Camera _walkCamera;
        [SerializeField] private Camera _orreryCamera;
        [SerializeField] private InputActionAsset _actions;
        [SerializeField] private Shader _terrainShader;
        [SerializeField] private Shader _seaShader;
        [SerializeField] private Shader _skyShader;
        [SerializeField] private Shader _orreryShader;
        [SerializeField] private Shader _bodyShader;
        [SerializeField] private Shader _propShader;
        [SerializeField] private Shader _eyeShader;
        [SerializeField] private Shader _flameShader;
        [SerializeField] private Shader _farLightShader;
        [SerializeField] private Shader _precipShader;
        [SerializeField] private Shader _weatherFieldShader;
        [SerializeField] private Shader _cloudShader;
        [SerializeField] private Shader _orbitCloudShader;

        /// <summary>Where the weather tapes are, from the Unity project's folder (tools/climate-vectors/tape.mjs writes them there).</summary>
        [SerializeField] private string _tapeDirectory = "../tools/climate-vectors/tapes";

        /// <summary>The office holds on the weather (definition assets: GlobeHoldAssets writes the prototype's).</summary>
        [SerializeField] private WeatherHoldDefinition[] _weatherHolds = Array.Empty<WeatherHoldDefinition>();
        [SerializeField] private Material _walkerMaterial;
        [SerializeField] private Volume _postVolume;
        [SerializeField] private GlobeArtSet _art = new GlobeArtSet();
        [SerializeField] private GlobeAuthoredPlace[] _authoredPlaces = Array.Empty<GlobeAuthoredPlace>();
        [SerializeField] private float _outlinePixels = 1.6f;
        [SerializeField] private float _outlineFadeStart = 90f;
        [SerializeField] private float _outlineFadeEnd = 230f;
        /// <summary>The prototype's world seed (the generators plan the authored hamlet from it too).</summary>
        public const int DefaultSeed = 20261222;

        [SerializeField] private int _seed = DefaultSeed;
        [SerializeField] private int _atlasTexelsPerFace = 513;
        [SerializeField] private int _maxPatches = 4096;
        [SerializeField] private float _groundCapMetres = 8000f;
        [SerializeField] private float _hazeVisibilityMetres = 6000f;
        [SerializeField] private float _followDistance = 5f;
        [SerializeField] private float _followHeight = 2.4f;
        [SerializeField] private float _mouseDegreesPerCount = 0.12f;
        [SerializeField] private float _stickDegreesPerSecond = 120f;
        [SerializeField] private float _keyTurnDegreesPerSecond = 90f;

        [Header("Near field: Unity's lights and shadows")]
        [SerializeField] private Light _sunLight;
        [SerializeField] private Light _moonLight;
        [SerializeField] private bool _shadowsOn = true;
        [SerializeField] private float _shadowDistance = 150f;
        [SerializeField] private int _shadowCascades = 2;
        [SerializeField] private int _shadowResolution = 2048;
        [SerializeField] private bool _terrainCastsShadows = true;
        [SerializeField] private UnityEngine.Rendering.Universal.SoftShadowQuality _softShadows = UnityEngine.Rendering.Universal.SoftShadowQuality.Low;
        [SerializeField] private float _hybridDepthMetres = 500f;
        [SerializeField] private bool _screenSpaceOcclusion;

        [Header("Firelight")]
        [SerializeField] private int _fireLightPool = 16;


        private readonly Stopwatch _frameWatch = new Stopwatch();

        private GameClock _clock;
        private GlobeSkyClock _sky;
        private GlobeWorld _worldMain;
        private GlobeWorld _worldSmall;
        private Texture2D _atlasMain;
        private Texture2D _atlasSmall;
        private GlobeWorld _world;
        private GlobeRoute _route;
        private GlobeLayout _layout;
        private GlobeInstance[] _instancesMain;
        private GlobeInstance[] _instancesSmall;
        private GlobeScatter _scatter;
        private GlobeScatterRenderer _scatterRenderer;
        private GlobeGroundPaint _paint;
        private GlobeAuthoredScenes _authored;
        private double _skyGainExposure;
        private double _exposure;
        private GlobeWalker _walker;
        private GlobeFollowCamera _follow;
        private GlobeWalkedView _walked;
        private GlobeOrreryView _orrery;
        private GlobeProtoInput _input;
        private CdlodNode[] _nodes;
        private bool _built;
        private bool _lensOn = true;
        private bool _hazeOn = true;
        private bool _orreryOn;
        private float _pitchDegrees = -10f;
        private float _frameMsSmoothed;
        private double _adaptDt;
        private bool _layoutHidden;
        private bool _outlinesOn;
        private GlobeLightRig _rig;
        private GlobeNearLighting _near;
        private double _nightWeight;
        private GlobeDepthMode _depthMode;
        private GlobeEye _eye;
        private GlobeFirelight _fire;
        private double _fireSeconds;
        private double _skyKey = 1.0;
        private double _fireEye;
        private double _skyLux = 1.0;
        private GlobeEyeLaw _eyeLaw;
        private bool _veilOn = true;
        private GlobeWeather _weather;
        private GlobeNearLighting _nearClear;

        /// <summary>When set, Update does nothing: a driver (the capture run) calls <see cref="Frame"/> itself.</summary>
        public bool ExternallyDriven { get; set; }

        /// <summary>When set, neither camera renders by itself: a driver renders the active camera when it wants a frame.</summary>
        public bool CamerasManual { get; set; }

        /// <summary>Stick input used instead of the actions while <see cref="ExternallyDriven"/> (forward, right).</summary>
        public Vector2 DrivenMove { get; set; }

        public bool IsBuilt => _built;
        public GlobeSkyClock Sky => _sky;
        public GameClock Clock => _clock;
        public GlobeWorld World => _world;
        public GlobeWalker Walker => _walker;
        public GlobeFollowCamera FollowCamera => _follow;
        public bool LensOn => _lensOn;
        public bool HazeOn => _hazeOn;
        public bool OrreryOn => _orreryOn;

        /// <summary>Whether the ink outlines are drawn, on the generated layout and the authored scenes alike (off at the start).</summary>
        public bool OutlinesOn => _outlinesOn;
        public double WalkedRadius => _world.Radius;
        public double DrawnRadius => _lensOn ? LensRadius : _world.Radius;
        public float PitchDegrees => _pitchDegrees;
        public Camera ActiveCamera => _orreryOn ? _orreryCamera : _walkCamera;
        public GlobeOrreryView Orrery => _orrery;
        public GlobeRoute Route => _route;
        public GlobeLayout Layout => _layout;
        public GlobeScatter Scatter => _scatter;
        public GlobeScatterRenderer ScatterRenderer => _scatterRenderer;
        public GlobeAuthoredScenes AuthoredScenes => _authored;

        /// <summary>The eye's current exposure as the display multiplier it amounts to (GlobeSkyLight.DisplayExposure; the first build's figure).</summary>
        public double Exposure => GlobeSkyLight.DisplayExposure(_exposure);

        /// <summary>The eye's current exposure, linear (what the eye's step multiplies linear light by).</summary>
        public double LinearExposure => _exposure;

        /// <summary>The share the firelight added to the light the eye adapts to, last frame (fire lux over the sky's lux).</summary>
        public double FireEyeShare => _skyLux > 0.0 ? _fireEye / _skyLux : 0.0;

        /// <summary>The light the eye adapted to last frame, lux (the sky's level lux under the cloud, the fires' ground lux and veil).</summary>
        public double AdaptLux => _skyLux + _fireEye;

        /// <summary>The eye's law (lux is lux), built from the sky at load.</summary>
        public GlobeEyeLaw EyeLaw => _eyeLaw;

        /// <summary>Whether the eye's glare round bright lights is drawn (GlobeGlare; on, off only to measure it).</summary>
        public bool VeilOn
        {
            get => _veilOn;
            set => _veilOn = value;
        }

        /// <summary>The weather (tapes, the query at the camera, its drawing); never null once built.</summary>
        public GlobeWeather Weather => _weather;

        /// <summary>The office holds made from <see cref="_weatherHolds"/> (their centres where the run placed them).</summary>
        public System.Collections.Generic.IReadOnlyList<WeatherHold> WeatherHolds => _holds;

        /// <summary>A capture's stand-in for the holds (a variant to compare; null in play).</summary>
        public WeatherHoldSet HoldsOverride
        {
            get => _holdsOverride;
            set
            {
                _holdsOverride = value;
                if (_weather != null && _holds.Length > 0)
                {
                    _weather.Holds = value ?? _holdSet;
                }
            }
        }

        /// <summary>Real seconds a released hold takes to fade out (a stated stand-in for the release's cutscene).</summary>
        public const double HoldReleaseSeconds = 10.0;

        private WeatherHold[] _holds = Array.Empty<WeatherHold>();
        private WeatherHoldEnding[] _holdEnds = Array.Empty<WeatherHoldEnding>();
        private double[] _holdStrengths = Array.Empty<double>();
        private WeatherHoldSet _holdSet = WeatherHoldSet.Empty;
        private WeatherHoldSet _holdsOverride;

        // The holds from their definitions; a centre asked for at sea moved to the nearest land (the
        // prototype's terrain does not guarantee land under the sun; the game's will).
        private void MakeHolds()
        {
            int n = _weatherHolds?.Length ?? 0;
            var holds = new System.Collections.Generic.List<WeatherHold>();
            var ends = new System.Collections.Generic.List<WeatherHoldEnding>();
            for (int i = 0; i < n; i++)
            {
                WeatherHoldDefinition def = _weatherHolds[i];
                if (def == null)
                {
                    continue;
                }

                Vec3d asked = def.RequestedCentre;
                Vec3d centre = def.CentreOnNearestLand ? GlobeHoldPlacement.Centre(_world.Atlas, asked, _world.Radius) : asked;

                holds.Add(def.ToHold(centre));
                ends.Add(def.EndsWith);
                UnityEngine.Debug.Log(string.Format(System.Globalization.CultureInfo.InvariantCulture,
                    "[GlobeProto] weather hold {0}: centre lat {1:F3} lon {2:F3}, {3:F3} degrees ({4:F0} walked m) from the one asked for{5}",
                    def.Id, GlobeGeodesy.LatitudeOf(centre) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(centre) / GlobeGeodesy.Degrees,
                    GlobeGeodesy.Angle(asked, centre) / GlobeGeodesy.Degrees, GlobeGeodesy.Angle(asked, centre) * _world.Radius,
                    centre.Equals(asked) ? string.Empty : " (it lay at sea: moved to the nearest land at least 2 m up)"));
            }

            _holds = holds.ToArray();
            _holdEnds = ends.ToArray();
            _holdStrengths = new double[_holds.Length];
            for (int i = 0; i < _holdStrengths.Length; i++)
            {
                _holdStrengths[i] = HoldEnded(_holdEnds[i]) ? 0.0 : 1.0;
            }

            _holdSet = new WeatherHoldSet(_holds, _holdStrengths);
            _weather.Holds = _holdSet;
        }

        private bool HoldEnded(WeatherHoldEnding end)
        {
            ReleaseStamps st = _sky.Stamps;
            double now = _sky.InstantDays;
            switch (end)
            {
                case WeatherHoldEnding.SunReleased: return st.Sun.HasValue && now >= st.Sun.Value;
                case WeatherHoldEnding.DeathReleased: return st.Death.HasValue && now >= st.Death.Value;
                case WeatherHoldEnding.MoonReleased: return st.Moon.HasValue && now >= st.Moon.Value;
                default: return false;
            }
        }

        // A hold whose state has come fades out over HoldReleaseSeconds of the frame's own time (the
        // release's stand-in); one whose state has not (a tape scrubbed back before the release) stands
        // again at once. The set is remade only when a strength changes.
        private void StepHolds(float dt)
        {
            if (_weather == null || _holds.Length == 0)
            {
                return;
            }

            bool changed = false;
            for (int i = 0; i < _holds.Length; i++)
            {
                double target = HoldEnded(_holdEnds[i]) ? Math.Max(0.0, _holdStrengths[i] - dt / HoldReleaseSeconds) : 1.0;
                if (target != _holdStrengths[i])
                {
                    _holdStrengths[i] = target;
                    changed = true;
                }
            }

            if (changed)
            {
                _holdSet = new WeatherHoldSet(_holds, _holdStrengths);
            }

            _weather.Holds = _holdsOverride ?? _holdSet;
        }

        /// <summary>When set, the weather's maps are baked in the frame that needs them (a capture), not off the main thread over the next frames.</summary>
        public bool WaitForWeather { get; set; }

        /// <summary>The settlements' fires (null if the pack is not wired).</summary>
        public GlobeFirelight Fire => _fire;

        /// <summary>The eye's step (exposure, tone curve, night grade).</summary>
        public GlobeEye Eye => _eye;

        /// <summary>The night's grade weight for ordinary ground at the adapted illuminance (GlobeNightGrade), last frame.</summary>
        public double NightWeight => _nightWeight;

        /// <summary>The near field's light at the camera's place, last frame.</summary>
        public GlobeNearLighting NearLighting => _near;

        /// <summary>Unity's sun and moon lights and the main light's shadows (null if the scene has no lights wired).</summary>
        public GlobeLightRig Lights => _rig;

        public bool ShadowsOn => _rig != null && _rig.ShadowsOn;

        public bool TerrainCastsShadows => _walked != null && _walked.TerrainCastsShadows;

        public GlobeDepthMode DepthMode => _depthMode;

        /// <summary>Where the hybrid depth hands over from the hardware's depth to the logarithmic, metres.</summary>
        public float HybridDepthMetres => _hybridDepthMetres;

        /// <summary>The caster reach this frame (nothing when shadows are off or the main light is dark).</summary>
        public GlobeShadowReach ShadowReach { get; private set; }

        /// <summary>The view distance: nothing is drawn past it (the haze cut-off, or the ground cap with haze off).</summary>
        public double ViewDistance => _hazeOn ? Math.Min(1.2 * _hazeVisibilityMetres, _groundCapMetres) : _groundCapMetres;

        /// <summary>Milliseconds spent planning the road slice and laying it out at load.</summary>
        public double LayoutMilliseconds { get; private set; }

        /// <summary>The sky at the walker's own place, from the last frame.</summary>
        public SkyAnswer WalkerSky { get; private set; }

        /// <summary>CPU time of the last <see cref="Frame"/> (input, walker, sky, selection, upload), ms.</summary>
        public float LastFrameCpuMs { get; private set; }

        /// <summary>Real time between frames, smoothed, ms (what the overlay shows).</summary>
        public float FrameMsSmoothed => _frameMsSmoothed;

        public int PatchCount => _walked != null ? _walked.PatchCount : 0;
        public int PatchOverflow => _world != null ? _world.Selector.Overflow : 0;
        public bool OverlayVisible { get; private set; } = true;

        /// <summary>Megabytes held by the two atlases on the CPU (the GPU holds the same again).</summary>
        public double AtlasMegabytes => (_worldMain.Atlas.ByteSize + _worldSmall.Atlas.ByteSize) / (1024.0 * 1024.0);

        public double BuildMilliseconds => _worldMain.BuildMilliseconds + _worldSmall.BuildMilliseconds;

        private void Awake()
        {
            Build();
        }

        private void Update()
        {
            if (!_built || ExternallyDriven)
            {
                return;
            }

            float dt = Time.unscaledDeltaTime;
            _frameMsSmoothed = Mathf.Lerp(_frameMsSmoothed <= 0f ? dt * 1000f : _frameMsSmoothed, dt * 1000f, 0.05f);
            Frame(dt);
        }

        private void OnDestroy()
        {
            _input?.Dispose();
            _walked?.Dispose();
            _fire?.Dispose();
            _weather?.Dispose();
            _eye?.Dispose();
            _scatterRenderer?.Dispose();
            _rig?.Dispose();
            Shader.SetKeyword(GlobeShaderIds.HardwareDepth, false);
            _paint?.Dispose();
            Shader.SetGlobalFloat(GlobeShaderIds.Live, 0f);
            DestroyAsset(_atlasMain);
            DestroyAsset(_atlasSmall);
        }

        /// <summary>Build the globes, the drawables and the clock. Runs once.</summary>
        public void Build()
        {
            if (_built)
            {
                return;
            }

            _clock = new GameClock();
            _eyeLaw = GlobeEyeLaw.FromSky(SkyDefinition.Prototype(), GlobeTerrainField.FindSpawn(_seed).Position);

            // Director ruling (2026-12-22): a new journey's clock starts at clock noon.
            _clock.SetOnLoad(12.0 * GameClock.SecondsPerHour);
            _sky = new GlobeSkyClock(_clock, SkyDefinition.Prototype());
            var planClock = Stopwatch.StartNew();
            _route = GlobeRoute.Plan(_seed);
            double planMs = planClock.Elapsed.TotalMilliseconds;
            _worldMain = GlobeWorld.Build(_seed, WalkedRadiusMain, _atlasTexelsPerFace, _route);
            _worldSmall = GlobeWorld.Build(_seed, WalkedRadiusSmall, _atlasTexelsPerFace, _route);
            planClock.Restart();
            _layout = GlobeLayout.Build(_route, _worldMain.Field, _worldMain.Atlas);
            _instancesMain = _layout.Instances(_worldMain.Atlas);
            _instancesSmall = _layout.Instances(_worldSmall.Atlas);
            LayoutMilliseconds = planMs + planClock.Elapsed.TotalMilliseconds;
            _atlasMain = MakeAtlasTexture(_worldMain.Atlas);
            _atlasSmall = MakeAtlasTexture(_worldSmall.Atlas);
            _scatter = new GlobeScatter(_layout);
            if (_art != null && _art.IsComplete && _propShader != null)
            {
                _scatterRenderer = new GlobeScatterRenderer(_scatter, _art, _propShader, _walkCamera);
                _scatterRenderer.SetOutlines(_outlinesOn);
                _paint = new GlobeGroundPaint(_route, _art);
                Shader.SetGlobalTexture(GlobeShaderIds.MoonTex, _art.Moon);
            }
            else
            {
                UnityEngine.Debug.LogWarning("[GlobeProto] the asset pack is not wired: no layout or painted ground will be drawn");
            }

            _authored = new GlobeAuthoredScenes(_authoredPlaces, _paint);
            if (_art != null && _art.IsComplete)
            {
                _fire = new GlobeFirelight(transform, _walkCamera, _flameShader, _art.Flame, _art.FlameTexture, _art.FlameShape, _fireLightPool, _farLightShader);
            }

            _eye = new GlobeEye(_eyeShader, _walkCamera, _orreryCamera);
            if (!_eye.IsWired)
            {
                UnityEngine.Debug.LogWarning("[GlobeProto] no eye shader wired: the walked view shows linear light unexposed");
            }

            UseWorld(_worldMain);
            _walker = new GlobeWalker(_world.Field.Spawn);
            _follow = new GlobeFollowCamera(_followDistance, _followHeight, 0.6);
            _nodes = new CdlodNode[_maxPatches];
            _walked = new GlobeWalkedView(transform, _terrainShader, _seaShader, _skyShader, _walkerMaterial, _maxPatches);
            _rig = new GlobeLightRig(_sunLight, _moonLight, _walkCamera);
            if (!_rig.IsWired)
            {
                UnityEngine.Debug.LogWarning("[GlobeProto] no sun and moon lights wired: stock materials will be unlit and nothing casts");
            }

            _rig.SetShadowSettings(_shadowDistance, _shadowCascades, _shadowResolution);
            _rig.SetSoftShadowQuality(_softShadows);
            _rig.SetScreenSpaceOcclusion(_screenSpaceOcclusion);
            SetShadows(_shadowsOn && _rig.IsWired);
            SetTerrainShadows(_terrainCastsShadows);
            // The hardware's own depth everywhere: stock materials sort against the globe's, early
            // depth rejection works, and the prototype measured no shore flicker without the
            // logarithmic depth, on OpenGL or Vulkan (the other modes stay on the depth key).
            SetDepthMode(GlobeDepthMode.Hardware);
            _orrery = new GlobeOrreryView(transform, _orreryCamera, _orreryShader, _bodyShader, _skyShader, _orbitCloudShader);
            string tapes = System.IO.Path.GetFullPath(System.IO.Path.Combine(Application.dataPath, "..", _tapeDirectory ?? string.Empty));
            _weather = new GlobeWeather(tapes, _seed, _world.Radius, _precipShader, _weatherFieldShader, _cloudShader, _walkCamera);
            MakeHolds();
            if (_weather.TapeCount > 0)
            {
                _weather.SelectTape(0, _sky);
            }
            else
            {
                UnityEngine.Debug.LogWarning("[GlobeProto] no weather tapes in " + tapes + " (node tools/climate-vectors/tape.mjs): the sky stays clear");
            }
            if (_actions != null)
            {
                _input = new GlobeProtoInput(_actions);
            }

            _built = true;
            UnityEngine.Debug.Log(string.Format(
                System.Globalization.CultureInfo.InvariantCulture,
                "[GlobeProto] built 12 km and 8 km globes in {0:F0} ms; atlas {1}x{2} texels per face, {3:F1} m/texel at 12 km; GPU {4} ({5}), reversed Z {6}; " +
                "road {7:F0} m, layout {8} placements in {9} clusters, planned and laid out in {10:F0} ms",
                BuildMilliseconds, _atlasTexelsPerFace, _atlasTexelsPerFace, _worldMain.Atlas.TexelSpacingMetres,
                SystemInfo.graphicsDeviceName, SystemInfo.graphicsDeviceType, SystemInfo.usesReversedZBuffer,
                _route.RoadMetres(WalkedRadiusMain), _layout.Placements.Count, _layout.Clusters.Count, LayoutMilliseconds));
            Frame(0f);
        }

        /// <summary>One frame: input, walker, clock, sky, camera, terrain selection, shader globals.</summary>
        public void Frame(float dt)
        {
            _frameWatch.Restart();
            if (!ExternallyDriven && _input != null)
            {
                ReadInput(dt);
            }
            else if (!_orreryOn)
            {
                _walker.Step(DrivenMove.y, DrivenMove.x, dt, _world.Radius);
            }

            _sky.Tick(dt);
            StepHolds(dt);
            _adaptDt = dt;
            _fireSeconds += dt;
            double rw = _world.Radius;
            _follow.Follow(_walker.Pose, rw, _world.Atlas);
            GlobePose cam = _follow.Pose;
            SkyAnswer camSky = _sky.At(GlobePlace.FromDirection(cam.Position));
            WalkerSky = _sky.At(GlobePlace.FromDirection(_walker.Pose.Position));
            var lens = new GlobeLens(cam.Position, cam.Heading, rw, DrawnRadius);
            if (_orreryOn)
            {
                _weather.Suspend();
                _weather.Orbit(_sky, _world.Atlas, DrawnRadius, WaitForWeather, dt, _orrery.CentreGround);
            }
            else
            {
                _weather.HideOrbit();
                _weather.Frame(lens, _sky, _world.Atlas, _clock.Seconds, dt, WaitForWeather);
            }

            SetGlobals(lens, camSky);

            _walked.SetActive(!_orreryOn);
            _orrery.SetActive(_orreryOn);
            if (_scatterRenderer != null)
            {
                _scatterRenderer.Visible = !_orreryOn && !_layoutHidden;
            }
            _walkCamera.enabled = !_orreryOn;
            if (CamerasManual)
            {
                _walkCamera.enabled = false;
                _orreryCamera.enabled = false;
            }
            if (_orreryOn)
            {
                _orrery.Update(_sky.Definition, _sky.Stamps, _sky.InstantDays, WalkerSky, _walker.Pose.Position, _walker.FeetAltitude(_world.Atlas), rw);
                _authored.Update(_walker.Pose.Position, lens, default, _world.Atlas, -1.0);
                _fire?.Hide();
            }
            else
            {
                Transform t = _walkCamera.transform;
                t.SetPositionAndRotation(new Vector3(0f, (float)_follow.EyeAltitude, 0f), Quaternion.Euler(-_pitchDegrees, 0f, 0f));
                ViewFrustum frustum = ViewFrustum.Perspective(
                    new Vec3d(0.0, _follow.EyeAltitude, 0.0),
                    ToVec(t.forward),
                    ToVec(t.up),
                    _walkCamera.fieldOfView * GlobeGeodesy.Degrees,
                    _walkCamera.aspect,
                    _walkCamera.nearClipPlane,
                    _walkCamera.farClipPlane);
                int count = _world.Selector.Select(lens, frustum, _groundCapMetres, _follow.HeightAboveGround, true, _nodes);
                _walked.DrawTerrain(_nodes, count);
                _walked.PlaceWalker(lens, _walker.Pose, _walker.FeetAltitude(_world.Atlas));
                double view = ViewDistance;
                bool casting = _rig != null && _rig.ShadowsOn && _rig.MainIntensity > 0f;
                ShadowReach = new GlobeShadowReach(_near.MainDirection, _near.MainSine, casting ? _rig.ShadowDistance : 0.0);
                _scatter.Update(lens, frustum, view, ShadowReach);
                _scatterRenderer?.Upload();

                _authored.Update(_walker.Pose.Position, lens, frustum, _world.Atlas, _layoutHidden ? -1.0 : view, ShadowReach);
                if (_fire != null)
                {
                    _authored.Fires(rw, _world.Atlas, _fire.AuthoredSites);
                    _authored.Windows(rw, _world.Atlas, _fire.AuthoredWindows);
                    _fire.Precipitation = _weather.Has(GlobeWeatherLayers.Precipitation) ? _weather.Here.RainRate + _weather.Here.SnowRate : 0.0;
                    _fire.Update(lens, camSky, _sky.Definition, GlobeFire.SunRate(_sky.Definition, _sky.Stamps, _sky.InstantDays), _fireSeconds,
                        _layoutHidden ? -1.0 : view, _follow.EyeAltitude);
                }
            }

            SetEye(lens, camSky);
            LastFrameCpuMs = (float)_frameWatch.Elapsed.TotalMilliseconds;
        }

        public void Teleport(GlobePose pose) => _walker.Place(pose);

        /// <summary>
        /// Start the sky over with all three offices bound, the clock running on from where it
        /// is (a prototype control for the capture run, beside the release keys; a journey
        /// never rebinds an office).
        /// </summary>
        public void RestartSky()
        {
            _sky.Rate = ClockRate.X1;
            _sky = new GlobeSkyClock(_clock, _sky.Definition);
        }

        public void SetPitch(float degrees) => _pitchDegrees = Mathf.Clamp(degrees, MinPitch, MaxPitch);

        /// <summary>
        /// Pitch the view up to just short of the zenith, past the player's own limit, to look at
        /// a light overhead (the capture run's sky frames). The player's look stays within
        /// its limits (the next look input clamps it back).
        /// </summary>
        public void SetSkyPitch(float degrees) => _pitchDegrees = Mathf.Clamp(degrees, MinPitch, SkyMaxPitch);

        public void SetLens(bool on) => _lensOn = on;

        /// <summary>
        /// URP's own post-processing on the walked view's camera, and its bloom's intensity
        /// (the scene's volume holds URP's other effects neutral). Off by default: the eye's step
        /// is the globe's own pass and needs none of URP's. For the bloom trial.
        /// </summary>
        public void SetUrpPost(bool on, float bloomIntensity)
        {
            UniversalAdditionalCameraData data = _walkCamera.GetUniversalAdditionalCameraData();
            if (data != null)
            {
                data.renderPostProcessing = on;
            }

            if (_postVolume != null && _postVolume.profile.TryGet(out Bloom bloom))
            {
                bloom.intensity.value = on ? bloomIntensity : 0f;
            }
        }

        /// <summary>URP's main-light shadows on or off (the camera's, the layout's casters, the hamlet's).</summary>
        public void SetShadows(bool on)
        {
            if (_rig == null)
            {
                return;
            }

            _rig.SetShadows(on && _rig.IsWired);
            _scatterRenderer?.SetShadows(_rig.ShadowsOn);
        }

        /// <summary>For measuring: the shadow distance (m), cascades (1 to 4) and the map's size.</summary>
        public void SetShadowSettings(float distance, int cascades, int resolution) => _rig?.SetShadowSettings(distance, cascades, resolution);

        /// <summary>Whether the ground casts into the shadow map (hills shading the ground at a low sun).</summary>
        public void SetTerrainShadows(bool on)
        {
            if (_walked != null)
            {
                _walked.TerrainCastsShadows = on;
            }
        }

        /// <summary>How the walked view writes depth (GlobeDepthMode).</summary>
        public void SetDepthMode(GlobeDepthMode mode)
        {
            _depthMode = mode;
            Shader.SetKeyword(GlobeShaderIds.HardwareDepth, mode == GlobeDepthMode.Hardware);
        }

        public void SetHaze(bool on) => _hazeOn = on;

        /// <summary>For measuring what each part costs: draw the generated layout and the authored scenes, or not.</summary>
        public void SetLayoutVisible(bool on)
        {
            _layoutHidden = !on;
            if (_scatterRenderer != null)
            {
                _scatterRenderer.Visible = on && !_orreryOn;
            }
        }

        /// <summary>
        /// The ink outlines on or off, for the generated layout's near tier and the authored
        /// scenes together: the layout's outline pass is switched on its own materials, the
        /// authored scenes' through the outline global the shaders read (set each frame).
        /// </summary>
        public void SetOutlines(bool on)
        {
            _outlinesOn = on;
            _scatterRenderer?.SetOutlines(on);
        }

        /// <summary>For measuring: the ground's textures on or off (off: their average colours only).</summary>
        public void SetGroundDetail(bool on) => _paint?.SetDetail(on);

        /// <summary>See through the walker's eyes (1.7 m, no capsule) instead of following behind it.</summary>
        public void SetEyeView(bool on)
        {
            _follow.DistanceBehind = on ? 0.0 : _followDistance;
            _follow.HeightAboveFeet = on ? GlobeWalker.EyeHeight : _followHeight;
            _walked.WalkerVisible = !on;
        }

        public void SetOrrery(bool on)
        {
            _orreryOn = on;
            if (on)
            {
                _orrery.ResetOrbit();
            }
        }

        /// <summary>Switch the walked radius (12 or 8 km); the walker keeps its place and heading by angle.</summary>
        public void SetWalkedRadius(double radius) => UseWorld(radius < 0.5 * (WalkedRadiusMain + WalkedRadiusSmall) ? _worldSmall : _worldMain);

        private void UseWorld(GlobeWorld world)
        {
            _world = world;
            Texture2D tex = world == _worldMain ? _atlasMain : _atlasSmall;
            Shader.SetGlobalTexture(GlobeShaderIds.Height, tex);
            Shader.SetGlobalFloat(GlobeShaderIds.Nt, world.Atlas.TexelsPerFace);
            _scatter?.SetWorld(world == _worldMain ? _instancesMain : _instancesSmall, world.Atlas);
            _fire?.SetLayoutSites(_layout.FireSites(world.Atlas, FlamePointOf, world.Radius));
            _fire?.SetLayoutWindows(_layout.WindowSites(world.Atlas));
            _weather?.SetWalkedRadius(world.Radius);
        }

        private void ReadInput(float dt)
        {
            GlobeProtoInput input = _input;
            if (GlobeProtoInput.Pressed(input.CaptureMouse))
            {
                Cursor.lockState = CursorLockMode.Locked;
                Cursor.visible = false;
            }

            if (GlobeProtoInput.Pressed(input.ReleaseMouse))
            {
                Cursor.lockState = CursorLockMode.None;
                Cursor.visible = true;
            }

            Vector2 look = input.LookStick * (_stickDegreesPerSecond * dt);
            if (Cursor.lockState == CursorLockMode.Locked)
            {
                look += input.LookMouse * _mouseDegreesPerCount;
            }

            float turn = look.x + input.Turn * _keyTurnDegreesPerSecond * dt;
            Vector2 move = input.Move;
            if (_orreryOn)
            {
                _orrery.Orbit(turn, -look.y);
                if (Mathf.Abs(move.y) > 0.01f)
                {
                    _orrery.Zoom(1f - move.y * dt);
                }
            }
            else
            {
                _walker.Turn(turn * GlobeGeodesy.Degrees);
                _pitchDegrees = Mathf.Clamp(_pitchDegrees + look.y, MinPitch, MaxPitch);
                _walker.Sprinting = input.SprintHeld;
                _walker.Step(move.y, move.x, dt, _world.Radius);
            }

            if (GlobeProtoInput.Pressed(input.WalkMode))
            {
                _walker.Mode = _walker.Mode == TravelMode.Walk ? TravelMode.Run : TravelMode.Walk;
            }

            if (GlobeProtoInput.Pressed(input.HorseMode))
            {
                _walker.Mode = _walker.Mode == TravelMode.Horse ? TravelMode.Run : TravelMode.Horse;
            }

            if (GlobeProtoInput.Pressed(input.CartMode))
            {
                _walker.Mode = _walker.Mode == TravelMode.Cart ? TravelMode.Run : TravelMode.Cart;
            }

            if (GlobeProtoInput.Pressed(input.ToggleLens))
            {
                _lensOn = !_lensOn;
            }

            if (GlobeProtoInput.Pressed(input.ToggleHaze))
            {
                _hazeOn = !_hazeOn;
            }

            if (GlobeProtoInput.Pressed(input.ToggleRadius))
            {
                SetWalkedRadius(_world == _worldMain ? WalkedRadiusSmall : WalkedRadiusMain);
            }

            if (GlobeProtoInput.Pressed(input.ToggleOrrery))
            {
                SetOrrery(!_orreryOn);
            }

            if (GlobeProtoInput.Pressed(input.ToggleOutlines))
            {
                SetOutlines(!_outlinesOn);
            }

            if (GlobeProtoInput.Pressed(input.ToggleShadows))
            {
                SetShadows(!ShadowsOn);
            }

            if (GlobeProtoInput.Pressed(input.CycleDepth))
            {
                SetDepthMode((GlobeDepthMode)(((int)_depthMode + 1) % 3));
            }

            if (GlobeProtoInput.Pressed(input.ToggleOverlay))
            {
                OverlayVisible = !OverlayVisible;
            }

            if (GlobeProtoInput.Pressed(input.TimePause))
            {
                _sky.Rate = _sky.Rate == ClockRate.Paused ? ClockRate.X1 : ClockRate.Paused;
            }

            if (GlobeProtoInput.Pressed(input.TimeX1))
            {
                _sky.Rate = ClockRate.X1;
            }

            if (GlobeProtoInput.Pressed(input.TimeX60))
            {
                _sky.Rate = ClockRate.X60;
            }

            if (GlobeProtoInput.Pressed(input.TimeX600))
            {
                _sky.Rate = ClockRate.X600;
            }

            if (GlobeProtoInput.Pressed(input.AdvanceHour))
            {
                _sky.AdvanceHours(1.0);
            }

            if (GlobeProtoInput.Pressed(input.ReleaseSun))
            {
                _sky.ReleaseSun();
            }

            if (GlobeProtoInput.Pressed(input.ReleaseDeath))
            {
                _sky.ReleaseDeath();
            }

            if (GlobeProtoInput.Pressed(input.ReleaseMoon))
            {
                _sky.ReleaseMoon();
            }

            ReadWeatherInput(input, dt);
        }

        private void ReadWeatherInput(GlobeProtoInput input, float dt)
        {
            GlobeWeather w = _weather;
            if (GlobeProtoInput.Pressed(input.CycleTape))
            {
                w.SelectTape(w.TapeIndex + 1, _sky);
            }

            if (GlobeProtoInput.Pressed(input.TapeFollowClock))
            {
                w.SetFollowClock(!w.FollowClock, _sky);
            }

            // Held: three tape hours a second; tapped: six hours at a time.
            float scrub = input.ScrubTape;
            if (Mathf.Abs(scrub) > 0.01f)
            {
                w.Scrub(scrub * 3.0 * dt);
            }

            if (GlobeProtoInput.Pressed(input.ScrubTapeBack))
            {
                w.Scrub(-6.0);
            }

            if (GlobeProtoInput.Pressed(input.ScrubTapeForward))
            {
                w.Scrub(6.0);
            }

            if (GlobeProtoInput.Pressed(input.ToggleWeather))
            {
                w.Enabled = !w.Enabled;
            }

            ToggleLayer(input.ToggleCloud, GlobeWeatherLayers.Cloud);
            ToggleLayer(input.TogglePrecipitation, GlobeWeatherLayers.Precipitation);
            ToggleLayer(input.ToggleWetGround, GlobeWeatherLayers.Ground);
            ToggleLayer(input.ToggleFog, GlobeWeatherLayers.Fog);
            ToggleLayer(input.ToggleWind, GlobeWeatherLayers.Wind);
            if (GlobeProtoInput.Pressed(input.OrbitSpotted))
            {
                w.OrbitSpotted = !w.OrbitSpotted;
            }

            if (GlobeProtoInput.Pressed(input.OrbitCurrents))
            {
                w.OrbitCurrents = !w.OrbitCurrents;
            }

            if (GlobeProtoInput.Pressed(input.ToggleHolds))
            {
                w.HoldsOff = !w.HoldsOff;
            }
        }

        private void ToggleLayer(UnityEngine.InputSystem.InputAction action, GlobeWeatherLayers layer)
        {
            if (GlobeProtoInput.Pressed(action))
            {
                _weather.Layers ^= layer;
            }
        }

        private void SetGlobals(in GlobeLens lens, in SkyAnswer camSky)
        {
            double rw = _world.Radius;
            double eye = _follow.EyeAltitude;
            Shader.SetGlobalVector(GlobeShaderIds.C, ToVector(lens.C));
            Shader.SetGlobalVector(GlobeShaderIds.E, ToVector(lens.E));
            Shader.SetGlobalVector(GlobeShaderIds.N, ToVector(lens.N));
            Shader.SetGlobalVector(GlobeShaderIds.Radii, new Vector4((float)rw, (float)lens.LensRadius, (float)eye, (float)Math.Max(1.0, _follow.HeightAboveGround)));
            // An eclipse dims the sun and the day sky together, down to a floor at totality.
            double daylight = GlobeSkyLight.SunScale(camSky);
            float sunScale = (float)daylight;
            float hazeK = _hazeOn ? (float)(3.912 / _hazeVisibilityMetres * _weather.HazeFactor) : 0f;
            Shader.SetGlobalVector(GlobeShaderIds.Params, new Vector4(hazeK, _groundCapMetres, Time.realtimeSinceStartup, sunScale));
            Shader.SetGlobalFloat(GlobeShaderIds.SunShown, (float)GlobeSkyLight.SunShown(camSky));
            Shader.SetGlobalVector(GlobeShaderIds.Sun, ToVector(camSky.SunDirection));
            Shader.SetGlobalVector(GlobeShaderIds.SunView, ToVector(lens.ToUnity(camSky.SunDirection)));
            SkyDefinition def = _sky.Definition;

            // The sun's disc at its true width, drawn where the air shows it (lifted near the horizon).
            Vec3d discView = GlobeSkyLight.Apparent(lens.ToUnity(camSky.SunDirection), def.HorizonRefraction);
            Shader.SetGlobalVector(GlobeShaderIds.SunDisc, new Vector4((float)discView.X, (float)discView.Y, (float)discView.Z, (float)def.SunAngularRadius));
            Shader.SetGlobalVector(GlobeShaderIds.SunTint, ToVector(SkyPalette.SunTint));
            Shader.SetGlobalVector(GlobeShaderIds.SunBalance, ToVector(GlobeSkyLight.SunBalance));

            double altDeg = camSky.SunAltitude / GlobeGeodesy.Degrees;
            Shader.SetGlobalVector(GlobeShaderIds.SkyZenith, ToVector(Overcast(SkyPalette.Evaluate(altDeg, 0) * daylight)));
            Shader.SetGlobalVector(GlobeShaderIds.HazeColor, ToVector(Overcast(SkyPalette.Evaluate(altDeg, 1) * daylight)));
            Shader.SetGlobalVector(GlobeShaderIds.HazeSunColor, ToVector(Overcast(SkyPalette.Evaluate(altDeg, 2) * daylight)));
            // The sky's own colours, for the sky itself (GlobeSky.shader greys only the far sky, by the
            // cover each ray meets): the overcast greying above stands for the cloud where the camera
            // is, which is right for the ground's haze round it, not for open sky seen elsewhere.
            Shader.SetGlobalVector(GlobeShaderIds.SkyZenithOpen, ToVector(SkyPalette.Evaluate(altDeg, 0) * daylight));
            Shader.SetGlobalVector(GlobeShaderIds.HazeColorOpen, ToVector(SkyPalette.Evaluate(altDeg, 1) * daylight));
            Shader.SetGlobalVector(GlobeShaderIds.HazeSunColorOpen, ToVector(SkyPalette.Evaluate(altDeg, 2) * daylight));
            Shader.SetGlobalVector(GlobeShaderIds.SkyDisc, ToVector(SkyPalette.SunDisc(altDeg)));
            Shader.SetGlobalVector(GlobeShaderIds.AmbDay, ToVector(GlobeSkyLight.DaylightAmbient));
            Shader.SetGlobalVector(GlobeShaderIds.AmbNight, ToVector(GlobeSkyLight.StarlightFloor));
            Shader.SetGlobalFloat(GlobeShaderIds.LogDepthK, (float)(1.0 / Math.Log(1.0 + _walkCamera.farClipPlane, 2.0)));
            Shader.SetGlobalFloat(GlobeShaderIds.Dip, (float)GlobeLens.HorizonDip(lens.LensRadius, eye));
            Shader.SetGlobalFloat(GlobeShaderIds.Spin, (float)camSky.SpinAngle);
            Shader.SetGlobalFloat(GlobeShaderIds.StarK, (float)GlobeNoise.SmoothStep(-4.0, -14.0, altDeg));

            // The stars on the same scale as all light (GlobeFarLight): the brightest gives its lux at the eye.
            double unitsPerLux = GlobePhysicalLight.GameUnitsPerLux(lens.C, camSky, def);
            Shader.SetGlobalFloat(GlobeShaderIds.StarScale, (float)(Math.PI * unitsPerLux * GlobeFarLight.BrightestStarLux / GlobeFarLight.StarShapeArea));

            // The moon is near: seen from the camera, not from the world's centre, at its distance
            // at this instant (its true apparent size); drawn where the air shows it, as the sun
            // is, so the two discs overlap as the query says they do.
            Vec3d toMoon = camSky.MoonCentre * rw - lens.C * (rw + eye);
            double moonDistance = toMoon.Length;
            double angularRadius = Math.Asin(Math.Min(1.0, def.MoonRadius * rw / moonDistance));
            Shader.SetGlobalVector(GlobeShaderIds.MoonView, ToVector(GlobeSkyLight.Apparent(lens.ToUnity(toMoon * (1.0 / moonDistance)), def.HorizonRefraction)));
            Shader.SetGlobalVector(GlobeShaderIds.MoonParams, new Vector4(
                (float)angularRadius, (float)camSky.MoonShadow, 1f, (float)GlobeNoise.SmoothStep(-6.0, 6.0, altDeg)));
            Vec3d moonCentre = lens.ToUnity(camSky.MoonCentre);
            Shader.SetGlobalVector(GlobeShaderIds.MoonCentre, new Vector4((float)moonCentre.X, (float)moonCentre.Y, (float)moonCentre.Z, (float)def.MoonRadius));
            Shader.SetGlobalVector(GlobeShaderIds.Umbra, new Vector4(
                (float)def.UmbraLength, (float)Math.Tan(def.UmbraHalfAngle), (float)Math.Tan(def.SunAngularRadius), 0f));

            // The moon as a light at every place, and the eye's adaptation at the camera's place.
            Shader.SetGlobalVector(GlobeShaderIds.MoonPos, ToVector(GlobeSkyLight.MoonPosition(camSky)));
            Shader.SetGlobalVector(GlobeShaderIds.MoonLight, ToVector(GlobeSkyLight.MoonLight(camSky, def)));
            // Unity's lights for the near field, from the same sky at the camera's place, and the
            // stock materials' fog standing in for the haze (the haze's colour under the sky's
            // gain, GlobeHaze; the eye's step exposes it with everything else).
            _nearClear = GlobeNearLighting.At(lens, camSky, def);
            _near = _orreryOn ? _nearClear : _weather.UnderCloud(_nearClear);
            double gain = Math.Pow(Math.Max(_skyGainExposure > 0.0 ? _skyGainExposure : GlobeSkyLight.DisplayExposure(_exposure), 1e-3), -0.38);
            Vec3d haze = Overcast(SkyPalette.Evaluate(altDeg, 1)) * (daylight * gain);
            _rig?.Apply(_near, GlobeSkyLight.ToLinear(haze), _orreryOn ? 0.0 : hazeK);
            float casterReach = _rig != null && _rig.ShadowsOn ? _rig.ShadowDistance * 1.1f + 10f : 0f;
            Shader.SetGlobalVector(GlobeShaderIds.ShadowParams, new Vector4(_near.Main == GlobeLightBody.Moon ? 1f : 0f, casterReach, 0f, 0f));
            float far = _walkCamera.farClipPlane;
            float z0 = Mathf.Max(1f, _hybridDepthMetres);
            Shader.SetGlobalVector(GlobeShaderIds.DepthMode, new Vector4(
                _depthMode == GlobeDepthMode.Hybrid ? 1f : 0f, z0, 1f / Mathf.Log(far / z0, 2f), 0f));
            Shader.SetGlobalVector(GlobeShaderIds.Outline, new Vector4(_outlinePixels, _outlineFadeStart, _outlineFadeEnd, _outlinesOn ? 1f : 0f));
            Shader.SetGlobalFloat(GlobeShaderIds.Live, 1f);
        }

        /// <summary>
        /// The eye: it adapts to the sky's light at the camera's place (under moon and starlight
        /// alone only part of the way, and the night's grade cools the picture: GlobeSkyLight),
        /// and by firelight as by any light (GlobeEyeLaw: lux is lux), and the eye's step is given
        /// the frame's figures.
        /// </summary>
        private void SetEye(in GlobeLens lens, in SkyAnswer camSky)
        {
            SkyDefinition def = _sky.Definition;
            double sunScale = GlobeSkyLight.SunScale(camSky);
            Vec3d level = GlobeSkyLight.LevelLight(lens.C, camSky, def, sunScale);
            double clearLevelKey = Math.Max(1e-9, GlobeSkyLight.Luminance(level));

            // Under cloud the eye adapts to the dimmer light (the near field's level light under the
            // cloud against the clear sky's).
            double clearKey = GlobeSkyLight.Luminance(_nearClear.LevelLinear);
            if (!_orreryOn && clearKey > 1e-12)
            {
                level = level * (GlobeSkyLight.Luminance(_near.LevelLinear) / clearKey);
            }

            _skyKey = Math.Max(1e-9, GlobeSkyLight.Luminance(level));

            // Lux is lux (GlobeEyeLaw): the eye adapts to the light reaching it, the sky's level lux
            // under the cloud and the fires' light on the ground and veil in view, by one law.
            double unitsPerLux = GlobePhysicalLight.GameUnitsPerLux(lens.C, camSky, def);
            _skyLux = Math.Max(1e-9, _skyKey / Math.Max(unitsPerLux, 1e-12));
            _fireEye = _orreryOn || _fire == null ? 0.0 : _fire.GroundLux + _fire.VeilLux;
            double target = _orreryOn ? 1.0 : _eyeLaw.Exposure(_skyLux + _fireEye, unitsPerLux);
            _exposure = GlobeSkyLight.Adapt(_exposure, target, _adaptDt);
            Shader.SetGlobalFloat(GlobeShaderIds.Exposure, (float)GlobeSkyLight.DisplayExposure(_exposure));
            // The sky's gain follows the clear day's light here (the exposure the eye would take under a
            // clear sky now), not the eye's adaptation to the cloud over the camera: the sky seen through
            // an opening stays the sky's light wherever the camera stands.
            double clearTarget = _orreryOn ? 1.0 : _eyeLaw.Exposure(clearLevelKey / Math.Max(unitsPerLux, 1e-12) + _fireEye, unitsPerLux);
            _skyGainExposure = GlobeSkyLight.DisplayExposure(clearTarget);
            Shader.SetGlobalFloat(GlobeShaderIds.SkyGainExposure, (float)_skyGainExposure);

            // The night's grade by luminance (GlobeNightGrade); the readout shows its weight for
            // ordinary ground at the adapted illuminance.
            _nightWeight = _orreryOn ? 0.0 : GlobeNightGrade.WeightAtLux(_skyLux + _fireEye);
            _eye?.Set(_exposure, !_orreryOn, unitsPerLux);

            // The eye's glare round bright lights (GlobeGlare), against the level it adapts to.
            // Against the level the eye is adapted to (sky and fire, in the game's units), so a fire's veil
            // ends where it falls under that, not under the dark sky's own level.
            double adapted = _skyKey * (_skyLux + _fireEye) / Math.Max(_skyLux, 1e-12);
            Shader.SetGlobalVector(GlobeShaderIds.Veil, new Vector4((float)adapted, (float)GlobeGlare.MaxRadiusPixels, _veilOn ? 1f : 0f, 0f));
        }

        /// <summary>A sky or haze colour (display) as the clouded share of the sky turns it: toward a grey of its own brightness, darker under thick cloud.</summary>
        private Vec3d Overcast(Vec3d display)
        {
            double c = _orreryOn ? 0.0 : _weather.CoverAround;
            if (!(c > 0.0))
            {
                return display;
            }

            double grey = GlobeSkyLight.Luminance(display) * (0.55 + 0.45 * Math.Sqrt(1.0 / (1.0 + 0.1125 * _weather.TauInCloud)));
            var g = new Vec3d(grey * 0.95, grey, grey * 1.05);
            return display * (1.0 - c) + g * c;
        }

        private Vec3d FlamePointOf(GlobeAsset asset)
        {
            Vector3 p = _art.FlamePoint(asset);
            return new Vec3d(p.x, p.y, p.z);
        }

        private static Texture2D MakeAtlasTexture(HeightAtlas atlas)
        {
            var tex = new Texture2D(atlas.Width, atlas.Height, TextureFormat.RGBAFloat, false, true)
            {
                name = "GlobeHeightAtlas",
                filterMode = FilterMode.Point,
                wrapMode = TextureWrapMode.Clamp,
                hideFlags = HideFlags.DontSave,
            };
            tex.SetPixelData(atlas.Texels, 0);
            tex.Apply(false, true);
            return tex;
        }

        private static void DestroyAsset(UnityEngine.Object o)
        {
            if (o == null)
            {
                return;
            }

            if (Application.isPlaying)
            {
                Destroy(o);
            }
            else
            {
                DestroyImmediate(o);
            }
        }

        private static Vector4 ToVector(Vec3d v) => new Vector4((float)v.X, (float)v.Y, (float)v.Z, 0f);

        private static Vec3d ToVec(Vector3 v) => new Vec3d(v.x, v.y, v.z);
    }
}
