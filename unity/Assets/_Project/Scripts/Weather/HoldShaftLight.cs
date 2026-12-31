using System;

namespace Tarrock.Weather
{
    /// <summary>
    /// The light a place under the cloud sees sideways through an office hold's clearing (a shaft through
    /// the whole depth of the cloud, its foot the zone's reach at the cloud's base, widening above at the
    /// clearing's slope): the open sky seen through both its foot and its top, and the shaft's wall seen
    /// through its foot, the wall's light from an energy-conserving cavity estimate. Pure and deterministic.
    /// </summary>
    public static class HoldShaftLight
    {
        /// <summary>The share of the sky a level place sees through the foot alone (the disc's view factor: WeatherMath.DiskViewFactor).</summary>
        public static double FootShare(double distance, double reach, double baseAbove) => WeatherMath.DiskViewFactor(distance, reach, baseAbove);

        /// <summary>The albedo of a thick sunlit cloud face (the cloud drawing has none of its own).</summary>
        public const double WallAlbedo = 0.85;

        /// <summary>
        /// The share of the sky's hemisphere (cosine-weighted) a level place <paramref name="distance"/> m
        /// from the shaft's axis sees as open sky: the directions that pass within <paramref name="reach"/>
        /// at the base, <paramref name="baseAbove"/> m over the place, and within the shaft's radius at its
        /// top, <paramref name="depth"/> m higher (the reach plus depth x <paramref name="slope"/>). A ray
        /// inside the shaft at both ends is inside it all the way (its distance from the axis is convex in
        /// height, the shaft's radius linear). Numerical, <paramref name="steps"/> by 2 x steps directions.
        /// </summary>
        public static double SkyShare(double distance, double reach, double baseAbove, double depth, double slope, int steps = 96)
        {
            if (!(depth > 0.0))
            {
                // No depth: the foot alone, exactly.
                return WeatherMath.DiskViewFactor(distance, reach, baseAbove);
            }

            double h = Math.Max(baseAbove, 1e-3), top = h + Math.Max(depth, 0.0), rTop = reach + Math.Max(depth, 0.0) * Math.Max(slope, 0.0);
            double sum = 0.0, de = 0.5 * Math.PI / steps, dphi = Math.PI / steps;
            for (int i = 0; i < steps; i++)
            {
                double e = (i + 0.5) * de, cot = Math.Cos(e) / Math.Sin(e);
                double w = Math.Sin(e) * Math.Cos(e) * de * dphi;
                for (int j = 0; j < steps; j++)
                {
                    double phi = (j + 0.5) * dphi, c = Math.Cos(phi), s = Math.Sin(phi);
                    double bx = distance - h * cot * c, by = h * cot * s;
                    if (bx * bx + by * by > reach * reach)
                    {
                        continue;
                    }

                    double tx = distance - top * cot * c, ty = top * cot * s;
                    if (tx * tx + ty * ty <= rTop * rTop)
                    {
                        sum += w;
                    }
                }
            }

            // Both halves of the azimuth (the place lies on the x axis), over pi.
            return Math.Min(1.0, 2.0 * sum / Math.PI);
        }

        /// <summary>
        /// The foot's share of a level place's sky counted direction by direction (as <see cref="SkyShare"/>
        /// counts, the top not required): the check on the closed form, and with it the wall's share for a
        /// receiver inside the foot (this less the sky's).
        /// </summary>
        public static double FootShareCounted(double distance, double reach, double baseAbove, int steps = 96)
        {
            double h = Math.Max(baseAbove, 1e-3), sum = 0.0, de = 0.5 * Math.PI / steps, dphi = Math.PI / steps;
            for (int i = 0; i < steps; i++)
            {
                double e = (i + 0.5) * de, cot = Math.Cos(e) / Math.Sin(e);
                double w = Math.Sin(e) * Math.Cos(e) * de * dphi;
                for (int j = 0; j < steps; j++)
                {
                    double phi = (j + 0.5) * dphi;
                    double bx = distance - h * cot * Math.Cos(phi), by = h * cot * Math.Sin(phi);
                    if (bx * bx + by * by <= reach * reach)
                    {
                        sum += w;
                    }
                }
            }

            return Math.Min(1.0, 2.0 * sum / Math.PI);
        }

