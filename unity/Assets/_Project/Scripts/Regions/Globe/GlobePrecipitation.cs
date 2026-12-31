using System;
using Tarrock.Sky;
using Tarrock.Weather;
using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Rain and snow falling round the camera (GlobePrecip.shader): one draw of a fixed mesh of
    /// <see cref="Drops"/> quads, each a drop or a flake placed by its own hash in a box
    /// <see cref="BoxMetres"/> wide that is fixed to the ground (the walker moves through it, the
    /// drops do not move with the camera), falling at its own speed and carried by the wind at the
    /// camera's place; how many show follows the query's rate there, and the share of flakes its
    /// snow share. Rain is drawn as thin streaks along each drop's motion, snow as soft flakes that
    /// flutter. Lit by the light under the cloud at the camera.
    /// </summary>
    public sealed class GlobePrecipitation : IDisposable
    {
        public const int Drops = 8000;
        public const float BoxMetres = 36f;
        public const float BoxHeight = 22f;

        private static readonly Bounds Everywhere = new Bounds(Vector3.zero, Vector3.one * 2.0e6f);

        private readonly Camera _camera;
        private readonly Material _material;
        private readonly Mesh _mesh;
        private RenderParams _params;
        private bool _on;
        private Vec3d _lastPlace;
        private bool _hasLast;
        private double _east;
        private double _north;
        private double _fall;
        private double _flakeFall;

        public GlobePrecipitation(Shader shader, Camera camera)
        {
            _camera = camera;
            if (shader == null)
            {
                return;
            }

            _material = new Material(shader) { name = "GlobePrecip", hideFlags = HideFlags.DontSave };
            _mesh = BuildMesh();
            _params = new RenderParams(_material)
            {
                worldBounds = Everywhere,
                camera = camera,
                shadowCastingMode = ShadowCastingMode.Off,
                receiveShadows = false,
                lightProbeUsage = LightProbeUsage.Off,
                reflectionProbeUsage = ReflectionProbeUsage.Off,
                motionVectorMode = MotionVectorGenerationMode.ForceNoMotion,
            };
            RenderPipelineManager.beginCameraRendering += OnBeginCamera;
        }

        /// <summary>Drops drawn on the last frame (rain and flakes), out of <see cref="Drops"/>.</summary>
        public int Shown { get; private set; }

        public bool IsWired => _material != null;

        /// <summary>
        /// This frame's fall: on or off, the weather at the camera, the lens (for the ground's axes in
        /// the view), real seconds since the last frame, and the light the drops take (display grey).
        /// </summary>
        public void Set(bool on, in LocalWeather w, in GlobeLens lens, double realDt, in SkyAnswer sky, Vec3d light)
        {
            double rate = w.RainRate, snow = w.SnowRate;
            _on = on && _material != null && rate + snow > 0.02;
            if (!_on)
            {
                Shown = 0;
                _hasLast = false;
                return;
            }

            // The ground's own frame at the camera, in the view's axes.
            GlobeWeatherMaps.Axes(lens.C, out Vec3d e3, out Vec3d n3);
            Vec3d eU = lens.ToUnity(e3), nU = lens.ToUnity(n3);

            // Keep the box fixed to the ground: take away how far the camera's ground point moved.
            if (_hasLast)
            {
                Vec3d d = lens.C - _lastPlace;
                _east -= Vec3d.Dot(d, e3) * lens.WalkedRadius;
                _north -= Vec3d.Dot(d, n3) * lens.WalkedRadius;
            }

            _lastPlace = lens.C;
            _hasLast = true;
            double dt = Math.Max(0.0, Math.Min(realDt, 0.25));
            _east += w.WindEast * dt;
            _north += w.WindNorth * dt;
            _fall += 7.0 * dt;
            _flakeFall += 1.0 * dt;
            _east = Wrap(_east, BoxMetres * 100.0);
            _north = Wrap(_north, BoxMetres * 100.0);
            // Each drop falls at a whole number of eighths of the base speed (GlobePrecip.shader), so
            // wrapping the fall at eight box heights moves every drop by whole boxes: no pop.
            _fall = Wrap(_fall, BoxHeight * 8.0);
            _flakeFall = Wrap(_flakeFall, BoxHeight * 8.0);

            double rainShare = Math.Sqrt(Math.Min(1.0, rate / 25.0));
            double snowShare = Math.Sqrt(Math.Min(1.0, snow / 4.0));
            Shown = (int)(Drops * Math.Min(1.0, rainShare * (1.0 - w.SnowFraction) + snowShare * w.SnowFraction));
            _material.SetVector(ParamsId, new Vector4((float)rainShare, (float)snowShare, (float)w.SnowFraction, BoxMetres));
            _material.SetVector(MotionId, new Vector4((float)_east, (float)_fall, (float)_north, (float)_flakeFall));
            _material.SetVector(WindId, new Vector4((float)w.WindEast, (float)w.WindNorth, (float)w.Turbulence, BoxHeight));
            _material.SetVector(EastId, new Vector4((float)eU.X, (float)eU.Y, (float)eU.Z, 0f));
            _material.SetVector(NorthId, new Vector4((float)nU.X, (float)nU.Y, (float)nU.Z, 0f));
            Vec3d lin = light;
            _material.SetVector(LightId, new Vector4((float)lin.X, (float)lin.Y, (float)lin.Z, 0f));
        }

        public void Dispose()
        {
            RenderPipelineManager.beginCameraRendering -= OnBeginCamera;
            if (_material != null)
            {
                UnityEngine.Object.Destroy(_material);
            }

            if (_mesh != null)
            {
                UnityEngine.Object.Destroy(_mesh);
            }
        }

        private void OnBeginCamera(ScriptableRenderContext context, Camera camera)
        {
            if (!_on || camera != _camera || _mesh == null)
            {
                return;
            }

            Graphics.RenderMesh(in _params, _mesh, 0, Matrix4x4.identity);
        }

        // Each quad's four corners carry (its index, the corner, 0); the shader places them.
        private static Mesh BuildMesh()
        {
            var v = new Vector3[Drops * 4];
            var idx = new int[Drops * 6];
            for (int i = 0; i < Drops; i++)
            {
                for (int k = 0; k < 4; k++)
                {
                    v[4 * i + k] = new Vector3(i, k, 0f);
                }

                idx[6 * i] = 4 * i;
                idx[6 * i + 1] = 4 * i + 1;
                idx[6 * i + 2] = 4 * i + 2;
                idx[6 * i + 3] = 4 * i;
                idx[6 * i + 4] = 4 * i + 2;
                idx[6 * i + 5] = 4 * i + 3;
            }

            var mesh = new Mesh { name = "GlobePrecipDrops", hideFlags = HideFlags.DontSave, indexFormat = IndexFormat.UInt32 };
            mesh.vertices = v;
            mesh.triangles = idx;
            mesh.bounds = Everywhere;
            return mesh;
        }

        private static double Wrap(double v, double period) => v - period * Math.Floor(v / period);

        private static readonly int ParamsId = Shader.PropertyToID("_PrecipParams");
        private static readonly int MotionId = Shader.PropertyToID("_PrecipMotion");
        private static readonly int WindId = Shader.PropertyToID("_PrecipWind");
        private static readonly int EastId = Shader.PropertyToID("_PrecipEast");
        private static readonly int NorthId = Shader.PropertyToID("_PrecipNorth");
        private static readonly int LightId = Shader.PropertyToID("_PrecipLight");
    }
}
