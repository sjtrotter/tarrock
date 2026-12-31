// The globe prototype's shared shader code: the lens, the height atlas rule, lighting by
// each vertex's own place, haze. Ported from the reference bench
// (docs/reviews/2026-11-20-canon-council/concepts/globe-lens.html: GLSL_COMMON, GLSL_HEIGHT).
// Globals are set once a frame by GlobeProtoBootstrap (GlobeShaderIds). Vectors named
// "ground" are in the sky's right-handed ground frame (north +Y, longitude 0 on +Z, east +X).
#ifndef TARROCK_GLOBE_COMMON_INCLUDED
#define TARROCK_GLOBE_COMMON_INCLUDED

// URP's main-light shadows (cascades, fade, caster bias), for the near field's shadows.
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"

// Camera frame on the walked globe (ground frame, unit): ground point, right, forward.
float3 _GlobeC;
float3 _GlobeE;
float3 _GlobeN;
// x = R_w (walked radius, m), y = R_v (lens radius, m), z = eye altitude (m), w = LOD height (m)
float4 _GlobeRadii;
// x = haze k (1/m, 0 = off), y = ground cap (m), z = time (s), w = daylight scale (eclipse:
// the sun's and the sky's light, GlobeSkyLight.SunScale)
float4 _GlobeParams;
float3 _GlobeSun;          // ground frame
float3 _GlobeSunView;      // walked view, Unity frame
float3 _GlobeSunTint;      // the sun's colour at high sun (SkyPalette.SunTint)
float _GlobeSunShown;      // the share of the sun's disc showing, 1 - eclipse coverage (GlobeSkyLight.SunShown)
float3 _GlobeHazeColor;    // display colours (sRGB values, like the bench)
// The sky's own colours (display): not greyed by the cloud where the camera stands (GlobeSky.shader,
// and the shaft's wall's light: GlobeCloud.shader).
float3 _GlobeSkyZenithOpen;
float3 _GlobeHazeColorOpen;
float3 _GlobeHazeSunColorOpen;
float3 _GlobeHazeSunColor;
float3 _GlobeAmbDay;
float3 _GlobeAmbNight;     // the starlight floor: what the night sky gives with no moon
// The linear sun's balance (GlobeSkyLight.SunBalance): the sun's linear light is its display
// figure to the 2.2nd power times this, so level ground under the reference sun keeps the
// colour the display palette gave it.
float3 _GlobeSunBalance;
// The moon as a light (GlobeNightLight): xyz = its centre in the ground frame in units of
// R_w, at its distance at this instant (it is near: each place sees it in its own
// direction); w unused.
float4 _GlobeMoonPos;
// Its light at full strength overhead: colour x lit fraction (phase) x its apparent area
// against its area at its mean distance, red and dimmed while it lies in the world's shadow
// (display values; GlobeSkyLight.MoonLight); w unused.
float4 _GlobeMoonLight;
// The eye's adaptation as a display multiplier (GlobeSkyLight.DisplayExposure): the eye's step
// (GlobeEyePass) scales every pixel by it; the shaders read it only to keep the sky's, the
// moon's and the ink's own brightness under it.
float _GlobeExposure;

Texture2D<float4> _GlobeHeight;
float _GlobeNt;

#define GLOBE_RW (_GlobeRadii.x)
#define GLOBE_RV (_GlobeRadii.y)

// THE one handedness flip, mirror of GlobeFrame.ToUnity (C#): right-handed -> Unity.
float3 GlobeToUnity(float3 v) { return float3(v.x, v.y, -v.z); }

float3 GlobeRotK(float3 v, float3 k, float a)
{
    float c = cos(a), s = sin(a);
    return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
}

// A ground-frame direction in the walked view's Unity frame (bench toCam, then the flip).
float3 GlobeToView(float3 v) { return GlobeToUnity(float3(dot(v, _GlobeE), dot(v, _GlobeC), -dot(v, _GlobeN))); }

struct GlobeLensOut
{
    float3 positionWS;   // Unity world (camera-relative walked view)
    float s;             // geodesic distance from the camera's ground point, m
    float3 k;            // ground-frame axis for attached vectors
    float da;            // ... and the angle to turn them by
};

