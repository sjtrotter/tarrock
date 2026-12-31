// The lens mesh material (bench MESH_V / MESH_F, "Generic mesh material: world placement ->
// lens"), shared by the generated layout's instances (GlobeProp.shader) and the authored
// scenes' renderers (GlobePlaced.shader). A model vertex (Unity model frame: x right, y up,
// z forward, metres) is stood at a place on the walked globe (its up, its forward and the
// height of its origin), taken through the lens, lit by the sun and the moon at its own place
// and hazed by ground distance; depth is written logarithmically per fragment, exactly, as the
// bench does for props ("their long triangles would otherwise sort behind the ground").
// The outline pass is an inverted hull along the smoothed normals in UV3 (GlobeArtImporter),
// a constant width in pixels, fading out with distance. The outlines are off unless the
// prototype's toggle turns them on (_GlobeOutline.w): off, the pass draws nothing.
#ifndef TARROCK_GLOBE_MESH_COMMON_INCLUDED
#define TARROCK_GLOBE_MESH_COMMON_INCLUDED

#include "GlobeCommon.hlsl"
#include "GlobeFire.hlsl"

TEXTURE2D(_BaseMap);
SAMPLER(sampler_BaseMap);
// What glows at night (window panes, coals, a lantern's horn): a greyscale mask, white = glows,
// read as linear data (Art/GlobeProto/MANIFEST.md); black (the default) for everything else.
TEXTURE2D(_EmissionMap);
SAMPLER(sampler_EmissionMap);

// x = width in pixels, y = distance (m) at which it starts to fade, z = distance it is gone by,
// w = 1 while the outlines are on (0, the default, outside the running prototype too: off)
float4 _GlobeOutline;
// 1 while the globe prototype runs and has set the lens; 0 in the editor without it (authored
// scenes then preview flat, as built in metres round their anchor).
float _GlobeLive;

#define GLOBE_INK float3(0.075, 0.060, 0.055)

struct GlobeMeshAttributes
{
    float3 positionOS : POSITION;
    float3 normalOS : NORMAL;
    float2 uv : TEXCOORD0;
    float3 smoothN : TEXCOORD3;
};

struct GlobeMeshVaryings
{
    float4 positionCS : SV_POSITION;
    float2 uv : TEXCOORD0;
    float3 color : TEXCOORD1;   // light x tint but the shadowed direct term (main pass); unused by the outline
    float4 haze : TEXCOORD2;
    float viewDepth : TEXCOORD3;
    float3 direct : TEXCOORD4;  // the main light's body's direct light x tint, which a shadow takes away
    float3 positionWS : TEXCOORD5;
    float3 normalWS : TEXCOORD6;  // the drawn normal (Unity world), for the fire's point lights
    float4 glow : TEXCOORD7;      // what the emission mask glows with (linear, lit and flickering), w = tint luminance
    float2 wx : TEXCOORD8;        // the weather (GlobeWeather.hlsl): x lying snow's cover at the place, y the ground's wetness here
};

// Stand a model-frame point at a place: up U, forward F (unit, ground frame), origin h0 metres
// above the walked sphere. Rigid and upright at its place; the sphere's curve under a model a
// few metres across is taken exactly (the stable form, no R_w-sized differences).
void GlobeStand(float3 local, float3 U, float3 F, float h0, out float3 xh, out float h)
{
    float3 Rt = cross(F, U); // right = heading x up (GlobeGeodesy.RightOf)
    float rr = GLOBE_RW + h0 + local.y;
    float3 off = Rt * local.x + F * local.z;
    float q = dot(off, off) / (rr * rr);
    xh = (U + off / rr) * rsqrt(1.0 + q);
    h = h0 + local.y + rr * q / (sqrt(1.0 + q) + 1.0);
}

float3 GlobeStandVector(float3 v, float3 U, float3 F)
{
    return cross(F, U) * v.x + U * v.y + F * v.z;
}

// y = a near form drawn whole above this many pixels tall, z = not at all below this many: past
// that, the far point stands for it (GlobeFarLight).
float4 _GlobeFarParams;

