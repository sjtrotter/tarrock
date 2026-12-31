// The local weather on the globe's shaders (GlobeWeather in C#, which reads Tarrock.Weather's
// WeatherQuery and nothing else). The maps round the camera are laid out in walked metres east and
// north of their centre (azimuthal equidistant: true ground distance and bearing at any range):
//   A (128 px over +-30 km, the cells' fields): r the cloud's threshold on g, g its in-cloud optical
//     depth, b the cells' precipitation (mm/h), a its shower threshold on g;
//   B: r the humid haze's extinction beyond clear air (1/km), g lying snow (mm water), b, a the wind
//     east and north (m/s);
//   C: r the sea-level air temperature (C), g the shower normaliser E+, b the sky's clouded share,
//     a the fog (0 to 1, before its patches);
//   the field g itself (WeatherQuery's seeded field, drawn on the GPU each frame from the query's own
//   waves: GlobeWxField.shader), near (+-8 km) and far (+-30 km).
// From these, exactly the query's construction: cloud cover Phi((g - threshold) / 0.3), its optical
// depth the in-cloud depth times the cover, rain R max(0, g - threshold) / E+.
// Each layer can be switched off for comparison (its on-flag below); off, the shaders draw the clear
// world exactly as before.
#ifndef TARROCK_GLOBE_WEATHER_INCLUDED
#define TARROCK_GLOBE_WEATHER_INCLUDED

#include "GlobeWxThreshold.hlsl"

TEXTURE2D(_GlobeWxMapA);
SAMPLER(sampler_GlobeWxMapA);
TEXTURE2D(_GlobeWxMapB);
SAMPLER(sampler_GlobeWxMapB);
TEXTURE2D(_GlobeWxMapC);
SAMPLER(sampler_GlobeWxMapC);
TEXTURE2D(_GlobeWxMapD);   // the sea: r its ice cover, g and b its current east and north (m/s)
SAMPLER(sampler_GlobeWxMapD);
TEXTURE2D(_GlobeWxFieldNear);
SAMPLER(sampler_GlobeWxFieldNear);
TEXTURE2D(_GlobeWxFieldFar);
SAMPLER(sampler_GlobeWxFieldFar);
// Tiling value noise (four channels) for drawn detail: the cloud's edges, the puddles, the rain's shafts.
TEXTURE2D(_GlobeWxNoise);
SAMPLER(sampler_GlobeWxNoise);
// The veil's optical depth from the camera out along each bearing (GlobeWeather builds it each frame
// from the cells' fields): u the bearing from the maps' north (0 to 1 round), v the ground distance
// on a log scale from 50 m to 30 km; r rain and snow (the query's showers, shaped), g fog and the
// humid haze, b the rain weighted by how dark the cloud above it is.
TEXTURE2D(_GlobeWxCoverMax);   // the coarse most-cloud map (GlobeWeatherMaps.CoverMax), point-sampled
SAMPLER(sampler_GlobeWxCoverMax);
TEXTURE2D(_GlobeWxVeilTable);
SAMPLER(sampler_GlobeWxVeilTable);

float4 _GlobeWxCentre;   // xyz the maps' centre (unit, ground frame), w the near field's half-width (m)
float4 _GlobeWxEast;     // xyz east at the centre, w the maps' half-width (m)
float4 _GlobeWxNorth;    // xyz north at the centre, w 1 while weather plays
float4 _GlobeWxCloud;    // x cloud base (m above sea), y cloud top (m above sea), z cloud layer on, w unused
float4 _GlobeWxCostProbe; // measurement only (GlobeWeather.CostProbe): x 1 leaves the props' lying snow out, y 1 the terrain's snow detail (its relief and patch noise), z 1 the terrain's per-vertex snow read (a fixed 0.3 instead); w bits: 1 the plants' sway off, 2 the sea's wind waves off (the calm set), 4 the cloud's march returns clear
float4 _GlobeWxGroundP;  // x wetness, y the micro-relief above which puddles lie (2: none), z ground layer on, w lapse rate (K/m)
float4 _GlobeWxCamLight; // the cloud's light at the camera: x sun through, y moon through, z clouded share, w in-cloud depth
float4 _GlobeWxVeil;     // rgb the colour of rain and fog seen at a distance (display), w the veil's air on (the fog layer on and haze or fog somewhere on the maps)
float4 _GlobeWxSkyLight; // rgb the sky's light a wet surface reflects (linear), w fog extinction at the camera (1/m)
float4 _GlobeWxRain;     // x snow's share of what falls at the camera, y the veil's rain on (the layer on and rain or snow somewhere on the maps), z fog top above the ground (m), w 1 while snow lies anywhere in the maps
float4 _GlobeWxFieldSizes; // x the near field's texels a side, y the far field's, z the veil table's bearings
float4 _GlobeWxGroundRain; // x rain falling at the camera (mm/h): the puddles' rings
float4 _GlobeWxDrift;    // zw the wind at the camera (east, north, m/s): the drawn detail's drift
float4 _GlobeWind;       // xyz the wind at the camera (ground frame, m/s), w its turbulence
float4 _GlobeWindParams; // x clock seconds, y wind layer on, z peak gust (m/s), w the whitecaps' share

