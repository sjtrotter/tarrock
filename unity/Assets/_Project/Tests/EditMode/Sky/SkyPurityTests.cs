namespace Tarrock.Tests.EditMode
{
    using NUnit.Framework;
    using Tarrock.Sky;

    /// <summary>The sky query is a pure function: the same inputs give the same answer, in any call order.</summary>
    [TestFixture]
    public sealed class SkyPurityTests
    {
        [Test]
        public void SameInputs_SameAnswer_InAnyCallOrder()
        {
            SkyDefinition sky = SkyDefinition.Prototype();
            ReleaseStamps[] skies = { ReleaseStamps.AllBound, SkyTestPlaces.InOrder("MDS"), SkyTestPlaces.InOrder("SDM") };
            GlobePlace[] places = SkyTestPlaces.Spread;
            double[] instants = { 0.0, 3.1, 7.77, 12.0, 45.25 };
            int n = skies.Length * places.Length * instants.Length;
            var first = new SkyAnswer[n];
            var tides = new double[n];
            for (int i = 0; i < n; i++)
            {
                (ReleaseStamps s, GlobePlace p, double t) = Case(skies, places, instants, i);
                first[i] = SkyQuery.At(sky, s, p, t);
                tides[i] = TideQuery.LevelAt(sky, s, p, t, 0.46, 1.0);
            }

            // Again, backwards, with a fresh definition of the same values.
            SkyDefinition again = SkyDefinition.Prototype();
            for (int i = n - 1; i >= 0; i--)
            {
                (ReleaseStamps s, GlobePlace p, double t) = Case(skies, places, instants, i);
                SkyAnswer a = SkyQuery.At(again, s, p, t);
                SkyAnswer b = first[i];
                Assert.AreEqual(b.SunDirection, a.SunDirection);
                Assert.AreEqual(b.SunAltitude, a.SunAltitude);
                Assert.AreEqual(b.SunAzimuth, a.SunAzimuth);
                Assert.AreEqual(b.Band, a.Band);
                Assert.AreEqual(b.Season, a.Season);
                Assert.AreEqual(b.MoonDirection, a.MoonDirection);
                Assert.AreEqual(b.MoonAltitude, a.MoonAltitude);
                Assert.AreEqual(b.MoonAzimuth, a.MoonAzimuth);
                Assert.AreEqual(b.MoonPhaseAngle, a.MoonPhaseAngle);
                Assert.AreEqual(b.MoonShadow, a.MoonShadow);
                Assert.AreEqual(b.EclipseCoverage, a.EclipseCoverage);
                Assert.AreEqual(b.SpinAngle, a.SpinAngle);
                Assert.AreEqual(tides[i], TideQuery.LevelAt(again, s, p, t, 0.46, 1.0));
            }
        }

        private static (ReleaseStamps, GlobePlace, double) Case(ReleaseStamps[] skies, GlobePlace[] places, double[] instants, int i)
        {
            int k = i % instants.Length;
            int j = i / instants.Length % places.Length;
            int s = i / (instants.Length * places.Length);
            return (skies[s], places[j], instants[k]);
        }
    }
}
