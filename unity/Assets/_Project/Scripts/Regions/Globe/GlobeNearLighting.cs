using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The sky's light at the camera's own place, as Unity's lights take it (GlobeLightRig): the
    /// sun's and the moon's directions in the walked view's frame, their direct light and the
    /// sky's, each the same linear term GlobeLight (GlobeCommon.hlsl) gives a surface there
    /// (<see cref="GlobeSkyLight"/>), and which body lights level ground more and so is the
    /// main light, the one that casts shadows. One light model: the globe shaders and the
    /// engine's lights add the same linear figures, and the eye's exposure and the night's
    /// grade are laid on every pixel afterwards (GlobeEyePass), so nothing here is fitted or
    /// exposed. Plain C#. The light follows the bodies' own altitudes, never the day,
    /// twilight or night band.
    /// </summary>
    public readonly struct GlobeNearLighting
    {
        private GlobeNearLighting(
            Vec3d sunDirection, Vec3d moonDirection, double sunSine, double moonSine,
            Vec3d sun, Vec3d moon, Vec3d ambientUp, Vec3d ambientDown)
        {
            SunDirection = sunDirection;
            MoonDirection = moonDirection;
            SunSine = sunSine;
            MoonSine = moonSine;
            SunLinear = sun;
            MoonLinear = moon;
            AmbientUpLinear = ambientUp;
            AmbientDownLinear = ambientDown;
            SunOnGround = GlobeSkyLight.Luminance(sun) * Math.Max(sunSine, 0.0);
            MoonOnGround = GlobeSkyLight.Luminance(moon) * Math.Max(moonSine, 0.0);
            Main = MainBody(SunOnGround, MoonOnGround);
        }

        /// <summary>Towards the sun, unit, walked view (Unity frame) at the camera's place.</summary>
        public Vec3d SunDirection { get; }

        /// <summary>Towards the moon from the camera's ground point, unit, walked view (it is near: each place sees it in its own direction).</summary>
        public Vec3d MoonDirection { get; }

        /// <summary>The sine of the sun's altitude at the camera's place.</summary>
        public double SunSine { get; }

        /// <summary>The sine of the moon's altitude at the camera's place.</summary>
        public double MoonSine { get; }

        /// <summary>Luminance of the sun's direct light on level ground (linear).</summary>
        public double SunOnGround { get; }

        /// <summary>Luminance of the moon's direct light on level ground (linear).</summary>
        public double MoonOnGround { get; }

        /// <summary>The body that lights level ground more: the main light, which casts the shadows.</summary>
        public GlobeLightBody Main { get; }

        /// <summary>The sun light's colour times intensity, linear (what Unity's light gives a face square to it).</summary>
        public Vec3d SunLinear { get; }

        /// <summary>The moon light's colour times intensity, linear.</summary>
        public Vec3d MoonLinear { get; }

        /// <summary>The ambient light on an up-facing face, linear (the moon's share of the sky included).</summary>
        public Vec3d AmbientUpLinear { get; }

        /// <summary>The ambient light on a down-facing face, linear.</summary>
        public Vec3d AmbientDownLinear { get; }

        /// <summary>Towards the main light, unit, walked view.</summary>
        public Vec3d MainDirection => Main == GlobeLightBody.Sun ? SunDirection : MoonDirection;

        /// <summary>The sine of the main light's altitude at the camera's place.</summary>
        public double MainSine => Main == GlobeLightBody.Sun ? SunSine : MoonSine;

        /// <summary>The near field's light for a camera: <paramref name="sky"/> answered at the camera's place.</summary>
        public static GlobeNearLighting At(in GlobeLens lens, in SkyAnswer sky, SkyDefinition definition)
        {
            Vec3d c = lens.C;
            double sunScale = GlobeSkyLight.SunScale(sky);
            double se = Vec3d.Dot(c, sky.SunDirection);
            Vec3d toMoon = (GlobeSkyLight.MoonPosition(sky) - c).Normalized();
            double moonSine = Vec3d.Dot(toMoon, c);
            Vec3d moon = GlobeSkyLight.MoonLightLinear(sky, definition, moonSine);
            Vec3d up = GlobeSkyLight.AmbientUp(se, sunScale) + moon * 0.3;
            Vec3d down = GlobeSkyLight.AmbientDown(se, sunScale);
            return new GlobeNearLighting(
                lens.ToUnity(sky.SunDirection), lens.ToUnity(toMoon), se, moonSine, GlobeSkyLight.SunLight(se, sunScale), moon, up, down);
        }

        /// <summary>
        /// The same light under cloud (GlobeLightSplit in GlobeCommon.hlsl under GlobeWeather.hlsl):
        /// each body's direct light times its transmission through the cloud toward it
        /// (<paramref name="sunThrough"/>, <paramref name="moonThrough"/>), and the sky's light, where
        /// <paramref name="cover"/> of the sky is clouded, replaced by what the cloud passes down
        /// (two-stream diffuse transmission 1 / (1 + 0.1125 tau) of the sun and sky above, at 85%),
        /// greyed. The main light is chosen again.
        /// </summary>
        public GlobeNearLighting UnderCloud(double sunThrough, double moonThrough, double cover, double tauInCloud)
        {
            double c = Math.Max(0.0, Math.Min(1.0, cover));
            double td = 1.0 / (1.0 + 0.1125 * tauInCloud);
            Vec3d level = SunLinear * Math.Max(SunSine, 0.0) + MoonLinear * Math.Max(MoonSine, 0.0);
            return new GlobeNearLighting(
                SunDirection, MoonDirection, SunSine, MoonSine,
                SunLinear * sunThrough, MoonLinear * moonThrough,
                Cloudy(AmbientUpLinear, level, c, td), Cloudy(AmbientDownLinear, level, c, td));
        }

        private static Vec3d Cloudy(Vec3d amb, Vec3d level, double c, double td)
        {
            Vec3d under = (level + amb) * (td * 0.85);
            double grey = GlobeSkyLight.Luminance(under);
            var g = new Vec3d(grey * 0.97, grey, grey * 1.04);
            Vec3d mixed = under * 0.4 + g * 0.6;
            return amb * (1.0 - c) + mixed * c;
        }

        /// <summary>The light on level ground (the eye's key), linear: the sky's up-facing light and both bodies' direct light.</summary>
        public Vec3d LevelLinear => AmbientUpLinear + SunLinear * Math.Max(SunSine, 0.0) + MoonLinear * Math.Max(MoonSine, 0.0);

        /// <summary>The main light: the sun unless the moon lights level ground more.</summary>
        public static GlobeLightBody MainBody(double sunOnGround, double moonOnGround) =>
            moonOnGround > sunOnGround ? GlobeLightBody.Moon : GlobeLightBody.Sun;
    }
}