// THE LENS (mirror of GlobeLens.Apply). xh: unit vector of the point on the walked sphere;
// h: its height above that sphere. Keep the geodesic distance s, the bearing from the
// camera's ground point and the height h; redraw on a sphere of radius R_v. Stable drop:
// 2 (R_v + h) sin^2(s / 2R_v).
GlobeLensOut GlobeLens(float3 xh, float h)
{
    GlobeLensOut o;
    float3 D = xh - _GlobeC;
    float aw = 2.0 * asin(min(1.0, 0.5 * length(D)));
    o.s = GLOBE_RW * aw;
    float3 t = D - dot(D, _GlobeC) * _GlobeC;
    float tl = length(t);
    float2 dir = tl > 1e-9 ? float2(dot(t, _GlobeE), dot(t, _GlobeN)) / tl : float2(0.0, 0.0);
    float av = o.s / GLOBE_RV;
    float sh = sin(0.5 * av);
    float H = (GLOBE_RV + h) * sin(av);
    o.positionWS = GlobeToUnity(float3(H * dir.x, h - 2.0 * (GLOBE_RV + h) * sh * sh, -H * dir.y));
    o.k = tl > 1e-9 ? cross(_GlobeC, t) / tl : float3(1.0, 0.0, 0.0);
    o.da = av - aw;
    return o;
}

#include "GlobeWeather.hlsl"

// The picture's transfer (GlobeSkyLight.Gamma): a display value v is linear light v^2.2, and the
// eye's step shows linear c as c^(1/2.2). Lights are added in linear light, as the engine adds
// its own; colours the bench mixed (the haze, the sea's sheen) are still mixed in display values.
float3 GlobeLin(float3 c) { return pow(max(c, 0.0), 2.2); }
float GlobeLin1(float c) { return pow(max(c, 0.0), 2.2); }
float3 GlobeDisp(float3 c) { return pow(max(c, 0.0), 1.0 / 2.2); }

// The near field's shadow (GlobeLightRig): x = the body whose direct light the main light's
// shadow map darkens (0 the sun, 1 the moon), y = ground distance (m) past which nothing casts
// into it, z, w unused. Shadow maps come from URP's main light, aimed by the sky at the camera.
float4 _GlobeShadow;

// The light falling on a surface of normal n (ground frame) at place xh, linear: the sun at its
// own place (bench shade()), the sky's ambient between its up- and down-facing light, and the
// moon, also seen from its own place. Mirror of GlobeSkyLight.LevelLight and GlobeNearLighting
// (each term the display figure to the 2.2nd power). An eclipse dims the sun and the day sky's
// light together (_GlobeParams.w). `direct` is the main light's body's direct term (the part a
// shadow takes away), `rest` everything else (the sky, the other body).
// The clear sky's light terms at place xh for a surface of normal n, linear: the sky's ambient
// (between its up- and down-facing light), the sun's and the moon's light on a face square to them,
// and the way to the moon.
void GlobeLightTerms(float3 n, float3 xh, out float3 amb, out float3 sunL, out float3 moonL, out float3 toMoon)
{
    float se = dot(xh, _GlobeSun);
    float w = _GlobeParams.w;
    float sunI = smoothstep(-0.035, 0.09, se) * w;
    float3 sc = lerp(float3(1.0, 0.46, 0.22), float3(1.0, 0.95, 0.86), smoothstep(0.0, 0.4, se)) * _GlobeSunTint;
    sunL = _GlobeSunBalance * GlobeLin(sc * (sunI * 1.05));
    float up = dot(n, xh) * 0.5 + 0.5;
    float k = smoothstep(-0.21, 0.18, se);
    float3 ambUp = GlobeLin(lerp(_GlobeAmbNight, _GlobeAmbDay * w, k));
    float3 ambDown = GlobeLin(lerp(_GlobeAmbNight * 0.75, _GlobeAmbDay * (w * 0.7), k));
    amb = lerp(ambDown, ambUp, up);
    toMoon = normalize(_GlobeMoonPos.xyz - xh);
    moonL = GlobeLin(_GlobeMoonLight.rgb * smoothstep(-0.03, 0.06, dot(toMoon, xh)));
}

void GlobeLightSplitClear(float3 n, float3 xh, out float3 rest, out float3 direct)
{
    float3 amb, sunL, moonL, toMoon;
    GlobeLightTerms(n, xh, amb, sunL, moonL, toMoon);
    float up = dot(n, xh) * 0.5 + 0.5;
    float3 moonDirect = moonL * max(dot(n, toMoon), 0.0);
    float3 moonSky = moonL * 0.3 * up;
    float3 sun = sunL * max(dot(n, _GlobeSun), 0.0);
    bool moonMain = _GlobeShadow.x > 0.5;
    direct = moonMain ? moonDirect : sun;
    rest = amb + moonSky + (moonMain ? sun : moonDirect);
}

