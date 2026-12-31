using System;
using System.Collections.Generic;
using Tarrock.Sky;
using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// What the ground shader needs to paint the ground (GlobeGround.hlsl): the five ground
    /// textures, the road and footpath as segments with bounding caps, and the yards (the road
    /// slice's own, plus those of loaded authored scenes). The road is 4 m wide and cobbled
    /// through the village; the footpath 2 m.
    /// </summary>
    public sealed class GlobeGroundPaint : IDisposable
    {
        public const int MaxYards = 16;
        public const double RoadHalfWidth = 2.0;
        public const double FootpathHalfWidth = 1.0;
        public const double CobbledRoadMetres = 230.0;
        public const float MetresPerTile = 4f;

        /// <summary>Metres from the camera's ground point at which the textures begin to give way to their averages, and are gone.</summary>
        public const float DetailFadeStart = 120f;
        public const float DetailFadeEnd = 520f;

        private const int CapSegments = 8;

        private const int NoiseSize = 256;

        private readonly GraphicsBuffer _segments;
        private readonly Texture2D _noise;
        private readonly GraphicsBuffer _caps;
        private readonly List<GlobeYard> _fixedYards = new List<GlobeYard>();
        private readonly Vector4[] _yards = new Vector4[MaxYards];
        private readonly Vector4[] _kinds = new Vector4[MaxYards];
        private readonly int _segmentCount;
        private readonly int _capCount;

        public GlobeGroundPaint(GlobeRoute route, GlobeArtSet art)
        {
            if (route == null || art == null)
            {
                throw new ArgumentNullException(route == null ? nameof(route) : nameof(art));
            }

            var segs = new List<Vector4>();
            GlobePath road = route.Road;
            double cobbleFrom = road.Length - CobbledRoadMetres / GlobeTerrainField.ReferenceRadius;
            for (int i = 0; i < road.SegmentCount; i++)
            {
                segs.Add(ToVector(road[i], (float)RoadHalfWidth));
                segs.Add(ToVector(road[i + 1], road.AlongAt(i) >= cobbleFrom ? 1f : 0f));
            }

            GlobePath foot = route.Footpath;
            for (int i = 0; i < foot.SegmentCount; i++)
            {
                segs.Add(ToVector(foot[i], (float)FootpathHalfWidth));
                segs.Add(ToVector(foot[i + 1], 0f));
            }

            _segmentCount = segs.Count / 2;
            _capCount = (_segmentCount + CapSegments - 1) / CapSegments;
            var caps = new Vector4[_capCount];
            for (int c = 0; c < _capCount; c++)
            {
                int first = c * CapSegments, last = Math.Min(_segmentCount, first + CapSegments);
                Vec3d sum = Vec3d.Zero;
                for (int s = first; s < last; s++)
                {
                    sum = sum + FromVector(segs[2 * s]) + FromVector(segs[2 * s + 1]);
                }

                Vec3d centre = sum.Normalized();
                double r = 0.0;
                for (int s = first; s < last; s++)
                {
                    r = Math.Max(r, Math.Max(GlobeGeodesy.Angle(centre, FromVector(segs[2 * s])), GlobeGeodesy.Angle(centre, FromVector(segs[2 * s + 1]))));
                }

                // The cap's radius as a chord, so the shader compares lengths without an asin.
                caps[c] = new Vector4((float)centre.X, (float)centre.Y, (float)centre.Z, (float)(2.0 * Math.Sin(0.5 * r) * 1.001 + 1e-6));
            }

            _segments = new GraphicsBuffer(GraphicsBuffer.Target.Structured, Math.Max(2, segs.Count), 16);
            _segments.SetData(segs);
            _caps = new GraphicsBuffer(GraphicsBuffer.Target.Structured, Math.Max(1, _capCount), 16);
            _caps.SetData(caps);

            // The road slice's own yards: the inn's dirt yard, the village's cobbled square,
            // trodden ground at the shrine and before the Card House.
            GlobeSite inn = route.Site(GlobeSiteKind.Inn);
            _fixedYards.Add(new GlobeYard(GlobeGeodesy.Step(inn.Place, inn.Facing, 12.0 / GlobeTerrainField.ReferenceRadius), 12.0, false));
            _fixedYards.Add(new GlobeYard(GlobeLayout.VillageSquare(route), 17.0, true));
            GlobeSite shrine = route.Site(GlobeSiteKind.Shrine);
            _fixedYards.Add(new GlobeYard(GlobeGeodesy.Step(shrine.Place, shrine.Facing, 3.0 / GlobeTerrainField.ReferenceRadius), 4.5, false));
            GlobeSite card = route.Site(GlobeSiteKind.CardHouse);
            _fixedYards.Add(new GlobeYard(card.Place, 7.0, false));

            _noise = MakeNoise(route.Seed);
            Shader.SetGlobalTexture(GlobeShaderIds.NoiseTex, _noise);
            Shader.SetGlobalTexture(GlobeShaderIds.GroundGrass, art.Grass);
            Shader.SetGlobalTexture(GlobeShaderIds.GroundDirt, art.Dirt);
            Shader.SetGlobalTexture(GlobeShaderIds.GroundRock, art.Rock);
            Shader.SetGlobalTexture(GlobeShaderIds.GroundSand, art.Sand);
            Shader.SetGlobalTexture(GlobeShaderIds.GroundCobble, art.Cobble);
            SetDetail(true);
            Shader.SetGlobalBuffer(GlobeShaderIds.PathSegs, _segments);
            Shader.SetGlobalBuffer(GlobeShaderIds.PathCaps, _caps);
            Shader.SetGlobalVector(GlobeShaderIds.PathInfo, new Vector4(_segmentCount, _capCount, 0f, 0f));
            SetYards(null);
        }

        public int YardCount { get; private set; }

        /// <summary>Paint the ground's textures near the walker (true), or only their average colours (for measuring).</summary>
        public void SetDetail(bool on) =>
            Shader.SetGlobalVector(GlobeShaderIds.GroundParams, new Vector4(MetresPerTile, on ? DetailFadeStart : 0f, on ? DetailFadeEnd : 0.001f, 0f));

        /// <summary>Paint the road slice's yards and the given ones (from loaded authored scenes), up to 16 in all.</summary>
        public void SetYards(IReadOnlyList<GlobeYard> extra)
        {
            int n = 0;
            foreach (GlobeYard y in _fixedYards)
            {
                n = Put(n, y);
            }

            if (extra != null)
            {
                for (int i = 0; i < extra.Count; i++)
                {
                    n = Put(n, extra[i]);
                }
            }

            YardCount = n;
            Shader.SetGlobalVectorArray(GlobeShaderIds.Yards, _yards);
            Shader.SetGlobalVectorArray(GlobeShaderIds.YardKinds, _kinds);
            Shader.SetGlobalFloat(GlobeShaderIds.YardCount, n);
        }

        public void Dispose()
        {
            _segments.Dispose();
            _caps.Dispose();
            UnityEngine.Object.Destroy(_noise);
        }

        /// <summary>Four channels of random values from the seed, tiling, filtered: smooth noise when read as GlobeTexNoise does.</summary>
        private static Texture2D MakeNoise(int seed)
        {
            var tex = new Texture2D(NoiseSize, NoiseSize, TextureFormat.RGBA32, false, true)
            {
                name = "GlobeGroundNoise",
                wrapMode = TextureWrapMode.Repeat,
                filterMode = FilterMode.Bilinear,
                hideFlags = HideFlags.DontSave,
            };
            var px = new Color32[NoiseSize * NoiseSize];
            for (int j = 0; j < NoiseSize; j++)
            {
                for (int i = 0; i < NoiseSize; i++)
                {
                    px[j * NoiseSize + i] = new Color32(
                        (byte)(255.0 * GlobeNoise.Hash3(i, j, 0, seed)),
                        (byte)(255.0 * GlobeNoise.Hash3(i, j, 1, seed)),
                        (byte)(255.0 * GlobeNoise.Hash3(i, j, 2, seed)),
                        (byte)(255.0 * GlobeNoise.Hash3(i, j, 3, seed)));
                }
            }

            tex.SetPixels32(px);
            tex.Apply(false, true);
            return tex;
        }

        private int Put(int n, GlobeYard y)
        {
            if (n >= MaxYards)
            {
                return n;
            }

            _yards[n] = new Vector4((float)y.Centre.X, (float)y.Centre.Y, (float)y.Centre.Z, (float)y.RadiusMetres);
            _kinds[n] = new Vector4(y.Cobbled ? 1f : 0f, 0f, 0f, 0f);
            return n + 1;
        }

        private static Vector4 ToVector(Vec3d v, float w) => new Vector4((float)v.X, (float)v.Y, (float)v.Z, w);

        private static Vec3d FromVector(Vector4 v) => new Vec3d(v.x, v.y, v.z);
    }
}
