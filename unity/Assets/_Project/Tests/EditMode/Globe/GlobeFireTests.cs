namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;

    /// <summary>
    /// The settlements' fires (GlobeFire, GlobeBlackBody, GlobePhysicalLight) and the one light
    /// model (GlobeSkyLight's linear terms): the flame's colour comes from the black body against
    /// the sun's white; the lit rule follows the sky query (the held night side always, the day
    /// side never, an eclipse not at all) with each light's seeded delay; seeds, delays,
    /// flicker and wander are the same for the same light and time and stay within bounds; the
    /// linear light keeps level ground under the reference sun as the display palette had it;
    /// and a torch's strength in game units stands to the moonlit ground as in the world.
    /// </summary>
    [TestFixture]
    public sealed class GlobeFireTests
    {
        private const double Deg = Math.PI / 180.0;

        [Test]
        public void FlameColour_IsTheBlackBodyAgainstTheSunsWhite()
        {
            // An eye adapted to a black body sees it white.
            Vec3d white = GlobeBlackBody.RelativeTo(SkyPalette.StarKelvin, SkyPalette.StarKelvin);
            Assert.AreEqual(1.0, white.X, 1e-6);
            Assert.AreEqual(1.0, white.Y, 1e-6);
            Assert.AreEqual(1.0, white.Z, 1e-6);

            // The CIE fit puts the black-body locus where it belongs (1,900 K: x 0.53, y 0.41).
            Vec3d xyz = GlobeBlackBody.Xyz(1900.0);
            double sum = xyz.X + xyz.Y + xyz.Z;
            Assert.AreEqual(0.53, xyz.X / sum, 0.01, "chromaticity x of 1,900 K");
            Assert.AreEqual(0.41, xyz.Y / sum, 0.01, "chromaticity y of 1,900 K");

            // A 1,900 K flame under the 3,432 K sun's white: orange, green about 0.38 of red,
            // blue under a tenth (worked out with the same model offline: 1, 0.3775, 0.0712; under
            // round 8's 3,410 K white it was 1, 0.3799, 0.0730, and under the first 3,500 K 1, 0.3705, 0.066).
            Assert.AreEqual(3432.0, SkyPalette.StarKelvin, 0.0, "the star: 3,500 K x 0.925^0.25");
            Vec3d flame = GlobeBlackBody.RelativeTo(GlobeFire.FlameKelvin, SkyPalette.StarKelvin);
            Assert.AreEqual(0.3775, flame.Y / flame.X, 0.003);
            Assert.AreEqual(0.0712, flame.Z / flame.X, 0.003);

            // The sun's tint is the black body half adapted: at 3,500 K the warm white first set by eye.
            Vec3d tint = SkyPalette.SunTint;
            Assert.AreEqual(1.0, tint.X, 1e-9);
            Assert.AreEqual(0.876, tint.Y, 0.002);
            Assert.AreEqual(0.703, tint.Z, 0.002);
            Vec3d old = GlobeBlackBody.HalfAdaptedDisplay(3500.0);
            Assert.AreEqual(0.88, old.Y, 0.005);
            Assert.AreEqual(0.75, old.Z, 0.04);

            // The star's light: 0.925 of the Earth's sun's flux at 0.38 of its lumens per watt.
            Assert.AreEqual(0.352, GlobePhysicalLight.LightRatio, 0.002);
            Assert.AreEqual(36970.0, GlobePhysicalLight.EarthDaylightLux(90.0) * GlobePhysicalLight.LightRatio, 150.0);

            // The game's flame colour is that, shown as the sun's own light is, at luminance 1.
            Vec3d c = GlobeFire.FlameColour;
            Assert.AreEqual(1.0, GlobeSkyLight.Luminance(c), 1e-9);
            Assert.Greater(c.X, c.Y);
            Assert.Greater(c.Y, c.Z);
            Vec3d coal = GlobeFire.CoalColour;
            Assert.Less(coal.Y / coal.X, c.Y / c.X, "coals are redder than flames");

            // Luminous efficacy: the sun's light about 92 lm/W, the amber dwarf's about 37.
            Assert.AreEqual(92.1, GlobeBlackBody.Efficacy(5772.0), 1.0);
            Assert.AreEqual(37.5, GlobeBlackBody.Efficacy(3500.0), 1.0);
        }

        [Test]
        public void LitRule_FollowsTheSkyQuery_WithEachLightsDelay()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(0.5, 0.5, 0.5);
            int agree = 0, near = 0, lit = 0, dark = 0;
            foreach (GlobePlace place in SkyTestPlaces.Spread)
            {
                for (double t = 1.0; t < 3.0; t += 0.0071)
                {
                    SkyAnswer now = SkyQuery.At(sky, stamps, place, t);
                    Vec3d rate = GlobeFire.SunRate(sky, stamps, t);
                    foreach (double seed in new[] { 0.0, 0.31, 0.77, 0.999 })
                    {
                        bool exact = GlobeFire.LitExact(sky, stamps, place, t, seed);
                        double rule = GlobeFire.Lit(place.Up, now.SunDirection, rate, seed, sky.DayMinAltitude);
                        SkyAnswer then = SkyQuery.At(sky, stamps, place, t - GlobeFire.DelayDays(seed));
                        if (Math.Abs(then.SunAltitude - sky.DayMinAltitude) < 0.1 * Deg)
                        {
                            near++; // within a tenth of a degree of the limit: the ramp and the linear step may differ
                            continue;
                        }

                        Assert.AreEqual(exact ? 1.0 : 0.0, rule, 1e-9, "the rule against the sky query at " + place + " t " + t + " seed " + seed);
                        agree++;
                        lit += exact ? 1 : 0;
                        dark += exact ? 0 : 1;
                    }
                }
            }

            Assert.Greater(lit, 100, "nights were seen");
            Assert.Greater(dark, 100, "days were seen");
            Assert.Less(near, agree / 50, "few samples sat on the limit");

            // A later seed lights later: at dusk, a light with no delay burns before one with the most.
            GlobePlace dusk = SkyTestPlaces.Degrees(20.0, -60.0);
            double crossing = double.NaN;
            for (double t = 1.0; t < 3.0; t += 1.0 / 1440.0)
            {
                if (SkyQuery.At(sky, stamps, dusk, t).SunAltitude < sky.DayMinAltitude
                    && SkyQuery.At(sky, stamps, dusk, t - 1.0 / 1440.0).SunAltitude >= sky.DayMinAltitude)
                {
                    crossing = t;
                    break;
                }
            }

            Assert.IsFalse(double.IsNaN(crossing), "a dusk is found");
            double mid = crossing + 0.5 * GlobeFire.MaxDelayDays;
            Assert.IsTrue(GlobeFire.LitExact(sky, stamps, dusk, mid, 0.1), "the early light is lit half way through");
            Assert.IsFalse(GlobeFire.LitExact(sky, stamps, dusk, mid, 0.9), "the late light is not yet");
            Assert.IsTrue(GlobeFire.LitExact(sky, stamps, dusk, crossing + GlobeFire.MaxDelayDays + 1.0 / 1440.0, 0.999), "all are lit after the longest delay");
        }

        [Test]
        public void LitRule_UnderTheHeldSun_TheNightSideBurnsAlways_TheDaySideNever()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            for (double t = 0.5; t < 30.0; t += 0.37)
            {
                SkyAnswer night = SkyQuery.At(sky, ReleaseStamps.AllBound, SkyTestPlaces.Mirrormarsh, t);
                SkyAnswer day = SkyQuery.At(sky, ReleaseStamps.AllBound, SkyTestPlaces.Noonlands, t);
                Vec3d rate = GlobeFire.SunRate(sky, ReleaseStamps.AllBound, t);
                Assert.AreEqual(0.0, rate.Length, 1e-12, "the held sun does not move");
                foreach (double seed in new[] { 0.0, 0.5, 0.999 })
                {
                    Assert.AreEqual(1.0, GlobeFire.Lit(SkyTestPlaces.Mirrormarsh.Up, night.SunDirection, rate, seed, sky.DayMinAltitude), 1e-12, "the night side");
                    Assert.AreEqual(0.0, GlobeFire.Lit(SkyTestPlaces.Noonlands.Up, day.SunDirection, rate, seed, sky.DayMinAltitude), 1e-12, "the day side");
                    Assert.IsTrue(GlobeFire.LitExact(sky, ReleaseStamps.AllBound, SkyTestPlaces.Mirrormarsh, t, seed));
                    Assert.IsFalse(GlobeFire.LitExact(sky, ReleaseStamps.AllBound, SkyTestPlaces.Noonlands, t, seed));
                }
            }
        }

        [Test]
        public void LitRule_AnEclipseDoesNotLightThem()
        {
            // The bound moon over the Mirrormarsh at its noon, the sun let go: a total eclipse.
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(SkyTestPlaces.SunSlot, null, null);
            SkyAnswer total = SkyQuery.At(sky, stamps, SkyTestPlaces.Mirrormarsh, 4.0);
            Assert.AreEqual(1.0, total.EclipseCoverage, "a total eclipse");
            Vec3d rate = GlobeFire.SunRate(sky, stamps, 4.0);
            foreach (double seed in new[] { 0.0, 0.5, 0.999 })
            {
                Assert.AreEqual(0.0, GlobeFire.Lit(SkyTestPlaces.Mirrormarsh.Up, total.SunDirection, rate, seed, sky.DayMinAltitude), 1e-12);
                Assert.IsFalse(GlobeFire.LitExact(sky, stamps, SkyTestPlaces.Mirrormarsh, 4.0, seed));
            }
        }

        [Test]
        public void SeedsDelaysFlickerAndWander_AreDeterministicAndBounded()
        {
            double min = 1.0, max = 0.0;
            for (int id = 0; id < 2000; id++)
            {
                double s = GlobeFire.Seed(GlobeFire.LayoutSalt, id);
                Assert.AreEqual(s, GlobeFire.Seed(GlobeFire.LayoutSalt, id), "the same light, the same seed");
                Assert.That(s, Is.GreaterThanOrEqualTo(0.0).And.LessThan(1.0));
                Assert.That(GlobeFire.DelayDays(s), Is.GreaterThanOrEqualTo(0.0).And.LessThanOrEqualTo(GlobeFire.MaxDelayDays));
                min = Math.Min(min, s);
                max = Math.Max(max, s);
            }

            Assert.Less(min, 0.01, "delays spread from none ...");
            Assert.Greater(max, 0.99, "... to the longest");
            Assert.AreNotEqual(GlobeFire.Seed(GlobeFire.LayoutSalt, 7), GlobeFire.Seed(GlobeFire.AuthoredSalt, 7), "sources do not share seeds");
            Assert.AreEqual(20.0 / 1440.0, GlobeFire.MaxDelayDays, 1e-15, "about twenty game minutes");

            double lo = double.MaxValue, hi = double.MinValue, steepest = 0.0;
            const double Dt = 1.0 / 120.0;
            for (int id = 0; id < 40; id++)
            {
                double seed = GlobeFire.Seed(GlobeFire.AuthoredSalt, id);
                double previous = GlobeFire.Flicker(seed, 0.0);
                for (double t = Dt; t < 30.0; t += Dt)
                {
                    double f = GlobeFire.Flicker(seed, t);
                    Assert.AreEqual(f, GlobeFire.Flicker(seed, t), "the same light and time, the same flicker");
                    lo = Math.Min(lo, f);
                    hi = Math.Max(hi, f);
                    steepest = Math.Max(steepest, Math.Abs(f - previous));
                    previous = f;
                    Vec3d w = GlobeFire.Wander(seed, t);
                    Assert.LessOrEqual(Math.Abs(w.X), GlobeFire.WanderMetres + 1e-12);
                    Assert.LessOrEqual(Math.Abs(w.Y), GlobeFire.WanderMetres + 1e-12);
                    Assert.LessOrEqual(Math.Abs(w.Z), GlobeFire.WanderMetres + 1e-12);
                }
            }

            Assert.GreaterOrEqual(lo, 1.0 - GlobeFire.FlickerDepth - 1e-12);
            Assert.LessOrEqual(hi, 1.0 + GlobeFire.FlickerDepth + 1e-12);
            Assert.Greater(hi - lo, GlobeFire.FlickerDepth, "it does flicker");
            Assert.Less(steepest, 0.05, "smooth: under 5% between frames at 120 a second");
        }

        [Test]
        public void LinearLight_KeepsLevelGroundUnderTheReferenceSun_AndTheExposureIsTheDisplayOnesPower()
        {
            for (double c = 0.0; c <= 1.5; c += 0.05)
            {
                Assert.AreEqual(c, GlobeSkyLight.ToDisplay(GlobeSkyLight.ToLinear(c)), 1e-12, "the transfer round trip");
            }

            Assert.AreEqual(Math.Pow(0.5, 2.2), GlobeSkyLight.ToLinear(0.5), 1e-15, "a 2.2 power, not the sRGB curve");

            // Level ground under the reference sun, added in linear light, shows as the display palette added it.
            double se = Math.Sin(GlobeSkyLight.ReferenceSunAltitudeDegrees * Deg);
            Vec3d linear = GlobeSkyLight.AmbientUp(se, 1.0) + GlobeSkyLight.SunLight(se, 1.0) * se;
            Vec3d display = GlobeSkyLight.AmbientUpDisplay(se, 1.0) + GlobeSkyLight.SunDisplay(se, 1.0) * se;
            Vec3d shown = GlobeSkyLight.ToDisplay(linear);
            Assert.AreEqual(display.X, shown.X, 1e-9);
            Assert.AreEqual(display.Y, shown.Y, 1e-9);
            Assert.AreEqual(display.Z, shown.Z, 1e-9);

            // A face turned from the sun takes the sky alone: exactly the display figure's power.
            Vec3d shade = GlobeSkyLight.ToDisplay(GlobeSkyLight.AmbientUp(se, 1.0));
            Assert.AreEqual(GlobeSkyLight.AmbientUpDisplay(se, 1.0).Y, shade.Y, 1e-12);

            // For grey light the exposure is the display exposure's 2.2nd power: (0.95 / key)^0.75.
            foreach (double grey in new[] { 0.3, 0.6, 0.95, 1.4 })
            {
                double e = GlobeSkyLight.Exposure(GlobeSkyLight.ToLinear(new Vec3d(grey, grey, grey)));
                Assert.AreEqual(Math.Pow(0.95 / grey, 0.75), GlobeSkyLight.DisplayExposure(e), 1e-9, "grey " + grey);
            }

            // An eclipse dims the linear sun by its daylight's 2.2nd power: the display look holds.
            Assert.AreEqual(Math.Pow(0.15, 2.2), GlobeSkyLight.SunLight(se, 0.15).Y / GlobeSkyLight.SunLight(se, 1.0).Y, 1e-12);
        }

        [Test]
        public void Firelight_InGameUnits_BlindingUnderTheFarMoon_PlainUnderTheNear_NothingByDay()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            var stamps = new ReleaseStamps(0.5, 0.5, 0.5);
            GlobePlace marsh = SkyTestPlaces.Degrees(29.0, -66.6);
            SkyAnswer near = FullMoonNight(sky, stamps, marsh, true);
            SkyAnswer far = FullMoonNight(sky, stamps, marsh, false);
            SkyAnswer noon = SkyQuery.At(sky, ReleaseStamps.AllBound, SkyTestPlaces.Noonlands, 1.0);
            double torch = GlobeFire.Candela(GlobeFireKind.TorchPost);

            // A torch's light 2 m off, against the moonlit level ground round it (both in game units).
            double TorchOverGround(GlobePlace place, in SkyAnswer a)
            {
                double k = GlobePhysicalLight.GameUnitsPerLux(place.Up, a, sky);
                double ground = GlobeSkyLight.Luminance(GlobeSkyLight.LevelLight(place.Up, a, sky, GlobeSkyLight.SunScale(a)));
                return k * torch / 4.0 / ground;
            }

            Assert.Greater(TorchOverGround(marsh, far), 10.0, "blinding under the far moon");
            double plain = TorchOverGround(marsh, near);
            Assert.Greater(plain, 1.0, "plain under the near moon: still more than the moon close to");
            Assert.Less(plain, 10.0, "... but not blinding");
            Assert.Less(TorchOverGround(SkyTestPlaces.Noonlands, noon), 0.002, "nothing by day");

            // The real figures behind it: the far full moon a lux or two, the near about ten.
            Assert.That(GlobePhysicalLight.MoonLux(marsh.Up, far, sky) / Math.Max(1e-9, GlobeSkyLight.MoonSine(marsh.Up, far)), Is.InRange(0.5, 4.0));
            Assert.That(GlobePhysicalLight.MoonLux(marsh.Up, near, sky) / Math.Max(1e-9, GlobeSkyLight.MoonSine(marsh.Up, near)), Is.InRange(4.0, 30.0));
        }

        // A night with a nearly full moon well up and out of the world's shadow, at its nearest or farthest.
        private static SkyAnswer FullMoonNight(SkyDefinition sky, ReleaseStamps stamps, GlobePlace place, bool nearest)
        {
            for (double t = 1.0; t < 120.0; t += 0.5 / 1440.0)
            {
                SkyAnswer a = SkyQuery.At(sky, stamps, place, t);
                bool distance = nearest ? a.MoonDistance < sky.BoundMoonDistance + 0.25 : a.MoonDistance > sky.MoonFarDistance - 0.25;
                if (distance && a.Band == SkyBand.Night && a.MoonShadow == 0.0 && GlobeSkyLight.LitFraction(a) > 0.9 && a.MoonAltitude > 30.0 * Deg)
                {
                    return a;
                }
            }

            Assert.Fail("no full-moon night found");
            return default;
        }

        [Test]
        public void Layout_HangsATorchByEveryDoor_AndLightsEverySettlementsMiddle()
        {
            GlobeLayout layout = GlobeLayoutFixture.Layout;
            Assert.AreEqual(layout.CountOf(GlobeAsset.Cottage) + layout.CountOf(GlobeAsset.Inn), layout.CountOf(GlobeAsset.WallTorch), "a wall torch by every cottage's and the inn's door");
            Assert.AreEqual(2, layout.CountOf(GlobeAsset.TorchPost), "by the stable and the Card House");
            Assert.AreEqual(1, layout.CountOf(GlobeAsset.LanternPost), "by the shrine");
            Assert.AreEqual(1, layout.CountOf(GlobeAsset.Brazier), "the inn's yard");
            Assert.AreEqual(1, layout.CountOf(GlobeAsset.Campfire), "the village square");

            GlobeFireSite[] sites = layout.FireSites(GlobeLayoutFixture.Main.Atlas, a => a == GlobeAsset.TorchPost ? new Vec3d(0, 2.2, 0) : Vec3d.Zero, 12000.0);
            int fixtures = 0;
            foreach (GlobePlacement p in layout.Placements)
            {
                fixtures += GlobeAssetInfo.IsLightProp(p.Asset) ? 1 : 0;
            }

            Assert.AreEqual(fixtures, sites.Length, "one fire for each fixture");
            foreach (GlobeFireSite s in sites)
            {
                double ground = GlobeLayoutFixture.Main.Atlas.HeightAt(s.Place);
                double up = s.Kind == GlobeFireKind.TorchPost ? 2.2 : s.Kind == GlobeFireKind.WallTorch ? 1.4 : 0.0;
                Assert.AreEqual(ground + up, s.Height, 0.05, "the flame stands at its point above the ground: " + s.Kind);
            }
        }
    }
}
