using System;
using System.Runtime.InteropServices;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// One selected terrain patch, exactly as the terrain vertex shader reads it from its
    /// structured buffer (GlobeTerrain.shader, <c>GlobeNode</c>): the face parameters of its
    /// corner, its span, its face, and the distances over which its odd vertices morph onto
    /// the next coarser grid. Six floats, blittable.
    /// </summary>
    [StructLayout(LayoutKind.Sequential)]
    public readonly struct CdlodNode
    {
        public const int Stride = 6 * sizeof(float);

        private readonly float _a0;
        private readonly float _b0;
        private readonly float _span;
        private readonly float _face;
        private readonly float _morphStart;
        private readonly float _morphEnd;

        public CdlodNode(float a0, float b0, float span, int face, float morphStart, float morphEnd)
        {
            _a0 = a0;
            _b0 = b0;
            _span = span;
            _face = face;
            _morphStart = morphStart;
            _morphEnd = morphEnd;
        }

        public float A0 => _a0;
        public float B0 => _b0;
        public float Span => _span;
        public int Face => (int)_face;
        public float MorphStart => _morphStart;
        public float MorphEnd => _morphEnd;

        /// <summary>The quadtree depth: the span is 2 / 2^depth.</summary>
        public int Depth => (int)Math.Round(Math.Log(2.0 / _span, 2.0));
    }
}
