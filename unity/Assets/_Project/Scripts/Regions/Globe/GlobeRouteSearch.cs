using System;
using System.Collections.Generic;
using Tarrock.Sky;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The road's surveyor: a least-cost walk over a grid laid on the tangent plane at the
    /// spawn, on the plain generated ground at the reference radius. Moves cost their length,
    /// more on slopes, sand and high ground; the sea and its shore cannot be crossed. One
    /// Dijkstra pass from the spawn, then the village is chosen among the places about a road
    /// length away, and the road is the cheapest walk there. Deterministic for a seed.
    /// </summary>
    internal sealed class GlobeRouteSearch
    {
        public const double CellMetres = 50.0;
        public const int HalfCells = 180;

        private static readonly int[] MoveX = { 1, 1, 0, -1, -1, -1, 0, 1, 2, 1, -1, -2, -2, -1, 1, 2 };
        private static readonly int[] MoveY = { 0, 1, 1, 1, 0, -1, -1, -1, 1, 2, 2, 1, -1, -2, -2, -1 };

        private readonly GlobeTerrainField _field;
        private readonly Vec3d _origin;
        private readonly Vec3d _east;
        private readonly Vec3d _north;
        private readonly int _size;
        private readonly float[] _height;
        private readonly float[] _coast;
        private readonly double[] _cost;
        private readonly double[] _metres;
        private readonly int[] _from;

        public GlobeRouteSearch(GlobeTerrainField field, GlobePose start)
        {
            _field = field;
            _origin = start.Position;
            _north = start.Heading;
            _east = start.Right;
            _size = 2 * HalfCells + 1;
            int n = _size * _size;
            _height = new float[n];
            _coast = new float[n];
            _cost = new double[n];
            _metres = new double[n];
            _from = new int[n];
            System.Threading.Tasks.Parallel.For(0, _size, j =>
            {
                for (int i = 0; i < _size; i++)
                {
                    Vec3d d = Direction(i, j);
                    int k = j * _size + i;
                    _height[k] = (float)field.HeightAt(d);
                    _coast[k] = (float)field.CoastMetres(d);
                }
            });
        }

        public int Size => _size;

        public Vec3d Direction(int i, int j)
        {
            double r = _field.Radius;
            double x = (i - HalfCells) * CellMetres, y = (j - HalfCells) * CellMetres;
            return (_origin + _east * (x / r) + _north * (y / r)).Normalized();
        }

        public double HeightAtCell(int k) => _height[k];

        public double CoastAtCell(int k) => _coast[k];

        public double PathMetres(int k) => _metres[k];

        /// <summary>Run Dijkstra from the centre cell (the start).</summary>
        public void Run()
        {
            int n = _size * _size;
            for (int k = 0; k < n; k++)
            {
                _cost[k] = double.PositiveInfinity;
                _metres[k] = double.PositiveInfinity;
                _from[k] = -1;
            }

            int start = HalfCells * _size + HalfCells;
            _cost[start] = 0.0;
            _metres[start] = 0.0;
            var heap = new MinHeap(n / 4);
            heap.Push(0.0, start);
            while (heap.Count > 0)
            {
                heap.Pop(out double c, out int k);
                if (c > _cost[k])
                {
                    continue;
                }

                int i = k % _size, j = k / _size;
                for (int m = 0; m < MoveX.Length; m++)
                {
                    int i2 = i + MoveX[m], j2 = j + MoveY[m];
                    if (i2 < 0 || j2 < 0 || i2 >= _size || j2 >= _size)
                    {
                        continue;
                    }

                    int k2 = j2 * _size + i2;
                    double len = CellMetres * Math.Sqrt(MoveX[m] * MoveX[m] + MoveY[m] * MoveY[m]);
                    double step = StepCost(k, k2, len, _metres[k]);
                    if (double.IsInfinity(step))
                    {
                        continue;
                    }

                    double nc = c + step;
                    if (nc < _cost[k2])
                    {
                        _cost[k2] = nc;
                        _metres[k2] = _metres[k] + len;
                        _from[k2] = k;
                        heap.Push(nc, k2);
                    }
                }
            }
        }

        /// <summary>The cells from the start to <paramref name="target"/>, in order.</summary>
        public List<int> PathTo(int target)
        {
            var cells = new List<int>();
            for (int k = target; k >= 0; k = _from[k])
            {
                cells.Add(k);
            }

            cells.Reverse();
            return cells;
        }

        /// <summary>The height spread (max minus min) in the 5 x 5 cells round <paramref name="k"/>.</summary>
        public double Roughness(int k)
        {
            int i = k % _size, j = k / _size;
            double lo = double.MaxValue, hi = double.MinValue;
            for (int dj = -2; dj <= 2; dj++)
            {
                for (int di = -2; di <= 2; di++)
                {
                    int ii = Math.Min(_size - 1, Math.Max(0, i + di)), jj = Math.Min(_size - 1, Math.Max(0, j + dj));
                    double h = _height[jj * _size + ii];
                    lo = Math.Min(lo, h);
                    hi = Math.Max(hi, h);
                }
            }

            return hi - lo;
        }

        private double StepCost(int k, int k2, double len, double metresSoFar)
        {
            // Leaving the spawn the road may run along the shore; after that it keeps off it.
            double needCoast = metresSoFar < 150.0 ? 10.0 : 70.0;
            if (_coast[k2] < needCoast)
            {
                return double.PositiveInfinity;
            }

            double h0 = _height[k], h1 = _height[k2];
            double g = Math.Abs(h1 - h0) / len;
            double cost = len * (1.0 + 40.0 * g * g);
            if (g > 0.08)
            {
                cost += len * 120.0 * (g - 0.08);
            }

            if (h1 < 3.0)
            {
                cost += len * 0.6;
            }

            if (h1 > 120.0)
            {
                cost += len * (h1 - 120.0) / 60.0;
            }

            return cost;
        }

        private sealed class MinHeap
        {
            private double[] _keys;
            private int[] _values;

            public MinHeap(int capacity)
            {
                _keys = new double[Math.Max(16, capacity)];
                _values = new int[_keys.Length];
            }

            public int Count { get; private set; }

            public void Push(double key, int value)
            {
                if (Count == _keys.Length)
                {
                    Array.Resize(ref _keys, Count * 2);
                    Array.Resize(ref _values, Count * 2);
                }

                int i = Count++;
                while (i > 0)
                {
                    int parent = (i - 1) / 2;
                    if (_keys[parent] <= key)
                    {
                        break;
                    }

                    _keys[i] = _keys[parent];
                    _values[i] = _values[parent];
                    i = parent;
                }

                _keys[i] = key;
                _values[i] = value;
            }

            public void Pop(out double key, out int value)
            {
                key = _keys[0];
                value = _values[0];
                Count--;
                double lastKey = _keys[Count];
                int lastValue = _values[Count];
                int i = 0;
                while (true)
                {
                    int child = 2 * i + 1;
                    if (child >= Count)
                    {
                        break;
                    }

                    if (child + 1 < Count && _keys[child + 1] < _keys[child])
                    {
                        child++;
                    }

                    if (_keys[child] >= lastKey)
                    {
                        break;
                    }

                    _keys[i] = _keys[child];
                    _values[i] = _values[child];
                    i = child;
                }

                _keys[i] = lastKey;
                _values[i] = lastValue;
            }
        }
    }
}
