namespace Tarrock.Editor
{
    using System;
    using System.Collections;
    using System.Collections.Generic;
    using System.Diagnostics;
    using System.Globalization;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using UnityEngine;
    using Debug = UnityEngine.Debug;

    /// <summary>
    /// The firelight run (GlobeCi.CaptureFire): the hamlet and the road's settlements after dark
    /// under the far moon and the near moon, dusk with the lights coming on, the walker by a
    /// torch, a village from afar, the held sun's two sides, a high view; and what it costs:
    /// the road ridden by day and by night with every settlement lit, the hamlet at night with
    /// and without firelight and with 0 to 32 real lights, the eye's step, URP's own
    /// post-processing and bloom. Parts by <c>$TARROCK_FIRE_PARTS</c> (shots, measure; both by
    /// default).
    /// </summary>
    internal static partial class GlobeCaptureRun
    {
        private const string FirePartsVariable = "TARROCK_FIRE_PARTS";

        private static IEnumerator RunFire(GlobeProtoBootstrap b)
        {
            yield return Begin(b);
            if (_failures > 0)
            {
                yield break;
            }

            string parts = Environment.GetEnvironmentVariable(FirePartsVariable);
            if (string.IsNullOrEmpty(parts))
            {
                parts = "shots,measure";
            }

            CultureInfo ci = CultureInfo.InvariantCulture;
            string api = SystemInfo.graphicsDeviceType.ToString();
            GlobeFirelight fire = b.Fire;
            if (fire == null)
            {
                Debug.LogError("[GlobeFire] no firelight: the pack is not wired");
                _failures++;
                yield break;
            }

            Debug.Log(string.Format(ci, "[GlobeFire] parts {0}; API {1}; fires known {2}; light pool {3}; flame colour (linear, luminance 1) {4}; coal colour {5}; flame colour shown (display) {6}; efficacy ratio {7:F3}",
                parts, api, fire.Sites, fire.LightPool, GlobeFire.FlameColour, GlobeFire.CoalColour,
                GlobeSkyLight.ToDisplay(GlobeFire.FlameColour * (1.0 / Math.Max(GlobeFire.FlameColour.X, Math.Max(GlobeFire.FlameColour.Y, GlobeFire.FlameColour.Z)))),
                GlobePhysicalLight.EfficacyRatio));

            yield return Shoot(b, null);
            Debug.Log("[GlobeFire] the eye's step reads " + b.Eye.LastSource + "; camera HDR " + b.ActiveCamera.allowHDR);
            if (parts.Contains("twins"))
            {
                yield return TwinsAtTerminatorAndEclipse(b);
            }

            bool shots = parts.Contains("shots");
            bool far = parts.Contains("far");
            bool measure = parts.Contains("measure");
            GlobeRoute route = b.Route;
            GlobePath road = route.Road;
            SkyDefinition def = b.Sky.Definition;
            GlobePose hamletView = RoadPose(road, 40.0, 0.0);
            Vec3d campfire = HamletPlace(road, GlobeHamletGenerator.CampfireAlong, GlobeHamletGenerator.CampfireLateral);
            GlobePose yardView = Looking(HamletPlace(road, GlobeHamletGenerator.CampfireAlong - 4.5, GlobeHamletGenerator.CampfireLateral - 2.0), campfire);
            Vec3d cottage0 = HamletPlace(road, -34.0, -17.0);
            GlobePose doorView = Looking(HamletPlace(road, -32.5, -10.0), cottage0);
            Vec3d roadTorch = HamletPlace(road, GlobeHamletGenerator.RoadTorchAlong, GlobeHamletGenerator.RoadTorchLateral);

            // The sky started over with all three let go: dusk at the hamlet, then a far-moon and a near-moon night.
            b.RestartSky();
            b.Sky.ReleaseSun();
            b.Sky.ReleaseDeath();
            b.Sky.ReleaseMoon();
            ReleaseStamps stamps = b.Sky.Stamps;
            double now = b.Sky.InstantDays;
            var hamletPlace = GlobePlace.FromDirection(hamletView.Position);
            const double Step = 0.5 / 1440.0;
            double dusk = double.NaN;
            for (double t = now + Step; t < now + 3.0; t += Step)
            {
                if (SkyQuery.At(def, stamps, hamletPlace, t).SunAltitude < def.DayMinAltitude
                    && SkyQuery.At(def, stamps, hamletPlace, t - Step).SunAltitude >= def.DayMinAltitude)
                {
                    dusk = t;
                    break;
                }
            }

            Func<SkyAnswer, bool> fullish = a => a.Band == SkyBand.Night && a.MoonShadow == 0.0 && GlobeSkyLight.LitFraction(a) > 0.75 && a.MoonAltitude > 15.0 * GlobeGeodesy.Degrees;
            double farNight = Best(def, stamps, hamletPlace, now, now + 60.0, Step, a => fullish(a) && a.MoonDistance > def.MoonFarDistance - 0.25, a => a.MoonAltitude);
            double nearNight = Best(def, stamps, hamletPlace, now, now + 60.0, Step, a => fullish(a) && a.MoonDistance < def.BoundMoonDistance + 0.25, a => a.MoonAltitude);
            Debug.Log(string.Format(ci, "[GlobeFire] dusk at day {0:F4}, far-moon night {1:F4}, near-moon night {2:F4}", dusk, farNight, nearNight));
            if (double.IsNaN(dusk) || double.IsNaN(farNight) || double.IsNaN(nearNight))
            {
                Debug.LogError("[GlobeFire] an instant was not found");
                _failures++;
                yield break;
            }

            var events = new List<KeyValuePair<double, string>>
            {
                new KeyValuePair<double, string>(dusk, "dusk"),
                new KeyValuePair<double, string>(farNight, "far"),
                new KeyValuePair<double, string>(nearNight, "near"),
            };
            events.Sort((x, y) => x.Key.CompareTo(y.Key));
            Camera cam = b.ActiveCamera;
            float fov = cam.fieldOfView;
            foreach (KeyValuePair<double, string> e in events)
            {
                if (e.Value == "dusk")
                {
                    if (far)
                    {
                        // The far points at dusk, from across the water (the lights a quarter of an hour on).
                        AdvanceTo(b, dusk + 16.0 / 1440.0);
                        yield return FarPose(b, route, 1500.0, GlobeWalker.EyeHeight, cam, fov, 0f, "p30-hamlet-1500m-dusk-16min");
                    }

                    if (!shots)
                    {
                        continue;
                    }

                    // The lights coming on one at a time, seen from the road.
                    b.SetEyeView(true);
                    foreach (double minutes in new[] { 3.0, 9.0, 16.0 })
                    {
                        AdvanceTo(b, dusk + minutes / 1440.0);
                        yield return Settle(b, hamletView);
                        b.SetPitch(-2f);
                        yield return Shoot(b, string.Format(ci, "f30-dusk-{0:00}min", minutes), true);
                    }

                    b.SetEyeView(false);
                    continue;
                }

                AdvanceTo(b, e.Key);
                string moon = e.Value == "far" ? "far-moon" : "near-moon";
                if (far)
                {
                    yield return FarShots(b, route, cam, fov, moon);
                }

                if (parts.Contains("near"))
                {
                    b.SetEyeView(true);
                    yield return Settle(b, yardView);
                    b.SetPitch(-10f);
                    yield return Shoot(b, "f11-hamlet-yard-fire-" + moon, true);
                    yield return Settle(b, doorView);
                    b.SetPitch(6f);
                    yield return Shoot(b, "f12-hamlet-cottage-door-" + moon, true);
                    b.SetEyeView(false);
                    LogVeilRadii(b);
                }

                if (parts.Contains("farride") && e.Value == "far")
                {
                    yield return Ride(b, road, "-night-veil-on");
                    b.VeilOn = false;
                    yield return Ride(b, road, "-night-veil-off");
                    b.VeilOn = true;
                    b.Fire.FarOn = false;
                    yield return Ride(b, road, "-night-far-points-and-veil-off");
                    b.Fire.FarOn = true;
                    LogVeilRadii(b);
                }

                if (shots)
                {
                    yield return HamletNightShots(b, hamletView, yardView, doorView, moon);
                    if (e.Value == "far")
                    {
                        yield return FigureByTorch(b, roadTorch, road);
                        yield return VillageFromAfar(b, route, cam, fov);
                    }
                }

                if (measure && e.Value == "far")
                {
                    yield return NightMeasure(b, road, yardView, cam, fov);
                }
            }

            // The held sun: the hamlet on the day side; any settlement on the night side.
            b.RestartSky();
            if (parts.Contains("near"))
            {
                b.SetEyeView(true);
                yield return Settle(b, yardView);
                b.SetPitch(-10f);
                yield return Shoot(b, "q40-hamlet-yard-day-held-sun", true);
                yield return Settle(b, hamletView);
                b.SetPitch(-2f);
                yield return Shoot(b, "q41-hamlet-day-held-sun", true);
                b.SetEyeView(false);
                LogVeilRadii(b);
            }

            if (shots)
            {
                yield return HeldSunShots(b, route, hamletView);
            }

            if (measure)
            {
                yield return DayMeasure(b, road, hamletView);
            }

            cam.fieldOfView = fov;
            b.SetEyeView(false);
        }

