// The painted ground of the walked globe (GlobeTerrain.shader). What the ground is comes from
// its height, its slope and the road slice's paths and yards (GlobeGroundPaint in C# sets the
// textures, the path segments and the yards); the pack's ground textures tile at 4 m and fade
// to their own average colours with distance (Art/GlobeProto/MANIFEST.md).
#ifndef TARROCK_GLOBE_GROUND_INCLUDED
#define TARROCK_GLOBE_GROUND_INCLUDED

TEXTURE2D(_GlobeGroundGrass);
SAMPLER(sampler_GlobeGroundGrass);
TEXTURE2D(_GlobeGroundDirt);
TEXTURE2D(_GlobeGroundRock);
TEXTURE2D(_GlobeGroundSand);
TEXTURE2D(_GlobeGroundCobble);

// Four independent channels of tiling value noise, 256 texels a side (GlobeGroundPaint): read
// with smoothed coordinates, one bilinear sample gives smooth noise at any scale, far cheaper
// than hashing it per fragment.
TEXTURE2D(_GlobeNoiseTex);
SAMPLER(sampler_GlobeNoiseTex);

// The paths (the road and the Card House footpath): two float4 per segment, (a.xyz, half
// width m) and (b.xyz, 1 if cobbled), a and b unit vectors; and per eight segments a bounding
// cap (centre.xyz, angle). x = segments, y = caps.
StructuredBuffer<float4> _GlobePathSegs;
StructuredBuffer<float4> _GlobePathCaps;
float4 _GlobePathInfo;

// Yards: (centre.xyz, radius m) and (1 if cobbled, unused, unused, unused); _GlobeYardCount used.
#define GLOBE_MAX_YARDS 16
float4 _GlobeYards[GLOBE_MAX_YARDS];
float4 _GlobeYardKinds[GLOBE_MAX_YARDS];
float _GlobeYardCount;

// x: metres per tile; y, z: the distance band (m) over which the textures give way to their
// average colours.
float4 _GlobeGroundParams;

// Colours are linear (the textures decode from sRGB as they are read); the bench's display
// figures are written as their 2.2nd powers (GlobeLin), and so are its brightness factors.
#define GLOBE_GRASS_TINT GlobeLin(float3(0.80, 0.82, 0.80))
#define GLOBE_SNOW GlobeLin(float3(0.92, 0.94, 0.98))
#define GLOBE_SEABED GlobeLin(float3(0.30, 0.33, 0.30))

// The index of the path segment nearest unit direction d (per vertex; the caps keep it cheap),
// and the unsigned distance to it in metres.
float2 GlobePathNearestSegment(float3 d)
{
    float best = 1.0e9;
    float index = 0.0;
    int caps = (int)_GlobePathInfo.y;
    int segs = (int)_GlobePathInfo.x;
    for (int c = 0; c < caps; c++)
    {
        // Caps hold their radius as a chord (cap.w), so the test needs no asin.
        float4 cap = _GlobePathCaps[c];
        if ((length(d - cap.xyz) - cap.w) * GLOBE_RW > best)
        {
            continue;
        }

        int s1 = min(segs, c * 8 + 8);
        for (int s = c * 8; s < s1; s++)
        {
            float3 a = _GlobePathSegs[2 * s].xyz;
            float3 ab = _GlobePathSegs[2 * s + 1].xyz - a;
            float3 ad = d - a;
            float t = saturate(dot(ad, ab) / max(dot(ab, ab), 1e-20));
            float dist = length(ad - ab * t) * GLOBE_RW;
            if (dist < best)
            {
                best = dist;
                index = s;
            }
        }
    }

    return float2(index, best);
}

