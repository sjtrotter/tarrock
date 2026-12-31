using System;
using System.Collections.Generic;
using Tarrock.Sky;
using UnityEngine;
using UnityEngine.Rendering;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Pins an authored scene to a latitude and longitude of the walked globe. The scene is
    /// built in metres round this object (Unity x east, y up, z north; this object at the
    /// origin, unturned). Each frame the loader (<see cref="GlobeAuthoredScenes"/>) asks it to
    /// stand its <see cref="GlobePlacedObject"/>s on the ground through the lens: each gets
    /// the place under it, the ground's height there, its level of detail and whether it is in
    /// view, all on the CPU, read from its transform every frame so a designer can move things
    /// while it runs. Its <see cref="GlobeGroundMark"/>s become yards on the generated ground.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class GlobeAnchor : MonoBehaviour
    {
        private const float CullSlack = 10f;
        private static readonly Bounds Everywhere = new Bounds(Vector3.zero, Vector3.one * 2.0e6f);

        [SerializeField] private double _latitudeDegrees;
        [SerializeField] private double _longitudeDegrees;

        private GlobePlacedObject[] _objects = Array.Empty<GlobePlacedObject>();
        private GlobeGroundMark[] _marks = Array.Empty<GlobeGroundMark>();
        private GlobeStockPlaced[] _stock = Array.Empty<GlobeStockPlaced>();
        private GlobeFirePoint[] _fires = Array.Empty<GlobeFirePoint>();
        private MaterialPropertyBlock _block;

        public double LatitudeDegrees => _latitudeDegrees;
        public double LongitudeDegrees => _longitudeDegrees;
        public GlobeAnchorFrame Frame => new GlobeAnchorFrame(_latitudeDegrees, _longitudeDegrees);
        public int ObjectCount => _objects.Length;

        /// <summary>Objects drawn on the last <see cref="Draw"/>.</summary>
        public int Drawn { get; private set; }

        /// <summary>Triangles drawn on the last <see cref="Draw"/> (outline passes included).</summary>
        public long Triangles { get; private set; }

        /// <summary>Lens-shader objects drawn only into the shadow map on the last <see cref="Draw"/> (out of view, shadow in it).</summary>
        public int ShadowOnly { get; private set; }

        /// <summary>Stock-material objects stood on the last <see cref="Draw"/> (Unity culls them itself).</summary>
        public int StockPlaced { get; private set; }

        /// <summary>The scene's stock-material objects (<see cref="GlobeStockPlaced"/>).</summary>
        public GlobeStockPlaced[] Stock => _stock;

        /// <summary>Find the scene's placed objects and marks, and take them out of Unity's culling.</summary>
        public void Collect()
        {
            _objects = GetComponentsInChildren<GlobePlacedObject>(true);
            _marks = GetComponentsInChildren<GlobeGroundMark>(true);
            _stock = GetComponentsInChildren<GlobeStockPlaced>(true);
            _fires = GetComponentsInChildren<GlobeFirePoint>(true);
            foreach (GlobeStockPlaced s in _stock)
            {
                s.Capture(transform);
            }

            _block = new MaterialPropertyBlock();
            foreach (GlobePlacedObject o in _objects)
            {
                // The lens moves every vertex: Unity's bounds would cull the wrong things.
                o.Renderer.bounds = Everywhere;
                o.Renderer.forceRenderingOff = true;
            }
        }

        /// <summary>The scene's yards, placed on a walked globe of <paramref name="radius"/> metres.</summary>
        public void Yards(double radius, List<GlobeYard> into)
        {
            GlobeAnchorFrame frame = Frame;
            Vector3 origin = transform.position;
            foreach (GlobeGroundMark m in _marks)
            {
                Vector3 p = m.transform.position - origin;
                into.Add(new GlobeYard(frame.PlaceOf(p.x, p.z, radius), m.RadiusMetres, m.Cobbled));
            }
        }

        /// <summary>The scene's fires, placed on a walked globe of <paramref name="radius"/> metres (their heights from its atlas).</summary>
        public void Fires(double radius, HeightAtlas atlas, List<GlobeFireSite> into)
        {
            GlobeAnchorFrame frame = Frame;
            Vector3 origin = transform.position;
            foreach (GlobeFirePoint f in _fires)
            {
                Vector3 p = f.transform.position - origin;
                Vec3d place = frame.PlaceOf(p.x, p.z, radius);
                into.Add(new GlobeFireSite(place, atlas.GroundAt(place) + p.y, frame.NorthAt(place), f.Kind, f.Seed));
            }
        }

        /// <summary>The scene's buildings with lit windows, each one far point, on a walked globe of <paramref name="radius"/> metres.</summary>
        public void Windows(double radius, HeightAtlas atlas, List<GlobeWindowSite> into)
        {
            GlobeAnchorFrame frame = Frame;
            Vector3 origin = transform.position;
            foreach (GlobePlacedObject o in _objects)
            {
                if (o.WindowCandela <= 0f)
                {
                    continue;
                }

                Vector3 p = o.transform.position - origin;
                Vec3d place = frame.PlaceOf(p.x, p.z, radius);
                into.Add(new GlobeWindowSite(place, atlas.GroundAt(place) + p.y + GlobeWindowSite.WindowHeight, o.WindowCandela, o.GlowSeed));
            }
        }

        /// <summary>Stand, tier and cull every object for this frame's camera (no shadows).</summary>
        public void Draw(in GlobeLens lens, in ViewFrustum frustum, HeightAtlas atlas, double viewDistance) =>
            Draw(lens, frustum, atlas, viewDistance, default);

        /// <summary>
        /// Stand, tier and cull every object for this frame's camera. With
        /// <paramref name="shadows"/> set, lens-shader objects cast into the main light's shadow
        /// map, and one out of view whose shadow can reach the view is drawn into the shadow
        /// map only. Stock-material objects are stood by their transforms and left to Unity.
        /// </summary>
        public void Draw(in GlobeLens lens, in ViewFrustum frustum, HeightAtlas atlas, double viewDistance, in GlobeShadowReach shadows)
        {
            GlobeAnchorFrame frame = Frame;
            double radius = lens.WalkedRadius;
            Vector3 origin = transform.position;
            int drawn = 0, shadowOnly = 0;
            long tris = 0;
            foreach (GlobePlacedObject o in _objects)
            {
                Vector3 p = o.transform.position - origin;
                Vec3d place = frame.PlaceOf(p.x, p.z, radius);
                double baseHeight = atlas.GroundAt(place) + p.y;
                int tier = Choose(o, place, baseHeight, lens, frustum, viewDistance, shadows, out bool inView);
                MeshRenderer r = o.Renderer;
                if (tier == GlobeTiers.None)
                {
                    r.forceRenderingOff = true;
                    continue;
                }

                r.shadowCastingMode = !shadows.IsSet ? ShadowCastingMode.Off : inView ? ShadowCastingMode.On : ShadowCastingMode.ShadowsOnly;
                if (!inView)
                {
                    shadowOnly++;
                }

                Mesh mesh = o.MeshFor(tier);
                if (o.Filter.sharedMesh != mesh)
                {
                    o.Filter.sharedMesh = mesh;
                }

                Vec3d north = frame.NorthAt(place);
                _block.SetVector(GlobeShaderIds.PlaceUp, new Vector4((float)place.X, (float)place.Y, (float)place.Z, (float)baseHeight));
                _block.SetVector(GlobeShaderIds.PlaceNorth, new Vector4((float)north.X, (float)north.Y, (float)north.Z, o.GlowSeed));
                _block.SetVector(GlobeShaderIds.PlaceOrigin, new Vector4(o.transform.position.x, o.transform.position.y, o.transform.position.z, 0f));
                r.SetPropertyBlock(_block);
                r.forceRenderingOff = false;
                if (!inView)
                {
                    continue;
                }

                drawn++;
                if (mesh != null)
                {
                    tris += mesh.GetIndexCount(0) / 3 * (tier == 0 ? 2 : 1);
                }
            }

            Drawn = drawn;
            Triangles = tris;
            ShadowOnly = shadowOnly;
            StockPlaced = StandStock(lens, frame, atlas, viewDistance);
        }

        // Each stock object's transform to where the lens draws its origin, upright there; past
        // the view distance it is switched off. Unity culls and shadows it from its own bounds.
        private int StandStock(in GlobeLens lens, GlobeAnchorFrame frame, HeightAtlas atlas, double viewDistance)
        {
            double radius = lens.WalkedRadius;
            int placed = 0;
            foreach (GlobeStockPlaced s in _stock)
            {
                Vector3 p = s.AuthoredPosition;
                Vec3d place = frame.PlaceOf(p.x, p.z, radius);
                if (radius * GlobeGeodesy.Angle(lens.C, place) > viewDistance)
                {
                    s.Renderer.enabled = false;
                    continue;
                }

                var pose = new GlobeDrawnPose(lens, place, frame.NorthAt(place), atlas.GroundAt(place) + p.y);
                var rotation = Quaternion.LookRotation(ToVector(pose.North), ToVector(pose.Up));
                s.transform.SetPositionAndRotation(ToVector(pose.Position), rotation * s.AuthoredRotation);
                s.Renderer.enabled = true;
                placed++;
            }

            return placed;
        }

        private static Vector3 ToVector(Vec3d v) => new Vector3((float)v.X, (float)v.Y, (float)v.Z);

        /// <summary>Take every object off the screen (the scene is being let go).</summary>
        public void Hide()
        {
            foreach (GlobePlacedObject o in _objects)
            {
                if (o != null)
                {
                    o.Renderer.forceRenderingOff = true;
                }
            }

            foreach (GlobeStockPlaced s in _stock)
            {
                if (s != null)
                {
                    s.Renderer.enabled = false;
                }
            }

            Drawn = 0;
            Triangles = 0;
            ShadowOnly = 0;
            StockPlaced = 0;
        }

        private static int Choose(
            GlobePlacedObject o, Vec3d place, double baseHeight, in GlobeLens lens, in ViewFrustum frustum, double viewDistance,
            in GlobeShadowReach shadows, out bool inView)
        {
            inView = true;
            double radius = lens.WalkedRadius;
            double s = radius * GlobeGeodesy.Angle(lens.C, place);
            double r = o.FootprintMetres;
            if (s + r > viewDistance)
            {
                return GlobeTiers.None;
            }

            int tier = GlobeTiers.Choose(o.Bands, Math.Max(0.0, s - r));
            if (tier == GlobeTiers.None || !frustum.IsSet)
            {
                return tier;
            }

            LensPoint drawn = lens.Apply(place, baseHeight + 0.5 * o.HeightMetres);
            double bound = r + 0.5 * o.HeightMetres + CullSlack;
            if (frustum.IntersectsSphere(drawn.Unity, bound))
            {
                return tier;
            }

            inView = false;
            return shadows.Reaches(frustum, drawn.Unity, bound, o.HeightMetres, Math.Max(0.0, s - r)) ? tier : GlobeTiers.None;
        }
    }
}