        private static IEnumerator HamletNightShots(GlobeProtoBootstrap b, GlobePose road, GlobePose yard, GlobePose door, string moon)
        {
            b.SetEyeView(true);
            yield return Settle(b, road);
            b.SetPitch(-2f);
            yield return Shoot(b, "f10-hamlet-road-" + moon, true);
            yield return Settle(b, yard);
            b.SetPitch(-10f);
            yield return Shoot(b, "f11-hamlet-yard-fire-" + moon, true);
            yield return Settle(b, door);
            b.SetPitch(6f);
            yield return Shoot(b, "f12-hamlet-cottage-door-" + moon, true);
            GlobeFirelight fire = b.Fire;
            var lits = new System.Text.StringBuilder();
            for (int i = 0; i < fire.Sites; i++)
            {
                GlobeFireSite s = fire.Site(i);
                lits.AppendFormat(CultureInfo.InvariantCulture, " {0}:{1:F2}@{2:F3}", s.Kind, fire.LitOf(i), s.Seed);
            }

            Debug.Log("[GlobeFire] lit at " + moon + ": sun rate " + GlobeFire.SunRate(b.Sky.Definition, b.Sky.Stamps, b.Sky.InstantDays) + lits);
            b.SetEyeView(false);
        }

        /// <summary>
        /// The walker 2, 6 and 15 m from the road's torch post, the torch 70 degrees to its right
        /// ahead, seen from behind by the follow camera (which stays farther from the torch than
        /// the walker), so the side the torch lights shows at the capsule's right.
        /// </summary>
        private static IEnumerator FigureByTorch(GlobeProtoBootstrap b, Vec3d torch, GlobePath road)
        {
            b.SetEyeView(false);
            road.Nearest(torch, out double along);
            Vec3d tangent = road.TangentAt(along);
            foreach (double metres in new[] { 2.0, 6.0, 15.0 })
            {
                Vec3d at = GlobeGeodesy.Step(torch, GlobeGeodesy.Tangentize(tangent, torch), metres / R).Normalized();
                Vec3d toTorch = GlobeGeodesy.Towards(at, torch);
                Vec3d heading = GlobeGeodesy.Tangentize(toTorch.RotateAbout(at, 70.0 * GlobeGeodesy.Degrees), at);
                yield return Settle(b, new GlobePose(at, heading));
                b.SetPitch(-10f);
                yield return Shoot(b, string.Format(CultureInfo.InvariantCulture, "f13-figure-{0:F0}m-from-torch-far-moon", metres), true);
            }
        }

