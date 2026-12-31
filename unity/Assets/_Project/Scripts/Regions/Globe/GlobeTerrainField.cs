using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The generated test ground for the globe prototype: a pure function from a place to a
    /// height in metres above sea level, from a seed. No authored content. Placement
    /// (continents, mountain ranges, the spawn and the named peaks) is by angle, so the map is
    /// the same on every walked radius (technical.md: "angles are the same on both globes");
    /// slopes and small relief are in metres, as in the reference bench's terrainAt (coast
    /// profile, rolling hills, the 450 m hill).
    /// </summary>
    public sealed class GlobeTerrainField
    {
        /// <summary>The radius the angle-based placements are written against (12 km).</summary>
        public const double ReferenceRadius = 12000.0;

        private const double SpawnSunAltitude = 20.0 * GlobeGeodesy.Degrees;
        private const double SpawnLatitude = 30.0 * GlobeGeodesy.Degrees;
        private const double SpawnInlandMetres = 30.0;
        private const double ContinentFrequency = 1.7;
        private const double ContinentBias = -0.015;
        private const double CoastScale = 1.5;

        // Road bed and levelled sites (reference metres): the bed is graded in full inside the
        // inner width and fades out by the outer; footpaths more gently.
        private const double RoadBedInner = 10.0;
        private const double RoadBedOuter = 70.0;
        private const double RoadBedStrength = 0.85;
        private const double RoadBedWindow = 150.0;
        private const double PathBedInner = 4.0;
        private const double PathBedOuter = 30.0;
        private const double PathBedStrength = 0.6;
        private const double SiteStrength = 0.92;

        private readonly Peak[] _peaks;
        private readonly GlobeRoute _route;
        private readonly double[] _roadBed;
        private readonly double[] _pathBed;
        private readonly double[] _siteHeight;
        private readonly double _shapeReach;

        /// <summary>The plain generated ground (no road slice), as piece 2 built it.</summary>
        public GlobeTerrainField(int seed, double radius)
            : this(seed, radius, null)
        {
        }

        /// <summary>
        /// The generated ground with the road slice's plan cut into it: the road and footpath
        /// beds graded smooth along their length, the sites levelled and raised. The plan is in
        /// angles; the grading is computed at this radius.
        /// </summary>
        public GlobeTerrainField(int seed, double radius, GlobeRoute route)
        {
            if (!(radius > 0.0))
            {
                throw new ArgumentOutOfRangeException(nameof(radius));
            }

            Seed = seed;
            Radius = radius;
            Spawn = FindSpawn(seed);
            _peaks = new[]
            {
                // The hill worth walking to: like the bench's 450 m hill, a short walk off.
                MakePeak(Spawn, 20.0, 2600.0, 480.0, 650.0),
                MakePeak(Spawn, -35.0, 6000.0, 820.0, 1100.0),
                MakePeak(Spawn, 75.0, 9000.0, 650.0, 900.0),
                MakePeak(Spawn, 200.0, 14000.0, 900.0, 1300.0),
            };
            if (route == null)
            {
                return;
            }

            // The shaping is built in stages so each stage reads only the ones before it:
            // rises, then the road and path beds (smoothed profiles of the ground so far), then
            // each site levelled to the height the ground has there by then.
            _route = route;
            _shapeReach = route.Road.Reach + 600.0 / ReferenceRadius;
            _roadBed = Profile(route.Road, RoadBedWindow, 1);
            _pathBed = Profile(route.Footpath, 60.0, 2);
            _siteHeight = new double[route.Sites.Length];
            for (int i = 0; i < route.Sites.Length; i++)
            {
                // Level each site to the ground as shaped by the sites before it.
                _siteHeight[i] = Shaped(route.Sites[i].Place, i, 3);
            }
        }

        /// <summary>The road slice cut into this ground, or null for the plain ground.</summary>
        public GlobeRoute Route => _route;

        public int Seed { get; }
        public double Radius { get; }

        /// <summary>The spawn: on land just inland of a shore, 20 degrees of arc from the held sun's terminator, facing inland.</summary>
        public GlobePose Spawn { get; }

        public int PeakCount => _peaks.Length;

        /// <summary>The place of named peak <paramref name="index"/> (0 is the near hill).</summary>
        public Vec3d PeakPlace(int index) => _peaks[index].Place;

        public double PeakHeight(int index) => _peaks[index].Height;

        /// <summary>Continent value: positive is land. Angle-based, so it is the same for every radius.</summary>
        public static double Continent(Vec3d d, int seed)
        {
            const double f = ContinentFrequency;
            return GlobeNoise.Fbm(d.X * f + 17.3, d.Y * f - 5.1, d.Z * f + 9.7, 5, seed) - 0.5 + ContinentBias;
        }

        /// <summary>Approximate metres inland from the shore (negative out at sea).</summary>
        public double CoastMetres(Vec3d d)
        {
            double k = Radius / 900.0;
            double wiggle = 50.0 * (GlobeNoise.Fbm(d.X * k + 11.0, d.Y * k - 4.0, d.Z * k + 2.0, 2, Seed) - 0.5);
            return Continent(d, Seed) * Radius * CoastScale + wiggle;
        }

        /// <summary>Height in metres above sea level at unit direction <paramref name="d"/>.</summary>
        public double HeightAt(Vec3d d)
        {
            double h = RawHeightAt(d);
            if (_route == null || GlobeGeodesy.Angle(d, _route.Road.Centre) > _shapeReach)
            {
                return h;
            }

            return ShapeAt(d, h, _route.Sites.Length, 3);
        }

        /// <summary>Height without the road slice: piece 2's generated ground.</summary>
        public double RawHeightAt(Vec3d d)
        {
            double dc = CoastMetres(d);
            double h;
            if (dc < 0.0)
            {
                h = Math.Max(-60.0, -0.05 + 0.03 * dc);
            }
            else if (dc < 3.0)
            {
                h = -0.05;
            }
            else
            {
                h = Math.Min(1.5, -0.05 + 0.025 * (dc - 3.0));
            }

            if (dc > 60.0)
            {
                double w = GlobeNoise.SmoothStep(60.0, 500.0, dc);
                double k = Radius / 1000.0;
                double k2 = Radius / 210.0;
                h += w * (24.0 * GlobeNoise.Fbm(d.X * k, d.Y * k, d.Z * k, 4, Seed)
                          + 3.0 * GlobeNoise.Noise3(d.X * k2, d.Y * k2 + 9.0, d.Z * k2, Seed));

                // Mountain ranges far inland, by angle.
                double ranges = GlobeNoise.SmoothStep(700.0, 3500.0, dc);
                if (ranges > 0.0)
                {
                    double r = GlobeNoise.Ridged(d.X * 2.6 + 3.1, d.Y * 2.6 - 7.7, d.Z * 2.6 + 1.9, 4, Seed);
                    h += ranges * 420.0 * r * r * r;
                }
            }

            for (int i = 0; i < _peaks.Length; i++)
            {
                h += _peaks[i].HeightAt(d, Radius, Seed);
            }

            return h;
        }

        private double Shaped(Vec3d d, int sites, int stage) => ShapeAt(d, RawHeightAt(d), sites, stage);

        /// <summary>
        /// Apply the shaping stages below <paramref name="stage"/> (1 rises, 2 road bed, 3 path
        /// bed, then the first <paramref name="sites"/> levelled sites).
        /// </summary>
        private double ShapeAt(Vec3d d, double h, int sites, int stage)
        {
            GlobeRoute route = _route;
            for (int i = 0; i < route.Sites.Length; i++)
            {
                GlobeSite s = route.Sites[i];
                if (s.RiseMetres > 0.0)
                {
                    double r = GlobeGeodesy.Angle(d, s.Place);
                    if (r < s.RiseRadius)
                    {
                        h += s.RiseMetres * GlobeNoise.SmoothStep(s.RiseRadius, 0.15 * s.RiseRadius, r);
                    }
                }
            }

            if (stage >= 2)
            {
                h = Bed(route.Road, _roadBed, d, h, RoadBedInner, RoadBedOuter, RoadBedStrength);
            }

            if (stage >= 3)
            {
                h = Bed(route.Footpath, _pathBed, d, h, PathBedInner, PathBedOuter, PathBedStrength);
                for (int i = 0; i < sites && _siteHeight != null; i++)
                {
                    GlobeSite s = route.Sites[i];
                    if (s.FlatOuter <= 0.0)
                    {
                        continue;
                    }

                    double r = GlobeGeodesy.Angle(d, s.Place);
                    if (r < s.FlatOuter)
                    {
                        h += (_siteHeight[i] - h) * SiteStrength * GlobeNoise.SmoothStep(s.FlatOuter, s.FlatInner, r);
                    }
                }
            }

            return h;
        }

        private static double Bed(GlobePath path, double[] bed, Vec3d d, double h, double inner, double outer, double strength)
        {
            double outerAngle = outer / ReferenceRadius;
            if (GlobeGeodesy.Angle(d, path.Centre) > path.Reach + outerAngle)
            {
                return h;
            }

            double lateral = Math.Abs(path.Nearest(d, out double along));
            if (lateral >= outerAngle)
            {
                return h;
            }

            double k = strength * GlobeNoise.SmoothStep(outerAngle, inner / ReferenceRadius, lateral);
            return h + (BedAt(path, bed, along) - h) * k;
        }

        private static double BedAt(GlobePath path, double[] bed, double along)
        {
            // Vertices are evenly spaced along the path (resampled), so index by fraction.
            double f = Math.Max(0.0, Math.Min(1.0, along / path.Length)) * (bed.Length - 1);
            int i = Math.Min(bed.Length - 2, (int)f);
            return bed[i] + (bed[i + 1] - bed[i]) * (f - i);
        }

        /// <summary>The ground's height along a path (shaped up to <paramref name="stage"/>), smoothed over a window of reference metres.</summary>
        private double[] Profile(GlobePath path, double windowMetres, int stage)
        {
            int n = path.Count;
            var raw = new double[n];
            for (int i = 0; i < n; i++)
            {
                raw[i] = Math.Max(0.4, stage <= 1 ? Shaped(path[i], 0, 1) : ShapeAt(path[i], RawHeightAt(path[i]), 0, stage));
            }

            double step = path.Length / Math.Max(1, n - 1) * ReferenceRadius;
            int w = Math.Max(1, (int)Math.Round(windowMetres / step));
            var smooth = new double[n];
            for (int i = 0; i < n; i++)
            {
                double sum = 0.0, weight = 0.0;
                for (int j = Math.Max(0, i - w); j <= Math.Min(n - 1, i + w); j++)
                {
                    double t = 1.0 - Math.Abs(j - i) / (w + 1.0);
                    sum += raw[j] * t;
                    weight += t;
                }

                smooth[i] = sum / weight;
            }

            // The ends stay at the ground there (the spawn's shore, the village).
            smooth[0] = raw[0];
            return smooth;
        }

        /// <summary>
        /// Walk the circle where the held sun stands 20 degrees up, from latitude 30 north on
        /// the west side, to the nearest shore; stand a little inland of it, facing inland.
        /// </summary>
        public static GlobePose FindSpawn(int seed)
        {
            // The held sun stands over latitude 0, longitude 0: +Z in the ground frame.
            var sun = new Vec3d(0.0, 0.0, 1.0);
            var east = new Vec3d(1.0, 0.0, 0.0);
            var north = new Vec3d(0.0, 1.0, 0.0);
            double ca = Math.Cos(SpawnSunAltitude), sa = Math.Sin(SpawnSunAltitude);
            double theta0 = Math.PI - Math.Asin(Math.Sin(SpawnLatitude) / ca);
            Func<double, Vec3d> circle = th => sun * sa + (east * Math.Cos(th) + north * Math.Sin(th)) * ca;

            const double step = 0.25 * GlobeGeodesy.Degrees;
            for (int i = 0; i < 1440; i++)
            {
                // Search outward from theta0: +1, -1, +2, -2, ...
                int k = (i / 2 + 1) * (i % 2 == 0 ? 1 : -1);
                double a = theta0 + (k - Math.Sign(k)) * step;
                double b = theta0 + k * step;
                double ca0 = Continent(circle(a), seed), cb0 = Continent(circle(b), seed);
                if (ca0 > 0.0 == cb0 > 0.0)
                {
                    continue;
                }

                // Bisect to the shore.
                for (int j = 0; j < 40; j++)
                {
                    double m = 0.5 * (a + b);
                    double cm = Continent(circle(m), seed);
                    if (cm > 0.0 == ca0 > 0.0)
                    {
                        a = m;
                    }
                    else
                    {
                        b = m;
                    }
                }

                Vec3d shore = circle(0.5 * (a + b));
                Vec3d inland = InlandAt(shore, seed);
                Vec3d spawn = GlobeGeodesy.Step(shore, inland, SpawnInlandMetres / ReferenceRadius);
                return new GlobePose(spawn, InlandAt(spawn, seed));
            }

            throw new InvalidOperationException("No shore on the spawn circle for seed " + seed);
        }

        private static Vec3d InlandAt(Vec3d p, int seed)
        {
            Vec3d n = GlobeGeodesy.NorthAt(p);
            Vec3d e = Vec3d.Cross(n, p);
            const double eps = 1e-4;
            double dn = Continent(GlobeGeodesy.Step(p, n, eps), seed) - Continent(GlobeGeodesy.Step(p, n, -eps), seed);
            double de = Continent(GlobeGeodesy.Step(p, e, eps), seed) - Continent(GlobeGeodesy.Step(p, e, -eps), seed);
            return GlobeGeodesy.Tangentize(n * dn + e * de, p);
        }

        private static Peak MakePeak(GlobePose spawn, double bearingFromHeadingDegrees, double metresAtReference, double height, double falloff)
        {
            Vec3d dir = spawn.Turned(bearingFromHeadingDegrees * GlobeGeodesy.Degrees).Heading;
            Vec3d place = GlobeGeodesy.Step(spawn.Position, dir, metresAtReference / ReferenceRadius);
            return new Peak(place.Normalized(), height, falloff);
        }

        private readonly struct Peak
        {
            public Peak(Vec3d place, double height, double falloff)
            {
                Place = place;
                Height = height;
                Falloff = falloff;
            }

            public Vec3d Place { get; }
            public double Height { get; }
            public double Falloff { get; }

            public double HeightAt(Vec3d d, double radius, int seed)
            {
                double r = radius * GlobeGeodesy.Angle(d, Place);
                double reach = 2.8 * Falloff;
                if (r >= reach)
                {
                    return 0.0;
                }

                double k = radius / 300.0;
                double kr = radius / 1400.0;
                double ridges = GlobeNoise.Ridged(d.X * kr + 4.2, d.Y * kr - 1.3, d.Z * kr + 8.8, 3, seed);
                double rough = (0.93 + 0.1 * GlobeNoise.Noise3(d.X * k, d.Y * k, d.Z * k, seed)) * (0.72 + 0.5 * ridges);
                return Height * Math.Exp(-(Math.Sqrt(r * r + 3600.0) - 60.0) / Falloff)
                       * GlobeNoise.SmoothStep(reach, 0.5 * reach, r) * rough;
            }
        }
    }
}
