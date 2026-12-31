using System;
using System.Diagnostics;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// One walked globe: its radius, its generated ground and the atlas and node bounds built
    /// from it. Built once per radius at load (as the bench builds each of its globes), so
    /// switching R_w at run time is a swap of references, not a rebuild.
    /// </summary>
    public sealed class GlobeWorld
    {
        private GlobeWorld(GlobeTerrainField field, HeightAtlas atlas, AtlasBounds bounds, double buildMilliseconds)
        {
            Field = field;
            Atlas = atlas;
            Bounds = bounds;
            Selector = new CdlodSelector(atlas, bounds);
            BuildMilliseconds = buildMilliseconds;
        }

        public double Radius => Field.Radius;
        public GlobeTerrainField Field { get; }
        public HeightAtlas Atlas { get; }
        public AtlasBounds Bounds { get; }
        public CdlodSelector Selector { get; }

        /// <summary>Wall-clock time spent generating the atlas and its bounds.</summary>
        public double BuildMilliseconds { get; }

        public static GlobeWorld Build(int seed, double radius, int texelsPerFace) => Build(seed, radius, texelsPerFace, null);

        /// <summary>Build a walked globe with the road slice's plan cut into its ground (null: the plain ground).</summary>
        public static GlobeWorld Build(int seed, double radius, int texelsPerFace, GlobeRoute route)
        {
            if (!(radius > 0.0))
            {
                throw new ArgumentOutOfRangeException(nameof(radius));
            }

            var clock = Stopwatch.StartNew();
            var field = new GlobeTerrainField(seed, radius, route);
            HeightAtlas atlas = HeightAtlas.Generate(field, texelsPerFace);
            var bounds = new AtlasBounds(atlas);
            return new GlobeWorld(field, atlas, bounds, clock.Elapsed.TotalMilliseconds);
        }
    }
}