        /// <summary>The veil's radius for a torch at 50 m, 500 m and 1.5 km under the sky now (GlobeGlare), degrees and pixels at 60 degrees.</summary>
        private static void LogVeilRadii(GlobeProtoBootstrap b)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            SkyAnswer sky = b.Sky.At(GlobePlace.FromDirection(b.FollowCamera.Pose.Position));
            double level = GlobePhysicalLight.LevelLux(b.FollowCamera.Pose.Position, sky, b.Sky.Definition);
            double pixelDeg = 2.0 * Math.Tan(30.0 * Math.PI / 180.0) / Height * 180.0 / Math.PI;
            foreach (double metres in new[] { 50.0, 500.0, 1500.0 })
            {
                double lux = GlobeFarLight.Illuminance(GlobeFire.Candela(GlobeFireKind.TorchPost), metres, Math.Exp(-3.912 / 6000.0 * metres));
                double deg = GlobeGlare.RadiusDegrees(lux, level);
                Debug.Log(string.Format(ci, "[GlobeFire] VEIL torch at {0:F0} m: {1:E2} lux at the eye, level {2:G3} lux: veil to {3:F2} deg ({4:F0} px at 60 deg, drawn up to {5:F0}); at 1 deg {6:E2} cd/m2 against an adapted {7:E2}",
                    metres, lux, level, deg, deg / pixelDeg, Math.Min(deg / pixelDeg, GlobeGlare.MaxRadiusPixels), GlobeGlare.VeilLuminance(lux, 1.0), GlobeGlare.AdaptedLuminance(level)));
            }
        }

