using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// One placed thing of the generated layout: which model, where (a unit vector, the same
    /// on every radius), which way its forward (+Z) faces, its uniform scale, a colour tint,
    /// how far its origin is let into the ground, and the cluster whose tier it draws in.
    /// </summary>
    public readonly struct GlobePlacement
    {
        public GlobePlacement(GlobeAsset asset, Vec3d place, Vec3d forward, float scale, float tintR, float tintG, float tintB, float sink, int cluster, bool afloat)
            : this(asset, place, forward, scale, tintR, tintG, tintB, sink, cluster, 0, afloat)
        {
        }

        public GlobePlacement(GlobeAsset asset, Vec3d place, Vec3d forward, float scale, float tintR, float tintG, float tintB, float sink, int cluster, int block, bool afloat)
        {
            Block = block;
            Asset = asset;
            Place = place.Normalized();
            Forward = GlobeGeodesy.Tangentize(forward, Place);
            Scale = scale;
            TintR = tintR;
            TintG = tintG;
            TintB = tintB;
            Sink = sink;
            Cluster = cluster;
            Afloat = afloat;
        }

        public GlobeAsset Asset { get; }
        public Vec3d Place { get; }
        public Vec3d Forward { get; }
        public float Scale { get; }
        public float TintR { get; }
        public float TintG { get; }
        public float TintB { get; }

        /// <summary>Metres the origin stands below the ground (rocks are let in; most things 0).</summary>
        public float Sink { get; }

        public int Cluster { get; }

        /// <summary>The block of the cluster it belongs to (<see cref="GlobeCluster.Blocks"/>).</summary>
        public int Block { get; }

        /// <summary>Stands on the sea's surface (the boat), not on the ground.</summary>
        public bool Afloat { get; }

        public GlobePlacement WithCluster(int cluster, int block) =>
            new GlobePlacement(Asset, Place, Forward, Scale, TintR, TintG, TintB, Sink, cluster, block, Afloat);
    }
}
