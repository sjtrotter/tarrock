// Firelight on the lens shaders (GlobeFirelight in C#): the nearest lit flames are URP point
// lights stood on the globe like any stock object, read here per fragment through URP's own
// clustered light loop (the PC renderer is Forward+), so a lens-shaded surface and an ordinary
// URP Lit one take the same lights. Lights are linear; the eye's step exposes them with the rest.
// Also the lit rule for what glows (windows, coals, lantern panes): mirror of GlobeFire.Lit (C#).
#ifndef TARROCK_GLOBE_FIRE_INCLUDED
#define TARROCK_GLOBE_FIRE_INCLUDED

#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/RealtimeLights.hlsl"

// x = the view depth (m) within which surfaces take the point lights, y = 1 while any point light
// is on, z = the largest seeded delay (days), w = the sine of the sun's altitude that ends the day
// (SkyDefinition.DayMinAltitude).
float4 _GlobeFire;
// How the sun's direction (ground frame) moves, per day: the lit rule reads the sun a light's
// delay ago as _GlobeSun - _GlobeSunRate * delay.
float3 _GlobeSunRate;
// Emission (linear, before the eye), per kind of glow: x windows, y lantern panes, z coals:
// rgb = colour times radiance (GlobeFirelight), one float4 each.
float4 _GlobeGlowWindow;
float4 _GlobeGlowLantern;
float4 _GlobeGlowCoals;
// The game's time for flicker (seconds).
float _GlobeFireTime;

// Whether a light at place xh (unit, ground frame) with seed u (0 to 1) burns: the sun's centre,
// as it stood the light's delay ago (u times the largest delay), below the day's limit. A short
// ramp (a twentieth of a degree of the sun) so it catches rather than snaps.
float GlobeFireLit(float3 xh, float u)
{
    float3 sun = normalize(_GlobeSun - _GlobeSunRate * (u * _GlobeFire.z));
    float s = dot(xh, sun);
    return smoothstep(_GlobeFire.w + 0.00087, _GlobeFire.w - 0.00087, s);
}

// The flicker of a light of seed u at time t: about +-15%, smooth (mirror of GlobeFire.Flicker).
float GlobeFireFlicker(float u, float t)
{
    float p = u * 6.2831853;
    float n = 0.5 * sin(6.2831853 * 1.31 * t + p * 7.0)
            + 0.3 * sin(6.2831853 * 2.93 * t + p * 13.0)
            + 0.2 * sin(6.2831853 * 6.07 * t + p * 29.0);
    return 1.0 + 0.15 * n;
}

// The URP point lights' light on a drawn point (Unity world) of drawn normal nWS, linear.
float3 GlobeFireLights(float3 positionWS, float3 nWS, float4 positionCS, float viewDepth)
{
    float3 sum = 0.0;
#if USE_CLUSTER_LIGHT_LOOP
    if (_GlobeFire.y > 0.5 && viewDepth < _GlobeFire.x)
    {
        InputData inputData = (InputData)0;
        inputData.positionWS = positionWS;
        inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(positionCS);
        uint count = GetAdditionalLightsCount();
        LIGHT_LOOP_BEGIN(count)
            Light light = GetAdditionalLight(lightIndex, positionWS);
            sum += light.color * (light.distanceAttenuation * saturate(dot(nWS, light.direction)));
        LIGHT_LOOP_END
    }
#endif
    return sum;
}

#endif
