#if UNITY_EDITOR || DEVELOPMENT_BUILD
using System;
using System.Globalization;
using System.Text;
using Tarrock.Sky;
using Tarrock.Weather;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The developer readout's text (the overlay and the capture log). Development-only, so
    /// its English never reaches a player (technical.md: no player-facing string literals).
    /// </summary>
    public static class GlobeReadout
    {
        /// <summary>Describe the prototype's state into <paramref name="s"/> (cleared first) and return the text.</summary>
        public static string Describe(GlobeProtoBootstrap b, StringBuilder s)
        {
            CultureInfo ci = CultureInfo.InvariantCulture;
            GlobePose pose = b.Walker.Pose;
            SkyAnswer sky = b.WalkerSky;
            GlobeSkyClock clock = b.Sky;
            ReleaseStamps st = clock.Stamps;
            s.Clear();
            s.AppendFormat(ci, "lat {0:F3}  lon {1:F3}  heading {2:F0}  eye {3:F1} m (ground {4:F1} m)\n",
                GlobeGeodesy.LatitudeOf(pose.Position) / GlobeGeodesy.Degrees,
                GlobeGeodesy.LongitudeOf(pose.Position) / GlobeGeodesy.Degrees,
                pose.Bearing / GlobeGeodesy.Degrees,
                b.FollowCamera.EyeAltitude,
                b.Walker.FeetAltitude(b.World.Atlas));
            s.AppendFormat(ci, "day {0}  hour {1:F2}  rate {2}  band {3}  season {4}\n",
                clock.Clock.Day, clock.Clock.HourOfDay, clock.Rate, sky.Band, sky.Season);
            s.AppendFormat(ci, "sun {0:F2} deg up (falls {1:F2} deg/km toward night)  moon {2} {3}{4:F0} deg up, {6:F0}% in the world's shadow  eclipse {5:F1}%\n",
                sky.SunAltitude / GlobeGeodesy.Degrees,
                180.0 / (System.Math.PI * b.WalkedRadius / 1000.0),
                sky.MoonPhase,
                sky.IsMoonRed ? "RED " : string.Empty,
                sky.MoonAltitude / GlobeGeodesy.Degrees,
                sky.EclipseCoverage * 100.0,
                sky.MoonShadow * 100.0);
            s.AppendFormat(ci, "moon {0:F3} radii out ({1}), {2:F2} deg across from here, light x{3:F2}\n",
                sky.MoonDistance,
                st.Moon.HasValue && clock.InstantDays >= st.Moon.Value ? "free" : "bound",
                GlobeSkyLight.MoonApparentDiameter(clock.Definition, sky, pose.Position) / GlobeGeodesy.Degrees,
                GlobeSkyLight.MoonBrightness(clock.Definition, sky));
            s.AppendFormat(ci, "bound: Sun {0}  Death {1}  Moon {2}\n",
                st.Sun.HasValue ? "free@" + st.Sun.Value.ToString("F3", ci) : "bound",
                st.Death.HasValue ? "free@" + st.Death.Value.ToString("F3", ci) : "bound",
                st.Moon.HasValue ? "free@" + st.Moon.Value.ToString("F3", ci) : "bound");
            s.AppendFormat(ci, "R_w {0:F0} km  R_v {1:F0} km ({2})  haze {3}  outlines {7}  {4} {5:F1} m/s  travelled {6:F0} m\n",
                b.WalkedRadius / 1000.0, b.DrawnRadius / 1000.0, b.LensOn ? "lens" : "true curve",
                b.HazeOn ? "on" : "off", b.Walker.Mode, b.Walker.Speed, b.Walker.MetresTravelled,
                b.OutlinesOn ? "on" : "off");
            s.AppendFormat(ci, "frame {0} ms  cpu {1:F2} ms  terrain nodes {2}{3}  {4}\n",
                b.ExternallyDriven ? "(driven)" : b.FrameMsSmoothed.ToString("F2", ci), b.LastFrameCpuMs, b.PatchCount,
                b.PatchOverflow > 0 ? " (+" + b.PatchOverflow + " over)" : string.Empty,
                b.OrreryOn ? "ORRERY" : string.Empty);
            if (b.ScatterRenderer != null)
            {
                s.AppendFormat(ci, "layout: {0} instances, {1} draws, {2} triangles; clusters changed {3}  exposure {4:F2}\n",
                    b.ScatterRenderer.Instances, b.ScatterRenderer.DrawCalls, b.ScatterRenderer.Triangles, b.Scatter.Changed, b.Exposure);
            }

            GlobeLightRig rig = b.Lights;
            if (rig != null)
            {
                GlobeNearLighting near = b.NearLighting;
                s.AppendFormat(ci, "eye: adapted to {0:G3} lux (fire +{1:P0} of the sky's)  exposure {2:G3}\n", b.AdaptLux, b.FireEyeShare, b.LinearExposure);
                s.AppendFormat(ci, "lights: main {0} x{1:F2}  shadows {2}  depth {3}  night {4:F2}\n",
                    near.Main, rig.MainIntensity,
                    rig.ShadowsOn
                        ? string.Format(ci, "on {0:F0} m, {1} cascades, {2} map, soft {4}, ground {3}", rig.ShadowDistance, rig.Cascades, rig.ShadowResolution, b.TerrainCastsShadows ? "casts" : "does not cast", rig.SoftShadows)
                        : "off",
                    b.DepthMode, b.NightWeight);
            }

            GlobeFirelight fire = b.Fire;
            if (fire != null)
            {
                s.AppendFormat(ci, "fires: {0} of {1} burning, {2} flames and {8} far points drawn, {3} of {4} lights given (nearest {5}); eye +{6:P0} from firelight; {7:G3} units/lux\n",
                    fire.Burning, fire.Sites, fire.FlamesDrawn, fire.LightsGiven, fire.LightPool,
                    double.IsInfinity(fire.NearestBurning) ? "none" : fire.NearestBurning.ToString("F0", ci) + " m", b.FireEyeShare, fire.UnitsPerLux, fire.FarPoints);
            }

            GlobeWeather wx = b.Weather;
            if (wx != null)
            {
                if (!wx.Active)
                {
                    s.AppendFormat(ci, "weather: {0}\n", wx.TapeCount == 0 ? "no tapes (node tools/climate-vectors/tape.mjs)" : "off");
                }
                else
                {
                    // In orbit: the weather under the orbit view's centre (or, when the view misses the
                    // world, the walker's, and said so); on foot: the camera's own place.
                    bool atCentre = b.OrreryOn && wx.OrbitCentre.HasValue;
                    Tarrock.Weather.LocalWeather w = atCentre ? wx.OrbitHere : wx.Here;
                    Tarrock.Weather.WeatherTape tape = wx.Tape;
                    if (atCentre)
                    {
                        Vec3d oc = wx.OrbitCentre.Value;
                        s.AppendFormat(ci, "weather under the orbit view's centre (lat {0:F1} lon {1:F1}, no ground water)", GlobeGeodesy.LatitudeOf(oc) / GlobeGeodesy.Degrees, GlobeGeodesy.LongitudeOf(oc) / GlobeGeodesy.Degrees);
                    }
                    else
                    {
                        s.Append(b.OrreryOn ? "weather at the WALKER's place (the orbit view's centre misses the world)" : "weather");
                    }

                    s.AppendFormat(ci, ": {0}  {1:F1} C  wind {2:F1} m/s from {3:F0} deg (gusts {4:F1})  humidity {5:F0}%  cloud {6:F0}% overhead {7:F0}% (tau {8:F1}, base {9:F0} m)\n",
                        w.Kind, w.Temperature, w.WindSpeed, (Math.Atan2(-w.WindEast, -w.WindNorth) / GlobeGeodesy.Degrees + 360.0) % 360.0, w.Gust,
                        w.Humidity * 100.0, w.SkyCover * 100.0, w.CloudCover * 100.0, w.OpticalDepth, w.CloudBase);
                    s.AppendFormat(ci, "  rain {0:F2} mm/h  snow {1:F2} mm/h  visibility {2:F0} m  fog {3:F2}  ground water {4:F2} mm (wet {5:F2}, puddles {6:F2})  snow lying {7:F1} mm  sun through {8:F2}\n",
                        w.RainRate, w.SnowRate, w.Visibility, w.Fog, w.GroundWater, w.Wetness, w.Puddles, w.SnowDepth, wx.SunThrough);
                    s.AppendFormat(ci, "  tape {0} ({1}) frame {2}/{3} day {4:F3}, {5}{6}  layers {7}  query {8:F2} ms, weather cpu {9:F2} ms, map bake {10:F0} ms\n",
                        wx.TapeName, tape != null ? tape.Model : string.Empty, wx.FrameIndex, tape != null ? tape.FrameCount - 1 : 0, wx.TapeDays,
                        wx.FollowClock ? "following the clock" : "SCRUBBED (the sky is the clock's)",
                        (wx.OverrideLabel != null ? "  INPUTS OVERRIDDEN: " + wx.OverrideLabel : string.Empty) + (wx.GroundWaterOverride.HasValue ? string.Format(ci, "  GROUND WATER HELD AT {0:F1} mm", wx.GroundWaterOverride.Value) : string.Empty),
                        wx.Layers, wx.LastQueryMs, wx.LastCpuMs, wx.Maps.LastBakeMs);
                    var holdText = new StringBuilder();
                    foreach (System.Collections.Generic.KeyValuePair<string, double> h in wx.HoldsHere)
                    {
                        holdText.AppendFormat(ci, "{0} {1:F0}%  ", h.Key, h.Value * 100.0);
                    }

                    int holdCount = wx.Holds != null ? wx.Holds.Count : 0;
                    s.AppendFormat(ci, "  office holds: {0}{1}  open sky seen sideways {2:F3}\n",
                        wx.HoldsOff ? "ALL OFF (dev, key B)  " : string.Empty,
                        holdText.Length > 0 ? (atCentre ? "under the orbit view's centre: " : "at the camera: ") + holdText.ToString() : (holdCount > 0 ? "none reach the camera (" + holdCount + " in force elsewhere or ended)" : "none"),
                        wx.OpenSkyHere);
                    SeaState sea = atCentre ? wx.OrbitHereSea : wx.HereSea;
                    s.AppendFormat(ci, "  sea {5}: {0}  ice {1:F0}%  current {2:F2} m/s toward {3:F0} deg  sea surface {4}\n",
                        sea.Sea > 0.0 ? (sea.Known ? "the tape's ocean" : "no ocean on this tape (ice from its thickness)") : "no sea under the cells", sea.IceFraction * 100.0,
                        Math.Sqrt(sea.CurrentEast * sea.CurrentEast + sea.CurrentNorth * sea.CurrentNorth), (Math.Atan2(sea.CurrentEast, sea.CurrentNorth) / GlobeGeodesy.Degrees + 360.0) % 360.0,
                        double.IsNaN(sea.SeaTemperature) ? "n/a" : sea.SeaTemperature.ToString("F1", ci) + " C", atCentre ? "under the orbit view's centre" : b.OrreryOn ? "at the walker's place" : "here");
                    if (b.OrreryOn)
                    {
                        s.AppendFormat(ci, "  orbit cloud: {0}  (cells' map baked in {1:F0} ms)\n",
                            wx.OrbitCurrents ? "HIDDEN for the currents' dev view" : wx.OrbitSpotted ? "SPOTTED: the seeded field at walked scale (dev view; not the lens's scale)" : "at the lens's scale: the cells' cover as smooth opacity, the field's texture where it is above a pixel", wx.OrbitBakeMs);
                        s.AppendFormat(ci, "  orbit ground: sea ice by its cover, lying snow by its cover (seen white){0}\n",
                            wx.OrbitCurrents ? string.Format(ci, "  CURRENTS (dev view): streaks moved at {0:F0}x the current's speed (walked m per real second); not the world's look", GlobeWeatherOrbit.CurrentExaggeration) : string.Empty);
                    }
                }
            }

            GlobeAuthoredScenes scenes = b.AuthoredScenes;
            for (int i = 0; scenes != null && i < scenes.Count; i++)
            {
                s.AppendFormat(ci, "{0}: {1} at {2:F0} m, {3} objects drawn\n",
                    scenes.SceneName(i), scenes.IsLoaded(i) ? "loaded" : "not loaded", scenes.DistanceTo(i), scenes.IsLoaded(i) ? scenes.ObjectsDrawn : 0);
            }

            return s.ToString();
        }
    }
}
#endif
