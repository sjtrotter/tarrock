namespace Tarrock.Editor
{
    using System;
    using System.Collections;
    using System.Collections.Generic;
    using System.Diagnostics;
    using System.Globalization;
    using System.IO;
    using Tarrock.Regions.Globe;
    using Tarrock.Sky;
    using UnityEngine;
    using UnityEngine.Rendering.Universal;
    using Debug = UnityEngine.Debug;

    /// <summary>
    /// The near-field lights experiment's run (GlobeCi.CaptureLights): Unity's own lights and
    /// URP's shadows near the player, and stock URP Lit objects beside their globe-shader
    /// twins in the hamlet (GlobeHamletGenerator's twins). Parts, by
    /// <c>$TARROCK_LIGHTS_PARTS</c> (default all): <c>depth</c> (how stock objects sort
    /// against the globe's depth in each depth mode, and whether the shore flickers),
    /// <c>measure</c> (riding the road with shadows off and on, and what each shadow setting
    /// costs at three places), <c>shots</c> (the review frames). Every frame name carries the
    /// graphics API where the API matters.
    /// </summary>
    internal static partial class GlobeCaptureRun
    {
        private const string PartsVariable = "TARROCK_LIGHTS_PARTS";

        // The hamlet stands in a clearing ringed by woods: from 500 m on the ground no line of
        // sight reaches it, so that view is taken from 60 m up (the 1,500 m view is from across the water).
        private const double FarEye500 = 60.0;

        private static IEnumerator RunLights(GlobeProtoBootstrap b)
        {
            yield return Begin(b);
            if (_failures > 0)
            {
                yield break;
            }

            string parts = Environment.GetEnvironmentVariable(PartsVariable);
            if (string.IsNullOrEmpty(parts))
            {
                parts = "depth,measure,shots";
            }

            // The light-model frames are taken with the settlements' fires out (GlobeFirelight):
            // they compare the sky's light on stock and lens materials, and with the first build's.
            if (b.Fire != null)
            {
                b.Fire.On = false;
            }

            string api = SystemInfo.graphicsDeviceType.ToString();
            Debug.Log(string.Format(CultureInfo.InvariantCulture,
                "[GlobeLights] parts {0}; API {1}; reversed Z {2}; default depth mode {3}; shadows {4}",
                parts, api, SystemInfo.usesReversedZBuffer, b.DepthMode, b.ShadowsOn));

            if (parts.Contains("quick"))
            {
                GlobePath road = b.Route.Road;
                b.SetEyeView(true);
                yield return Settle(b, RoadPose(road, 40.0, 0.0));
                b.SetPitch(-2f);
                yield return Shoot(b, "q10-hamlet-day", true);
                Vec3d treeMiddle = HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, GlobeHamletGenerator.TwinTreeLateral);
                yield return Settle(b, Looking(HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, 3.0), treeMiddle));
                b.SetPitch(8f);
                yield return Shoot(b, "q60-twins-near-day", true);
                yield return CompareTwinsVariants(b, "quick near day");
                var trees = new TreeIndex(b.Layout);
                yield return Settle(b, trees.Inside(road));
                b.SetPitch(5f);
                yield return Shoot(b, "q52-inside-wood", true);
                b.SetEyeView(false);
            }

            if (parts.Contains("white"))
            {
                yield return WhiteTwinsPart(b);
            }

            if (parts.Contains("gap"))
            {
                yield return TwinGap(b);
            }

            if (parts.Contains("night"))
            {
                GlobePath road = b.Route.Road;
                Vec3d treeMiddle = HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, GlobeHamletGenerator.TwinTreeLateral);
                GlobePose near = Looking(HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, 3.0), treeMiddle);
                Vec3d figure = HamletPlace(road, GlobeHamletGenerator.FigureAlong, GlobeHamletGenerator.FigureLateral);
                GlobePose figurePose = Looking(HamletPlace(road, GlobeHamletGenerator.FigureAlong, GlobeHamletGenerator.FigureLateral - 5.0), figure);
                yield return MoonNights(b, RoadPose(road, 40.0, 0.0), near, figurePose, b.ActiveCamera, b.ActiveCamera.fieldOfView);
            }

            if (parts.Contains("far"))
            {
                Vec3d pair = CottagePairMiddle(b.Route.Road);
                var trees = new TreeIndex(b.Layout);
                b.SetEyeView(true);
                yield return FarTwins(b, FarView(b, trees, pair, 500.0, FarEye500), FarView(b, trees, pair, 1500.0, GlobeWalker.EyeHeight), "day-" + api, b.ActiveCamera, b.ActiveCamera.fieldOfView);
                b.SetEyeView(false);
            }

            if (parts.Contains("depth"))
            {
                yield return DepthPart(b, api);
            }

            if (parts.Contains("ride"))
            {
                yield return RidePart(b);
            }

            if (parts.Contains("measure"))
            {
                yield return MeasurePart(b);
            }

            if (parts.Contains("shots"))
            {
                yield return ShotsPart(b, api);
            }
        }

        // ---- Where things are -------------------------------------------------------------

        /// <summary>A place <paramref name="along"/> metres along the road from the hamlet's centre and <paramref name="lateral"/> to its right.</summary>
        private static Vec3d HamletPlace(GlobePath road, double along, double lateral) =>
            road.Offset((GlobeRoute.HamletAlongMetres + along) / R, lateral / R).Normalized();

        private static GlobePose Looking(Vec3d from, Vec3d at) => new GlobePose(from, GlobeGeodesy.Towards(from, at));

        private static Vec3d CottagePairMiddle(GlobePath road) =>
            HamletPlace(road, GlobeHamletGenerator.TwinCottageAlong + 0.5 * GlobeHamletGenerator.TwinCottageSpacing, GlobeHamletGenerator.TwinCottageLateral);

        // ---- Depth ------------------------------------------------------------------------

        private static IEnumerator DepthPart(GlobeProtoBootstrap b, string api)
        {
            GlobePath road = b.Route.Road;
            GlobeDepthMode original = b.DepthMode;
            b.SetEyeView(true);
            double row = 0.5 * (GlobeHamletGenerator.TwinCottageLateral + GlobeHamletGenerator.TwinTreeLateral) + 0.5;
            Vec3d west = HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong - 16.0, row);
            Vec3d east = HamletPlace(road, GlobeHamletGenerator.TwinCottageAlong + GlobeHamletGenerator.TwinCottageSpacing + 7.0, GlobeHamletGenerator.TwinCottageLateral + 6.0);
            GlobePose spawn = b.World.Field.Spawn;
            GlobePose seaView = spawn.Turned(Math.PI);
            Vec3d shore = GlobeGeodesy.Step(spawn.Position, -spawn.Heading, 12.0 / R).Normalized();
            GlobePose boatView = new GlobePose(shore, GlobeGeodesy.Towards(shore, b.Route.BoatPlace));

            // From the lookout hill towards the village and the coast past it (the review run's frame 16).
            Vec3d villageMiddle = road.PointAt(road.Length - 80.0 / R);
            Vec3d hill = ClearSight(b.World.Atlas, b.Route.Site(GlobeSiteKind.Lookout).Place, villageMiddle);
            GlobePose lookout = new GlobePose(hill, GlobeGeodesy.Towards(hill, villageMiddle));
            float lookoutPitch = (float)(-Math.Atan2(b.World.Atlas.GroundAt(hill) - b.World.Atlas.GroundAt(villageMiddle), R * GlobeGeodesy.Angle(hill, villageMiddle)) / GlobeGeodesy.Degrees) + 4f;
            foreach (GlobeDepthMode mode in new[] { GlobeDepthMode.Logarithmic, GlobeDepthMode.Hybrid, GlobeDepthMode.Hardware })
            {
                b.SetDepthMode(mode);
                string tag = api + "-" + mode;
                yield return Settle(b, Looking(west, east));
                b.SetPitch(3f);
                yield return Shoot(b, "63-depth-from-west-" + tag, true);
                yield return Settle(b, Looking(east, west));
                b.SetPitch(3f);
                yield return Shoot(b, "64-depth-from-east-" + tag, true);
                b.SetEyeView(false);
                yield return Flicker(b, seaView, -1f, "70-shore-sea-horizon-" + tag);
                yield return Flicker(b, boatView, -2f, "71-shore-boat-" + tag);
                yield return Flicker(b, lookout, lookoutPitch, "72-shore-from-lookout-" + tag);
                b.SetEyeView(true);
            }

            b.SetDepthMode(original);
            b.SetEyeView(false);
        }

        /// <summary>
        /// How much a shore shimmers as the camera creeps: nine frames, each 3 cm further on and
        /// turned a hundredth of a degree (about a sixth of a pixel), and the share of pixels
        /// that change by more than a little between neighbours. Edges alias the same in every
        /// depth mode; depth fighting at the shore adds to it. Writes the first frame and a map
        /// of what changed (white).
        /// </summary>
        private static IEnumerator Flicker(GlobeProtoBootstrap b, GlobePose pose, float pitch, string name)
        {
            const int Frames = 9;
            const int Threshold = 60;
            b.Teleport(pose);
            b.SetPitch(pitch);
            yield return Settle(b, pose);
            Color32[] previous = null;
            var changed = new bool[Width * Height];
            double shareSum = 0.0;
            int everChanged = 0, horizonChanged = 0;
            int bandLow = (int)(Height * 0.40), bandHigh = (int)(Height * 0.60);
            for (int f = 0; f < Frames; f++)
            {
                b.Teleport(pose.Forward(0.03 * f, R).Turned(f * 0.01 * GlobeGeodesy.Degrees));
                yield return Shoot(b, f == 0 ? name : null);
                Color32[] px = _shot.GetPixels32();
                if (previous != null)
                {
                    int n = 0;
                    for (int i = 0; i < px.Length; i++)
                    {
                        int d = Math.Abs(px[i].r - previous[i].r) + Math.Abs(px[i].g - previous[i].g) + Math.Abs(px[i].b - previous[i].b);
                        if (d > Threshold)
                        {
                            n++;
                            changed[i] = true;
                        }
                    }

                    shareSum += (double)n / px.Length;
                }

                previous = px;
            }

            var map = new Color32[Width * Height];
            for (int i = 0; i < map.Length; i++)
            {
                bool c = changed[i];
                everChanged += c ? 1 : 0;
                int row = i / Width;
                horizonChanged += c && row >= bandLow && row < bandHigh ? 1 : 0;
                map[i] = c ? new Color32(255, 255, 255, 255) : new Color32((byte)(previous[i].r / 4), (byte)(previous[i].g / 4), (byte)(previous[i].b / 4), 255);
            }

            _shot.SetPixels32(map);
            _shot.Apply(false);
            File.WriteAllBytes(Path.Combine(_dir, name + "-changes.png"), _shot.EncodeToPNG());
            Debug.Log(string.Format(CultureInfo.InvariantCulture,
                "[GlobeLights] FLICKER {0}: mean {1:F4}% of pixels change between frames 3 cm and 0.01 deg apart; {2} pixels changed in some pair, {3} of them in the band round the horizon and the shore (rows {4} to {5})",
                name, 100.0 * shareSum / (Frames - 1), everChanged, horizonChanged, bandLow, bandHigh));
        }

        // ---- Measurements -----------------------------------------------------------------

        /// <summary>Ride the road in each depth mode, shadows off and on (what writing depth per fragment costs).</summary>
        private static IEnumerator RidePart(GlobeProtoBootstrap b)
        {
            GlobePath road = b.Route.Road;
            GlobeDepthMode original = b.DepthMode;
            b.SetEyeView(false);
            b.SetWalkedRadius(GlobeProtoBootstrap.WalkedRadiusMain);
            b.SetLens(true);
            foreach (var (mode, shadows) in new[]
            {
                (GlobeDepthMode.Logarithmic, false), (GlobeDepthMode.Logarithmic, true), (GlobeDepthMode.Hybrid, true),
                (GlobeDepthMode.Hardware, false), (GlobeDepthMode.Hardware, true),
            })
            {
                b.SetDepthMode(mode);
                b.SetShadows(shadows);
                yield return Ride(b, road, "-" + SystemInfo.graphicsDeviceType + "-" + mode + (shadows ? "-shadows-on" : "-shadows-off"));
            }

            b.SetDepthMode(original);
            b.SetShadows(true);
        }

        private static IEnumerator MeasurePart(GlobeProtoBootstrap b)
        {
            GlobePath road = b.Route.Road;
            GlobeLightRig rig = b.Lights;
            float distance = rig.ShadowDistance;
            int cascades = rig.Cascades;
            int resolution = rig.ShadowResolution;
            b.SetEyeView(false);
            b.SetWalkedRadius(GlobeProtoBootstrap.WalkedRadiusMain);
            b.SetLens(true);

            // Riding the road: shadows off, then on at the defaults.
            b.SetShadows(false);
            yield return Ride(b, road, "-shadows-off");
            b.SetShadows(true);
            yield return Ride(b, road, "-shadows-on");

            // What each setting costs at three places: the hamlet, the thickest wood, the road at 1.5 km.
            var trees = new TreeIndex(b.Layout);
            var places = new[] { RoadPose(road, 40.0, 0.0), trees.Inside(road), RoadPose(road, 1500.0, 0.0) };
            var configs = new List<(string, bool, float, int, int, SoftShadowQuality, bool)>
            {
                ("off", false, 150f, 2, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("100m-1c-2048", true, 100f, 1, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("150m-1c-2048", true, 150f, 1, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("100m-2c-2048", true, 100f, 2, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("150m-2c-2048", true, 150f, 2, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("250m-2c-2048", true, 250f, 2, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("150m-3c-2048", true, 150f, 3, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("150m-4c-2048", true, 150f, 4, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("250m-4c-2048", true, 250f, 4, 2048, SoftShadowQuality.UsePipelineSettings, true),
                ("250m-4c-4096", true, 250f, 4, 4096, SoftShadowQuality.UsePipelineSettings, true),
                ("150m-2c-4096", true, 150f, 2, 4096, SoftShadowQuality.UsePipelineSettings, true),
                ("150m-2c-2048-softlow", true, 150f, 2, 2048, SoftShadowQuality.Low, true),
                ("150m-2c-2048-softhigh", true, 150f, 2, 2048, SoftShadowQuality.High, true),
                ("150m-2c-2048-noground", true, 150f, 2, 2048, SoftShadowQuality.UsePipelineSettings, false),
            };
            var watch = new Stopwatch();
            foreach (var (label, on, dist, casc, res, soft, ground) in configs)
            {
                b.SetShadows(on);
                b.SetShadowSettings(dist, casc, res);
                rig.SetSoftShadowQuality(soft);
                b.SetTerrainShadows(ground);
                var means = new double[places.Length];
                for (int p = 0; p < places.Length; p++)
                {
                    b.SetPitch(-4f);
                    double sum = 0.0;
                    for (int i = 0; i < 150; i++)
                    {
                        b.Teleport(places[p]);
                        double ms = TimedFrame(b, 0f, watch);
                        if (i >= 30)
                        {
                            sum += ms;
                        }

                        yield return null;
                    }

                    means[p] = sum / 120.0;
                }

                Debug.Log(string.Format(CultureInfo.InvariantCulture,
                    "[GlobeLights] COST {0}: hamlet {1:F2} ms, wood {2:F2} ms, road at 1.5 km {3:F2} ms; layout casting draws {4}, casting triangles per cascade {5}",
                    label, means[0], means[1], means[2], b.ScatterRenderer.ShadowDraws, b.ScatterRenderer.ShadowTriangles));
            }

            b.SetShadowSettings(distance, cascades, resolution);
            rig.SetSoftShadowQuality(SoftShadowQuality.Low);
            b.SetTerrainShadows(true);
            b.SetShadows(true);
        }

        // ---- The review frames ------------------------------------------------------------

        private static IEnumerator ShotsPart(GlobeProtoBootstrap b, string api)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            GlobeRoute route = b.Route;
            GlobePath road = route.Road;
            GlobePose hamletView = RoadPose(road, 40.0, 0.0);
            Vec3d hamlet = route.Site(GlobeSiteKind.Hamlet).Place;
            Camera cam = b.ActiveCamera;
            float fov = cam.fieldOfView;
            var trees = new TreeIndex(b.Layout);

            Vec3d treeMiddle = HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, GlobeHamletGenerator.TwinTreeLateral);
            Vec3d nearFrom = HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, 3.0);
            GlobePose twinsNear = Looking(nearFrom, treeMiddle);
            Vec3d figure = HamletPlace(road, GlobeHamletGenerator.FigureAlong, GlobeHamletGenerator.FigureLateral);
            Vec3d figureFrom = HamletPlace(road, GlobeHamletGenerator.FigureAlong, GlobeHamletGenerator.FigureLateral - 5.0);
            GlobePose figureNear = Looking(figureFrom, figure);
            Vec3d pair = CottagePairMiddle(road);
            GlobePose far500 = FarView(b, trees, pair, 500.0, FarEye500);
            GlobePose far1500 = FarView(b, trees, pair, 1500.0, GlobeWalker.EyeHeight);

            // ---- The held sky (the spawn's light): before and after, the wood, the twins ----
            b.SetEyeView(true);
            yield return Settle(b, hamletView);
            b.SetPitch(-2f);
            yield return Shoot(b, "10-hamlet-day", true);
            b.SetShadows(false);
            yield return Shoot(b, "10b-hamlet-day-no-shadows", true);
            b.SetShadows(true);

            b.Teleport(trees.Inside(road));
            b.SetPitch(5f);
            yield return Settle(b, b.Walker.Pose);
            yield return Shoot(b, "52-inside-wood-shadows", true);
            b.SetShadows(false);
            yield return Shoot(b, "52b-inside-wood-no-shadows", true);
            b.SetShadows(true);

            yield return Twins(b, twinsNear, figureNear, far500, far1500, "day", cam, fov);

            // ---- The sun let go: mid-morning, then a low sun -------------------------------
            b.Sky.ReleaseSun();
            if (AdvanceUntil(b, hamlet, a => a.SunAltitude > 28.0 * GlobeGeodesy.Degrees && a.SunAltitude < 34.0 * GlobeGeodesy.Degrees
                                             && Rising(b, hamlet), 0.05, 4000))
            {
                yield return Settle(b, hamletView);
                b.SetPitch(-2f);
                yield return Shoot(b, "50-hamlet-midmorning-shadows", true);
                b.SetShadows(false);
                yield return Shoot(b, "51-hamlet-midmorning-no-shadows", true);
                b.SetShadows(true);
                yield return Twins(b, twinsNear, figureNear, far500, far1500, "midmorning", cam, fov);
            }
            else
            {
                Debug.LogError("[GlobeLights] found no mid-morning at the hamlet");
                _failures++;
            }

            if (AdvanceUntil(b, hamlet, a => a.SunAltitude > 5.0 * GlobeGeodesy.Degrees && a.SunAltitude < 8.0 * GlobeGeodesy.Degrees
                                             && !Rising(b, hamlet), 0.02, 8000))
            {
                yield return Settle(b, hamletView);
                b.SetPitch(-2f);
                yield return Shoot(b, "53-hamlet-low-sun", true);
                SkyAnswer low = b.Sky.At(GlobePlace.FromDirection(hamlet));
                b.Teleport(hamletView.Facing(low.SunAzimuth));
                yield return Settle(b, b.Walker.Pose);
                b.SetPitch(-4f);
                yield return Shoot(b, "53b-hamlet-low-sun-toward-sun", true);
                yield return Twins(b, twinsNear, figureNear, far500, far1500, "low-sun", cam, fov);
            }
            else
            {
                Debug.LogError("[GlobeLights] found no low sun at the hamlet");
                _failures++;
            }

            // Shots 20 and 22 as the review run takes them: Death and the Moon let go, a moonlit
            // night, then the sun 1 to 4.5 degrees up at the hamlet.
            b.Sky.ReleaseDeath();
            b.Sky.ReleaseMoon();
            if (AdvanceUntil(b, hamlet, a => a.Band == SkyBand.Night && a.MoonAltitude > 18.0 * GlobeGeodesy.Degrees
                                             && GlobeSkyLight.LitFraction(a) > 0.55 && a.MoonShadow < 0.2, 0.25, 4000))
            {
                yield return Settle(b, hamletView);
                b.SetPitch(-2f);
                yield return Shoot(b, "20-hamlet-night-moon", true);
            }
            else
            {
                Debug.LogError("[GlobeLights] found no moonlit night at the hamlet");
                _failures++;
            }

            if (AdvanceUntil(b, hamlet, a => a.Band != SkyBand.Night && a.SunAltitude > 1.0 * GlobeGeodesy.Degrees
                                             && a.SunAltitude < 4.5 * GlobeGeodesy.Degrees, 0.05, 6000))
            {
                yield return Settle(b, hamletView);
                b.SetPitch(-2f);
                yield return Shoot(b, "22-hamlet-terminator", true);
            }
            else
            {
                Debug.LogError("[GlobeLights] found no terminator at the hamlet");
                _failures++;
            }

            b.SetEyeView(false);

            // ---- The eclipses and the sky physics frames (33 is the total eclipse) -----------
            yield return SkyPhysicsShots(b, hamletView);

            // ---- Moonlit nights at the hamlet: the near moon and the far (45, 46's framing) ----
            yield return MoonNights(b, hamletView, twinsNear, figureNear, cam, fov);
            cam.fieldOfView = fov;
            b.SetEyeView(false);
        }

        /// <summary>Whether the sun is climbing at <paramref name="place"/> (its altitude a minute on is higher).</summary>
        private static bool Rising(GlobeProtoBootstrap b, Vec3d place)
        {
            var p = GlobePlace.FromDirection(place);
            double now = b.Sky.InstantDays;
            return SkyQuery.At(b.Sky.Definition, b.Sky.Stamps, p, now + 1.0 / 1440.0).SunAltitude > SkyQuery.At(b.Sky.Definition, b.Sky.Stamps, p, now).SunAltitude;
        }

        /// <summary>The twins near (the trees and figure, then the figure from 5 m), then the cottages from 500 m and 1,500 m through a narrow lens.</summary>
        private static IEnumerator Twins(GlobeProtoBootstrap b, GlobePose near, GlobePose figure, GlobePose far500, GlobePose far1500, string when, Camera cam, float fov)
        {
            b.SetEyeView(true);
            yield return Settle(b, near);
            b.SetPitch(8f);
            yield return Shoot(b, "60-twins-near-" + when, true);
            yield return CompareTwinsVariants(b, "near " + when);
            yield return Settle(b, figure);
            b.SetPitch(2f);
            yield return Shoot(b, "60b-figure-5m-" + when, true);
            CompareTwins(b, "figure-5m " + when);
            if (when == "moon-near" || when == "moon-far")
            {
                yield break;
            }

            yield return FarTwins(b, far500, far1500, when, cam, fov);
        }

        private static IEnumerator FarTwins(GlobeProtoBootstrap b, GlobePose far500, GlobePose far1500, string when, Camera cam, float fov)
        {
            foreach (var (pose, metres, lens) in new[] { (far500, 500.0, 7f), (far1500, 1500.0, 2.5f) })
            {
                cam.fieldOfView = lens;
                double eye = metres < 1000.0 ? FarEye500 : GlobeWalker.EyeHeight;
                b.FollowCamera.HeightAboveFeet = eye;
                yield return Settle(b, pose);
                b.SetPitch(AimPitch(b, pose.Position, CottagePairMiddle(b.Route.Road), 3.5, eye));
                yield return Shoot(b, string.Format(CultureInfo.InvariantCulture, "61-twins-{0:F0}m-{1}", metres, when), true);
                CompareTwins(b, string.Format(CultureInfo.InvariantCulture, "{0:F0}m {1}", metres, when));
                cam.fieldOfView = fov;
                b.FollowCamera.HeightAboveFeet = GlobeWalker.EyeHeight;
            }
        }

        /// <summary>The pitch (degrees) from the eye at <paramref name="from"/> to <paramref name="height"/> m above the ground at <paramref name="at"/>, as the lens draws it.</summary>
        private static float AimPitch(GlobeProtoBootstrap b, Vec3d from, Vec3d at, double height, double eye)
        {
            HeightAtlas atlas = b.World.Atlas;
            double d = R * GlobeGeodesy.Angle(from, at);
            double drop = d * d / (2.0 * GlobeProtoBootstrap.LensRadius);
            double rise = atlas.GroundAt(at) + height - drop - (atlas.GroundAt(from) + eye);
            return (float)(Math.Atan2(rise, d) / GlobeGeodesy.Degrees);
        }

        /// <summary>
        /// A place <paramref name="metres"/> from <paramref name="target"/> on land, looking at
        /// it, with the ground and the woods between as clear as any bearing gives.
        /// </summary>
        private static GlobePose FarView(GlobeProtoBootstrap b, TreeIndex trees, Vec3d target, double metres, double eyeHeight)
        {
            // Square-ish to the row of twins (they stand side by side along the road), so neither hides the other.
            b.Route.Road.Nearest(target, out double along);
            Vec3d row = b.Route.Road.TangentAt(along);
            HeightAtlas atlas = b.World.Atlas;
            double targetH = atlas.GroundAt(target) + 3.5;
            GlobePose best = default;
            double bestScore = double.MaxValue;
            for (int deg = 0; deg < 360; deg += 3)
            {
                Vec3d dir = GlobeGeodesy.BearingVector(target, deg * GlobeGeodesy.Degrees);
                if (Math.Abs(Vec3d.Dot(dir, row)) > 0.85)
                {
                    continue;
                }

                Vec3d from = GlobeGeodesy.Step(target, dir, metres / R).Normalized();
                double ground = atlas.GroundAt(from);
                if (ground < 1.5)
                {
                    continue;
                }

                trees.Around(from, 6.0, out double nearestTree);
                if (nearestTree < 6.0)
                {
                    continue;
                }

                double eye = ground + eyeHeight;
                double score = 0.0;
                for (double m = 15.0; m < metres - 25.0; m += 10.0)
                {
                    Vec3d q = GlobeGeodesy.Step(from, GlobeGeodesy.Towards(from, target), m / R).Normalized();
                    double line = eye + (targetH - eye) * m / metres;
                    double g = atlas.GroundAt(q);
                    if (g > line - 0.5)
                    {
                        score += 10.0;
                    }

                    int n = trees.Around(q, 6.0, out _);
                    if (n > 0 && line - g < 14.0)
                    {
                        score += n;
                    }
                }

                if (score < bestScore)
                {
                    bestScore = score;
                    best = Looking(from, target);
                }
            }

            Debug.Log(string.Format(CultureInfo.InvariantCulture, "[GlobeLights] a view of the twins from {0:F0} m: bearing {1:F0} from them, {2:F0} blockers on the line",
                metres, GlobeGeodesy.BearingOf(target, GlobeGeodesy.Towards(target, best.Position)) / GlobeGeodesy.Degrees, bestScore));
            return best;
        }

        /// <summary>
        /// For the frame just shot: where the stock cottage stands against where the lens
        /// shaders would draw it (its bounds' corners rigid with its origin against stood and
        /// bent, millimetres and pixels; its transform's floats against the doubles), and the
        /// brightness of the same patch of wall on each cottage (the face turned most towards
        /// the camera, a 7 by 7 pixel average), with what the camera's light and each
        /// cottage's own place's light give that wall.
        /// </summary>
        private static void CompareTwins(GlobeProtoBootstrap b, string label)
        {
            GlobeAnchor anchor = b.AuthoredScenes.Count > 0 ? b.AuthoredScenes.AnchorOf(0) : null;
            if (anchor == null)
            {
                Debug.LogError("[GlobeLights] the hamlet is not loaded for " + label);
                _failures++;
                return;
            }

            GlobeStockPlaced stock = null;
            Transform globe = null;
            foreach (GlobeStockPlaced s in anchor.Stock)
            {
                if (s.name == "TwinCottageStock")
                {
                    stock = s;
                }
            }

            foreach (Transform t in anchor.GetComponentsInChildren<Transform>(true))
            {
                if (t.name == "TwinCottageGlobe")
                {
                    globe = t;
                }
            }

            if (stock == null || globe == null)
            {
                Debug.LogError("[GlobeLights] the twins are missing");
                _failures++;
                return;
            }

            CultureInfo ci = CultureInfo.InvariantCulture;
            Camera cam = b.ActiveCamera;
            var lens = new GlobeLens(b.FollowCamera.Pose.Position, b.FollowCamera.Pose.Heading, b.WalkedRadius, b.DrawnRadius);
            GlobeAnchorFrame frame = anchor.Frame;
            HeightAtlas atlas = b.World.Atlas;
            Bounds bounds = stock.GetComponent<MeshFilter>().sharedMesh.bounds;

            // Position: the stock cottage's corners, rigid, against the shaders' stand and lens.
            Vector3 sp = stock.AuthoredPosition;
            Vec3d place = frame.PlaceOf(sp.x, sp.z, lens.WalkedRadius);
            Vec3d north = frame.NorthAt(place);
            double baseHeight = atlas.GroundAt(place) + sp.y;
            var pose = new GlobeDrawnPose(lens, place, north, baseHeight);
            double worstMm = 0.0, worstPx = 0.0;
            for (int i = 0; i < 8; i++)
            {
                var corner = new Vector3((i & 1) == 0 ? bounds.min.x : bounds.max.x, (i & 2) == 0 ? bounds.min.y : bounds.max.y, (i & 4) == 0 ? bounds.min.z : bounds.max.z);
                Vector3 scene = stock.AuthoredRotation * corner;
                var local = new Vec3d(scene.x, scene.y, scene.z);
                Vec3d rigid = pose.Rigid(local);
                Vec3d stood = GlobeDrawnPose.Stood(lens, place, north, baseHeight, local);
                worstMm = Math.Max(worstMm, (rigid - stood).Length * 1000.0);
                Vector3 a = cam.WorldToScreenPoint(ToVector(rigid));
                Vector3 c = cam.WorldToScreenPoint(ToVector(stood));
                worstPx = Math.Max(worstPx, ((Vector2)a - (Vector2)c).magnitude);
            }

            double floatMm = (ToVec(stock.transform.position) - pose.Position).Length * 1000.0;

            // Light: the face turned most to the camera, the same patch of wall on both.
            Vector3 camPos = cam.transform.position;
            Vector3 bestLocal = Vector3.zero, bestNormal = Vector3.zero;
            float bestDot = float.MinValue;
            foreach (Vector3 n in new[] { Vector3.right, Vector3.left, Vector3.forward, Vector3.back })
            {
                Vector3 local = bounds.center + Vector3.Scale(bounds.extents, n) * 1.01f;
                local.y = bounds.min.y + 0.35f * bounds.size.y;
                Vector3 world = stock.transform.TransformPoint(local);
                float dot = Vector3.Dot(stock.transform.TransformDirection(n), (camPos - world).normalized);
                if (dot > bestDot)
                {
                    bestDot = dot;
                    bestLocal = local + Vector3.Cross(Vector3.up, n) * (0.2f * bounds.extents.magnitude);
                    bestNormal = n;
                }
            }

            double stockLum = PatchLuminance(cam, stock.transform.TransformPoint(bestLocal));
            Vector3 gp = globe.position - anchor.transform.position;
            Vec3d gPlace = frame.PlaceOf(gp.x, gp.z, lens.WalkedRadius);
            Vec3d gNorth = frame.NorthAt(gPlace);
            var gPose = new GlobeDrawnPose(lens, gPlace, gNorth, atlas.GroundAt(gPlace) + gp.y);
            Vector3 gScene = globe.rotation * bestLocal;
            double globeLum = PatchLuminance(cam, ToVector(gPose.Rigid(new Vec3d(gScene.x, gScene.y, gScene.z))));

            // The sun on that wall: as Unity's one light gives it (the camera's sun against the wall
            // as drawn, turned with the drawn ground) and as the globe shaders give it (the sun at
            // the cottage's own place, against the wall on the walked globe).
            SkyAnswer sky = b.Sky.At(GlobePlace.FromDirection(lens.C));
            Vector3 wallScene = stock.AuthoredRotation * bestNormal;
            Vec3d wallGround = Vec3d.Cross(north, place) * wallScene.x + north * wallScene.z;
            LensPoint at = lens.Apply(place, baseHeight);
            double camSun = Vec3d.Dot(lens.AttachedToUnity(wallGround, at), lens.ToUnity(sky.SunDirection));
            double ownSun = Vec3d.Dot(wallGround, sky.SunDirection);
            double camUp = Vec3d.Dot(lens.AttachedToUnity(place, at), lens.ToUnity(sky.SunDirection));
            double ownUp = Vec3d.Dot(place, sky.SunDirection);
            Debug.Log(string.Format(ci,
                "[GlobeLights] TWINS {0}: camera {1:F0} m from the stock cottage. Position: rigid vs bent corners differ by {2:F3} mm at most ({3:F3} px); " +
                "the transform's floats sit {4:F3} mm off the doubles. Light: the same patch of wall reads {5:F3} on stock Lit and {6:F3} on the globe shader " +
                "(display luminance, ratio {7:F3}); the sun's cosine on that wall is {8:F4} under Unity's light and {9:F4} at the cottage's own place, " +
                "on its roof's level {10:F4} and {11:F4} (sun {12:F2} and {13:F2} deg up); main light {14}, exposure {15:F2}, night {16:F2}",
                label, pose.Distance, worstMm, worstPx, floatMm, stockLum, globeLum, globeLum > 1e-4 ? stockLum / globeLum : double.NaN,
                camSun, ownSun, camUp, ownUp, Math.Asin(Math.Max(-1.0, Math.Min(1.0, camUp))) / GlobeGeodesy.Degrees,
                Math.Asin(Math.Max(-1.0, Math.Min(1.0, ownUp))) / GlobeGeodesy.Degrees, b.NearLighting.Main, b.Exposure, b.NightWeight));
        }

        /// <summary>The mean display luminance of a 7 by 7 pixel patch of the last frame round a drawn point (NaN off screen).</summary>
        private static double PatchLuminance(Camera cam, Vector3 world)
        {
            Vector3 s = cam.WorldToScreenPoint(world);
            int x0 = Mathf.RoundToInt(s.x), y0 = Mathf.RoundToInt(s.y);
            if (s.z <= 0f || x0 < 3 || y0 < 3 || x0 >= Width - 3 || y0 >= Height - 3)
            {
                return double.NaN;
            }

            double sum = 0.0;
            for (int y = -3; y <= 3; y++)
            {
                for (int x = -3; x <= 3; x++)
                {
                    Color c = _shot.GetPixel(x0 + x, y0 + y);
                    sum += 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
                }
            }

            return sum / 49.0;
        }

        /// <summary>The hamlet under the near moon and the far moon, in shots 45 and 46's framing and instants, and the twins by moonlight.</summary>
        private static IEnumerator MoonNights(GlobeProtoBootstrap b, GlobePose hamletView, GlobePose twinsNear, GlobePose figureNear, Camera cam, float fov)
        {
            double deg = GlobeGeodesy.Degrees;
            SkyDefinition def = b.Sky.Definition;
            b.RestartSky();
            b.Sky.ReleaseSun();
            b.Sky.ReleaseDeath();
            b.Sky.ReleaseMoon();
            ReleaseStamps stamps = b.Sky.Stamps;
            double now = b.Sky.InstantDays;
            var hamletPlace = GlobePlace.FromDirection(hamletView.Position);
            Func<SkyAnswer, bool> fullish = a => a.Band == SkyBand.Night && a.MoonShadow == 0.0 && GlobeSkyLight.LitFraction(a) > 0.75 && a.MoonAltitude > 15.0 * deg;
            const double Step = 0.5 / 1440.0;
            var frames = new List<KeyValuePair<double, string>>
            {
                new KeyValuePair<double, string>(Best(def, stamps, hamletPlace, now, now + 60.0, Step, a => fullish(a) && a.MoonDistance < def.BoundMoonDistance + 0.25, a => a.MoonAltitude), "45-hamlet-near-moon"),
                new KeyValuePair<double, string>(Best(def, stamps, hamletPlace, now, now + 60.0, Step, a => fullish(a) && a.MoonDistance > def.MoonFarDistance - 0.25, a => a.MoonAltitude), "46-hamlet-far-moon"),
            };
            frames.Sort((x, y) => x.Key.CompareTo(y.Key));
            b.SetEyeView(true);
            foreach (KeyValuePair<double, string> frame in frames)
            {
                if (double.IsNaN(frame.Key))
                {
                    Debug.LogError("[GlobeLights] found no instant for " + frame.Value);
                    _failures++;
                    continue;
                }

                AdvanceTo(b, frame.Key);
                yield return Settle(b, hamletView);
                b.SetPitch(-2f);
                yield return Shoot(b, frame.Value, true);
                yield return Twins(b, twinsNear, figureNear, default, default, frame.Value.Contains("near") ? "moon-near" : "moon-far", cam, fov);
            }

            b.SetEyeView(false);
        }

        /// <summary>
        /// The twins compared in the frame just shot, then again without URP's screen-space
        /// ambient occlusion (the PC renderer's; the lens shaders take none), then without the
        /// main light's shadows as well (the two cottages stand 13 m apart: a tree's shadow may
        /// fall on one wall only).
        /// </summary>
        private static IEnumerator CompareTwinsVariants(GlobeProtoBootstrap b, string label)
        {
            CompareTwins(b, label);
            var dirs = new[] { Vector3.right, Vector3.up, Vector3.down };
            var got = new Color[3];
            RenderSettings.ambientProbe.Evaluate(dirs, got);
            GlobeNearLighting near = b.NearLighting;
            Debug.Log(string.Format(CultureInfo.InvariantCulture,
                "[GlobeLights] PROBE {0}: evaluates sideways {1}, up {2}, down {3}; meant sideways {4}, up {5}, down {6}",
                label, got[0], got[1], got[2], (near.AmbientUpLinear + near.AmbientDownLinear) * 0.5, near.AmbientUpLinear, near.AmbientDownLinear));
            bool ssao = SetSsao(false);
            yield return Shoot(b, null);
            CompareTwins(b, label + " without SSAO");
            bool shadows = b.ShadowsOn;
            b.SetShadows(false);
            yield return Shoot(b, null);
            CompareTwins(b, label + " without SSAO or shadows");
            b.SetShadows(shadows);
            SetSsao(ssao);
        }

        /// <summary>
        /// The standing twin figures by the white-twin method (both twins white, so the patch
        /// compares light, not texture): the held day, a low sun, the near and the far moon, with
        /// shadows on and off; and the day ride with URP's screen-space occlusion off (the rig's
        /// setting) and on.
        /// </summary>
        private static IEnumerator WhiteTwinsPart(GlobeProtoBootstrap b)
        {
            GlobePath road = b.Route.Road;
            Vec3d treeMiddle = HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, GlobeHamletGenerator.TwinTreeLateral);
            GlobePose near = Looking(HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, 3.0), treeMiddle);
            Vec3d hamlet = b.Route.Site(GlobeSiteKind.Hamlet).Place;
            Debug.Log("[GlobeLights] WHITE screen-space occlusion on the globe camera: " + b.Lights.ScreenSpaceOcclusion);

            // The day ride, occlusion off (as the prototype now runs) and on.
            yield return Ride(b, road, "-day-ssao-off");
            b.Lights.SetScreenSpaceOcclusion(true);
            yield return Ride(b, road, "-day-ssao-on");
            b.Lights.SetScreenSpaceOcclusion(false);

            yield return WhiteTwins(b, near, "day");
            b.Sky.ReleaseSun();
            if (AdvanceUntil(b, hamlet, a => a.SunAltitude > 5.0 * GlobeGeodesy.Degrees && a.SunAltitude < 8.0 * GlobeGeodesy.Degrees && !Rising(b, hamlet), 0.02, 8000))
            {
                yield return WhiteTwins(b, near, "low-sun");
            }

            SkyDefinition def = b.Sky.Definition;
            b.RestartSky();
            b.Sky.ReleaseSun();
            b.Sky.ReleaseDeath();
            b.Sky.ReleaseMoon();
            ReleaseStamps stamps = b.Sky.Stamps;
            double now = b.Sky.InstantDays;
            var place = GlobePlace.FromDirection(hamlet);
            Func<SkyAnswer, bool> fullish = a => a.Band == SkyBand.Night && a.MoonShadow == 0.0 && GlobeSkyLight.LitFraction(a) > 0.75 && a.MoonAltitude > 15.0 * GlobeGeodesy.Degrees;
            double farT = Best(def, stamps, place, now, now + 60.0, 0.5 / 1440.0, a => fullish(a) && a.MoonDistance > def.MoonFarDistance - 0.25, a => a.MoonAltitude);
            double nearT = Best(def, stamps, place, now, now + 60.0, 0.5 / 1440.0, a => fullish(a) && a.MoonDistance < def.BoundMoonDistance + 0.25, a => a.MoonAltitude);
            foreach (var (t, label) in farT < nearT ? new[] { (farT, "far-moon"), (nearT, "near-moon") } : new[] { (nearT, "near-moon"), (farT, "far-moon") })
            {
                AdvanceTo(b, t);
                yield return WhiteTwins(b, near, label);
            }

            b.SetEyeView(false);
        }

        private static IEnumerator WhiteTwins(GlobeProtoBootstrap b, GlobePose near, string label)
        {
            Transform lensTwin = null;
            GlobeStockPlaced stock = null;
            GlobeAnchor anchor = b.AuthoredScenes.AnchorOf(0);
            b.SetEyeView(true);
            yield return Settle(b, near);
            anchor = b.AuthoredScenes.AnchorOf(0);
            foreach (Transform t in anchor.GetComponentsInChildren<Transform>(true))
            {
                lensTwin = t.name == "TwinCottageGlobe" ? t : lensTwin;
            }

            foreach (GlobeStockPlaced st in anchor.Stock)
            {
                stock = st.name == "TwinCottageStock" ? st : stock;
            }

            var lensRenderer = lensTwin.GetComponent<MeshRenderer>();
            Material lensOriginal = lensRenderer.sharedMaterial, stockOriginal = stock.Renderer.sharedMaterial;
            var lensWhite = new Material(lensOriginal);
            lensWhite.SetTexture("_BaseMap", Texture2D.whiteTexture);
            var stockWhite = new Material(stockOriginal);
            stockWhite.SetTexture("_BaseMap", null);
            stockWhite.SetColor("_BaseColor", Color.white);
            lensRenderer.sharedMaterial = lensWhite;
            stock.Renderer.sharedMaterial = stockWhite;
            b.SetPitch(8f);
            yield return Shoot(b, "w60-twins-white-" + label, true);
            CompareTwins(b, "white " + label);
            b.SetShadows(false);
            yield return Shoot(b, null);
            CompareTwins(b, "white " + label + " without shadows");
            b.SetShadows(true);
            lensRenderer.sharedMaterial = lensOriginal;
            stock.Renderer.sharedMaterial = stockOriginal;
            UnityEngine.Object.DestroyImmediate(lensWhite);
            UnityEngine.Object.DestroyImmediate(stockWhite);
        }

        /// <summary>
        /// The day twins' ambient gap, measured: the twins with SSAO, shadows and then the haze
        /// and fog off; a white URP Lit sphere 3 m ahead with both sky lights and fog off and the
        /// eye's step off, its linear shading read back at seven normals against the ambient
        /// probe as built and as the globe shaders' rule; the stock material's keywords; and
        /// what URP's SSAO costs the hamlet view.
        /// </summary>
        private static IEnumerator TwinGap(GlobeProtoBootstrap b)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            GlobePath road = b.Route.Road;
            Vec3d treeMiddle = HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, GlobeHamletGenerator.TwinTreeLateral);
            GlobePose near = Looking(HamletPlace(road, GlobeHamletGenerator.TwinTreeAlong + 0.5 * GlobeHamletGenerator.TwinTreeSpacing, 3.0), treeMiddle);
            b.SetEyeView(true);
            yield return Settle(b, near);
            b.SetPitch(8f);
            bool ssao = SetSsao(false);
            b.SetShadows(false);
            yield return Shoot(b, "g01-twins-day-no-ssao-no-shadows", true);
            CompareTwins(b, "gap: no SSAO, no shadows");
            b.SetHaze(false);
            yield return Shoot(b, "g02-twins-day-no-ssao-no-shadows-no-haze", true);
            CompareTwins(b, "gap: no SSAO, no shadows, no haze or fog");

            GlobeStockPlaced stock = null;
            foreach (GlobeStockPlaced st in b.AuthoredScenes.AnchorOf(0).Stock)
            {
                if (st.name == "TwinCottageStock")
                {
                    stock = st;
                }
            }

            if (stock != null)
            {
                Material m = stock.Renderer.sharedMaterial;
                Debug.Log("[GlobeLights] GAP stock material " + m.name + " keywords: " + string.Join(" ", m.shaderKeywords)
                    + "; _WorkflowMode " + m.GetFloat("_WorkflowMode") + " _SpecularHighlights " + m.GetFloat("_SpecularHighlights")
                    + " _EnvironmentReflections " + m.GetFloat("_EnvironmentReflections") + " _SpecColor " + m.GetColor("_SpecColor")
                    + "; renderer light probes " + stock.Renderer.lightProbeUsage + ", reflection probes " + stock.Renderer.reflectionProbeUsage
                    + "; ambient mode " + RenderSettings.ambientMode + ", reflection intensity " + RenderSettings.reflectionIntensity
                    + ", default reflection mode " + RenderSettings.defaultReflectionMode);
            }

            // The sphere: white URP Lit, black specular, 3 m ahead of the eye.
            Camera cam = b.ActiveCamera;
            var sphere = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            UnityEngine.Object.DestroyImmediate(sphere.GetComponent<Collider>());
            var white = new Material(Shader.Find("Universal Render Pipeline/Lit"));
            white.SetFloat("_WorkflowMode", 0f);
            white.EnableKeyword("_SPECULAR_SETUP");
            white.SetColor("_SpecColor", Color.black);
            white.SetFloat("_Smoothness", 0f);
            white.SetFloat("_SpecularHighlights", 0f);
            white.SetFloat("_EnvironmentReflections", 0f);
            white.EnableKeyword("_SPECULARHIGHLIGHTS_OFF");
            white.EnableKeyword("_ENVIRONMENTREFLECTIONS_OFF");
            white.SetColor("_BaseColor", Color.white);
            var mr = sphere.GetComponent<MeshRenderer>();
            mr.sharedMaterial = white;
            mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            mr.lightProbeUsage = UnityEngine.Rendering.LightProbeUsage.BlendProbes;
            b.Eye.Enabled = false;
            b.Frame(0f);
            Transform ct = cam.transform;
            Vector3 centre = ct.position + ct.forward * 3f;
            sphere.transform.position = centre;
            sphere.transform.localScale = Vector3.one * 1.6f;
            b.Lights.SunLight.enabled = false;
            b.Lights.MoonLight.enabled = false;
            bool fog = RenderSettings.fog;
            RenderSettings.fog = false;
            Camera c2 = PrepareCamera(b);
            c2.Render();
            RenderTexture previous = RenderTexture.active;
            RenderTexture.active = _rt;
            _hdr.ReadPixels(new Rect(0, 0, Width, Height), 0, 0, false);
            _hdr.Apply(false);
            RenderTexture.active = previous;
            GlobeNearLighting nl = b.NearLighting;
            Vec3d upL = nl.AmbientUpLinear, downL = nl.AmbientDownLinear;
            var dirs = new List<Vector3>();
            var lines = new List<string>();
            foreach (var (dx, dy) in new[] { (0f, 0.75f), (0f, -0.75f), (-0.75f, 0f), (0.75f, 0f), (0f, 0f), (0f, 0.45f), (0f, -0.45f) })
            {
                Vector3 target = centre + (ct.right * dx + ct.up * dy) * 0.8f - ct.forward * 0.5f;
                Vector3 sp = cam.WorldToScreenPoint(target);
                Ray ray = cam.ScreenPointToRay(sp);
                Vector3 oc = ray.origin - centre;
                float bq = Vector3.Dot(oc, ray.direction), cq = oc.sqrMagnitude - 0.64f, disc = bq * bq - cq;
                if (disc < 0f)
                {
                    continue;
                }

                Vector3 hit = ray.origin + ray.direction * (-bq - Mathf.Sqrt(disc));
                Vector3 n = (hit - centre).normalized;
                Color px = _hdr.GetPixel(Mathf.RoundToInt(sp.x), Mathf.RoundToInt(sp.y));
                var got = new Color[1];
                RenderSettings.ambientProbe.Evaluate(new[] { n }, got);
                double t = 0.5 + 0.5 * n.y;
                Vec3d rule = downL + (upL - downL) * t;
                lines.Add(string.Format(ci, "n ({0:F2},{1:F2},{2:F2}): shaded {3:F4} {4:F4} {5:F4}; probe as built {6:F4} {7:F4} {8:F4}; globe shaders' rule {9:F4} {10:F4} {11:F4}; shaded/rule G {12:F3}",
                    n.x, n.y, n.z, px.r, px.g, px.b, got[0].r, got[0].g, got[0].b, rule.X, rule.Y, rule.Z, px.g / rule.Y));
            }

            Debug.Log("[GlobeLights] GAP white sphere, sky lights, fog, SSAO and the eye's step off (linear read back):\n  " + string.Join("\n  ", lines));
            UnityEngine.Object.DestroyImmediate(sphere);

            // The twins, both white (the lens twin's texture swapped for white, the stock twin's
            // material for the white Lit one): with the sky lights on, then off (ambient alone).
            Transform lensTwin = null;
            foreach (Transform t in b.AuthoredScenes.AnchorOf(0).GetComponentsInChildren<Transform>(true))
            {
                if (t.name == "TwinCottageGlobe")
                {
                    lensTwin = t;
                }
            }

            if (stock != null && lensTwin != null)
            {
                var lensRenderer = lensTwin.GetComponent<MeshRenderer>();
                Material lensOriginal = lensRenderer.sharedMaterial, stockOriginal = stock.Renderer.sharedMaterial;
                var lensWhite = new Material(lensOriginal);
                lensWhite.SetTexture("_BaseMap", Texture2D.whiteTexture);
                lensRenderer.sharedMaterial = lensWhite;
                stock.Renderer.sharedMaterial = white;
                b.Eye.Enabled = true;
                yield return Shoot(b, "g03-twins-white-day", true);
                CompareTwins(b, "gap: both white, no SSAO, shadows or haze");
                b.Frame(0f);
                b.Lights.SunLight.enabled = false;
                b.Lights.MoonLight.enabled = false;
                RenderSettings.fog = false;
                Camera c3 = PrepareCamera(b);
                c3.Render();
                previous = RenderTexture.active;
                RenderTexture.active = _rt;
                _hdr.ReadPixels(new Rect(0, 0, Width, Height), 0, 0, false);
                _hdr.Apply(false);
                RenderTexture.active = previous;
                EncodeShot();
                CompareTwins(b, "gap: both white, ambient alone (sky lights off)");
                lensRenderer.sharedMaterial = lensOriginal;
                stock.Renderer.sharedMaterial = stockOriginal;
                UnityEngine.Object.DestroyImmediate(lensWhite);
            }
            UnityEngine.Object.DestroyImmediate(white);
            RenderSettings.fog = fog;
            b.Eye.Enabled = true;
            b.SetHaze(true);
            b.SetShadows(true);
            SetSsao(ssao);

            // What URP's SSAO costs the hamlet view (follow view), interleaved.
            b.SetEyeView(false);
            GlobePose hamletView = RoadPose(road, 40.0, 0.0);
            var watch = new Stopwatch();
            var sums = new double[2];
            for (int round = 0; round < 4; round++)
            {
                for (int k = 0; k < 2; k++)
                {
                    SetSsao(k == 0);
                    b.SetPitch(-4f);
                    for (int i = 0; i < 140; i++)
                    {
                        b.Teleport(hamletView);
                        double ms = TimedFrame(b, 0f, watch);
                        if (i >= 20)
                        {
                            sums[k] += ms / (4 * 120);
                        }
                    }

                    yield return null;
                }
            }

            SetSsao(ssao);
            Debug.Log(string.Format(ci, "[GlobeLights] GAP SSAO cost at the hamlet (follow view, 4 x 120 frames interleaved): on {0:F2} ms, off {1:F2} ms", sums[0], sums[1]));
        }

        /// <summary>The PC renderer's screen-space ambient occlusion on or off, for this run only; returns whether it was on.</summary>
        private static bool SetSsao(bool on)
        {
            bool was = false;
            if (UniversalRenderPipeline.asset == null)
            {
                return false;
            }

            foreach (UnityEngine.Rendering.Universal.ScriptableRendererData data in UniversalRenderPipeline.asset.rendererDataList)
            {
                if (data == null)
                {
                    continue;
                }

                foreach (ScriptableRendererFeature f in data.rendererFeatures)
                {
                    if (f != null && f.GetType().Name == "ScreenSpaceAmbientOcclusion")
                    {
                        was |= f.isActive;
                        f.SetActive(on);
                    }
                }
            }

            return was;
        }

        private static Vector3 ToVector(Vec3d v) => new Vector3((float)v.X, (float)v.Y, (float)v.Z);

        private static Vec3d ToVec(Vector3 v) => new Vec3d(v.x, v.y, v.z);
    }
}
