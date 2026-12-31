// The tape's cloud over the whole world, for the orrery (GlobeWeatherOrbit): the cells' map and
// the seeded field on cube atlases (GlobeCubeAtlas), and the cloud the query gives at a place.
// Include after GlobeWeather.hlsl.
#ifndef GLOBE_ORBIT_WEATHER_INCLUDED
#define GLOBE_ORBIT_WEATHER_INCLUDED

#include "GlobeCubeAtlas.hlsl"

TEXTURE2D(_GlobeOrbitCells);   // r the cells' cover, g their in-cloud optical depth, b rain and snow (mm/h), a the cloud's top above the ground (m)
SAMPLER(sampler_GlobeOrbitCells);
TEXTURE2D(_GlobeOrbitField);   // the seeded field g
SAMPLER(sampler_GlobeOrbitField);
float4 _GlobeOrbitCloud;       // x 1 while shown, y 1 for the spotted dev view (the field at walked scale), z the lens's radius R_v (m)
float4 _GlobeOrbitWaves[32];   // the seeded field's waves (k in 1/m, phase), for its texture at the lens's scale
float4 _GlobeOrbitLayers;      // their two layers' weights (x, z)
float4 _GlobeOrbitAtlas;       // x the cells' face texels, y their border, z the field's, w its border
TEXTURE2D(_GlobeOrbitSurface);  // r the sea's ice cover, g lying snow's cover, b the current's speed (m/s); same atlas as the cells
SAMPLER(sampler_GlobeOrbitSurface);
TEXTURE2D(_GlobeOrbitCurrent);  // the sea's surface current as a vector along the ground, ground frame, m/s
SAMPLER(sampler_GlobeOrbitCurrent);
float4 _GlobeOrbitSurfaceOn;    // x 1 while the surface map is shown, y 1 for the currents' dev view, z its clock (s), w its travel (rad per s per m/s)

float4 _GlobeOrbitHolds[4];      // the holds' clearings: xyz the centre (planet frame, unit), w the hold's strength
float4 _GlobeOrbitHoldSizes[4];  // x the clearing's reach, y its edge (radians on the globe)
float _GlobeOrbitHoldCount;

// The share of the cells' cloud the holds' clearings leave at ground direction dir (1 none held):
// round, with a soft edge (GlobeWeatherOrbit.SetHoldGlobals).
float GlobeOrbitHoldClear(float3 dir)
{
    float k = 1.0;
    int n = (int)_GlobeOrbitHoldCount;
    for (int i = 0; i < n; i++)
    {
        float4 h = _GlobeOrbitHolds[i];
        float2 sz = _GlobeOrbitHoldSizes[i].xy;
        float ang = 2.0 * asin(min(1.0, 0.5 * length(normalize(dir) - h.xyz)));
        float x = saturate((ang - sz.x) / max(sz.y, 1e-6));
        k *= 1.0 - h.w * (1.0 - x * x * (3.0 - 2.0 * x));
    }

    return k;
}

float4 GlobeOrbitCells(float3 dir)
{
    return SAMPLE_TEXTURE2D_LOD(_GlobeOrbitCells, sampler_GlobeOrbitCells, GlobeCubeAtlasUV(dir, _GlobeOrbitAtlas.x, _GlobeOrbitAtlas.y), 0.0);
}

// The ground's sea ice and lying snow at the lens's scale: their covers (0 while the map is not shown).
float2 GlobeOrbitSurface(float3 dir)
{
    if (_GlobeOrbitSurfaceOn.x < 0.5)
    {
        return float2(0.0, 0.0);
    }

    return SAMPLE_TEXTURE2D_LOD(_GlobeOrbitSurface, sampler_GlobeOrbitSurface, GlobeCubeAtlasUV(dir, _GlobeOrbitAtlas.x, _GlobeOrbitAtlas.y), 0.0).rg;
}

