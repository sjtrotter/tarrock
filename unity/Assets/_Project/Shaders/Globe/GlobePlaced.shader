// Hand-placed objects of an authored scene through the lens (GlobeAnchor). The renderer's
// transform is in metres east / north / up of the scene's anchor (Unity x = east, y = up,
// z = north); the anchor gives each renderer (a property block) the place its origin stands
// on the walked globe: that place's up and north, the height of its origin, and where its
// origin is in the scene, so the object stands upright on its own patch of ground.
Shader "Tarrock/Globe/Placed"
{
    Properties
    {
        _BaseMap ("Base colour (sRGB)", 2D) = "white" {}
        _Tint ("Tint (display)", Vector) = (1, 1, 1, 1)
        _EmissionMap ("Night glow mask (linear)", 2D) = "black" {}
        _GlowKind ("Glow kind (0 none, 1 windows, 2 lantern, 3 coals)", Float) = 0
        _GlobePlaceUp ("Place up (ground), w = origin height", Vector) = (0, 1, 0, 0)
        _GlobePlaceNorth ("Place north (ground), w = the fire's seed", Vector) = (0, 0, 1, 0)
        _GlobePlaceOrigin ("Origin in the scene (east, up, north)", Vector) = (0, 0, 0, 0)
    }

    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        HLSLINCLUDE
        #pragma target 4.5
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "GlobeMeshCommon.hlsl"

        CBUFFER_START(UnityPerMaterial)
            float4 _BaseMap_ST;
            float4 _Tint;
            float4 _GlobePlaceUp;
            float4 _GlobePlaceNorth;
            float4 _GlobePlaceOrigin;
            float4 _EmissionMap_ST;
            float _GlowKind;
        CBUFFER_END

        // The vertex in the scene (east, up, north), relative to the renderer's origin.
        float3 SceneOffset(float3 positionOS)
        {
            return TransformObjectToWorld(positionOS) - _GlobePlaceOrigin.xyz;
        }
        ENDHLSL

        Pass
        {
            Name "GlobePlaced"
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

            GlobeMeshVaryings Vert(GlobeMeshAttributes v)
            {
                if (_GlobeLive < 0.5)
                {
                    return GlobeMeshPreview(v.positionOS, v.normalOS, v.uv, _Tint.rgb, false);
                }

                float3 n = TransformObjectToWorldNormal(v.normalOS);
                return GlobeMeshMain(SceneOffset(v.positionOS), n, v.uv, _GlobePlaceUp.xyz, _GlobePlaceNorth.xyz, _GlobePlaceUp.w, _Tint.rgb,
                    GlobeGlowFor(_GlowKind, _GlobePlaceUp.xyz, _GlobePlaceNorth.w));
            }

            half4 Frag(GlobeMeshVaryings i GLOBE_DEPTH_OUT) : SV_Target
            {
                GLOBE_SET_DEPTH(GlobeMeshDepth(i));
                return GlobeMeshFragment(i);
            }
            ENDHLSL
        }

        // Into the main light's shadow map (the renderer's shadow casting mode decides whether).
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

            float4 Vert(GlobeMeshAttributes v) : SV_POSITION
            {
                if (_GlobeLive < 0.5)
                {
                    return GlobeShadowClip(TransformObjectToWorld(v.positionOS), TransformObjectToWorldNormal(v.normalOS));
                }

                float3 n = TransformObjectToWorldNormal(v.normalOS);
                return GlobeMeshShadowCaster(SceneOffset(v.positionOS), n, _GlobePlaceUp.xyz, _GlobePlaceNorth.xyz, _GlobePlaceUp.w);
            }

            half4 Frag() : SV_Target
            {
                return 0;
            }
            ENDHLSL
        }

        Pass
        {
            Name "GlobePlacedOutline"
            Tags { "LightMode" = "SRPDefaultUnlit" }
            Cull Front
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ GLOBE_HW_DEPTH

            GlobeMeshVaryings Vert(GlobeMeshAttributes v)
            {
                if (!GlobeOutlinesOn())
                {
                    return GlobeMeshNoOutline();
                }

                if (_GlobeLive < 0.5)
                {
                    return GlobeMeshPreview(v.positionOS, v.normalOS, v.uv, _Tint.rgb, true);
                }

                float3 n = TransformObjectToWorldNormal(v.smoothN);
                return GlobeMeshOutline(SceneOffset(v.positionOS), n, _GlobePlaceUp.xyz, _GlobePlaceNorth.xyz, _GlobePlaceUp.w);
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
