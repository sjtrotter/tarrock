using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// One runtime-built mesh object of the globe prototype: a child GameObject with a mesh, a
    /// material made from a shader, and no shadows, probes or culling surprises. Built at load
    /// and never saved with the scene.
    /// </summary>
    public sealed class GlobeDrawable
    {
        public GlobeDrawable(string name, Transform parent, Mesh mesh, Shader shader)
        {
            GameObject = new GameObject(name) { hideFlags = HideFlags.DontSave };
            GameObject.transform.SetParent(parent, false);
            Mesh = mesh;
            Material = new Material(shader) { name = name, hideFlags = HideFlags.DontSave };
            GameObject.AddComponent<MeshFilter>().sharedMesh = mesh;
            Renderer = GameObject.AddComponent<MeshRenderer>();
            Renderer.sharedMaterial = Material;
            Renderer.shadowCastingMode = ShadowCastingMode.Off;
            Renderer.receiveShadows = false;
            Renderer.lightProbeUsage = LightProbeUsage.Off;
            Renderer.reflectionProbeUsage = ReflectionProbeUsage.Off;
            Renderer.motionVectorGenerationMode = MotionVectorGenerationMode.ForceNoMotion;
            Renderer.allowOcclusionWhenDynamic = false;
        }

        public GameObject GameObject { get; }
        public Mesh Mesh { get; }
        public Material Material { get; }
        public MeshRenderer Renderer { get; }
        public Transform Transform => GameObject.transform;

        public bool Visible
        {
            get => Renderer.enabled;
            set => Renderer.enabled = value;
        }
    }
}