// Value noise on the unit sphere's 3D points (for the currents' streaks).
float GlobeOrbitHash(float3 p)
{
    p = frac(p * 0.3183099 + 0.1);
    p *= 17.0;
    return frac(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float GlobeOrbitNoise(float3 x)
{
    float3 i = floor(x), f = frac(x);
    f = f * f * (3.0 - 2.0 * f);
    return lerp(lerp(lerp(GlobeOrbitHash(i), GlobeOrbitHash(i + float3(1, 0, 0)), f.x), lerp(GlobeOrbitHash(i + float3(0, 1, 0)), GlobeOrbitHash(i + float3(1, 1, 0)), f.x), f.y),
                lerp(lerp(GlobeOrbitHash(i + float3(0, 0, 1)), GlobeOrbitHash(i + float3(1, 0, 1)), f.x), lerp(GlobeOrbitHash(i + float3(0, 1, 1)), GlobeOrbitHash(i + float3(1, 1, 1)), f.x), f.y), f.z);
}

// The currents' dev view: streaks along the current, carried along it at the stated exaggeration.
// A fine noise is averaged along the flow (sixteen samples back along it over about 14 degrees: a
// line integral), which draws it out into long streaks; two such layers half a cycle apart, each restarting
// every 2 s and faded in and out, so the pattern flows without stretching. x the streaks'
// brightness (0..1), y the current's speed (m/s).
float2 GlobeOrbitCurrentStreaks(float3 dir)
{
    if (_GlobeOrbitSurfaceOn.y < 0.5)
    {
        return float2(0.0, 0.0);
    }

    float3 u = SAMPLE_TEXTURE2D_LOD(_GlobeOrbitCurrent, sampler_GlobeOrbitCurrent, GlobeCubeAtlasUV(dir, _GlobeOrbitAtlas.x, _GlobeOrbitAtlas.y), 0.0).xyz;
    u -= dot(u, dir) * dir;
    float speed = length(u);
    if (speed < 0.003)
    {
        return float2(0.0, speed);
    }

    float3 ud = u / speed;
    const float period = 2.0;
    float streak = 0.0;
    [unroll] for (int k = 0; k < 2; k++)
    {
        float phase = frac(_GlobeOrbitSurfaceOn.z / period + 0.5 * k);
        float3 q = dir - ud * (speed * _GlobeOrbitSurfaceOn.w * phase * period);
        float m = 0.0;
        [unroll] for (int j = 0; j < 16; j++)
        {
            m += GlobeOrbitNoise((q - ud * (0.016 * j)) * 70.0 + 37.0 * k);
        }

        m *= 1.0 / 16.0;
        streak += smoothstep(0.535, 0.585, m) * (1.0 - abs(2.0 * phase - 1.0));
    }

    return float2(saturate(streak) * saturate(speed / 0.02), speed);
}

float GlobeOrbitField(float3 dir)
{
    return SAMPLE_TEXTURE2D_LOD(_GlobeOrbitField, sampler_GlobeOrbitField, GlobeCubeAtlasUV(dir, _GlobeOrbitAtlas.z, _GlobeOrbitAtlas.w), 0.0).r;
}

// The seeded field's waves on a sphere of the lens's radius R_v (each wave as many metres long as on
// the walked world, so R_v / R_w times smaller on the ball), each kept only while it is wider than
// four pixels (foot: a pixel's width on the ground there, m), normalised by what is kept; 0 when
// none is. A faint texture on the cells' cover, never spots.
float GlobeOrbitLensTexture(float3 dir, float foot)
{
    if (foot * 4.0 > 2400.0)
    {
        return 0.0;
    }

    float3 p = dir * _GlobeOrbitCloud.z;
    float g = 0.0, kept = 0.0;
    [loop] for (int i = 0; i < 32; i++)
    {
        float4 wv = _GlobeOrbitWaves[i];
        float lambda = 6.2831853 / max(length(wv.xyz), 1e-6);
        float keep = smoothstep(4.0 * foot, 8.0 * foot, lambda) * (i < 16 ? _GlobeOrbitLayers.x : _GlobeOrbitLayers.z);
        g += keep * cos(dot(wv.xyz, p) + wv.w);
        kept += keep * keep;
    }

    return kept > 1e-4 ? g * rsqrt(kept * 0.5) * saturate(kept * 4.0) : 0.0;
}

// The cloud at ground direction dir: its cover (0 to 1) and its optical depth there. At the lens's
// scale (the orrery's own view) the cover is the cells' (a fraction: the cloud is far under a
// pixel), the depth the cells' in-cloud depth, and the field a faint texture where its waves still
// show (fine: GlobeOrbitLensTexture). In the spotted dev view, the query's cover at walked
// scale: Phi((g - theta) / width), width the query's edge widened to the pixel's footprint on g,
// and the depth growing with how far g stands over the threshold (mean kept at the cells' depth).
float GlobeOrbitCover(float3 dir, float4 cells, float g, float width, float fine, out float tau)
{
    float held = GlobeOrbitHoldClear(dir);
    if (_GlobeOrbitCloud.y < 0.5)
    {
        tau = cells.g;
        return saturate(cells.r * (1.0 + 0.25 * fine)) * held;
    }

    float theta = GlobeWxThreshold(cells.r);
    float over = 0.39894228 * exp(-0.5 * theta * theta) / max(1.0 - GlobeWxPhi(theta), 1e-4) - theta;
    tau = cells.g * max(g - theta, 0.0) / max(over, 0.05);
    return GlobeWxPhi((g - theta) / width) * held;
}

// How much of the sun's direct light the cloud takes from ground at dir (0 none): the cloud's
// share times what it does not let through (two-stream transmission), the same cover the shell
// shows (smooth at the lens's scale). The shell lies a few hundred metres up on R_v: the shadow lies
// under it.
float GlobeOrbitShadow(float3 dir)
{
    if (_GlobeOrbitCloud.x < 0.5)
    {
        return 0.0;
    }

    float4 c = GlobeOrbitCells(dir);
    float g = _GlobeOrbitCloud.y > 0.5 ? GlobeOrbitField(dir) : 0.0;
    float tau;
    float cover = GlobeOrbitCover(dir, c, g, GLOBE_WX_EDGE, 0.0, tau);
    return cover * (1.0 - 1.0 / (1.0 + 0.1125 * tau));
}

#endif