// The nearest path to unit direction d, exactly, per fragment: the segments either side of
// the vertex's nearest one. (unsigned metres, half width, 1 if cobbled). Unsigned and per
// fragment, so nothing is interpolated across a path's centre or past its ends.
float3 GlobePathAt(float3 d, float nearestSegment)
{
    float best = 1.0e9;
    float3 result = float3(1.0e4, 2.0, 0.0);
    int segs = (int)_GlobePathInfo.x;
    int first = max(0, (int)nearestSegment - 2), last = min(segs - 1, (int)nearestSegment + 2);
    for (int s = first; s <= last; s++)
    {
        float4 A = _GlobePathSegs[2 * s];
        float4 B = _GlobePathSegs[2 * s + 1];
        float3 ab = B.xyz - A.xyz;
        float3 ad = d - A.xyz;
        float t = saturate(dot(ad, ab) / max(dot(ab, ab), 1e-20));
        float dist = length(ad - ab * t) * GLOBE_RW;
        if (dist < best)
        {
            best = dist;
            result = float3(dist, A.w, B.w);
        }
    }

    return result;
}

// The nearest yard: (metres outside its edge, negative inside; 1 if cobbled).
float2 GlobeYardAt(float3 d)
{
    float2 result = float2(1.0e4, 0.0);
    int n = (int)_GlobeYardCount;
    for (int i = 0; i < n; i++)
    {
        float sd = length(d - _GlobeYards[i].xyz) * GLOBE_RW - _GlobeYards[i].w;
        if (sd < result.x)
        {
            result = float2(sd, _GlobeYardKinds[i].x);
        }
    }

    return result;
}

// Natural ground: (sand, rock, snow) weights in turn; grass is what is left.
float3 GlobeNaturalWeights(float h, float slope, float jitter, float broad)
{
    // The beach: the strip within a metre or so of the sea, with a ragged, painted edge.
    float sand = 1.0 - smoothstep(-0.05, 0.05, h - 1.1 + jitter * 0.14 + (broad - 0.5) * 0.15);
    float rock = max(smoothstep(0.88, 0.76, slope + jitter * 0.05), 0.75 * smoothstep(330.0, 470.0, h + 60.0 * (broad - 0.5)));
    float snow = smoothstep(560.0, 690.0, h + 40.0 * broad + 15.0 * jitter) * smoothstep(0.68, 0.82, slope);
    float wSnow = snow;
    float wRock = rock * (1.0 - snow);
    float wSand = sand * (1.0 - rock) * (1.0 - snow);
    return float3(wSand, wRock, wSnow);
}

float3 GlobeMean(TEXTURE2D_PARAM(tex, samp))
{
    return SAMPLE_TEXTURE2D_LOD(tex, samp, float2(0.5, 0.5), 12.0).rgb;
}

// The broad colour of the ground (grass yellower or bluer across hundreds of metres).
float3 GlobeGrassHue(float broad)
{
    return GlobeLin(lerp(float3(1.07, 1.02, 0.84), float3(0.87, 0.98, 1.03), broad));
}

// The natural ground's colour with no texture: each texture's average, by weight.
float3 GlobeGroundFar(float h, float slope, float broad)
{
    float3 w = GlobeNaturalWeights(h, slope, 0.0, broad);
    float grass = saturate(1.0 - w.x - w.y - w.z);
    float3 c = GlobeMean(TEXTURE2D_ARGS(_GlobeGroundGrass, sampler_GlobeGroundGrass)) * GLOBE_GRASS_TINT * GlobeGrassHue(broad) * grass
        + GlobeMean(TEXTURE2D_ARGS(_GlobeGroundSand, sampler_GlobeGroundGrass)) * w.x
        + GlobeMean(TEXTURE2D_ARGS(_GlobeGroundRock, sampler_GlobeGroundGrass)) * w.y
        + GLOBE_SNOW * w.z;
    if (h < -0.05)
    {
        c = lerp(c, GLOBE_SEABED, saturate(-h / 25.0));
    }

    return c;
}

