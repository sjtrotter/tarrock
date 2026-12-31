// The flames of the settlements' fires through the lens (GlobeFirelight): one instanced draw of
// the pack's Flame mesh (three crossed cards, origin at its base) for every burning flame in
// view, added onto the picture as light (additive, both faces, no depth written, no shadow).
// Each instance is stood at its flame point like any lens-drawn model. The card's brightness is
// the flame's luminance, set on the CPU so the cards' light adds up to the flame's intensity in
// candela (GlobeFire), its colour the black body's (GlobeBlackBody); the texture gives only its
// shape, and the haze's transmission dims it. Far off, as the card falls from 3.5 to 2 pixels
// tall, it gives way to a point of the same light (GlobeFarLight.shader), so a flame stays a
// point of light out to where settlements are drawn.
Shader "Tarrock/Globe/Flame"
{
    Properties
    {
        _BaseMap ("Flame (RGBA, straight alpha)", 2D) = "white" {}
    }

    SubShader
    {
        Tags { "RenderType" = "Transparent" "RenderPipeline" = "UniversalPipeline" "Queue" = "Transparent" }

        Pass
        {
            Name "GlobeFlame"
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
            #include "GlobeMeshCommon.hlsl"

            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST;
            CBUFFER_END

            // One flame (GlobeFlameInstance in C#): its place (unit up) and the height of its base
            // above the walked sphere, the way it faces and its size, its light (linear rgb,
            // before the eye: colour x radiance x flicker x how lit) and how far it wanders (m).
            struct GlobeFlameData
            {
                float3 up;
                float baseHeight;
                float3 forward;
                float scale;
                float3 light;
                float wander;
            };

            StructuredBuffer<GlobeFlameData> _GlobeFlames;

            // x unused, y = card height (m) at scale 1
            float4 _GlobeFlameParams;

            struct Attributes
            {
                float3 positionOS : POSITION;
                float2 uv : TEXCOORD0;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                float3 light : TEXCOORD1;
            };

            Varyings Vert(Attributes v, uint iid : SV_InstanceID)
            {
                GlobeFlameData d = _GlobeFlames[iid];
                Varyings o;

                // How far away it is drawn, and how many metres a pixel spans there.
                float3 xh0;
                float h0;
                GlobeStand(float3(0.0, 0.5 * _GlobeFlameParams.y * d.scale, 0.0), d.up, d.forward, d.baseHeight, xh0, h0);
                GlobeLensOut c = GlobeLens(xh0, h0);
                float dist = length(c.positionWS - _WorldSpaceCameraPos);
                float metresPerPixel = 2.0 * dist / (abs(UNITY_MATRIX_P[1][1]) * _ScreenParams.y);
                float tall = _GlobeFlameParams.y * d.scale;
                float cardWeight = smoothstep(_GlobeFarParams.z, _GlobeFarParams.y, tall / metresPerPixel);

                // A little wander of the whole flame, then stand it and bend it.
                float3 local = v.positionOS * d.scale + float3(0.0, d.wander, 0.0);

                // The wind lays the flame over (GlobeWeather): it leans as the wind outruns its own
                // rise (about 2.5 m/s), more toward its tip, and licks faster in a stronger wind.
                if (_GlobeWindParams.y > 0.5 && _GlobeWxNorth.w > 0.5)
                {
                    float3 W = GlobeWxWindAt(d.up);
                    float3 Rt = cross(d.forward, d.up);
                    float2 w = float2(dot(W, Rt), dot(W, d.forward));
                    float U = length(w);
                    if (U > 0.05)
                    {
                        float lean = 1.6 * U / (U + 2.5);
                        float tall = max(_GlobeFlameParams.y * d.scale, 0.05);
                        float yy = saturate(local.y / tall);
                        float lick = 1.0 + 0.25 * saturate(U / 6.0) * sin(_GlobeWindParams.x * (9.0 + U) + d.wander * 400.0);
                        local.xz += (w / U) * (lean * yy * local.y * lick);
                    }
                }
                float3 xh;
                float h;
                GlobeStand(local, d.up, d.forward, d.baseHeight, xh, h);
                GlobeLensOut L = GlobeLens(xh, h);
                o.positionCS = TransformWorldToHClip(L.positionWS);
                o.uv = TRANSFORM_TEX(v.uv, _BaseMap);

                float4 haze = GlobeHaze(L.positionWS, L.s);
                o.light = d.light * ((1.0 - haze.a) * cardWeight);
                if (cardWeight <= 0.0)
                {
                    o.positionCS = GlobeNoClip();
                }
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                float4 t = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv);
                float shape = dot(t.rgb, float3(0.2126, 0.7152, 0.0722)) * t.a;
                return half4(i.light * shape, 0.0);
            }
            ENDHLSL
        }
    }
}
