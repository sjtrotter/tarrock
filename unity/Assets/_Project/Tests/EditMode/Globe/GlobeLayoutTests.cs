namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// The road slice's generated layout: the same for a seed every time, the same places (by
    /// angle) on both walked radii, no tree on the road, in the sea or in a building, and
    /// every base on the atlas's ground.
    /// </summary>
    [TestFixture]
    public sealed class GlobeLayoutTests
    {
        private static readonly GlobeAsset[] Trees = { GlobeAsset.TreeBroadleaf, GlobeAsset.TreeBroadleafB, GlobeAsset.TreeConifer };

        [Test]
        public void Layout_IsDeterministicForASeed()
        {
            GlobeLayout a = GlobeLayoutFixture.Layout;
            GlobeRoute route = GlobeRoute.Plan(GlobeLayoutFixture.Seed);
            GlobeWorld world = GlobeWorld.Build(GlobeLayoutFixture.Seed, 12000.0, GlobeLayoutFixture.Texels, route);
            GlobeLayout b = GlobeLayout.Build(route, world.Field, world.Atlas);

            Assert.That(route.Road.Count, Is.EqualTo(GlobeLayoutFixture.Route.Road.Count), "road points");
            for (int i = 0; i < route.Road.Count; i++)
            {
                Assert.That(route.Road[i], Is.EqualTo(GlobeLayoutFixture.Route.Road[i]), "road point " + i);
            }

            Assert.That(b.Placements.Count, Is.EqualTo(a.Placements.Count), "placements");
            Assert.That(b.Clusters.Count, Is.EqualTo(a.Clusters.Count), "clusters");
            for (int i = 0; i < a.Placements.Count; i++)
            {
                GlobePlacement p = a.Placements[i], q = b.Placements[i];
                Assert.That(q.Asset, Is.EqualTo(p.Asset), "asset " + i);
                Assert.That(q.Place, Is.EqualTo(p.Place), "place " + i);
                Assert.That(q.Forward, Is.EqualTo(p.Forward), "forward " + i);
                Assert.That(q.Scale, Is.EqualTo(p.Scale), "scale " + i);
                Assert.That(q.Cluster, Is.EqualTo(p.Cluster), "cluster " + i);
            }

            Assert.That(a.CountOf(GlobeAsset.TreeBroadleaf) + a.CountOf(GlobeAsset.TreeConifer), Is.GreaterThan(1000), "there are woods");
            Assert.That(a.CountOf(GlobeAsset.Cottage), Is.GreaterThanOrEqualTo(5), "a village of several cottages");
            foreach (GlobeAsset one in new[] { GlobeAsset.Inn, GlobeAsset.Stable, GlobeAsset.CardHouse, GlobeAsset.Shrine, GlobeAsset.Boat })
            {
                Assert.That(a.CountOf(one), Is.EqualTo(1), one.ToString());
            }
        }

        [Test]
        public void Layout_IsTheSameInAngleOnBothRadii()
        {
            GlobeLayout layout = GlobeLayoutFixture.Layout;
            GlobeInstance[] main = layout.Instances(GlobeLayoutFixture.Main.Atlas);
            GlobeInstance[] small = layout.Instances(GlobeLayoutFixture.Small.Atlas);
            Assert.That(small.Length, Is.EqualTo(main.Length));
            for (int i = 0; i < main.Length; i++)
            {
                Assert.That(small[i].UpX, Is.EqualTo(main[i].UpX));
                Assert.That(small[i].UpY, Is.EqualTo(main[i].UpY));
                Assert.That(small[i].UpZ, Is.EqualTo(main[i].UpZ));
                Assert.That(small[i].ForwardX, Is.EqualTo(main[i].ForwardX));
                Assert.That(small[i].Scale, Is.EqualTo(main[i].Scale));
            }

            // The plan itself is angles: its sites do not depend on any radius.
            GlobeRoute route = GlobeLayoutFixture.Route;
            Assert.That(route.RoadMetres(12000.0) / route.RoadMetres(8000.0), Is.EqualTo(1.5).Within(1e-12));
        }

        [TestCase(12000.0)]
        [TestCase(8000.0)]
        public void NoTree_StandsOnTheRoad_InTheSea_OrInABuilding(double radius)
        {
            GlobeLayout layout = GlobeLayoutFixture.Layout;
            GlobeWorld world = radius > 10000.0 ? GlobeLayoutFixture.Main : GlobeLayoutFixture.Small;
            GlobeRoute route = GlobeLayoutFixture.Route;
            var buildings = new List<GlobePlacement>();
            foreach (GlobePlacement p in layout.Placements)
            {
                if (GlobeAssetInfo.IsBuilding(p.Asset))
                {
                    buildings.Add(p);
                }
            }

            int trees = 0;
            double nearestRoad = double.MaxValue, lowest = double.MaxValue, nearestBuilding = double.MaxValue;
            foreach (GlobePlacement p in layout.Placements)
            {
                if (Array.IndexOf(Trees, p.Asset) < 0)
                {
                    continue;
                }

                trees++;
                double toRoad = radius * route.Road.DistanceTo(p.Place) - GlobeGroundPaint.RoadHalfWidth;
                double toPath = radius * route.Footpath.DistanceTo(p.Place) - GlobeGroundPaint.FootpathHalfWidth;
                nearestRoad = Math.Min(nearestRoad, Math.Min(toRoad, toPath));
                lowest = Math.Min(lowest, world.Atlas.HeightAt(p.Place));
                foreach (GlobePlacement b in buildings)
                {
                    double gap = radius * GlobeGeodesy.Angle(p.Place, b.Place) - GlobeAssetInfo.Footprint(b.Asset);
                    nearestBuilding = Math.Min(nearestBuilding, gap);
                }

                // The authored hamlet's ground is kept clear by its site.
                GlobeSite hamlet = route.Site(GlobeSiteKind.Hamlet);
                Assert.That(GlobeGeodesy.Angle(p.Place, hamlet.Place), Is.GreaterThan(hamlet.Clear), "a tree in the hamlet");
            }

            Assert.That(trees, Is.GreaterThan(1000));
            Assert.That(nearestRoad, Is.GreaterThan(0.5), "metres from a tree's trunk to the edge of the road or footpath");
            Assert.That(lowest, Is.GreaterThan(0.0), "metres above the sea of the lowest tree");
            Assert.That(nearestBuilding, Is.GreaterThan(0.0), "metres from a tree to the nearest building's footprint");
        }

        [TestCase(12000.0)]
        [TestCase(8000.0)]
        public void EveryPlacedBase_SitsOnTheAtlasGround(double radius)
        {
            GlobeLayout layout = GlobeLayoutFixture.Layout;
            HeightAtlas atlas = (radius > 10000.0 ? GlobeLayoutFixture.Main : GlobeLayoutFixture.Small).Atlas;
            GlobeInstance[] instances = layout.Instances(atlas);
            double worst = 0.0;
            for (int i = 0; i < instances.Length; i++)
            {
                GlobePlacement p = layout.Placements[i];
                double ground = p.Afloat ? 0.0 : atlas.HeightAt(p.Place);
                double origin = instances[i].BaseHeight + p.Sink; // where the model's base was meant to stand
                worst = Math.Max(worst, Math.Abs(origin - ground));
                Assert.That(p.Sink, Is.LessThanOrEqualTo(0.21 * GlobeAssetInfo.Height(p.Asset) * p.Scale + 1e-6), "let in by at most a fifth of its height");
            }

            Assert.That(worst, Is.LessThan(0.05), "metres between a placed base and the atlas ground");
        }
    }
}
