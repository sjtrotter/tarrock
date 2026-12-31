using System;

namespace Tarrock.Sky
{
    /// <summary>
    /// The reference sky's formulae, ported operation for operation so the golden vectors
    /// match: the sun from climate2.js skyAt and seasonAt, the spin, the bound moon's
    /// direction and the phase from globe-v2.html (spinAngle, boundMoon, moonPhase). The
    /// moon's distances and the free moon's orbit (an ellipse turned slowly by the sun), the
    /// world's shadow on the moon and the eclipse of the sun are not the reference's: they
    /// follow the physics (world.md §Time, "The moon"; technical.md §Time, "The sky port";
    /// tools/sky-vectors/generate.mjs writes the same rules independently).
    /// Frames: the ground (body) frame of <see cref="Vec3d"/>; the inertial frame has the
    /// same pole and does not turn. The ground is the inertial frame turned about the
    /// pole by the spin angle.
    /// </summary>
    internal static class SkyMath
    {
        internal const double Tau = Math.PI * 2.0;

        internal static SunState SunAt(SkyDefinition sky, double? sunStamp, double? deathStamp, double t)
        {
            bool yearOn = deathStamp.HasValue && t >= deathStamp.Value;
            bool spinOn = sunStamp.HasValue && t >= sunStamp.Value;
            double orbit = yearOn
                ? sky.YearStartAngle + Tau * (t - deathStamp.Value) / sky.YearLengthDays
                : sky.YearStartAngle;
            double declination = Math.Asin(Math.Sin(sky.Tilt) * Math.Sin(orbit));
            // The Sun's stamp is a clock noon, so the sun starts from longitude 0: no jump.
            double sunLongitude = spinOn ? -Tau * (t - sunStamp.Value) / sky.DayLengthDays : 0.0;
            double c = Math.Cos(declination);
            var sun = new Vec3d(c * Math.Sin(sunLongitude), Math.Sin(declination), c * Math.Cos(sunLongitude));
            return new SunState(spinOn, yearOn, orbit, declination, sunLongitude, sun);
        }

        internal static Season SeasonAt(SkyDefinition sky, double? deathStamp, double t, double latitude)
        {
            if (!(deathStamp.HasValue && t >= deathStamp.Value))
            {
                return Season.None;
            }

            double year = sky.YearLengthDays;
            double sinceSpring = t - deathStamp.Value + sky.YearStartAngle / Tau * year;
            double dayOfYear = (sinceSpring % year + year) % year;
            int quarter = (int)Math.Floor((dayOfYear / sky.SeasonLengthDays % 4.0 + 4.0) % 4.0);
            if (latitude >= 0.0)
            {
                switch (quarter)
                {
                    case 0: return Season.Spring;
                    case 1: return Season.Summer;
                    case 2: return Season.Autumn;
                    default: return Season.Winter;
                }
            }

            switch (quarter)
            {
                case 0: return Season.Autumn;
                case 1: return Season.Winter;
                case 2: return Season.Spring;
                default: return Season.Summer;
            }
        }

        /// <summary>The ground's turn about the pole against the inertial frame: the sun's right ascension less its ground longitude.</summary>
        internal static double SpinAngle(SkyDefinition sky, SunState sun) =>
            Math.Atan2(Math.Cos(sky.Tilt) * Math.Sin(sun.Orbit), Math.Cos(sun.Orbit)) - sun.SunLongitude;

        /// <summary>The ecliptic's pole in the inertial frame.</summary>
        internal static Vec3d EclipticPole(SkyDefinition sky) => new Vec3d(-Math.Sin(sky.Tilt), Math.Cos(sky.Tilt), 0.0);

        /// <summary>The bound moon: over the Mirrormarsh (longitude 180), turned east by the offset.</summary>
        internal static Vec3d BoundMoon(SkyDefinition sky)
        {
            double l = Math.PI + sky.BoundMoonOffset;
            return new Vec3d(Math.Sin(l), 0.0, Math.Cos(l));
        }

        /// <summary>The bound moon's centre, in world radii: over the Mirrormarsh at the bound distance.</summary>
        internal static Vec3d BoundMoonPosition(SkyDefinition sky) => BoundMoon(sky) * sky.BoundMoonDistance;