// Projection of the ground onto the plane facing its dominant axis, in tiles; near a cube
// edge a second projection is blended in over a narrow band so no seam shows.
void GlobeGroundUV(float3 w, out float2 uv0, out float2 uv1, out float t)
{
    float3 a = abs(w);
    float2 u0, u1;
    float m0, m1;
    if (a.x >= a.y && a.x >= a.z)
    {
        u0 = w.yz; m0 = a.x;
        if (a.y >= a.z) { u1 = w.xz; m1 = a.y; } else { u1 = w.xy; m1 = a.z; }
    }
    else if (a.y >= a.z)
    {
        u0 = w.xz; m0 = a.y;
        if (a.x >= a.z) { u1 = w.yz; m1 = a.x; } else { u1 = w.xy; m1 = a.z; }
    }
    else
    {
        u0 = w.xy; m0 = a.z;
        if (a.x >= a.y) { u1 = w.yz; m1 = a.x; } else { u1 = w.xz; m1 = a.y; }
    }

    t = 0.5 * (1.0 - saturate((m0 - m1) / (0.02 * m0)));
    float k = 1.0 / _GlobeGroundParams.x;
    uv0 = u0 * k;
    uv1 = u1 * k;
}

float3 GlobeRead(TEXTURE2D_PARAM(tex, samp), float2 uv0, float2 uv1, float t)
{
    float3 c = SAMPLE_TEXTURE2D(tex, samp, uv0).rgb;
    if (t > 0.001)
    {
        c = lerp(c, SAMPLE_TEXTURE2D(tex, samp, uv1).rgb, t);
    }

    return c;
}

// A texture read twice, the second time turned and rescaled, mixed by noise: no tile repeat
// can be counted across a field.
float3 GlobeReadVaried(TEXTURE2D_PARAM(tex, samp), float2 uv0, float2 uv1, float t, float mixK)
{
    const float2x2 turn = float2x2(0.4258, -0.9048, 0.9048, 0.4258); // 1.13 rad
    float3 a = GlobeRead(TEXTURE2D_ARGS(tex, samp), uv0, uv1, t);
    if (mixK < 0.01)
    {
        return a;
    }

    float3 b = GlobeRead(TEXTURE2D_ARGS(tex, samp), mul(turn, uv0) * 0.73 + 0.31, mul(turn, uv1) * 0.73 + 0.31, t);
    return lerp(a, b, mixK);
}

// Smooth value noise from the noise texture at plane coordinates p (in noise cells), all four channels.
float4 GlobeTexNoise(float2 p)
{
    float2 i = floor(p);
    float2 f = p - i;
    f = f * f * (3.0 - 2.0 * f);
    return SAMPLE_TEXTURE2D_LOD(_GlobeNoiseTex, sampler_GlobeNoiseTex, (i + f + 0.5) / 256.0, 0.0);
}

