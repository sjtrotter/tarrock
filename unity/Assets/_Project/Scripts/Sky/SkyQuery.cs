using System;

namespace Tarrock.Sky
{
    /// <summary>
    /// The sky query (technical.md §The sky and the world underneath): a pure function of
    /// the sky's definition, the release stamps, a place and an instant. No stepping, no
    /// stored state, no allocation; any instant costs one call.
    /// </summary>
    public static class SkyQuery
    {
        public static SkyAnswer At(SkyDefinition sky, ReleaseStamps stamps, GlobePlace place, double instantDays)
        {
            if (sky == null)
            {
                throw new ArgumentNullException(nameof(sky));
            }

            if (double.IsNaN(instantDays) || double.IsInfinity(instantDays))
            {
                throw new ArgumentOutOfRangeException(nameof(instantDays));
            }

            double t = instantDays;
            SunState sunState = SkyMath.SunAt(sky, stamps.Sun, stamps.Death, t);
            Vec3d sun = sunState.Sun;
            Vec3d moonCentre = SkyMath.MoonAt(sky, stamps, t, sunState);
            bool moonFree = stamps.IsMoonReleasedAt(t);
            double moonDistance = moonFree ? moonCentre.Length : sky.BoundMoonDistance;
            Vec3d moon = moonFree ? moonCentre * (1.0 / moonDistance) : SkyMath.BoundMoon(sky);
            Vec3d up = place.Up;
            Vec3d east = place.East;
            Vec3d north = place.North;

            double sunAltitude = Math.Asin(SkyMath.Clamp1(Vec3d.Dot(up, sun)));
            SkyBand band = sunAltitude >= sky.DayMinAltitude
                ? SkyBand.Day
                : (sunAltitude >= sky.NightMaxAltitude ? SkyBand.Twilight : SkyBand.Night);

            // The moon is near, so it is seen from the place, not from the world's centre.
            Vec3d toMoon = moonCentre + up * -1.0;
            double moonAltitude = Math.Asin(SkyMath.Clamp1(Vec3d.Dot(up, toMoon) / toMoon.Length));

            return new SkyAnswer(
                sun,
                sunAltitude,
                Azimuth(sun, east, north),
                band,
                SkyMath.SeasonAt(sky, stamps.Death, t, place.Latitude),
                moon,
                moonDistance,
                moonAltitude,
                Azimuth(toMoon, east, north),
                SkyMath.MoonPhaseAngle(moon, sun),
                SkyMath.MoonShadow(sky, moonCentre, sun),
                // Only a sun that shows (the day band: any of its disc above the horizon) can be hidden.
                band == SkyBand.Day ? SkyMath.EclipseCoverage(sky, sun, toMoon) : 0.0,
                SkyMath.SpinAngle(sky, sunState));
        }

        /// <summary>
        /// The free moon's orbit as it stands at <paramref name="instantDays"/>, for drawing:
        /// <paramref name="points"/>.Length points evenly in time round one lap of its ellipse
        /// (the sun's slow turning of it held at that instant), the first at perigee, in the
        /// ground frame as the ground stands then, in world radii. False, writing nothing,
        /// while the moon is bound (it hangs; it has no orbit).
        /// </summary>
        public static bool MoonOrbitPath(SkyDefinition sky, ReleaseStamps stamps, double instantDays, Vec3d[] points)
        {
            if (sky == null)
            {
                throw new ArgumentNullException(nameof(sky));
            }

            if (points == null)
            {
                throw new ArgumentNullException(nameof(points));
            }

            if (!stamps.IsMoonReleasedAt(instantDays))
            {
                return false;
            }

            MoonOrbit orbit = SkyMath.BuildMoonOrbit(sky, stamps, stamps.Moon.Value);
            double spin = SkyMath.SpinAngle(sky, SkyMath.SunAt(sky, stamps.Sun, stamps.Death, instantDays));
            for (int i = 0; i < points.Length; i++)
            {
                double t = orbit.Stamp + sky.MoonMonthDays * i / points.Length;
                points[i] = SkyMath.MoonInertialAt(orbit, t, instantDays).RotateAbout(Vec3d.UnitY, -spin);
            }

            return true;
        }

        private static double Azimuth(Vec3d direction, Vec3d east, Vec3d north)
        {
            double a = Math.Atan2(Vec3d.Dot(direction, east), Vec3d.Dot(direction, north));
            return a < 0.0 ? a + SkyMath.Tau : a;
        }
    }
}
