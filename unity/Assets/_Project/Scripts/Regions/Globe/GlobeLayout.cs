using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The generated layout of the road slice (bench buildProps and buildTrees): the inn,
    /// stable and well, the Card House, the shrine, the village, the distance posts, the rocks,
    /// the boat, and the woods in 300 m cells. Plain data from the seed, the route and the
    /// reference globe's ground: every rule is decided by angle on the reference globe and by
    /// hashes of the seed and the place (technical.md §The world in layers, "Deterministic"), so
    /// the same seed gives the same layout, and it is the same on every walked radius; only the
    /// base heights are read from each radius's own atlas (<see cref="Instances"/>).
    /// </summary>
    public sealed class GlobeLayout
    {
        /// <summary>Tree cell size, reference metres (the bench's 300 m cells).</summary>
        public const double CellMetres = 300.0;

        /// <summary>Each wood cell is split into this many blocks a side for choosing tiers (100 m blocks).</summary>
        public const int BlocksPerCellSide = 3;

        /// <summary>How far from the road the woods reach, reference metres.</summary>
        public const double WoodsReachMetres = 1300.0;

        /// <summary>Spacing of the jittered grid trees are drawn from, reference metres.</summary>
        public const double TreeGridMetres = 9.0;

        /// <summary>Half the road's width, reference metres (the road is 4 m wide).</summary>
        public const double RoadHalfWidth = 2.0;

        private const double R = GlobeTerrainField.ReferenceRadius;

        private readonly GlobePlacement[] _placements;
        private readonly GlobeCluster[] _clusters;

        private GlobeLayout(GlobePlacement[] placements, GlobeCluster[] clusters, Reserved reserved)
        {
            _placements = placements;
            _clusters = clusters;
            ReservedDiscs = reserved.Discs.ToArray();
        }

        public IReadOnlyList<GlobePlacement> Placements => _placements;

        public IReadOnlyList<GlobeCluster> Clusters => _clusters;

        /// <summary>The ground kept clear for buildings and sites: (place, angle) pairs, for checks.</summary>
        public IReadOnlyList<KeyValuePair<Vec3d, double>> ReservedDiscs { get; }

        public int CountOf(GlobeAsset asset)
        {
            int n = 0;
            foreach (GlobePlacement p in _placements)
            {
                if (p.Asset == asset)
                {
                    n++;
                }
            }

            return n;
        }

        /// <summary>The middle of the village's square: just past the road's end.</summary>
        public static Vec3d VillageSquare(GlobeRoute route)
        {
            GlobeSite village = route.Site(GlobeSiteKind.Village);
            return GlobeGeodesy.Step(village.Place, village.Facing, 26.0 / R).Normalized();
        }

        /// <summary>The height of placement <paramref name="index"/>'s origin above the walked sphere on <paramref name="atlas"/>'s globe.</summary>
        public double BaseHeight(int index, HeightAtlas atlas)
        {
            GlobePlacement p = _placements[index];
            return p.Afloat ? 0.0 : atlas.HeightAt(p.Place) - p.Sink;
        }

        /// <summary>The instances for one walked globe: the layout's places, with base heights from its atlas.</summary>
        public GlobeInstance[] Instances(HeightAtlas atlas)
        {
            var result = new GlobeInstance[_placements.Length];
            for (int i = 0; i < _placements.Length; i++)
            {
                GlobePlacement p = _placements[i];
                result[i] = new GlobeInstance
                {
                    UpX = (float)p.Place.X,
                    UpY = (float)p.Place.Y,
                    UpZ = (float)p.Place.Z,
                    BaseHeight = (float)BaseHeight(i, atlas),
                    ForwardX = (float)p.Forward.X,
                    ForwardY = (float)p.Forward.Y,
                    ForwardZ = (float)p.Forward.Z,
                    Scale = p.Scale,
                    TintR = p.TintR,
                    TintG = p.TintG,
                    TintB = p.TintB,
                    Seed = (float)GlobeFire.Seed(GlobeFire.LayoutSalt, i),
                };
            }

            return result;
        }

        /// <summary>The layout's buildings with lit windows on one walked globe, each one far point (GlobeFarLight), seeded as its instance is.</summary>
        public GlobeWindowSite[] WindowSites(HeightAtlas atlas)
        {
            var sites = new List<GlobeWindowSite>();
            for (int i = 0; i < _placements.Length; i++)
            {
                double candela = GlobeFarLight.BuildingCandela(_placements[i].Asset);
                if (candela > 0.0)
                {
                    sites.Add(new GlobeWindowSite(_placements[i].Place, BaseHeight(i, atlas) + GlobeWindowSite.WindowHeight, candela, GlobeFire.Seed(GlobeFire.LayoutSalt, i)));
                }
            }

            return sites.ToArray();
        }

        /// <summary>
        /// The layout's fires on one walked globe: one for each light fixture, at its flame
        /// point (<paramref name="flamePoint"/>, model frame), seeded as its instance is.
        /// </summary>
        public GlobeFireSite[] FireSites(HeightAtlas atlas, Func<GlobeAsset, Vec3d> flamePoint, double radius)
        {
            var sites = new List<GlobeFireSite>();
            for (int i = 0; i < _placements.Length; i++)
            {
                GlobePlacement p = _placements[i];
                if (!GlobeAssetInfo.IsLightProp(p.Asset))
                {
                    continue;
                }

                sites.Add(GlobeFireSite.Stood(p.Place, p.Forward, BaseHeight(i, atlas), p.Scale, flamePoint(p.Asset), radius,
                    GlobeAssetInfo.FireKind(p.Asset), GlobeFire.Seed(GlobeFire.LayoutSalt, i)));
            }

            return sites.ToArray();
        }

        /// <summary>Lay out the road slice on the reference globe's ground.</summary>
        public static GlobeLayout Build(GlobeRoute route, GlobeTerrainField field, HeightAtlas atlas)
        {
            if (route == null || field == null || atlas == null)
            {
                throw new ArgumentNullException(route == null ? nameof(route) : field == null ? nameof(field) : nameof(atlas));
            }

            var b = new Builder(route, field, atlas);
            b.Stops();
            b.Posts();
            b.RoadsideRocks();
            b.Woods();
            return b.Finish();
        }

        private sealed class Reserved
        {
            public readonly List<KeyValuePair<Vec3d, double>> Discs = new List<KeyValuePair<Vec3d, double>>();

            public void Add(Vec3d place, double radiusMetres) => Discs.Add(new KeyValuePair<Vec3d, double>(place, radiusMetres / R));

            public bool Hits(Vec3d place, double radiusMetres)
            {
                double r = radiusMetres / R;
                foreach (KeyValuePair<Vec3d, double> d in Discs)
                {
                    if (GlobeGeodesy.Angle(place, d.Key) < d.Value + r)
                    {
                        return true;
                    }
                }

                return false;
            }
        }

        private sealed class Builder
        {
            private const double GridTurn = 0.47; // radians: the woods' candidate grid, turned off north
            private static readonly double GridCos = Math.Cos(GridTurn);
            private static readonly double GridSin = Math.Sin(GridTurn);

            // Where a wall torch hangs: metres to the door's right of the building's middle, and up.
            private const double DoorSide = 0.8;
            private const double WallTorchHeight = 1.4;

            // Buildings keep half again their footprint clear, so they stay clear on the
            // smaller walked globe too, where the same angles are two thirds the metres.
            private const double Margin = 1.5;

            private readonly GlobeRoute _route;
            private readonly GlobeTerrainField _field;
            private readonly HeightAtlas _atlas;
            private readonly int _seed;
            private readonly List<GlobePlacement> _items = new List<GlobePlacement>();
            private readonly List<GlobeCluster> _clusters = new List<GlobeCluster>();
            private readonly Reserved _reserved = new Reserved();   // sites' clearings and buildings: nothing grows here
            private readonly Reserved _footprints = new Reserved(); // buildings only: other buildings keep off
            private readonly Vec3d _origin;
            private readonly Vec3d _east;
            private readonly Vec3d _north;

            public Builder(GlobeRoute route, GlobeTerrainField field, HeightAtlas atlas)
            {
                _route = route;
                _field = field;
                _atlas = atlas;
                _seed = route.Seed;
                _origin = route.Road.Centre;
                _east = GlobeGeodesy.EastAt(_origin);
                _north = GlobeGeodesy.NorthAt(_origin);
                foreach (GlobeSite s in route.Sites)
                {
                    _reserved.Add(s.Place, s.Clear * R);
                }
            }

            public void Stops()
            {
                GlobePath road = _route.Road;

                // The inn: the inn facing the road, the stable along from it, the well in front.
                GlobeSite inn = _route.Site(GlobeSiteKind.Inn);
                int c = Cluster(inn.Place, GlobeBandSet.Buildings);
                Vec3d toRoad = inn.Facing;
                Vec3d along = GlobeGeodesy.RightOf(inn.Place, toRoad);
                Building(GlobeAsset.Inn, inn.Place, -toRoad, c);
                WallTorch(inn.Place, -toRoad, GlobeAsset.Inn, c);
                Vec3d stable = Local(inn.Place, toRoad, -1.5, along, 17.0);
                Building(GlobeAsset.Stable, stable, GlobeGeodesy.Tangentize(-toRoad, stable), c);
                Fixture(GlobeAsset.TorchPost, Local(stable, toRoad, 3.6, along, 4.6), toRoad, c);
                Vec3d well = Local(inn.Place, toRoad, 10.5, along, -9.0);
                Building(GlobeAsset.Well, well, GlobeGeodesy.Tangentize(along, well), c);

                // The inn's yard is its settlement's middle: a brazier before the door.
                Fixture(GlobeAsset.Brazier, Local(inn.Place, toRoad, 8.5, along, 3.5), toRoad, c);

                // The Card House: its passage runs along the footpath.
                GlobeSite card = _route.Site(GlobeSiteKind.CardHouse);
                int cardCluster = Cluster(card.Place, GlobeBandSet.Landmark);
                Building(GlobeAsset.CardHouse, card.Place, card.Facing, cardCluster);
                Fixture(GlobeAsset.TorchPost, Local(card.Place, card.Facing, -4.8, GlobeGeodesy.RightOf(card.Place, card.Facing), 3.1), -card.Facing, cardCluster);

                // The shrine, facing the road.
                GlobeSite shrine = _route.Site(GlobeSiteKind.Shrine);
                int shrineCluster = Cluster(shrine.Place, GlobeBandSet.Small);
                Building(GlobeAsset.Shrine, shrine.Place, -shrine.Facing, shrineCluster);
                Fixture(GlobeAsset.LanternPost, Local(shrine.Place, shrine.Facing, 2.4, GlobeGeodesy.RightOf(shrine.Place, shrine.Facing), -1.9), shrine.Facing, shrineCluster);

                // The village: cottages along the road's last stretch, facing it, then round a
                // small square past the road's end with the well in the middle.
                GlobeSite village = _route.Site(GlobeSiteKind.Village);
                int vc = Cluster(village.Place, GlobeBandSet.Buildings);
                Vec3d fwd = village.Facing;
                Vec3d square = VillageSquare(_route);
                int squareCluster = Cluster(square, GlobeBandSet.Small);
                Building(GlobeAsset.Well, square, GlobeGeodesy.Tangentize(fwd, square), squareCluster);

                // The village's middle: a campfire on its square, beside the well.
                Fixture(GlobeAsset.Campfire, Local(square, fwd, 5.5, GlobeGeodesy.RightOf(square, fwd), 1.5), fwd, squareCluster);
                _reserved.Add(square, 15.0);
                _footprints.Add(square, 12.0);
                int slot = 0;
                for (double back = 30.0; back <= 230.0; back += 25.0)
                {
                    for (int side = -1; side <= 1; side += 2)
                    {
                        double h0 = Hash(slot++, 11);
                        if (h0 < 0.18)
                        {
                            continue;
                        }

                        double u = road.Length - (back + 6.0 * (Hash(slot, 12) - 0.5)) / R;
                        double lat = side * (17.0 + 9.0 * Hash(slot, 13)) / R;
                        Vec3d place = road.Offset(u, lat);
                        Vec3d facing = GlobeGeodesy.Towards(place, road.PointAt(u));
                        TryCottage(place, facing, vc, slot);
                    }
                }

                for (int k = 0; k < 6; k++)
                {
                    double bearing = (-95.0 + k * 38.0 + 10.0 * (Hash(k, 14) - 0.5)) * GlobeGeodesy.Degrees;
                    Vec3d dir = GlobeGeodesy.Tangentize(fwd.RotateAbout(square, -bearing), square);
                    Vec3d place = GlobeGeodesy.Step(square, dir, (28.0 + 6.0 * Hash(k, 15)) / R).Normalized();
                    TryCottage(place, GlobeGeodesy.Towards(place, square), vc, 100 + k);
                }

                // The boat, afloat offshore behind the spawn, its hull along the shore.
                int bc = Cluster(_route.BoatPlace, GlobeBandSet.Buildings);
                Vec3d toLand = GlobeGeodesy.RightOf(_route.BoatPlace, _route.BoatHeading);
                Add(new GlobePlacement(GlobeAsset.Boat, _route.BoatPlace, -toLand, 1f, 1f, 1f, 1f, 0f, bc, true));

                // A lone oak and a crag on the lookout.
                GlobeSite look = _route.Site(GlobeSiteKind.Lookout);
                int lc = Cluster(look.Place, GlobeBandSet.Trees);
                Vec3d oak = GlobeGeodesy.Step(look.Place, look.Facing, -9.0 / R).Normalized();
                Add(new GlobePlacement(GlobeAsset.TreeBroadleaf, oak, GlobeGeodesy.NorthAt(oak), 1.25f, 1f, 1f, 1f, 0f, lc, false));
                Vec3d crag = GlobeGeodesy.Step(look.Place, GlobeGeodesy.RightOf(look.Place, look.Facing), 6.0 / R).Normalized();
                Add(new GlobePlacement(GlobeAsset.RockC, crag, look.Facing, 1.3f, 1f, 1f, 1f, 0.3f, lc, false));
            }

            public void Posts()
            {
                GlobePath road = _route.Road;
                double total = road.Length * R;
                for (double m = 1000.0; m < total - 150.0; m += 1000.0)
                {
                    double u = m / R;
                    Vec3d place = road.Offset(u, 3.4 / R);
                    Vec3d t = road.TangentAt(u);
                    Add(new GlobePlacement(GlobeAsset.DistancePost, place, -t, 1f, 1f, 1f, 1f, 0f, Cluster(place, GlobeBandSet.Posts), false));
                }
            }

            public void RoadsideRocks()
            {
                GlobePath road = _route.Road;
                var cells = new Dictionary<long, int>();
                for (int i = 2; i < road.Count - 2; i++)
                {
                    double h = Hash(i, 21);
                    if (h > 0.3)
                    {
                        continue;
                    }

                    double u = road.AlongAt(i) + 20.0 * Hash(i, 22) / R;
                    int side = Hash(i, 23) < 0.5 ? -1 : 1;
                    double pick = Hash(i, 24);
                    GlobeAsset asset = pick < 0.55 ? GlobeAsset.RockA : pick < 0.92 ? GlobeAsset.RockB : GlobeAsset.RockC;
                    double lat = side * ((asset == GlobeAsset.RockC ? 9.0 : 4.2) + 6.0 * Hash(i, 25)) / R;
                    Vec3d place = road.Offset(u, lat);
                    if (_reserved.Hits(place, GlobeAssetInfo.Footprint(asset)) || !Dry(place, 40.0))
                    {
                        continue;
                    }

                    Vec3d fwd = GlobeGeodesy.BearingVector(place, 2.0 * Math.PI * Hash(i, 26));
                    float scale = (float)(0.8 + 0.5 * Hash(i, 27));
                    float sink = (float)(GlobeAssetInfo.Height(asset) * scale * 0.2 * Hash(i, 28));
                    float grey = (float)(0.92 + 0.14 * Hash(i, 29));
                    int rc = CellCluster(cells, place, GlobeBandSet.Rocks, false, out int rb);
                    Add(new GlobePlacement(asset, place, fwd, scale, grey, grey, grey * 0.98f, sink, rc, rb, false));
                }
            }

            public void Woods()
            {
                // Candidates on a jittered grid in the plane tangent at the road's middle, the
                // grid turned off the compass so no row lines up with the road or the meridians.
                double minX = double.MaxValue, maxX = double.MinValue, minY = double.MaxValue, maxY = double.MinValue;
                GlobePath road = _route.Road;
                for (int i = 0; i < road.Count; i++)
                {
                    LocalXY(road[i], out double x0, out double y0);
                    double x = x0 * GridCos + y0 * GridSin, y = -x0 * GridSin + y0 * GridCos;
                    minX = Math.Min(minX, x);
                    maxX = Math.Max(maxX, x);
                    minY = Math.Min(minY, y);
                    maxY = Math.Max(maxY, y);
                }

                minX -= WoodsReachMetres;
                minY -= WoodsReachMetres;
                maxX += WoodsReachMetres;
                maxY += WoodsReachMetres;
                int nx = (int)Math.Ceiling((maxX - minX) / TreeGridMetres);
                int ny = (int)Math.Ceiling((maxY - minY) / TreeGridMetres);
                int ix0 = (int)Math.Floor(minX / TreeGridMetres), iy0 = (int)Math.Floor(minY / TreeGridMetres);
                var rows = new List<GlobePlacement>[ny];
                Parallel.For(0, ny, j =>
                {
                    var row = new List<GlobePlacement>();
                    for (int i = 0; i < nx; i++)
                    {
                        Tree(ix0 + i, iy0 + j, row);
                    }

                    rows[j] = row;
                });

                var cells = new Dictionary<long, int>();
                foreach (List<GlobePlacement> row in rows)
                {
                    foreach (GlobePlacement p in row)
                    {
                        int c = CellCluster(cells, p.Place, GlobeBandSet.Trees, true, out int block);
                        Add(p.WithCluster(c, block));
                    }
                }
            }

            /// <summary>One grid candidate: a tree, a bush, a crag or nothing, by the seeded rule.</summary>
            private void Tree(int gi, int gj, List<GlobePlacement> row)
            {
                double gx = (gi + Hash3(gi, gj, 31)) * TreeGridMetres;
                double gy = (gj + Hash3(gi, gj, 32)) * TreeGridMetres;
                Vec3d d = FromLocal(gx * GridCos - gy * GridSin, gx * GridSin + gy * GridCos);
                double toRoad = R * _route.Road.DistanceTo(d);
                if (toRoad > WoodsReachMetres)
                {
                    return;
                }

                // Woods in patches, open meadows between: a low-frequency mask, thinning at the edges.
                double k = R / 620.0;
                double mask = GlobeNoise.Fbm(d.X * k + 41.0, d.Y * k - 7.0, d.Z * k + 13.0, 4, _seed + 101);
                // The woods thin out from the road's country to nothing at the reach, never at a line.
                double fade = GlobeNoise.SmoothStep(WoodsReachMetres, 0.45 * WoodsReachMetres, toRoad);
                // Within a wood, clumps and small glades.
                double kg = R / 38.0;
                double clump = 0.3 + 0.8 * GlobeNoise.SmoothStep(0.28, 0.68, GlobeNoise.Noise3(d.X * kg + 3.3, d.Y * kg - 1.7, d.Z * kg + 8.1, _seed + 307));
                double core = GlobeNoise.SmoothStep(0.5, 0.6, mask) * fade * Math.Min(1.0, clump);
                double edge = GlobeNoise.SmoothStep(0.44, 0.52, mask) * fade - core;
                double roll = Hash3(gi, gj, 33);
                GlobeAsset asset;
                if (roll < core * 0.86)
                {
                    double kc = R / 900.0;
                    double conifers = GlobeNoise.SmoothStep(0.42, 0.62, GlobeNoise.Fbm(d.X * kc - 3.0, d.Y * kc + 17.0, d.Z * kc + 5.0, 3, _seed + 211));
                    double s = Hash3(gi, gj, 34);
                    asset = s < 0.05 ? GlobeAsset.Bush : s < 0.05 + 0.95 * conifers ? GlobeAsset.TreeConifer : Hash3(gi, gj, 35) < 0.3 ? GlobeAsset.TreeBroadleafB : GlobeAsset.TreeBroadleaf;
                }
                else if (roll < core * 0.86 + edge * 0.4)
                {
                    double s = Hash3(gi, gj, 34);
                    asset = s < 0.45 ? GlobeAsset.Bush : s < 0.8 ? GlobeAsset.TreeBroadleafB : GlobeAsset.TreeBroadleaf;
                }
                else if (roll > 1.0 - 0.0035 * fade)
                {
                    asset = Hash3(gi, gj, 36) < 0.6 ? GlobeAsset.TreeBroadleaf : GlobeAsset.Bush; // lone trees in the meadows
                }
                else if (roll < 0.0012 + core * 0.0)
                {
                    asset = GlobeAsset.RockC;
                }
                else
                {
                    return;
                }

                double fp = GlobeAssetInfo.Footprint(asset);
                if (toRoad < RoadHalfWidth + 3.0 + 0.6 * fp || R * _route.Footpath.DistanceTo(d) < 2.5 + 0.6 * fp)
                {
                    return;
                }

                if (!Dry(d, 90.0) || _reserved.Hits(d, 0.6 * fp))
                {
                    return;
                }

                AtlasSample at = _atlas.Sample(d);
                if (at.Height < 3.5 || at.Height > 480.0 || Vec3d.Dot(at.Normal, d) < 0.94)
                {
                    return;
                }

                Vec3d fwd = GlobeGeodesy.BearingVector(d, 2.0 * Math.PI * Hash3(gi, gj, 37));
                float scale = (float)(0.8 + 0.5 * Hash3(gi, gj, 38));
                float tr = (float)(0.9 + 0.2 * Hash3(gi, gj, 39));
                float tg = (float)(0.9 + 0.2 * Hash3(gi, gj, 40));
                float tb = (float)(0.88 + 0.18 * Hash3(gi, gj, 41));
                float sink = GlobeAssetInfo.IsRock(asset) ? (float)(GlobeAssetInfo.Height(asset) * scale * 0.2 * Hash3(gi, gj, 42)) : 0f;
                row.Add(new GlobePlacement(asset, d, fwd, scale, tr, tg, tb, sink, -1, false));
            }

            public GlobeLayout Finish()
            {
                // Sort by cluster, block, then asset, so each block's run per asset is contiguous.
                var order = new int[_items.Count];
                for (int i = 0; i < order.Length; i++)
                {
                    order[i] = i;
                }

                Array.Sort(order, (a, b2) =>
                {
                    GlobePlacement pa = _items[a], pb = _items[b2];
                    int c = pa.Cluster.CompareTo(pb.Cluster);
                    if (c != 0)
                    {
                        return c;
                    }

                    c = pa.Block.CompareTo(pb.Block);
                    if (c != 0)
                    {
                        return c;
                    }

                    c = ((int)pa.Asset).CompareTo((int)pb.Asset);
                    return c != 0 ? c : a.CompareTo(b2);
                });

                var placements = new GlobePlacement[order.Length];
                for (int i = 0; i < order.Length; i++)
                {
                    placements[i] = _items[order[i]];
                }

                for (int i = 0; i < placements.Length; i++)
                {
                    GlobePlacement p = placements[i];
                    GlobeCluster c = _clusters[p.Cluster];
                    GlobeBlock blk = c.Blocks[p.Block];
                    int a = (int)p.Asset;
                    if (blk.Count[a] == 0)
                    {
                        blk.Start[a] = i;
                    }

                    blk.Count[a]++;
                    blk.Total++;
                    c.Total++;
                }

                foreach (GlobeCluster c in _clusters)
                {
                    Vec3d all = Vec3d.Zero;
                    foreach (GlobeBlock blk in c.Blocks)
                    {
                        Vec3d sum = Vec3d.Zero;
                        Each(placements, blk, p => sum = sum + p.Place);
                        if (blk.Total == 0)
                        {
                            continue;
                        }

                        blk.Centre = sum.Normalized();
                        all = all + sum;
                        double radius = 0.0, height = 0.0;
                        Each(placements, blk, p =>
                        {
                            radius = Math.Max(radius, GlobeGeodesy.Angle(blk.Centre, p.Place) + GlobeAssetInfo.Footprint(p.Asset) * p.Scale / R);
                            height = Math.Max(height, GlobeAssetInfo.Height(p.Asset) * p.Scale);
                        });
                        blk.Radius = radius;
                        blk.Height = height;
                    }

                    c.Centre = all.Normalized();
                    double cr = 0.0;
                    foreach (GlobeBlock blk in c.Blocks)
                    {
                        if (blk.Total > 0)
                        {
                            cr = Math.Max(cr, GlobeGeodesy.Angle(c.Centre, blk.Centre) + blk.Radius);
                        }
                    }

                    c.Radius = cr;
                }

                return new GlobeLayout(placements, _clusters.ToArray(), _reserved);
            }

            private void TryCottage(Vec3d place, Vec3d toRoad, int cluster, int salt)
            {
                double fp = GlobeAssetInfo.Footprint(GlobeAsset.Cottage);
                if (_footprints.Hits(place, Margin * fp) || !Dry(place, 60.0) || R * _route.Road.DistanceTo(place) < RoadHalfWidth + Margin * fp)
                {
                    return;
                }

                // Turn a little off square, as cottages in a village are.
                Vec3d fwd = GlobeGeodesy.Tangentize((-toRoad).RotateAbout(place, (Hash(salt, 16) - 0.5) * 0.3), place);
                float t = (float)(0.94 + 0.12 * Hash(salt, 17));
                Add(new GlobePlacement(GlobeAsset.Cottage, place, fwd, 1f, t, t, t, 0f, cluster, false));
                WallTorch(place, fwd, GlobeAsset.Cottage, cluster);
                _reserved.Add(place, Margin * fp);
                _footprints.Add(place, Margin * fp);
            }

            private void Building(GlobeAsset asset, Vec3d place, Vec3d forward, int cluster)
            {
                Add(new GlobePlacement(asset, place, forward, 1f, 1f, 1f, 1f, 0f, cluster, false));
                _reserved.Add(place, Margin * GlobeAssetInfo.Footprint(asset));
                _footprints.Add(place, Margin * GlobeAssetInfo.Footprint(asset));
            }

            private void Add(GlobePlacement p) => _items.Add(p);

            // A light fixture standing on the ground, facing <forward>, drawn with its settlement.
            private void Fixture(GlobeAsset asset, Vec3d place, Vec3d forward, int cluster) =>
                Add(new GlobePlacement(asset, place, GlobeGeodesy.Tangentize(forward, place), 1f, 1f, 1f, 1f, 0f, cluster, false));

            // A wall torch beside a building's door (its front wall, the model's -Z), WallTorchHeight
            // up. The pack's wall torch reaches out from the wall along its own -Z (its FlamePoint
            // lies on -Z as imported; GlobeProtoGenerator checks), the side a building's door
            // faces: it is turned as the building is.
            private void WallTorch(Vec3d place, Vec3d forward, GlobeAsset building, int cluster)
            {
                Vec3d right = GlobeGeodesy.RightOf(place, forward);
                Vec3d at = Local(place, forward, -GlobeAssetInfo.FrontWall(building), right, DoorSide);
                Add(new GlobePlacement(GlobeAsset.WallTorch, at, GlobeGeodesy.Tangentize(forward, at), 1f, 1f, 1f, 1f, -(float)WallTorchHeight, cluster, false));
            }

            private int Cluster(Vec3d centre, GlobeBandSet bands)
            {
                var c = new GlobeCluster(centre, bands);
                c.AddBlock(centre);
                _clusters.Add(c);
                return _clusters.Count - 1;
            }

            /// <summary>The 300 m cell's cluster for a place, and its block (one of nine 100 m squares if <paramref name="split"/>).</summary>
            private int CellCluster(Dictionary<long, int> cells, Vec3d place, GlobeBandSet bands, bool split, out int block)
            {
                LocalXY(place, out double x, out double y);
                int cx = (int)Math.Floor(x / CellMetres), cy = (int)Math.Floor(y / CellMetres);
                long key = ((long)cx << 32) ^ (uint)cy;
                int sub = 0;
                if (split)
                {
                    double size = CellMetres / BlocksPerCellSide;
                    int sx = Math.Min(BlocksPerCellSide - 1, (int)Math.Floor((x - cx * CellMetres) / size));
                    int sy = Math.Min(BlocksPerCellSide - 1, (int)Math.Floor((y - cy * CellMetres) / size));
                    sub = sy * BlocksPerCellSide + sx;
                }

                if (!cells.TryGetValue(key, out int c))
                {
                    var cluster = new GlobeCluster(place, bands);
                    for (int i = 0; i < (split ? BlocksPerCellSide * BlocksPerCellSide : 1); i++)
                    {
                        cluster.AddBlock(place);
                    }

                    _clusters.Add(cluster);
                    c = _clusters.Count - 1;
                    cells[key] = c;
                }

                block = sub;
                return c;
            }

            private static void Each(GlobePlacement[] placements, GlobeBlock blk, Action<GlobePlacement> act)
            {
                for (int a = 0; a < GlobeAssetInfo.AssetCount; a++)
                {
                    for (int i = blk.Start[a]; i < blk.Start[a] + blk.Count[a]; i++)
                    {
                        act(placements[i]);
                    }
                }
            }

            private bool Dry(Vec3d d, double coastMetres) => _field.CoastMetres(d) >= coastMetres && _atlas.HeightAt(d) > 0.5;

            private static Vec3d Local(Vec3d p, Vec3d a, double ma, Vec3d b, double mb) =>
                (p + a * (ma / R) + b * (mb / R)).Normalized();

            private Vec3d FromLocal(double x, double y) => (_origin + _east * (x / R) + _north * (y / R)).Normalized();

            private void LocalXY(Vec3d d, out double x, out double y)
            {
                double w = Vec3d.Dot(d, _origin);
                x = R * Vec3d.Dot(d, _east) / w;
                y = R * Vec3d.Dot(d, _north) / w;
            }

            private double Hash(int i, int salt) => GlobeNoise.Hash3(i, salt, 7919, _seed);

            private double Hash3(int i, int j, int salt) => GlobeNoise.Hash3(i, j, salt * 7919 + 3, _seed);
        }
    }
}
