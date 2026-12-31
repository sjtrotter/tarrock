using System;
using Tarrock.Sky;
using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>Procedural meshes for the globe prototype, built at load (no asset files).</summary>
    public static class GlobeMeshes
    {
        private static readonly Bounds Everywhere = new Bounds(Vector3.zero, Vector3.one * 2.0e6f);

        /// <summary>
        /// <paramref name="patches"/> copies of a (cells+1)² grid, each vertex (i, j, patch index),
        /// indices in patch order, so drawing the first n patches is an index count of n·cells²·6.
        /// </summary>
        public static Mesh PatchArray(int patches, int cells)
        {
            int per = (cells + 1) * (cells + 1);
            var vertices = new Vector3[patches * per];
            var indices = new int[patches * cells * cells * 6];
            int v = 0, x = 0;
            for (int p = 0; p < patches; p++)
            {
                int baseIndex = p * per;
                for (int j = 0; j <= cells; j++)
                {
                    for (int i = 0; i <= cells; i++)
                    {
                        vertices[v++] = new Vector3(i, j, p);
                    }
                }

                for (int j = 0; j < cells; j++)
                {
                    for (int i = 0; i < cells; i++)
                    {
                        int a = baseIndex + j * (cells + 1) + i, b = a + 1, c = a + cells + 1, d = c + 1;
                        indices[x++] = a;
                        indices[x++] = b;
                        indices[x++] = d;
                        indices[x++] = a;
                        indices[x++] = d;
                        indices[x++] = c;
                    }
                }
            }

            var mesh = new Mesh { name = "GlobeTerrainPatches", indexFormat = IndexFormat.UInt32 };
            mesh.vertices = vertices;
            mesh.SetIndices(indices, MeshTopology.Triangles, 0, false);
            mesh.bounds = Everywhere;
            mesh.MarkDynamic();
            return mesh;
        }

        /// <summary>The bench's sea: rings from <paramref name="near"/> to <paramref name="far"/> metres, log spaced; x = distance, y = bearing.</summary>
        public static Mesh SeaRings(int rings, int segments, float near, float far)
        {
            var vertices = new Vector3[1 + rings * segments];
            vertices[0] = Vector3.zero;
            double q = Math.Pow(far / near, 1.0 / (rings - 1));
            double s = near;
            for (int i = 0; i < rings; i++, s *= q)
            {
                for (int j = 0; j < segments; j++)
                {
                    vertices[1 + i * segments + j] = new Vector3((float)s, (float)((j + 0.5) / segments * 2.0 * Math.PI), 0f);
                }
            }

            var indices = new int[segments * 3 + (rings - 1) * segments * 6];
            int x = 0;
            for (int j = 0; j < segments; j++)
            {
                indices[x++] = 0;
                indices[x++] = 1 + j;
                indices[x++] = 1 + (j + 1) % segments;
            }

            for (int i = 0; i < rings - 1; i++)
            {
                for (int j = 0; j < segments; j++)
                {
                    int a = 1 + i * segments + j, b = 1 + i * segments + (j + 1) % segments;
                    int c = a + segments, d = b + segments;
                    indices[x++] = a;
                    indices[x++] = c;
                    indices[x++] = d;
                    indices[x++] = a;
                    indices[x++] = d;
                    indices[x++] = b;
                }
            }

            var mesh = new Mesh { name = "GlobeSeaRings", indexFormat = IndexFormat.UInt32 };
            mesh.vertices = vertices;
            mesh.SetIndices(indices, MeshTopology.Triangles, 0, false);
            mesh.bounds = Everywhere;
            return mesh;
        }

        /// <summary>A UV sphere of radius 1 with normals; <paramref name="everywhere"/> gives it unbounded bounds (the sky dome).</summary>
        public static Mesh Sphere(int stacks, int slices, bool everywhere)
        {
            var vertices = new Vector3[(stacks + 1) * (slices + 1)];
            int v = 0;
            for (int i = 0; i <= stacks; i++)
            {
                double phi = Math.PI * i / stacks;
                for (int j = 0; j <= slices; j++)
                {
                    double th = 2.0 * Math.PI * j / slices;
                    vertices[v++] = new Vector3(
                        (float)(Math.Sin(phi) * Math.Cos(th)), (float)Math.Cos(phi), (float)(Math.Sin(phi) * Math.Sin(th)));
                }
            }

            var indices = new int[stacks * slices * 6];
            int x = 0;
            for (int i = 0; i < stacks; i++)
            {
                for (int j = 0; j < slices; j++)
                {
                    int a = i * (slices + 1) + j, b = a + 1, c = a + slices + 1, d = c + 1;
                    indices[x++] = a;
                    indices[x++] = b;
                    indices[x++] = d;
                    indices[x++] = a;
                    indices[x++] = d;
                    indices[x++] = c;
                }
            }

            var mesh = new Mesh { name = "GlobeSphere" };
            mesh.vertices = vertices;
            mesh.normals = vertices;
            mesh.SetIndices(indices, MeshTopology.Triangles, 0, true);
            if (everywhere)
            {
                mesh.bounds = Everywhere;
            }

            return mesh;
        }

        /// <summary>A capsule standing on its base at the origin, <paramref name="height"/> tall.</summary>
        public static Mesh Capsule(float radius, float height, int slices)
        {
            Mesh sphere = Sphere(16, slices, false);
            Vector3[] vertices = sphere.vertices;
            Vector3[] normals = sphere.normals;
            float half = Mathf.Max(0f, height * 0.5f - radius);
            for (int i = 0; i < vertices.Length; i++)
            {
                Vector3 n = normals[i];
                vertices[i] = n * radius + new Vector3(0f, (n.y >= 0f ? half : -half) + height * 0.5f, 0f);
            }

            sphere.vertices = vertices;
            sphere.RecalculateBounds();
            sphere.name = "GlobeWalkerCapsule";
            return sphere;
        }

        /// <summary>
        /// The orrery's globe: six faces of <paramref name="cells"/>² quads on the unit sphere,
        /// each vertex at the ground-frame face direction taken into Unity space (GlobeFrame).
        /// </summary>
        public static Mesh CubeSphere(int cells)
        {
            int per = (cells + 1) * (cells + 1);
            var vertices = new Vector3[6 * per];
            var indices = new int[6 * cells * cells * 6];
            int v = 0, x = 0;
            for (int f = 0; f < 6; f++)
            {
                int baseIndex = f * per;
                for (int j = 0; j <= cells; j++)
                {
                    for (int i = 0; i <= cells; i++)
                    {
                        Vec3d d = GlobeFrame.ToUnity(HeightAtlas.FaceDirection(f, -1.0 + 2.0 * i / cells, -1.0 + 2.0 * j / cells));
                        vertices[v++] = new Vector3((float)d.X, (float)d.Y, (float)d.Z);
                    }
                }

                for (int j = 0; j < cells; j++)
                {
                    for (int i = 0; i < cells; i++)
                    {
                        int a = baseIndex + j * (cells + 1) + i, b = a + 1, c = a + cells + 1, d = c + 1;
                        // Wind each quad so its face points outwards, whichever face it is on.
                        Vector3 n = Vector3.Cross(vertices[b] - vertices[a], vertices[d] - vertices[a]);
                        // Unity's front face is the side Cross(v1 - v0, v2 - v0) points to.
                        bool keep = Vector3.Dot(n, vertices[a]) > 0f;
                        indices[x++] = a;
                        indices[x++] = keep ? b : d;
                        indices[x++] = keep ? d : b;
                        indices[x++] = a;
                        indices[x++] = keep ? d : c;
                        indices[x++] = keep ? c : d;
                    }
                }
            }

            var mesh = new Mesh { name = "GlobeOrreryCubeSphere", indexFormat = IndexFormat.UInt32 };
            mesh.vertices = vertices;
            mesh.normals = vertices;
            mesh.SetIndices(indices, MeshTopology.Triangles, 0, false);
            mesh.bounds = new Bounds(Vector3.zero, Vector3.one * 2.2f);
            return mesh;
        }
    }
}
