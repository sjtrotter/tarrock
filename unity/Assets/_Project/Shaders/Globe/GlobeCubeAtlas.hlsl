// A cube map laid out flat (GlobeCubeAtlas.cs): six faces of n texels in a 3 x 2 grid, each with a
// border of pad texels carrying its neighbours' values, so bilinear reads are seamless across the
// cube's edges. No pole, no wedges. Directions are the ground frame.
#ifndef TARROCK_GLOBE_CUBE_ATLAS_INCLUDED
#define TARROCK_GLOBE_CUBE_ATLAS_INCLUDED

static const float3 GLOBE_CUBE_MAJOR[6] = { float3(1, 0, 0), float3(-1, 0, 0), float3(0, 1, 0), float3(0, -1, 0), float3(0, 0, 1), float3(0, 0, -1) };
static const float3 GLOBE_CUBE_U[6] = { float3(0, 0, 1), float3(0, 0, -1), float3(1, 0, 0), float3(1, 0, 0), float3(-1, 0, 0), float3(1, 0, 0) };
static const float3 GLOBE_CUBE_V[6] = { float3(0, 1, 0), float3(0, 1, 0), float3(0, 0, 1), float3(0, 0, -1), float3(0, 1, 0), float3(0, 1, 0) };

// The atlas uv of direction d for faces of n texels with a border of pad.
float2 GlobeCubeAtlasUV(float3 d, float n, float pad)
{
    float3 a = abs(d);
    int face = a.x >= a.y && a.x >= a.z ? (d.x >= 0.0 ? 0 : 1) : (a.y >= a.z ? (d.y >= 0.0 ? 2 : 3) : (d.z >= 0.0 ? 4 : 5));
    float m = dot(d, GLOBE_CUBE_MAJOR[face]);
    float2 uv = float2(dot(d, GLOBE_CUBE_U[face]), dot(d, GLOBE_CUBE_V[face])) / max(m, 1e-6);
    float t = n + 2.0 * pad;
    float2 tile = float2(face % 3, face / 3);
    float2 px = tile * t + pad + (uv * 0.5 + 0.5) * n;
    return px / float2(3.0 * t, 2.0 * t);
}

// The direction at atlas pixel position px (in texels, from the atlas's corner).
float3 GlobeCubeAtlasDir(float2 px, float n, float pad)
{
    float t = n + 2.0 * pad;
    float2 tile = floor(px / t);
    int face = (int)(tile.y * 3.0 + tile.x);
    float2 local = px - tile * t;
    float2 uv = (local - pad) / n * 2.0 - 1.0;
    return normalize(GLOBE_CUBE_MAJOR[face] + uv.x * GLOBE_CUBE_U[face] + uv.y * GLOBE_CUBE_V[face]);
}

#endif
