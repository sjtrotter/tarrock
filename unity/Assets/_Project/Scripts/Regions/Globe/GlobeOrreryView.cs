using System;
using Tarrock.Sky;
using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The orrery: a camera in space over the whole walked globe, one unit to a walked radius.
    /// The globe is drawn from the same atlas and lit by the same sun as the walked view; the
    /// moon stands where the sky query puts it, at its true distance and size (world radii),
    /// red in the world's shadow; the free moon's orbit is drawn as a thin line, and the view
    /// frames the whole of it; the walker's place is marked. Ground-frame vectors reach Unity
    /// only through <see cref="GlobeFrame.ToUnity"/>.
    /// </summary>
    public sealed class GlobeOrreryView
    {
        private const float MarkerSize = 0.03f;
        private const float MarkerAngle = 0.002f;
        private const float MinZoom = 0.05f;
        private const float MaxZoom = 2.0f;
        private const int OrbitPoints = 256;
        private const float FrameMargin = 1.15f;
        private const float ViewElevationDegrees = 35f;

        private readonly Camera _camera;
        private readonly GlobeDrawable _globe;
        private readonly GlobeDrawable _moon;
        private readonly GlobeDrawable _marker;
        private readonly GlobeDrawable _space;
        private readonly GlobeDrawable _orbit;
        private readonly GlobeDrawable _cloud;
        private readonly Vec3d[] _path = new Vec3d[OrbitPoints];
        private readonly Vector3[] _pathVertices = new Vector3[OrbitPoints + 1];
        private float _yaw;
        private float _pitch;
        private float _zoom = 1f;

        public GlobeOrreryView(Transform parent, Camera camera, Shader orreryShader, Shader bodyShader, Shader skyShader, Shader cloudShader = null)
        {
            _camera = camera ?? throw new ArgumentNullException(nameof(camera));
            Root = new GameObject("GlobeOrrery") { hideFlags = HideFlags.DontSave }.transform;
            Root.SetParent(parent, false);
            _space = new GlobeDrawable("OrrerySpace", Root, GlobeMeshes.Sphere(24, 48, true), skyShader);
            _space.Material.SetFloat(GlobeShaderIds.SkyMode, 1f);
            _globe = new GlobeDrawable("OrreryGlobe", Root, GlobeMeshes.CubeSphere(96), orreryShader);
            _globe.Material.SetFloat(GlobeShaderIds.Exaggeration, 1f);
            if (cloudShader != null)
            {
                // The tape's cloud on a shell over the globe (GlobeWeatherOrbit).
                _cloud = new GlobeDrawable("OrreryCloud", Root, GlobeMeshes.CubeSphere(96), cloudShader);
            }

            Mesh sphere = GlobeMeshes.Sphere(32, 64, false);
            _moon = new GlobeDrawable("OrreryMoon", Root, sphere, bodyShader);
            _moon.Material.SetVector(GlobeShaderIds.BaseColor, new Vector4(0.86f, 0.84f, 0.79f, 1f));
            _moon.Material.SetVector(GlobeShaderIds.Ambient, new Vector4(0.03f, 0.03f, 0.04f, 1f));
            _marker = new GlobeDrawable("OrreryWalkerMarker", Root, sphere, bodyShader);
            _marker.Material.SetVector(GlobeShaderIds.BaseColor, new Vector4(0f, 0f, 0f, 1f));
            _marker.Material.SetVector(GlobeShaderIds.Emission, new Vector4(1f, 0.82f, 0.2f, 1f));
            _orbit = new GlobeDrawable("OrreryMoonOrbit", Root, OrbitLine(), bodyShader);
            _orbit.Material.SetVector(GlobeShaderIds.BaseColor, new Vector4(0f, 0f, 0f, 1f));
            _orbit.Material.SetVector(GlobeShaderIds.Emission, new Vector4(0.42f, 0.40f, 0.36f, 1f));
            SetActive(false);
        }

        public Transform Root { get; }
        public bool Active { get; private set; }

        public void SetActive(bool active)
        {
            Active = active;
            Root.gameObject.SetActive(active);
            _camera.enabled = active;
        }

        /// <summary>Turn the orbit by degrees (yaw about the pole, pitch up and down).</summary>
        public void Orbit(float yawDegrees, float pitchDegrees)
        {
            _yaw += yawDegrees;
            _pitch = Mathf.Clamp(_pitch + pitchDegrees, -80f, 80f);
        }

        /// <summary>Move in (factor under 1) or out from the framing that shows the whole orbit.</summary>
        public void Zoom(float factor) => _zoom = Mathf.Clamp(_zoom * factor, MinZoom, MaxZoom);

        /// <summary>When set, the view stands over this place (ground frame) looking at the world's centre, <see cref="FacingDistance"/> world radii out.</summary>
        public Vec3d? Facing { get; set; }

        /// <summary>The ground place (unit, ground frame) under the view's centre (its forward ray's first hit on the world), or null if it misses.</summary>
        public Vec3d? CentreGround { get; private set; }

        /// <summary>How far out the held view stands, world radii (from the centre).</summary>
        public float FacingDistance { get; set; } = 3.2f;

        public void ResetOrbit()
        {
            _yaw = 0f;
            _pitch = 0f;
            _zoom = 1f;
        }

        public void Update(SkyDefinition sky, ReleaseStamps stamps, double instantDays, in SkyAnswer answer, Vec3d walkerPlace, double walkerGround, double radius)
        {
            Vector3 sun = ToVector(GlobeFrame.ToUnity(answer.SunDirection));
            Vector3 moon = ToVector(GlobeFrame.ToUnity(answer.MoonCentre));
            Vector3 walker = ToVector(GlobeFrame.ToUnity(walkerPlace));

            _moon.Transform.localPosition = moon;
            _moon.Transform.localScale = Vector3.one * (float)sky.MoonRadius;
            _moon.Material.SetVector(GlobeShaderIds.LightDir, sun);
            _moon.Material.SetVector(GlobeShaderIds.SunColor, ToVector4(SkyPalette.DirectSun(1.0)));
            _moon.Material.SetFloat(GlobeShaderIds.Shadow, (float)answer.MoonShadow);
            Shader.SetGlobalVector(GlobeShaderIds.SunSpace, sun);

            // What to frame: the world and the moon, and the whole orbit once the moon is free.
            Vector3 lo = Vector3.Min(Vector3.one * -1f, moon - Vector3.one * (float)sky.MoonRadius);
            Vector3 hi = Vector3.Max(Vector3.one, moon + Vector3.one * (float)sky.MoonRadius);
            bool free = SkyQuery.MoonOrbitPath(sky, stamps, instantDays, _path);
            _orbit.Visible = free;
            if (free)
            {
                for (int i = 0; i < OrbitPoints; i++)
                {
                    Vector3 p = ToVector(GlobeFrame.ToUnity(_path[i]));
                    _pathVertices[i] = p;
                    lo = Vector3.Min(lo, p);
                    hi = Vector3.Max(hi, p);
                }

                _pathVertices[OrbitPoints] = _pathVertices[0];
                _orbit.Mesh.vertices = _pathVertices;
                _orbit.Mesh.RecalculateBounds();
            }

            Vector3 target = 0.5f * (lo + hi);
            float extent = 0.5f * (hi - lo).magnitude;

            // Look from above the world's equator (the orbit's plane), on the walker's side.
            Vector3 flat = new Vector3(walker.x, 0f, walker.z);
            flat = flat.sqrMagnitude < 1e-6f ? Vector3.forward : flat.normalized;
            Vector3 baseDir = Quaternion.AngleAxis(ViewElevationDegrees, Vector3.Cross(flat, Vector3.up).normalized) * flat;
            Vector3 side = Vector3.Cross(baseDir, Vector3.up);
            side = side.sqrMagnitude < 1e-6f ? Vector3.right : side.normalized;
            Quaternion orbit = Quaternion.AngleAxis(_yaw, Vector3.up) * Quaternion.AngleAxis(_pitch, side);
            Vector3 dir = orbit * baseDir;
            float fitDistance = FrameMargin * extent / Mathf.Sin(0.5f * _camera.fieldOfView * Mathf.Deg2Rad);
            float distance = Mathf.Max(fitDistance * _zoom, 1.2f);
            if (Facing.HasValue)
            {
                // A held view of the world alone, from above a stated place (the capture's orbit views).
                target = Vector3.zero;
                dir = ToVector(GlobeFrame.ToUnity(Facing.Value.Normalized()));
                distance = FacingDistance;
            }

            Transform t = _camera.transform;
            t.position = target + dir * distance;
            Vector3 lookUp = Mathf.Abs(Vector3.Dot(dir, Vector3.up)) > 0.99f ? Vector3.forward : Vector3.up;
            t.rotation = Quaternion.LookRotation(target - t.position, lookUp);
            _camera.farClipPlane = Mathf.Max(_camera.farClipPlane, distance + 2f * extent + 10f);

            // The ground under the view's centre: its forward ray against the unit world.
            Vector3 o = t.position, f = t.forward;
            float b = Vector3.Dot(o, f), c = o.sqrMagnitude - 1f, disc = b * b - c;
            if (disc >= 0f && -b - Mathf.Sqrt(disc) > 0f)
            {
                Vector3 hit = o + f * (-b - Mathf.Sqrt(disc));
                CentreGround = GlobeFrame.FromUnity(new Vec3d(hit.x, hit.y, hit.z)).Normalized();
            }
            else
            {
                CentreGround = null;
            }

            // The walker's mark keeps a few pixels' size however far out the view stands, small
            // beside the world.
            float marker = Mathf.Max(MarkerSize, MarkerAngle * distance);
            _marker.Transform.localPosition = walker * (float)(1.0 + Math.Max(walkerGround, 0.0) / radius) + walker * marker * 0.5f;
            _marker.Transform.localScale = Vector3.one * marker;
        }

        private static Mesh OrbitLine()
        {
            var mesh = new Mesh { name = "OrreryMoonOrbit", hideFlags = HideFlags.DontSave };
            var vertices = new Vector3[OrbitPoints + 1];
            var normals = new Vector3[OrbitPoints + 1];
            var indices = new int[OrbitPoints + 1];
            for (int i = 0; i <= OrbitPoints; i++)
            {
                normals[i] = Vector3.up; // unlit: the body shader's emission alone colours it
                indices[i] = i;
            }

            mesh.vertices = vertices;
            mesh.normals = normals;
            mesh.SetIndices(indices, MeshTopology.LineStrip, 0);
            mesh.MarkDynamic();
            return mesh;
        }

        private static Vector4 ToVector4(Vec3d v) => new Vector4((float)v.X, (float)v.Y, (float)v.Z, 1f);

        private static Vector3 ToVector(Vec3d v) => new Vector3((float)v.X, (float)v.Y, (float)v.Z);
    }
}