// The glow an object of emission kind `kind` (0 none, 1 windows, 2 a lantern's panes, 3 coals)
// standing at U with seed u gives its mask now: dark by day, lit by the fire's rule. w = the
// glowing part's size (m), for handing over to the far point (a window, a lantern, a bed of coals).
float4 GlobeGlowFor(float kind, float3 U, float u)
{
    if (kind < 0.5)
    {
        return 0.0;
    }

    float lit = GlobeFireLit(U, u);
    if (lit <= 0.0)
    {
        return 0.0;
    }

    float3 glow = kind < 1.5 ? _GlobeGlowWindow.rgb : (kind < 2.5 ? _GlobeGlowLantern.rgb : _GlobeGlowCoals.rgb);
    float flicker = kind < 1.5 ? 1.0 : GlobeFireFlicker(u, _GlobeFireTime);
    float size = kind < 1.5 ? 0.6 : (kind < 2.5 ? 0.3 : 0.5);
    return float4(glow * (lit * flicker), size);
}

GlobeMeshVaryings GlobeMeshMain(float3 localPos, float3 localN, float2 uv, float3 U, float3 F, float h0, float3 tintDisplay, float4 glow)
{
    float3 tint = GlobeLin(tintDisplay);
    float3 xh;
    float h;
    GlobeStand(localPos, U, F, h0, xh, h);
    float3 n = normalize(GlobeStandVector(localN, U, F));
    GlobeLensOut L = GlobeLens(xh, h);

    GlobeMeshVaryings o;
    o.positionCS = TransformWorldToHClip(L.positionWS);
    o.uv = uv;
    float3 rest, direct;
    GlobeLightSplit(n, xh, rest, direct);
    o.color = rest * tint;
    o.direct = direct * tint;
    o.positionWS = L.positionWS;
    o.normalWS = GlobeToView(GlobeRotK(n, L.k, L.da));
    // The glow gives way to the far point as its part falls from 3.5 to 2 pixels.
    float glowPixels = glow.w * abs(UNITY_MATRIX_P[1][1]) * _ScreenParams.y / (2.0 * max(length(L.positionWS - _WorldSpaceCameraPos), 1e-3));
    o.glow = float4(glow.rgb * smoothstep(_GlobeFarParams.z, _GlobeFarParams.y, glowPixels), 1.0);
    o.haze = GlobeHaze(L.positionWS, L.s);
    o.viewDepth = o.positionCS.w;
    o.wx = float2(_GlobeWxCostProbe.x > 0.5 ? 0.0 : GlobeWxSnowCover(xh, h, 1.0), _GlobeWxGroundP.z > 0.5 && _GlobeWxGroundP.x > 0.0 ? _GlobeWxGroundP.x * (1.0 - smoothstep(200.0, 300.0, L.s)) * (_GlobeHoldCount > 0.0 ? GlobeHoldDry(GlobeWxMapXY(xh)) : 1.0) : 0.0);
    return o;
}

// The shadow caster's vertex: the same stand and lens, with URP's bias along the drawn normal.
// Nothing past the caster distance (_GlobeShadow.y, a little past the shadow distance) is drawn
// into the shadow map.
float4 GlobeMeshShadowCaster(float3 localPos, float3 localN, float3 U, float3 F, float h0)
{
    if (GlobeGroundDistance(U) > _GlobeShadow.y)
    {
        return GlobeNoClip();
    }

    float3 xh;
    float h;
    GlobeStand(localPos, U, F, h0, xh, h);
    float3 n = normalize(GlobeStandVector(localN, U, F));
    GlobeLensOut L = GlobeLens(xh, h);
    float3 nView = normalize(GlobeToView(GlobeRotK(n, L.k, L.da)));
    return GlobeShadowClip(L.positionWS, nView);
}

bool GlobeOutlinesOn()
{
    return _GlobeOutline.w > 0.5;
}

// An outline vertex while the outlines are off: every vertex at one point outside the clip
// volume, so each triangle has no area and is clipped away before any fragment runs.
GlobeMeshVaryings GlobeMeshNoOutline()
{
    GlobeMeshVaryings o;
    o.positionCS = float4(2.0, 2.0, 2.0, 1.0);
    o.uv = float2(0.0, 0.0);
    o.color = float3(0.0, 0.0, 0.0);
    o.haze = float4(0.0, 0.0, 0.0, 0.0);
    o.viewDepth = 1.0;
    o.direct = float3(0.0, 0.0, 0.0);
    o.positionWS = float3(0.0, 0.0, 0.0);
    o.normalWS = float3(0.0, 1.0, 0.0);
    o.glow = 0.0;
    o.wx = 0.0;
    return o;
}

