using System;
using System.Collections.Generic;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The road slice's plan (bench globe-lens.html buildDefs, stops and road): a road of about
    /// the bench's length from the spawn to a village, surveyed over the generated ground so it
    /// keeps to the land and off the steep; the hamlet at the spawn, the inn a quarter of the
    /// way, the Card House half way up a footpath, the shrine at three quarters, the village at
    /// the end, a lookout hill about a kilometre from the village, and the boat offshore. All
    /// of it is angles, planned once on the reference globe from the seed, so it is the same on
    /// every walked radius. The terrain field reads it to grade the road bed and level the
    /// sites; the layout reads it to stand things along it.
    /// </summary>
    public sealed class GlobeRoute
    {
        /// <summary>Road length the survey aims for, reference metres (the bench's R_w pi / 6 at 12 km).</summary>
        public const double TargetRoadMetres = 6300.0;

        /// <summary>Where along the road the hamlet's middle stands, reference metres.</summary>
        public const double HamletAlongMetres = 120.0;

        /// <summary>The survey aims this much long: corner-cutting the grid walk shortens it to about the target.</summary>
        private const double SurveyStretch = 1.08;
        private const double ResampleMetres = 30.0;
        private const double FootpathMetres = 420.0;

        private GlobeRoute(int seed, GlobePath road, GlobePath footpath, GlobeSite[] sites, Vec3d boatPlace, Vec3d boatHeading, int footpathSide)
        {
            Seed = seed;
            Road = road;
            Footpath = footpath;
            Sites = sites;
            BoatPlace = boatPlace;
            BoatHeading = boatHeading;
            FootpathSide = footpathSide;
        }

        public int Seed { get; }

        public GlobePath Road { get; }

        /// <summary>The footpath from the road to the Card House.</summary>
        public GlobePath Footpath { get; }

        /// <summary>+1 if the footpath leaves the road to the right, -1 to the left.</summary>
        public int FootpathSide { get; }

        /// <summary>Every site, in the order of <see cref="GlobeSiteKind"/>.</summary>
        public GlobeSite[] Sites { get; }

        public GlobeSite Site(GlobeSiteKind kind) => Sites[(int)kind];

        public Vec3d BoatPlace { get; }

        public Vec3d BoatHeading { get; }

        /// <summary>The road's length in metres on a walked globe of <paramref name="radius"/>.</summary>
        public double RoadMetres(double radius) => Road.Length * radius;

        /// <summary>Survey the road slice for a seed (deterministic; about a tenth of a second).</summary>
        public static GlobeRoute Plan(int seed)
        {
            double R = GlobeTerrainField.ReferenceRadius;
            var field = new GlobeTerrainField(seed, R);
            GlobePose spawn = field.Spawn;
            var search = new GlobeRouteSearch(field, spawn);
            search.Run();

            // The village: about a road length away by road, on easy ground, well inland,
            // and as far as can be from the spawn in a straight line (the road goes somewhere).
            int best = -1;
            double bestScore = double.MaxValue;
            int size = search.Size;
            for (int k = 0; k < size * size; k++)
            {
                double m = search.PathMetres(k) / SurveyStretch;
                if (!(m > TargetRoadMetres - 400.0) || m > TargetRoadMetres + 400.0)
                {
                    continue;
                }

                double h = search.HeightAtCell(k), coast = search.CoastAtCell(k);
                if (h < 4.0 || coast < 250.0)
                {
                    continue;
                }

                double straight = R * GlobeGeodesy.Angle(search.Direction(k % size, k / size), spawn.Position);
                double score = search.Roughness(k) / 6.0 + Math.Abs(h - 25.0) / 60.0 - straight / 1500.0 + Math.Abs(m - TargetRoadMetres) / 800.0;
                if (score < bestScore)
                {
                    bestScore = score;
                    best = k;
                }
            }

            if (best < 0)
            {
                throw new InvalidOperationException("No village site a road length from the spawn for seed " + seed);
            }

            List<int> cells = search.PathTo(best);
            var raw = new List<Vec3d>(cells.Count);
            foreach (int k in cells)
            {
                raw.Add(search.Direction(k % size, k / size));
            }

            raw[0] = spawn.Position;
            GlobePath road = Smooth(raw, R);

            // Sites along the road, on whichever side has the easier ground.
            Vec3d hamletPlace = road.PointAt(HamletAlongMetres / R);
            var hamlet = new GlobeSite(hamletPlace, road.TangentAt(HamletAlongMetres / R), 55.0, 130.0, 0.0, 0.0, 70.0);
            GlobeSite inn = RoadsideSite(field, road, 0.25, 26.0, 45.0, 115.0, 0.0, 0.0, 45.0);
            GlobeSite shrine = RoadsideSite(field, road, 0.75, 13.0, 18.0, 60.0, 0.0, 0.0, 22.0);

            // The Card House, up a footpath on the side with land and the gentler climb.
            double half = 0.5 * road.Length;
            int side = BetterSide(field, road, half, FootpathMetres);
            Vec3d pathStart = road.Offset(half, side * 3.0 / R);
            Vec3d cardPlace = road.Offset(half, side * FootpathMetres / R);
            var footPoints = new List<Vec3d>();
            int steps = (int)Math.Ceiling((FootpathMetres - 3.0) / ResampleMetres);
            for (int i = 0; i <= steps; i++)
            {
                double t = (double)i / steps;
                footPoints.Add(Lerp(pathStart, cardPlace, t));
            }

            var footpath = new GlobePath(footPoints);
            var card = new GlobeSite(cardPlace, GlobeGeodesy.Towards(cardPlace, pathStart), 14.0, 40.0, 18.0, 260.0, 45.0);

            // The village round the road's end.
            Vec3d end = road[road.Count - 1];
            var village = new GlobeSite(end, road.TangentAt(road.Length), 120.0, 230.0, 0.0, 0.0, 150.0);

            // The lookout: the highest ground a kilometre or so from the village, off the road.
            Vec3d lookout = FindLookout(field, road, end);
            var look = new GlobeSite(lookout, GlobeGeodesy.Towards(lookout, end), 0.0, 0.0, 55.0, 420.0, 30.0);

            // The boat: offshore behind the spawn, in water over a metre deep, along the shore.
            Vec3d back = -spawn.Heading;
            Vec3d boat = GlobeGeodesy.Step(spawn.Position, back, 90.0 / R).Normalized();
            for (double m = 60.0; m <= 400.0; m += 10.0)
            {
                Vec3d q = GlobeGeodesy.Step(spawn.Position, back, m / R).Normalized();
                if (field.HeightAt(q) < -1.6)
                {
                    boat = GlobeGeodesy.Step(spawn.Position, back, (m + 15.0) / R).Normalized();
                    break;
                }
            }

            var sites = new GlobeSite[6];
            sites[(int)GlobeSiteKind.Hamlet] = hamlet;
            sites[(int)GlobeSiteKind.Inn] = inn;
            sites[(int)GlobeSiteKind.CardHouse] = card;
            sites[(int)GlobeSiteKind.Shrine] = shrine;
            sites[(int)GlobeSiteKind.Village] = village;
            sites[(int)GlobeSiteKind.Lookout] = look;
            return new GlobeRoute(seed, road, footpath, sites, boat, GlobeGeodesy.Tangentize(spawn.Right, boat), side);
        }

        private static GlobeSite RoadsideSite(
            GlobeTerrainField field, GlobePath road, double fraction, double lateralMetres,
            double flatInner, double flatOuter, double rise, double riseRadius, double clear)
        {
            double R = GlobeTerrainField.ReferenceRadius;
            double along = fraction * road.Length;
            int side = BetterSide(field, road, along, lateralMetres + 30.0);
            Vec3d place = road.Offset(along, side * lateralMetres / R);
            Vec3d toRoad = GlobeGeodesy.Towards(place, road.PointAt(along));
            return new GlobeSite(place, toRoad, flatInner, flatOuter, rise, riseRadius, clear);
        }

        /// <summary>-1 (left) or +1 (right): the side whose ground out to <paramref name="metres"/> is land and climbs least.</summary>
        private static int BetterSide(GlobeTerrainField field, GlobePath road, double along, double metres)
        {
            double R = GlobeTerrainField.ReferenceRadius;
            double h0 = field.HeightAt(road.PointAt(along));
            double best = double.MaxValue;
            int bestSide = -1;
            for (int side = -1; side <= 1; side += 2)
            {
                double score = 0.0;
                for (double m = 10.0; m <= metres; m += 10.0)
                {
                    Vec3d q = road.Offset(along, side * m / R);
                    if (field.CoastMetres(q) < 60.0)
                    {
                        score += 1000.0;
                    }

                    score += Math.Abs(field.HeightAt(q) - h0);
                }

                if (score < best)
                {
                    best = score;
                    bestSide = side;
                }
            }

            return bestSide;
        }

        private static Vec3d FindLookout(GlobeTerrainField field, GlobePath road, Vec3d village)
        {
            double R = GlobeTerrainField.ReferenceRadius;
            Vec3d north = GlobeGeodesy.NorthAt(village);
            Vec3d best = GlobeGeodesy.Step(village, north, 1000.0 / R).Normalized();
            double bestH = double.MinValue;
            for (int b = 0; b < 72; b++)
            {
                Vec3d dir = GlobeGeodesy.BearingVector(village, b * 5.0 * GlobeGeodesy.Degrees);
                for (double m = 850.0; m <= 1400.0; m += 50.0)
                {
                    Vec3d q = GlobeGeodesy.Step(village, dir, m / R).Normalized();
                    if (field.CoastMetres(q) < 80.0 || R * road.DistanceTo(q) < 250.0)
                    {
                        continue;
                    }

                    double h = field.HeightAt(q);
                    if (h > bestH)
                    {
                        bestH = h;
                        best = q;
                    }
                }
            }

            return best;
        }

        /// <summary>Corner-cut the surveyed cells into a smooth road, resampled every 30 m.</summary>
        private static GlobePath Smooth(List<Vec3d> raw, double radius)
        {
            var pts = new List<Vec3d>(raw);
            for (int it = 0; it < 4; it++)
            {
                var next = new List<Vec3d>(pts.Count * 2) { pts[0] };
                for (int i = 0; i < pts.Count - 1; i++)
                {
                    next.Add(Lerp(pts[i], pts[i + 1], 0.25));
                    next.Add(Lerp(pts[i], pts[i + 1], 0.75));
                }

                next.Add(pts[pts.Count - 1]);
                pts = next;
            }

            var path = new GlobePath(pts);
            int n = Math.Max(2, (int)Math.Round(path.Length * radius / ResampleMetres));
            var res = new Vec3d[n + 1];
            for (int i = 0; i <= n; i++)
            {
                res[i] = path.PointAt(path.Length * i / n);
            }

            // A few passes of neighbour averaging take the grid's last kinks out (ends fixed).
            for (int pass = 0; pass < 6; pass++)
            {
                var tmp = (Vec3d[])res.Clone();
                for (int i = 1; i < n; i++)
                {
                    tmp[i] = (res[i - 1] + res[i] * 2.0 + res[i + 1]).Normalized();
                }

                res = tmp;
            }

            return new GlobePath(res);
        }

        private static Vec3d Lerp(Vec3d a, Vec3d b, double t) => (a * (1.0 - t) + b * t).Normalized();
    }
}
