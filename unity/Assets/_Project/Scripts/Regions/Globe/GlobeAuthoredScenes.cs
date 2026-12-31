using System;
using System.Collections.Generic;
using Tarrock.Sky;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The loader's authored-scene ring for the prototype (technical.md §The world in layers,
    /// "region scenes hold the authored ground, and tiles cover the world across them"): each
    /// indexed scene is loaded additively when the walker comes within its load distance and
    /// let go past its larger unload distance (<see cref="GlobeSceneStreamer"/>); while loaded,
    /// its anchor stands its objects through the lens each frame and its yards are painted.
    /// </summary>
    public sealed class GlobeAuthoredScenes
    {
        private readonly Entry[] _entries;
        private readonly List<GlobeYard> _yards = new List<GlobeYard>();
        private readonly GlobeGroundPaint _paint;
        private double _yardRadius = -1.0;
        private bool _yardsDirty;

        public GlobeAuthoredScenes(GlobeAuthoredPlace[] places, GlobeGroundPaint paint)
        {
            _paint = paint;
            places = places ?? Array.Empty<GlobeAuthoredPlace>();
            _entries = new Entry[places.Length];
            for (int i = 0; i < places.Length; i++)
            {
                _entries[i] = new Entry(places[i]);
            }
        }

        public int Count => _entries.Length;

        public int Loaded { get; private set; }

        public bool Busy { get; private set; }

        public int ObjectsDrawn { get; private set; }

        public long Triangles { get; private set; }

        /// <summary>Loads and unloads asked for since start.</summary>
        public int Transitions { get; private set; }

        public bool IsLoaded(int index) => _entries[index].Anchor != null;

        public string SceneName(int index) => _entries[index].Place.SceneName;

        /// <summary>Distance from the walker to scene <paramref name="index"/>'s anchor on the last update, metres.</summary>
        public double DistanceTo(int index) => _entries[index].Distance;

        /// <summary>Lens-shader objects drawn into the shadow map only, on the last update.</summary>
        public int ShadowOnly { get; private set; }

        /// <summary>Stock-material objects stood on the last update.</summary>
        public int StockPlaced { get; private set; }

        /// <summary>The loaded anchor of scene <paramref name="index"/>, or null.</summary>
        public GlobeAnchor AnchorOf(int index) => _entries[index].Anchor;

        public void Update(Vec3d walker, in GlobeLens lens, in ViewFrustum frustum, HeightAtlas atlas, double viewDistance) =>
            Update(walker, lens, frustum, atlas, viewDistance, default);

        /// <summary>The loaded scenes' lit-window buildings on a walked globe of <paramref name="radius"/> (cleared first).</summary>
        public void Windows(double radius, HeightAtlas atlas, List<GlobeWindowSite> into)
        {
            into.Clear();
            foreach (Entry e in _entries)
            {
                if (e.State == State.Loaded && e.Anchor != null)
                {
                    e.Anchor.Windows(radius, atlas, into);
                }
            }
        }

        /// <summary>The loaded scenes' fires on a walked globe of <paramref name="radius"/> (cleared first).</summary>
        public void Fires(double radius, HeightAtlas atlas, List<GlobeFireSite> into)
        {
            into.Clear();
            foreach (Entry e in _entries)
            {
                if (e.State == State.Loaded && e.Anchor != null)
                {
                    e.Anchor.Fires(radius, atlas, into);
                }
            }
        }

        public void Update(Vec3d walker, in GlobeLens lens, in ViewFrustum frustum, HeightAtlas atlas, double viewDistance, in GlobeShadowReach shadows)
        {
            int shadowOnly = 0, stock = 0;
            double radius = lens.WalkedRadius;
            int loaded = 0, drawn = 0;
            long tris = 0;
            bool busy = false;
            for (int i = 0; i < _entries.Length; i++)
            {
                Entry e = _entries[i];
                e.Distance = radius * GlobeGeodesy.Angle(walker, e.Frame.Place);
                bool want = e.Streamer.Update(e.Distance);
                if (want && e.State == State.Unloaded)
                {
                    e.Operation = SceneManager.LoadSceneAsync(e.Place.SceneName, LoadSceneMode.Additive);
                    e.State = State.Loading;
                    Transitions++;
                }
                else if (e.State == State.Loading && e.Operation != null && e.Operation.isDone)
                {
                    e.Anchor = FindAnchor(e.Place.SceneName);
                    e.Anchor?.Collect();
                    e.State = State.Loaded;
                    _yardsDirty = true;
                }

                if (!want && e.State == State.Loaded)
                {
                    e.Anchor?.Hide();
                    e.Anchor = null;
                    e.Operation = SceneManager.UnloadSceneAsync(e.Place.SceneName);
                    e.State = State.Unloading;
                    Transitions++;
                    _yardsDirty = true;
                }
                else if (e.State == State.Unloading && (e.Operation == null || e.Operation.isDone))
                {
                    e.State = State.Unloaded;
                    e.Operation = null;
                }

                if (e.State == State.Loaded && e.Anchor != null)
                {
                    e.Anchor.Draw(lens, frustum, atlas, viewDistance, shadows);
                    drawn += e.Anchor.Drawn;
                    shadowOnly += e.Anchor.ShadowOnly;
                    stock += e.Anchor.StockPlaced;
                    tris += e.Anchor.Triangles;
                    loaded++;
                }

                busy |= e.State == State.Loading || e.State == State.Unloading;
            }

            if (_yardsDirty || radius != _yardRadius)
            {
                _yards.Clear();
                foreach (Entry e in _entries)
                {
                    if (e.State == State.Loaded && e.Anchor != null)
                    {
                        e.Anchor.Yards(radius, _yards);
                    }
                }

                _paint?.SetYards(_yards);
                _yardRadius = radius;
                _yardsDirty = false;
            }

            Loaded = loaded;
            ShadowOnly = shadowOnly;
            StockPlaced = stock;
            Busy = busy;
            ObjectsDrawn = drawn;
            Triangles = tris;
        }

        private static GlobeAnchor FindAnchor(string sceneName)
        {
            Scene scene = SceneManager.GetSceneByName(sceneName);
            if (!scene.IsValid() || !scene.isLoaded)
            {
                return null;
            }

            foreach (GameObject root in scene.GetRootGameObjects())
            {
                var anchor = root.GetComponentInChildren<GlobeAnchor>(true);
                if (anchor != null)
                {
                    return anchor;
                }
            }

            return null;
        }

        private enum State
        {
            Unloaded,
            Loading,
            Loaded,
            Unloading
        }

        private sealed class Entry
        {
            public Entry(GlobeAuthoredPlace place)
            {
                Place = place;
                Frame = new GlobeAnchorFrame(place.LatitudeDegrees, place.LongitudeDegrees);
                Streamer = new GlobeSceneStreamer(place.LoadMetres, place.UnloadMetres);
            }

            public GlobeAuthoredPlace Place { get; }
            public GlobeAnchorFrame Frame { get; }
            public GlobeSceneStreamer Streamer { get; }
            public State State { get; set; }
            public AsyncOperation Operation { get; set; }
            public GlobeAnchor Anchor { get; set; }
            public double Distance { get; set; }
        }
    }
}