        /// <summary>
        /// The far points' frames (captures2): the hamlet from 500 m (60 m up) and 1,500 m across
        /// the water, the village from the lookout, each at 60 degrees and through a narrow lens;
        /// the road with the village ahead. Each logs the road torch's and a cottage's windows'
        /// arithmetic at that place.
        /// </summary>
        private static IEnumerator FarShots(GlobeProtoBootstrap b, GlobeRoute route, Camera cam, float fov, string moon)
        {
            yield return FarPose(b, route, 500.0, FarEye500, cam, fov, 20f, "p20-hamlet-500m-" + moon);
            yield return FarPose(b, route, 1500.0, GlobeWalker.EyeHeight, cam, fov, 8f, "p20-hamlet-1500m-" + moon);
            GlobePath road = route.Road;
            Vec3d villageMiddle = road.PointAt(road.Length - 80.0 / R);
            Vec3d hill = ClearSight(b.World.Atlas, route.Site(GlobeSiteKind.Lookout).Place, villageMiddle);
            b.SetEyeView(true);
            yield return Settle(b, Looking(hill, villageMiddle));
            b.SetPitch(AimPitch(b, hill, villageMiddle, 2.0, GlobeWalker.EyeHeight));
            yield return Shoot(b, "p22-village-from-lookout-" + moon, true);
            cam.fieldOfView = 12f;
            yield return Shoot(b, "p22b-village-from-lookout-" + moon + "-narrow", true);
            cam.fieldOfView = fov;
            yield return Settle(b, RoadPose(road, road.Length * R - 520.0, 0.0));
            b.SetPitch(0f);
            yield return Shoot(b, "p21-road-village-ahead-" + moon, true);
            b.SetEyeView(false);
        }

        /// <summary>The hamlet from <paramref name="metres"/> (FarView), at 60 degrees and, if <paramref name="narrow"/> is set, through that lens too; logs the arithmetic.</summary>
        private static IEnumerator FarPose(GlobeProtoBootstrap b, GlobeRoute route, double metres, double eye, Camera cam, float fov, float narrow, string name)
        {
            var trees = new TreeIndex(b.Layout);
            Vec3d pair = CottagePairMiddle(route.Road);
            Vec3d hamlet = HamletPlace(route.Road, 0.0, 0.0);
            GlobePose from = FarView(b, trees, pair, metres, eye);
            b.SetEyeView(true);
            b.FollowCamera.HeightAboveFeet = eye;
            yield return Settle(b, from);
            b.SetPitch(AimPitch(b, from.Position, hamlet, 2.0, eye));
            yield return Shoot(b, name, true);
            LogFarArithmetic(b, from.Position, eye, cam, name);
            if (narrow > 0f)
            {
                cam.fieldOfView = narrow;
                yield return Shoot(b, name + "-narrow", true);
                LogFarArithmetic(b, from.Position, eye, cam, name + "-narrow");
                cam.fieldOfView = fov;
            }

            b.FollowCamera.HeightAboveFeet = GlobeWalker.EyeHeight;
            b.SetEyeView(false);
        }

