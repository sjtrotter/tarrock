namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Weather;

    /// <summary>
    /// The sea ice's floe field (WeatherQuery.FloeWaves): seeded by the world seed alone, its own
    /// layer (not the weather's shaping waves), and its wavelengths within the stated floe scales.
    /// </summary>
    [TestFixture]
    public sealed class WeatherFloeTests
    {
        [Test]
        public void FloeWaves_AreSeeded_InTheirScales_AndTheirOwnLayer()
        {
            var q = new WeatherQuery(WeatherFixture.Tape(), 20261222, 12000.0);
            var a = new float[4 * WeatherQuery.FloeWaveCount];
            var b = new float[4 * WeatherQuery.FloeWaveCount];
            q.FloeWaves(a);
            new WeatherQuery(WeatherFixture.TapeV2(), 20261222, 12000.0).FloeWaves(b);
            Assert.AreEqual(0, Differences(a, b), "the same seed gives the same floes, whatever the tape");
            for (int i = 0; i < WeatherQuery.FloeWaveCount; i++)
            {
                double k = Math.Sqrt(a[4 * i] * a[4 * i] + a[4 * i + 1] * a[4 * i + 1] + a[4 * i + 2] * a[4 * i + 2]);
                double lambda = 2.0 * Math.PI / k;
                Assert.That(lambda, Is.InRange(WeatherQuery.FloeLambdaMin * 0.999, WeatherQuery.FloeLambdaMax * 1.001), "wave " + i);
            }

            var shape = new float[8 * WeatherQuery.ShapeWaves];
            q.ShapeLayers(0.0, shape, out _, out _, out _, out _);
            int same = 0;
            for (int i = 0; i < WeatherQuery.FloeWaveCount; i++)
            {
                same += a[4 * i] == shape[4 * i] && a[4 * i + 3] == shape[4 * i + 3] ? 1 : 0;
            }

            Assert.AreEqual(0, same, "the floes are their own layer, not the weather's shaping waves");
        }

        /// <summary>Non-vacuity: another world seed gives other floes, and the comparison sees it.</summary>
        [Test]
        public void Break_AnotherSeed_GivesOtherFloes()
        {
            var a = new float[4 * WeatherQuery.FloeWaveCount];
            var b = new float[4 * WeatherQuery.FloeWaveCount];
            new WeatherQuery(WeatherFixture.Tape(), 20261222, 12000.0).FloeWaves(a);
            new WeatherQuery(WeatherFixture.Tape(), 20261223, 12000.0).FloeWaves(b);
            Assert.Greater(Differences(a, b), 25);
        }

        private static int Differences(float[] a, float[] b)
        {
            int n = 0;
            for (int i = 0; i < a.Length; i++)
            {
                n += a[i] != b[i] ? 1 : 0;
            }

            return n;
        }
    }
}
