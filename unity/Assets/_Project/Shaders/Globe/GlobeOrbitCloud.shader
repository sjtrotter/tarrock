// The tape's cloud seen from orbit (GlobeWeatherOrbit), at the lens's scale as the whole orrery
// is: a shell over the orrery's ground (heights on R_v), lifted by the cloud's top above the ground
// on R_v (a few hundred metres on a thousand kilometres), so it neither stands off the world nor
// fights its depth. A 300-2400 m cloud is far under a pixel on a ball R_v across, so the cover is
// drawn as what the eye sees there, a fraction: the cells' cover as smooth partial cloud, with the
// seeded field's waves (as many metres long as on the walked world, so R_v / R_w times smaller on
// the ball) as a faint texture only where they are still wider than a few pixels. The cells'
// in-cloud optical depth sets how much light the cloud sends back up, two-stream
// 0.1125 tau / (1 + 0.1125 tau), and so both its opacity and its whiteness. Lit by exactly the
// light the ground under it takes (GlobeLight). A dev key shows the field at walked scale instead
// (spots: Phi((g - theta) / edge), the edge widened to three pixels' footprint on g).
Shader "Tarrock/Globe/OrbitCloud"
{
    SubShader
    {
        Tags { "RenderType" = "Transparent" "RenderPipeline" = "UniversalPipeline" "Queue" = "Transparent" }

        Pass
        {
            Name "GlobeOrbitCloud"
            Tags { "LightMode" = "UniversalForward" }
            Cull Back
            ZWrite Off
            ZTest LEqual
            Blend One OneMinusSrcAlpha

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "GlobeCommon.hlsl"
            #include "GlobeWeather.hlsl"
            #include "GlobeOrbitWeather.hlsl"

            struct Attributes
            {
                float3 positionOS : POSITION;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 dir : TEXCOORD0;
            };

            Varyings Vert(Attributes v)
            {
                Varyings o;
                float3 dir = normalize(GlobeToUnity(v.positionOS)); // Unity -> ground (the flip is its own inverse)
                o.dir = dir;
                // The ground as the orrery draws it (GlobeOrrery.shader: heights on the lens's radius),
                // and the cloud's top above it.
                float h = max(GlobeSampleDir(dir).x, 0.0);
                float top = GlobeOrbitCells(dir).a;
                float r = 1.0 + h / GLOBE_RV + max(top / GLOBE_RV, 2e-4);
                r = _GlobeOrbitCloud.x > 0.5 ? r : 0.0;
                o.positionCS = TransformWorldToHClip(TransformObjectToWorld(normalize(v.positionOS) * r));
                return o;
            }

            half4 Frag(Varyings i) : SV_Target
            {
                float3 dir = normalize(i.dir);
                float4 cells = GlobeOrbitCells(dir);
                bool spotted = _GlobeOrbitCloud.y > 0.5;
                float g = spotted ? GlobeOrbitField(dir) : 0.0;
                float width = sqrt(GLOBE_WX_EDGE * GLOBE_WX_EDGE + 9.0 * fwidth(g) * fwidth(g));
                float foot = length(fwidth(dir)) * _GlobeOrbitCloud.z;
                float fine = spotted ? 0.0 : GlobeOrbitLensTexture(dir, foot);
                float tau;
                float cover = GlobeOrbitCover(dir, cells, g, width, fine, tau);
                float reflectance = 0.1125 * tau / (1.0 + 0.1125 * tau);
                float alpha = cover * reflectance;
                if (alpha < 0.002)
                {
                    discard;
                }

                float3 c = GlobeLight(dir, dir) * alpha;
                return half4(GlobeOutput(GlobeDitherHdr(c, i.positionCS.xy)), alpha);
            }
            ENDHLSL
        }
    }
}
