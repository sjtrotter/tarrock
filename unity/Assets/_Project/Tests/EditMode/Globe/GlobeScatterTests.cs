namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// Detail tiers on the CPU: every tree in view is drawn in exactly one tier and none past
    /// the view distance, and lists are refilled only when a block drawing into them changes.
    /// </summary>
    [TestFixture]
    public sealed class GlobeScatterTests
    {
        private const double ViewDistance = 7200.0;

        [TestCase(0.1, 12000.0)]
        [TestCase(0.5, 12000.0)]
        [TestCase(0.9, 8000.0)]
        public void EveryTreeInView_IsDrawnInExactlyOneTier_AndNoneBeyondTheViewDistance(double alongFraction, double radius)
        {
            GlobeLayout layout = GlobeLayoutFixture.Layout;
            GlobeWorld world = radius > 10000.0 ? GlobeLayoutFixture.Main : GlobeLayoutFixture.Small;
            var scatter = new GlobeScatter(layout);
            scatter.SetWorld(layout.Instances(world.Atlas), world.Atlas);
            GlobePath road = GlobeLayoutFixture.Route.Road;
            double u = alongFraction * road.Length;
            var pose = new GlobePose(road.PointAt(u), road.TangentAt(u));
            Make(pose, radius, world.Atlas, out GlobeLens lens, out ViewFrustum frustum);
            scatter.Update(lens, frustum, ViewDistance);

            // How many times each tree's instance appears across all lists.
            var drawn = new Dictionary<(float, float, float), int>();
            for (int a = 0; a <= (int)GlobeAsset.TreeConifer; a++)
            {
                for (int lod = 0; lod < GlobeScatter.LodSlots; lod++)
                {
                    int list = GlobeScatter.ListIndex((GlobeAsset)a, lod);
                    GlobeInstance[] items = scatter.List(list);
                    for (int i = 0; i < scatter.CountOf(list); i++)
                    {
                        var key = (items[i].UpX, items[i].UpY, items[i].UpZ);
                        drawn.TryGetValue(key, out int n);
                        drawn[key] = n + 1;
                        double s = radius * GlobeGeodesy.Angle(lens.C, new Vec3d(items[i].UpX, items[i].UpY, items[i].UpZ));
                        Assert.That(s, Is.LessThanOrEqualTo(ViewDistance), "a tree drawn past the view distance");
                    }
                }
            }

            int inView = 0;
            for (int b = 0; b < scatter.BlockCount; b++)
            {
                GlobeBlock blk = scatter.Block(b);
                bool blockWhole = radius * (GlobeGeodesy.Angle(lens.C, blk.Centre) + blk.Radius) <= ViewDistance;
                for (int a = 0; a <= (int)GlobeAsset.TreeConifer; a++)
                {
                    for (int i = blk.Start[a]; i < blk.Start[a] + blk.Count[a]; i++)
                    {
                        GlobePlacement p = layout.Placements[i];
                        var key = ((float)p.Place.X, (float)p.Place.Y, (float)p.Place.Z);
                        drawn.TryGetValue(key, out int n);
                        Assert.That(n, Is.LessThanOrEqualTo(1), "a tree drawn in more than one tier");
                        double s = radius * GlobeGeodesy.Angle(lens.C, p.Place);
                        LensPoint at = lens.Apply(p.Place, world.Atlas.GroundAt(p.Place) + 4.0);
                        bool visible = frustum.Contains(at.Unity) && blockWhole && s < GlobeTiers.Reach(GlobeBandSet.Trees) - radius * blk.Radius * 2.0;
                        if (visible)
                        {
                            inView++;
                            Assert.That(n, Is.EqualTo(1), "a tree in view not drawn");
                            Assert.That(scatter.StateOf(b), Is.LessThan(GlobeTiers.None));
                        }
                    }
                }
            }

            Assert.That(inView, Is.GreaterThan(100), "trees in view");
        }

        [Test]
        public void ABlockThatDoesNotChangeTier_IsNotRefilled()
        {
            GlobeLayout layout = GlobeLayoutFixture.Layout;
            GlobeWorld world = GlobeLayoutFixture.Main;
            var scatter = new GlobeScatter(layout);
            scatter.SetWorld(layout.Instances(world.Atlas), world.Atlas);
            GlobePath road = GlobeLayoutFixture.Route.Road;
            double u = 0.4 * road.Length;
            var pose = new GlobePose(road.PointAt(u), road.TangentAt(u));
            Make(pose, 12000.0, world.Atlas, out GlobeLens lens, out ViewFrustum frustum);
            scatter.Update(lens, frustum, ViewDistance);

            // The same view again: nothing changes, nothing is refilled.
            int refills = scatter.ListRefills, copies = scatter.BlockCopies;
            scatter.Update(lens, frustum, ViewDistance);
            Assert.That(scatter.Changed, Is.EqualTo(0));
            Assert.That(scatter.ListRefills, Is.EqualTo(refills), "lists refilled with no change");
            Assert.That(scatter.BlockCopies, Is.EqualTo(copies), "blocks copied with no change");

            // Walk on: whenever a list is refilled, a block drawing into it (before or after) changed state.
            for (int step = 1; step <= 40; step++)
            {
                var before = new int[scatter.BlockCount];
                for (int b = 0; b < before.Length; b++)
                {
                    before[b] = scatter.StateOf(b);
                }

                GlobePose next = pose.Forward(step * 9.0, 12000.0);
                Make(next, 12000.0, world.Atlas, out lens, out frustum);
                scatter.Update(lens, frustum, ViewDistance);
                for (int list = 0; list < GlobeScatter.ListCount; list++)
                {
                    if (!scatter.RefilledLastUpdate(list))
                    {
                        continue;
                    }

                    int asset = list / GlobeScatter.LodSlots, lod = list % GlobeScatter.LodSlots;
                    bool cause = false;
                    for (int b = 0; b < before.Length && !cause; b++)
                    {
                        if (before[b] == scatter.StateOf(b) || scatter.Block(b).Count[asset] == 0)
                        {
                            continue;
                        }

                        cause = GlobeAssetInfo.LodFor((GlobeAsset)asset, before[b]) == lod
                                || GlobeAssetInfo.LodFor((GlobeAsset)asset, scatter.StateOf(b)) == lod;
                    }

                    Assert.That(cause, Is.True, "list " + list + " refilled though no block drawing into it changed");
                }
            }
        }

        private static void Make(GlobePose pose, double radius, HeightAtlas atlas, out GlobeLens lens, out ViewFrustum frustum)
        {
            double eye = atlas.GroundAt(pose.Position) + 2.4;
            lens = new GlobeLens(pose.Position, pose.Heading, radius, 1000000.0);
            frustum = ViewFrustum.Perspective(
                new Vec3d(0.0, eye, 0.0), new Vec3d(0.0, -0.07, 1.0).Normalized(), new Vec3d(0.0, 1.0, 0.07).Normalized(),
                60.0 * GlobeGeodesy.Degrees, 16.0 / 9.0, 0.2, 100000.0);
        }
    }
}
