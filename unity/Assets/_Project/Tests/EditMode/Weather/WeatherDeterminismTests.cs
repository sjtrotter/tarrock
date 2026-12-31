namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using System.Threading.Tasks;
    using NUnit.Framework;
    using Tarrock.Weather;

    /// <summary>
    /// Same inputs, same answer, in any call order and on any thread (technical.md, "Deterministic":
    /// seeds are the world seed hashed with place and time, never draws from a shared stream). The
    /// fixture's cases are answered forwards, backwards, by a fresh query and in parallel, and must
    /// agree bit for bit. The break: an answer that draws on a shared stream differs by order.
    /// </summary>
    [TestFixture]
    public sealed class WeatherDeterminismTests
    {
        [Test]
        public void AnyOrder_AnyThread_SameAnswers()
        {
            List<(WeatherPlace, double)> cases = Cases();
            WeatherTape tape = WeatherFixture.Tape();
            var q = new WeatherQuery(tape, 20261222, 12000.0);
            double[] forward = Answers(cases, i => i, q);
            double[] backward = Answers(cases, i => cases.Count - 1 - i, q);
            double[] fresh = Answers(cases, i => (i * 7) % cases.Count, new WeatherQuery(WeatherFixture.Tape(), 20261222, 12000.0));
            var parallel = new double[cases.Count];
            Parallel.For(0, cases.Count, i => parallel[i] = Key(q.At(cases[i].Item1, cases[i].Item2)));
            for (int i = 0; i < cases.Count; i++)
            {
                Assert.AreEqual(forward[i], backward[i], 0.0, "backward, case " + i);
                Assert.AreEqual(forward[i], fresh[i], 0.0, "fresh query, shuffled, case " + i);
                Assert.AreEqual(forward[i], parallel[i], 0.0, "in parallel, case " + i);
            }
        }

        [Test]
        public void Break_ASharedStream_DependsOnOrder()
        {
            List<(WeatherPlace, double)> cases = Cases();
            var q = new WeatherQuery(WeatherFixture.Tape(), 20261222, 12000.0);
            var stream = new Random(1);
            Func<int, double> drawn = i => Key(q.Sample(cases[i].Item1, cases[i].Item2)) + stream.NextDouble();
            var a = new double[cases.Count];
            for (int i = 0; i < cases.Count; i++)
            {
                a[i] = drawn(i);
            }

            stream = new Random(1);
            int differ = 0;
            for (int i = cases.Count - 1; i >= 0; i--)
            {
                if (drawn(i) != a[i])
                {
                    differ++;
                }
            }

            Assert.Greater(differ, cases.Count / 2, "the same comparison sees an order-dependent answer");
        }

        private static List<(WeatherPlace, double)> Cases()
        {
            var list = new List<(WeatherPlace, double)>();
            foreach (object o in (List<object>)WeatherFixture.Vectors()["cases"])
            {
                var c = (Dictionary<string, object>)o;
                if ((string)c["kind"] == "at")
                {
                    list.Add((WeatherFixture.Place(c), (double)c["t"]));
                }
            }

            return list;
        }

        private static double[] Answers(List<(WeatherPlace, double)> cases, Func<int, int> order, WeatherQuery q)
        {
            var r = new double[cases.Count];
            for (int k = 0; k < cases.Count; k++)
            {
                int i = order(k);
                r[i] = Key(q.At(cases[i].Item1, cases[i].Item2));
            }

            return r;
        }

        // Every number folded into one, so any difference shows.
        private static double Key(in LocalWeather a) =>
            a.Temperature + 3.1 * a.Humidity + 5.7 * a.CloudCover + 7.3 * a.RainRate + 11.9 * a.SnowRate + 13.1 * a.Fog + 0.001 * a.Visibility
            + 17.3 * a.GroundWater + 19.7 * a.Field + 23.3 * a.SnowDepth + 29.9 * a.Gust + (int)a.Kind;
    }
}
