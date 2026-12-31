// The orrery's globe: a cube-sphere mesh whose vertices sit on the unit sphere in Unity space
// (the ground frame through GlobeToUnity). Heights and normals come from the same atlas as the
// walked view, colours from the same albedo rule, and each vertex is lit by its own place's
// sun, so day and night sides come from the same sun as the walked view.
Shader "Tarrock/Globe/Orrery"
{
    Properties
    {
        _Exaggeration ("Height exaggeration", Float) = 1
    }

    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        Pass
        {
            Name "GlobeOrrery"
            Tags { "LightMode" = "UniversalForward" }
            Cull Back
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "GlobeCommon.hlsl"
            #include "GlobeWeather.hlsl"
            #include "GlobeOrbitWeather.hlsl"

            CBUFFER_START(UnityPerMaterial)
                float _Exaggeration;
            CBUFFER_END

            struct Attributes
            {
                float3 positionOS : POSITION;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 color : TEXCOORD0;   // the ground's own albedo
                float3 dir : TEXCOORD1;
                float sea : TEXCOORD2;      // 1 at sea
                float3 light : TEXCOORD3;   // the light on it (GlobeShade = albedo x light), the cloud's shadow in
                float up : TEXCOORD4;       // how far it faces up (lying snow slides off steep faces)
            };

            // Sea ice and lying snow by their visible reflectance (white to the eye under this star; the
            // model's low broadband albedos are for its energy, not for looks): snow as the walked view
            // draws it (GLOBE_SNOW); the sea's ice its snow-covered floes with the leads between, a
            // shade below (GlobeSea.shader's floes are GLOBE_SNOW's white).
            #define GLOBE_SEA_ICE GlobeLin(float3(0.88, 0.91, 0.95))
            #ifndef GLOBE_SNOW
            #define GLOBE_SNOW GlobeLin(float3(0.92, 0.94, 0.98)) // GlobeGround.hlsl's
            #endif

            Varyings Vert(Attributes v)
            {
                float3 dir = normalize(GlobeToUnity(v.positionOS)); // Unity -> ground (the flip is its own inverse)
                float4 hn = GlobeSampleDir(dir);
                float h = hn.x;
                float3 alb;
                float3 n;
                if (h < 0.0)
                {
                    alb = GlobeLin(lerp(float3(0.10, 0.25, 0.31), float3(0.05, 0.14, 0.22), saturate(-h / 60.0)));
                    n = dir;
                }
                else
                {
                    n = normalize(hn.yzw);
                    alb = GlobeTerrainAlbedo(h, n, dir);
                }

                // Heights on the lens's radius R_v, as the walk's lens draws the world (no peak kinks
                // the limb); the shading keeps the ground's true slopes (the atlas's normals).
                float r = 1.0 + max(h, 0.0) / GLOBE_RV * _Exaggeration;
                Varyings o;
                o.positionCS = TransformWorldToHClip(TransformObjectToWorld(v.positionOS * r));
                // The tape's cloud shades the ground under it (GlobeOrbitWeather): the sun's share of
                // the light, where the sun's ray to it crosses the cloud's shell.
                float shade = GlobeOrbitShadow(dir);
                o.light = GlobeShade(float3(1.0, 1.0, 1.0), n, dir) * (1.0 - shade * saturate(dot(dir, _GlobeSun) * 6.0));
                o.color = alb;
                o.dir = dir;
                o.sea = h < 0.0 ? 1.0 : 0.0;
                o.up = dot(n, dir);
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                // Sea ice and lying snow per pixel from the cube maps (bilinear: soft at this scale, no
                // blocks): the pack's floes and leads are far below a pixel here, so the cover is the share.
                float3 dir = normalize(i.dir);
                float2 surface = GlobeOrbitSurface(dir);
                // Weighted by the sea's share across the triangle (as the ground's own colour is), so the
                // coast stays as soft as the mesh draws it.
                float3 alb = i.color;
                float seaShare = saturate(i.sea);
                alb = lerp(alb, GLOBE_SEA_ICE, surface.x * seaShare);
                alb = lerp(alb, GLOBE_SNOW, surface.y * smoothstep(0.55, 0.85, i.up) * (1.0 - seaShare));

                float3 c = alb * i.light;
                // The currents' dev view (not the world's look): streaks lit by themselves, day and night,
                // coloured by speed (0.05 m/s blue to 0.5 m/s amber).
                float2 st = GlobeOrbitCurrentStreaks(dir);
                if (st.x > 0.0 && i.sea > 0.5)
                {
                    float3 hue = lerp(float3(0.25, 0.55, 1.0), float3(1.0, 0.7, 0.2), saturate((st.y - 0.05) / 0.45));
                    c = lerp(c, GlobeLin(hue) * 0.6, st.x * 0.85);
                }

                return half4(GlobeOutput(c), 1.0);
            }
            ENDHLSL
        }
    }
}