// The same under the weather's cloud (GlobeWeather.hlsl): each body's direct light through the
// cloud toward it, and the sky's light grey and dimmed where the sky is clouded.
void GlobeLightSplit(float3 n, float3 xh, out float3 rest, out float3 direct)
{
    float3 amb, sunL, moonL, toMoon;
    GlobeLightTerms(n, xh, amb, sunL, moonL, toMoon);
    float up = dot(n, xh) * 0.5 + 0.5;
    float se = dot(xh, _GlobeSun);
    float ms = dot(toMoon, xh);
    float3 moonSky = moonL * 0.3 * up;
    float tSun, tMoon, cover, tauIn;
    GlobeWxCloudLight(xh, se, toMoon, ms, max(moonL.r, max(moonL.g, moonL.b)) > 1e-6, tSun, tMoon, cover, tauIn);
    float3 sky = amb + moonSky;
    float3 level = sunL * max(se, 0.0) + moonL * max(ms, 0.0);
    if (cover > 0.0)
    {
        sky = GlobeWxAmbientOf(sky, level, cover, tauIn);
    }

    // Near a hold's clearing, in it or under the cloud round it: its foot shows the open sky through
    // the whole shaft and the shaft's sunlit wall; the rest of the sky is the cloud's underside.
    if (GlobeWxCloudOn() && !GlobeHoldFarDir(xh, _GlobeHoldBoundDir2.x))
    {
        float2 side = GlobeHoldSideways(GlobeWxMapXY(xh), _GlobeWxCloud.x);
        if (side.y > 0.002)
        {
            float3 deck = GlobeWxAmbientOf(amb + moonSky, level, 1.0, tauIn);
            sky = lerp(sky, deck * (1.0 - side.y) + amb * side.x, smoothstep(0.002, 0.02, side.y));
        }
    }

    float3 moonDirect = moonL * max(dot(n, toMoon), 0.0) * tMoon;
    float3 sun = sunL * max(dot(n, _GlobeSun), 0.0) * tSun;
    bool moonMain = _GlobeShadow.x > 0.5;
    direct = moonMain ? moonDirect : sun;
    rest = sky + (moonMain ? sun : moonDirect);
}

float3 GlobeLight(float3 n, float3 xh)
{
    float3 rest, direct;
    GlobeLightSplit(n, xh, rest, direct);
    return rest + direct;
}

// The main light's shadow at a drawn position (1 = lit): URP's cascades, faded out at the
// shadow distance. 1 when the camera draws no shadows (the keywords are off).
half GlobeShadowAt(float3 positionWS)
{
#if defined(_MAIN_LIGHT_SHADOWS) || defined(_MAIN_LIGHT_SHADOWS_CASCADE)
    float4 shadowCoord = TransformWorldToShadowCoord(positionWS);
    return MainLightShadow(shadowCoord, positionWS, half4(1.0, 1.0, 1.0, 1.0), half4(0.0, 0.0, 0.0, 0.0));
#else
    return half(1.0);
#endif
}

// Ground distance (m) from the camera's ground point to the place xh (unit, ground frame).
float GlobeGroundDistance(float3 xh)
{
    return GLOBE_RW * 2.0 * asin(min(1.0, 0.5 * length(xh - _GlobeC)));
}

// A shadow caster's clip position for a drawn point and its drawn normal (URP's directional
// bias and pancaking, ShadowCasterPass.hlsl).
float3 _LightDirection;

float4 GlobeShadowClip(float3 positionWS, float3 normalWS)
{
    return ApplyShadowClamping(TransformWorldToHClip(ApplyShadowBias(positionWS, normalWS, _LightDirection)));
}

// A vertex that draws nothing: every vertex of the triangle at one point outside the clip volume.
float4 GlobeNoClip()
{
    return float4(2.0, 2.0, 2.0, 1.0);
}

// Linear albedo times the linear light.
float3 GlobeShade(float3 alb, float3 n, float3 xh)
{
    return alb * GlobeLight(n, xh);
}

// The sky's own gain under the eye's adaptation: the eye adapts to the ground's light, and
// the sky (the air's light) is let brighten only part as far, so a night sky stays a night
// sky and an eclipsed sky stays dark (GlobeSkyLight.Exposure).
// The exposure the eye would take under the clear sky here (GlobeProtoBootstrap.SetEye): the sky's
// own light follows the day's light, not the eye's adaptation to the light where the camera stands.
float _GlobeSkyGainExposure;

float GlobeSkyGain()
{
    float exposure = _GlobeSkyGainExposure > 0.0 ? _GlobeSkyGainExposure : (_GlobeExposure > 0.0 ? _GlobeExposure : 1.0);
    return pow(exposure, -0.38);
}

