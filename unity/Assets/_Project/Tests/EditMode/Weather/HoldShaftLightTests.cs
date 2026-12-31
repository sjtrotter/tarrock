namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Weather;

    /// <summary>
    /// What a place under the cloud sees sideways through a clearing's shaft (HoldShaftLight): the open
    /// sky through the whole shaft is never more than its foot shows; with no depth the wall's share is
    /// nothing and the result is the foot's alone (round 13's); the numerical share agrees with the disc's
    /// view factor for a shallow shaft; the wall's first-hit light is never negative. Each with its break.
    /// </summary>
    [TestFixture]
    public sealed class HoldShaftLightTests
    {
        private const double Reach = 1000.0, Base = 650.0;
        private static readonly double Slope = Math.Tan(55.0 * Math.PI / 180.0);

        [Test]
        public void TheSkyThroughTheShaft_NeverExceedsTheFoot_AndWithNoDepthIsTheFoot()
        {
            foreach (double depth in new[] { 300.0, 1500.0, 4500.0 })
            {
                for (double r = 0.0; r <= 4000.0; r += 250.0)
                {
                    double foot = WeatherMath.DiskViewFactor(r, Reach, Base);
                    double sky = HoldShaftLight.SkyShare(r, Reach, Base, depth, Slope, 64);
                    Assert.LessOrEqual(sky, foot + 0.01, "the shaft's sky at " + r + " m, depth " + depth + " m");
                    Assert.GreaterOrEqual(HoldShaftLight.Sideways(foot, sky, 3.0), foot - 1e-12, "a wall brighter than the sky adds light");
                }
            }

            for (double r = 0.0; r <= 4000.0; r += 250.0)
            {
                double foot = WeatherMath.DiskViewFactor(r, Reach, Base);
                Assert.AreEqual(foot, HoldShaftLight.SkyShare(r, Reach, Base, 0.0, Slope), 0.0, "no depth: the foot alone");
                Assert.AreEqual(foot, HoldShaftLight.Sideways(foot, HoldShaftLight.SkyShare(r, Reach, Base, 0.0, Slope), 5.0), 0.0, "no depth: no wall");
                // A shallow shaft, counted direction by direction, agrees with the disc's closed form.
                Assert.AreEqual(foot, HoldShaftLight.SkyShare(r, Reach, Base, 1.0, Slope, 128), 0.01, "numerical against closed form at " + r + " m");
            }
        }

        /// <summary>Non-vacuity: a share counted through the top alone (the foot not required) exceeds the foot's outside the rim, and the check above would see it.</summary>
        [Test]
        public void Break_TheTopAloneSeesMoreThanTheFoot()
        {
            double depth = 3000.0, rTop = Reach + depth * Slope;
            double topAlone = WeatherMath.DiskViewFactor(1200.0, rTop, Base + depth);
            Assert.Greater(topAlone, WeatherMath.DiskViewFactor(1200.0, Reach, Base) + 0.01);
        }

        [Test]
        public void TheWallsFirstLight_IsNeverNegative_AndTheFluxesBalance()
        {
            foreach (double zenith in new[] { 0.0, 0.2, 0.6, 1.0, 1.4 })
            {
                foreach (double depth in new[] { 0.0, 200.0, 2000.0, 4500.0 })
                {
                    double k = HoldShaftLight.WallOverSky(100.0, 20.0, zenith, Reach, depth, Slope, HoldShaftLight.WallAlbedo, out double pin, out double pfloor, out double pwall);
                    Assert.GreaterOrEqual(pwall, 0.0);
                    Assert.GreaterOrEqual(k, 0.0);
                    Assert.LessOrEqual(pfloor, pin + 1e-6, "the foot gets no more than came in");
                    Assert.AreEqual(pin - pfloor, pwall, 1e-6 * pin);
                }
            }
        }

        /// <summary>Non-vacuity: a floor counted as wider than the light that came in (the top's area added to the foot's) would leave the wall a negative first light, which the check above would catch.</summary>
        [Test]
        public void Break_AFloorWiderThanTheLightIn_GoesNegative()
        {
            double depth = 3000.0, rTop = Reach + depth * Slope;
            double aTop = Math.PI * rTop * rTop, aFloor = Math.PI * Reach * Reach;
            double pin = (100.0 + 20.0) * aTop;
            Assert.Less(pin - 100.0 * (aTop + aFloor) * 1.2, 0.0);
            Assert.AreEqual(aFloor, HoldShaftLight.Lens(Reach, rTop, 100.0), 1e-6, "the foot lies wholly inside the top's cast disc");
        }

        [Test]
        public void InsideTheFoot_SkyAndWallFillTheFoot_AndTheSharesRunOnAcrossTheRim()
        {
            // On the axis: the foot counted direction by direction is R^2 / (R^2 + h^2), and sky + wall fill it.
            double axisFoot = Reach * Reach / (Reach * Reach + Base * Base);
            Assert.AreEqual(axisFoot, HoldShaftLight.FootShareCounted(0.0, Reach, Base, 128), 0.01);
            double sky0 = HoldShaftLight.SkyShare(0.0, Reach, Base, 1000.0, Slope, 128);
            double wall0 = HoldShaftLight.FootShareCounted(0.0, Reach, Base, 128) - sky0;
            Assert.AreEqual(axisFoot, sky0 + wall0, 0.01);
            Assert.Greater(wall0, 0.0, "a deep shaft shows its wall from the axis");
            // With no depth the wall's share inside is nothing.
            for (double r = 0.0; r < Reach; r += 100.0)
            {
                Assert.AreEqual(WeatherMath.DiskViewFactor(r, Reach, Base), HoldShaftLight.SkyShare(r, Reach, Base, 0.0, Slope), 0.0);
            }

            // Continuous across the rim (the shaders' one table runs from the axis outward).
            foreach (double depth in new[] { 500.0, 2000.0 })
            {
                double inside = HoldShaftLight.SkyShare(Reach - 1.0, Reach, Base, depth, Slope, 128);
                double outside = HoldShaftLight.SkyShare(Reach + 1.0, Reach, Base, depth, Slope, 128);
                Assert.AreEqual(inside, outside, 0.01, "across the rim at depth " + depth + " m");
            }
        }

        /// <summary>Non-vacuity: a share that jumped at the rim (the foot taken as the whole sky inside) is caught by the same check.</summary>
        [Test]
        public void Break_ASkyThatJumpsAtTheRim_IsCaught()
        {
            double inside = 1.0, outside = HoldShaftLight.SkyShare(Reach + 1.0, Reach, Base, 2000.0, Slope, 128);
            Assert.Greater(Math.Abs(inside - outside), 0.01);
        }

        [Test]
        public void TheFacesLight_AveragesToTheCavitysWall()
        {
            // Sun 10.5 degrees off the zenith; the faces round the shaft by their cosine, plus the even light.
            double zenith = 10.5 * Math.PI / 180.0, depth = 1000.0;
            HoldShaftLight.FaceLight(100.0, 20.0, zenith, Reach, depth, Slope, HoldShaftLight.WallAlbedo, out double perCos, out double even);
            double wall = HoldShaftLight.WallOverSky(100.0, 20.0, zenith, Reach, depth, Slope, HoldShaftLight.WallAlbedo, out _, out _, out _);
            double tilt = Math.Atan(Slope), sum = 0.0;
            for (int k = 0; k < 360; k++)
            {
                double az = k * Math.PI / 180.0;
                // The face's inward normal (leaning back at the half-angle) against the sun.
                double nx = -Math.Cos(az) * Math.Cos(tilt), nz = Math.Sin(tilt);
                double sx = Math.Sin(zenith), sz = Math.Cos(zenith);
                sum += perCos * Math.Max(nx * sx + nz * sz, 0.0) + even;
            }

            double mean = sum / 360.0;
            Assert.AreEqual(wall, mean, 0.35 * wall, "the faces' mean against the cavity's wall");
            Assert.Greater(even, 0.0);
        }

        /// <summary>Non-vacuity: faces lit with no albedo (nothing sent back) come out dark and the mean check would fail.</summary>
        [Test]
        public void Break_FacesWithNoAlbedo_AreDark()
        {
            HoldShaftLight.FaceLight(100.0, 20.0, 0.18, Reach, 1000.0, Slope, 0.0, out double perCos, out double even);
            Assert.AreEqual(0.0, perCos + even, 1e-12);
        }
    }
}