        /// <summary>
        /// The shaft's wall's radiance over the open sky's (L_wall / L_sky, the sky taken as uniform: its
        /// radiance its level irradiance over pi), from an energy-conserving cavity estimate: light in
        /// through the top, Phi_in = (sun + sky on level ground) x A_top; the sun's light that reaches the
        /// foot without touching the wall, Phi_floor = sun x the foot's sunlit area (the top's disc cast
        /// down the sun's slant onto the foot's); the rest falls first on the wall, Phi_wall = Phi_in -
        /// Phi_floor, and the wall, of albedo a, inter-reflects: E_wall = Phi_wall / A_wall / (1 - a (1 -
        /// f_open)), f_open = (A_top + A_floor) / (A_wall + A_top + A_floor); L_wall = a E_wall / pi.
        /// </summary>
        public static double WallOverSky(double sunLevel, double skyLevel, double sunZenith, double reach, double depth, double slope, double albedo,
            out double phiIn, out double phiFloor, out double phiWall)
        {
            double d = Math.Max(depth, 0.0), rTop = reach + d * Math.Max(slope, 0.0);
            double aTop = Math.PI * rTop * rTop, aFloor = Math.PI * reach * reach;
            double aWall = Math.PI * (reach + rTop) * Math.Sqrt(d * d + (rTop - reach) * (rTop - reach));
            phiIn = (Math.Max(sunLevel, 0.0) + Math.Max(skyLevel, 0.0)) * aTop;
            double shift = d * Math.Tan(Math.Min(Math.Max(sunZenith, 0.0), 1.5));
            phiFloor = Math.Max(sunLevel, 0.0) * Lens(reach, rTop, shift);
            phiWall = Math.Max(0.0, phiIn - phiFloor);
            if (!(aWall > 1e-6) || !(skyLevel > 0.0))
            {
                return 0.0;
            }

            double fOpen = (aTop + aFloor) / (aWall + aTop + aFloor);
            double eWall = phiWall / aWall / (1.0 - albedo * (1.0 - fOpen));
            return albedo * eWall / skyLevel;
        }

        /// <summary>
        /// The shaft's inner face's light per face, as multiples of the open sky's mean radiance, from the
        /// same cavity: <paramref name="sunPerCos"/> times the cosine of the sun on the face (a x the sun's
        /// irradiance across its beam over the sky's on level ground), plus <paramref name="even"/> (a x the
        /// sky's first light on the wall, its light in through the top spread over the wall, and the light
        /// inter-reflected, the first light's mean times 1 / (1 - a (1 - f_open)) - 1, over the sky's).
        /// </summary>
        public static void FaceLight(double sunLevel, double skyLevel, double sunZenith, double reach, double depth, double slope, double albedo,
            out double sunPerCos, out double even)
        {
            double d = Math.Max(depth, 0.0), rTop = reach + d * Math.Max(slope, 0.0);
            double aTop = Math.PI * rTop * rTop, aFloor = Math.PI * reach * reach;
            double aWall = Math.PI * (reach + rTop) * Math.Sqrt(d * d + (rTop - reach) * (rTop - reach));
            sunPerCos = 0.0;
            even = 0.0;
            if (!(aWall > 1e-6) || !(skyLevel > 0.0))
            {
                return;
            }

            WallOverSky(sunLevel, skyLevel, sunZenith, reach, depth, slope, albedo, out _, out _, out double phiWall);
            double fOpen = (aTop + aFloor) / (aWall + aTop + aFloor);
            double first = phiWall / aWall;
            double bounced = first * (1.0 / (1.0 - albedo * (1.0 - fOpen)) - 1.0);
            double sunNormal = Math.Max(sunLevel, 0.0) / Math.Max(Math.Cos(Math.Min(Math.Max(sunZenith, 0.0), 1.5)), 0.05);
            sunPerCos = albedo * sunNormal / skyLevel;
            even = albedo * (skyLevel * aTop / aWall + bounced) / skyLevel;
        }

        /// <summary>The area two discs of radii <paramref name="a"/> and <paramref name="b"/> share, their centres <paramref name="d"/> apart.</summary>
        public static double Lens(double a, double b, double d)
        {
            d = Math.Abs(d);
            if (d >= a + b)
            {
                return 0.0;
            }

            if (d <= Math.Abs(a - b))
            {
                double m = Math.Min(a, b);
                return Math.PI * m * m;
            }

            double a2 = a * a, b2 = b * b;
            double alpha = Math.Acos(WeatherMath.Clamp((d * d + a2 - b2) / (2.0 * d * a), -1.0, 1.0));
            double beta = Math.Acos(WeatherMath.Clamp((d * d + b2 - a2) / (2.0 * d * b), -1.0, 1.0));
            return a2 * alpha + b2 * beta - 0.5 * Math.Sqrt(Math.Max(0.0, (-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b)));
        }

        /// <summary>
        /// What a place sees sideways, as a share of the open sky's light on level ground: the open sky
        /// (<paramref name="skyShare"/>) and the wall through the rest of the foot (<paramref name="footShare"/>
        /// less the sky's, never below 0) at <paramref name="wallOverSky"/> times the sky's radiance.
        /// </summary>
        public static double Sideways(double footShare, double skyShare, double wallOverSky)
        {
            double sky = Math.Min(skyShare, footShare);
            return sky + Math.Max(0.0, wallOverSky) * Math.Max(0.0, footShare - sky);
        }
    }
}