#define GLOBE_WX_EDGE 0.3

// The standard normal distribution function (Page's tanh form, within 2e-4 of the query's). The
// argument is held within +-9 first: some drivers build tanh from exponentials that overflow.
float GlobeWxPhi(float x)
{
    x = clamp(x, -9.0, 9.0);
    return 0.5 + 0.5 * tanh(clamp(0.7978845608 * (x + 0.044715 * x * x * x), -9.0, 9.0));
}

// Metres east and north of the maps' centre for place xh.
float2 GlobeWxMapXY(float3 xh)
{
    float3 D = xh - _GlobeWxCentre.xyz;
    float s = GLOBE_RW * 2.0 * asin(min(1.0, 0.5 * length(D)));
    float3 t = D - dot(D, _GlobeWxCentre.xyz) * _GlobeWxCentre.xyz;
    float tl = length(t);
    return tl > 1e-9 ? s * float2(dot(t, _GlobeWxEast.xyz), dot(t, _GlobeWxNorth.xyz)) / tl : float2(0.0, 0.0);
}

#include "GlobeHold.hlsl"

float2 GlobeWxMapUV(float2 xy)
{
    return 0.5 + xy / (2.0 * _GlobeWxEast.w);
}

// The seeded field g at map point xy: the near texture, handing over to the far one over its last tenth.
// The seeded field at map point xy: the near texture inside its square, the far one outside, a
// blend at the near square's rim. Plain bilinear reads (an eased read, smooth across texels, made
// each texel a plateau, and a threshold on it drew square blocks).
float GlobeWxField(float2 xy)
{
    float2 q = xy / _GlobeWxCentre.w;
    float edge = max(abs(q.x), abs(q.y));
    float near = edge < 1.0 ? SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldNear, sampler_GlobeWxFieldNear, 0.5 + 0.5 * q, 0.0).r : 0.0;
    if (edge <= 0.88)
    {
        return near;
    }

    float far = SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldFar, sampler_GlobeWxFieldFar, GlobeWxMapUV(xy), 0.0).r;
    return edge >= 1.0 ? far : lerp(near, far, smoothstep(0.88, 1.0, edge));
}

// The far field texture read through a cubic B-spline (four bilinear reads): its 156 m texels
// leave no corners in a threshold's contour (the cloud's far edges).
float GlobeWxFarBSpline(float2 uv)
{
    float size = _GlobeWxFieldSizes.y;
    float2 p = uv * size - 0.5;
    float2 i0 = floor(p);
    float2 f = p - i0;
    float2 f2 = f * f, f3 = f2 * f;
    float2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
    float2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
    float2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
    float2 w3 = f3 / 6.0;
    float2 g0 = w0 + w1, g1 = w2 + w3;
    float2 h0 = (i0 - 1.0 + w1 / g0 + 0.5) / size;
    float2 h1 = (i0 + 1.0 + w3 / g1 + 0.5) / size;
    return g0.y * (g0.x * SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldFar, sampler_GlobeWxFieldFar, float2(h0.x, h0.y), 0.0).r + g1.x * SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldFar, sampler_GlobeWxFieldFar, float2(h1.x, h0.y), 0.0).r)
        + g1.y * (g0.x * SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldFar, sampler_GlobeWxFieldFar, float2(h0.x, h1.y), 0.0).r + g1.x * SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldFar, sampler_GlobeWxFieldFar, float2(h1.x, h1.y), 0.0).r);
}

// The field for the cloud's body: as GlobeWxField, the far texture through the B-spline.
float GlobeWxFieldSmooth(float2 xy)
{
    float2 q = xy / _GlobeWxCentre.w;
    float edge = max(abs(q.x), abs(q.y));
    float near = edge < 1.0 ? SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldNear, sampler_GlobeWxFieldNear, 0.5 + 0.5 * q, 0.0).r : 0.0;
    if (edge <= 0.88)
    {
        return near;
    }

    float far = GlobeWxFarBSpline(GlobeWxMapUV(xy));
    return edge >= 1.0 ? far : lerp(near, far, smoothstep(0.88, 1.0, edge));
}

