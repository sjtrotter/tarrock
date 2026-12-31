// The walked globe's ground: CDLOD patches (bench TERR_V / TERR_F). Each vertex of the patch
// mesh carries (i, j, patch index); the patch's node comes from _GlobeNodes (CdlodNode in C#).
// Heights and normals come from the atlas; odd vertices morph onto the coarser grid near the
// patch's range so levels never crack; the lens bends the result; each vertex is lit by its
// own place's sun and moon.
//
// The ground is painted with the pack's tiling ground textures at 4 m a tile near the walker
// (GlobeGround.hlsl): sand at the shore, grass, rock on steep and high ground, snow up high,
// dirt and cobble under the road, the footpath and the yards, blended softly with ragged
// edges, a second rotated reading of each texture mixed in by noise so no tile repeats in a
// countable way, and broad colour variation over it. With distance each texture gives way to
// its own average colour, so the far ground is the same colours unpainted.
Shader "Tarrock/Globe/Terrain"
{
    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        HLSLINCLUDE
        #pragma target 4.5
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #define GLOBE_WX_CHEAP_FAR 2000.0
        #include "GlobeCommon.hlsl"

        struct GlobeNode
        {
            float a0;
            float b0;
            float span;
            float face;
            float morphStart;
            float morphEnd;
        };

        StructuredBuffer<GlobeNode> _GlobeNodes;
        float _GlobeGridN;

        struct Attributes
        {
            float3 positionOS : POSITION;
        };

        // A patch vertex on the walked globe: its place (unit), height, normal (ground frame),
        // morphed onto the coarser grid near the patch's range.
        void GlobeTerrainVertex(float3 positionOS, out GlobeNode nd, out float3 dir, out float h, out float3 n)
        {
            nd = _GlobeNodes[(uint)(positionOS.z + 0.5)];
            float2 g = positionOS.xy;
            float cell = nd.span / _GlobeGridN;
            float2 a0 = float2(nd.a0, nd.b0);
            float3 d0 = GlobeFaceDir(nd.face, a0 + g * cell);
            float s0 = GLOBE_RW * 2.0 * asin(min(1.0, 0.5 * length(d0 - _GlobeC)));
            float lodH = _GlobeRadii.w;
            float k = saturate((sqrt(s0 * s0 + lodH * lodH) - nd.morphStart) / (nd.morphEnd - nd.morphStart));
            float2 gm = g - frac(g * 0.5) * 2.0 * k;
            float2 ab = a0 + gm * cell;
            dir = GlobeFaceDir(nd.face, ab);
            float4 hn = GlobeFetchFace(nd.face, ab);
            h = hn.x;
            n = normalize(hn.yzw);
        }
        ENDHLSL

        Pass
        {
            Name "GlobeTerrain"
            Tags { "LightMode" = "UniversalForward" }
            Cull Off
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ GLOBE_HW_DEPTH
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #include "GlobeGround.hlsl"
            #include "GlobeFire.hlsl"

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float4 lightS : TEXCOORD0;     // light rgb but the shadowed direct term, ground distance s
                float4 worldDepth : TEXCOORD1; // dir * R_w, view depth
                float4 haze : TEXCOORD2;
                float4 farH : TEXCOORD3;       // far albedo rgb, height
                float4 slopePath : TEXCOORD4;  // slope, metres to the nearest path, that path's half-width, unused
                nointerpolation float pathSeg : TEXCOORD6; // the provoking vertex's nearest path segment
                float4 yard : TEXCOORD5;       // yard signed distance, cobble, broad variation, unused
                float3 direct : TEXCOORD7;     // the main light's body's direct light, which a shadow takes away
                float3 positionWS : TEXCOORD8;
                float3 normalWS : TEXCOORD9;   // the drawn normal (Unity world), for the fire's point lights
                float2 wx : TEXCOORD10;        // the weather (GlobeWeather.hlsl): x lying snow's cover, y the ground's wetness here
            };

            Varyings Vert(Attributes v)
            {
                GlobeNode nd;
                float3 dir, n;
                float h;
                GlobeTerrainVertex(v.positionOS, nd, dir, h, n);
                GlobeLensOut L = GlobeLens(dir, h);

                Varyings o;
                o.positionCS = TransformWorldToHClip(L.positionWS);
                float3 rest, direct;
                GlobeLightSplit(n, dir, rest, direct);
                o.lightS = float4(rest, L.s);
                o.direct = direct;
                o.positionWS = L.positionWS;
                o.normalWS = GlobeToView(GlobeRotK(n, L.k, L.da));
                o.worldDepth = float4(dir * GLOBE_RW, o.positionCS.w);
                o.haze = GlobeHaze(L.positionWS, L.s);
                float slope = dot(n, dir);
                float broad = GlobeVNoise(dir * GLOBE_RW / 700.0 + 5.3);
                float2 path = GlobePathNearestSegment(dir);
                float2 yard = GlobeYardAt(dir);
                o.farH = float4(GlobeGroundFar(h, slope, broad), h);
                // z: the nearest path's half-width there (its segment's start), for snow's trodden road drawn
                // from the vertices' distance alone (the exact per-pixel lookup is kept for wet ground).
                float pathHalf = _GlobePathInfo.x > 0.0 ? _GlobePathSegs[2 * (int)path.x].w : 0.0;
                o.slopePath = float4(slope, path.y, pathHalf, 0.0);
                o.pathSeg = path.x;
                o.yard = float4(yard, broad, 0.0);
                o.wx = float2(_GlobeWxCostProbe.z > 0.5 ? 0.3 : GlobeWxSnowCover(dir, h, slope), _GlobeWxGroundP.z > 0.5 && _GlobeWxGroundP.x > 0.0 ? _GlobeWxGroundP.x * (1.0 - smoothstep(200.0, 300.0, L.s)) * (_GlobeHoldCount > 0.0 ? GlobeHoldDry(GlobeWxMapXY(dir)) : 1.0) : 0.0);
                return o;
            }

            half4 Frag(Varyings i GLOBE_DEPTH_OUT) : SV_Target
            {
                GLOBE_SET_DEPTH(GlobeLogDepth(i.worldDepth.w));
                float3 pathAt;
                float3 alb = GlobeGroundAlbedoAndPath(
                    i.worldDepth.xyz, i.lightS.w, i.farH.w, i.slopePath.x,
                    float2(i.pathSeg, i.slopePath.y), i.yard.xy, i.yard.z, i.farH.rgb, pathAt);
                float3 light = i.lightS.rgb;
                float lit = 1.0;
                if (i.lightS.w < _GlobeShadow.y)
                {
                    lit = GlobeShadowAt(i.positionWS);
                }

                light += i.direct * lit;
                light += GlobeFireLights(i.positionWS, normalize(i.normalWS), i.positionCS, i.worldDepth.w);

                // The weather on the ground (GlobeWeather.hlsl): lying snow; wet ground darker and glossy,
                // reflecting the sky's light and the sun; puddles on level ground, more as the ground
                // holds more water, dark and mirror-like.
                float3 sheen = 0.0;
                // Lying snow's detail (its relief, patches and the trodden road's ruts, metre-sized) is
                // drawn within 45 m of the eye; beyond, it takes its mean (the noise's own mipmaps have
                // averaged it there already), and snowy ground there skips the weather's block below for
                // a few lines: the snow's mean and the wet ground's darkening (no sheen or puddles there). For snow alone the trodden road comes from the vertices' distance
                // to the path (a softer edge); wet ground keeps the exact per-pixel lookup.
                float snowNear = (i.wx.x > 0.0 && _GlobeWxCostProbe.y < 0.5) ? 1.0 - smoothstep(25.0, 45.0, i.worldDepth.w) : 0.0;
                if (snowNear <= 0.0 && i.wx.x > 0.0)
                {
                    // Snowy ground past the detail's reach: the snow's mean, and the wet ground between
                    // darkened (no sheen or puddles out here where snow lies).
                    float troddenFar = 1.0 - smoothstep(-2.0, 0.5, i.yard.x);
                    float snowFar = saturate((i.wx.x * (1.0 - 0.6 * troddenFar) - 0.25) * lerp(2.2, 5.0, troddenFar));
                    alb = lerp(alb, GLOBE_SNOW, snowFar);
                    float wetFar = i.wx.y * (1.0 - snowFar);
                    float greyFar = dot(alb, float3(0.2126, 0.7152, 0.0722));
                    alb = lerp(greyFar.xxx, alb, 1.0 + 0.15 * wetFar) * lerp(1.0, 0.6, wetFar);
                }
                else if (i.wx.x + i.wx.y > 0.0)
                {
                    float2 pxy = float2(dot(i.worldDepth.xyz, _GlobeWxEast.xyz), dot(i.worldDepth.xyz, _GlobeWxNorth.xyz));
                    float trodden = 1.0 - smoothstep(-2.0, 0.5, i.yard.x);
                    if (i.slopePath.y < 6.0 && i.wx.y > 0.0)
                    {
                        // (The albedo's own exact distance: it works it out wherever this can, within 14 m.)
                        float3 onPath = pathAt;
                        trodden = max(trodden, 1.0 - smoothstep(onPath.y - 0.6, onPath.y + 0.2, onPath.x));
                    }
                    else if (snowNear > 0.0)
                    {
                        trodden = max(trodden, 1.0 - smoothstep(i.slopePath.z - 0.6, i.slopePath.z + 0.2, i.slopePath.y));
                    }

                    // The ground's seeded micro-relief (its hollows are where pn is high): puddles and
                    // drifts gather there. Its largest bumps are about a metre across (tiles of 4.5, 1.6
                    // and 0.55 m of the noise, whose coarsest lattice is four to a tile), so no puddle on
                    // the road is wider than about two metres. Read only where either can be.
                    // (GlobeWeatherMaps.PuddleRelief reads the same sum for the puddles' cover.)
                    // Puddles read the full three-tile relief (GlobeWeatherMaps.PuddleRelief is calibrated on
                    // it); snow alone reads one tile of 1.2 m, its channels standing for the relief and the
                    // patches.
                    float pn = 0.5, patch = 0.5;
                    if (trodden > 0.0 && _GlobeWxGroundP.y < 1.5 && (i.wx.x > 0.0 || (i.wx.y > 0.0 && i.slopePath.x > 0.97)))
                    {
                        float2 r1 = float2(0.8 * pxy.x - 0.6 * pxy.y, 0.6 * pxy.x + 0.8 * pxy.y);
                        pn = 0.5 * SAMPLE_TEXTURE2D(_GlobeWxNoise, sampler_GlobeWxNoise, pxy / 4.5).a
                            + 0.3 * SAMPLE_TEXTURE2D(_GlobeWxNoise, sampler_GlobeWxNoise, r1 / 1.6 + 0.37).r
                            + 0.2 * SAMPLE_TEXTURE2D(_GlobeWxNoise, sampler_GlobeWxNoise, pxy / 0.55 + 0.71).g;
                    }

                    if (snowNear > 0.0)
                    {
                        float4 nz = SAMPLE_TEXTURE2D(_GlobeWxNoise, sampler_GlobeWxNoise, pxy / 1.2);
                        if (!(trodden > 0.0 && _GlobeWxGroundP.y < 1.5))
                        {
                            pn = 0.65 * nz.a + 0.35 * nz.g;
                        }

                        patch = nz.b;
                    }

                    // Lying snow: patchy where thin (grass and the road show through), fuller in hollows,
                    // thinner on the trodden road (its ruts show); white, shaded by the ground's own light,
                    // so it is bluish where only the clear sky lights it and grey under cloud.
                    float snow = 0.0;
                    if (i.wx.x > 0.0)
                    {
                        // On the trodden road thin snow lies by the same relief, more strongly: white in
                        // its hollows, the road between, never one grey sheet.
                        float fill = i.wx.x * (1.0 - 0.6 * trodden) + (0.5 + 0.7 * trodden) * (lerp(0.5, pn, snowNear) - 0.5);
                        snow = saturate((fill - 0.25) * lerp(2.2, 5.0, trodden) + 0.3 * (lerp(0.5, patch, snowNear) - 0.5));
                        alb = lerp(alb, GLOBE_SNOW, snow);
                    }

                    // Wet ground: darker and a little more saturated, with only a weak, rough sheen; puddles
                    // in the hollows of trodden ground (their cover set by the ground's water: up to about a
                    // third): shallow water, the bed showing through darker, a clean reflection of the sky
                    // by water's Fresnel (faint looking down, the sky's own at grazing), a soft wet margin,
                    // and rings where drops land while it rains.
                    float wet = i.wx.y * (1.0 - snow);
                    float grey = dot(alb, float3(0.2126, 0.7152, 0.0722));
                    alb = lerp(grey.xxx, alb, 1.0 + 0.15 * wet) * lerp(1.0, 0.6, wet);
                    float puddle = 0.0, margin = 0.0;
                    if (_GlobeWxGroundP.y < 1.5 && trodden > 0.0 && wet > 0.0)
                    {
                        float level = trodden * smoothstep(0.97, 0.99, i.slopePath.x);
                        puddle = smoothstep(_GlobeWxGroundP.y - 0.004, _GlobeWxGroundP.y + 0.008, pn) * level;
                        margin = smoothstep(_GlobeWxGroundP.y - 0.05, _GlobeWxGroundP.y - 0.004, pn) * level * (1.0 - puddle);
                        alb *= lerp(1.0, 0.8, margin);
                    }

                    // The sheen and the puddles only on wet ground (snow alone needs neither).
                    if (wet > 0.0)
                    {
                    float3 v = normalize(_WorldSpaceCameraPos - i.positionWS);
                    float3 hv = normalize(normalize(_GlobeSunView) + v);
                    float3 n = normalize(i.normalWS);
                    float rough = (0.04 + 0.08 * trodden) * wet * pow(saturate(dot(n, hv)), 24.0);
                    sheen = i.direct * lit * rough;
                    if (puddle > 0.0)
                    {
                        // Rings where drops land (rain at the camera): a lattice of 0.4 m cells, each
                        // with a drop at its own moment, its ring spreading 0.25 m in a third of a
                        // second; more often as it rains harder. They tilt the water's surface.
                        float3 up = float3(0.0, 1.0, 0.0);
                        float rate = _GlobeWxGroundRain.x;
                        if (rate > 0.05)
                        {
                            float2 cell = floor(pxy / 0.4);
                            float2 f = pxy / 0.4 - cell;
                            float h0 = frac(sin(dot(cell, float2(127.1, 311.7))) * 43758.5453);
                            float h1 = frac(sin(dot(cell, float2(269.5, 183.3))) * 43758.5453);
                            float period = 3.0 / saturate(0.15 + rate / 8.0);
                            float age = frac(_Time.y / period + h0) * period;
                            float2 off = f - (0.3 + 0.4 * float2(h0, h1));
                            float r = length(off) * 0.4;
                            float ringR = age * 0.75;
                            float ring = exp(-pow((r - ringR) / 0.015, 2.0)) * saturate(1.0 - age / 0.35);
                            up = normalize(up + float3(off.x, 0.0, off.y) / max(length(off), 1e-3) * ring * 0.35);
                        }

                        float fres = 0.02 + 0.98 * pow(1.0 - saturate(dot(up, v)), 5.0);
                        float glint = pow(saturate(dot(up, hv)), 600.0) * 40.0;
                        alb = lerp(alb, alb * 0.55, puddle);
                        sheen = lerp(sheen, (_GlobeWxSkyLight.rgb + i.direct * lit * glint) * fres, puddle);
                        light = lerp(light, light * (1.0 - fres), puddle);
                    }
                    }
                }

                float3 c = GlobeHazeMix(alb * light + sheen, i.haze);
                if (_GlobeWxProbe.x > 0.5)
                {
                    // 1 the vertex's veil colour, 2 its opacity, 3 the veil's light worked out here, 4 the
                    // veil table's row read here (log distance), 5 the veil's colour worked out here.
                    float2 hzp = i.positionWS.xz;
                    float3 bp = normalize(hzp.x * _GlobeE + hzp.y * _GlobeN + _GlobeN * 1e-6);
                    float sp = i.lightS.w;
                    float4 tp = GlobeWxVeilAt(bp, sp);
                    float row = saturate(log(max(sp, 50.0) / 50.0) / log(600.0));
                    c = _GlobeWxProbe.x < 1.5 ? GlobeLin(i.haze.rgb) : (_GlobeWxProbe.x < 2.5 ? i.haze.aaa
                        : (_GlobeWxProbe.x < 3.5 ? GlobeWxVeilLit(tp).xxx : (_GlobeWxProbe.x < 4.5 ? row.xxx : GlobeLin(GlobeWxVeil(i.positionWS, sp).rgb))));
                }

                return half4(GlobeOutput(c), 1.0);
            }
            ENDHLSL
        }

        // The ground into the main light's shadow map, so hills shade the ground at a low sun
        // (the renderer's shadow casting mode decides whether: GlobeTerrainRenderer). Patches
        // wholly past the caster distance draw nothing.
        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode" = "ShadowCaster" }
            Cull Off
            ZWrite On
            ZTest LEqual
            ColorMask 0

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag

            float4 Vert(Attributes v) : SV_POSITION
            {
                GlobeNode nd;
                float3 dir, n;
                float h;
                GlobeTerrainVertex(v.positionOS, nd, dir, h, n);
                float3 centre = GlobeFaceDir(nd.face, float2(nd.a0, nd.b0) + 0.5 * nd.span);
                float3 corner = GlobeFaceDir(nd.face, float2(nd.a0, nd.b0));
                float reach = GLOBE_RW * 2.0 * asin(min(1.0, 0.5 * length(corner - centre)));
                if (GlobeGroundDistance(centre) - reach > _GlobeShadow.y)
                {
                    return GlobeNoClip();
                }

                GlobeLensOut L = GlobeLens(dir, h);
                float3 nView = normalize(GlobeToView(GlobeRotK(n, L.k, L.da)));
                return GlobeShadowClip(L.positionWS, nView);
            }

            half4 Frag() : SV_Target
            {
                return 0;
            }
            ENDHLSL
        }
    }
}
