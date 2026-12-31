using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using Tarrock.Sky;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The settlements' fires after dark (GlobeFire's rules). Each frame it works out which of
    /// the fires (the generated layout's fixtures and the loaded authored scenes') burn and how
    /// bright, then:
    /// <list type="bullet">
    /// <item>draws every burning flame in view as emission through the lens (GlobeFlame.shader,
    /// one instanced draw), so a settlement shows as points of warm light out to where it is
    /// drawn;</item>
    /// <item>gives the nearest burning fires a URP point light each (a small pool, stood on the
    /// globe by its transform like any stock object), which URP Lit materials and the lens
    /// shaders (GlobeFire.hlsl, through URP's clustered light loop) both take; no shadows;</item>
    /// <item>sets the glow of lit windows, lantern panes and coals (GlobeMeshCommon.hlsl) and the
    /// lit rule's globals;</item>
    /// <item>reports how much firelight reaches the eye, for the eye's adaptation.</item>
    /// </list>
    /// Strengths are real figures in candela set in the game's light units by
    /// <see cref="GlobePhysicalLight.GameUnitsPerLux"/> at the camera's place.
    /// </summary>
    public sealed class GlobeFirelight : IDisposable
    {
        /// <summary>How far from the camera a fire may hold one of the real lights, metres.</summary>
        public const double LightReachMetres = 150.0;

        /// <summary>How far firelight counts towards the eye's adaptation, metres.</summary>
        public const double EyeReachMetres = 40.0;

        /// <summary>A lantern's glowing panes, metres across (its far point takes over below a few pixels).</summary>
        private const double LanternSize = 0.3;

        /// <summary>A building's window, metres across.</summary>
        private const double WindowSize = 0.6;

        // The pack's three crossed cards show, on average, 1.91 cards' worth of area from the side
        // (the sum of |sin| of three directions 60 degrees apart, averaged over the view).
        private const double CardsSeen = 1.91;

        private static readonly Bounds Everywhere = new Bounds(Vector3.zero, Vector3.one * 2.0e6f);

        private readonly Camera _camera;
        private readonly Mesh _flameMesh;
        private readonly Material _flameMaterial;
        private readonly double _cardArea;
        private readonly double _cardHeight;
        private readonly double _flameShape;
        private readonly Transform _root;
        private readonly List<Light> _lights = new List<Light>();
        private readonly List<GlobeFireSite> _authored = new List<GlobeFireSite>();
        private readonly List<GlobeWindowSite> _authoredWindows = new List<GlobeWindowSite>();
        private readonly GlobeFarLightRenderer _far;
        private GlobeWindowSite[] _layoutWindows = Array.Empty<GlobeWindowSite>();
        private readonly List<int> _order = new List<int>();
        private readonly GraphicsBuffer.IndirectDrawIndexedArgs[] _argData = new GraphicsBuffer.IndirectDrawIndexedArgs[1];
        private GlobeFireSite[] _layoutSites = Array.Empty<GlobeFireSite>();
        private GlobeFireSite[] _all = Array.Empty<GlobeFireSite>();
        private double[] _lit = Array.Empty<double>();
        private double[] _distance = Array.Empty<double>();
        private FlameInstance[] _flames = Array.Empty<FlameInstance>();
        private GraphicsBuffer _flameBuffer;
        private GraphicsBuffer _args;
        private RenderParams _params;
        private MaterialPropertyBlock _block;
        private int _flameCount;
        private double _daySine;

        public GlobeFirelight(Transform parent, Camera camera, Shader flameShader, Mesh flameMesh, Texture2D flameTexture, float flameShape, int lightPool, Shader farShader)
        {
            _far = new GlobeFarLightRenderer(farShader, camera);
            _camera = camera;
            _flameMesh = flameMesh;
            _flameShape = Math.Max(1e-3, flameShape);
            _root = new GameObject("GlobeFirelight") { hideFlags = HideFlags.DontSave }.transform;
            _root.SetParent(parent, false);
            if (flameMesh != null)
            {
                _cardHeight = Math.Max(0.05, flameMesh.bounds.size.y);
                _cardArea = Math.Max(0.01, flameMesh.bounds.size.x) * _cardHeight;
            }

            if (flameShader != null && flameMesh != null)
            {
                _flameMaterial = new Material(flameShader) { name = "GlobeFlame", hideFlags = HideFlags.DontSave };
                _flameMaterial.SetTexture(GlobeShaderIds.BaseMap, flameTexture);
                _args = new GraphicsBuffer(GraphicsBuffer.Target.IndirectArguments, 1, GraphicsBuffer.IndirectDrawIndexedArgs.size);
                _block = new MaterialPropertyBlock();
                Grow(64);
            }

            SetLightPool(lightPool);
            RenderPipelineManager.beginCameraRendering += OnBeginCamera;
        }

        /// <summary>Whether the real lights are given out (off: flames and glow only).</summary>
        public bool LightsOn { get; set; } = true;

        /// <summary>Whether anything burns at all (off: no flames, glow or lights; for measuring).</summary>
        public bool On { get; set; } = true;

        /// <summary>Rain and snow falling at the camera's place, mm/h water (GlobeWeather): open fires dim in it (GlobeFire.RainKeeps).</summary>
        public double Precipitation { get; set; }

        /// <summary>Fires known (the layout's and the loaded scenes').</summary>
        public int Sites => _all.Length;

        /// <summary>Fires burning on the last update.</summary>
        public int Burning { get; private set; }

        /// <summary>Flames drawn on the last update.</summary>
        public int FlamesDrawn => _flameCount;

        /// <summary>Real lights given out on the last update.</summary>
        public int LightsGiven { get; private set; }

        public int LightPool => _lights.Count;

        /// <summary>The firelight reaching the eye on the last update, linear level-light luminance (before the bootstrap bounds it).</summary>
        public double EyeLight { get; private set; }

        /// <summary>
        /// The burning fires' light on level ground where the camera stands on the last update, lux
        /// (each fire's candela times the cosine on the ground over its distance squared, out to
        /// <see cref="LightReachMetres"/>): what the eye adapts to from the ground round it.
        /// </summary>
        public double GroundLux { get; private set; }

        /// <summary>
        /// The fires in view (every burning fire, however far) as the light the eye adapts to
        /// through its own scatter, on the last update, lux: the CIE veil (GlobeGlare, 10 E / theta^2) averaged over a 30 degree
        /// adaptation field round the line of sight (20 E ln(30) / 30^2 for a light inside it,
        /// faded out as it leaves the field between 20 and 40 degrees off), as the illuminance
        /// that would give a white surface that luminance (times pi).
        /// </summary>
        public double VeilLux { get; private set; }

        /// <summary>The veil's field average per lux at the eye: 20 ln(30 / 1) / 30^2 (cd/m^2 per lux), for a light at 1 degree or more off the line of sight.</summary>
        public static readonly double VeilFieldShare = 20.0 * Math.Log(30.0) / 900.0;

        /// <summary>Game units per lux at the camera on the last update.</summary>
        public double UnitsPerLux { get; private set; }

        /// <summary>The nearest burning fire's ground distance on the last update, metres (infinity if none).</summary>
        public double NearestBurning { get; private set; }

        /// <summary>Fire <paramref name="i"/> of the last update (the layout's first, then the authored scenes').</summary>
        public GlobeFireSite Site(int i) => _all[i];

        /// <summary>How lit fire <paramref name="i"/> was on the last update (0 to 1).</summary>
        public double LitOf(int i) => _lit[i];

        /// <summary>The layout's fires on the current walked globe.</summary>
        public void SetLayoutSites(GlobeFireSite[] sites) => _layoutSites = sites ?? Array.Empty<GlobeFireSite>();

        /// <summary>The loaded authored scenes' fires are written into this list (by GlobeAuthoredScenes.Fires) before each update.</summary>
        public List<GlobeFireSite> AuthoredSites => _authored;

        /// <summary>The layout's lit-window buildings on the current walked globe.</summary>
        public void SetLayoutWindows(GlobeWindowSite[] sites) => _layoutWindows = sites ?? Array.Empty<GlobeWindowSite>();

        /// <summary>The loaded authored scenes' lit-window buildings are written into this list (GlobeAuthoredScenes.Windows) before each update.</summary>
        public List<GlobeWindowSite> AuthoredWindows => _authoredWindows;

        /// <summary>Far points submitted on the last update (flames, lanterns and lit-window buildings).</summary>
        public int FarPoints => _far.Count;

        /// <summary>Whether the far points are drawn (for measuring what they cost).</summary>
        public bool FarOn
        {
            get => _far.Visible;
            set => _far.Visible = value;
        }

        /// <summary>How many real lights there are to give out (for measuring what they cost).</summary>
        public void SetLightPool(int count)
        {
            count = Math.Max(0, count);
            while (_lights.Count < count)
            {
                var go = new GameObject("FireLight" + _lights.Count) { hideFlags = HideFlags.DontSave };
                go.transform.SetParent(_root, false);
                var light = go.AddComponent<Light>();
                light.type = LightType.Point;
                light.shadows = LightShadows.None;
                light.cullingMask = ~0;
                light.enabled = false;
                go.AddComponent<UniversalAdditionalLightData>();
                _lights.Add(light);
            }

            while (_lights.Count > count)
            {
                Light l = _lights[_lights.Count - 1];
                _lights.RemoveAt(_lights.Count - 1);
                UnityEngine.Object.Destroy(l.gameObject);
            }
        }

        /// <summary>
        /// Work out this frame's fires for a camera with <paramref name="lens"/>, answered by
        /// <paramref name="camSky"/> at its place: the sun now (<paramref name="sun"/>, ground frame)
        /// and how it moves (<paramref name="sunRatePerDay"/>), <paramref name="seconds"/> for the
        /// flicker, and nothing drawn past <paramref name="viewDistance"/>.
        /// </summary>
        public void Update(in GlobeLens lens, in SkyAnswer camSky, SkyDefinition sky, Vec3d sunRatePerDay, double seconds, double viewDistance, double eyeAltitude)
        {
            Collect();
            _daySine = Math.Sin(sky.DayMinAltitude);
            double k = GlobePhysicalLight.GameUnitsPerLux(lens.C, camSky, sky);
            UnitsPerLux = k;
            Vec3d sun = camSky.SunDirection;
            int burning = 0;
            _order.Clear();
            _flameCount = 0;
            double eye = 0.0, nearest = double.PositiveInfinity, groundLux = 0.0, veilLux = 0.0;
            var eyePoint = new Vec3d(0.0, eyeAltitude, 0.0);
            var groundPoint = new Vec3d(0.0, eyeAltitude - GlobeWalker.EyeHeight, 0.0);
            Vector3 fw = _camera != null ? _camera.transform.forward : Vector3.forward;
            var forward = new Vec3d(fw.x, fw.y, fw.z);
            _far.Begin();
            for (int i = 0; i < _all.Length; i++)
            {
                GlobeFireSite site = _all[i];
                double lit = On ? GlobeFire.Lit(site.Place, sun, sunRatePerDay, site.Seed, sky.DayMinAltitude) * GlobeFire.RainKeeps(site.Kind, Precipitation) : 0.0;
                _lit[i] = lit;
                double s = lens.WalkedRadius * GlobeGeodesy.Angle(lens.C, site.Place);
                _distance[i] = s;
                if (lit <= 1e-4)
                {
                    continue;
                }

                burning++;
                nearest = Math.Min(nearest, s);
                double flicker = GlobeFire.Flicker(site.Seed, seconds);
                double candela = GlobeFire.Candela(site.Kind) * flicker * lit;
                // Lux is lux: the fire's light on the ground under the camera (out to the light's
                // reach), and its veil if in view, at any distance (a veil does not end at a reach:
                // cut off, it would jump as a fire crossed it).
                Vec3d atFire = lens.Apply(site.Place, site.Height).Unity;
                if (s < LightReachMetres)
                {
                    _order.Add(i);
                    Vec3d toGround = atFire - groundPoint;
                    double dg2 = Math.Max(0.25, Vec3d.Dot(toGround, toGround));
                    groundLux += candela * Math.Max(toGround.Y, 0.0) / (dg2 * Math.Sqrt(dg2));
                }

                Vec3d toEye = atFire - eyePoint;
                double de2 = Math.Max(0.25, Vec3d.Dot(toEye, toEye));
                double off = Math.Acos(Math.Max(-1.0, Math.Min(1.0, Vec3d.Dot(toEye * (1.0 / Math.Sqrt(de2)), forward)))) * 180.0 / Math.PI;
                veilLux += Math.PI * VeilFieldShare * (candela / de2) * GlobeNoise.SmoothStep(40.0, 20.0, off);

                if (s < EyeReachMetres)
                {
                    Vec3d at = lens.Apply(site.Place, site.Height).Unity;
                    Vec3d toLight = at - eyePoint;
                    double d2 = Math.Max(1.0, Vec3d.Dot(toLight, toLight));
                    eye += 0.5 * k * candela / d2;
                }

                double scale = GlobeFire.FlameScale(site.Kind);
                if (s > viewDistance)
                {
                    continue;
                }

                // Far off, the flame (or the lantern) is a point of the same light.
                _far.Add(site.Place, site.Height + 0.5 * scale * _cardHeight, GlobeFire.FlameColour * (k * candela),
                    scale > 0.0 ? scale * _cardHeight : LanternSize);
                if (scale <= 0.0 || _flameMaterial == null)
                {
                    continue;
                }

                // The cards' luminance makes their light add up to the flame's candela.
                double luminance = GlobeFire.Candela(site.Kind) / (_cardArea * scale * scale * CardsSeen * _flameShape);
                Vec3d light = GlobeFire.FlameColour * (Math.PI * k * luminance * flicker * lit);
                _flames[_flameCount++] = new FlameInstance
                {
                    UpX = (float)site.Place.X,
                    UpY = (float)site.Place.Y,
                    UpZ = (float)site.Place.Z,
                    BaseHeight = (float)site.Height,
                    ForwardX = (float)site.Forward.X,
                    ForwardY = (float)site.Forward.Y,
                    ForwardZ = (float)site.Forward.Z,
                    Scale = (float)scale,
                    LightR = (float)light.X,
                    LightG = (float)light.Y,
                    LightB = (float)light.Z,
                    Wander = (float)GlobeFire.Wander(site.Seed, seconds).Y,
                };
            }

            // Lit windows: each building one point, steady.
            if (On)
            {
                AddWindows(_layoutWindows, lens, sun, sunRatePerDay, sky.DayMinAltitude, k, viewDistance);
                AddWindows(_authoredWindows, lens, sun, sunRatePerDay, sky.DayMinAltitude, k, viewDistance);
            }

            _far.End();
            Burning = burning;
            NearestBurning = nearest;
            EyeLight = eye;
            GroundLux = groundLux;
            VeilLux = veilLux;
            if (_flameBuffer != null)
            {
                if (_flameCount > 0)
                {
                    _flameBuffer.SetData(_flames, 0, 0, _flameCount);
                }

                WriteArgs(_flameCount);
                _flameMaterial.SetVector(FlameParamsId, new Vector4(0f, (float)_cardHeight, 0f, 0f));
            }

            GiveLights(lens, k, seconds);

            // The glow of what the lit rule lights, and the rule's own globals.
            double pk = On ? Math.PI * k : 0.0;
            Shader.SetGlobalVector(GlowWindowId, Colour(GlobeFire.FlameColour * (pk * GlobeFire.WindowLuminance)));
            Shader.SetGlobalVector(GlowLanternId, Colour(GlobeFire.FlameColour * (pk * GlobeFire.LanternPaneLuminance)));
            Shader.SetGlobalVector(GlowCoalsId, Colour(GlobeFire.CoalColour * (pk * GlobeFire.CoalLuminance)));
            Shader.SetGlobalVector(SunRateId, new Vector4((float)sunRatePerDay.X, (float)sunRatePerDay.Y, (float)sunRatePerDay.Z, 0f));
            Shader.SetGlobalFloat(FireTimeId, (float)(seconds % 3600.0));
        }

        /// <summary>Nothing drawn and no light given (the orrery is showing).</summary>
        public void Hide()
        {
            _flameCount = 0;
            _far.Begin();
            _far.End();
            Burning = 0;
            EyeLight = 0.0;
            GroundLux = 0.0;
            VeilLux = 0.0;
            foreach (Light l in _lights)
            {
                l.enabled = false;
            }

            LightsGiven = 0;
            Shader.SetGlobalVector(FireId, new Vector4(0f, 0f, (float)GlobeFire.MaxDelayDays, (float)_daySine));
        }

        public void Dispose()
        {
            RenderPipelineManager.beginCameraRendering -= OnBeginCamera;
            _far.Dispose();
            _flameBuffer?.Dispose();
            _args?.Dispose();
            if (_flameMaterial != null)
            {
                UnityEngine.Object.Destroy(_flameMaterial);
            }

            if (_root != null)
            {
                UnityEngine.Object.Destroy(_root.gameObject);
            }
        }

        private void AddWindows(IReadOnlyList<GlobeWindowSite> sites, in GlobeLens lens, Vec3d sun, Vec3d sunRate, double dayMin, double k, double viewDistance)
        {
            for (int i = 0; i < sites.Count; i++)
            {
                GlobeWindowSite w = sites[i];
                double lit = GlobeFire.Lit(w.Place, sun, sunRate, w.Seed, dayMin);
                if (lit <= 1e-4 || lens.WalkedRadius * GlobeGeodesy.Angle(lens.C, w.Place) > viewDistance)
                {
                    continue;
                }

                _far.Add(w.Place, w.Height, GlobeFire.FlameColour * (k * w.Candela * lit), WindowSize);
            }
        }

        // The nearest burning fires get the real lights, stood where the lens draws their flames.
        private void GiveLights(in GlobeLens lens, double k, double seconds)
        {
            double[] distance = _distance;
            _order.Sort((a, b) => distance[a].CompareTo(distance[b]));
            int given = 0;
            double reach = 0.0;
            for (int n = 0; n < _lights.Count; n++)
            {
                Light light = _lights[n];
                if (!LightsOn || !On || n >= _order.Count)
                {
                    light.enabled = false;
                    continue;
                }

                int i = _order[n];
                GlobeFireSite site = _all[i];
                double flicker = GlobeFire.Flicker(site.Seed, seconds);
                Vec3d linear = GlobeFire.FlameColour * (k * GlobeFire.Candela(site.Kind) * flicker * _lit[i]);
                double lift = 0.25 * GlobeFire.FlameScale(site.Kind) * _cardHeight;
                var pose = new GlobeDrawnPose(lens, site.Place, site.Forward, site.Height + lift);
                Vec3d w = GlobeFire.Wander(site.Seed, seconds);
                Vec3d p = pose.Position + pose.East * w.X + pose.Up * w.Y + pose.North * w.Z;
                double m = Math.Max(linear.X, Math.Max(linear.Y, linear.Z));
                light.transform.position = new Vector3((float)p.X, (float)p.Y, (float)p.Z);
                light.color = new Color((float)(linear.X / m), (float)(linear.Y / m), (float)(linear.Z / m)).gamma;
                light.intensity = (float)m;
                light.range = (float)GlobeFire.Range(site.Kind);
                light.enabled = true;
                given++;
                reach = Math.Max(reach, distance[i] + light.range + 20.0);
            }

            LightsGiven = given;
            Shader.SetGlobalVector(FireId, new Vector4((float)reach, given > 0 ? 1f : 0f, (float)GlobeFire.MaxDelayDays, (float)_daySine));
        }

        private void Collect()
        {
            int n = _layoutSites.Length + _authored.Count;
            if (_all.Length != n)
            {
                _all = new GlobeFireSite[n];
                _lit = new double[n];
                _distance = new double[n];
                if (_flames.Length < n)
                {
                    Grow(n);
                }
            }

            Array.Copy(_layoutSites, _all, _layoutSites.Length);
            _authored.CopyTo(_all, _layoutSites.Length);
        }

        private void Grow(int n)
        {
            _flames = new FlameInstance[n];
            if (_flameMaterial == null)
            {
                return;
            }

            _flameBuffer?.Dispose();
            _flameBuffer = new GraphicsBuffer(GraphicsBuffer.Target.Structured, n, FlameInstance.Stride);
            _block.SetBuffer(FlamesId, _flameBuffer);
            _params = new RenderParams(_flameMaterial)
            {
                worldBounds = Everywhere,
                camera = _camera,
                matProps = _block,
                shadowCastingMode = ShadowCastingMode.Off,
                receiveShadows = false,
                lightProbeUsage = LightProbeUsage.Off,
                reflectionProbeUsage = ReflectionProbeUsage.Off,
                motionVectorMode = MotionVectorGenerationMode.ForceNoMotion,
            };
        }

        private void WriteArgs(int count)
        {
            _argData[0] = new GraphicsBuffer.IndirectDrawIndexedArgs
            {
                indexCountPerInstance = _flameMesh.GetIndexCount(0),
                instanceCount = (uint)count,
                startIndex = _flameMesh.GetIndexStart(0),
                baseVertexIndex = _flameMesh.GetBaseVertex(0),
                startInstance = 0,
            };
            _args.SetData(_argData);
        }

        private void OnBeginCamera(ScriptableRenderContext context, Camera camera)
        {
            if (camera != _camera || _flameBuffer == null || _flameCount == 0 || !On)
            {
                return;
            }

            Graphics.RenderMeshIndirect(in _params, _flameMesh, _args);
        }

        private static Vector4 Colour(Vec3d c) => new Vector4((float)c.X, (float)c.Y, (float)c.Z, 0f);

        private static readonly int FireId = Shader.PropertyToID("_GlobeFire");
        private static readonly int SunRateId = Shader.PropertyToID("_GlobeSunRate");
        private static readonly int GlowWindowId = Shader.PropertyToID("_GlobeGlowWindow");
        private static readonly int GlowLanternId = Shader.PropertyToID("_GlobeGlowLantern");
        private static readonly int GlowCoalsId = Shader.PropertyToID("_GlobeGlowCoals");
        private static readonly int FireTimeId = Shader.PropertyToID("_GlobeFireTime");
        private static readonly int FlamesId = Shader.PropertyToID("_GlobeFlames");
        private static readonly int FlameParamsId = Shader.PropertyToID("_GlobeFlameParams");

        /// <summary>One flame as GlobeFlame.shader reads it (48 bytes).</summary>
        [StructLayout(LayoutKind.Sequential)]
        private struct FlameInstance
        {
            public const int Stride = 48;

            public float UpX;
            public float UpY;
            public float UpZ;
            public float BaseHeight;
            public float ForwardX;
            public float ForwardY;
            public float ForwardZ;
            public float Scale;
            public float LightR;
            public float LightG;
            public float LightB;
            public float Wander;
        }
    }
}