GlobeMeshVaryings GlobeMeshOutline(float3 localPos, float3 smoothN, float3 U, float3 F, float h0)
{
    if (!GlobeOutlinesOn())
    {
        return GlobeMeshNoOutline();
    }

    float3 xh;
    float h;
    GlobeStand(localPos, U, F, h0, xh, h);
    float3 n = normalize(GlobeStandVector(smoothN, U, F));
    GlobeLensOut L = GlobeLens(xh, h);
    float3 nView = normalize(GlobeToView(GlobeRotK(n, L.k, L.da)));
    float dist = length(L.positionWS - _WorldSpaceCameraPos);
    float fade = 1.0 - smoothstep(_GlobeOutline.y, _GlobeOutline.z, L.s);
    float metresPerPixel = 2.0 * dist / (abs(UNITY_MATRIX_P[1][1]) * _ScreenParams.y);
    float3 p = L.positionWS + nView * (_GlobeOutline.x * fade * metresPerPixel);

    GlobeMeshVaryings o;
    o.positionCS = TransformWorldToHClip(p);
    o.uv = float2(0.0, 0.0);
    o.color = float3(fade, 0.0, 0.0);
    o.haze = GlobeHaze(p, L.s);
    o.viewDepth = o.positionCS.w;
    o.direct = float3(0.0, 0.0, 0.0);
    o.positionWS = p;
    o.normalWS = nView;
    o.glow = 0.0;
    o.wx = 0.0;
    return o;
}

// A flat preview of an authored scene in the editor, with no lens and no globe.
GlobeMeshVaryings GlobeMeshPreview(float3 positionOS, float3 normalOS, float2 uv, float3 tint, bool outline)
{
    GlobeMeshVaryings o;
    o.positionCS = TransformWorldToHClip(TransformObjectToWorld(positionOS));
    o.uv = uv;
    float3 n = TransformObjectToWorldNormal(normalOS);
    o.color = outline ? float3(0.0, 0.0, 0.0) : GlobeLin(tint * (0.55 + 0.6 * saturate(dot(n, normalize(float3(0.4, 0.8, 0.3))))));
    o.haze = float4(0.0, 0.0, 0.0, 0.0);
    o.viewDepth = -1.0;
    o.direct = float3(0.0, 0.0, 0.0);
    o.positionWS = float3(0.0, 0.0, 0.0);
    o.normalWS = n;
    o.glow = 0.0;
    o.wx = 0.0;
    return o;
}

float GlobeMeshDepth(GlobeMeshVaryings i)
{
    return i.viewDepth < 0.0 ? i.positionCS.z : GlobeLogDepth(i.viewDepth);
}

half4 GlobeMeshFragment(GlobeMeshVaryings i)
{
    float3 alb = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).rgb;

    // The weather: lying snow on what faces up (roofs, ledges, the tops of rocks), and wet surfaces darker.
    if (i.wx.x + i.wx.y > 0.0)
    {
        float up = normalize(i.normalWS).y;
        float snow = i.wx.x * smoothstep(0.42, 0.7, up);
        alb = lerp(alb, GlobeLin(float3(0.92, 0.94, 0.98)), snow);
        alb *= lerp(1.0, 0.65, i.wx.y * (1.0 - snow));
    }

    float3 light = i.color;
    if (i.viewDepth > 0.0 && i.viewDepth < _GlobeShadow.y)
    {
        light += i.direct * GlobeShadowAt(i.positionWS);
    }
    else
    {
        light += i.direct;
    }

    if (i.viewDepth > 0.0)
    {
        light += GlobeFireLights(i.positionWS, normalize(i.normalWS), i.positionCS, i.viewDepth);
    }

    float3 c = alb * light;
    if (i.glow.x + i.glow.y + i.glow.z > 0.0)
    {
        c += i.glow.rgb * SAMPLE_TEXTURE2D(_EmissionMap, sampler_EmissionMap, i.uv).r;
    }

    c = GlobeHazeMix(c, i.haze);
    return half4(GlobeOutput(c), 1.0);
}

half4 GlobeOutlineFragment(GlobeMeshVaryings i)
{
    if (i.color.x <= 0.001)
    {
        discard;
    }

    // Ink is a drawn line, not a lit surface: it keeps its darkness at any exposure.
    float3 c = GLOBE_INK / max(_GlobeExposure, 1e-3);
    c = lerp(c, i.haze.rgb, i.haze.a);
    return half4(GlobeOutput(GlobeLin(c)), 1.0);
}

#endif
