// The generated layout's instances through the lens (GlobeScatterRenderer): one indirect draw
// per model and level of detail, each instance read from a structured buffer of
// GlobeInstance (C#): its place, the height of its origin, its forward, scale and tint. The
// outline pass is switched on only for the near tier's materials, and only while the
// prototype's outline toggle is on.
Shader "Tarrock/Globe/Prop"
{
    Properties
    {
        _BaseMap ("Base colour (sRGB)", 2D) = "white" {}
        _Tint ("Tint (display)", Vector) = (1, 1, 1, 1)
        _EmissionMap ("Night glow mask (linear)", 2D) = "black" {}
        _GlowKind ("Glow kind (0 none, 1 windows, 2 lantern, 3 coals)", Float) = 0
        _Sway ("Sway in the wind (0 none, 1 a broadleaf tree)", Float) = 0
        _SwayHeight ("The model's height at scale 1 (m)", Float) = 1
    }

    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        HLSLINCLUDE
        #pragma target 4.5
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #define GLOBE_WX_CHEAP_FAR 1000.0
        #include "GlobeMeshCommon.hlsl"

        CBUFFER_START(UnityPerMaterial)
            float4 _BaseMap_ST;
            float4 _Tint;
            float4 _EmissionMap_ST;
            float _GlowKind;
            float _Sway;
            float _SwayHeight;
        CBUFFER_END

        struct GlobeInstanceData
        {
            float3 up;
            float baseHeight;
            float3 forward;
            float scale;
            float3 tint;
            float seed;     // the fire's seed (GlobeFire): its delay and flicker
        };

        StructuredBuffer<GlobeInstanceData> _GlobeInstances;

        // The instance's model-frame point, bent by the wind (GlobeWeather.hlsl).
        float3 Swayed(float3 positionOS, GlobeInstanceData d)
        {
            return GlobeWxSway(positionOS * d.scale, d.up, d.forward, d.seed, _Sway, _SwayHeight * d.scale);
        }
        ENDHLSL

        Pass
        {
            Name "GlobeProp"
            Tags { "LightMode" = "UniversalForward" }
            Cull Back
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ GLOBE_HW_DEPTH
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP

            GlobeMeshVaryings Vert(GlobeMeshAttributes v, uint iid : SV_InstanceID)
            {
                GlobeInstanceData d = _GlobeInstances[iid];
                return GlobeMeshMain(Swayed(v.positionOS, d), v.normalOS, v.uv, d.up, d.forward, d.baseHeight, d.tint * _Tint.rgb,
                    GlobeGlowFor(_GlowKind, d.up, d.seed));
            }

            half4 Frag(GlobeMeshVaryings i GLOBE_DEPTH_OUT) : SV_Target
            {
                GLOBE_SET_DEPTH(GlobeMeshDepth(i));
                return GlobeMeshFragment(i);
            }
            ENDHLSL
        }

        // Into the main light's shadow map (the near tiers' lists only: GlobeScatterRenderer).
        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode" = "ShadowCaster" }
            Cull Back
            ZWrite On
            ZTest LEqual
            ColorMask 0

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag

            float4 Vert(GlobeMeshAttributes v, uint iid : SV_InstanceID) : SV_POSITION
            {
                GlobeInstanceData d = _GlobeInstances[iid];
                return GlobeMeshShadowCaster(Swayed(v.positionOS, d), v.normalOS, d.up, d.forward, d.baseHeight);
            }

            half4 Frag() : SV_Target
            {
                return 0;
            }
            ENDHLSL
        }

        Pass
        {
            Name "GlobePropOutline"
            Tags { "LightMode" = "SRPDefaultUnlit" }
            Cull Front
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ GLOBE_HW_DEPTH

            GlobeMeshVaryings Vert(GlobeMeshAttributes v, uint iid : SV_InstanceID)
            {
                GlobeInstanceData d = _GlobeInstances[iid];
                return GlobeMeshOutline(Swayed(v.positionOS, d), v.smoothN, d.up, d.forward, d.baseHeight);
            }

            half4 Frag(GlobeMeshVaryings i GLOBE_DEPTH_OUT) : SV_Target
            {
                GLOBE_SET_DEPTH(GlobeMeshDepth(i));
                return GlobeOutlineFragment(i);
            }
            ENDHLSL
        }
    }
}
