// The weather query's seeded field g, drawn on the GPU into a float texture round the camera
// (GlobeWeatherMaps.DrawField): two layers of plane waves, the very waves, weights and ages
// WeatherQuery.ShapeLayers hands over this frame, each layer carried by the wind at its place (the
// cells' wind, map B) for its age. Texels are laid out by ground distance and bearing from the maps'
// centre (azimuthal equidistant). Waves shorter than three texels are faded out (and the rest
// rescaled to keep g's variance), so the far texture does not alias. The texel's place comes from
// its pixel position, so the picture's orientation never depends on the API's flips.
// Pass 1, the veil's table (GlobeWeather.hlsl GlobeWxVeil): for each bearing from the camera (u)
// and ground distance on a log scale from 50 m to 30 km (v), the optical depth from the camera out
// to there of the query's shaped rain and snow (the extinction rule of the query), of the fog and
// the humid haze, and of the rain weighted by how dark the cloud above it is, summed over 16 steps.
Shader "Hidden/Tarrock/Globe/WxField"
{
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" }
        Pass
        {
            ZTest Always
            ZWrite Off
            Cull Off

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Common.hlsl"

            float4 _GlobeWxWaves[32];   // per wave: k (1/m, ground frame) and phase; layer 0 then layer 1
            float4 _GlobeWxLayers;      // x layer 0's weight, y its age (s), z layer 1's weight, w its age
            float _GlobeWxRadius;       // the walked radius, m
            float4 _GlobeWxFieldExtent; // x half-width (m), y texel (m), z texels a side
            float4 _GlobeWxCentre;
            float4 _GlobeWxEast;        // w: the maps' half-width (m)
            float4 _GlobeWxNorth;
            TEXTURE2D(_GlobeWxMapB);
            SAMPLER(sampler_GlobeWxMapB);

            struct Attributes
            {
                float4 positionOS : POSITION;
                float2 uv : TEXCOORD0;
            };

            float4 Vert(Attributes v) : SV_POSITION
            {
                return float4(v.uv * 2.0 - 1.0, 0.5, 1.0);
            }

            float Frag(float4 pos : SV_POSITION) : SV_Target
            {
                float2 uv = pos.xy / _GlobeWxFieldExtent.z;
                float2 xy = (uv * 2.0 - 1.0) * _GlobeWxFieldExtent.x;
                float s = length(xy);
                float3 c = _GlobeWxCentre.xyz;
                float3 xh = s > 1e-3 ? cos(s / _GlobeWxRadius) * c + sin(s / _GlobeWxRadius) * (xy.x * _GlobeWxEast.xyz + xy.y * _GlobeWxNorth.xyz) / s : c;
                float4 b = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapB, sampler_GlobeWxMapB, 0.5 + xy / (2.0 * _GlobeWxEast.w), 0.0);
                float3 east = normalize(float3(xh.z, 0.0, -xh.x) + float3(1e-6, 0.0, 0.0));
                float3 north = cross(xh, east);
                float3 u3 = b.b * east + b.a * north;
                float3 p = xh * _GlobeWxRadius;
                float texel = _GlobeWxFieldExtent.y;
                float g = 0.0;
                [unroll] for (int k = 0; k < 2; k++)
                {
                    float w = k == 0 ? _GlobeWxLayers.x : _GlobeWxLayers.z;
                    float age = k == 0 ? _GlobeWxLayers.y : _GlobeWxLayers.w;
                    float3 q = p - u3 * age;
                    float sum = 0.0, kept = 0.0;
                    [unroll] for (int i = 0; i < 16; i++)
                    {
                        float4 wv = _GlobeWxWaves[k * 16 + i];
                        float lambda = 6.2831853 / max(length(wv.xyz), 1e-6);
                        float keep = smoothstep(2.0 * texel, 3.0 * texel, lambda);
                        sum += keep * cos(dot(wv.xyz, q) + wv.w);
                        kept += keep * keep;
                    }

                    g += w * sum * rsqrt(max(kept / 16.0, 1e-3));
                }

                return g;
            }
            ENDHLSL
        }

        Pass
        {
            ZTest Always
            ZWrite Off
            Cull Off

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Common.hlsl"

            float4 _GlobeWxCentre;      // w: the near field's half-width (m)
            float4 _GlobeWxEast;        // w: the maps' half-width (m)
            float4 _GlobeWxVeilParams;  // xy the camera's map position (m), z snow's share, w the humid haze at the camera (per km)
            float4 _GlobeWxVeilSize;    // x table size u, y size v
            float4 _GlobeWxCloud;       // x cloud base (m above sea), y cloud top
            float4 _GlobeWxGrainParams; // w the light under cloud over the veil's clear base (GlobeWeather)
            #include "GlobeHold.hlsl"
            TEXTURE2D(_GlobeWxMapA);
            SAMPLER(sampler_GlobeWxMapA);
            TEXTURE2D(_GlobeWxMapB);
            SAMPLER(sampler_GlobeWxMapB);
            TEXTURE2D(_GlobeWxMapC);
            SAMPLER(sampler_GlobeWxMapC);
            TEXTURE2D(_GlobeWxFieldNear);
            SAMPLER(sampler_GlobeWxFieldNear);
            TEXTURE2D(_GlobeWxFieldFar);
            SAMPLER(sampler_GlobeWxFieldFar);

            struct Attributes
            {
                float4 positionOS : POSITION;
                float2 uv : TEXCOORD0;
            };

            float4 Vert(Attributes v) : SV_POSITION
            {
                return float4(v.uv * 2.0 - 1.0, 0.5, 1.0);
            }

            float Phi(float x)
            {
                x = clamp(x, -9.0, 9.0);
                return 0.5 + 0.5 * tanh(clamp(0.7978845608 * (x + 0.044715 * x * x * x), -9.0, 9.0));
            }

            float4 Frag(float4 pos : SV_POSITION) : SV_Target
            {
                float2 uvT = pos.xy / _GlobeWxVeilSize.xy;
                float beta = (uvT.x - 0.5) * 6.2831853;
                float2 dir = float2(sin(beta), cos(beta));
                float sEnd = 50.0 * pow(600.0, uvT.y);
                // Summed on one ladder of distances shared by every row (48 rungs, log-spaced from 50 m
                // to 30 km, the last cut at this row's distance), so neighbouring rows agree.
                float rainTau = 0.0, airTau = 0.0, seen = 0.0, fogTau = 0.0;
                [loop] for (int k = 0; k < 49; k++)
                {
                    float sa = k == 0 ? 0.0 : 50.0 * pow(600.0, (k - 1.0) / 47.0);
                    if (sa >= sEnd)
                    {
                        break;
                    }

                    float sb = min(50.0 * pow(600.0, k / 47.0), sEnd);
                    float ds = sb - sa;
                    float sm = 0.5 * (sa + sb);
                    float2 xy = _GlobeWxVeilParams.xy + dir * sm;
                    float2 uv = 0.5 + xy / (2.0 * _GlobeWxEast.w);
                    float4 a = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapA, sampler_GlobeWxMapA, uv, 0.0);
                    float4 b = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapB, sampler_GlobeWxMapB, uv, 0.0);
                    float4 c = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapC, sampler_GlobeWxMapC, uv, 0.0);
                    float2 q = xy / _GlobeWxCentre.w;
                    float g = max(abs(q.x), abs(q.y)) < 0.98
                        ? SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldNear, sampler_GlobeWxFieldNear, 0.5 + 0.5 * q, 0.0).r
                        : SAMPLE_TEXTURE2D_LOD(_GlobeWxFieldFar, sampler_GlobeWxFieldFar, uv, 0.0).r;
                    // Rain and steam fall below the cloud's base: the holds there (the clearing's foot).
                    GlobeHoldFx hold = GlobeHoldAt(xy, 0.0);
                    float rate = GlobeHoldRain(hold, a.b * max(0.0, g - a.a) / max(c.g, 1e-4));
                    float fall = lerp(0.25 * pow(max(rate, 0.0), 0.63), 1.3 * pow(max(rate, 0.0), 0.7), _GlobeWxVeilParams.z);
                    // The rain's and the steam's shade: the cloud over them (at its base, the clearing's foot).
                    float cover = GlobeHoldCover(hold, Phi((g - a.r) / 0.3));
                    // The light on the rain and steam here: what the cloud over them lets down, and the
                    // open sky and the shaft's wall they see sideways through a hold's clearing (the cloud's
                    // underside the rest: GlobeHoldSideways).
                    // Under the cloud, the light the ground takes there (GlobeWxAmbientOf's: the sun's and the
                    // sky's let through the cloud's in-cloud depth, 0.85 of it), over the veil's clear base.
                    float lit = (1.0 - cover) + cover * 0.85 / (1.0 + 0.1125 * a.g) * _GlobeWxGrainParams.w;
                    float2 side = GlobeHoldSideways(xy, _GlobeWxCloud.x);
                    lit = min(1.0, lit * (1.0 - cover * side.y) + cover * side.x * _GlobeWxSkySide.x);
                    float fogK = 26.08 * GlobeHoldFog(hold, c.a);
                    float dTau = (fall + fogK) * ds * 0.001;
                    // The lit share as seen: each rung's light through what lies in front of it.
                    seen += lit * (1.0 - exp(-dTau)) * exp(-(rainTau + fogTau));
                    rainTau += fall * ds * 0.001;
                    fogTau += fogK * ds * 0.001;
                    // The humid haze only beyond the camera's own (the world's haze already follows
                    // the humidity where the camera stands: GlobeWeather.HazeFactor), and the fog.
                    airTau += (max(b.r - _GlobeWxVeilParams.w, 0.0) + fogK) * ds * 0.001;
                }

                // (rain, air: haze and fog, the rain's and fog's light as seen, fog alone)
                return float4(rainTau, airTau, seen, fogTau);
            }
            ENDHLSL
        }

        // Pass 2: the same field over the whole sphere, on a cube atlas (GlobeWeatherOrbit,
        // GlobeCubeAtlas), carried by the cells' wind, a vector along the ground (_GlobeOrbitWind).
        Pass
        {
            ZTest Always
            ZWrite Off
            Cull Off

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Common.hlsl"
            #include "GlobeCubeAtlas.hlsl"

            float4 _GlobeWxWaves[32];
            float4 _GlobeWxLayers;
            float _GlobeWxRadius;
            float4 _GlobeOrbitAtlas; // x cells' face texels, y their border, z the field's, w its border
            TEXTURE2D(_GlobeOrbitWind);
            SAMPLER(sampler_GlobeOrbitWind);

            struct Attributes
            {
                float4 positionOS : POSITION;
                float2 uv : TEXCOORD0;
            };

            float4 Vert(Attributes v) : SV_POSITION
            {
                return float4(v.uv * 2.0 - 1.0, 0.5, 1.0);
            }

            float Frag(float4 pos : SV_POSITION) : SV_Target
            {
                float3 xh = GlobeCubeAtlasDir(pos.xy, _GlobeOrbitAtlas.z, _GlobeOrbitAtlas.w);
                float3 u3 = SAMPLE_TEXTURE2D_LOD(_GlobeOrbitWind, sampler_GlobeOrbitWind, GlobeCubeAtlasUV(xh, _GlobeOrbitAtlas.x, _GlobeOrbitAtlas.y), 0.0).xyz;
                float3 p = xh * _GlobeWxRadius;
                // A texel's width at a face's centre (the widest a texel is).
                float texel = 2.0 * _GlobeWxRadius / _GlobeOrbitAtlas.z;
                float g = 0.0;
                [unroll] for (int k = 0; k < 2; k++)
                {
                    float w = k == 0 ? _GlobeWxLayers.x : _GlobeWxLayers.z;
                    float age = k == 0 ? _GlobeWxLayers.y : _GlobeWxLayers.w;
                    float3 q = p - u3 * age;
                    float sum = 0.0, kept = 0.0;
                    [unroll] for (int i = 0; i < 16; i++)
                    {
                        float4 wv = _GlobeWxWaves[k * 16 + i];
                        float lambda = 6.2831853 / max(length(wv.xyz), 1e-6);
                        float keep = smoothstep(2.0 * texel, 3.0 * texel, lambda);
                        sum += keep * cos(dot(wv.xyz, q) + wv.w);
                        kept += keep * keep;
                    }

                    g += w * sum * rsqrt(max(kept / 16.0, 1e-3));
                }

                return g;
            }
            ENDHLSL
        }
    }
}