// Haze by ground distance only (bench finish()): returns (haze colour, fog amount). The haze
// is the air's own light, the same as the sky's at the horizon, so it takes the sky's gain:
// far land fades into the sky behind it, and darkens with it in an eclipse.
float4 GlobeHaze(float3 positionWS, float s)
{
    float fog = _GlobeParams.x > 0.0 ? 1.0 - exp(-_GlobeParams.x * s) : 0.0;
    float2 hz = positionWS.xz, sz = _GlobeSunView.xz;
    float hl = length(hz), sl = length(sz);
    float t = (hl > 1e-3 && sl > 1e-3) ? max(dot(hz / hl, sz / sl), 0.0) : 0.0;
    float4 haze = float4(lerp(_GlobeHazeColor, _GlobeHazeSunColor, t * t * t) * GlobeSkyGain(), fog);

    // The weather's rain, snow and fog between (GlobeWeather.hlsl), over the haze.
    float4 veil = GlobeWxVeil(positionWS, s);
    if (veil.a > 0.0005)
    {
        // The veil laid over the haze (as the sky lays its veil over the sky's own haze: GlobeSky.shader),
        // so a steam or a rain that hides the land hides the haze beyond it too, and the land behind it
        // takes the same colour as the sky beside it. (Mixed by optical depth, the far haze showed
        // through a steam wall: a far hill stood lighter than the sky round it.)
        float a = 1.0 - (1.0 - haze.a) * (1.0 - veil.a);
        haze.rgb = (haze.rgb * haze.a * (1.0 - veil.a) + veil.rgb * veil.a) / max(a, 1e-4);
        haze.a = a;
    }

    return haze;
}

// The weather's veil seen along view direction d (the walked view's frame), from the veil's table
// (GlobeWeather.hlsl): the rain and snow the ray crosses below the cloud base and the steam it crosses
// below the steam's depth (GLOBE_WX_STEAM_DEPTH), each as far out along the ray's bearing as the ray
// stays under it and along the slant (the path is the ground distance over the cosine of the ray's
// elevation), so far showers stand as shafts up to their cloud and a wall of rain stands as a wall;
// and the fog and humid haze the camera stands in. Rain and steam take the light that reaches them
// (the table's lit share). With the shafts off (_GlobeWxCloud.w 0, a comparison) the rain is read
// along the ground distance and only the camera's own air is drawn, as before round 12.
// The rain carries a fine falling grain (GlobeWxRainGrain). Linear colour and opacity; about twelve
// fetches, three more where the rain near the camera shows a grain.
#define GLOBE_WX_STEAM_DEPTH 60.0

// The rain's grain texture (GlobeWeather.GrainTexture): 256 x 256 white noise, tiling, bilinear, so
// each read is a smooth value noise; made once at start-up.
TEXTURE2D(_GlobeWxGrainTex);
SAMPLER(sampler_GlobeWxGrainTex);
// x 1 with the streaks leaning in the wind (a shear: azimuth + tan(elevation) x the wind across the
// view over the fall speed, held to 1.5), yzw unused.
float4 _GlobeWxGrainParams;

// The rain's grain along a view ray at bearing u (0 to 1 round) and elevation tan tanE, bearing
// (east, north) bEN: fine vertical streaks, two reads of the grain texture drawn as if 300 m off
// (2,048 and 3,328 columns round the bearing: 0.18 and 0.11 degrees; streaks 7 and 4 m long),
// falling at 7 and 5.6 m/s and drifting with the wind across the view. 0 to 1, mean 0.5.
float GlobeWxRainGrain(float u, float tanE, float2 bEN)
{
    const float S0 = 300.0, V = 7.0, L = 7.0;
    float t = _GlobeWxSkySide.w;
    float cross = _GlobeWxDrift.z * bEN.y - _GlobeWxDrift.w * bEN.x;
    float up = tanE * S0;
    // The drift (radians of bearing) and the lean (a shear by elevation; columns by bearing are vertical
    // planes through the eye, so without it they stand straight on the screen).
    float az = cross * t / S0 + (_GlobeWxGrainParams.x > 0.5 ? tanE * clamp(cross / V, -1.5, 1.5) : 0.0);
    float a = u + az * 0.15915494;
    float n1 = SAMPLE_TEXTURE2D_LOD(_GlobeWxGrainTex, sampler_GlobeWxGrainTex, float2(a * 8.0, (up + V * t) / (L * 256.0)), 0.0).r;
    float n2 = SAMPLE_TEXTURE2D_LOD(_GlobeWxGrainTex, sampler_GlobeWxGrainTex, float2(a * 13.0 + 0.37, (up + 0.8 * V * t) / (0.6 * L * 256.0) + 0.53), 0.0).r;
    return 0.6 * n1 + 0.4 * n2;
}

