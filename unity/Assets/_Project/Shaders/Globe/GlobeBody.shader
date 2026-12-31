// Simple lit bodies for the globe prototype: the walker, the orrery's moon and the walker's
// marker. Lambert under one sun given per material in Unity world space, an ambient term, an
// optional red glow (the moon in the world's shadow) and emission. Colours are display values
// declared as Vector, not Color (Unity linearises Color properties itself); the result is turned
// to linear light (GlobeLin) for the eye's step.
Shader "Tarrock/Globe/Body"
{
    Properties
    {
        _BodyColor ("Base colour (display)", Vector) = (0.8, 0.8, 0.8, 1)
        _BodyAmbient ("Ambient (display)", Vector) = (0.2, 0.2, 0.25, 1)
        _BodySunColor ("Sun colour (display)", Vector) = (1, 0.95, 0.86, 1)
        _BodyLightDir ("Direction to the sun (world)", Vector) = (0, 1, 0, 0)
        _BodyShadow ("Red glow (world's shadow)", Range(0, 1)) = 0
        _BodyEmission ("Emission (display)", Vector) = (0, 0, 0, 1)
        _BodyLogDepth ("Log depth (walked view)", Float) = 0
    }

    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        Pass
        {
            Name "GlobeBody"
            Tags { "LightMode" = "UniversalForward" }
            Cull Back
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ GLOBE_HW_DEPTH
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "GlobeCommon.hlsl"

            CBUFFER_START(UnityPerMaterial)
                float4 _BodyColor;
                float4 _BodyAmbient;
                float4 _BodySunColor;
                float4 _BodyLightDir;
                float _BodyShadow;
                float4 _BodyEmission;
                float _BodyLogDepth;
            CBUFFER_END

            struct Attributes
            {
                float3 positionOS : POSITION;
                float3 normalOS : NORMAL;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 normalWS : TEXCOORD0;
                float viewDepth : TEXCOORD1;
            };

            Varyings Vert(Attributes v)
            {
                Varyings o;
                o.positionCS = TransformWorldToHClip(TransformObjectToWorld(v.positionOS));
                o.normalWS = TransformObjectToWorldNormal(v.normalOS);
                o.viewDepth = o.positionCS.w;
                return o;
            }

            half4 Frag(Varyings i GLOBE_DEPTH_OUT) : SV_Target
            {
                GLOBE_SET_DEPTH(_BodyLogDepth > 0.5 ? GlobeLogDepth(i.viewDepth) : i.positionCS.z);
                float3 n = normalize(i.normalWS);
                float lit = saturate(dot(n, normalize(_BodyLightDir.xyz)));
                float3 c = _BodyColor.rgb * (_BodyAmbient.rgb + _BodySunColor.rgb * lit * (1.0 - _BodyShadow));
                c += float3(0.62, 0.16, 0.07) * _BodyShadow * (0.55 + 0.45 * lit);
                c += _BodyEmission.rgb;
                return half4(GlobeOutput(GlobeLin(c)), 1.0); // lit in display values: a body of the orrery
            }
            ENDHLSL
        }
    }
}
