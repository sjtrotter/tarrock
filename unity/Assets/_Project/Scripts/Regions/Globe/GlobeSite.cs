using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A place the road slice reserves on the generated ground (the hamlet, the inn, the Card
    /// House, the shrine, the village, the lookout): where it is, how much ground it levels or
    /// raises, and how far round it nothing grows. Sizes are reference metres (at
    /// <see cref="GlobeTerrainField.ReferenceRadius"/>), held as angles so the site is the
    /// same on every walked radius (technical.md §The world in layers, "authored ground wins").
    /// </summary>
    public readonly struct GlobeSite
    {
        public GlobeSite(
            Vec3d place,
            Vec3d facing,
            double flatInnerMetres,
            double flatOuterMetres,
            double riseMetres,
            double riseRadiusMetres,
            double clearMetres)
        {
            Place = place.Normalized();
            Facing = GlobeGeodesy.Tangentize(facing, Place);
            FlatInner = flatInnerMetres / GlobeTerrainField.ReferenceRadius;
            FlatOuter = flatOuterMetres / GlobeTerrainField.ReferenceRadius;
            RiseMetres = riseMetres;
            RiseRadius = riseRadiusMetres / GlobeTerrainField.ReferenceRadius;
            Clear = clearMetres / GlobeTerrainField.ReferenceRadius;
        }

        public Vec3d Place { get; }

        /// <summary>The way the site faces (a unit tangent at <see cref="Place"/>).</summary>
        public Vec3d Facing { get; }

        /// <summary>Angle inside which the ground is levelled to the site's own height (0: not levelled).</summary>
        public double FlatInner { get; }

        /// <summary>Angle at which the levelling has faded out.</summary>
        public double FlatOuter { get; }

        /// <summary>A rise built under the site, metres (the Card House stands proud on its own rise).</summary>
        public double RiseMetres { get; }

        /// <summary>Angle at which the rise has faded to nothing.</summary>
        public double RiseRadius { get; }

        /// <summary>Angle inside which no tree, bush or scattered rock is placed.</summary>
        public double Clear { get; }
    }
}