// The sky's veil's table (GlobeWeather: drawn each frame by GlobeCloud.shader's last pass from
// GlobeWxSkyVeilParts): bearing u by sqrt(elevation / 90 degrees), (rain, air, light, the grain's
// contrast), so the sky and the cloud's composite read one fetch, not a dozen. x of _GlobeWxSkyVeilTabOn:
// 1 to read it.
TEXTURE2D(_GlobeWxSkyVeilTab);
SAMPLER(sampler_GlobeWxSkyVeilTab);
float4 _GlobeWxSkyVeilTabOn;

bool GlobeWxSkyVeilOff()
{
    return _GlobeWxNorth.w < 0.5 || (_GlobeWxVeil.w < 0.5 && _GlobeWxRain.y < 0.5 && _GlobeWxSkyLight.w <= 0.0);
}

// The sky's veil along a ray at bearing u (the veil table's: 0 to 1 round) and elevation tan tanE:
// (rain, air: optical depths along the ray; the light on them over the camera's place's; the rain's
// grain's contrast there), before the grain.
float4 GlobeWxSkyVeilParts(float u, float tanE)
{
    bool shafts = _GlobeWxCloud.w > 0.5;
    float eye = _GlobeRadii.z;
    float slant = shafts && tanE > 0.0 ? sqrt(1.0 + tanE * tanE) : 1.0;
    float base = (_GlobeWxCloud.z > 0.5 ? _GlobeWxCloud.x : 2000.0) - 200.0;
    // How far along the ground the ray stays below a height H above the eye (the drawn globe's curve: H = s tanE + s^2 / 2 R_v).
    float Rv = GLOBE_RV;
    float rise = max(base - eye, 1.0);
    float sBase = tanE <= 0.0 ? 30000.0 : 2.0 * rise / (tanE + sqrt(tanE * tanE + 2.0 * rise / Rv));
    float fogRise = max(_GlobeWxRain.z, 1.0);
    float sFog = tanE <= 0.0 ? 30000.0 : 2.0 * fogRise / (tanE + sqrt(tanE * tanE + 2.0 * fogRise / Rv));
    float steamRise = max(GLOBE_WX_STEAM_DEPTH - eye, 1.0);
    float sSteam = tanE <= 0.0 ? 30000.0 : 2.0 * steamRise / (tanE + sqrt(tanE * tanE + 2.0 * steamRise / Rv));
    // The rain's columns, soft: the table read across five bearings (a Gaussian over two of its
    // bearing steps each way) and a little past the base's distance as well, so a far shower is a
    // soft column, not a box with a flat top.
    float4 rainT = 0.0;
    if (_GlobeWxRain.y > 0.5 || shafts)
    {
        float du = 1.0 / max(_GlobeWxFieldSizes.z, 1.0);
        float s0 = min(sBase, 30000.0), s1 = min(1.5 * sBase, 30000.0);
        float v0 = saturate(log(max(s0, 50.0) / 50.0) / log(600.0)), v1 = saturate(log(max(s1, 50.0) / 50.0) / log(600.0));
        [unroll] for (int k = -2; k <= 2; k++)
        {
            float wk = k == 0 ? 0.36 : (abs(k) == 1 ? 0.24 : 0.08);
            float uk = u + k * du;
            rainT += wk * (0.7 * SAMPLE_TEXTURE2D_LOD(_GlobeWxVeilTable, sampler_GlobeWxVeilTable, float2(uk, v0), 0.0)
                + 0.3 * SAMPLE_TEXTURE2D_LOD(_GlobeWxVeilTable, sampler_GlobeWxVeilTable, float2(uk, v1), 0.0));
        }
    }

    // The fog and humid haze the camera stands in, out to where the ray leaves it (linear in that
    // distance: the table's rows would show as rings round the zenith); with the shafts on, the
    // steam along the bearing up to its depth where that is more.
    float air = _GlobeWxSkyLight.w * min(sFog, 30000.0);
    if (shafts && _GlobeWxVeil.w > 0.5)
    {
        float vS = saturate(log(max(min(sSteam, 30000.0), 50.0) / 50.0) / log(600.0));
        air = max(air, SAMPLE_TEXTURE2D_LOD(_GlobeWxVeilTable, sampler_GlobeWxVeilTable, float2(u, vS), 0.0).a * slant);
    }

    float rain = _GlobeWxRain.y > 0.5 ? rainT.r * slant : 0.0;
    // The rain's grain's contrast: from the rain within 2.5 km (none beyond: its share of the rain
    // along the ray) and how much of it there is there (its optical depth, full by 0.8); faded out
    // from 10 to 27 degrees up (the streaks' columns, drawn by bearing, close on the zenith as a
    // zoom-blur); half with the camera itself in rain (the curtain all round it).
    float contrast = 0.0;
    float high = 1.0 - smoothstep(0.18, 0.5, tanE);
    if (_GlobeWxSkySide.z > 0.5 && rain > 0.02 && tanE > 0.0 && high > 0.0)
    {
        float sNear = min(sBase, 2500.0);
        float vN = saturate(log(max(sNear, 50.0) / 50.0) / log(600.0));
        float rNear = SAMPLE_TEXTURE2D_LOD(_GlobeWxVeilTable, sampler_GlobeWxVeilTable, float2(u, vN), 0.0).r;
        float near = saturate(rNear / max(rainT.r, 1e-4));
        contrast = 0.5 * near * saturate(rNear / 0.8) * high * lerp(1.0, 0.5, saturate(_GlobeWxGroundRain.x / 10.0));
    }

    // All of it under the cloud's shade (the ground's veil takes the same: GlobeWxVeil), so the sky
    // seen through a steam or a rain stands the same grey as the land seen through it.
    return float4(rain, air, GlobeWxVeilLit(rainT), contrast);
}

