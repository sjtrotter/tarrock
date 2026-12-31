// Rain and snow falling round the camera (GlobePrecipitation in C#). One fixed mesh of quads; each
// quad is a drop (or a flake) placed by its own hash in a box fixed to the ground round the camera,
// falling at its own speed, carried by the wind, and wrapped in the box so the fall never runs out.
// Rain is a thin streak along its motion (about a frame's travel), at least a pixel wide with its
// opacity spread to keep its weight; snow a soft round flake that flutters. Near the camera the
// lens's bend is negligible (under a millimetre at 20 m), so the drops are placed in the walked
// view's own frame. Lit by the light under the cloud; blended over the scene, no depth written.
Shader "Tarrock/Globe/Precip"
{
    SubShader
    {
        Tags { "RenderType" = "Transparent" "RenderPipeline" = "UniversalPipeline" "Queue" = "Transparent+10" }

        Pass
        {
            Name "GlobePrecip"
            Tags { "LightMode" = "UniversalForward" }
            Cull Off
            ZWrite Off
            ZTest LEqual
            Blend SrcAlpha OneMinusSrcAlpha

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "GlobeCommon.hlsl"

            float4 _PrecipParams; // x share of rain drops shown, y share of flakes shown, z snow's share, w box width (m)
            float4 _PrecipMotion; // x box offset east (m), y rain's fall (m), z box offset north (m), w snow's fall (m)
            float4 _PrecipWind;   // x wind east, y wind north (m/s), z turbulence, w box height (m)
            float4 _PrecipEast;   // xyz the ground's east in the view's axes
            float4 _PrecipNorth;  // xyz the ground's north in the view's axes
            float4 _PrecipLight;  // rgb the light on the drops (linear)

            struct Attributes
            {
                float3 positionOS : POSITION;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                float4 colour : TEXCOORD1; // rgb linear, a opacity
                float snow : TEXCOORD2;
            };

            float Hash(float i, float k)
            {
                return GlobeHash13(float3(i * 0.0137 + k * 1.31, i * 0.0071 - k * 0.37, k * 2.9 + 0.5));
            }

            Varyings Vert(Attributes v)
            {
                Varyings o;
                float id = v.positionOS.x;
                float corner = v.positionOS.y;
                float h1 = Hash(id, 1.0), h2 = Hash(id, 2.0), h3 = Hash(id, 3.0), h4 = Hash(id, 4.0), h5 = Hash(id, 5.0);
                bool isSnow = h4 < _PrecipParams.z;
                float shown = isSnow ? _PrecipParams.y : _PrecipParams.x;
                o.uv = float2(corner == 1.0 || corner == 2.0 ? 1.0 : 0.0, corner >= 2.0 ? 1.0 : 0.0);
                o.snow = isSnow ? 1.0 : 0.0;
                o.colour = 0.0;
                if (h5 >= shown)
                {
                    o.positionCS = GlobeNoClip();
                    return o;
                }

                float B = _PrecipParams.w, H = _PrecipWind.w;
                // A whole number of eighths of the base fall (7 m/s rain, 1 m/s snow): the C# wraps the
                // fall at eight box heights, which then moves every drop by whole boxes.
                float eighths = isSnow ? floor(6.0 + 5.0 * h3) : floor(7.0 + 3.0 * h3);
                float speed = (isSnow ? 1.0 : 7.0) * eighths / 8.0;
                float fall = (isSnow ? _PrecipMotion.w : _PrecipMotion.y) * eighths / 8.0;
                float t = _GlobeWindParams.x;
                float2 en = float2(h1, h2) * B + _PrecipMotion.xz;
                if (isSnow)
                {
                    // Flakes flutter and drift a little apart from the mean wind.
                    en += 0.35 * float2(sin(t * (0.9 + h1) + h2 * 6.28), cos(t * (0.7 + h2) + h1 * 6.28));
                }

                en = (frac(en / B) - 0.5) * B;
                float y = frac(h3 * 7.31 - fall / H) * H + _GlobeRadii.z - 0.35 * H;
                float3 p = en.x * _PrecipEast.xyz + en.y * _PrecipNorth.xyz + float3(0.0, y, 0.0);
                float2 wind = _PrecipWind.xy;
                float3 vel = wind.x * _PrecipEast.xyz + wind.y * _PrecipNorth.xyz - float3(0.0, speed, 0.0);
                float3 toCam = _WorldSpaceCameraPos - p;
                float dist = length(toCam);
                float metresPerPixel = 2.0 * dist / (abs(UNITY_MATRIX_P[1][1]) * _ScreenParams.y);
                float fade = smoothstep(0.5 * B, 0.36 * B, length(en)) * smoothstep(0.6, 1.4, dist);
                if (fade <= 0.0)
                {
                    o.positionCS = GlobeNoClip();
                    return o;
                }
                float3 along, side;
                float halfLen, halfWidth, opacity;
                if (isSnow)
                {
                    along = normalize(cross(toCam, float3(1.0, 0.0, 0.0)) + 1e-5);
                    side = normalize(cross(toCam, along));
                    float size = 0.012 + 0.01 * h2;
                    halfLen = max(size, 1.2 * metresPerPixel);
                    halfWidth = halfLen;
                    opacity = 0.9 * saturate(size / halfLen) * saturate(size / halfLen);
                }
                else
                {
                    along = normalize(vel);
                    side = normalize(cross(toCam, along));
                    // A drop's streak over about a tenth of a second (what the eye smears it into), a
                    // little wider than the drop; at least a pixel wide, its opacity spread to keep its weight.
                    halfLen = 0.5 * length(vel) * 0.1;
                    float width = 0.003;
                    halfWidth = max(width, 0.6 * metresPerPixel);
                    opacity = 0.4 * sqrt(saturate(width / halfWidth));
                }

                float2 q = o.uv * 2.0 - 1.0;
                float3 pos = p + along * (q.y * halfLen) + side * (q.x * halfWidth);
                o.positionCS = TransformWorldToHClip(pos);
                float3 light = _PrecipLight.rgb * (isSnow ? 0.9 : 1.1);
                o.colour = float4(light, opacity * fade);
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                float2 q = i.uv * 2.0 - 1.0;
                float shape = i.snow > 0.5 ? saturate(1.0 - dot(q, q)) : saturate(1.0 - abs(q.x)) * saturate(1.0 - q.y * q.y);
                return half4(i.colour.rgb, i.colour.a * shape);
            }
            ENDHLSL
        }
    }
}
