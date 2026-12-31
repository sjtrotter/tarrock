// The office holds on the weather, for every shader that reads the weather maps (GlobeWeather.hlsl,
// GlobeWxField.shader's veil pass): the GPU's copy of WeatherHoldSet.Effect.
#ifndef GLOBE_HOLD_INCLUDED
#define GLOBE_HOLD_INCLUDED

// Per zone, widest first (GlobeWeather.SetHoldGlobals): its centre on the maps' plane (xy, m), reach and
// edge (m); its hold's strength, whether it clears the sky, the precipitation's scale (-1: the model's)
// and the fog held (-1: the model's); whether it dries the ground, the clearing's widening with height
// above the cloud's base (tan of its half-angle from the vertical; the base is the clearing's foot),
// the precipitation held at a rate (mm/h; -1: none); a ring's inner radius and inner edge (0: none).
// The maps carry the model's fields; every read lays these over them.
float4 _GlobeHoldZones[4];
float4 _GlobeHoldFx[4];
float4 _GlobeHoldFx2[4];
float4 _GlobeHoldRing[4];
float _GlobeHoldCount;
// x the open sky's light over the light the camera's place gives a grey surface (GlobeWeather
// VeilLight), y 1 with the sideways skylight on, z 1 with the rain's grain on, w the rain's clock (s).
float4 _GlobeWxSkySide;
// The first clearing's shaft (GlobeWeather.UpdateShaft): x its wall's radiance over the open sky's, y its
// foot's reach (m), z the table's step (m), w the table's length (0: no shaft); and the open sky's
// share through the whole shaft at the table's radii from the foot's rim outward.
float4 _GlobeHoldShaft;
float4 _GlobeHoldSkyTab[12];
// The shaft's inner face's light (GlobeWeather.UpdateShaft), as multiples of the open sky's mean
// radiance: x the sun's term per unit cosine on a face (a E_sun / E_sky), y the even term (the sky's
// first light and the inter-reflected light, a (E_sky A_top / A_wall + E_ir) / E_sky); z the face's
// tilt from the vertical (tan of the clearing's half-angle: the face leans back), w 1 while drawn.
float4 _GlobeHoldWall;
// The face's form (GlobeCloud.shader): x the gain of the local facing about the smooth face's (0: flat, and the
// gradient not read), y an offset of the facing that holds its mean on the face at the smooth face's.
float4 _GlobeHoldWallForm;
// Where the holds reach at all (GlobeWeather.SetHoldGlobals): xy a centre on the maps' plane (m), z the
// radius past which no hold changes the weather (its widest zone's reach and edge, widened at the
// clearing's slope through the cloud's depth), w the radius past which the open sky seen sideways is
// nothing; z < 0: no bound (more than one hold). Past it every read takes the model's as it is.
float4 _GlobeHoldBound;

bool GlobeHoldFar(float2 xy, float radius)
{
    return _GlobeHoldBound.z >= 0.0 && length(xy - _GlobeHoldBound.xy) > radius;
}

// The same reach on the globe, before a place's map position is worked out: xyz the hold's centre
// (unit, planet frame), w the cosine of its reach's angle (z of _GlobeHoldBound); and the open sky's
// (w of _GlobeHoldBound) in _GlobeHoldBoundDir2.x. No hold: w > 1 (every place is far).
float4 _GlobeHoldBoundDir;
float4 _GlobeHoldBoundDir2;

bool GlobeHoldFarDir(float3 xh, float cosReach)
{
    return dot(xh, _GlobeHoldBoundDir.xyz) < cosReach;
}

struct GlobeHoldFx
{
    float cloudA;           // cover x cloudA (optical depth and water with it)
    float rainA, rainB;     // precipitation x rainA + rainB (mm/h)
    float fogA, fogB;       // fog x fogA + fogB
};

float GlobeHoldBlend(float d, float reach, float edge)
{
    float x = saturate((d - reach) / max(edge, 1e-3));
    return 1.0 - x * x * (3.0 - 2.0 * x);
}

