// The sea: a fixed polar grid round the camera's ground point (bench SEA_V / SEA_F). It has no
// features, so it may slide with the camera. position.x = ground distance (m), position.y =
// bearing (radians from the camera's heading). Beyond the ground cap it is cut away over land,
// so far land is not drowned where no terrain is drawn. The weather's sea at the camera
// (_GlobeWxSea, GlobeWeather: the ocean query) carries the waves, the foam and the ice along on
// its surface current at the current's true speed. Its ice is laid per place: the cover from the
// weather's sea map (GlobeWeatherMaps D), the floes where the query's floe field (its own seeded
// layer, floes tens to hundreds of metres) passes the cover's threshold, so a half-covered sea is
// half floes, half open water, with crisp edges; a full one is solid with a few pressure cracks.
Shader "Tarrock/Globe/Sea"
{
    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry+10" }

        Pass
        {
            Name "GlobeSea"
            Tags { "LightMode" = "UniversalForward" }
            Cull Off
            ZWrite On
            ZTest LEqual

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #pragma multi_compile _ GLOBE_HW_DEPTH
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "GlobeCommon.hlsl"

            struct Attributes
            {
                float3 positionOS : POSITION;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 color : TEXCOORD0;
                float3 normalV : TEXCOORD1;
                float3 sunV : TEXCOORD2;
                float3 viewV : TEXCOORD3;
                float3 seaW : TEXCOORD4;
                float4 haze : TEXCOORD5;
                float3 misc : TEXCOORD6; // x = land beyond the cap, y = the sun's glint strength, z = s
                float viewDepth : TEXCOORD7;
            };

            float4 _GlobeWxSea;               // xyz the surface current (ground frame, m/s), w 1 while the sea's ice is drawn
            float4 _GlobeSeaFloeWaves[10];    // the floe field's waves (k x, y, z in 1/m, phase): WeatherQuery.FloeWaves

            // Floes are snow-covered ice, white to the eye (the walked view's snow, GlobeGround.hlsl);
            // a thin darker rim of wet ice at the waterline.
            #define GLOBE_FLOE GlobeLin(float3(0.92, 0.94, 0.98))
            #define GLOBE_FLOE_RIM GlobeLin(float3(0.55, 0.62, 0.66))

            // The unit normal's quantile (Winitzki's inverse error function); the floe field is unit
            // normal, so its threshold for a cover f is this at 1 - f.
            float GlobeSeaProbit(float p)
            {
                float x = clamp(2.0 * p - 1.0, -0.999, 0.999);
                float ln = log(1.0 - x * x);
                float a = 2.0 / (3.14159265 * 0.147) + 0.5 * ln;
                return sign(x) * sqrt(sqrt(a * a - ln / 0.147) - a) * 1.41421356;
            }

            // The sea's ice cover at a place: the weather's sea map (0 outside the maps' reach).
            float GlobeSeaCover(float3 xh)
            {
                return SAMPLE_TEXTURE2D_LOD(_GlobeWxMapD, sampler_GlobeWxMapD, GlobeWxMapUV(GlobeWxMapXY(xh)), 0.0).r;
            }

            // The ice at p (m, the water's own frame) for a cover f: x the floes' share of the pixel, y the
            // rim's, z the cracks'. The floe field (unit variance; each wave faded as it nears a pixel,
            // the rest renormalised) passes Phi^-1(1 - f) on a share f of the water; its edges a pixel
            // wide. Where even its longest waves are under a pixel the cover itself is the share.
            float4 GlobeSeaIce(float3 p, float f, float fp)
            {
                // No early return before the derivatives: fwidth is only defined in uniform control flow.
                float g = 0.0, gs = 0.0, gl = 0.0, kept = 0.0, keptL = 0.0;
                [unroll] for (int w = 0; w < 10; w++)
                {
                    float4 kw = _GlobeSeaFloeWaves[w];
                    float k = length(kw.xyz);
                    float a = 1.0 - smoothstep(0.3, 1.0, k * fp);
                    float ph = dot(kw.xyz, p) + kw.w;
                    float sn = sin(ph);
                    g += a * cos(ph);
                    gs += a * sn;
                    kept += a * a;
                    // The longest waves (over 100 m) alone carry the pressure ridges' lines.
                    float l = a * step(k, 0.0628);
                    gl += l * sn;
                    keptL += l * l;
                }

                float norm = rsqrt(max(0.5 * kept, 1e-3));
                g *= norm;
                gs *= norm;
                gl *= rsqrt(max(0.5 * keptL, 1e-3));
                float e = max(fwidth(g), 1e-4);
                float es = max(fwidth(gs), 1e-4);
                float el = max(fwidth(gl), 1e-4);
                float th = GlobeSeaProbit(1.0 - f);
                float ice = smoothstep(th - e, th + e, g);
                // The rim: about a metre and a half of wet ice inside the edge.
                float rimW = 1.5 * e / max(fp, 1e-3);
                float rim = rimW > 2.0 * e ? ice * (1.0 - smoothstep(th + rimW - e, th + rimW + e, g)) : 0.0;
                // Where the pack is closed (cover from 0.75 to 0.85 up): pressure cracks, the field's
                // quadrature near zero (a band of 0.03 of its spread, a few decimetres, or a pixel and a
                // half), near only; and here and there a pressure ridge, low and a few metres across, along
                // the zero lines of the longest waves where the field stands high (about a sixth of them):
                // a white crest (+) with a shaded flank on one side (-).
                float closed = smoothstep(0.75, 0.85, f);
                float crack = closed * (1.0 - smoothstep(0.0, max(1.5 * es, 0.03), abs(gs))) * (1.0 - smoothstep(1.0, 3.0, fp));
                float wr = max(1.5 * el, 0.1);
                float here = smoothstep(0.8, 1.1, g);
                float crest = 1.0 - smoothstep(0.0, wr, abs(gl));
                float flank = smoothstep(0.5 * wr, wr, abs(gl)) * (1.0 - smoothstep(2.0 * wr, 3.0 * wr, abs(gl)));
                // the shaded flank on one side, a lesser shade on the other
                float ridge = closed * here * (crest - flank * (gl > 0.0 ? 1.0 : 0.35));
                float far = smoothstep(0.35, 0.9, kept / 10.0);
                float some = step(0.002, f);
                return float4(lerp(f, ice, far), rim * far, crack * ice * far, ridge * ice) * some;
            }

            Varyings Vert(Attributes v)
            {
                float s = min(v.positionOS.x, 0.98 * PI * GLOBE_RW);
                float b = v.positionOS.y;
                float aw = s / GLOBE_RW;
                float3 xh = cos(aw) * _GlobeC + sin(aw) * (cos(b) * _GlobeN + sin(b) * _GlobeE);
                GlobeLensOut L = GlobeLens(xh, 0.0);

                Varyings o;
                o.positionCS = TransformWorldToHClip(L.positionWS);
                o.normalV = GlobeToView(GlobeRotK(xh, L.k, L.da));
                o.sunV = GlobeToView(GlobeRotK(_GlobeSun, L.k, L.da));
                o.viewV = _WorldSpaceCameraPos - L.positionWS;
                o.seaW = xh * GLOBE_RW;
                float landFar = (s > _GlobeParams.y && GlobeSampleDir(xh).x > 0.5) ? 1.0 : 0.0;
                float se = dot(xh, _GlobeSun);
                // The glint is the sun's own image on the water: it shows only as much of the disc
                // as the moon leaves showing (none at totality), not the eclipse's dimmed daylight.
                o.misc = float3(landFar, smoothstep(-0.035, 0.09, se) * _GlobeSunShown, s);
                o.color = GlobeShade(GlobeLin(float3(0.10, 0.25, 0.31)), xh, xh);
                o.haze = GlobeHaze(L.positionWS, L.s);
                o.viewDepth = o.positionCS.w;
                return o;
            }

            half4 Frag(Varyings i GLOBE_DEPTH_OUT) : SV_Target
            {
                GLOBE_SET_DEPTH(GlobeLogDepth(i.viewDepth));
                if (i.misc.x > 0.5)
                {
                    discard;
                }

                float3 n = normalize(i.normalV);
                float fp = length(fwidth(i.seaW));
                float3 g = float3(0.0, 0.0, 0.0);
                float t = _GlobeParams.z;
                // The water's own frame: everything on the sea rides the current.
                float3 seaP = i.seaW - _GlobeWxSea.xyz * t;
                float4 iceT = _GlobeWxSea.w > 0.5 ? GlobeSeaIce(seaP, GlobeSeaCover(normalize(i.seaW)), fp) : float4(0.0, 0.0, 0.0, 0.0);
                float ice = iceT.x;
                float foam = 0.0;
                bool windOn = _GlobeWindParams.y > 0.5 && _GlobeWxNorth.w > 0.5 && ((uint)_GlobeWxCostProbe.w & 2u) == 0u;
                if (windOn)
                {
                    // Waves raised by the wind at the camera (GlobeWeather): the longest at the wind's
                    // own peak (lambda = 2 pi 1.2 U^2 / g, held between 6 and 160 m), shorter ones
                    // spread either side of its heading, each running at deep water's speed
                    // (omega^2 = g k); their slopes sum to the Cox-Munk roughness of that wind
                    // (mean square slope 0.003 + 0.00512 U); whitecaps on the steepest crests cover
                    // Monahan's share of the sea (3.84e-6 U^3.41).
                    float3 W = _GlobeWind.xyz - dot(_GlobeWind.xyz, _GlobeC) * _GlobeC;
                    float U = length(W);
                    float3 wd = U > 0.05 ? W / U : _GlobeN;
                    float3 wp = cross(_GlobeC, wd);
                    float kp = 6.2831853 / clamp(6.2831853 * 1.44 * U * U / 9.81, 6.0, 160.0);
                    float slope = sqrt(0.003 + 0.00512 * U);
                    float4 km = float4(1.0, 1.7, 2.9, 4.6);
                    float4 ang = float4(0.0, 0.42, -0.55, 0.95);
                    float4 share = float4(0.55, 0.5, 0.42, 0.32);
                    float crest = 0.0;
                    [unroll] for (int w = 0; w < 4; w++)
                    {
                        float k = kp * km[w];
                        float3 kd = cos(ang[w]) * wd + sin(ang[w]) * wp;
                        float ph = k * dot(kd, seaP) - sqrt(9.81 * k) * t + w * 1.7;
                        float fade = 1.0 - smoothstep(0.25, 1.0, k * fp);
                        g += kd * (cos(ph) * slope * share[w] * fade);
                        crest += sin(ph) * share[w];
                    }

                    float cover = _GlobeWindParams.w;
                    foam = cover > 1e-4 ? smoothstep(1.35 - 2.2 * cover, 1.45 - 2.2 * cover, crest) * (1.0 - smoothstep(400.0, 2500.0, i.misc.z)) : 0.0;
                }
                else
                {
                    float3 k1 = float3(0.21, 0.13, 0.07), k2 = float3(-0.31, 0.24, 0.17), k3 = float3(0.52, -0.41, 0.33), k4 = float3(-0.9, 0.7, -0.8);
                    g += k1 * cos(dot(k1, seaP) - t * 1.3) * 0.22 * (1.0 - smoothstep(0.25, 1.0, length(k1) * fp));
                    g += k2 * cos(dot(k2, seaP) - t * 1.9) * 0.16 * (1.0 - smoothstep(0.25, 1.0, length(k2) * fp));
                    g += k3 * cos(dot(k3, seaP) - t * 2.6) * 0.09 * (1.0 - smoothstep(0.25, 1.0, length(k3) * fp));
                    g += k4 * cos(dot(k4, seaP) - t * 3.7) * 0.05 * (1.0 - smoothstep(0.25, 1.0, length(k4) * fp));
                }

                // Ice lies flat: no waves, no whitecaps through it.
                g *= 1.0 - ice;
                foam *= 1.0 - ice;
                float3 gc = float3(dot(g, _GlobeE), 0.0, dot(g, _GlobeN)) / (1.0 + i.misc.z / 600.0);
                n = normalize(n - gc);
                float3 vdir = normalize(i.viewV), l = normalize(i.sunV);
                float spec = pow(max(dot(n, normalize(l + vdir)), 0.0), 140.0) * i.misc.y * step(0.0, l.y);
                float fr = pow(1.0 - saturate(dot(n, vdir)), 5.0);
                // The sheen and the glint are mixed in display values, as the bench mixed them.
                float3 c = lerp(GlobeDisp(i.color), i.haze.rgb * 0.9, fr * 0.75) + float3(1.0, 0.92, 0.78) * _GlobeSunTint * spec * 1.3;
                // Foam is white water: albedo 0.75 under the light the sea itself is lit by.
                float3 seaLight = i.color / GlobeLin(float3(0.10, 0.25, 0.31));
                float lum = dot(seaLight, float3(0.2126, 0.7152, 0.0722));
                c = lerp(c, GlobeDisp(lum.xxx * 0.75), foam * 0.85);
                // Ice is matte and white under the same light (no glint, no sky sheen): snow-covered
                // floes, a darker wet rim at the waterline, dark pressure cracks.
                float3 iceAlb = lerp(GLOBE_FLOE, GLOBE_FLOE_RIM, saturate(iceT.y / max(ice, 1e-3)));
                iceAlb *= 1.0 - 0.5 * iceT.z;
                // Ridges: a whiter crest, a shaded flank.
                iceAlb *= 1.0 + 0.06 * saturate(iceT.w) - 0.45 * saturate(-iceT.w);
                // Wind-drifted snow on the ice within 45 m (the land's snow detail reach): the weather's noise
                // drawn out along the wind into drifts (sastrugi), on the ice's own frame so they ride with it.
                float drift = 1.0 - smoothstep(25.0, 45.0, i.viewDepth);
                float3 a3 = abs(_GlobeC);
                float2 q = a3.y > max(a3.x, a3.z) ? seaP.xz : (a3.x > a3.z ? seaP.yz : seaP.xy);
                float3 wv = _GlobeWind.xyz;
                float2 wd = a3.y > max(a3.x, a3.z) ? wv.xz : (a3.x > a3.z ? wv.yz : wv.xy);
                wd = dot(wd, wd) > 1e-6 ? normalize(wd) : float2(1.0, 0.0);
                float2 uv = float2(dot(q, wd) / 4.0, dot(q, float2(-wd.y, wd.x)) / 1.1);
                float2 duvx = ddx(uv), duvy = ddy(uv);   // outside the branch: derivatives need uniform flow
                if (drift > 0.0 && ice > 0.0)
                {
                    float n = SAMPLE_TEXTURE2D_GRAD(_GlobeWxNoise, sampler_GlobeWxNoise, uv, duvx, duvy).a;
                    iceAlb *= lerp(1.0, 0.84 + 0.26 * n, drift);
                }
                c = lerp(c, GlobeDisp(seaLight * iceAlb), ice);
                c = lerp(c, i.haze.rgb, i.haze.a);
                return half4(GlobeOutput(GlobeLin(c)), 1.0);
            }
            ENDHLSL
        }
    }
}
