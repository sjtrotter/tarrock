using System;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// Where an office hold stands on the prototype's terrain: a centre asked for at sea moved to the
    /// nearest land at least <see cref="MinGround"/> m up (the prototype's terrain does not guarantee land
    /// under the sun; the game's will).
    /// </summary>
    public static class GlobeHoldPlacement
    {
        /// <summary>The least ground height a hold's centre stands on, m.</summary>
        public const double MinGround = 2.0;

        /// <summary>The centre for <paramref name="asked"/>: itself on land, else the nearest land (rings of 25 m outward).</summary>
        public static Vec3d Centre(HeightAtlas atlas, Vec3d asked, double walkedRadius)
        {
            if (atlas == null || atlas.HeightAt(asked) >= MinGround)
            {
                return asked;
            }

            GlobeWeatherMaps.Axes(asked, out Vec3d east, out Vec3d north);
            for (double m = 25.0; m < 0.5 * Math.PI * walkedRadius; m += 25.0)
            {
                int around = Math.Max(8, (int)(2.0 * Math.PI * m / 25.0));
                for (int k = 0; k < around; k++)
                {
                    double b = 2.0 * Math.PI * k / around;
                    Vec3d p = GlobeWeatherMaps.PlaceAt(asked, east, north, m * Math.Sin(b), m * Math.Cos(b), walkedRadius);
                    if (atlas.HeightAt(p) >= MinGround)
                    {
                        return p;
                    }
                }
            }

            return asked;
        }
    }
}
