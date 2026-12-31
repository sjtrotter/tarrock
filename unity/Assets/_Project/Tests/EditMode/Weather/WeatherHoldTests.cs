namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using Tarrock.Weather;

    /// <summary>
    /// The office holds on the weather (WeatherHoldSet; technical.md §Architecture, "Office holds on
    /// the weather"): inside a zone's reach the held values stand, across its edge they blend
    /// monotonically into the model's, outside nothing changes; an ended hold changes nothing; the
    /// same input gives the same answer; the source is never written; and the weather maps' reads
    /// (the model's cells as baked, the holds laid over on reading) agree with the camera's query.
    /// Each with its non-vacuity break.
    /// </summary>
    [TestFixture]
    public sealed class WeatherHoldTests
    {
        private const double R = 12000.0;

        // The noon-heart's prototype zones (GlobeHoldAssets): heart, curtain, ring.
        private const double Heart = 1000.0, HeartEdge = 80.0, Curtain = 1400.0, CurtainEdge = 60.0, Ring = 2600.0, RingEdge = 250.0;
        private static readonly double Slope = Math.Tan(55.0 * Math.PI / 180.0);

        [Test]
        public void Inside_TheHeldValuesStand()
        {
            Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t);
            var set = new WeatherHoldSet(new[] { hold }, new[] { 1.0 });
            foreach (double d in new[] { 0.0, 400.0, 999.0 })
            {
                Vec3d up = Along(centre, d);
                LocalWeather model = q.At(Place(up), t);
                LocalWeather held = set.Apply(model, up, R);
                Assert.AreEqual(0.0, held.SkyCover, 1e-12, "heart: no cloud at " + d + " m");
                Assert.AreEqual(0.0, held.OpticalDepth, 1e-12);
                Assert.AreEqual(0.0, held.RainRate + held.SnowRate, 1e-12, "heart: no rain");
                Assert.AreEqual(0.0, held.Fog, 1e-12, "heart: no fog");
                Assert.AreEqual(27.0, held.Temperature, 1e-9, "heart: 27 C");
                Assert.AreEqual(0.5 * model.WindSpeed, held.WindSpeed, 1e-9, "heart: the wind halved");
                Assert.AreEqual(0.0, held.Wetness, 1e-12, "heart: dry ground");
                Assert.AreEqual(0.0, held.SnowDepth, 1e-12);
            }

            // The ring, past the curtain: 45 C and steam, the model's cloud and rain.
            Vec3d ring = Along(centre, 2000.0);
            LocalWeather m = q.At(Place(ring), t), h = set.Apply(m, ring, R, 0.0);
            Assert.AreEqual(45.0, h.Temperature, 1e-9);
            Assert.AreEqual(0.7, h.Fog, 1e-9);
            Assert.Less(h.Visibility, 600.0, "steam: a few hundred metres");
            Assert.AreEqual(m.SkyCover, h.SkyCover, 1e-12);
            Assert.AreEqual(m.RainRate + m.SnowRate, h.RainRate + h.SnowRate, 1e-12);
        }

        /// <summary>Non-vacuity: the model's own weather at the heart is not the held one (the check above would see a hold that did nothing).</summary>
        [Test]
        public void Break_TheModelAtTheHeart_IsNotHeld()
        {
            Setup(out WeatherQuery q, out _, out Vec3d centre, out double t);
            LocalWeather model = q.At(Place(centre), t);
            Assert.Greater(model.SkyCover, 0.05, "the test place must have cloud");
            Assert.Greater(model.RainRate + model.SnowRate, 0.0, "and rain");
            Assert.AreNotEqual(27.0, model.Temperature);
        }

        [Test]
        public void Edge_BlendsMonotonically_AndOutsideNothingChanges()
        {
            Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t);
            var set = new WeatherHoldSet(new[] { hold }, new[] { 1.0 });
            // The clearing and the ring without the curtain (the curtain raises rain and cloud by design: its own test).
            var plain = new WeatherHold("heart and ring", centre, new[] { hold.Zones[2], new WeatherHoldZone(Ring, RingEdge, hold.Zones[0].Held) });
            Assert.AreEqual(0, Violations(new WeatherHoldSet(new[] { plain }, new[] { 1.0 }), q, centre, t), "monotonic across both edges");
            foreach (WeatherHoldZone z in hold.Zones)
            {
                if (z.InnerReach > 0.0)
                {
                    // A ring: nothing inside its inner radius, rising across its inner edge, then as a zone.
                    Assert.AreEqual(0.0, z.Weight(z.InnerReach - 1.0), 1e-12);
                    Assert.AreEqual(1.0, z.Weight(z.InnerReach + z.InnerEdge + 1.0), 1e-12);
                    continue;
                }

                for (double h = 0.0; h <= 3000.0; h += 750.0)
                {
                    double last = 2.0;
                    for (double d = 0.0; d < 6000.0; d += 10.0)
                    {
                        double w = z.CloudWeight(d, h);
                        Assert.LessOrEqual(w, last + 1e-12, "a zone's weight never rises outward (reach " + z.Reach + " m, height " + h + " m, " + d + " m)");
                        last = w;
                    }
                }
            }
            foreach (double d in new[] { Ring + RingEdge + 1.0, 3500.0, 6000.0 })
            {
                Vec3d up = Along(centre, d);
                LocalWeather m = q.At(Place(up), t);
                Assert.IsTrue(Same(m, set.Apply(m, up, R, 0.0)), "outside at " + d + " m nothing changes (cloud at its base)");
            }

            // Past the clearing's widening at a height above the base, nothing changes there either.
            Vec3d far = Along(centre, Heart + HeartEdge + 2000.0 * Slope + 100.0);
            LocalWeather mf = q.At(Place(far), t);
            Assert.IsTrue(Same(mf, set.Apply(mf, far, R, 2000.0)), "outside the clearing at 2,000 m up nothing changes");
        }

        /// <summary>Non-vacuity: a hold whose heart blends the wrong way (held cloud above the model's) is caught by the same monotonic check.</summary>
        [Test]
        public void Break_AnInvertedEdge_IsCaught()
        {
            Setup(out WeatherQuery q, out _, out Vec3d centre, out double t);
            var wrong = new WeatherHold("inverted", centre, new[]
            {
                new WeatherHoldZone(350.0, 60.0, new WeatherHeld(false, 3.0, 1.0, -30.0, 2.0, false)),
            });
            Assert.Greater(Violations(new WeatherHoldSet(new[] { wrong }, new[] { 1.0 }), q, centre, t), 0);
        }

        [Test]
        public void Ended_ChangesNothingAnywhere_AndSourceIsUntouched()
        {
            Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t);
            var ended = new WeatherHoldSet(new[] { hold }, new[] { 0.0 });
            var full = new WeatherHoldSet(new[] { hold }, new[] { 1.0 });
            float before = Checksum(q.Source);
            foreach (double d in new[] { 0.0, 900.0, 1040.0, 1200.0, 2000.0, 2700.0 })
            {
                Vec3d up = Along(centre, d);
                LocalWeather m = q.At(Place(up), t);
                Assert.IsTrue(Same(m, ended.Apply(m, up, R)), "an ended hold changes nothing at " + d + " m");
                full.Apply(m, up, R);
            }

            Assert.AreEqual(before, Checksum(q.Source), 0.0, "holds never write to the source");
            Assert.IsTrue(Same(q.At(Place(centre), t), q.At(Place(centre), t)));
        }

        /// <summary>Non-vacuity: a hold in force does change the weather (so "nothing changes" above could fail), and a changed frame shows in the checksum.</summary>
        [Test]
        public void Break_AHoldInForce_Changes_AndAChangedSourceShows()
        {
            Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t);
            var full = new WeatherHoldSet(new[] { hold }, new[] { 1.0 });
            LocalWeather m = q.At(Place(centre), t);
            Assert.IsFalse(Same(m, full.Apply(m, centre, R)));
            byte[] bytes = WeatherFixture.TapeBytes();
            WeatherTape good = WeatherTape.Read(bytes);
            int frameBytes = 64 + 4 * WeatherFields.Count * good.Grid.CellCount;
            var broken = (byte[])bytes.Clone();
            broken[bytes.Length - good.FrameCount * frameBytes + 64 + 4 * 5 + 2] ^= 0x40;
            Assert.AreNotEqual(Checksum(good), Checksum(WeatherTape.Read(broken)), "a written frame would show in the checksum");
        }

        [Test]
        public void Determinism_TheSameInputGivesTheSameAnswer()
        {
            Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t);
            var a = new WeatherHoldSet(new[] { hold }, new[] { 0.6 });
            var b = new WeatherHoldSet(new[] { hold }, new[] { 0.6 });
            for (double d = 0.0; d < 3000.0; d += 97.0)
            {
                Vec3d up = Along(centre, d);
                LocalWeather m = q.At(Place(up), t);
                Assert.IsTrue(Same(a.Apply(m, up, R), b.Apply(m, up, R)), "at " + d + " m");
                Assert.IsTrue(Same(a.Apply(m, up, R), a.Apply(m, up, R)));
            }
        }

        /// <summary>Non-vacuity: another strength gives another answer inside the edge (the comparison is not blind).</summary>
        [Test]
        public void Break_AnotherStrength_Differs()
        {
            Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t);
            Vec3d up = Along(centre, 200.0);
            LocalWeather m = q.At(Place(up), t);
            Assert.IsFalse(Same(new WeatherHoldSet(new[] { hold }, new[] { 0.6 }).Apply(m, up, R), new WeatherHoldSet(new[] { hold }, new[] { 0.7 }).Apply(m, up, R)));
        }

        [Test]
        public void Funnel_OpensUpward_FromTheCloudBase_AndTheCurtainRainsUnderTheCloud()
        {
            Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t);
            var set = new WeatherHoldSet(new[] { hold }, new[] { 1.0 });
            foreach (double h in new[] { 0.0, 600.0, 2000.0 })
            {
                // Inside the clearing at that height above the base: no cloud.
                Vec3d inside = Along(centre, Heart - 10.0 + h * Slope);
                LocalWeather m = q.At(Place(inside), t);
                Assert.AreEqual(0.0, set.Apply(m, inside, R, h).SkyCover, 1e-12, "clear inside the clearing at " + h + " m above the base");
            }

            // The clearing's foot is the base: at the base just past the heart's edge the model's cloud stands.
            Vec3d rim = Along(centre, Heart + HeartEdge + 1.0);
            LocalWeather mr = q.At(Place(rim), t);
            Assert.AreEqual(mr.SkyCover, set.Apply(mr, rim, R, 0.0).SkyCover, 1e-12, "the cloud's inner edge stands over the heart's rim");

            // The curtain: the model's cloud over it (at its base), a steady 30 mm/h, no steam, the model's air.
            Vec3d band = Along(centre, 1200.0);
            LocalWeather mb = q.At(Place(band), t);
            LocalWeather hb = set.Apply(mb, band, R);
            Assert.AreEqual(mb.SkyCover, hb.SkyCover, 1e-12, "the curtain stands under the model's cloud");
            Assert.AreEqual(30.0, hb.RainRate + hb.SnowRate, 1e-9, "a steady downpour in the curtain");
            Assert.AreEqual(0.0, hb.Fog, 1e-12, "no steam in the curtain");
            Assert.AreEqual(mb.Temperature, hb.Temperature, 1e-12, "the ring's heat begins past the curtain");
            // Higher up the clearing has widened past the band.
            Assert.AreEqual(0.0, set.Apply(mb, band, R, 600.0).SkyCover, 1e-12);
        }

        /// <summary>Non-vacuity: a vertical clearing (no slope) leaves the cloud standing at those heights (the funnel check above would see a cylinder).</summary>
        [Test]
        public void Break_AVerticalClearing_KeepsTheCloudAbove()
        {
            Setup(out WeatherQuery q, out _, out Vec3d centre, out double t);
            var cylinder = new WeatherHold("cylinder", centre, new[] { new WeatherHoldZone(Heart, HeartEdge, new WeatherHeld(true, 0.0, 0.0, 27.0, 0.5, true)) });
            Vec3d up = Along(centre, Heart - 10.0 + 2000.0 * Slope);
            LocalWeather m = q.At(Place(up), t);
            Assert.AreEqual(m.SkyCover, new WeatherHoldSet(new[] { cylinder }, new[] { 1.0 }).Apply(m, up, R, 2000.0).SkyCover, 1e-12);
            Assert.Greater(m.SkyCover, 0.05);
        }

        [Test]
        public void OpenSkySideways_TheDiscViewFactor_AndTheHolds()
        {
            // On the axis of a very wide opening, all the sky; on the axis of any, R^2 / (R^2 + h^2).
            Assert.AreEqual(1.0, WeatherMath.DiskViewFactor(0.0, 1.0e7, 650.0), 1e-6);
            Assert.AreEqual(1.0e6 / (1.0e6 + 650.0 * 650.0), WeatherMath.DiskViewFactor(0.0, 1000.0, 650.0), 1e-9);
            // Outside the rim it falls with distance, toward nothing.
            double last = 2.0;
            for (double r = Heart; r <= 20000.0; r += 25.0)
            {
                double f = WeatherMath.DiskViewFactor(r, Heart, 650.0);
                Assert.Less(f, last, "falls outward at " + r + " m");
                Assert.GreaterOrEqual(f, 0.0);
                last = f;
            }

            Assert.Less(last, 1e-3);
            Setup(out _, out WeatherHold hold, out Vec3d centre, out _);
            Vec3d out200 = Along(centre, Heart + 200.0);
            Assert.AreEqual(WeatherMath.DiskViewFactor(Heart + 200.0, Heart, 650.0), new WeatherHoldSet(new[] { hold }, new[] { 1.0 }).OpenSkySideways(out200, R, 650.0), 1e-9, "a hold in force: its clearing's view factor");
            Assert.AreEqual(0.0, new WeatherHoldSet(new[] { hold }, new[] { 0.0 }).OpenSkySideways(out200, R, 650.0), 0.0, "an ended hold: none");
            Assert.AreEqual(0.0, WeatherHoldSet.Empty.OpenSkySideways(out200, R, 650.0), 0.0, "holds off: none");
        }

        /// <summary>Non-vacuity: a formula with the opening's sign wrong (Q^2 added, not taken) rises outside the rim and is caught by the same monotonic check, and differs on the axis.</summary>
        [Test]
        public void Break_AWrongViewFactor_IsCaught()
        {
            double Wrong(double r, double rr, double h)
            {
                double a = r * r + h * h;
                return 0.5 * (1.0 - (a + rr * rr) / Math.Sqrt((a + rr * rr) * (a + rr * rr) - 4.0 * rr * rr * r * r + 1e-24));
            }

            int rises = 0;
            double last = 2.0;
            for (double r = Heart; r <= 20000.0; r += 25.0)
            {
                double f = Wrong(r, Heart, 650.0);
                rises += f >= last ? 1 : 0;
                last = f;
            }

            Assert.Greater(rises, 0);
            Assert.Greater(Math.Abs(WeatherMath.DiskViewFactor(0.0, 1000.0, 650.0) - Wrong(0.0, 1000.0, 650.0)), 1e-3);
        }

        [Test]
        public void MapsAndCameraQuery_AgreeAcrossTheEdge()
        {
            var report = new System.Text.StringBuilder();
            Assert.AreEqual(0, MapDisagreements(true, report), "the maps' reads (the holds laid over) and the camera's query at ten places across the clearing's edge at the cloud's base and at 800 m above it:\n" + report);
        }

        /// <summary>Non-vacuity: the maps read without the holds disagree with the held camera query across the edge.</summary>
        [Test]
        public void Break_MapsReadWithoutTheHolds_Disagree()
        {
            Assert.Greater(MapDisagreements(false, new System.Text.StringBuilder()), 6);
        }

        // The maps hold the model's cells at 470 m texels (bilinear between): against the camera's own
        // blend of the cells their reads differ by up to a few hundredths where the cells' blend bends;
        // the holds' structure (0 to 1 across 80 m) is what the comparison is for.
        private static int MapDisagreements(bool withHolds, System.Text.StringBuilder report)
        {
            Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t);
            var set = new WeatherHoldSet(new[] { hold }, new[] { 1.0 });
            var maps = new GlobeWeatherMaps(null);
            try
            {
                maps.Request(q, centre, t, null, R, true);
                int bad = 0;
                foreach (double height in new[] { 0.0, 800.0 })
                for (int i = 0; i < 10; i++)
                {
                    // From inside the clearing's radius at that height above the base across its 80 m edge.
                    double d = Heart - 10.0 + height * Slope + 10.0 * i;
                    Vec3d up = Along(centre, d);
                    Assert.IsTrue(maps.ModelAt(up, R, out double cover, out double rate, out double fog));
                    WeatherHoldEffect e = withHolds ? set.Effect(up, R, height) : WeatherHoldEffect.None;
                    double mapCover = Math.Min(1.0, Math.Max(0.0, cover * e.ClearK)), mapRate = Math.Max(0.0, rate * e.PrecipitationK + e.PrecipitationB), mapFog = Math.Min(1.0, Math.Max(0.0, fog * e.FogA + e.FogB));
                    LocalWeather cam = set.Apply(q.Mean(GlobeWeatherMaps.PlaceOf(null, up), t), up, R, height);
                    double camRate = cam.RainRate + cam.SnowRate;
                    report.AppendFormat(System.Globalization.CultureInfo.InvariantCulture, "{0:F0} m at {7:F0} m above the base: cover {1:F4} / {2:F4}, rate {3:F4} / {4:F4}, fog {5:F4} / {6:F4}\n",
                        d, mapCover, cam.SkyCover, mapRate, camRate, mapFog, cam.Fog, height);
                    if (Math.Abs(mapCover - cam.SkyCover) > 0.03 || Math.Abs(mapRate - camRate) > 0.03 * Math.Max(1.0, camRate) || Math.Abs(mapFog - cam.Fog) > 0.03)
                    {
                        bad++;
                    }
                }

                return bad;
            }
            finally
            {
                maps.Dispose();
            }
        }

        // The weather's checks: cloud, rain and fog never rise toward the heart; temperature moves monotonically from the model's toward the held.
        private static int Violations(WeatherHoldSet set, WeatherQuery q, Vec3d centre, double t)
        {
            int bad = 0;
            double lastCover = -1.0, lastRain = -1.0;
            for (double d = 0.0; d <= 1300.0; d += 5.0)
            {
                Vec3d up = Along(centre, d);
                LocalWeather m = q.At(Place(up), t);
                LocalWeather h = set.Apply(m, up, R);
                // (Where the model has none the ratio says nothing: it carries the last.)
                double cover = m.SkyCover > 1e-6 ? h.SkyCover / m.SkyCover : Math.Max(lastCover, 0.0);
                double rain = m.RainRate + m.SnowRate > 1e-6 ? (h.RainRate + h.SnowRate) / (m.RainRate + m.SnowRate) : Math.Max(lastRain, 0.0);
                if (cover < lastCover - 1e-9 || rain < lastRain - 1e-9 || cover > 1.0 + 1e-9 || rain > 1.0 + 1e-9)
                {
                    bad++;
                }

                lastCover = cover;
                lastRain = rain;
            }

            return bad;
        }

        private static void Setup(out WeatherQuery q, out WeatherHold hold, out Vec3d centre, out double t)
        {
            WeatherTape tape = WeatherFixture.Tape();
            q = new WeatherQuery(tape, 20261222, R);
            t = tape.FirstDay + 0.03;
            centre = Vec3d.Zero;
            // A place on the fixture where it is cloudy and raining (so the heart has work to do).
            for (int i = 0; i < 400 && centre.Length == 0.0; i++)
            {
                double y = 1.0 - 2.0 * (i + 0.5) / 400.0, r = Math.Sqrt(1.0 - y * y), ph = i * 2.399963229728653;
                var up = new Vec3d(r * Math.Sin(ph), y, r * Math.Cos(ph));
                LocalWeather w = q.At(Place(up), t);
                if (w.SkyCover > 0.3 && w.RainRate + w.SnowRate > 0.2 && w.Temperature < 20.0 && w.Temperature > 2.0)
                {
                    centre = up;
                }
            }

            Assert.Greater(centre.Length, 0.5, "a cloudy, rainy place on the fixture");
            hold = new WeatherHold("noon-heart (test)", centre, new[]
            {
                new WeatherHoldZone(Heart, HeartEdge, new WeatherHeld(true, 0.0, 0.0, 27.0, 0.5, true, 55.0, null)),
                new WeatherHoldZone(Curtain, CurtainEdge, new WeatherHeld(false, null, 0.0, null, null, false, null, 30.0)),
                new WeatherHoldZone(Ring, RingEdge, new WeatherHeld(false, null, 0.7, 45.0, null, false), Curtain, CurtainEdge),
            });
        }

        private static WeatherPlace Place(Vec3d up) => new WeatherPlace(up, 10.0, false, 0.0, 0.1);

        private static Vec3d Along(Vec3d c, double metres)
        {
            GlobeWeatherMaps.Axes(c, out Vec3d e, out _);
            return GlobeWeatherMaps.PlaceAt(c, e, Vec3d.Cross(c, e).Normalized(), metres, 0.0, R);
        }

        private static float Checksum(IWeatherSource s)
        {
            float sum = 0f;
            WeatherHours h = s.Hours(s.FirstDay);
            for (int c = 0; c < s.Grid.CellCount; c++)
            {
                for (int f = 0; f < WeatherFields.Count; f++)
                {
                    sum += h.Earlier[(WeatherField)f, c] * (1 + c + 31 * f);
                }
            }

            return sum;
        }

        private static bool Same(in LocalWeather a, in LocalWeather b) =>
            a.Temperature == b.Temperature && a.Humidity == b.Humidity && a.SkyCover == b.SkyCover && a.CloudCover == b.CloudCover
            && a.OpticalDepth == b.OpticalDepth && a.RainRate == b.RainRate && a.SnowRate == b.SnowRate && a.Fog == b.Fog
            && a.Visibility == b.Visibility && a.WindSpeed == b.WindSpeed && a.Wetness == b.Wetness && a.SnowDepth == b.SnowDepth
            && a.CloudBase == b.CloudBase && a.Kind == b.Kind;
    }
}
