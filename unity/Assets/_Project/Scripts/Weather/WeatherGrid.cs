using System;

namespace Tarrock.Weather
{
    /// <summary>
    /// A climate model's grid as a tape carries it: the reduced latitude-longitude grid of
    /// climate3.js makeGrid (M bands of equal latitude height; band i holds n_i cells of equal
    /// longitude width, the first centred half a width east of longitude 0), each cell's centre,
    /// area (unit sphere), land share, mean land height and mean height (sea as 0), and its
    /// neighbours as the model has them. Immutable.
    /// </summary>
    public sealed class WeatherGrid
    {
        private const double Tau = 2.0 * Math.PI;

        private readonly int[] _bandCount;
        private readonly int[] _bandStart;
        private readonly double[] _latitude;
        private readonly double[] _longitude;
        private readonly double[] _area;
        private readonly double[] _landFraction;
        private readonly double[] _landHeight;
        private readonly double[] _cellHeight;
        private readonly int[] _neighbourOffset;
        private readonly int[] _neighbours;

        public WeatherGrid(
            int[] bandCount, int[] bandStart, double[] latitude, double[] longitude, double[] area,
            double[] landFraction, double[] landHeight, double[] cellHeight, int[] neighbourOffset, int[] neighbours)
        {
            _bandCount = bandCount ?? throw new ArgumentNullException(nameof(bandCount));
            _bandStart = bandStart ?? throw new ArgumentNullException(nameof(bandStart));
            if (bandStart.Length != bandCount.Length || bandCount.Length == 0)
            {
                throw new ArgumentException("bands");
            }

            CellCount = bandStart[bandStart.Length - 1] + bandCount[bandCount.Length - 1];
            _latitude = Require(latitude, CellCount, nameof(latitude));
            _longitude = Require(longitude, CellCount, nameof(longitude));
            _area = Require(area, CellCount, nameof(area));
            _landFraction = Require(landFraction, CellCount, nameof(landFraction));
            _landHeight = Require(landHeight, CellCount, nameof(landHeight));
            _cellHeight = Require(cellHeight, CellCount, nameof(cellHeight));
            if (neighbourOffset == null || neighbourOffset.Length != CellCount + 1 || neighbours == null || neighbours.Length != neighbourOffset[CellCount])
            {
                throw new ArgumentException("neighbours");
            }

            _neighbourOffset = neighbourOffset;
            _neighbours = neighbours;
        }

        public int Bands => _bandCount.Length;

        public int CellCount { get; }

        public int BandCount(int band) => _bandCount[band];

        public int BandStart(int band) => _bandStart[band];

        public double Latitude(int cell) => _latitude[cell];

        public double Longitude(int cell) => _longitude[cell];

        /// <summary>The cell's area on the unit sphere.</summary>
        public double Area(int cell) => _area[cell];

        public double LandFraction(int cell) => _landFraction[cell];

        /// <summary>The mean height of the cell's land, m.</summary>
        public double LandHeight(int cell) => _landHeight[cell];

        /// <summary>The cell's mean height with its sea as 0, m.</summary>
        public double CellHeight(int cell) => _cellHeight[cell];

        public int NeighbourCount(int cell) => _neighbourOffset[cell + 1] - _neighbourOffset[cell];

        public int Neighbour(int cell, int k) => _neighbours[_neighbourOffset[cell] + k];

        /// <summary>The cell holding a place (latitude and longitude in radians; climate3.js findCell).</summary>
        public int CellAt(double latitude, double longitude)
        {
            int m = Bands;
            int i = Clamp((int)Math.Floor((latitude + Math.PI / 2.0) / (Math.PI / m)), 0, m - 1);
            int n = _bandCount[i];
            double l = longitude % Tau;
            if (l < 0.0)
            {
                l += Tau;
            }

            int j = Clamp((int)Math.Floor(l / (Tau / n)), 0, n - 1);
            return _bandStart[i] + j;
        }

        /// <summary>
        /// The model's own bilinear blend at a place (climate3.js interpCells): the two nearest
        /// bands by latitude, the two nearest cells by longitude in each; continuous across every
        /// cell edge. Four cells and weights summing to 1 (a weight may be 0).
        /// </summary>
        public WeatherBlend Blend(double latitude, double longitude)
        {
            int m = Bands;
            double dphi = Math.PI / m;
            double l = longitude % Tau;
            if (l < 0.0)
            {
                l += Tau;
            }

            double fi = (latitude + Math.PI / 2.0) / dphi - 0.5;
            int i0 = (int)Math.Floor(fi);
            double wy = fi - i0;
            int i1 = i0 + 1;
            if (i0 < 0)
            {
                i0 = 0;
                i1 = 0;
                wy = 0.0;
            }
            else if (i1 > m - 1)
            {
                i0 = m - 1;
                i1 = m - 1;
                wy = 0.0;
            }

            Row(i0, l, 1.0 - wy, out int c0, out double w0, out int c1, out double w1);
            Row(i1, l, wy, out int c2, out double w2, out int c3, out double w3);
            return new WeatherBlend(c0, c1, c2, c3, w0, w1, w2, w3);
        }

        private void Row(int band, double l, double bandWeight, out int ca, out double wa, out int cb, out double wb)
        {
            int n = _bandCount[band];
            double fj = l / (Tau / n) - 0.5;
            double j0f = Math.Floor(fj);
            double wx = fj - j0f;
            int j0 = (((int)j0f % n) + n) % n;
            int j1 = (j0 + 1) % n;
            ca = _bandStart[band] + j0;
            wa = bandWeight * (1.0 - wx);
            cb = _bandStart[band] + j1;
            wb = bandWeight * wx;
        }

        private static double[] Require(double[] a, int n, string name)
        {
            if (a == null || a.Length != n)
            {
                throw new ArgumentException(name);
            }

            return a;
        }

        private static int Clamp(int v, int lo, int hi) => v < lo ? lo : (v > hi ? hi : v);
    }
}
