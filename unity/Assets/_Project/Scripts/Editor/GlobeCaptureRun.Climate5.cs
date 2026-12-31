namespace Tarrock.Editor
{
    using System;
    using System.Collections;
    using System.Globalization;
    using System.IO;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using Tarrock.Weather;
    using Debug = UnityEngine.Debug;

    /// <summary>
    /// climate5's tapes (tools/climate-vectors/climate5-tape.mjs: climate5-held, -turning, -release;
    /// tape version 2, with the sea) in the prototype, sea ice and lying snow drawn: from orbit, the
    /// held world's stills, the turning week at one game day a second, the release, and the
    /// currents' dev view on the turning and on the held world; on the ground, a day at the lookout
    /// on the turning tape, a shore under the held sun with the sea in view, a shore at the held
    /// world's ice edge (stills and a walk along it), and a still standing on solid sea ice. The tapes' own weather throughout: no overrides. Parts c5orbit, c5films,
    /// c5currents, c5ground (the lookout's day and the shores), c5shores (the shores alone), or c5 for all.
    /// </summary>
    internal static partial class GlobeCaptureRun
    {
        private const string Climate5Model = "climate5";

        private static IEnumerator Climate5Round(GlobeProtoBootstrap b, string parts, GlobeRoute route)
        {
            bool all = Part(parts, "c5");
            if (TapeNamed(b, Climate5Model + "-held") < 0 || TapeNamed(b, Climate5Model + "-turning") < 0 || TapeNamed(b, Climate5Model + "-release") < 0)
            {
                Debug.LogError("[GlobeWeather] the climate5 tapes are missing: run node tools/climate-vectors/tape.mjs --model climate5");
                _failures++;
                yield break;
            }

            if (all || Part(parts, "c5orbit"))
            {
                b.SetOrrery(true);
                yield return OrbitStillsOf(b, Climate5Model, false);

                // The held world from the sun's side with the cloud layer hidden (ice, snow and land only), beside the same view with it.
                int held = TapeNamed(b, Climate5Model + "-held");
                Use(b, held, b.Weather.Tape.FirstDay + 0.1);
                Vec3d sun = b.WalkerSky.SunDirection;
                yield return OrbitShot(b, "o09-climate5-held-under-the-sun-with-cloud", sun, 3.2f);
                b.Weather.Layers = GlobeWeatherLayers.All & ~GlobeWeatherLayers.Cloud;
                yield return OrbitShot(b, "o09-climate5-held-under-the-sun-CLOUD-HIDDEN", sun, 3.2f);
                b.Weather.Layers = GlobeWeatherLayers.All;
                b.Orrery.Facing = null;
                b.SetOrrery(false);
            }

            if (all || Part(parts, "c5films"))
            {
                yield return Climate5OrbitFilms(b);
            }

            if (all || Part(parts, "c5currents"))
            {
                yield return Climate5CurrentFilms(b);
            }

            if (all || Part(parts, "c5ground"))
            {
                yield return TurningDayFilm(b, route, Climate5Model + "-turning", "film-climate5-turning-day-at-the-lookout");
            }

            if (all || Part(parts, "c5ground") || Part(parts, "c5shores"))
            {
                yield return Climate5Shores(b);
            }
            else if (Part(parts, "c5ice"))
            {
                int held = TapeNamed(b, Climate5Model + "-held");
                double t = b.Weather.Tape.FirstDay + 1.0;
                Use(b, held, t);
                yield return SolidIce(b, t, b.Weather.Tape.Frame(b.Weather.Tape.FrameIndexAt(t)).SubSolar, b.World.Atlas, b.World.Radius);
            }
        }

        /// <summary>From orbit over the hamlet, the world's own frame: the turning week at one game day a second (7 s), the release tape whole at one game day a second.</summary>
        private static IEnumerator Climate5OrbitFilms(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            b.SetOrrery(true);
            b.Orrery.Facing = b.World.Field.Spawn.Position;
            b.Orrery.FacingDistance = 3.2f;
            foreach (string kind in new[] { "turning", "release" })
            {
                int tape = TapeNamed(b, Climate5Model + "-" + kind);
                double t0 = wx.Tape.FirstDay, t1 = wx.Tape.LastDay;
                int frames = (int)Math.Round((t1 - t0) * 24.0) + 1;
                yield return GcmOrbitFilm(b, tape, "film-orbit-climate5-" + kind + "-1-day-a-second", frames,
                    i => t0 + i / 24.0,
                    i => string.Format(ci, "the {0} tape from orbit   1 game day a second   sea ice and lying snow drawn", kind));
            }

            b.Orrery.Facing = null;
            b.SetOrrery(false);
        }

        /// <summary>
        /// The currents' dev view from orbit: 10 s on the turning tape and on the held tape, each at
        /// one instant (the streaks move by the view's own clock, at the stated exaggeration), facing
        /// the sea where the current runs fastest; a still of each.
        /// </summary>
        private static IEnumerator Climate5CurrentFilms(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            b.SetOrrery(true);
            foreach (string kind in new[] { "turning", "held" })
            {
                int tape = TapeNamed(b, Climate5Model + "-" + kind);
                double t = wx.Tape.FirstDay + (kind == "turning" ? 2.5 : 1.0);
                Use(b, tape, t);
                Vec3d facing = FastestCurrent(wx.Query, t, out double speed);
                b.Orrery.Facing = facing;
                b.Orrery.FacingDistance = 3.2f;
                wx.OrbitCurrents = true;
                string dir = Path.Combine(_dir, "film-orbit-climate5-" + kind + "-currents-dev-view");
                Directory.CreateDirectory(dir);
                const int frames = 240;
                for (int i = 0; i < frames; i++)
                {
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)),
                        string.Format(ci, "CURRENTS DEV VIEW (not the world's look)   {0}   day {1:F2}   streaks moved at {2:F0}x the current's speed (walked m per real second)   cloud hidden",
                            wx.TapeName, t, GlobeWeatherOrbit.CurrentExaggeration), 4);
                }

                yield return OrbitShot(b, "o08-" + Climate5Model + "-" + kind + "-currents-DEV-VIEW", facing, 3.2f);
                Debug.Log(string.Format(ci, "[GlobeWeather] FILM currents dev view on {0} at day {1:F2}: {2} frames, facing lat {3:F1} lon {4:F1} where the current runs {5:F2} m/s; exaggeration {6:F0}",
                    wx.TapeName, t, frames, GlobeGeodesy.LatitudeOf(facing) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(facing) / GlobeGeodesy.Degrees, speed, GlobeWeatherOrbit.CurrentExaggeration));
                wx.OrbitCurrents = false;
            }

            b.Orrery.Facing = null;
            b.SetOrrery(false);
        }

        private static Vec3d FastestCurrent(WeatherQuery q, double t, out double fastest)
        {
            fastest = 0.0;
            Vec3d best = new Vec3d(0.0, 0.0, 1.0);
            const int n = 6000;
            for (int i = 0; i < n; i++)
            {
                double y = 1.0 - 2.0 * (i + 0.5) / n, r = Math.Sqrt(1.0 - y * y), ph = i * 2.399963229728653;
                var up = new Vec3d(r * Math.Sin(ph), y, r * Math.Cos(ph));
                SeaState s = q.Ocean(up, t);
                double speed = Math.Sqrt(s.CurrentEast * s.CurrentEast + s.CurrentNorth * s.CurrentNorth);
                if (s.Sea > 0.5 && speed > fastest)
                {
                    fastest = speed;
                    best = up;
                }
            }

            return best;
        }

        /// <summary>
        /// The held world on the ground at the sea: a shore under the sun (land a few metres up, open
        /// sea 150 m off, within 25 degrees of the sun's point), and a shore at the ice edge in daylight
        /// (the sea's ice cover 0.3 to 0.8, the sun at least 4 degrees up), each looking out to sea.
        /// </summary>
        private static IEnumerator Climate5Shores(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            int held = TapeNamed(b, Climate5Model + "-held");
            double t = wx.Tape.FirstDay + 1.0;
            Use(b, held, t);
            Vec3d sun = wx.Tape.Frame(wx.Tape.FrameIndexAt(t)).SubSolar;   // the ground frame, as the atlas and the query
            HeightAtlas atlas = b.World.Atlas;
            double rw = b.World.Radius;
            foreach (string kind in new[] { "under-the-sun", "at-the-ice-edge" })
            {
                bool icy = kind == "at-the-ice-edge";
                double bestScore = double.NegativeInfinity;
                Vec3d bestAt = Vec3d.Zero, bestSea = Vec3d.Zero;
                const int n = 60000;
                for (int i = 0; i < n; i++)
                {
                    double y = 1.0 - 2.0 * (i + 0.5) / n, r = Math.Sqrt(1.0 - y * y), ph = i * 2.399963229728653;
                    var up = new Vec3d(r * Math.Sin(ph), y, r * Math.Cos(ph));
                    double se = Vec3d.Dot(up, sun);
                    if (icy ? se < Math.Sin(4.0 * GlobeGeodesy.Degrees) : se < Math.Cos(25.0 * GlobeGeodesy.Degrees))
                    {
                        continue;
                    }

                    double h = atlas.HeightAt(up);
                    if (h < 1.0 || h > 8.0)
                    {
                        continue;
                    }

                    GlobeWeatherMaps.Axes(up, out Vec3d e0, out Vec3d n0);
                    for (int k = 0; k < 8; k++)
                    {
                        double bear = k * Math.PI / 4.0;
                        Vec3d sea = GlobeWeatherMaps.PlaceAt(up, e0, n0, 150.0 * Math.Sin(bear), 150.0 * Math.Cos(bear), rw);
                        if (atlas.HeightAt(sea) > -3.0)
                        {
                            continue;
                        }

                        SeaState s = wx.Query.Ocean(sea, t);
                        double score = icy ? (s.IceFraction >= 0.3 && s.IceFraction <= 0.8 ? se - Math.Abs(s.IceFraction - 0.55) : double.NegativeInfinity) : se;
                        if (score > bestScore)
                        {
                            bestScore = score;
                            bestAt = up;
                            bestSea = sea;
                        }
                    }
                }

                if (double.IsNegativeInfinity(bestScore))
                {
                    Debug.Log("[GlobeWeather] SHORE " + kind + ": none found on " + wx.TapeName);
                    continue;
                }

                SeaState here = wx.Query.Ocean(bestSea, t);
                Debug.Log(string.Format(ci, "[GlobeWeather] SHORE {0} on {1} day {2:F2}: lat {3:F2} lon {4:F2}, ground {5:F1} m, the sun {6:F1} deg up; the sea 150 m off: ice {7:P0}, current {8:F3} m/s east {9:F3} m/s north, surface {10:F1} C",
                    kind, wx.TapeName, t, GlobeGeodesy.LatitudeOf(bestAt) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(bestAt) / GlobeGeodesy.Degrees, atlas.HeightAt(bestAt),
                    Math.Asin(Math.Max(-1.0, Math.Min(1.0, Vec3d.Dot(bestAt, sun)))) / GlobeGeodesy.Degrees, here.IceFraction, here.CurrentEast, here.CurrentNorth, here.SeaTemperature));
                // Stand at the water's edge (4 m back from it), so the sea fills the view.
                bestAt = WaterEdge(atlas, bestAt, bestSea, rw);
                b.SetEyeView(true);
                yield return Settle(b, Looking(bestAt, bestSea));
                b.SetPitch(-3f);
                yield return Shoot(b, "g10-climate5-held-shore-" + kind, true);
                b.SetPitch(-10f);
                yield return Shoot(b, "g10-climate5-held-shore-" + kind + "-looking-down", true);
                if (icy)
                {
                    yield return ShoreWalk(b, bestAt, bestSea, rw);
                }

                b.SetEyeView(false);
            }

            yield return SolidIce(b, t, sun, atlas, rw);
        }

        /// <summary>10 s walking along the ice-edge shore at the walk's running pace (6 m/s), looking out over the sea a little ahead.</summary>
        private static IEnumerator ShoreWalk(GlobeProtoBootstrap b, Vec3d at, Vec3d sea, double rw)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            HeightAtlas atlas = b.World.Atlas;
            Vec3d toSea = GlobeGeodesy.Towards(at, sea);
            Vec3d along = Vec3d.Cross(at, toSea).Normalized();
            string dir = Path.Combine(_dir, "film-climate5-held-ice-edge-walking-the-shore");
            Directory.CreateDirectory(dir);
            Vec3d p = at;
            const int frames = 240;
            for (int i = 0; i < frames; i++)
            {
                // Along the shore, kept at the water's edge (4 m back) as the coast bends.
                Vec3d next = GlobeGeodesy.Step(p, along, 0.25 / rw).Normalized();
                Vec3d seaward = GlobeWeatherMaps.PlaceAt(next, along, Vec3d.Cross(along, next).Normalized(), 0.0, 120.0, rw);
                if (Vec3d.Dot(GlobeGeodesy.Towards(next, seaward), toSea) < 0.0)
                {
                    seaward = GlobeWeatherMaps.PlaceAt(next, along, Vec3d.Cross(next, along).Normalized(), 0.0, 120.0, rw);
                }

                p = atlas.HeightAt(next) > 0.2 ? WaterEdge(atlas, next, seaward, rw) : p;
                Vec3d look = GlobeWeatherMaps.PlaceAt(p, along, GlobeGeodesy.Towards(p, seaward), 60.0, 150.0, rw);
                b.Teleport(Looking(p, look));
                b.SetPitch(-4f);
                yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)), FilmLabel(b, "walking the shore at the ice edge (6 m/s)"));
            }

            Debug.Log(string.Format(ci, "[GlobeWeather] FILM shore walk at the ice edge: {0} frames, {1:F0} m along the shore", frames, GlobeGeodesy.Angle(at, p) * rw));
        }

        /// <summary>From <paramref name="land"/> toward <paramref name="sea"/> in 1 m steps (to 200 m) to the first ground under 0.2 m: the place 4 m short of it (or <paramref name="land"/> if none).</summary>
        private static Vec3d WaterEdge(HeightAtlas atlas, Vec3d land, Vec3d sea, double rw)
        {
            Vec3d dir = GlobeGeodesy.Towards(land, sea);
            for (int m = 1; m <= 200; m++)
            {
                Vec3d p = GlobeGeodesy.Step(land, dir, m / rw).Normalized();
                if (atlas.HeightAt(p) < 0.2)
                {
                    return GlobeGeodesy.Step(land, dir, Math.Max(0.0, m - 4.0) / rw).Normalized();
                }
            }

            return land;
        }

        /// <summary>A still standing on solid sea ice (cover above 0.97, 400 m from any land, the sun at least 10 degrees up), looking out where the sea runs farthest.</summary>
        private static IEnumerator SolidIce(GlobeProtoBootstrap b, double t, Vec3d sun, HeightAtlas atlas, double rw)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            const int n = 40000;
            double best = double.NegativeInfinity;
            Vec3d at = Vec3d.Zero, look = Vec3d.Zero;
            for (int i = 0; i < n; i++)
            {
                double y = 1.0 - 2.0 * (i + 0.5) / n, r = Math.Sqrt(1.0 - y * y), ph = i * 2.399963229728653;
                var up = new Vec3d(r * Math.Sin(ph), y, r * Math.Cos(ph));
                double se = Vec3d.Dot(up, sun);
                if (se < Math.Sin(10.0 * GlobeGeodesy.Degrees) || atlas.HeightAt(up) > -3.0 || wx.Query.Ocean(up, t).IceFraction < 0.97)
                {
                    continue;
                }

                GlobeWeatherMaps.Axes(up, out Vec3d e0, out Vec3d n0);
                bool clear = true;
                for (int k = 0; k < 8 && clear; k++)
                {
                    double bear = k * Math.PI / 4.0;
                    clear = atlas.HeightAt(GlobeWeatherMaps.PlaceAt(up, e0, n0, 400.0 * Math.Sin(bear), 400.0 * Math.Cos(bear), rw)) < 0.0;
                }

                if (!clear || se <= best)
                {
                    continue;
                }

                best = se;
                at = up;
                look = GlobeWeatherMaps.PlaceAt(up, e0, n0, 0.0, 1000.0, rw);
            }

            if (double.IsNegativeInfinity(best))
            {
                Debug.Log("[GlobeWeather] SOLID ICE: none found in daylight on " + wx.TapeName);
                yield break;
            }

            Debug.Log(string.Format(ci, "[GlobeWeather] SOLID ICE on {0} day {1:F2}: lat {2:F2} lon {3:F2}, the sun {4:F1} deg up, ice {5:P0}",
                wx.TapeName, t, GlobeGeodesy.LatitudeOf(at) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(at) / GlobeGeodesy.Degrees,
                Math.Asin(Math.Min(1.0, best)) / GlobeGeodesy.Degrees, wx.Query.Ocean(at, t).IceFraction));
            b.SetEyeView(true);
            yield return Settle(b, Looking(at, look));
            b.SetPitch(-3f);
            yield return Shoot(b, "g11-climate5-held-on-solid-ice-looking-out-to-sea", true);
            b.SetPitch(-25f);
            yield return Shoot(b, "g11-climate5-held-on-solid-ice-looking-down", true);
            yield return AlongARidge(b, at, t, rw);
            b.SetEyeView(false);
        }

        /// <summary>
        /// A still looking along a pressure ridge: the floe field (WeatherQuery.FloeWaves, as GlobeSea.shader
        /// evaluates it in the ice's own frame, carried by the current at the camera) searched within 150 m of
        /// <paramref name="near"/> for a ridge (the longest waves' zero line where the field stands high, in
        /// closed pack); the eye 14 m back along the ridge, looking along it, the still taken at once.
        /// </summary>
        private static IEnumerator AlongARidge(GlobeProtoBootstrap b, Vec3d near, double t, double rw)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            var waves = new float[4 * WeatherQuery.FloeWaveCount];
            wx.Query.FloeWaves(waves);
            SeaState sea0 = wx.Query.Ocean(near, t);
            Vec3d cur = GlobeCubeAtlas.WindVector(near, sea0.CurrentEast, sea0.CurrentNorth);
            // The ice drifts with the current in real seconds (GlobeSea.shader): the search is for the field
            // as it stands a second from now, and the still is taken at once (a few frames' settling).
            double clock = UnityEngine.Time.realtimeSinceStartup + 1.0;
            void Field(Vec3d up, out double g, out double gl)
            {
                Vec3d p = up * rw - cur * clock;
                double sg = 0.0, sl = 0.0;
                int nl = 0;
                for (int w = 0; w < WeatherQuery.FloeWaveCount; w++)
                {
                    double kx = waves[4 * w], ky = waves[4 * w + 1], kz = waves[4 * w + 2], ph = kx * p.X + ky * p.Y + kz * p.Z + waves[4 * w + 3];
                    sg += Math.Cos(ph);
                    if (Math.Sqrt(kx * kx + ky * ky + kz * kz) < 0.0628)
                    {
                        sl += Math.Sin(ph);
                        nl++;
                    }
                }

                g = sg / Math.Sqrt(0.5 * WeatherQuery.FloeWaveCount);
                gl = nl > 0 ? sl / Math.Sqrt(0.5 * nl) : 1.0;
            }

            GlobeWeatherMaps.Axes(near, out Vec3d e, out Vec3d n);
            double best = double.MaxValue, minGl = double.MaxValue;
            int high = 0, tried = 0;
            Vec3d ridge = Vec3d.Zero, along = Vec3d.Zero;
            for (double x = -150.0; x <= 150.0; x += 0.75)
            {
                for (double y = -150.0; y <= 150.0; y += 0.75)
                {
                    double d = Math.Sqrt(x * x + y * y);
                    if (d < 10.0 || d > 150.0)
                    {
                        continue;
                    }

                    Vec3d up = GlobeWeatherMaps.PlaceAt(near, e, n, x, y, rw);
                    Field(up, out double g, out double gl);
                    tried++;
                    high += g >= 1.1 ? 1 : 0;
                    minGl = Math.Min(minGl, Math.Abs(gl));
                    if (g < 1.05 || Math.Abs(gl) > 0.03 || d >= best || wx.Query.Ocean(up, t).IceFraction < 0.9)
                    {
                        continue;
                    }

                    Field(GlobeWeatherMaps.PlaceAt(near, e, n, x + 0.2, y, rw), out _, out double gx);
                    Field(GlobeWeatherMaps.PlaceAt(near, e, n, x, y + 0.2, rw), out _, out double gy);
                    double dx = gx - gl, dy = gy - gl, len = Math.Sqrt(dx * dx + dy * dy);
                    if (len < 1e-9)
                    {
                        continue;
                    }

                    best = d;
                    ridge = up;
                    along = (e * (-dy / len) + n * (dx / len)).Normalized();
                }
            }

            if (best == double.MaxValue)
            {
                Debug.Log(string.Format(ci, "[GlobeWeather] RIDGE: none found within 150 m ({0} places tried, {1} with the field high, least |gl| {2:G3})", tried, high, minGl));
                yield break;
            }

            Vec3d from = GlobeGeodesy.Step(ridge, along, -14.0 / rw).Normalized();
            Vec3d to = GlobeGeodesy.Step(ridge, along, 30.0 / rw).Normalized();
            Debug.Log(string.Format(ci, "[GlobeWeather] RIDGE at lat {0:F4} lon {1:F4}, {2:F0} m from the solid-ice spot; the eye 14 m back along it; the ice there {3:P0}",
                GlobeGeodesy.LatitudeOf(ridge) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(ridge) / GlobeGeodesy.Degrees, best, wx.Query.Ocean(ridge, t).IceFraction));
            b.Teleport(Looking(from, to));
            b.SetPitch(-8f);
            yield return Shoot(b, "g12-climate5-held-on-solid-ice-along-a-pressure-ridge", true, 6);
        }
    }
}