// A ring's inner blend: 0 inside its inner radius, 1 past its inner edge (1 for a zone with no ring).
float GlobeHoldInner(float d, float4 ring)
{
    if (ring.x <= 0.0)
    {
        return 1.0;
    }

    float x = saturate((d - ring.x) / max(ring.y, 1e-3));
    return x * x * (3.0 - 2.0 * x);
}

// The holds at map point xy, the cloud's fields taken at `aboveBase` metres above the cloud's base (a
// clearing that opens upward is wider there; at and below the base it is the zone's reach).
GlobeHoldFx GlobeHoldAt(float2 xy, float aboveBase)
{
    GlobeHoldFx r;
    r.cloudA = 1.0; r.rainA = 1.0; r.rainB = 0.0; r.fogA = 1.0; r.fogB = 0.0;
    int n = GlobeHoldFar(xy, _GlobeHoldBound.z) ? 0 : (int)_GlobeHoldCount;
    for (int i = 0; i < n; i++)
    {
        float4 zn = _GlobeHoldZones[i];
        float4 fx = _GlobeHoldFx[i];
        float4 fx2 = _GlobeHoldFx2[i];
        float d = length(xy - zn.xy);
        float inner = GlobeHoldInner(d, _GlobeHoldRing[i]);
        float w = fx.x * GlobeHoldBlend(d, zn.z, zn.w) * inner;
        if (fx.y > 0.5)
        {
            r.cloudA *= 1.0 - fx.x * GlobeHoldBlend(d, zn.z + max(aboveBase, 0.0) * fx2.y, zn.w) * inner;
        }

        if (fx2.z >= 0.0)
        {
            r.rainA *= 1.0 - w;
            r.rainB = r.rainB * (1.0 - w) + fx2.z * w;
        }

        if (fx.z >= 0.0)
        {
            float k = 1.0 + (fx.z - 1.0) * w;
            r.rainA *= k;
            r.rainB *= k;
        }

        if (fx.w >= 0.0)
        {
            r.fogA *= 1.0 - w;
            r.fogB = r.fogB * (1.0 - w) + fx.w * w;
        }
    }

    return r;
}

float GlobeHoldCover(GlobeHoldFx h, float cover) { return saturate(cover * h.cloudA); }
float GlobeHoldRain(GlobeHoldFx h, float rate) { return max(0.0, rate * h.rainA + h.rainB); }
float GlobeHoldFog(GlobeHoldFx h, float fog) { return saturate(fog * h.fogA + h.fogB); }

// The share of the cloud slab (base to top, m above sea) that the holds leave standing along a
// body's ray: the ray reaches map point xy + perMetre x (height above sea); six heights f^2 up the slab,
// each weighted by its span (2 f df), its clearing taken at that height above the base. 1 with no holds.
float GlobeHoldStandingAlong(float2 xy, float2 perMetre, float base, float top)
{
    if (_GlobeHoldCount < 0.5 || GlobeHoldFar(xy, _GlobeHoldBound.z + length(perMetre) * top))
    {
        return 1.0;
    }

    float thick = max(top - base, 1.0);
    float k = 0.0;
    [unroll] for (int i = 0; i < 6; i++)
    {
        float f = (i + 0.5) / 6.0;
        float above = f * f * thick;
        k += 2.0 * f / 6.0 * GlobeHoldAt(xy + perMetre * (base + above), above).cloudA;
    }

    return k;
}

// The view factor from a level place to a round opening of radius R at height h above it, its axis r
// away along the ground (WeatherMath.DiskViewFactor): the share of the sky's hemisphere, cosine-weighted.
float GlobeHoldViewFactor(float r, float R, float h)
{
    float a = r * r + h * h;
    float den = sqrt(max((a + R * R) * (a + R * R) - 4.0 * R * R * r * r, 1e-6));
    return saturate(0.5 * (1.0 - (a - R * R) / den));
}

