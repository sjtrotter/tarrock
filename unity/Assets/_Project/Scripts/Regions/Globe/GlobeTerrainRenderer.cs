using System;
using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Draws the CDLOD selection in one call: a mesh holding <see cref="Capacity"/> patch grids
    /// whose index range is cut to the patches selected this frame, with each patch's node in
    /// a structured buffer the vertex shader reads (GlobeTerrain.shader). An ordinary mesh
    /// renderer, so every camera (play, capture) draws it the same way.
    /// </summary>
    public sealed class GlobeTerrainRenderer : IDisposable
    {
        private const MeshUpdateFlags QuietUpdate =
            MeshUpdateFlags.DontRecalculateBounds | MeshUpdateFlags.DontValidateIndices |
            MeshUpdateFlags.DontNotifyMeshUsers | MeshUpdateFlags.DontResetBoneBounds;

        private readonly GlobeDrawable _drawable;
        private readonly GraphicsBuffer _nodes;
        private readonly int _indicesPerPatch;
        private readonly int _verticesPerPatch;

        public GlobeTerrainRenderer(Transform parent, Shader shader, int capacity)
        {
            Capacity = capacity;
            int cells = CdlodSelector.GridCells;
            _indicesPerPatch = cells * cells * 6;
            _verticesPerPatch = (cells + 1) * (cells + 1);
            _drawable = new GlobeDrawable("GlobeTerrain", parent, GlobeMeshes.PatchArray(capacity, cells), shader);
            _nodes = new GraphicsBuffer(GraphicsBuffer.Target.Structured, capacity, CdlodNode.Stride);
            _drawable.Material.SetBuffer(GlobeShaderIds.Nodes, _nodes);
            _drawable.Material.SetFloat(GlobeShaderIds.GridN, cells);
        }

        public int Capacity { get; }

        /// <summary>Patches drawn by the last <see cref="Draw"/>.</summary>
        public int Count { get; private set; }

        public bool Visible
        {
            get => _drawable.Visible;
            set => _drawable.Visible = value;
        }

        /// <summary>Whether the ground casts into the main light's shadow map (hills shading the ground at a low sun).</summary>
        public bool CastsShadows
        {
            get => _drawable.Renderer.shadowCastingMode != ShadowCastingMode.Off;
            set => _drawable.Renderer.shadowCastingMode = value ? ShadowCastingMode.On : ShadowCastingMode.Off;
        }

        public void Draw(CdlodNode[] nodes, int count)
        {
            Count = Math.Min(count, Capacity);
            if (Count > 0)
            {
                _nodes.SetData(nodes, 0, 0, Count);
            }

            var descriptor = new SubMeshDescriptor(0, Math.Max(Count, 1) * _indicesPerPatch, MeshTopology.Triangles)
            {
                firstVertex = 0,
                vertexCount = Math.Max(Count, 1) * _verticesPerPatch,
                bounds = _drawable.Mesh.bounds,
            };
            _drawable.Mesh.SetSubMesh(0, descriptor, QuietUpdate);
            _drawable.Renderer.forceRenderingOff = Count == 0;
        }

        public void Dispose()
        {
            _nodes.Dispose();
            if (_drawable.Mesh != null)
            {
                UnityEngine.Object.Destroy(_drawable.Mesh);
            }
        }
    }
}
