// The eye's step (GlobeEyePass): the one post-process step every pixel of the globe's cameras
// passes through, after the scene is drawn in linear light and before URP's own post-processing.
// In order: the eye's adaptation (an exposure from the sky's light, GlobeSkyLight, never measured
// from the screen), the picture's transfer to display values (a 2.2 power, GlobeSkyLight.Gamma),
// a shoulder on the brightest channel that keeps the hue (pale ground under a high sun rolls off
// towards its own colour instead of clipping channel by channel; below the knee nothing
// changes), and the night's grade (desaturated, cooled and flattened as vision goes from cones to
// rods: GlobeNightGrade). The grade is keyed on each pixel's own luminance in cd/m2 (its light in
// lux, through the game's units per lux) across the mesopic range, 0.005 to 5 cd/m2: moonlit
// ground (a few thousandths of a cd/m2) is nearly colourless, a campfire's lit ground (about one)
// is in colour, in the same frame. Light far past white bleaches towards white. A triangular
// dither of one display step hides 8-bit banding in smooth gradients (the sky). Written back as
// linear light whose sRGB encoding is the display value, so the camera's target shows exactly it.
Shader "Hidden/Tarrock/Globe/Eye"
{
    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" }
        ZWrite Off
        ZTest Always
        Cull Off
        Blend Off

        Pass
        {
            Name "GlobeEye"

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.core/Runtime/Utilities/Blit.hlsl"

            // x = exposure (linear), y = the grade on (1) or off (0, the orrery), z = cd/m2 per unit
            // of linear luminance (1 / (the game's units per lux x pi)), w unused.
            float4 _GlobeEye;

            #define GLOBE_EYE_KNEE 0.72
            #define GLOBE_NIGHT_TINT float3(0.86, 0.95, 1.16)
            // Rod vision at its fullest: nearly colourless, cooled, flatter.
            #define GLOBE_NIGHT_DESATURATE 0.85
            #define GLOBE_NIGHT_FLATTEN 0.85
            // The mesopic range (GlobeNightGrade), log10 cd/m2.
            #define GLOBE_MESOPIC float2(-2.30103, 0.69897)
            // Light far past white bleaches: past 3 times white (in display values, before the
            // shoulder) its colour gives way towards white, most of the way by 24 times, as an eye
            // or film saturates in all three colours at once: a flame's core shows white-yellow,
            // its edge orange. Nothing the sky lights comes near (the sun's disc is laid on at
            // under twice white).
            #define GLOBE_BLEACH float2(3.0, 24.0)
            #define GLOBE_BLEACH_MOST 0.85

            float3 SrgbToLinear(float3 c)
            {
                float3 lo = c / 12.92;
                float3 hi = pow((c + 0.055) / 1.055, 2.4);
                return float3(c.x <= 0.04045 ? lo.x : hi.x, c.y <= 0.04045 ? lo.y : hi.y, c.z <= 0.04045 ? lo.z : hi.z);
            }

            half4 Frag(Varyings input) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(input);
                float3 c = max(SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_PointClamp, input.texcoord, 0).rgb, 0.0);
                float luminance = dot(c, float3(0.2126, 0.7152, 0.0722)) * _GlobeEye.z;

                // The eye's adaptation, then display values.
                float3 d = pow(c * _GlobeEye.x, 1.0 / 2.2);

                // The shoulder on the brightest channel, keeping the hue.
                float m = max(d.r, max(d.g, d.b));
                if (m > GLOBE_EYE_KNEE)
                {
                    float mm = GLOBE_EYE_KNEE + (1.0 - GLOBE_EYE_KNEE) * (1.0 - exp(-(m - GLOBE_EYE_KNEE) / (1.0 - GLOBE_EYE_KNEE)));
                    d *= mm / m;
                    float bleach = GLOBE_BLEACH_MOST * smoothstep(log2(GLOBE_BLEACH.x), log2(GLOBE_BLEACH.y), log2(m));
                    d = lerp(d, mm.xxx, bleach);
                }

                // The night's grade by the pixel's own luminance through the mesopic range.
                float w = _GlobeEye.y * (1.0 - smoothstep(GLOBE_MESOPIC.x, GLOBE_MESOPIC.y, log10(max(luminance, 1e-9))));
                if (w > 0.0)
                {
                    float lum = dot(d, float3(0.2126, 0.7152, 0.0722));
                    float3 graded = pow(max(lerp(d, lum.xxx, GLOBE_NIGHT_DESATURATE), 0.0), GLOBE_NIGHT_FLATTEN) * GLOBE_NIGHT_TINT;
                    d = lerp(d, graded, w);
                }

                // A triangular dither of one 8-bit step.
                float2 px = input.positionCS.xy;
                float n0 = frac(52.9829189 * frac(dot(px, float2(0.06711056, 0.00583715))));
                float n1 = frac(52.9829189 * frac(dot(px + 17.0, float2(0.00583715, 0.06711056))));
                d += (n0 + n1 - 1.0) / 255.0;

                return half4(SrgbToLinear(saturate(d)), 1.0);
            }
            ENDHLSL
        }
    }
}