        /// <summary>
        /// The free moon's orbit as the Moon lets it go (world.md §Time, "The moon"): its
        /// perigee where the bound moon hangs at that instant, carried among the stars by the
        /// ground's turn then (each office lets go from wherever the sky stands at its stamp);
        /// its plane the world's equator as it stands then, so it moves prograde about the
        /// pole (+Y in the inertial frame) and its tilt to the ecliptic is the world's tilt.
        /// </summary>
        internal static MoonOrbit BuildMoonOrbit(SkyDefinition sky, ReleaseStamps stamps, double moonStamp)
        {
            SunState atRelease = SunAt(sky, stamps.Sun, stamps.Death, moonStamp);
            Vec3d perigee = BoundMoon(sky).RotateAbout(Vec3d.UnitY, SpinAngle(sky, atRelease));
            Vec3d ahead = Vec3d.Cross(Vec3d.UnitY, perigee).Normalized();
            return new MoonOrbit(
                moonStamp,
                perigee,
                ahead,
                EclipticPole(sky),
                sky.MoonSemiMajorAxis,
                sky.MoonEccentricity,
                Tau / sky.MoonMonthDays,
                sky.MoonNodeRate,
                sky.MoonPerigeeRate);
        }

        /// <summary>Newton's steps on Kepler's equation: enough for 1e-15 at the prototype's eccentricity (4 suffice).</summary>
        internal const int KeplerSteps = 6;

        /// <summary>
        /// The eccentric anomaly E with E - e sin E = <paramref name="meanAnomaly"/>: the mean
        /// anomaly brought into [-pi, pi), a start of M + e sin M, then a fixed number of
        /// Newton's steps, so the arithmetic is the same on every machine (and in the
        /// generator's JavaScript).
        /// </summary>
        internal static double EccentricAnomaly(double meanAnomaly, double e)
        {
            double m = meanAnomaly - Tau * Math.Floor(meanAnomaly / Tau + 0.5);
            double x = m + e * Math.Sin(m);
            for (int i = 0; i < KeplerSteps; i++)
            {
                x -= (x - e * Math.Sin(x) - m) / (1.0 - e * Math.Cos(x));
            }

            return x;
        }

        /// <summary>
        /// The free moon's centre in the inertial frame, in world radii, at
        /// <paramref name="t"/> (any t: the formula runs backwards before the release too).
        /// Kepler's ellipse in the plane of the release, its perigee turned forwards within it
        /// and the whole plane turned about the ecliptic's pole by the node's backward creep.
        /// </summary>
        internal static Vec3d MoonInertialAt(in MoonOrbit orbit, double t) => MoonInertialAt(orbit, t, t);

        /// <summary>
        /// The free moon's centre in the inertial frame where Kepler's motion puts it at
        /// <paramref name="t"/> on the orbit as the sun's pull has turned it by
        /// <paramref name="turnedAt"/> (the same instant for the moon itself; another to trace
        /// the orbit as it stands, for drawing).
        /// </summary>
        internal static Vec3d MoonInertialAt(in MoonOrbit orbit, double t, double turnedAt)
        {
            double e = orbit.Eccentricity;
            double a = orbit.SemiMajorAxis;
            double ea = EccentricAnomaly(orbit.MeanMotion * (t - orbit.Stamp), e);
            double x = a * (Math.Cos(ea) - e);
            double y = a * Math.Sqrt(1.0 - e * e) * Math.Sin(ea);

            // The perigee's longitude moves at PerigeeRate; the node at NodeRate; so within the
            // plane the perigee moves from the node at their difference.
            double d = turnedAt - orbit.Stamp;
            double w = (orbit.PerigeeRate - orbit.NodeRate) * d;
            double cw = Math.Cos(w), sw = Math.Sin(w);
            Vec3d p = orbit.Perigee * cw + orbit.Ahead * sw;
            Vec3d q = orbit.Ahead * cw - orbit.Perigee * sw;
            return (p * x + q * y).RotateAbout(orbit.EclipticPole, orbit.NodeRate * d);
        }

        /// <summary>The free moon's centre in the ground frame, in world radii, at <paramref name="t"/>, unclamped (any t).</summary>
        internal static Vec3d MoonFreeAt(SkyDefinition sky, in MoonOrbit orbit, double t, SunState sunAtT) =>
            MoonInertialAt(orbit, t).RotateAbout(Vec3d.UnitY, -SpinAngle(sky, sunAtT));

        /// <summary>The moon's centre in the ground frame, in world radii: bound over the Mirrormarsh, or free on its orbit.</summary>
        internal static Vec3d MoonAt(SkyDefinition sky, ReleaseStamps stamps, double t, SunState sunAtT)
        {
            if (!stamps.IsMoonReleasedAt(t))
            {
                return BoundMoonPosition(sky);
            }

            double moonStamp = stamps.Moon.Value;
            return MoonFreeAt(sky, BuildMoonOrbit(sky, stamps, moonStamp), t, sunAtT);
        }