// The weather of the sky at map point xy: x cloud cover, y its optical depth, z rain and snow falling
// (mm/h), w the sky's clouded share round it (the cells'). shaped: with the seeded field (else the cells' means).
float4 GlobeWxSkyAt(float2 xy, bool shaped)
{
    float2 uv = GlobeWxMapUV(xy);
    float4 a = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapA, sampler_GlobeWxMapA, uv, 0.0);
    float4 c = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapC, sampler_GlobeWxMapC, uv, 0.0);
    GlobeHoldFx hk = GlobeHoldAt(xy, 0.5 * (_GlobeWxCloud.y - _GlobeWxCloud.x));
    float sky = GlobeHoldCover(hk, c.b);
    if (!shaped)
    {
        return float4(sky, a.g * sky, GlobeHoldRain(hk, a.b), sky);
    }

    float g = GlobeWxField(xy);
    float cover = GlobeHoldCover(hk, GlobeWxPhi((g - a.r) / GLOBE_WX_EDGE));
    float rate = GlobeHoldRain(hk, a.b * max(0.0, g - a.a) / max(c.g, 1e-4));
    return float4(cover, a.g * cover, rate, sky);
}

bool GlobeWxCloudOn()
{
    return _GlobeWxNorth.w > 0.5 && _GlobeWxCloud.z > 0.5;
}

// The veil's table at a bearing (ground frame, unit) and ground distance s (m): rain, air (haze and
// fog), the rain's and fog's light as seen (each rung's light, by the cloud over it and the open sky
// beside it, through what lies in front: GlobeWxField.shader), fog alone.
float4 GlobeWxVeilAt(float3 b, float s)
{
    float u = atan2(dot(b, _GlobeWxEast.xyz), dot(b, _GlobeWxNorth.xyz)) * 0.15915494 + 0.5;
    float v = saturate(log(max(s, 50.0) / 50.0) / log(600.0));
    return SAMPLE_TEXTURE2D_LOD(_GlobeWxVeilTable, sampler_GlobeWxVeilTable, float2(u, v), 0.0);
}

// The light on the veil's rain and steam as seen, over the camera's place's (the table's seen light
// over the opacity of its rain and fog; 1 where it holds none).
float GlobeWxVeilLit(float4 t)
{
    float seenOpacity = 1.0 - exp(-(t.x + t.w));
    return seenOpacity > 1e-4 ? saturate(t.z / seenOpacity) : 1.0;
}

// The cloud's optical depth at map point xy (shaped), times the share of it the holds leave standing
// along the ray (GlobeHoldStandingAlong), and its in-cloud depth there: two fetches (map A and one field
// texture).
float2 GlobeWxTau(float2 xy, float standing)
{
    float4 a = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapA, sampler_GlobeWxMapA, GlobeWxMapUV(xy), 0.0);
    float2 q = xy / _GlobeWxCentre.w;
    float g = max(abs(q.x), abs(q.y)) < 0.98
        ? SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldNear, sampler_GlobeWxFieldNear, 0.5 + 0.5 * q, 0.0).r
        : SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldFar, sampler_GlobeWxFieldFar, GlobeWxMapUV(xy), 0.0).r;
    return float2(a.g * GlobeWxPhi((g - a.r) / GLOBE_WX_EDGE) * standing, a.g);
}

// The map point where light from direction L (ground frame, unit) at sine mu, reaching place xh
// (at map point xy), crossed the cloud's middle.
float2 GlobeWxToward(float2 xy, float3 xh, float3 L, float mu)
{
    float above = max(0.5 * (_GlobeWxCloud.x + _GlobeWxCloud.y), 0.0);
    float3 Lt = L - dot(L, xh) * xh;
    float lt = length(Lt);
    if (lt <= 1e-5)
    {
        return xy;
    }

    float reach = min(above * lt / max(mu, 0.08), 12000.0);
    return xy + reach * float2(dot(Lt, _GlobeWxEast.xyz), dot(Lt, _GlobeWxNorth.xyz)) / lt;
}