        /// <summary>For the road torch and a 6 cd cottage seen from here: distance, lux at the eye, transmission, drawn peak, and the brightest star's peak.</summary>
        private static void LogFarArithmetic(GlobeProtoBootstrap b, Vec3d from, double eye, Camera cam, string name)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            Vec3d torch = HamletPlace(b.Route.Road, GlobeHamletGenerator.RoadTorchAlong, GlobeHamletGenerator.RoadTorchLateral);
            double s = R * GlobeGeodesy.Angle(from, torch);
            double hazeK = 3.912 / 6000.0;
            double transmission = Math.Exp(-hazeK * s);
            double k = b.Fire.UnitsPerLux;
            double omega = GlobeFarLight.PixelSolidAngle(cam.fieldOfView * Math.PI / 180.0, Height);
            double eLin = b.LinearExposure;
            foreach (var (what, candela) in new[] { ("torch 150 cd", 150.0), ("cottage windows 6 cd", GlobeFarLight.BuildingCandela(GlobeAsset.Cottage)) })
            {
                double lux = GlobeFarLight.Illuminance(candela, s, transmission);
                double peak = GlobeFarLight.DrawnPeak(lux * k, omega);
                Debug.Log(string.Format(ci,
                    "[GlobeFire] FAR {0}: {1} at {2:F0} m: {3:E2} lux at the eye after transmission {4:F3} ({5:F2} x the brightest star); k {6:G3}; pixel {7:E2} sr; drawn peak {8:G3} linear, x exposure {9:G3} = {10:G3}, about {11:F2} display",
                    name, what, s, lux, transmission, lux / GlobeFarLight.BrightestStarLux, k, omega, peak, eLin, peak * eLin, Math.Pow(Math.Min(1.0, peak * eLin), 1.0 / 2.2)));
            }