        /// <summary>
        /// How much of the moon's disc lies in the world's full shadow, 0 to 1. The shadow is a
        /// cone (technical.md §Time, "The sky port"): the sun is wider than the world, so the
        /// umbra narrows to a tip <see cref="SkyDefinition.UmbraLength"/> radii behind it. The
        /// moon (its centre <paramref name="moonCentre"/>, in world radii) is a disc across the
    /// shadow's axis at its own distance along it; the answer is
        /// the share of that disc inside the umbra's circle there. 0 on the sunward side or
        /// beyond the tip.
        /// </summary>
        internal static double MoonShadow(SkyDefinition sky, Vec3d moonCentre, Vec3d sun)
        {
            Vec3d m = moonCentre;
            double behind = -Vec3d.Dot(m, sun);
            if (!(behind > 0.0) || !(behind < sky.UmbraLength))
            {
                return 0.0;
            }

            double offAxis = (m + sun * behind).Length;
            double r = sky.MoonRadius;
            return CircleOverlapArea(r, UmbraRadiusAt(sky, behind), offAxis) / (Math.PI * r * r);
        }

        /// <summary>The umbra's radius, in world radii, <paramref name="behind"/> radii behind the world's centre along the shadow's axis.</summary>
        internal static double UmbraRadiusAt(SkyDefinition sky, double behind) =>
            (sky.UmbraLength - behind) * Math.Tan(sky.UmbraHalfAngle);

        /// <summary>
        /// How much of the sun's disc the moon hides, 0 to 1, seen along <paramref name="toMoon"/>
        /// (from the eye to the moon's centre, in world radii). Two discs in the sky, the sun's
        /// of <see cref="SkyDefinition.SunAngularRadius"/> (its parallax is negligible) and the
        /// moon's of asin(moon radius / distance), their centres the angle between the two
        /// directions apart, treated as flat circles: the share of the sun's disc covered.
        /// 1 when the moon covers it all; (moon / sun)^2 when the moon sits inside it (annular).
        /// </summary>
        internal static double EclipseCoverage(SkyDefinition sky, Vec3d sun, Vec3d toMoon)
        {
            double distance = toMoon.Length;
            double moonRadius = Math.Asin(Math.Min(1.0, sky.MoonRadius / distance));
            double sunRadius = sky.SunAngularRadius;
            double separation = Math.Atan2(Vec3d.Cross(toMoon, sun).Length, Vec3d.Dot(toMoon, sun));
            return CircleOverlapArea(sunRadius, moonRadius, separation) / (Math.PI * sunRadius * sunRadius);
        }

        /// <summary>
        /// The area common to two circles of radii <paramref name="r1"/> and <paramref name="r2"/>
        /// whose centres are <paramref name="d"/> apart (flat geometry). 0 when they are apart
        /// or touch; the smaller circle's whole area when it lies inside the other.
        /// </summary>
        internal static double CircleOverlapArea(double r1, double r2, double d)
        {
            if (!(d < r1 + r2))
            {
                return 0.0;
            }

            double small = Math.Min(r1, r2);
            if (d <= Math.Abs(r1 - r2))
            {
                return Math.PI * small * small;
            }

            double a1 = Math.Acos(Clamp1((d * d + r1 * r1 - r2 * r2) / (2.0 * d * r1)));
            double a2 = Math.Acos(Clamp1((d * d + r2 * r2 - r1 * r1) / (2.0 * d * r2)));
            double k = (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2);
            return r1 * r1 * a1 + r2 * r2 * a2 - 0.5 * Math.Sqrt(Math.Max(0.0, k));
        }

        /// <summary>The moon's angle past new, 0 to 2 pi: under pi is waxing (moonPhase).</summary>
        internal static double MoonPhaseAngle(Vec3d moon, Vec3d sun)
        {
            double elongation = Math.Acos(Clamp1(Vec3d.Dot(sun, moon)));
            double east = sun.Z * moon.X - sun.X * moon.Z;
            return east > 0.0 ? elongation : Tau - elongation;
        }

        internal static MoonPhase PhaseOf(double phaseAngle) => (MoonPhase)(int)(JsRound(phaseAngle / Tau * 8.0) % 8.0);

        internal static double Clamp1(double x) => Math.Max(-1.0, Math.Min(1.0, x));

        /// <summary>JavaScript's Math.round: halves round up, unlike Math.Round's default.</summary>
        internal static double JsRound(double x)
        {
            double r = Math.Floor(x);
            return x - r >= 0.5 ? r + 1.0 : r;
        }
    }
}
