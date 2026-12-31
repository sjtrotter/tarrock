namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// CDLOD selection: the selected patches cover the ground in view with no gaps and no
    /// overlaps, and neighbouring patches differ by at most one level (what the morph needs to
    /// close every seam).
    /// </summary>
    [TestFixture]
    public sealed class CdlodSelectorTests
    {
        private const double Rw = 12000.0;
        private const double Cap = 8000.0;

        private static GlobeWorld _world;

        private static GlobeWorld World => _world ?? (_world = GlobeWorld.Build(20261222, Rw, 129));

        [Test]
        public void Selection_CoversTheGroundWithinTheCap_ExactlyOnce()
        {
            GlobeWorld world = World;
            var nodes = new CdlodNode[8192];
            var rng = new Random(21);
            foreach (GlobePose cam in Cameras(world))
            {
                var lens = new GlobeLens(cam.Position, cam.Heading, Rw, 1000000.0);
                int count = world.Selector.Select(lens, default, Cap, 3.0, false, nodes);
                Assert.That(world.Selector.Overflow, Is.Zero);
                Assert.That(count, Is.GreaterThan(0));
                for (int i = 0; i < 4000; i++)
                {
                    Vec3d p = cam.Turned(rng.NextDouble() * 6.3).Forward(rng.NextDouble() * (Cap - 50.0), Rw).Position;
                    Assert.That(Covering(nodes, count, p, out _), Is.EqualTo(1), "patches over a point within the cap");
                }
            }
        }

        [Test]
        public void Selection_InView_HasNoGapsAndNoOverlaps()
        {
            GlobeWorld world = World;
            var nodes = new CdlodNode[8192];
            var rng = new Random(22);
            foreach (GlobePose cam in Cameras(world))
            {
                foreach (double rv in new[] { 1000000.0, Rw })
                {
                    var lens = new GlobeLens(cam.Position, cam.Heading, Rw, rv);
                    double eye = world.Atlas.GroundAt(cam.Position) + 2.4;
                    var position = new Vec3d(0.0, eye, 0.0);
                    double pitch = -10.0 * GlobeGeodesy.Degrees;
                    var forward = new Vec3d(0.0, Math.Sin(pitch), Math.Cos(pitch));
                    var up = new Vec3d(0.0, Math.Cos(pitch), -Math.Sin(pitch));
                    ViewFrustum frustum = ViewFrustum.Perspective(position, forward, up, 60.0 * GlobeGeodesy.Degrees, 16.0 / 9.0, 0.2, 100000.0);
                    int count = world.Selector.Select(lens, frustum, Cap, 2.4, false, nodes);
                    int inView = 0;
                    for (int i = 0; i < 6000; i++)
                    {
                        Vec3d p = cam.Turned(rng.NextDouble() * 6.3).Forward(rng.NextDouble() * (Cap - 50.0), Rw).Position;
                        int covering = Covering(nodes, count, p, out _);
                        Assert.That(covering, Is.LessThanOrEqualTo(1), "no overlaps anywhere");
                        if (frustum.Contains(lens.Apply(p, world.Atlas.HeightAt(p)).Unity))
                        {
                            inView++;
                            Assert.That(covering, Is.EqualTo(1), "no gaps in view");
                        }
                    }

                    Assert.That(inView, Is.GreaterThan(100), "the test saw the view");
                }
            }
        }

        [Test]
        public void NeighbouringPatches_DifferByAtMostOneLevel()
        {
            GlobeWorld world = World;
            var nodes = new CdlodNode[8192];
            var rng = new Random(23);
            foreach (GlobePose cam in Cameras(world))
            {
                var lens = new GlobeLens(cam.Position, cam.Heading, Rw, 1000000.0);
                int count = world.Selector.Select(lens, default, Cap, 2.4, false, nodes);
                for (int i = 0; i < 6000; i++)
                {
                    GlobePose at = cam.Turned(rng.NextDouble() * 6.3).Forward(rng.NextDouble() * (Cap - 200.0), Rw);
                    Vec3d q = at.Turned(rng.NextDouble() * 6.3).Forward(8.0, Rw).Position;
                    Covering(nodes, count, at.Position, out int da);
                    Covering(nodes, count, q, out int db);
                    Assert.That(Math.Abs(da - db), Is.LessThanOrEqualTo(1), "levels across a seam");
                }
            }
        }

        private static GlobePose[] Cameras(GlobeWorld world)
        {
            GlobePose spawn = world.Field.Spawn;
            return new[]
            {
                spawn,
                spawn.Turned(2.0),
                GlobePose.AtLatLon(44.99, 0.0, 10.0),      // near a cube-face corner region
                GlobePose.AtLatLon(89.9, 30.0, 200.0),     // near the pole
                GlobePose.AtLatLon(0.0, 45.0, 90.0),       // on a face seam
            };
        }

        private static int Covering(CdlodNode[] nodes, int count, Vec3d p, out int depth)
        {
            HeightAtlas.ToFace(p, out int face, out double a, out double b);
            int hits = 0;
            depth = -1;
            for (int i = 0; i < count; i++)
            {
                CdlodNode n = nodes[i];
                if (n.Face != face)
                {
                    continue;
                }

                double a1 = n.A0 + n.Span, b1 = n.B0 + n.Span;
                bool inA = a >= n.A0 && (a < a1 || (a1 >= 1.0 && a <= 1.0));
                bool inB = b >= n.B0 && (b < b1 || (b1 >= 1.0 && b <= 1.0));
                if (inA && inB)
                {
                    hits++;
                    depth = n.Depth;
                }
            }

            return hits;
        }
    }
}
