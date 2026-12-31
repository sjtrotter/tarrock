namespace Tarrock.Tests.EditMode
{
    using System;
    using NUnit.Framework;
    using Tarrock.Sky;
    using Tarrock.Weather;

    /// <summary>
    /// Sub-cell shape is seeded, totals are the model's (technical.md layer 3). The construction is
    /// exact in expectation, in closed form: the cloud's excursion set has expectation exactly the
    /// cells' fraction and the shaped rain exactly the cells' rate (WeatherQuery). Checked here two
    /// ways: (1) the closed forms against 200,000 draws of the seeded field; (2) over every cell of the
    /// fixture, the area-mean of the shaped cloud and rain against the area-mean of the unshaped
    /// blend at the same points and instants (1,600 points a cell, 12 instants an hour apart). A cell
    /// at one instant holds only so many showers, so a single cell's single instant may stray; the
    /// figures are written to the test log. The breaks: without E+ or without the edge's widening the
    /// same checks fail.
    /// </summary>
    [TestFixture]
    public sealed class WeatherConservationTests
    {
        [Test]
        public void ClosedForms_MatchTheSeededField()
        {
            Draws(out double[] g);
            double m = 0, v = 0;
            foreach (double x in g)
            {
                m += x;
                v += x * x;
            }

            m /= g.Length;
            v = v / g.Length - m * m;
            UnityEngine.Debug.Log("[WeatherTests] " + $"seeded field: mean {m:F4}, variance {v:F4} over {g.Length} draws");
            Assert.AreEqual(0.0, m, 0.01);
            Assert.AreEqual(1.0, v, 0.02);
            foreach (double c in new[] { 0.05, 0.2, 0.5, 0.8, 0.97 })
            {
                double th = WeatherQuery.CloudThreshold(c), sum = 0;
                foreach (double x in g)
                {
                    sum += Cdf((x - th) / WeatherQuery.Edge);
                }

                double mean = sum / g.Length;
                UnityEngine.Debug.Log("[WeatherTests] " + $"cloud fraction {c}: shaped mean {mean:F4}");
                Assert.AreEqual(c, mean, 0.006 + 0.01 * c, "cloud " + c);
            }

            foreach (double area in new[] { 0.05, 0.2, 0.6, 0.95 })
            {
                double th = Inv(1.0 - area), excess = Excess(th), sum = 0;
                foreach (double x in g)
                {
                    sum += Math.Max(0.0, x - th) / excess;
                }

                double mean = sum / g.Length;
                UnityEngine.Debug.Log("[WeatherTests] " + $"rain area {area}: shaped mean / cell rate {mean:F4}");
                Assert.AreEqual(1.0, mean, 0.03, "rain area " + area);
            }
        }

        [Test]
        public void Break_ClosedForms_WithoutTheirCorrections_Fail()
        {
            Draws(out double[] g);
            double th = Inv(1.0 - 0.1), sum = 0, sumWide = 0;
            double thNarrow = -Inv(0.1);
            foreach (double x in g)
            {
                sum += Math.Max(0.0, x - th);
                sumWide += Cdf((x - thNarrow) / WeatherQuery.Edge);
            }

            Assert.Greater(Math.Abs(sum / g.Length - 1.0), 0.5, "rain without E+ is not the cell's rate");
            Assert.Greater(Math.Abs(sumWide / g.Length - 0.1), 0.006, "cloud without the edge's widening is not the cell's fraction");
        }

        [Test]
        public void CellMeans_MatchTheBlend()
        {
            WeatherTape tape = WeatherFixture.Tape();
            var q = new WeatherQuery(tape, 20261222, 12000.0);
            Means(q, tape, false, out double cloudErr, out double rainErr, out double cloudWorst, out double rainWorst, out double cloudTotal, out double rainTotal);
            UnityEngine.Debug.Log("[WeatherTests] " + $"over every cell and instant: cloud shaped/blend {cloudTotal:F4}, rain {rainTotal:F4}; per cell-instant mean |error| cloud {cloudErr:P2} (worst {cloudWorst:P1}), rain {rainErr:P2} (worst {rainWorst:P1})");
            Assert.AreEqual(1.0, cloudTotal, 0.02, "cloud, all cells and instants");
            Assert.AreEqual(1.0, rainTotal, 0.04, "rain, all cells and instants");
            Assert.Less(cloudErr, 0.05, "cloud, a cell at an instant");
            Assert.Less(rainErr, 0.15, "rain, a cell at an instant");
        }

        [Test]
        public void Break_CellMeans_WithoutTheNormaliser_Fail()
        {
            WeatherTape tape = WeatherFixture.Tape();
            var q = new WeatherQuery(tape, 20261222, 12000.0);
            Means(q, tape, true, out _, out _, out _, out _, out _, out double rainTotal);
            Assert.Greater(Math.Abs(rainTotal - 1.0), 0.2);
        }

        private static void Means(WeatherQuery q, WeatherTape tape, bool breakNormaliser,
            out double cloudErr, out double rainErr, out double cloudWorst, out double rainWorst, out double cloudTotal, out double rainTotal)
        {
            WeatherGrid grid = tape.Grid;
            const int k = 40;
            double sumShapedC = 0, sumBlendC = 0, sumShapedR = 0, sumBlendR = 0, errC = 0, errR = 0;
            int nC = 0, nR = 0;
            cloudWorst = 0;
            rainWorst = 0;
            for (int band = 0; band < grid.Bands; band++)
            {
                double ps = -Math.PI / 2 + band * Math.PI / grid.Bands, pn = ps + Math.PI / grid.Bands;
                double s0 = Math.Sin(ps), s1 = Math.Sin(pn);
                int n = grid.BandCount(band);
                double dl = 2.0 * Math.PI / n;
                for (int j = 0; j < n; j++)
                {
                    for (int h = 0; h < 12; h++)
                    {
                        double t = tape.FirstDay + h / 24.0 + 0.3 / 24.0;
                        double shC = 0, blC = 0, shR = 0, blR = 0;
                        for (int u = 0; u < k; u++)
                        {
                            double lat = Math.Asin(s0 + (s1 - s0) * (u + 0.5) / k);
                            for (int v = 0; v < k; v++)
                            {
                                double lon = (j + (v + 0.5) / k) * dl;
                                var up = new Vec3d(Math.Cos(lat) * Math.Sin(lon), Math.Sin(lat), Math.Cos(lat) * Math.Cos(lon));
                                var place = WeatherPlace.Open(up, 0.0);
                                LocalWeather s = q.Sample(place, t), m = q.Mean(place, t);
                                shC += s.CloudCover;
                                blC += m.SkyCover;
                                double rate = s.RainRate + s.SnowRate;
                                if (breakNormaliser && m.RainRate + m.SnowRate > 0.0)
                                {
                                    double th = Inv(1.0 - WeatherQuery.RainArea(m.SkyCover, m.RainRate + m.SnowRate));
                                    rate *= Excess(th);
                                }

                                shR += rate;
                                blR += m.RainRate + m.SnowRate;
                            }
                        }

                        sumShapedC += shC;
                        sumBlendC += blC;
                        sumShapedR += shR;
                        sumBlendR += blR;
                        if (blC > 0.05 * k * k)
                        {
                            double e = Math.Abs(shC / blC - 1.0);
                            errC += e;
                            cloudWorst = Math.Max(cloudWorst, e);
                            nC++;
                        }

                        if (blR > 0.1 * k * k)
                        {
                            double e = Math.Abs(shR / blR - 1.0);
                            errR += e;
                            rainWorst = Math.Max(rainWorst, e);
                            nR++;
                        }
                    }
                }
            }

            cloudErr = errC / Math.Max(1, nC);
            rainErr = errR / Math.Max(1, nR);
            cloudTotal = sumShapedC / sumBlendC;
            rainTotal = sumShapedR / sumBlendR;
        }

        private static void Draws(out double[] g)
        {
            WeatherTape tape = WeatherFixture.Tape();
            var q = new WeatherQuery(tape, 20261222, 12000.0);
            g = new double[200000];
            for (int i = 0; i < g.Length; i++)
            {
                // Spread over the globe and over 2,000 layer lives.
                double z = 2.0 * ((i * 0.6180339887) % 1.0) - 1.0, az = (i * 2.39996323) % (2.0 * Math.PI);
                double r = Math.Sqrt(1.0 - z * z);
                var up = new Vec3d(r * Math.Cos(az), z, r * Math.Sin(az));
                g[i] = q.FieldAt(up, 3.0, -2.0, 100.0 + (i % 2000) * (37.0 / 1440.0));
            }
        }

        private static double Cdf(double x) => 0.5 * Erfc(-x / Math.Sqrt(2.0));

        private static double Erfc(double x)
        {
            double z = Math.Abs(x), t = 1.0 / (1.0 + 0.5 * z);
            double r = t * Math.Exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807
                + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
            return x >= 0.0 ? r : 2.0 - r;
        }

        private static double Excess(double th) => Math.Exp(-0.5 * th * th) / Math.Sqrt(2.0 * Math.PI) - th * 0.5 * Erfc(th / Math.Sqrt(2.0));

        // The inverse normal by bisection on the test's own Cdf (independent of the port's Acklam).
        private static double Inv(double p)
        {
            double lo = -9, hi = 9;
            for (int i = 0; i < 80; i++)
            {
                double m = 0.5 * (lo + hi);
                if (Cdf(m) < p)
                {
                    lo = m;
                }
                else
                {
                    hi = m;
                }
            }

            return 0.5 * (lo + hi);
        }
    }
}