            double starPeak = GlobeFarLight.StarPeak(GlobeFarLight.BrightestStarLux, k, 0.0015);
            Debug.Log(string.Format(ci, "[GlobeFire] FAR {0}: the brightest star (1e-5 lux, 0.0015 rad drawn size) peaks at {1:G3} linear, x exposure = {2:G3}",
                name, starPeak, starPeak * eLin));
        }

        /// <summary>
        /// Settlements from afar: the hamlet from 500 m (60 m up: no ground-level line reaches
        /// it through the woods) and from 1,500 m across the water at eye height, each also
        /// through a narrow lens; the road's village from the lookout hill; the road at night with
        /// the village's glow ahead; a high view; the orrery.
        /// </summary>
        private static IEnumerator VillageFromAfar(GlobeProtoBootstrap b, GlobeRoute route, Camera cam, float fov)
        {
            var trees = new TreeIndex(b.Layout);
            Vec3d pair = CottagePairMiddle(route.Road);
            Vec3d hamlet = HamletPlace(route.Road, 0.0, 0.0);
            b.SetEyeView(true);
            foreach (var (metres, eye) in new[] { (500.0, FarEye500), (1500.0, GlobeWalker.EyeHeight) })
            {
                GlobePose from = FarView(b, trees, pair, metres, eye);
                b.FollowCamera.HeightAboveFeet = eye;
                yield return Settle(b, from);
                b.SetPitch(AimPitch(b, from.Position, hamlet, 2.0, eye));
                yield return Shoot(b, string.Format(CultureInfo.InvariantCulture, "f20-hamlet-{0:F0}m-far-moon", metres), true);
                cam.fieldOfView = metres < 1000.0 ? 20f : 8f;
                yield return Shoot(b, string.Format(CultureInfo.InvariantCulture, "f20b-hamlet-{0:F0}m-far-moon-narrow", metres), true);
                cam.fieldOfView = fov;
            }

            b.FollowCamera.HeightAboveFeet = GlobeWalker.EyeHeight;

            // The road's village from the lookout hill (the review run's frame 16).
            GlobePath road = route.Road;
            Vec3d villageMiddle = road.PointAt(road.Length - 80.0 / R);
            Vec3d hill = ClearSight(b.World.Atlas, route.Site(GlobeSiteKind.Lookout).Place, villageMiddle);
            yield return Settle(b, Looking(hill, villageMiddle));
            b.SetPitch(AimPitch(b, hill, villageMiddle, 2.0, GlobeWalker.EyeHeight));
            yield return Shoot(b, "f22-village-from-lookout-far-moon", true);
            cam.fieldOfView = 12f;
            yield return Shoot(b, "f22b-village-from-lookout-far-moon-narrow", true);
            cam.fieldOfView = fov;

            yield return Settle(b, RoadPose(road, road.Length * R - 520.0, 0.0));
            b.SetPitch(0f);
            yield return Shoot(b, "f21-road-village-glow-ahead-far-moon", true);

            // From above: 250 m up, 600 m off the village.
            Vec3d square = GlobeLayout.VillageSquare(route);
            GlobePose high = Looking(GlobeGeodesy.Step(square, GlobeGeodesy.NorthAt(square), 600.0 / R).Normalized(), square);
            b.FollowCamera.HeightAboveFeet = 250.0;
            yield return Settle(b, high);
            b.SetPitch(AimPitch(b, high.Position, square, 0.0, 250.0));
            yield return Shoot(b, "f50-village-high-view-far-moon", true);
            b.FollowCamera.HeightAboveFeet = GlobeWalker.EyeHeight;
            b.SetEyeView(false);
            b.SetOrrery(true);
            yield return Shoot(b, "f51-orrery-far-moon-night", true);
            b.SetOrrery(false);
        }

        private static IEnumerator HeldSunShots(GlobeProtoBootstrap b, GlobeRoute route, GlobePose hamletView)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            SkyDefinition def = b.Sky.Definition;
            b.SetEyeView(true);
            yield return Settle(b, hamletView);
            b.SetPitch(-2f);
            yield return Shoot(b, "f40-held-sun-day-side-hamlet", true);

            // Every settlement's sun under the held sky; the lowest is shot.
            Vec3d lowest = route.Site(GlobeSiteKind.Hamlet).Place;
            double lowestAlt = double.MaxValue;
            foreach (GlobeSiteKind kind in new[] { GlobeSiteKind.Hamlet, GlobeSiteKind.Inn, GlobeSiteKind.CardHouse, GlobeSiteKind.Shrine, GlobeSiteKind.Village })
            {
                Vec3d p = kind == GlobeSiteKind.Village ? GlobeLayout.VillageSquare(route) : route.Site(kind).Place;
                double alt = b.Sky.At(GlobePlace.FromDirection(p)).SunAltitude / GlobeGeodesy.Degrees;
                Debug.Log(string.Format(ci, "[GlobeFire] held sun at the {0}: {1:F2} deg (the day ends at {2:F2})", kind, alt, def.DayMinAltitude / GlobeGeodesy.Degrees));
                if (alt < lowestAlt)
                {
                    lowestAlt = alt;
                    lowest = p;
                }
            }

            GlobePose view = Looking(GlobeGeodesy.Step(lowest, GlobeGeodesy.NorthAt(lowest), 60.0 / R).Normalized(), lowest);
            yield return Settle(b, view);
            b.SetPitch(-3f);
            yield return Shoot(b, string.Format(ci, "f41-held-sun-lowest-settlement-{0:F1}deg", lowestAlt), true);

            // Off the road, on the night side under the held sun: the terminator is where the sun
            // stands at the day's limit; 2 km past it, looking back at the light.
            Vec3d sun = b.Sky.At(GlobePlace.FromDirection(lowest)).SunDirection;
            Vec3d toNight = GlobeGeodesy.Tangentize(-sun, lowest);
            double past = (lowestAlt * GlobeGeodesy.Degrees - def.DayMinAltitude) + 2000.0 / R;
            Vec3d night = GlobeGeodesy.Step(lowest, toNight, past).Normalized();
            Debug.Log(string.Format(ci, "[GlobeFire] the night side under the held sun begins {0:F0} m past the lowest settlement (sun {1:F2} deg 2 km beyond)",
                past * R - 2000.0, b.Sky.At(GlobePlace.FromDirection(night)).SunAltitude / GlobeGeodesy.Degrees));
            b.SetEyeView(false);
        }

        /// <summary>
        /// The stock and lens twins near at the two hours the lights run does not frame them: the
        /// terminator (the sun 1 to 4.5 degrees up at the hamlet) and a total eclipse at the hamlet
        /// (the sun held, the Moon let go alone, searched over 150 days a minute at a time).
        /// </summary>
        private static IEnumerator TwinsAtTerminatorAndEclipse(GlobeProtoBootstrap b)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            GlobePath road = b.Route.Road;
            Vec3d treeMiddle = HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, GlobeHamletGenerator.TwinTreeLateral);
            GlobePose twinsNear = Looking(HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, 3.0), treeMiddle);
            Vec3d hamlet = b.Route.Site(GlobeSiteKind.Hamlet).Place;
            var place = GlobePlace.FromDirection(hamlet);
            SkyDefinition def = b.Sky.Definition;
            b.SetEyeView(true);
            b.Fire.On = false;

            b.RestartSky();
            b.Sky.ReleaseMoon();
            ReleaseStamps stamps = b.Sky.Stamps;
            double now = b.Sky.InstantDays;
            double total = double.NaN;
            for (double t = now + 0.01; t < now + 150.0; t += 1.0 / 1440.0)
            {
                if (SkyQuery.At(def, stamps, place, t).EclipseCoverage >= 0.999)
                {
                    total = t;
                    break;
                }
            }

            if (double.IsNaN(total))
            {
                Debug.Log("[GlobeFire] no total eclipse reaches the hamlet in 150 days of the held sun: no eclipse twins");
            }
            else
            {
                AdvanceTo(b, total);
                yield return Settle(b, twinsNear);
                b.SetPitch(8f);
                yield return Shoot(b, "60-twins-near-eclipse", true);
                yield return CompareTwinsVariants(b, "near eclipse");
                yield return Settle(b, RoadPose(road, 40.0, 0.0));
                b.SetPitch(-2f);
                yield return Shoot(b, "54-hamlet-total-eclipse", true);
                Debug.Log(string.Format(ci, "[GlobeFire] total eclipse at the hamlet at day {0:F5}; fires burning {1}", total, b.Fire.Burning));
            }

            b.RestartSky();
            b.Sky.ReleaseSun();
            b.Sky.ReleaseDeath();
            b.Sky.ReleaseMoon();
            if (AdvanceUntil(b, hamlet, a => a.Band != SkyBand.Night && a.SunAltitude > 1.0 * GlobeGeodesy.Degrees && a.SunAltitude < 4.5 * GlobeGeodesy.Degrees, 0.05, 6000))
            {
                yield return Settle(b, twinsNear);
                b.SetPitch(8f);
                yield return Shoot(b, "60-twins-near-terminator", true);
                yield return CompareTwinsVariants(b, "near terminator");
            }
            else
            {
                Debug.LogError("[GlobeFire] found no terminator at the hamlet");
                _failures++;
            }

            b.Fire.On = true;
            b.SetEyeView(false);
        }

        // ---- Measurements ---------------------------------------------------------------------

        private static IEnumerator NightMeasure(GlobeProtoBootstrap b, GlobePath road, GlobePose yard, Camera cam, float fov)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            GlobeFirelight fire = b.Fire;
            int pool = fire.LightPool;
            b.SetEyeView(false);
            cam.fieldOfView = fov;

            // The road at night with every settlement lit (the clock runs a frame at a time: twenty game minutes).
            int minBurning = int.MaxValue, maxLights = 0;
            yield return RideWatchingFires(b, road, "-night-fires-on", r => { minBurning = Math.Min(minBurning, r.Burning); maxLights = Math.Max(maxLights, r.LightsGiven); });
            Debug.Log(string.Format(ci, "[GlobeFire] RIDE-night: fires known {0}, burning at least {1} in every frame, real lights given at most {2}", fire.Sites, minBurning, maxLights));
            fire.On = false;
            yield return Ride(b, road, "-night-fires-off");
            fire.On = true;

            // The hamlet at night, standing still: each setting in turn, four rounds interleaved
            // (the integrated GPU's clock wanders by a millisecond between minutes).
            b.SetPitch(-10f);
            b.SetEyeView(true);
            yield return Settle(b, yard);
            var settings = new List<KeyValuePair<string, Action>>
            {
                new KeyValuePair<string, Action>("firelight off", () => { fire.On = false; fire.SetLightPool(pool); }),
                new KeyValuePair<string, Action>("flames and glow, no real light", () => { fire.On = true; fire.SetLightPool(0); }),
                new KeyValuePair<string, Action>("4 real lights", () => { fire.On = true; fire.SetLightPool(4); }),
                new KeyValuePair<string, Action>("16 real lights", () => { fire.On = true; fire.SetLightPool(16); }),
                new KeyValuePair<string, Action>("32 real lights", () => { fire.On = true; fire.SetLightPool(32); }),
                new KeyValuePair<string, Action>("16 lights, eye's step off", () => { fire.On = true; fire.SetLightPool(16); b.Eye.Enabled = false; }),
                new KeyValuePair<string, Action>("16 lights, URP post on (neutral)", () => { fire.On = true; fire.SetLightPool(16); b.SetUrpPost(true, 0f); }),
                new KeyValuePair<string, Action>("16 lights, URP bloom 0.6", () => { fire.On = true; fire.SetLightPool(16); b.SetUrpPost(true, 0.6f); }),
            };
            var sums = new double[settings.Count];
            var given = new int[settings.Count];
            var watch = new Stopwatch();
            for (int round = 0; round < 4; round++)
            {
                for (int k = 0; k < settings.Count; k++)
                {
                    settings[k].Value();
                    for (int i = 0; i < 140; i++)
                    {
                        b.Teleport(yard);
                        double ms = TimedFrame(b, 0f, watch);
                        if (i >= 20)
                        {
                            sums[k] += ms;
                        }
                    }

                    given[k] = fire.LightsGiven;
                    b.Eye.Enabled = true;
                    b.SetUrpPost(false, 0f);
                    yield return null;
                }
            }

            var costs = new List<string>();
            for (int k = 0; k < settings.Count; k++)
            {
                costs.Add(string.Format(ci, "{0} ({1} given) {2:F2} ms", settings[k].Key, given[k], sums[k] / (4 * 120)));
            }

            fire.On = true;
            fire.SetLightPool(pool);
            b.SetUrpPost(true, 0.6f);
            yield return Settle(b, yard);
            yield return Shoot(b, "f60-hamlet-yard-bloom-trial-far-moon", true);
            b.SetUrpPost(false, 0f);
            yield return Settle(b, yard);
            yield return Shoot(b, "f61-hamlet-yard-no-bloom-far-moon", true);
            Debug.Log(string.Format(ci,
                "[GlobeFire] STILL hamlet yard at night (eye view, 1600x900, 4 x 120 frames each, interleaved): {0}; fires burning {1}, flames drawn {2}, units/lux {3:G4}, eye +{4:P0} from firelight",
                string.Join("; ", costs), fire.Burning, fire.FlamesDrawn, fire.UnitsPerLux, b.FireEyeShare));
            b.SetEyeView(false);
        }

        private static IEnumerator DayMeasure(GlobeProtoBootstrap b, GlobePath road, GlobePose hamletView)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            b.SetEyeView(false);
            yield return Ride(b, road, "-day-eye-on");
            b.Eye.Enabled = false;
            yield return Ride(b, road, "-day-eye-off");
            b.Eye.Enabled = true;
            var watch = new Stopwatch();
            var results = new double[3];
            for (int round = 0; round < 4; round++)
            {
                for (int step = 0; step < 3; step++)
                {
                    b.Eye.Enabled = step != 1;
                    b.SetUrpPost(step == 2, 0f);
                    for (int i = 0; i < 140; i++)
                    {
                        b.Teleport(hamletView);
                        double ms = TimedFrame(b, 0f, watch);
                        if (i >= 20)
                        {
                            results[step] += ms / (4 * 120);
                        }
                    }

                    yield return null;
                }
            }

            b.Eye.Enabled = true;
            b.SetUrpPost(false, 0f);
            Debug.Log(string.Format(ci, "[GlobeFire] STILL hamlet by day (follow view, 4 x 120 frames each, interleaved): eye's step on {0:F2} ms, off {1:F2} ms, with URP's post on too {2:F2} ms",
                results[0], results[1], results[2]));
        }

        /// <summary>The road ridden as <see cref="Ride"/> does, reporting the fires each frame.</summary>
        private static IEnumerator RideWatchingFires(GlobeProtoBootstrap b, GlobePath road, string label, Action<GlobeFirelight> each)
        {
            IEnumerator ride = Ride(b, road, label);
            while (ride.MoveNext())
            {
                each(b.Fire);
                yield return ride.Current;
            }
        }
    }
}