// The ground's colour at a fragment: w = dir * R_w, s = ground distance, h = height,
// path = (nearest segment index, metres to it, interpolated), yard = GlobeYardAt, broad = the slow variation, far = GlobeGroundFar.
// pathOut: the exact path distance (GlobePathAt) where it was worked out, else (1e4, 2, 0).
float3 GlobeGroundAlbedoAndPath(float3 w, float s, float h, float slope, float2 pathNear, float2 yard, float broad, float3 far, out float3 pathOut)
{
    // The exact path distance only where a path can be near: the vertices' distance, with room
    // for interpolating across a triangle (CDLOD cells are about 2 to 4% of their distance).
    float3 path = float3(1.0e4, 2.0, 0.0);
    if (pathNear.y < max(14.0, 0.06 * s + 4.0))
    {
        path = GlobePathAt(normalize(w), pathNear.x);
    }

    float detail = 1.0 - smoothstep(_GlobeGroundParams.y, _GlobeGroundParams.z, s);
    float2 uv0, uv1;
    float t;
    GlobeGroundUV(w, uv0, uv1, t);
    float2 p = uv0 * _GlobeGroundParams.x; // plane metres
    float jitter = 0.0, fine = 0.5, mixK = 0.0;
    if (detail > 0.0)
    {
        jitter = (GlobeTexNoise(p / 3.1).r - 0.5) * 1.4 + (GlobeTexNoise(p / 0.7 + 5.0).g - 0.5) * 0.6;
        fine = GlobeTexNoise(p / 0.35).b;
        mixK = smoothstep(0.32, 0.68, GlobeTexNoise(p / 9.0 + 17.0).a) * (1.0 - smoothstep(150.0, 260.0, s));
    }

    float v1 = GlobeTexNoise(p / 31.0).g, v2 = GlobeTexNoise(p / 150.0 + 2.7).r;
    float3 nat = far;
    if (detail > 0.0)
    {
        float3 wt = GlobeNaturalWeights(h, slope, jitter * detail, broad);
        float grass = saturate(1.0 - wt.x - wt.y - wt.z);
        float3 near = 0.0;
        if (grass > 0.001)
        {
            near += GlobeReadVaried(TEXTURE2D_ARGS(_GlobeGroundGrass, sampler_GlobeGroundGrass), uv0, uv1, t, mixK) * GLOBE_GRASS_TINT * GlobeGrassHue(broad) * grass;
        }

        if (wt.x > 0.001)
        {
            near += GlobeReadVaried(TEXTURE2D_ARGS(_GlobeGroundSand, sampler_GlobeGroundGrass), uv0, uv1, t, mixK) * wt.x;
        }

        if (wt.y > 0.001)
        {
            near += GlobeRead(TEXTURE2D_ARGS(_GlobeGroundRock, sampler_GlobeGroundGrass), uv0 * 0.5, uv1 * 0.5, t) * wt.y;
        }

        near += GLOBE_SNOW * wt.z * GlobeLin1(0.92 + 0.08 * fine);
        if (h < -0.05)
        {
            near = lerp(near, GLOBE_SEABED, saturate(-h / 25.0));
        }

        nat = lerp(far, near, detail);
    }

    nat *= GlobeLin1(0.88 + 0.24 * (0.55 * v1 + 0.45 * v2));

    // The paths and yards: dirt or cobble, with a ragged, worn edge and darker wheel ruts.
    // The edge is crisp close to (a painted line, not a blur) and softens with distance.
    float edge = (fine - 0.5) * 0.35 + jitter * 0.3;
    float soft = 0.08 + s * 0.004;
    float pd = abs(path.x);
    float onPath = 1.0 - smoothstep(path.y - soft, path.y + soft, pd + edge);
    float verge = (1.0 - smoothstep(path.y, path.y + 1.1, pd + edge)) * 0.3;
    float onYard = 1.0 - smoothstep(-soft, soft, yard.x + edge * 2.0);
    float made = max(onPath, onYard);
    float worn = max(verge, made);
    if (worn > 0.001)
    {
        float cob = onPath >= onYard ? path.z : yard.y;
        float3 dirtMean = GlobeMean(TEXTURE2D_ARGS(_GlobeGroundDirt, sampler_GlobeGroundGrass));
        float3 dirt = detail > 0.0 ? lerp(dirtMean, GlobeRead(TEXTURE2D_ARGS(_GlobeGroundDirt, sampler_GlobeGroundGrass), uv0, uv1, t), detail) : dirtMean;
        float3 ground = dirt * GlobeLin1(0.9);
        if (cob > 0.5)
        {
            float3 cobMean = GlobeMean(TEXTURE2D_ARGS(_GlobeGroundCobble, sampler_GlobeGroundGrass));
            ground = detail > 0.0 ? lerp(cobMean, GlobeRead(TEXTURE2D_ARGS(_GlobeGroundCobble, sampler_GlobeGroundGrass), uv0, uv1, t), detail) : cobMean;
        }
        else
        {
            float rut = exp(-pow((pd - 0.95) / 0.28, 2.0));
            ground *= GlobeLin1(1.0 - 0.16 * rut * onPath);
        }

        float shade = GlobeLin1(0.92 + 0.16 * v1);
        ground *= shade;
        nat = lerp(nat, dirt * (GlobeLin1(0.95) * shade), verge * (1.0 - made));
        nat = lerp(nat, ground, made);
    }

    pathOut = path;
    return nat;
}

float3 GlobeGroundAlbedo(float3 w, float s, float h, float slope, float2 pathNear, float2 yard, float broad, float3 far)
{
    float3 path;
    return GlobeGroundAlbedoAndPath(w, s, h, slope, pathNear, yard, broad, far, path);
}

#endif