// The sky's veil from its parts p (GlobeWxSkyVeilParts) along bearing u (east, north bEN) and
// elevation tan tanE: the rain's grain laid in (it varies the rain's depth and, more, its light: drops
// catching it, so a curtain in front of a cloud as grey as itself still shows it). Linear colour and opacity.
float4 GlobeWxSkyVeilFinish(float4 p, float u, float tanE, float2 bEN)
{
    float rain = p.x, air = p.y, dim = p.z, grain = 0.0;
    if (p.w > 0.01)
    {
        grain = p.w * (2.0 * GlobeWxRainGrain(u, tanE, bEN) - 1.0);
        rain *= 1.0 + 0.5 * grain;
    }

    float tau = rain + air;
    dim *= 1.0 + grain * saturate(rain / max(tau, 1e-6));
    return float4(GlobeLin(_GlobeWxVeil.rgb) * saturate(dim), 1.0 - exp(-tau));
}

// The sky's veil along view direction d: from the sky veil's table where it is drawn (one fetch), or
// worked out here; with `grain`, the rain's grain laid in (two more fetches where the rain near the
// camera shows one). The sky draws it without the grain: rain near enough to show one stands under
// cloud, and the cloud's composite lays the veil, grain and all, over it (GlobeCloud.shader).
float4 GlobeWxSkyVeil(float3 d, bool grain)
{
    if (GlobeWxSkyVeilOff())
    {
        return 0.0;
    }

    float hl = length(d.xz);
    float tanE = d.y / max(hl, 1e-4);
    float3 bdir = hl > 1e-4 ? normalize(d.x * _GlobeE + d.z * _GlobeN) : _GlobeN;
    float2 bEN = float2(dot(bdir, _GlobeWxEast.xyz), dot(bdir, _GlobeWxNorth.xyz));
    float u = atan2(bEN.x, bEN.y) * 0.15915494 + 0.5;
    float4 p;
    if (_GlobeWxSkyVeilTabOn.x > 0.5)
    {
        float v = sqrt(saturate(atan(max(tanE, 0.0)) * 0.63661977));
        p = SAMPLE_TEXTURE2D_LOD(_GlobeWxSkyVeilTab, sampler_GlobeWxSkyVeilTab, float2(u, v), 0.0);
    }
    else
    {
        p = GlobeWxSkyVeilParts(u, tanE);
    }

    if (p.x + p.y < 0.003)
    {
        return 0.0;
    }

    if (!grain)
    {
        p.w = 0.0;
    }

    return GlobeWxSkyVeilFinish(p, u, tanE, bEN);
}

// A capture's probe (0 in play): 1 draws the veil's own colour where it lies (terrain: its haze's
// colour; sky: the sky veil's), 2 its opacity, as grey, so the two paths can be compared in one frame.
float4 _GlobeWxProbe;

