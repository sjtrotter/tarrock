// Light seen from afar as a point (GlobeFarLight in C#, GlobeFirelight draws it): a flame, a
// lantern or a building's lit windows, once its near form falls under a few pixels, drawn as a
// soft disc of a fixed few pixels whose light is its candela over the distance squared, times
// the haze's transmission, in game units (the buffer holds colour x candela x game units per
// lux x flicker x how lit). The disc keeps the source's light at any distance and any field of
// view; between 3.5 and 2 pixels tall the near card or mask gives way to it. Added onto the
// picture as light, no depth written, depth-tested where the source stands.
Shader "Tarrock/Globe/FarLight"
{
    SubShader
    {
        Tags { "RenderType" = "Transparent" "RenderPipeline" = "UniversalPipeline" "Queue" = "Transparent" }

        Pass
        {
            Name "GlobeFarLight"
            Tags { "LightMode" = "UniversalForward" }
            Cull Off
            ZWrite Off
            ZTest LEqual
            Blend One One

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "GlobeCommon.hlsl"

            // One source (GlobeFirelight.FarPoint): its place (unit) and height above the walked
            // sphere, its light (rgb, candela in game units), and its near form's size (m).
            struct GlobeFarPointData
            {
                float3 up;
                float height;
                float3 light;
                float size;
            };

            StructuredBuffer<GlobeFarPointData> _GlobeFarPoints;

            // x = the disc's radius (pixels), y = the near form drawn whole above this many pixels,
            // z = only the point below this many, w unused (GlobeFarLight).
            float4 _GlobeFarParams;

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 q : TEXCOORD0;      // pixels from the disc's middle
                float3 light : TEXCOORD1;  // the value at the middle
            };

            static const float2 Corners[6] = { float2(-1, -1), float2(1, -1), float2(1, 1), float2(-1, -1), float2(1, 1), float2(-1, 1) };

            Varyings Vert(uint vid : SV_VertexID, uint iid : SV_InstanceID)
            {
                GlobeFarPointData d = _GlobeFarPoints[iid];
                Varyings o;
                GlobeLensOut L = GlobeLens(d.up, d.height);
                float4 clip = TransformWorldToHClip(L.positionWS);
                float dist = length(L.positionWS - _WorldSpaceCameraPos);
                float pixelAngle = 2.0 / (abs(UNITY_MATRIX_P[1][1]) * _ScreenParams.y);
                float weight = 1.0 - smoothstep(_GlobeFarParams.z, _GlobeFarParams.y, d.size / (dist * pixelAngle));
                if (weight <= 0.0 || clip.w <= 0.0)
                {
                    o.positionCS = GlobeNoClip();
                    o.q = 0.0;
                    o.light = 0.0;
                    return o;
                }

                float R = _GlobeFarParams.x;
                float2 corner = Corners[vid];
                clip.xy += corner * R * 2.0 / _ScreenParams.xy * clip.w;
                o.positionCS = clip;
                o.q = corner * R;

                // pi E / (pixel solid angle x the profile's integral, pi R^2 / 2), E = I T / d^2.
                float transmission = 1.0 - GlobeHaze(L.positionWS, L.s).a;
                float footprint = PI * R * R / 2.0;
                o.light = d.light * (weight * PI * transmission / (dist * dist) / (pixelAngle * pixelAngle * footprint));
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                float r2 = dot(i.q, i.q) / (_GlobeFarParams.x * _GlobeFarParams.x);
                return half4(i.light * saturate(1.0 - r2), 0.0);
            }
            ENDHLSL
        }

        // The eye's glare round each source (GlobeGlare): the CIE disability-glare veil, 10 E /
        // theta^2 cd/m^2 past 1 degree, 10 E / theta^3 inside it, flat inside 0.1 degree, drawn
        // out to where it falls under 2% of the adapted level (so by day it is nothing). Its
        // light is pi x game units per lux x the veiling luminance. Veils add. Depth-tested at the
        // source's depth: what stands nearer than the light hides its veil (cheaply, not exactly).
        Pass
        {
            Name "GlobeGlare"
            Tags { "LightMode" = "SRPDefaultUnlit" }
            Cull Off
            ZWrite Off
            ZTest LEqual
            Blend One One

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "GlobeCommon.hlsl"

            struct GlobeFarPointData
            {
                float3 up;
                float height;
                float3 light;
                float size;
            };

            StructuredBuffer<GlobeFarPointData> _GlobeFarPoints;

            // x = the adapted level (the sky's level light as linear game luminance), y = the widest
            // veil (pixels), z = 1 while veils are drawn, w unused.
            float4 _GlobeVeil;

            #define GLOBE_VEIL_SHARE 0.02
            #define GLOBE_VEIL_INNER 0.1
            #define GLOBE_VEIL_MIN_DRAWN 0.2

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 q : TEXCOORD0;        // pixels from the source
                float3 light : TEXCOORD1;    // pi x 10 x the light at the eye (game units)
                float2 scale : TEXCOORD2;    // x = degrees per pixel, y = the veil's radius (pixels)
                float cut : TEXCOORD3;       // where its fade to the rim begins (share of the radius)
            };

            static const float2 Corners[6] = { float2(-1, -1), float2(1, -1), float2(1, 1), float2(-1, -1), float2(1, 1), float2(-1, 1) };

            Varyings Vert(uint vid : SV_VertexID, uint iid : SV_InstanceID)
            {
                GlobeFarPointData d = _GlobeFarPoints[iid];
                Varyings o;
                o.positionCS = GlobeNoClip();
                o.q = 0.0;
                o.light = 0.0;
                o.scale = 0.0;
                o.cut = 0.8;
                GlobeLensOut L = GlobeLens(d.up, d.height);
                float4 clip = TransformWorldToHClip(L.positionWS);
                if (_GlobeVeil.z < 0.5 || clip.w <= 0.0)
                {
                    return o;
                }

                float dist = length(L.positionWS - _WorldSpaceCameraPos);
                float transmission = 1.0 - GlobeHaze(L.positionWS, L.s).a;
                float3 eyeLight = d.light * (transmission / (dist * dist));
                float e = dot(eyeLight, float3(0.2126, 0.7152, 0.0722));

                // Out to where 10 E f(theta) falls under the share of the adapted level (GlobeGlare.RadiusDegrees).
                float q = 10.0 * e / (GLOBE_VEIL_SHARE * _GlobeVeil.x / PI);
                float radiusDeg = q >= 1.0 ? sqrt(q) : pow(q, 1.0 / 3.0);
                if (radiusDeg < GLOBE_VEIL_MIN_DRAWN)
                {
                    return o;
                }

                float pixelDeg = 2.0 / (abs(UNITY_MATRIX_P[1][1]) * _ScreenParams.y) * 57.29578;
                float full = radiusDeg / pixelDeg;
                float R = min(full, _GlobeVeil.y);
                float2 corner = Corners[vid];
                clip.xy += corner * R * 2.0 / _ScreenParams.xy * clip.w;
                o.positionCS = clip;
                o.q = corner * R;
                o.light = eyeLight * (PI * 10.0);
                o.scale = float2(pixelDeg, R);
                o.cut = full > _GlobeVeil.y ? 0.4 : 0.8; // cut short: fade over the outer part
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                float r = length(i.q);
                if (r >= i.scale.y)
                {
                    discard;
                }

                float t = max(r * i.scale.x, GLOBE_VEIL_INNER);
                float f = t >= 1.0 ? 1.0 / (t * t) : 1.0 / (t * t * t);

                // A soft rim where the drawn veil ends (it is under the share there).
                float rim = 1.0 - smoothstep(i.cut, 1.0, r / i.scale.y);
                // Dithered: added into the camera's R11G11B10 target, a smooth fall-off showed its
                // steps as rings.
                return half4(GlobeDitherHdr(i.light * (f * rim), i.positionCS.xy), 0.0);
            }
            ENDHLSL
        }
    }
}