// What a level place at map point xy sees through the holds' first clearing (its foot, the zone's reach
// at the cloud's base, `baseAbove` m over the place; the clearing's whole shaft above it): x the light
// it takes through the foot as a share of the open sky's on level ground (the open sky through both
// foot and top, and the shaft's wall in the rest of the foot at its radiance: HoldShaftLight.Sideways),
// y the foot's share of its sky (the rest is the cloud's underside); both times the hold's strength.
// (0, 0) with it off or out of reach.
float2 GlobeHoldSideways(float2 xy, float baseAbove)
{
    if (_GlobeWxSkySide.y < 0.5 || _GlobeHoldCount < 0.5 || GlobeHoldFar(xy, _GlobeHoldBound.w))
    {
        return 0.0;
    }

    int n = (int)_GlobeHoldCount;
    for (int i = 0; i < n; i++)
    {
        float4 zn = _GlobeHoldZones[i];
        float4 fx = _GlobeHoldFx[i];
        if (fx.y > 0.5)
        {
            float d = length(xy - zn.xy);
            float foot = GlobeHoldViewFactor(d, zn.z, max(baseAbove, 10.0));
            float seen = foot;
            if (_GlobeHoldShaft.w > 1.5)
            {
                float x = clamp((d - _GlobeHoldShaft.y) / _GlobeHoldShaft.z, 0.0, _GlobeHoldShaft.w - 1.001);
                int k = (int)x;
                float a = _GlobeHoldSkyTab[k >> 2][k & 3], b = _GlobeHoldSkyTab[(k + 1) >> 2][(k + 1) & 3];
                float sky = min(lerp(a, b, x - k), foot);
                seen = sky + _GlobeHoldShaft.x * (foot - sky);
            }

            return fx.x * float2(seen, foot);
        }
    }

    return 0.0;
}

// The first clearing's wall shell at map point xy, `aboveBase` m above the cloud's base: how far this
// point of cloud is the shaft's inner face, and
// the face's inward normal there (east, north, up). (1 at the face, to 0 nine hundred metres into the
// cloud: the march's steps are a few hundred metres.) 0 with no shaft drawn or out of reach.
float GlobeHoldWallShell(float2 xy, float aboveBase, out float3 normalENU)
{
    normalENU = float3(0.0, 0.0, 1.0);
    if (_GlobeHoldWall.w < 0.5 || _GlobeHoldCount < 0.5 || GlobeHoldFar(xy, _GlobeHoldBound.z))
    {
        return 0.0;
    }

    int n = (int)_GlobeHoldCount;
    for (int i = 0; i < n; i++)
    {
        float4 zn = _GlobeHoldZones[i];
        float4 fx = _GlobeHoldFx[i];
        if (fx.y > 0.5)
        {
            float2 r = xy - zn.xy;
            float d = length(r);
            float face = zn.z + max(aboveBase, 0.0) * _GlobeHoldWall.z;
            float into = d - face;
            float2 rh = r / max(d, 1e-3);
            // The face leans back at its half-angle: its inward normal tilts up by the same angle from level.
            float c = rsqrt(1.0 + _GlobeHoldWall.z * _GlobeHoldWall.z), sn = _GlobeHoldWall.z * c;
            normalENU = float3(-rh * c, sn);
            return fx.x * saturate(1.0 - into / 900.0) * step(-zn.w, into);
        }
    }

    return 0.0;
}


// The holds' drying of the ground at map point xy: the factor on its wetness and lying snow.
float GlobeHoldDry(float2 xy)
{
    float k = 1.0;
    int n = GlobeHoldFar(xy, _GlobeHoldBound.z) ? 0 : (int)_GlobeHoldCount;
    for (int i = 0; i < n; i++)
    {
        float4 zn = _GlobeHoldZones[i];
        float d = length(xy - zn.xy);
        k *= 1.0 - _GlobeHoldFx2[i].x * _GlobeHoldFx[i].x * GlobeHoldBlend(d, zn.z, zn.w) * GlobeHoldInner(d, _GlobeHoldRing[i]);
    }

    return k;
}

#endif
