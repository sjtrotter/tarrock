using System;
using Tarrock.Sky;
using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The walked view's drawables: the CDLOD ground, the sea, the sky dome and the walker's
    /// stand-in (an ordinary URP Lit capsule, stood by its transform), all drawn camera-relative through the lens (the Unity camera stays at the
    /// origin's vertical, so nothing jitters anywhere on the globe). It only draws; the
    /// bootstrap decides what.
    /// </summary>
    public sealed class GlobeWalkedView : IDisposable
    {
        private const float WalkerRadius = 0.32f;
        private const float WalkerHeight = 1.8f;

        private readonly GlobeTerrainRenderer _terrain;
        private readonly GlobeDrawable _sea;
        private readonly GlobeDrawable _sky;
        private readonly GameObject _walker;
        private readonly MeshRenderer _walkerRenderer;

        /// <param name="walker">The walker's stand-in's material: an ordinary URP Lit material, lit by the engine's lights like any stock object.</param>
        public GlobeWalkedView(Transform parent, Shader terrain, Shader sea, Shader sky, Material walker, int maxPatches)
        {
            Root = new GameObject("GlobeWalkedView") { hideFlags = HideFlags.DontSave }.transform;
            Root.SetParent(parent, false);
            _sky = new GlobeDrawable("WalkedSky", Root, GlobeMeshes.Sphere(32, 64, true), sky);
            _sky.Material.SetFloat(GlobeShaderIds.SkyMode, 0f);
            _terrain = new GlobeTerrainRenderer(Root, terrain, maxPatches);
            _sea = new GlobeDrawable("WalkedSea", Root, GlobeMeshes.SeaRings(90, 128, 0.3f, 40000f), sea);
            _walker = new GameObject("Walker") { hideFlags = HideFlags.DontSave };
            _walker.transform.SetParent(Root, false);
            _walker.AddComponent<MeshFilter>().sharedMesh = GlobeMeshes.Capsule(WalkerRadius, WalkerHeight, 24);
            _walkerRenderer = _walker.AddComponent<MeshRenderer>();
            _walkerRenderer.sharedMaterial = walker;
            _walkerRenderer.shadowCastingMode = ShadowCastingMode.On;
            _walkerRenderer.receiveShadows = true;
            _walkerRenderer.lightProbeUsage = LightProbeUsage.BlendProbes;
            _walkerRenderer.reflectionProbeUsage = ReflectionProbeUsage.Off;
            _walkerRenderer.motionVectorGenerationMode = MotionVectorGenerationMode.ForceNoMotion;
        }

        public Transform Root { get; }

        public int PatchCount => _terrain.Count;

        /// <summary>Whether the ground casts into the main light's shadow map.</summary>
        public bool TerrainCastsShadows
        {
            get => _terrain.CastsShadows;
            set => _terrain.CastsShadows = value;
        }

        public int PatchCapacity => _terrain.Capacity;

        public void SetActive(bool active) => Root.gameObject.SetActive(active);

        /// <summary>Whether the walker's capsule is drawn (not from its own eyes).</summary>
        public bool WalkerVisible
        {
            get => _walkerRenderer.enabled;
            set => _walkerRenderer.enabled = value;
        }

        public void DrawTerrain(CdlodNode[] nodes, int count) => _terrain.Draw(nodes, count);

        /// <summary>Stand the walker's capsule where the lens draws its feet, upright to its own drawn ground (the engine lights it).</summary>
        public void PlaceWalker(in GlobeLens lens, GlobePose walker, double feetAltitude)
        {
            LensPoint at = lens.Apply(walker.Position, feetAltitude);
            Vec3d up = lens.AttachedToUnity(walker.Position, at);
            Vec3d forward = lens.AttachedToUnity(walker.Heading, at);
            Vec3d p = at.Unity;
            _walker.transform.SetPositionAndRotation(
                new Vector3((float)p.X, (float)p.Y, (float)p.Z),
                Quaternion.LookRotation(ToVector(forward), ToVector(up)));
        }

        public void Dispose() => _terrain.Dispose();

        private static Vector3 ToVector(Vec3d v) => new Vector3((float)v.X, (float)v.Y, (float)v.Z);
    }
}
