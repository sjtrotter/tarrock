namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// Walking the globe: a great circle closes, the sun falls at the bench's rate towards the
    /// night, and east is east in both the walked view and the orrery (the one handedness flip).
    /// </summary>
    [TestFixture]
    public sealed class GlobeWalkTests
    {
        [TestCase(12000.0, 1.0)]
        [TestCase(12000.0, 6.0 / 60.0)]
        [TestCase(8000.0, 11.0 / 60.0)]
        public void WalkingOneGreatCircle_ReturnsToTheStart(double radius, double stepMetres)
        {
            // Tolerance: 1 mm after the whole circumference, and the heading comes back too.
            GlobePose start = GlobePose.AtLatLon(30.0, -66.0, 37.0);
            var walker = new GlobeWalker(start);
            double circumference = 2.0 * Math.PI * radius;
            int steps = (int)Math.Round(circumference / stepMetres);
            double step = circumference / steps;
            walker.Mode = TravelMode.Run;
            for (int i = 0; i < steps; i++)
            {
                walker.Step(1.0, 0.0, step / TravelSpeeds.Run, radius);
            }

            double miss = radius * GlobeGeodesy.Angle(walker.Pose.Position, start.Position);
            Assert.That(miss, Is.LessThan(1e-3), "metres from the start after 2 pi R_w");
            Assert.That(Vec3d.Dot(walker.Pose.Heading, start.Heading), Is.GreaterThan(1.0 - 1e-9), "heading carried round");
            Assert.That(walker.MetresTravelled, Is.EqualTo(circumference).Within(1e-6 * circumference));
        }

        [TestCase(12000.0)]
        [TestCase(8000.0)]
        public void SunAltitude_FallsBy180OverPiRwPerKmTowardsTheNight(double radius)
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            GlobePose spawn = GlobeTerrainField.FindSpawn(20261222);
            SkyAnswer here = SkyQuery.At(sky, ReleaseStamps.AllBound, GlobePlace.FromDirection(spawn.Position), 0.0);
            Vec3d toNight = GlobeGeodesy.Tangentize(-here.SunDirection, spawn.Position);
            var walked = new GlobePose(spawn.Position, toNight).Forward(1000.0, radius);
            SkyAnswer there = SkyQuery.At(sky, ReleaseStamps.AllBound, GlobePlace.FromDirection(walked.Position), 0.0);
            double perKm = (here.SunAltitude - there.SunAltitude) / GlobeGeodesy.Degrees;
            double formula = 180.0 / (Math.PI * radius / 1000.0);
            Assert.That(perKm, Is.EqualTo(formula).Within(1e-9), "degrees per km walked straight towards the night");
            Assert.That(here.SunAltitude / GlobeGeodesy.Degrees, Is.EqualTo(20.0).Within(0.5), "the spawn is 20 degrees from the terminator");
        }

        [Test]
        public void EastIsEast_InTheWalkedViewAndTheOrrery()
        {
            // Standing at latitude 0, longitude 0, facing north: a place to the east is on the right.
            GlobePose pose = GlobePose.AtLatLon(0.0, 0.0, 0.0);
            var lens = new GlobeLens(pose.Position, pose.Heading, 12000.0, 1000000.0);
            Vec3d east = GlobeGeodesy.FromLatLon(0.0, 0.01);
            Vec3d north = GlobeGeodesy.FromLatLon(0.01, 0.0);
            Assert.That(lens.Apply(east, 0.0).Unity.X, Is.GreaterThan(0.0), "east draws on the right (Unity +X)");
            Assert.That(lens.Apply(north, 0.0).Unity.Z, Is.GreaterThan(0.0), "ahead draws in front (Unity +Z)");
            Assert.That(lens.ToUnity(new GlobePlace(0.0, 0.0).East).X, Is.EqualTo(1.0).Within(1e-12));

            // Facing west the same eastern place is behind (Unity -Z); facing south it is on the left.
            var west = new GlobeLens(pose.Position, pose.Facing(270.0 * GlobeGeodesy.Degrees).Heading, 12000.0, 1000000.0);
            Assert.That(west.Apply(east, 0.0).Unity.Z, Is.LessThan(0.0));
            var south = new GlobeLens(pose.Position, pose.Facing(180.0 * GlobeGeodesy.Degrees).Heading, 12000.0, 1000000.0);
            Assert.That(south.Apply(east, 0.0).Unity.X, Is.LessThan(0.0));

            // The orrery: look down on longitude 0 with north up; longitude +90 is on the right.
            Vec3d eye = GlobeFrame.ToUnity(GlobeGeodesy.FromLatLon(0.0, 0.0)) * 5.0;
            Vec3d forward = (-eye).Normalized();
            var up = new Vec3d(0.0, 1.0, 0.0);
            Vec3d right = Vec3d.Cross(up, forward); // Unity is left-handed: right = up x forward
            Vec3d lon90 = GlobeFrame.ToUnity(GlobeGeodesy.FromLatLon(0.0, Math.PI / 2.0));
            Assert.That(Vec3d.Dot(lon90, right), Is.GreaterThan(0.99), "longitude +90 is on the right in the orrery");

            // The geodesy's east is GlobePlace's east everywhere.
            var rng = new Random(5);
            for (int i = 0; i < 100; i++)
            {
                var place = new GlobePlace((rng.NextDouble() * 2.0 - 1.0) * 1.4, (rng.NextDouble() * 2.0 - 1.0) * 3.1);
                Assert.That(Vec3d.Dot(GlobeGeodesy.EastAt(place.Up), place.East), Is.GreaterThan(1.0 - 1e-12));
            }
        }

        [Test]
        public void Spawn_IsOnLandWithTheSeaBehind()
        {
            var field = new GlobeTerrainField(20261222, 12000.0);
            GlobePose spawn = field.Spawn;
            Assert.That(field.HeightAt(spawn.Position), Is.GreaterThan(-0.06));
            Vec3d behind = spawn.Forward(-200.0, 12000.0).Position;
            Assert.That(field.HeightAt(behind), Is.LessThan(0.0), "the sea lies behind the spawn");
        }
    }
}
