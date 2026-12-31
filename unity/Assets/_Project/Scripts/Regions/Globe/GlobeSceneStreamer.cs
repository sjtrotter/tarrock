using System;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// When to have an authored scene loaded (technical.md §The world in layers, the loader:
    /// "loads ahead ... and unloads with a margin, so turning on the spot never thrashes"):
    /// wanted once the walker comes within the load distance, let go only past the larger
    /// unload distance. Plain C#.
    /// </summary>
    public sealed class GlobeSceneStreamer
    {
        public GlobeSceneStreamer(double loadMetres, double unloadMetres)
        {
            if (!(loadMetres > 0.0) || !(unloadMetres > loadMetres))
            {
                throw new ArgumentOutOfRangeException(nameof(unloadMetres), "The unload distance must be greater than the load distance");
            }

            LoadMetres = loadMetres;
            UnloadMetres = unloadMetres;
        }

        public double LoadMetres { get; }
        public double UnloadMetres { get; }

        /// <summary>Whether the scene is wanted after the last update.</summary>
        public bool Wanted { get; private set; }

        /// <summary>Times the wish changed (a load or an unload asked for).</summary>
        public int Changes { get; private set; }

        /// <summary>Update with the walker's ground distance from the scene's anchor; returns <see cref="Wanted"/>.</summary>
        public bool Update(double distanceMetres)
        {
            bool want = Wanted ? distanceMetres <= UnloadMetres : distanceMetres <= LoadMetres;
            if (want != Wanted)
            {
                Wanted = want;
                Changes++;
            }

            return Wanted;
        }
    }
}
