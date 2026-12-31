namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// Lux is lux (GlobeEyeLaw): one monotone law from lux to display, built from the sky; firelight
    /// and skylight at the same lux show the same; the gain stops at clear starlight. Each check has
    /// its non-vacuity break (the rule it replaced, or the law without its ceiling).
    /// </summary>
    [TestFixture]
    public sealed class GlobeEyeLawTests
    {
        private const double Campfire = 400.0; // candela (GlobeFire)

        private static readonly SkyDefinition Sky = SkyDefinition.Prototype();
        private static readonly Vec3d Place = GlobeTerrainField.FindSpawn(20261222).Position;
        private static GlobeEyeLaw _law;

        private static GlobeEyeLaw Law => _law ?? (_law = GlobeEyeLaw.FromSky(Sky, Place));

        [Test]
        public void Law_ReproducesTheSkysOwnEye()
        {
            var errors = new List<double>();
            var moved = new Dictionary<string, List<double>> { ["day"] = new List<double>(), ["twilight"] = new List<double>(), ["moonlit night"] = new List<double>(), ["moonless night"] = new List<double>() };
            ForSkyStates((lux, display, a) =>
            {
                double r = Law.Display(lux) / display;
                errors.Add(Math.Abs(r - 1.0));
                double sun = a.SunAltitude * 180.0 / Math.PI;
                string kind = sun > 0.0 ? "day" : sun > -18.0 ? "twilight" : a.MoonAltitude > 0.0 && GlobeSkyLight.LitFraction(a) > 0.3 ? "moonlit night" : "moonless night";
                moved[kind].Add(r);
            });
            foreach (KeyValuePair<string, List<double>> m in moved)
            {
                m.Value.Sort();
                if (m.Value.Count > 0)
                {
                    UnityEngine.Debug.Log($"[EyeLaw] {m.Key}: new display / old, median x{m.Value[m.Value.Count / 2]:F3}, 5th x{m.Value[m.Value.Count / 20]:F3}, 95th x{m.Value[m.Value.Count * 19 / 20]:F3} ({m.Value.Count} states)");
                }
            }
            errors.Sort();
            double median = errors[errors.Count / 2], p95 = errors[(int)(errors.Count * 0.95)];
            UnityEngine.Debug.Log($"[EyeLaw] {Law.Points} points, floor {Law.FloorLux:G3} lux; against the sky's own eye over {errors.Count} states: median {median:P1}, 95th {p95:P1}, worst {errors[errors.Count - 1]:P1}");
            Assert.Less(median, 0.05);
        }

        [Test]
        public void FirelitCard_ShowsAsTheSkylitCard_AtTheSameLux()
        {
            // A white card at about 16 lux: lit by the twilight sky alone, or 5 m from a campfire at a
            // new moon. Each scene's eye is set by the law from its own light; the game's light units
            // differ between the two skies (GameUnitsPerLux), and must cancel.
            TwilightAt(16.0, out double skyLux, out _, out SkyAnswer twilight);
            NewMoon(out double nightLux, out SkyAnswer night);
            double kTwilight = GlobePhysicalLight.GameUnitsPerLux(Place, twilight, Sky), kNight = GlobePhysicalLight.GameUnitsPerLux(Place, night, Sky);
            double skyShown = Law.Exposure(skyLux, kTwilight) * kTwilight * skyLux;
            double fireLux = skyLux - nightLux;
            double fireShown = Law.Exposure(nightLux + fireLux, kNight) * kNight * (nightLux + fireLux);
            UnityEngine.Debug.Log($"[EyeLaw] card at {skyLux:F2} lux: twilight sky alone shows {skyShown:G4} (units/lux {kTwilight:G3}), firelight at a new moon shows {fireShown:G4} (units/lux {kNight:G3})");
            Assert.AreEqual(1.0, fireShown / skyShown, 0.05);
        }

        /// <summary>Non-vacuity: the old rule (firelight may raise the adaptation light at most to twice the sky's) burns the card out.</summary>
        [Test]
        public void Break_TheOneThirdCap_BurnsTheCardOut()
        {
            TwilightAt(16.0, out double skyLux, out _, out SkyAnswer twilight);
            double kTwilight = GlobePhysicalLight.GameUnitsPerLux(Place, twilight, Sky);
            double skyDisplay = Law.Exposure(skyLux, kTwilight) * kTwilight * skyLux;
            NewMoon(out double nightLux, out SkyAnswer night);
            Vec3d level = GlobeSkyLight.LevelLight(Place, night, Sky, 1.0);
            double units = GlobePhysicalLight.GameUnitsPerLux(Place, night, Sky);
            double nw = GlobeSkyLight.NightWeight(GlobeSkyLight.NightShare(Place, night, Sky, 1.0));
            double oldShown = GlobeSkyLight.Exposure(level * 2.0, nw) * units * skyLux;
            Assert.Greater(Math.Abs(oldShown / skyDisplay - 1.0), 0.05);
        }

        /// <summary>
        /// One fire behind you (150 m off, its light only on the ground round you) or far off in
        /// view (a kilometre, its veil only) leaves the new moon's exposure within 5%. (A lit
        /// settlement in view does darken the night: the veil of its lights, kept by ruling.)
        /// </summary>
        [Test]
        public void OneFireBehindOrFarOff_LeavesTheExposureWithin5Percent()
        {
            NewMoon(out double nightLux, out _);
            double behind = GroundLux(150.0);
            double farVeil = Math.PI * GlobeFirelight.VeilFieldShare * Campfire / (1000.0 * 1000.0);
            double rBehind = Law.Gain(nightLux + behind) / Law.Gain(nightLux);
            double rFar = Law.Gain(nightLux + farVeil) / Law.Gain(nightLux);
            UnityEngine.Debug.Log($"[EyeLaw] new moon: a campfire 150 m behind puts {behind:G3} lux on the ground (exposure x{rBehind:F3}); one 1 km off in view veils {farVeil:G3} lux (exposure x{rFar:F3})");
            Assert.AreEqual(1.0, rBehind, 0.05);
            Assert.AreEqual(1.0, rFar, 0.05);
        }

        /// <summary>Non-vacuity: counting the fire's light at the eye undamped (no cosine on the ground, no field average) would darken that night several times over.</summary>
        [Test]
        public void Break_TheFiresLightAtTheEyeUnweighted_DarkensIt()
        {
            NewMoon(out double nightLux, out _);
            double ratio = Law.Gain(nightLux + Campfire / (150.0 * 150.0)) / Law.Gain(nightLux);
            Assert.Greater(Math.Abs(ratio - 1.0), 0.05);
        }

        [Test]
        public void OvercastNewMoon_IsDarkerByTheCloudsTransmission()
        {
            NewMoon(out double nightLux, out _);
            const double through = 0.1;
            double clear = Law.Gain(nightLux) * nightLux, overcast = Law.Gain(nightLux * through) * nightLux * through;
            Assert.AreEqual(through, overcast / clear, 1e-9);
        }

        /// <summary>Non-vacuity: a law that kept gaining below starlight (its slope run on) would not darken the overcast night by the transmission.</summary>
        [Test]
        public void Break_AGainWithoutACeiling_HidesTheCloud()
        {
            NewMoon(out double nightLux, out _);
            double f0 = Law.Display(nightLux), f1 = Law.Display(nightLux * 10.0);
            double slope = Math.Log10(f1 / f0);
            double runOn = Math.Pow(0.1, slope);
            Assert.Greater(Math.Abs(runOn - 0.1), 0.05);
        }

        [Test]
        public void NewMoon_FiveMetresFromTheCampfire_LittleOfTheFrameClips()
        {
            NewMoon(out double nightLux, out SkyAnswer night);
            double k = GlobePhysicalLight.GameUnitsPerLux(Place, night, Sky);
            double adapted = nightLux + CampfireGroundLux + CampfireVeilLux;
            double clipped = ClippedShare(Law.Exposure(adapted, k), k, nightLux);
            UnityEngine.Debug.Log($"[EyeLaw] new moon, 5 m from the campfire facing it: adapted to {adapted:G3} lux, {clipped:P2} of the frame clips outside the flame's glare core");
            Assert.LessOrEqual(clipped, 0.02);
        }

        /// <summary>Non-vacuity: an eye that adapted to the night sky alone (the fire not counted) burns the firelit ground out.</summary>
        [Test]
        public void Break_AnEyeBlindToTheFire_BurnsTheGroundOut()
        {
            NewMoon(out double nightLux, out SkyAnswer night);
            double k = GlobePhysicalLight.GameUnitsPerLux(Place, night, Sky);
            Assert.Greater(ClippedShare(Law.Exposure(nightLux, k), k, nightLux), 0.02);
        }

        /// <summary>
        /// The night's grade is a function of lux only: ordinary ground lit to the same lux by the
        /// moon or by twilight grades the same, though the game's units per lux differ between the
        /// two skies by hundreds of times. Moonlit ground is nearly colourless, a campfire's lit
        /// ground in colour.
        /// </summary>
        [Test]
        public void NightGrade_IsAFunctionOfLuxOnly()
        {
            Moonlit(out double moonLux, out SkyAnswer moon);
            TwilightAt(moonLux, out double twiLux, out _, out SkyAnswer twilight);
            double kMoon = GlobePhysicalLight.GameUnitsPerLux(Place, moon, Sky), kTwi = GlobePhysicalLight.GameUnitsPerLux(Place, twilight, Sky);
            double lux = moonLux;
            double wMoon = GradeOfPixel(GlobeNightGrade.GroundAlbedo * lux * kMoon, kMoon);
            double wTwi = GradeOfPixel(GlobeNightGrade.GroundAlbedo * lux * kTwi, kTwi);
            UnityEngine.Debug.Log($"[EyeLaw] grade at {lux:G3} lux: by moonlight {wMoon:F3} (units/lux {kMoon:G3}), by twilight {wTwi:F3} (units/lux {kTwi:G3}); " +
                $"mesopic range for ground of albedo {GlobeNightGrade.GroundAlbedo}: {GlobeNightGrade.LuxFor(GlobeNightGrade.ScotopicLuminance):G3} to {GlobeNightGrade.LuxFor(GlobeNightGrade.PhotopicLuminance):G3} lux; " +
                $"full moon's ground (0.25 lux) {GlobeNightGrade.WeightAtLux(0.25):F2}, campfire's ground at 30 lux {GlobeNightGrade.WeightAtLux(30.0):F2}");
            Assert.AreEqual(wMoon, wTwi, 1e-6);
            Assert.Greater(GlobeNightGrade.WeightAtLux(0.25), 0.85);
            Assert.Less(GlobeNightGrade.WeightAtLux(30.0), 0.1);
        }

        /// <summary>Non-vacuity: the old grade, keyed on the sky's night band, grades the same lux differently under the moon and in twilight.</summary>
        [Test]
        public void Break_TheNightBandGrade_GradesTheSameLuxDifferently()
        {
            Moonlit(out double moonLux, out SkyAnswer moon);
            TwilightAt(moonLux, out _, out _, out SkyAnswer twilight);
            double wMoon = GlobeSkyLight.NightWeight(GlobeSkyLight.NightShare(Place, moon, Sky, GlobeSkyLight.SunScale(moon)));
            double wTwi = GlobeSkyLight.NightWeight(GlobeSkyLight.NightShare(Place, twilight, Sky, GlobeSkyLight.SunScale(twilight)));
            Assert.Greater(Math.Abs(wMoon - wTwi), 0.1);
        }

        // The eye step's grade (GlobeEye.shader) for a pixel of linear luminance c (game units).
        private static double GradeOfPixel(double c, double unitsPerLux) => GlobeNightGrade.Weight(c / (Math.PI * unitsPerLux));

        private static void Moonlit(out double lux, out SkyAnswer state)
        {
            double bestL = 0.0;
            SkyAnswer bestA = default;
            ForSkyStates((l, d, a) =>
            {
                if (a.SunAltitude * 180.0 / Math.PI < -18.0 && a.MoonAltitude > 0.0 && GlobeSkyLight.LitFraction(a) > 0.8 && l > bestL)
                {
                    bestL = l;
                    bestA = a;
                }
            });
            lux = bestL;
            state = bestA;
        }

        private static double GroundLux(double metres) => Campfire * 1.0 / Math.Pow(metres * metres + 1.0, 1.5);

        // The 5 m scene (GlobeFirelight's own sums): the eye 1.7 m up, the flame 0.5 m up 5 m ahead.
        private const double EyeUp = GlobeWalker.EyeHeight, FlameUp = 0.5, FireAhead = 5.0;

        private static double CampfireGroundLux => Campfire * FlameUp / Math.Pow(FireAhead * FireAhead + FlameUp * FlameUp, 1.5);

        private static double CampfireVeilLux
        {
            get
            {
                double de2 = FireAhead * FireAhead + (EyeUp - FlameUp) * (EyeUp - FlameUp);
                return Math.PI * GlobeFirelight.VeilFieldShare * Campfire / de2;
            }
        }

        /// <summary>
        /// The share of a 1600 x 900 frame (60 degrees tall, level, facing the fire) that shows at or
        /// above white: ground of albedo 0.35 lit by the fire (inverse square, cosine on the level
        /// ground) and the night sky; the flame and its glare core (10 degrees round it) left out.
        /// </summary>
        private static double ClippedShare(double exposure, double unitsPerLux, double nightLux)
        {
            const int W = 1600, H = 900;
            const double Albedo = 0.35, CoreDegrees = 10.0;
            double tanHalf = Math.Tan(30.0 * Math.PI / 180.0);
            var flame = new Vec3d(0.0, FlameUp - EyeUp, FireAhead).Normalized();
            double coreCos = Math.Cos(CoreDegrees * Math.PI / 180.0);
            int clipped = 0;
            for (int y = 0; y < H; y += 2)
            {
                for (int x = 0; x < W; x += 2)
                {
                    double u = (2.0 * (x + 0.5) / W - 1.0) * tanHalf * W / H, v = (1.0 - 2.0 * (y + 0.5) / H) * tanHalf;
                    Vec3d ray = new Vec3d(u, v, 1.0).Normalized();
                    if (ray.Y >= 0.0 || Vec3d.Dot(ray, flame) > coreCos)
                    {
                        continue;
                    }

                    double t = EyeUp / -ray.Y;
                    double gx = ray.X * t, gz = ray.Z * t;
                    double d2 = gx * gx + (gz - FireAhead) * (gz - FireAhead) + FlameUp * FlameUp;
                    double lux = nightLux + Campfire * FlameUp / (d2 * Math.Sqrt(d2));
                    if (exposure * unitsPerLux * Albedo * lux >= 1.0)
                    {
                        clipped++;
                    }
                }
            }

            return clipped / (double)(W / 2 * (H / 2));
        }

        private static void ForSkyStates(Action<double, double, SkyAnswer> each)
        {
            var stamps = new ReleaseStamps(0.0, 0.0, 0.0);
            GlobePlace gp = GlobePlace.FromDirection(Place);
            for (double t = 0.0123; t < 60.0; t += 0.0371)
            {
                SkyAnswer a = SkyQuery.At(Sky, stamps, gp, t);
                GlobeEyeLaw.Sample(Place, a, Sky, out double lux, out double display);
                each(lux, display, a);
            }
        }

        private static void TwilightAt(double target, out double lux, out double display, out SkyAnswer state)
        {
            double bestL = 0.0, bestD = 0.0, best = double.MaxValue;
            SkyAnswer bestA = default;
            ForSkyStates((l, d, a) =>
            {
                double miss = Math.Abs(Math.Log(l / target));
                if (a.MoonAltitude < 0.0 && miss < best)
                {
                    best = miss;
                    bestL = l;
                    bestD = d;
                    bestA = a;
                }
            });
            lux = bestL;
            display = bestD;
            state = bestA;
        }

        private static void NewMoon(out double lux, out SkyAnswer state)
        {
            double bestL = double.MaxValue;
            SkyAnswer bestA = default;
            ForSkyStates((l, d, a) =>
            {
                if (l < bestL)
                {
                    bestL = l;
                    bestA = a;
                }
            });
            lux = bestL;
            state = bestA;
        }
    }
}