// Haze laid on linear light c, mixed in display values as the bench mixed it (the haze colour
// is a display value; GlobeHaze).
float3 GlobeHazeMix(float3 c, float4 haze)
{
    if (haze.a <= 0.0005)
    {
        return c;
    }

    return GlobeLin(lerp(GlobeDisp(c), haze.rgb, haze.a));
}

// Linear light to the target as it is: the eye's adaptation, the tone curve and the night's
// grade are laid on every pixel afterwards, in one step (GlobeEyePass, GlobeEye.shader).
float3 GlobeOutput(float3 c)
{
    return max(c, 0.0);
}

// A triangular dither of about one step of the camera's colour target (R11G11B10: six bits of
// mantissa in red and green, five in blue), for smooth gradients drawn into it (the sky, the
// glare's veils, the cloud), which would otherwise show the target's steps as bands.
float3 GlobeDitherHdr(float3 c, float2 px)
{
    float n0 = frac(52.9829189 * frac(dot(px, float2(0.06711056, 0.00583715))));
    float n1 = frac(52.9829189 * frac(dot(px + 23.0, float2(0.00583715, 0.06711056))));
    float t = n0 + n1 - 1.0;
    return c * (1.0 + t * float3(1.0 / 64.0, 1.0 / 64.0, 1.0 / 32.0));
}

// The eye step's tone curve (GlobeEye.shader): a shoulder on the brightest display channel past
// this knee, keeping the hue. Mirrored here only to lay a colour on that shows as itself.
#define GLOBE_EYE_KNEE 0.72

// The display colour to draw so that the eye's step shows exactly c (0 to 1): through the
// exposure and the shoulder backwards (the sun's disc, a light the eye cannot take in, is laid
// on at its own colour). The shoulder never quite reaches 1, so c is held under 0.995.
float3 GlobeShownAs(float3 c)
{
    float m = max(c.r, max(c.g, c.b));
    if (m <= 1e-5)
    {
        return 0.0;
    }

    float mt = min(m, 0.995);
    float mi = mt <= GLOBE_EYE_KNEE ? mt : GLOBE_EYE_KNEE - (1.0 - GLOBE_EYE_KNEE) * log(1.0 - (mt - GLOBE_EYE_KNEE) / (1.0 - GLOBE_EYE_KNEE));
    float exposure = _GlobeExposure > 0.0 ? _GlobeExposure : 1.0;
    return c * (mi / m) / exposure;
}

// Logarithmic depth, written per fragment for the walked view (the bench's uLogFC). Clipping
// still uses the ordinary depth; this replaces what the depth test compares, so a ground cap
// of kilometres keeps millimetres of depth near the camera without reversed Z (OpenGL here).
// The depth mode (GlobeDepthMode): GLOBE_HW_DEPTH compiled in = the hardware's own depth, no
// depth written per fragment (reversed float depth: Vulkan, D3D, Metal). Otherwise depth is
// written per fragment: logarithmic everywhere (_GlobeDepthMode.x = 0), or the hardware's own
// value out to _GlobeDepthMode.y metres and logarithmic past it (x = 1, the hybrid, so stock
// materials, which write the hardware's value, sort against the globe's near field);
// z = 1 / log2(far / y).
float _GlobeLogDepthK; // 1 / log2(1 + far)
float4 _GlobeDepthMode;

// The depth value the hardware itself writes at view depth z (_ZBufferParams, either Z direction).
float GlobeHardwareDepth(float z)
{
    return (1.0 / max(z, 1e-4) - _ZBufferParams.w) / _ZBufferParams.z;
}

float GlobeLogDepth(float viewDepth)
{
    float z = max(viewDepth, 0.0);
    if (_GlobeDepthMode.x > 0.5)
    {
        float z0 = _GlobeDepthMode.y;
        if (z < z0)
        {
            return GlobeHardwareDepth(z);
        }

        float d0 = GlobeHardwareDepth(z0);
        float t = saturate(log2(z / z0) * _GlobeDepthMode.z);
#if UNITY_REVERSED_Z
        return d0 * (1.0 - t);
#else
        return d0 + (1.0 - d0) * t;
#endif
    }

    float d = saturate(log2(1.0 + z) * _GlobeLogDepthK);
#if UNITY_REVERSED_Z
    return 1.0 - d;
#else
    return d;
#endif
}

#if defined(GLOBE_HW_DEPTH)
    #define GLOBE_DEPTH_OUT
    #define GLOBE_SET_DEPTH(value)
#else
    #define GLOBE_DEPTH_OUT , out float depth : SV_Depth
    #define GLOBE_SET_DEPTH(value) depth = (value)
#endif

