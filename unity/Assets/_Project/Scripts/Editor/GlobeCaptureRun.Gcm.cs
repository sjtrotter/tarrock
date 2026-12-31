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
    /// The multi-level atmosphere's tapes (tools/climate-vectors/gcm-tape.mjs: gcm-held, gcm-turning,
    /// gcm-release) in the prototype: from orbit (stills o01 to o06; the turning tape filmed at 0.35
    /// and at 1 game day a second, the release tape whole), and on the ground (the turning tape's day
    /// at the lookout, its wettest passage at the hamlet or the lookout as a film and six stills, the
    /// held world at the hamlet and the lookout). The tapes' own weather throughout: no overrides.
    /// Parts gcmorbit, gcmfilms, gcmground, gcmdaylight (the wettest daylight passage too), or gcm for all four.
    /// </summary>
    internal static partial class GlobeCaptureRun
    {
        private const string GcmModel = "gcm";

        private static IEnumerator GcmRound(GlobeProtoBootstrap b, string parts, GlobeRoute route, GlobePose hamletView, Vec3d hamlet)
        {
            bool all = Part(parts, "gcm");
            if (TapeNamed(b, GcmModel + "-held") < 0 || TapeNamed(b, GcmModel + "-turning") < 0 || TapeNamed(b, GcmModel + "-release") < 0)
            {
                Debug.LogError("[GlobeWeather] the gcm tapes are missing: run node tools/climate-vectors/tape.mjs --model gcm");
                _failures++;
                yield break;
            }

            if (all || Part(parts, "gcmorbit"))
            {
                b.SetOrrery(true);
                yield return OrbitStillsOf(b, GcmModel, false);
                b.Orrery.Facing = null;
                b.SetOrrery(false);
            }

            if (all || Part(parts, "gcmfilms"))
            {
                yield return GcmOrbitFilms(b);
            }

            if (all || Part(parts, "gcmground"))
            {
                yield return GcmGround(b, route, hamletView, hamlet);
            }

            if (all || Part(parts, "gcmdaylight"))
            {
                GlobeSite look = route.Site(GlobeSiteKind.Lookout);
                Vec3d village = route.Road.PointAt(route.Road.Length - 80.0 / R);
                Vec3d from = ClearSight(b.World.Atlas, look.Place, village);
                yield return GcmPassage(b, hamletView, new GlobePose(from, GlobeGeodesy.Towards(from, village)), true);
            }
        }

        /// <summary>
        /// From orbit, over the hamlet in the world's own frame: the turning tape whole in 20 s (0.35
        /// game days a second), the turning tape at 1 game day a second played three times through
        /// (21 s; the weather jumps where the tape starts again), and the release tape whole in 20 s.
        /// </summary>
        private static IEnumerator GcmOrbitFilms(GlobeProtoBootstrap b)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            b.SetOrrery(true);
            Vec3d over = b.World.Field.Spawn.Position;
            b.Orrery.Facing = over;
            b.Orrery.FacingDistance = 3.2f;

            int turning = TapeNamed(b, GcmModel + "-turning");
            WeatherTape tape = wx.Tape;
            double t0 = tape.FirstDay, t1 = tape.LastDay;
            yield return GcmOrbitFilm(b, turning, "film-orbit-gcm-turning", FilmFrames,
                i => t0 + (t1 - t0) * i / (FilmFrames - 1),
                i => string.Format(ci, "the turning tape from orbit   {0:F2} game days a second", (t1 - t0) / 20.0));

            double span = t1 - t0;
            int loopFrames = (int)Math.Round(3.0 * span * 24.0);
            yield return GcmOrbitFilm(b, turning, "film-orbit-gcm-turning-1-day-a-second-3-loops", loopFrames,
                i => t0 + ((double)i / 24.0) % span,
                i => string.Format(ci, "the turning tape from orbit   1 game day a second   loop {0} of 3", 1 + (int)Math.Floor(i / 24.0 / span)));

            int release = TapeNamed(b, GcmModel + "-release");
            tape = wx.Tape;
            double r0 = tape.FirstDay, r1 = tape.LastDay;
            yield return GcmOrbitFilm(b, release, "film-orbit-gcm-release", FilmFrames,
                i => r0 + (r1 - r0) * i / (FilmFrames - 1),
                i => string.Format(ci, "the release tape from orbit   {0:F2} game days a second   sun {1}", (r1 - r0) / 20.0, b.Sky.Stamps.Sun.HasValue && r0 + (r1 - r0) * i / (FilmFrames - 1) >= b.Sky.Stamps.Sun.Value ? "free" : "held"));

            b.Orrery.Facing = null;
            b.SetOrrery(false);
        }

        private static IEnumerator GcmOrbitFilm(GlobeProtoBootstrap b, int tape, string name, int frames, Func<int, double> dayOf, Func<int, string> what)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            string dir = Path.Combine(_dir, name);
            Directory.CreateDirectory(dir);
            Use(b, tape, dayOf(0));
            for (int i = 0; i < frames; i++)
            {
                double t = dayOf(i);
                wx.LoadSky(b.Sky, t, false);
                yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)),
                    string.Format(ci, "{0}   {1} ({2})   day {3:F2}", what(i), wx.TapeName, wx.Tape.Model, t), 4);
            }

            Debug.Log(string.Format(ci, "[GlobeWeather] FILM {0}: {1} frames, tape day {2:F2} to {3:F2}", name, frames, dayOf(0), dayOf(frames - 1)));
        }

        /// <summary>
        /// On the ground: the turning tape's day at the lookout; the turning tape searched at the
        /// hamlet and at the lookout every 10 game minutes for its wettest 6 hours (the place's own
        /// rain, the query's sample), filmed from an hour before to an hour after (20 s) where it is
        /// wetter, with six stills through it; the held world at the hamlet and the lookout.
        /// </summary>
        private static IEnumerator GcmGround(GlobeProtoBootstrap b, GlobeRoute route, GlobePose hamletView, Vec3d hamlet)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            GlobeSite look = route.Site(GlobeSiteKind.Lookout);
            Vec3d village = route.Road.PointAt(route.Road.Length - 80.0 / R);
            Vec3d from = ClearSight(b.World.Atlas, look.Place, village);
            var lookoutView = new GlobePose(from, GlobeGeodesy.Towards(from, village));

            yield return TurningDayFilm(b, route, GcmModel + "-turning", "film-gcm-turning-day-at-the-lookout");

            yield return GcmPassage(b, hamletView, lookoutView, false);

            // ---- The held world at the hamlet and the lookout, a day into the tape.
            {
                int held = TapeNamed(b, GcmModel + "-held");
                Use(b, held, wx.Tape.FirstDay + 1.0);
                b.SetEyeView(true);
                yield return Settle(b, hamletView);
                b.SetPitch(3f);
                yield return Shoot(b, "g01-gcm-held-hamlet", true);
                yield return Settle(b, lookoutView);
                b.SetPitch(6f);
                yield return Shoot(b, "g01-gcm-held-lookout", true);
                b.SetEyeView(false);
            }
        }

        /// <summary>The sun's least height (its sine) for a daylight passage: 10 degrees.</summary>
        private const double MinDaylightSine = 0.17364817766693;

        /// <summary>
        /// The turning tape searched at the hamlet and at the lookout every 10 game minutes for its
        /// wettest 6 hours (the place's own rain, the query's sample; with <paramref name="daylight"/>,
        /// only windows with the sun above 10 degrees throughout), filmed from an hour before to an
        /// hour after (20 s) where it is wetter, with six stills through it.
        /// </summary>
        private static IEnumerator GcmPassage(GlobeProtoBootstrap b, GlobePose hamletView, GlobePose lookoutView, bool daylight)
        {
            GlobeWeather wx = b.Weather;
            CultureInfo ci = CultureInfo.InvariantCulture;
            int turning = TapeNamed(b, GcmModel + "-turning");
            WeatherTape tape = wx.Tape;
            WeatherQuery q = wx.Query;
            const double step = 1.0 / 144.0;
            const int window = 36;
            int n = (int)Math.Floor((tape.LastDay - tape.FirstDay) / step) + 1;
            string[] names = { "hamlet", "lookout" };
            Vec3d[] ups = { hamletView.Position.Normalized(), lookoutView.Position.Normalized() };
            WeatherPlace[] places = { PlaceAt(b, hamletView.Position), PlaceAt(b, lookoutView.Position) };
            string kind = daylight ? "wettest daylight passage" : "wettest passage";
            string tag = daylight ? "wettest-daylight" : "wettest";
            double bestTotal = -1.0, bestStart = tape.FirstDay;
            int bestPlace = 0;
            for (int k = 0; k < places.Length; k++)
            {
                var local = new double[n];
                var cell = new double[n];
                var lit = new bool[n];
                double wetLocal = 0.0, wetCell = 0.0, peakLocal = 0.0, peakCell = 0.0, totalLocal = 0.0, totalCell = 0.0;
                for (int i = 0; i < n; i++)
                {
                    double t = tape.FirstDay + i * step;
                    LocalWeather s = q.Sample(places[k], t);
                    LocalWeather m = q.Mean(places[k], t);
                    local[i] = s.RainRate + s.SnowRate;
                    int fi = Math.Max(0, Math.Min(tape.FrameCount - 1, (int)Math.Round((t - tape.FirstDay) * 24.0)));
                    lit[i] = Vec3d.Dot(ups[k], tape.Frame(fi).SubSolar) > MinDaylightSine;
                    cell[i] = m.RainRate + m.SnowRate;
                    wetLocal += local[i] > 0.05 ? step * 24.0 : 0.0;
                    wetCell += cell[i] > 0.05 ? step * 24.0 : 0.0;
                    peakLocal = Math.Max(peakLocal, local[i]);
                    peakCell = Math.Max(peakCell, cell[i]);
                    totalLocal += local[i] * step * 24.0;
                    totalCell += cell[i] * step * 24.0;
                }

                double winBest = -1.0, winCell = 0.0;
                int winAt = 0;
                for (int i = 0; i + window <= n; i++)
                {
                    double sum = 0.0, sumCell = 0.0;
                    bool allLit = true;
                    for (int j = i; j < i + window; j++)
                    {
                        allLit &= lit[j];
                        sum += local[j] * step * 24.0;
                        sumCell += cell[j] * step * 24.0;
                    }

                    if ((allLit || !daylight) && sum > winBest)
                    {
                        winBest = sum;
                        winCell = sumCell;
                        winAt = i;
                    }
                }

                Debug.Log(string.Format(ci, "[GlobeWeather] GCM RAIN at the {0} over {1} ({2:F2} days, every 10 game minutes): the place's own rain (sampled) {3:F2} mm in all, {4:F1} h above 0.05 mm/h, peak {5:F2} mm/h; the cells' mean {6:F2} mm, {7:F1} h above 0.05 mm/h, peak {8:F2} mm/h; the {13} 6 h from day {9:F3} to {10:F3}: {11:F2} mm here ({12:F2} mm the cells' mean)",
                    names[k], wx.TapeName, tape.LastDay - tape.FirstDay, totalLocal, wetLocal, peakLocal, totalCell, wetCell, peakCell,
                    tape.FirstDay + winAt * step, tape.FirstDay + (winAt + window) * step, winBest, winCell, daylight ? "wettest daylight (the sun above 10 degrees throughout)" : "wettest"));
                if (winBest > bestTotal)
                {
                    bestTotal = winBest;
                    bestStart = tape.FirstDay + winAt * step;
                    bestPlace = k;
                }
            }

            {
                double ws = bestStart, we = bestStart + window * step;
                double f0 = Math.Max(tape.FirstDay, ws - 1.0 / 24.0), f1 = Math.Min(tape.LastDay, we + 1.0 / 24.0);
                GlobePose view = bestPlace == 0 ? hamletView : lookoutView;
                float pitch = bestPlace == 0 ? 4f : 6f;
                string place = names[bestPlace];
                string dir = Path.Combine(_dir, "film-gcm-turning-" + tag + "-passage-at-the-" + place);
                Directory.CreateDirectory(dir);
                Use(b, turning, f0);
                b.SetEyeView(true);
                yield return Settle(b, view);
                b.SetPitch(pitch);
                for (int i = 0; i < FilmFrames; i++)
                {
                    double t = f0 + (f1 - f0) * i / (FilmFrames - 1);
                    wx.LoadSky(b.Sky, t, false);
                    yield return FilmFrame(b, Path.Combine(dir, string.Format(ci, "{0:0000}.png", i)), FilmLabel(b, "the " + kind + " of the turning tape at the " + place));
                }

                Debug.Log(string.Format(ci, "[GlobeWeather] FILM gcm {8} at the {0}: {1} frames, tape day {2:F3} to {3:F3} ({4:F1} game hours in 20 s); its 6 h {5:F3} to {6:F3} gave {7:F2} mm here",
                    place, FilmFrames, f0, f1, (f1 - f0) * 24.0, ws, we, bestTotal, kind));
                for (int i = 0; i < 6; i++)
                {
                    double t = ws + (we - ws) * i / 5.0;
                    Use(b, turning, t);
                    yield return Settle(b, view);
                    b.SetPitch(pitch);
                    yield return Shoot(b, string.Format(ci, "{3}-gcm-turning-{4}-at-the-{0}-{1}of6-day{2:F3}", place, i + 1, t, daylight ? "g03" : "g02", tag), true);
                }

                b.SetEyeView(false);
            }

        }
    }
}
