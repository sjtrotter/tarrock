using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The sky as a light for the walked view: the moon (where it stands at its distance at
    /// the instant, how much of it is lit, how large it shows, red while it lies in the
    /// world's shadow) and the eye's adaptation to the light at
    /// the camera's own place. Plain C#, mirrored by GlobeLight in GlobeCommon.hlsl, which
    /// adds the same terms per vertex at each vertex's own place. The palette is held in
    /// display values, as the bench wrote it; the light is linear (each term's display figure
    /// raised to <see cref="Gamma"/>), added as the engine adds its own lights. The day, twilight and night band is not read here: the light
    /// follows the sun's and the moon's own altitudes; the band (SkyAnswer.Band) is the sky
    /// query's to name.
    /// </summary>
    public static class GlobeSkyLight
    {
        /// <summary>The starlight floor: the sky's light on the ground with no sun and no moon.</summary>
        public static readonly Vec3d StarlightFloor = new Vec3d(0.045, 0.05, 0.08);

        /// <summary>The sky's ambient light by day (the bench's).</summary>
        public static readonly Vec3d DaylightAmbient = new Vec3d(0.56, 0.62, 0.72);

        /// <summary>A full moon overhead, out of the world's shadow (a cool white).</summary>
        public static readonly Vec3d FullMoon = new Vec3d(0.16, 0.18, 0.23);

        /// <summary>
        /// The moon's light deep in the world's shadow: copper red and next to nothing (ruling,
        /// 2026-12-23: an eclipsed moon is lit only by sunlight bent through the world's air,
        /// about a two-thousandth of the full moon's light, as a dark lunar eclipse is). It was
        /// nearly the full moon's strength in red, which lit the night side's cloud red over black
        /// ground in the orrery.
        /// </summary>
        public static readonly Vec3d RedMoon = new Vec3d(2.0e-4, 6.2e-5, 3.0e-5);

        /// <summary>What is left of the daylight (the sun's and the sky's) at totality: dark, not black.</summary>
        public const double TotalityLight = 0.15;

        /// <summary>The moon's centre in the ground frame, in units of the walked radius, at its distance at that instant.</summary>
        public static Vec3d MoonPosition(in SkyAnswer answer) => answer.MoonCentre;

        /// <summary>The lit fraction of the moon's face seen from the world (0 new, 1 full).</summary>
        public static double LitFraction(in SkyAnswer answer) => 0.5 * (1.0 - Math.Cos(answer.MoonPhaseAngle));

        /// <summary>
        /// How bright the moon's light is for its size in the sky: its apparent area, as the
        /// square of its mean distance (the semi-major axis) over its distance now, so the moon
        /// at its mean distance gives <see cref="FullMoon"/>. About 7.7 times brighter at the
        /// nearest point than at the farthest; the bound moon, at the nearest distance, 3.55.
        /// </summary>
        public static double MoonBrightness(SkyDefinition sky, in SkyAnswer answer)
        {
            double k = sky.MoonSemiMajorAxis / answer.MoonDistance;
            return k * k;
        }

        /// <summary>The moon's light at full strength overhead: phase times colour, turning red in the world's shadow, times its brightness for its size.</summary>
        public static Vec3d MoonLight(in SkyAnswer answer, SkyDefinition sky)
        {
            double shadow = Math.Min(1.0, Math.Max(0.0, answer.MoonShadow));
            return (FullMoon * (1.0 - shadow) + RedMoon * shadow) * (LitFraction(answer) * MoonBrightness(sky, answer));
        }

        /// <summary>The moon's width in the sky seen from <paramref name="place"/> (a unit ground-frame vector), radians.</summary>
        public static double MoonApparentDiameter(SkyDefinition sky, in SkyAnswer answer, Vec3d place) =>
            2.0 * Math.Asin(Math.Min(1.0, sky.MoonRadius / (answer.MoonCentre - place).Length));

        /// <summary>
        /// How much of the daylight is left while the moon hides part of the sun: falls with the
        /// share hidden, down to <see cref="TotalityLight"/> when it is all hidden. The sky's
        /// own light is scattered sunlight, so it falls with it.
        /// </summary>
        public static double SunScale(in SkyAnswer answer) => 1.0 - (1.0 - TotalityLight) * answer.EclipseCoverage;

        /// <summary>
        /// The share of the sun's disc still showing (1 - the eclipse's coverage): what is left
        /// of the sun's own image, its glint on the water. None at totality.
        /// </summary>
        public static double SunShown(in SkyAnswer answer) => 1.0 - answer.EclipseCoverage;

        /// <summary>
        /// The picture's transfer: a display value v (0 to 1, as the bench writes it) is the
        /// linear value v^2.2, and the eye's step (GlobeEyePass) shows a linear value c as
        /// c^(1/2.2). Every light, palette colour and exposure below is its display figure
        /// raised to this power, so wherever the old look was a product (an albedo times a
        /// light times the exposure) it carries over exactly; only sums of lights change, now
        /// added in linear light as the engine's own lights add.
        /// </summary>
        public const double Gamma = 2.2;

        public static double ToLinear(double display) => display > 0.0 ? Math.Pow(display, Gamma) : 0.0;

        public static double ToDisplay(double linear) => linear > 0.0 ? Math.Pow(linear, 1.0 / Gamma) : 0.0;

        public static Vec3d ToLinear(Vec3d display) => new Vec3d(ToLinear(display.X), ToLinear(display.Y), ToLinear(display.Z));

        public static Vec3d ToDisplay(Vec3d linear) => new Vec3d(ToDisplay(linear.X), ToDisplay(linear.Y), ToDisplay(linear.Z));

        /// <summary>The sun's altitude the linear sun is balanced at: the spawn's sun, the reference of <see cref="ReferenceKey"/>.</summary>
        public const double ReferenceSunAltitudeDegrees = 20.0;

        /// <summary>
        /// The linear sun's balance: per channel, what makes the sun's light, added to the sky's
        /// in linear light, give level ground under the reference sun the colour and strength
        /// the display palette gave it (the display palette added the warm sun to the blue sky
        /// in display values, which comes out paler than the same lights added linearly). Worked
        /// out once from the palette (<see cref="BalanceAt"/>): about (1.45, 1.94, 2.96).
        /// </summary>
        public static readonly Vec3d SunBalance = BalanceAt(Math.Sin(ReferenceSunAltitudeDegrees * Math.PI / 180.0));

        /// <summary>The balance that makes level ground under a sun at sine <paramref name="se"/> come out as the display palette's.</summary>
        public static Vec3d BalanceAt(double se)
        {
            Vec3d ambient = AmbientUpDisplay(se, 1.0);
            Vec3d direct = SunDisplay(se, 1.0);
            Vec3d target = ToLinear(ambient + direct * se) - ToLinear(ambient);
            Vec3d unbalanced = ToLinear(direct) * se;
            return new Vec3d(target.X / unbalanced.X, target.Y / unbalanced.Y, target.Z / unbalanced.Z);
        }

        // How far the day's sky light has taken over from the starlight floor, by the sun's sine.
        private static double DayShare(double se) => GlobeNoise.SmoothStep(-0.21, 0.18, se);

        private static double SunVisible(double se) => GlobeNoise.SmoothStep(-0.035, 0.09, se);

        /// <summary>The sky's light on a face looking straight up, display values (the bench's ambient).</summary>
        public static Vec3d AmbientUpDisplay(double se, double sunScale)
        {
            double k = DayShare(se);
            return StarlightFloor * (1.0 - k) + DaylightAmbient * (sunScale * k);
        }

        /// <summary>The sky's light on a face looking straight down, display values.</summary>
        public static Vec3d AmbientDownDisplay(double se, double sunScale)
        {
            double k = DayShare(se);
            return StarlightFloor * (0.75 * (1.0 - k)) + DaylightAmbient * (0.7 * sunScale * k);
        }

        /// <summary>The sun's direct light on a face square to it, display values (the bench's sun term).</summary>
        public static Vec3d SunDisplay(double se, double sunScale) => SkyPalette.DirectSun(se) * (1.05 * SunVisible(se) * sunScale);

        /// <summary>The sky's light on an up-facing face, linear (between it and <see cref="AmbientDown"/> a face takes its share by how far it faces up).</summary>
        public static Vec3d AmbientUp(double se, double sunScale) => ToLinear(AmbientUpDisplay(se, sunScale));

        /// <summary>The sky's light on a down-facing face, linear.</summary>
        public static Vec3d AmbientDown(double se, double sunScale) => ToLinear(AmbientDownDisplay(se, sunScale));

        /// <summary>The sun's direct light on a face square to it, linear: the display figure raised to <see cref="Gamma"/>, balanced (<see cref="SunBalance"/>).</summary>
        public static Vec3d SunLight(double se, double sunScale)
        {
            Vec3d c = ToLinear(SunDisplay(se, sunScale));
            return new Vec3d(c.X * SunBalance.X, c.Y * SunBalance.Y, c.Z * SunBalance.Z);
        }

        /// <summary>The sine of the moon's altitude seen from <paramref name="place"/> (it is near: each place sees it in its own direction).</summary>
        public static double MoonSine(Vec3d place, in SkyAnswer answer) => Vec3d.Dot((MoonPosition(answer) - place).Normalized(), place);

        /// <summary>
        /// The moon's direct light on a face square to it at a place where it stands at sine
        /// <paramref name="moonSine"/>, linear: the display figure (<see cref="MoonLight"/>, faded
        /// at the horizon) raised to <see cref="Gamma"/>. A face also takes 0.3 of it from the
        /// sky round the moon, by how far it faces up.
        /// </summary>
        public static Vec3d MoonLightLinear(in SkyAnswer answer, SkyDefinition sky, double moonSine) =>
            ToLinear(MoonLight(answer, sky) * GlobeNoise.SmoothStep(-0.03, 0.06, moonSine));

        /// <summary>
        /// The light falling on level ground at <paramref name="place"/> (the shaders' GlobeLight
        /// with the normal straight up), linear.
        /// </summary>
        public static Vec3d LevelLight(Vec3d place, in SkyAnswer answer, SkyDefinition sky, double sunScale)
        {
            double se = Vec3d.Dot(place, answer.SunDirection);
            double ms = MoonSine(place, answer);
            return AmbientUp(se, sunScale) + SunLight(se, sunScale) * Math.Max(se, 0.0)
                + MoonLightLinear(answer, sky, ms) * (Math.Max(ms, 0.0) + 0.3);
        }

        /// <summary>The part of <see cref="LevelLight"/> the night gives: the starlight floor and the moon, linear.</summary>
        public static Vec3d NightLevelLight(Vec3d place, in SkyAnswer answer, SkyDefinition sky)
        {
            double se = Vec3d.Dot(place, answer.SunDirection);
            double ms = MoonSine(place, answer);
            return ToLinear(StarlightFloor * (1.0 - DayShare(se))) + MoonLightLinear(answer, sky, ms) * (Math.Max(ms, 0.0) + 0.3);
        }

        /// <summary>
        /// Where the air shows a light that truly stands at <paramref name="direction"/> (walked
        /// view, Unity frame, +Y up): lifted by the bending of light, which is
        /// <paramref name="horizonRefraction"/> at the horizon and fades with height
        /// (Bennett's curve, scaled to that figure). Below the horizon the lift stays the
        /// horizon's, so a sun at the day's edge (SkyDefinition.DayMinAltitude) shows its upper
        /// rim on the horizon. For drawing only: the sky query, the band and the light use the
        /// true direction.
        /// </summary>
        public static Vec3d Apparent(Vec3d direction, double horizonRefraction)
        {
            double horizontal = Math.Sqrt(direction.X * direction.X + direction.Z * direction.Z);
            if (horizontal < 1e-9 || !(horizonRefraction > 0.0))
            {
                return direction;
            }

            double altitude = Math.Atan2(direction.Y, horizontal);
            double lifted = altitude + horizonRefraction * Bennett(altitude) / Bennett(0.0);
            double c = Math.Cos(lifted) / horizontal;
            return new Vec3d(direction.X * c, Math.Sin(lifted), direction.Z * c);
        }

        // Bennett's refraction at a true altitude (radians in, arcminutes out), held at the
        // horizon's value below it and never negative.
        private static double Bennett(double altitude)
        {
            double h = Math.Max(0.0, altitude * 180.0 / Math.PI);
            return Math.Max(0.0, 1.0 / Math.Tan((h + 7.31 / (h + 4.4)) * Math.PI / 180.0));
        }

        /// <summary>Luminance of a colour (Rec. 709 weights).</summary>
        public static double Luminance(Vec3d c) => 0.2126 * c.X + 0.7152 * c.Y + 0.0722 * c.Z;

        /// <summary>The level light, display luminance, the eye is adapted to with no change (the spawn's sun 20 degrees up).</summary>
        public const double ReferenceKey = 0.95;

        private const double Adaptation = 0.75;
        private const double MinExposure = 0.6;
        private const double MaxExposure = 7.0;

        /// <summary>
        /// The exposure (linear: the eye's step multiplies linear light by it) the eye settles at
        /// under <paramref name="levelLight"/> (linear): partial adaptation (night stays darker
        /// than day, but the ground reads), 1 at the reference. The display figures of the
        /// first build (0.95 reference, 0.75 adaptation, 0.6 to 7 times) raised to <see cref="Gamma"/>.
        /// </summary>
        public static double Exposure(Vec3d levelLight)
        {
            double key = Math.Max(1e-9, Luminance(levelLight));
            return Clamp(Math.Pow(ToLinear(ReferenceKey) / key, Adaptation), ToLinear(MinExposure), ToLinear(MaxExposure));
        }

        /// <summary>
        /// The night's adaptation: under moon and starlight alone the eye adapts only part of
        /// the way, so the picture shows (as display brightness on level ground)
        /// <see cref="NightKey"/> x key^(1 - <see cref="NightAdaptation"/>) in display terms:
        /// the near moon's night still clearly brighter than the far moon's, and both clearly
        /// night. The light itself keeps its ratio; only the eye and the grade change.
        /// </summary>
        public const double NightKey = 0.47;

        /// <summary>How far the eye adapts by night (0 not at all, 1 fully); the day's is 0.75.</summary>
        public const double NightAdaptation = 0.6;

        /// <summary>
        /// The share of the light on level ground at <paramref name="place"/> that the night
        /// gives (the starlight floor and the moon) rather than the sun and the day sky: 0 by
        /// full day, 1 with the sun well down. Taken on display values (the linear luminances'
        /// ratio to the power 1/2.2), as the grade's thresholds were set.
        /// </summary>
        public static double NightShare(Vec3d place, in SkyAnswer answer, SkyDefinition sky, double sunScale)
        {
            double total = Luminance(LevelLight(place, answer, sky, sunScale));
            double night = Luminance(NightLevelLight(place, answer, sky));
            return total > 1e-12 ? Clamp(ToDisplay(night / total), 0.0, 1.0) : 1.0;
        }

        /// <summary>How much of the night's adaptation and grade apply: none until the night gives half the light, all by nine tenths.</summary>
        public static double NightWeight(double nightShare) => GlobeNoise.SmoothStep(0.5, 0.9, nightShare);

        /// <summary>The exposure (linear) the eye settles at under <paramref name="levelLight"/> (linear) given by the night alone (see <see cref="NightKey"/>).</summary>
        public static double NightExposure(Vec3d levelLight)
        {
            double key = Math.Max(1e-9, Luminance(levelLight));
            return Clamp(ToLinear(NightKey) * Math.Pow(key, -NightAdaptation), ToLinear(MinExposure * 0.5), ToLinear(MaxExposure));
        }

        /// <summary>The exposure (linear) for <paramref name="levelLight"/> (linear), the day's adaptation giving way to the night's by <paramref name="nightWeight"/> (0 to 1).</summary>
        public static double Exposure(Vec3d levelLight, double nightWeight)
        {
            double w = Clamp(nightWeight, 0.0, 1.0);
            return Math.Exp(Math.Log(Exposure(levelLight)) * (1.0 - w) + Math.Log(NightExposure(levelLight)) * w);
        }

        /// <summary>A linear exposure as the display multiplier it amounts to (the first build's exposure figure).</summary>
        public static double DisplayExposure(double linearExposure) => ToDisplay(linearExposure);

        private static double Clamp(double v, double lo, double hi) => Math.Min(hi, Math.Max(lo, v));

        /// <summary>Move an adapted exposure towards its target over <paramref name="dt"/> seconds (the eye takes about two).</summary>
        public static double Adapt(double current, double target, double dt)
        {
            if (!(dt > 0.0) || !(current > 0.0))
            {
                return target;
            }

            double k = 1.0 - Math.Exp(-dt / 1.8);
            return Math.Exp(Math.Log(current) + (Math.Log(target) - Math.Log(current)) * k);
        }
    }
}