float GlobeHash13(float3 p)
{
    p = frac(p * 0.3183099 + 0.1);
    p *= 17.0;
    return frac(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float GlobeVNoise(float3 x)
{
    float3 i = floor(x), f = frac(x);
    f = f * f * (3.0 - 2.0 * f);
    return lerp(lerp(lerp(GlobeHash13(i), GlobeHash13(i + float3(1, 0, 0)), f.x),
                     lerp(GlobeHash13(i + float3(0, 1, 0)), GlobeHash13(i + float3(1, 1, 0)), f.x), f.y),
                lerp(lerp(GlobeHash13(i + float3(0, 0, 1)), GlobeHash13(i + float3(1, 0, 1)), f.x),
                     lerp(GlobeHash13(i + float3(0, 1, 1)), GlobeHash13(i + float3(1, 1, 1)), f.x), f.y), f.z);
}

// ---- The height atlas: mirror of HeightAtlas.FaceDirection / SampleFace / Sample ----------

float3 GlobeFaceDir(float f, float2 ab)
{
    float2 g = tan(ab * 0.78539816);
    g = lerp(g, sign(ab), step(1.0, abs(ab)));
    float3 d;
    if (f < 0.5) d = float3(1.0, g.x, g.y);
    else if (f < 1.5) d = float3(-1.0, g.x, g.y);
    else if (f < 2.5) d = float3(g.x, 1.0, g.y);
    else if (f < 3.5) d = float3(g.x, -1.0, g.y);
    else if (f < 4.5) d = float3(g.x, g.y, 1.0);
    else d = float3(g.x, g.y, -1.0);
    return normalize(d);
}

float4 GlobeFetchFace(float f, float2 ab)
{
    float2 ij = (ab + 1.0) * 0.5 * (_GlobeNt - 1.0);
    float2 i0 = clamp(floor(ij), float2(0.0, 0.0), float2(_GlobeNt - 2.0, _GlobeNt - 2.0));
    float2 fr = ij - i0;
    int nt = (int)(_GlobeNt + 0.5);
    int fi = (int)(f + 0.5);
    int2 b = int2((fi - (fi / 3) * 3) * nt, (fi / 3) * nt) + (int2)i0;
    float4 a00 = _GlobeHeight.Load(int3(b, 0));
    float4 a10 = _GlobeHeight.Load(int3(b + int2(1, 0), 0));
    float4 a01 = _GlobeHeight.Load(int3(b + int2(0, 1), 0));
    float4 a11 = _GlobeHeight.Load(int3(b + int2(1, 1), 0));
    return lerp(lerp(a00, a10, fr.x), lerp(a01, a11, fr.x), fr.y);
}

float4 GlobeSampleDir(float3 d)
{
    float3 a = abs(d);
    float f;
    float2 g;
    if (a.x >= a.y && a.x >= a.z) { f = d.x > 0.0 ? 0.0 : 1.0; g = d.yz / a.x; }
    else if (a.y >= a.z) { f = d.y > 0.0 ? 2.0 : 3.0; g = d.xz / a.y; }
    else { f = d.z > 0.0 ? 4.0 : 5.0; g = d.xy / a.z; }
    return GlobeFetchFace(f, atan(g) * 1.2732395);
}

// The ground's colour from its height, slope and place (bench TERR_V albedo), linear.
float3 GlobeTerrainAlbedo(float h, float3 n, float3 dir)
{
    float slope = dot(n, dir);
    float vn = GlobeVNoise(dir * GLOBE_RW / 70.0), vn2 = GlobeVNoise(dir * GLOBE_RW / 420.0 + 3.1);
    float3 alb = lerp(float3(0.27, 0.42, 0.16), float3(0.47, 0.55, 0.24), vn * 0.6 + vn2 * 0.4);
    alb = lerp(alb, float3(0.80, 0.72, 0.50), 1.0 - smoothstep(1.6, 3.2, h));
    if (h < -0.02) alb = lerp(float3(0.66, 0.60, 0.43), float3(0.30, 0.33, 0.30), saturate(-h / 25.0));
    alb = lerp(alb, float3(0.52, 0.48, 0.34), smoothstep(190.0, 330.0, h) * (0.6 + 0.4 * vn));
    alb = lerp(alb, float3(0.53, 0.51, 0.47), smoothstep(0.9, 0.72, slope));
    alb = lerp(alb, float3(0.93, 0.94, 0.97), smoothstep(560.0, 700.0, h + 40.0 * vn) * smoothstep(0.7, 0.85, slope));
    return GlobeLin(alb);
}

#endif