// The cloud's light at place xh, for the vertex stage: each body's direct light through the cloud
// toward it (Beer's law along the slant: the shadows move with the cloud), the moon's only while it
// lights anything; and the sky's clouded share and in-cloud depth round xh for the sky's light. One
// map position, three or four fetches.
void GlobeWxCloudLight(float3 xh, float se, float3 toMoon, float ms, bool moonLights, out float tSun, out float tMoon, out float cover, out float tauIn)
{
    tSun = 1.0;
    tMoon = 1.0;
    cover = 0.0;
    tauIn = 0.0;
    if (!GlobeWxCloudOn())
    {
        return;
    }

#if defined(GLOBE_WX_CHEAP_FAR)
    // Past GLOBE_WX_CHEAP_FAR metres (the layout's plants 1 km, the ground 2 km) a vertex takes the
    // camera's cloud light: its own costs a map position and four fetches, for shadows the haze has half
    // taken. Not within a hold's reach: there the light changes within a few hundred metres (a sunlit
    // heart seen from under its storm), and each vertex takes its own.
    if (GLOBE_RW * 2.0 * asin(min(1.0, 0.5 * length(xh - _GlobeC))) > GLOBE_WX_CHEAP_FAR && GlobeHoldFarDir(xh, _GlobeHoldBoundDir.w))
    {
        tSun = _GlobeWxCamLight.x;
        tMoon = _GlobeWxCamLight.y;
        cover = _GlobeWxCamLight.z;
        tauIn = _GlobeWxCamLight.w;
        return;
    }
#endif

    float2 xy = GlobeWxMapXY(xh);
    cover = GlobeHoldCover(GlobeHoldAt(xy, 0.0), saturate(SAMPLE_TEXTURE2D_LOD(_GlobeWxMapC, sampler_GlobeWxMapC, GlobeWxMapUV(xy), 0.0).b));
    float midAsl = max(0.5 * (_GlobeWxCloud.x + _GlobeWxCloud.y), 1.0);
    if (se > -0.05)
    {
        float2 at = GlobeWxToward(xy, xh, _GlobeSun, se);
        float2 t = GlobeWxTau(at, GlobeHoldStandingAlong(xy, (at - xy) / midAsl, _GlobeWxCloud.x, _GlobeWxCloud.y));
        tSun = exp(-t.x / max(se, 0.08));
        tauIn = t.y;
    }

    if (moonLights && ms > -0.05)
    {
        float2 at = GlobeWxToward(xy, xh, toMoon, ms);
        float2 t = GlobeWxTau(at, GlobeHoldStandingAlong(xy, (at - xy) / midAsl, _GlobeWxCloud.x, _GlobeWxCloud.y));
        tMoon = exp(-t.x / max(ms, 0.08));
        tauIn = max(tauIn, t.y);
    }

    if (se <= -0.05 && !moonLights)
    {
        tauIn = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapA, sampler_GlobeWxMapA, GlobeWxMapUV(xy), 0.0).g;
    }
}

// The sky's light on a surface under the cloud: the clear sky's share where it is clear, and where
// clouded the light the cloud lets through (two-stream diffuse transmission of its in-cloud optical
// depth, forward-scattering droplets: 1 / (1 + 0.1125 tau)) of the sun and sky above it, grey.
// amb: the clear sky's light on the surface; level: the bodies' direct light on level ground.
float3 GlobeWxAmbientOf(float3 amb, float3 level, float cover, float tauIn)
{
    float td = 1.0 / (1.0 + 0.1125 * tauIn);
    float3 under = (level + amb) * td * 0.85;
    float grey = dot(under, float3(0.2126, 0.7152, 0.0722));
    return amb * (1.0 - cover) + cover * lerp(under, grey.xxx * float3(0.97, 1.0, 1.04), 0.6);
}

// Rain's and snow's extinction for a fall of `rate` mm/h (1/km), snow's share s (the query's rule).
float GlobeWxFallExtinction(float rate, float s)
{
    rate = max(rate, 0.0);
    return lerp(0.25 * pow(rate, 0.63), 1.3 * pow(rate, 0.7), s);
}

// The weather's veil between the camera and the drawn point at ground distance s along the bearing
// of positionWS (the walked view's frame): rain, snow, fog and humid haze, read from the veil's table
// (two fetches' worth of work, whatever the distance).
// Returns (colour, opacity), the colour in display values like the haze's.
float4 GlobeWxVeil(float3 positionWS, float s)
{
    if (_GlobeWxNorth.w < 0.5 || (_GlobeWxVeil.w < 0.5 && _GlobeWxRain.y < 0.5) || s < 1.0)
    {
        return float4(0.0, 0.0, 0.0, 0.0);
    }

    float2 hz = positionWS.xz;
    float3 b = normalize(hz.x * _GlobeE + hz.y * _GlobeN + _GlobeN * 1e-6);
    float4 t = GlobeWxVeilAt(b, s);
    float rain = _GlobeWxRain.y > 0.5 ? t.x : 0.0;
    float air = _GlobeWxVeil.w > 0.5 ? t.y : 0.0;
    float tau = rain + air;
    // The rain and the steam take the light that reaches them (the cloud over them: under a storm,
    // grey), and the haze with them (the sky's veil the same: GlobeWxSkyVeil).
    float dim = GlobeWxVeilLit(t);
    tau *= saturate(s / 50.0);
    return float4(_GlobeWxVeil.rgb * pow(saturate(dim), 1.0 / 2.2), 1.0 - exp(-tau));
}

// Wind at place xh from the cells' map (ground frame, m/s).
float3 GlobeWxWindAt(float3 xh)
{
    float4 g = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapB, sampler_GlobeWxMapB, GlobeWxMapUV(GlobeWxMapXY(xh)), 0.0);
    float3 east = normalize(float3(xh.z, 0.0, -xh.x) + float3(1e-6, 0.0, 0.0));
    float3 north = cross(xh, east);
    return g.b * east + g.a * north;
}

// Lying snow's cover at place xh, height h (m), on a surface facing up by `up` (its normal's
// height, 0 to 1): the cells' depth, thinned where the air there is above freezing (the query's rule).
float GlobeWxSnowCover(float3 xh, float h, float up)
{
    if (_GlobeWxNorth.w < 0.5 || _GlobeWxGroundP.z < 0.5 || _GlobeWxRain.w < 0.5)
    {
        return 0.0;
    }

    float2 mxy = GlobeWxMapXY(xh);
    float2 uv = GlobeWxMapUV(mxy);
    float depth = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapB, sampler_GlobeWxMapB, uv, 0.0).g * GlobeHoldDry(mxy);
    float t = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapC, sampler_GlobeWxMapC, uv, 0.0).r - _GlobeWxGroundP.w * max(h, 0.0);
    depth *= exp(-max(t, 0.0) / 1.5);
    return (1.0 - exp(-depth / 10.0)) * smoothstep(0.55, 0.85, up);
}

// A plant bent by the wind at its place (the cells' wind), model-frame point `local` of a plant
// standing at U facing F, `height` m tall, swaying by `amount` (1 a broadleaf tree, less for
// conifers and bushes, 0 nothing). The bend grows with the wind's drag (speed squared) and with
// the square of the height up the plant; gusts roll through a wood with the wind (a front every
// 45 m, carried at the wind's speed, so neighbours move together, not in step), and each plant
// rocks on its own (its seed's phase and a little of its own frequency) by the turbulence.
float3 GlobeWxSway(float3 local, float3 U, float3 F, float seed, float amount, float height)
{
    if (amount <= 0.0 || _GlobeWindParams.y < 0.5 || _GlobeWxNorth.w < 0.5 || ((uint)_GlobeWxCostProbe.w & 1u) != 0u)
    {
        return local;
    }

    // Past 600 m a ten-metre tree's bend is under a pixel: no sway worked out there.
    float reach = 2.0 * sin(300.0 / GLOBE_RW);
    float3 off = U - _GlobeC;
    if (dot(off, off) > reach * reach)
    {
        return local;
    }

    // The wind at the camera (a wood a few kilometres off is too small to show its own).
    float3 W = _GlobeWind.xyz;
    float3 Rt = cross(F, U);
    float2 w = float2(dot(W, Rt), dot(W, F));
    float speed = length(w);
    if (speed < 0.05)
    {
        return local;
    }

    float2 dir = w / speed;
    float t = _GlobeWindParams.x;
    float along = dot(U * GLOBE_RW, W) / max(length(W), 1e-3);
    float front = (along - speed * t) / 45.0;
    float gust = 0.5 + 0.35 * sin(6.2831853 * front) + 0.15 * sin(6.2831853 * (2.3 * front + 0.37));
    float turb = _GlobeWind.w;
    float drag = speed * speed * (1.0 + 2.0 * turb * (gust - 0.5));
    float bend = amount * 0.006 * drag;
    float rock = amount * 0.0011 * drag * (0.4 + turb) * sin(t * (1.7 + 0.6 * seed) + seed * 6.2831853);
    float flutter = amount * 0.02 * min(speed, 12.0) * sin(t * (5.3 + 2.0 * seed) + seed * 17.0);
    float y = saturate(local.y / max(height, 0.5));
    float2 disp = dir * (bend * (0.6 + 0.8 * gust) + rock) + float2(-dir.y, dir.x) * (0.4 * rock + 0.02 * flutter);
    float y2 = y * y;
    local.xz += disp * y2 * height * 0.1;
    local.y -= dot(disp, disp) * y2 * y2 * height * 0.005;
    return local;
}

#endif
