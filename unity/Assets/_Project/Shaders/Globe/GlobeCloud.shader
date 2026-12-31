// The weather's cloud as a body (GlobeCloudPass): a slab between the query's cloud base and its top
// on the drawn globe, marched at a sixth of the screen's resolution and laid over the scene by
// depth (hills above the base go into the cloud; the cloud hides, and is hidden by, what stands in
// front of it).
//
// Density inside the slab is the query's own seeded field g (GlobeWxField: the near and far field
// textures) against a threshold that rises with height, theta(z) = theta_cover + 2.2 s^1.5 (s the
// height through the slab, 0 at the base): a cell has a flat base and a smaller, rounded top, and
// seen from straight below the sky is clouded exactly where g passes theta_cover, the query's
// conserved cover. Extinction inside is the cells' in-cloud optical depth spread over the slab,
// thickened where g is high (log-normal, mean kept), so storms have dense cores and thin skirts.
// Zero-mean drawn detail at three scales (560, 170 and 52 m, drifting with the wind) ruffles the
// edges, the field rescaled to keep its variance. The detail is read over a footprint, the pixel's
// or half the march's step if longer (its mips, the lost variance put back as a softer edge), the
// field and the cells' cover smoothly between texels (the maps carry the cover, not its threshold:
// GlobeWxThreshold.hlsl), and the steps follow the path through the slab (more at a grazing
// angle): a far bank is a soft average, not squares.
//
// Light: the camera's place's sun (or moon) straight in at each step (Beer's law toward it, a
// powder term, a forward lobe only near the body), and the diffuse light of sun and sky multiply
// scattered down through the cloud above the step, to its own column's top (two-stream
// transmission 1 / (1 + 0.1125 tau)): a base under a deep column is dark, one under a thin column or
// near a gap bright, and no base is lit as if it were a top. Far off it takes the horizon's colour.
// There is no drawn outline: edges are soft because density falls off.
Shader "Hidden/Tarrock/Globe/Cloud"
{
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" }
        ZTest Always
        ZWrite Off
        Cull Off

        HLSLINCLUDE
        #pragma target 4.5
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "Packages/com.unity.render-pipelines.core/Runtime/Utilities/Blit.hlsl"
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
        #include "GlobeCommon.hlsl"

        float4 _GlobeCloudParams; // x frame (jitter), y steps, z low-res width, w low-res height
        // The accumulation (GlobeCloudPass): last frame's lens basis and view-projection, this
        // frame's view-projection (both as the pass computes them, so they agree), x the blend
        // of the new frame, y 1 to start the history over, zw the cloud's drift since last frame
        // (m, east and north).
        float4x4 _GlobeCloudPrevVP;
        float4x4 _GlobeCloudCurVP;
        float4 _GlobeCloudPrevC;
        float4 _GlobeCloudPrevE;
        float4 _GlobeCloudPrevN;
        float4 _GlobeCloudTaa;
        float _GlobeCloudClamp; // the history's bound, in the neighbourhood's sigmas
        TEXTURE2D(_GlobeCloudHistory);
        TEXTURE2D(_GlobeCloudDist);

        struct CloudOut
        {
            float4 colour : SV_Target0;
            float dist : SV_Target1;
        };

        float CloudHit(float eye, float H, float b, bool inside)
        {
            float Rv = GLOBE_RV;
            float cc = (eye - H) * (2.0 * Rv + eye + H);
            float disc = b * b - cc;
            if (disc <= 0.0)
            {
                return -1.0;
            }

            float sq = sqrt(disc);
            if (inside)
            {
                return b > 0.0 ? -cc / (b + sq) : -b + sq;
            }

            return b < 0.0 ? cc / (-b + sq) : -1.0;
        }

        // The cloud at map point xy, s through the slab, read over a footprint of foot metres (the
        // pixel's, or half the march's step if longer: so a long step at a grazing angle reads the
        // drawn detail averaged over its length instead of one point of it). Returns
        // x density (0 to 1), y extinction per metre, z the local top (s at which this column of
        // cloud ends: theta rises with height), w the field's height over the threshold before the
        // density's smoothstep (where the read was cut short, a bound under it; -1 off the slab): the
        // shaft's face takes its form from this one's gradient, which does not flatten inside the cloud.
        float4 CloudDensity(float2 xy, float s, float foot, bool fine)
        {
            if (s < 0.0 || s > 1.0)
            {
                return float4(0.0, 0.0, 0.0, -1.0);
            }

            float2 uv = GlobeWxMapUV(xy);
            // The threshold from the cells' cover (map C), interpolated as a cover: map A's own
            // threshold, interpolated, runs off toward +6 where the cover thins out and drew the
            // maps' texels as squares on far edges. The office holds laid over it here, exactly (a
            // held clear heart is a shaft through the cloud, its wall sharp at its edge).
            // The clearing taken at this point's height above the cloud's base (s through the slab).
            GlobeHoldFx hold = GlobeHoldAt(xy, saturate(s) * (_GlobeWxCloud.y - _GlobeWxCloud.x));
            float theta0 = GlobeWxThreshold(GlobeHoldCover(hold, SAMPLE_TEXTURE2D_LOD(_GlobeWxMapC, sampler_GlobeWxMapC, uv, 0.0).b));
            float theta = theta0 + 2.2 * pow(saturate(s), 1.5);
            // The variance a read over the footprint has lost (the field and the detail averaged
            // away), put back as a wider edge: the cover stays about the field's, softer far off.
            // The coarsest detail (a 560 m tile) fades out between 40 and 120 m of footprint (8 to
            // 25 km off): farther, its tile repeats a few dozen pixels apart and showed as a regular
            // mesh across a far bank; the field, which never repeats, shapes the cloud there.
            float coarse = 1.0 - smoothstep(40.0, 120.0, foot);
            float lost = 0.9 * saturate(foot / 1500.0) + 0.5 * (1.0 - coarse);
            // The detail is zero-mean and bounded (at most 0.7, 1.12 or 1.37 with its finer scales):
            // where even the most of it cannot lift g over the threshold, there is no cloud to read.
            // Tried first on the plain field (one read; the B-spline's value lies within 0.4 of it,
            // the field holding no wave under three texels), then on the smooth one.
            float bound = (fine ? 1.37 : 0.7) * max(coarse, 0.5) + lost;
            float gPlain = GlobeWxField(xy);
            if (gPlain + 0.4 + bound <= 1.02 * theta)
            {
                return float4(0.0, 0.0, 0.0, (gPlain + 0.4 + bound) / 1.02 - theta);
            }

            // The field at full resolution (its textures already hold no wave under three texels),
            // the far one through a B-spline: no texel's corners in the cloud's edge.
            float2 qn = xy / _GlobeWxCentre.w;
            float g = max(abs(qn.x), abs(qn.y)) <= 0.88 ? gPlain : GlobeWxFieldSmooth(xy);
            if (g + bound <= 1.02 * theta)
            {
                return float4(0.0, 0.0, 0.0, (g + bound) / 1.02 - theta);
            }

            // Map A (the cells' depth and rain) only where there is cloud to read (most steps of a
            // sparse sky end above).
            float4 a = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapA, sampler_GlobeWxMapA, uv, 0.0);
            a.b = GlobeHoldRain(hold, a.b);
            float2 dxy = xy - _GlobeWxDrift.zw * _GlobeWindParams.x;
            // Each scale read at the mip its footprint (m) asks for, and faded out once it is under a
            // pixel. The two finer scales are read a little blurred (one and three mips up): the
            // noise's finest lattice in them, a few metres, showed as a regular mesh close by.
            float detail = 1.4 * coarse * (SAMPLE_TEXTURE2D_LOD(_GlobeWxNoise, sampler_GlobeWxNoise, dxy / 560.0, log2(max(1.0, foot / 4.4))).r - 0.5);
            if (fine && foot < 170.0)
            {
                detail += 0.84 * (SAMPLE_TEXTURE2D_LOD(_GlobeWxNoise, sampler_GlobeWxNoise, dxy / 170.0 + 0.37, 1.0 + log2(max(1.0, foot / 1.33))).g - 0.5) * (1.0 - smoothstep(60.0, 170.0, foot));
                if (foot < 52.0)
                {
                    detail += 0.49 * (SAMPLE_TEXTURE2D_LOD(_GlobeWxNoise, sampler_GlobeWxNoise, dxy / 52.0 + 0.71, 3.0 + log2(max(1.0, foot / 0.41))).b - 0.5) * (1.0 - smoothstep(20.0, 52.0, foot));
                }
            }

            float gd = (g + detail) / 1.02;
            float dens = smoothstep(-lost, 0.35 + lost, gd - theta);
            // Thickness varies at the cells' scale: extinction grows with g (log-normal, mean kept
            // for g ~ N(0, 1): exp(1.2 g - 0.72)), so a storm has dense, dark cores where g is
            // high (where the rain falls) and thinner skirts.
            float thickening = exp(1.2 * g - 0.72);
            float sTop = pow(saturate((gd - theta0) / 2.2), 0.6667);
            return float4(dens, thickening * a.g / max(_GlobeWxCloud.y - _GlobeWxCloud.x, 50.0), sTop, gd - theta);
        }

        // The map point and height through the slab of a point P (the walked view's frame).
        float2 CloudPlace(float3 P, out float s, out float3 xh)
        {
            float Rv = GLOBE_RV;
            float3 Q = P - float3(0.0, -Rv, 0.0);
            float r = length(Q);
            s = (r - Rv - _GlobeWxCloud.x) / max(_GlobeWxCloud.y - _GlobeWxCloud.x, 50.0);
            float hl = length(Q.xz);
            float ground = Rv * atan2(hl, Q.y);
            float3 b = hl > 1e-3 ? normalize(Q.x * _GlobeE + Q.z * _GlobeN) : _GlobeN;
            float a = ground / GLOBE_RW;
            xh = cos(a) * _GlobeC + sin(a) * b;
            return GlobeWxMapXY(xh);
        }

        // The view ray through uv (unit, the walked view's frame), from the far plane.
        float3 CloudRay(float2 uv)
        {
            #if UNITY_REVERSED_Z
                float far = 0.0;
            #else
                float far = 1.0;
            #endif
            return normalize(ComputeWorldSpacePosition(uv, far, UNITY_MATRIX_I_VP) - _WorldSpaceCameraPos);
        }

        // The rain and steam under the cloud stand in front of it (the sky's veil lies behind the cloud
        // as it is drawn: GlobeSky.shader): the veil along this ray laid over the composited cloud c
        // (premultiplied colour, transmittance in a), so V + Tv (cloud + Tc sky) comes out of the
        // blend (One, SrcAlpha). At full resolution, after the march's accumulation over frames, so
        // the rain's grain falls and does not smear.
        float4 CloudFrontVeil(float2 uv, float4 c)
        {
            if (_GlobeWxProbe.x > 0.5 && _GlobeWxProbe.x < 5.5)
            {
                // (A capture's probe: no cloud over the sky's veil.)
                return float4(0.0, 0.0, 0.0, 1.0);
            }

            // (No cloud here to stand in front of: the sky's own veil is behind nothing.)
            if (_GlobeWxCloud.w < 0.5 || c.a > 0.995)
            {
                return c;
            }

            float4 veil = GlobeWxSkyVeil(CloudRay(uv), true);
            c.rgb = (1.0 - veil.a) * c.rgb + (1.0 - c.a) * veil.a * veil.rgb;
            return c;
        }

        // Where the view ray rd crosses the slab: from t0 to t1 (m), false if it does not (or the
        // camera is above it).
        bool CloudSpan(float3 rd, out float t0, out float t1)
        {
            float eye = _GlobeRadii.z;
            float base = _GlobeWxCloud.x, top = _GlobeWxCloud.y;
            float b = (GLOBE_RV + eye) * rd.y;
            t0 = -1.0;
            t1 = -1.0;
            if (eye < base)
            {
                t0 = CloudHit(eye, base, b, true);
                t1 = CloudHit(eye, top, b, true);
            }
            else if (eye < top)
            {
                t0 = 0.0;
                t1 = CloudHit(eye, top, b, true);
                float tb = CloudHit(eye, base, b, false);
                if (tb > 0.0)
                {
                    t1 = min(t1, tb);
                }
            }
            else
            {
                return false;
            }

            t1 = min(t1, 45000.0);
            return t0 >= 0.0 && t1 > t0;
        }

        // sceneDepth: read the scene's depth (from _BlitTexture) and stop each ray at what it meets;
        // else march to the slab's far side and let the composite's depth test hide what stands in front.
        float4 March(float2 uv, float2 positionCS, bool sceneDepth, out float dist)
        {
            dist = 0.0;
            float3 ro = _WorldSpaceCameraPos;
            float3 rd;
            float sceneT = 1.0e9;
            if (sceneDepth)
            {
                float raw = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_PointClamp, uv).r;
                #if UNITY_REVERSED_Z
                    bool sky = raw <= 1e-7;
                    float depth = raw;
                #else
                    bool sky = raw >= 1.0 - 1e-7;
                    float depth = lerp(UNITY_NEAR_CLIP_VALUE, 1.0, raw);
                #endif
                float3 wp = ComputeWorldSpacePosition(uv, depth, UNITY_MATRIX_I_VP);
                rd = normalize(wp - ro);
                sceneT = sky ? 1.0e9 : length(wp - ro);
            }
            else
            {
                rd = CloudRay(uv);
            }

            float t0, t1;
            if (!GlobeWxCloudOn() || !CloudSpan(rd, t0, t1) || ((uint)_GlobeWxCostProbe.w & 4u) != 0u)
            {
                return float4(0.0, 0.0, 0.0, 1.0);
            }

            float base = _GlobeWxCloud.x, top = _GlobeWxCloud.y;
            t1 = min(t1, sceneT);
            if (t1 <= t0)
            {
                return float4(0.0, 0.0, 0.0, 1.0);
            }

            // The light is the camera's place's: the sun, or the moon once the sun is down. (The
            // walked globe is small: lit from where each ray met the slab, kilometres round it, the
            // far cloud took a sun up to twenty degrees higher or lower than the camera's, pink or
            // bright against a dark horizon.) Its colours are fetched only if the ray meets cloud;
            // the march sums the direct light's share and the diffuse light's apart.
            float3 xh0 = _GlobeC;
            float se = dot(xh0, _GlobeSun);
            bool byMoon = se < -0.05;
            float3 lightDir = byMoon ? normalize(GlobeToView(normalize(_GlobeMoonPos.xyz - xh0))) : normalize(_GlobeSunView);
            float cosT = dot(rd, lightDir);
            float phase = 0.75 + 1.8 * pow(saturate(cosT), 12.0);

            // Steps by the path through the slab: about one per 0.4 of its depth (at least 150 m),
            // from 0.75 x _GlobeCloudParams.y straight up to 1.5 x at a grazing angle, and to 3 x
            // with the eye in the slab or within 200 m under it, where every ray runs a long way in
            // the cloud (too few steps there, the march's offsets showed as a mesh and its edges
            // as steps). In the slab the march stops 12 km out (the fog's veil has the rest).
            float thick = max(top - base, 50.0);
            float nBase = _GlobeCloudParams.y;
            bool nearSlab = _GlobeRadii.z > base - 200.0;
            if (_GlobeRadii.z >= base)
            {
                t1 = min(t1, t0 + 12000.0);
            }

            int n = (int)clamp(round((t1 - t0) / max(0.4 * thick, 150.0)), max(4.0, 0.75 * nBase), (nearSlab ? 3.0 : 1.5) * nBase);
            // The step's offset: white noise per texel and per frame, which the accumulation over
            // frames averages away. (A regular pattern, ordered or interleaved, showed through as
            // rows of dots on a far bank and as square teeth along cloud edges.)
            uint hseed = (uint)positionCS.x * 1973u + (uint)positionCS.y * 9277u + (uint)_GlobeCloudParams.x * 26699u;
            hseed = (hseed ^ 61u) ^ (hseed >> 16);
            hseed *= 9u;
            hseed = hseed ^ (hseed >> 4);
            hseed *= 0x27d4eb2du;
            hseed = hseed ^ (hseed >> 15);
            float jitter = (hseed & 0xffffffu) / 16777216.0;
            float dt = (t1 - t0) / n;
            float lstep = min(0.35 * thick, 800.0);
            float footPerMetre = 0.0047;
            // The finer detail only from below the slab: in the cloud (fog on high ground, a base at
            // the ground) it is metres away, and its noise's lattice showed as a regular mesh.
            bool fineDetail = _GlobeRadii.z < base;
            float T = 1.0, first = -1.0, distSum = 0.0, distW = 0.0;
            float byLight = 0.0, bySky = 0.0, byWallSun = 0.0, byWallEven = 0.0, byWall = 0.0;
            int empty = 0;
        #if defined(GLOBE_HOLD_WALL)
            // The sun in the maps' frame (east, north, up), for a hold's shaft's inner face.
            float3 sunENU = normalize(float3(dot(_GlobeSun, _GlobeWxEast.xyz), dot(_GlobeSun, _GlobeWxNorth.xyz), dot(_GlobeSun, _GlobeC)));
        #endif
            [loop] for (int i = 0; i < n; i++)
            {
                float t = t0 + (i + jitter) * dt;
                float3 P = ro + rd * t;
                float s;
                float3 xh;
                float2 xy = CloudPlace(P, s, xh);
                // A step whose tile of the maps (and its neighbours) holds no cloud takes no work (the
                // coarse map, one fetch), asked at the first step and after each empty one; in cloud,
                // the march is as it was.
                if (_GlobeWxGrainParams.y > 0.5 && (i == 0 || empty >= 1) && SAMPLE_TEXTURE2D_LOD(_GlobeWxCoverMax, sampler_GlobeWxCoverMax, GlobeWxMapUV(xy), 0.0).r < 0.0005)
                {
                    continue;
                }

                // (In the cloud the footprint is at least 150 m: the detail's finest lattice, metres
                // off, showed as a regular mesh.)
                float foot = max(max(t * footPerMetre, 0.5 * dt), fineDetail ? 0.0 : 150.0);
                float4 d = CloudDensity(xy, s, foot, fineDetail);
                if (d.x <= 0.002)
                {
                    empty++;
                    continue;
                }

                empty = 0;

                if (first < 0.0)
                {
                    first = t;
                }

                float sigma = d.y * d.x;
                float sl;
                float3 xl;
                float4 dl = CloudDensity(CloudPlace(P + lightDir * lstep, sl, xl), sl, foot, false);
                float tauL = (d.y * d.x + dl.y * dl.x) * 0.5 * lstep;
                float powder = lerp(1.0, 1.0 - exp(-2.0 * sigma * 60.0), 0.5 * (1.0 - cosT));
                // The body's light straight in (Beer's law toward it, the powder term, the forward
                // lobe), and the diffuse light: the sun's and the sky's, multiply scattered down
                // through the cloud above this point (two-stream transmission of the optical depth
                // over it, up to this column's own top: 1 / (1 + 0.1125 tau)). So a base under a
                // deep column is dark and one under a thin column or a gap's edge is bright, and a
                // base is never lit as if it were a top.
                float tauAbove = 0.8 * sigma / max(d.x, 1e-3) * thick * max(d.z - s, 0.0);
                float diffuse = 1.0 / (1.0 + 0.1125 * tauAbove);
                float te = exp(-sigma * dt);
                // A hold's shaft's inner face takes the cavity's light (HoldShaftLight.FaceLight): the sun
                // on the face by its cosine, through what cloud lies toward the sun, and the even light
                // (the sky's and the inter-reflected) as its floor.
                // (Compiled in only while a shaft is near the camera: GlobeWeather sets GLOBE_HOLD_WALL.)
                float shell = 0.0;
            #if defined(GLOBE_HOLD_WALL)
                float3 faceN;
                shell = GlobeHoldWallShell(xy, saturate(s) * (_GlobeWxCloud.y - _GlobeWxCloud.x), faceN);
                if (shell > 0.0)
                {
                    // The face's form: its local facing from the cloud's own field's gradient (three more
                    // reads, 40 m east, north and up), so lumps turned to the sun take more of it and
                    // hollows fall toward the even light, about the smooth face's cosine (the facing's
                    // mean held at the face's: the face's mean light stays the cavity's). (Through the
                    // cloud toward the sun from here only: the face's own depth is the face.)
                    float cosFace = max(dot(faceN, sunENU), 0.0);
                    float facing = 1.0;
                    if (_GlobeHoldWallForm.x > 0.0)
                    {
                        const float gstep = 40.0;
                        float3 grad = float3(
                            CloudDensity(xy + float2(gstep, 0.0), s, foot, fineDetail).w - d.w,
                            CloudDensity(xy + float2(0.0, gstep), s, foot, fineDetail).w - d.w,
                            CloudDensity(xy, s + gstep / thick, foot, fineDetail).w - d.w);
                        // The field rises steeply out through the face (the hold's cover): its gradient's
                        // part along the smooth face's normal stands for the face itself, and what lies
                        // across it for the lumps; the local normal is the face's, tilted by that slope
                        // (held under 63 degrees).
                        float3 up = -grad;
                        float along = dot(up, faceN);
                        float3 tilt = along > 1e-5 ? (up - along * faceN) / along : float3(0.0, 0.0, 0.0);
                        float tl = length(tilt);
                        tilt *= tl > 2.0 ? 2.0 / tl : 1.0;
                        float3 nLocal = normalize(faceN + tilt);
                        facing = max(0.0, 1.0 + _GlobeHoldWallForm.x * (max(dot(nLocal, sunENU), 0.0) - cosFace) + _GlobeHoldWallForm.y);
                    }

                    byWallSun += T * (1.0 - te) * shell * _GlobeHoldWall.x * cosFace * facing * exp(-dl.y * dl.x * lstep);
                    byWallEven += T * (1.0 - te) * shell * _GlobeHoldWall.y;
                    byWall += T * (1.0 - te) * shell;
                }
            #endif
                byLight += T * (1.0 - te) * exp(-tauL) * powder * phase * 0.65 * (1.0 - shell);
                bySky += T * (1.0 - te) * diffuse * (1.0 - shell);
                distSum += T * (1.0 - te) * t;
                distW += T * (1.0 - te);
                T *= te;
                if (T < 0.01)
                {
                    break;
                }
            }

            if (first < 0.0)
            {
                return float4(0.0, 0.0, 0.0, 1.0);
            }

            dist = distSum / max(distW, 1e-6);
            if (_GlobeWxProbe.x > 5.5 && _GlobeWxProbe.x < 6.5)
            {
                // (A capture's probe: the wall's share of what the march met, over the scene's veil.)
                return float4(byWall, byWall, 0.0, T);
            }

            float3 amb, sunL, moonL, toMoon;
            GlobeLightTerms(xh0, xh0, amb, sunL, moonL, toMoon);
            float3 level = sunL * max(se, 0.0) + moonL * max(dot(toMoon, xh0), 0.0);
            // (0.7: a figure set, not derived, to hold a storm's base under the eye's shoulder; the
            // isotropic figure, flux through the base over pi, would be 1.)
            float3 C = (byMoon ? moonL : sunL) * byLight + (amb + level) * 0.7 * bySky;
        #if defined(GLOBE_HOLD_WALL)
            if (byWallSun + byWallEven > 0.0)
            {
                // In multiples of the open sky's mean radiance as drawn (its own colours, at the sky's gain).
                float skyMean = dot(GlobeLin(lerp(_GlobeHazeColorOpen, _GlobeSkyZenithOpen, 0.85) * GlobeSkyGain()), float3(0.2126, 0.7152, 0.0722));
                float3 sunCol = sunL / max(dot(sunL, float3(0.2126, 0.7152, 0.0722)), 1e-6);
                C += skyMean * (byWallSun * sunCol + byWallEven * float3(0.97, 1.0, 1.03));
            }
        #endif

            // Far off the cloud takes the horizon's colour, and beyond 20 km it thins into it.
            float3 hz = GlobeLin(_GlobeHazeColor * GlobeSkyGain());
            float haze = 1.0 - exp(-first / 16000.0);
            C = lerp(C, (1.0 - T) * hz, haze);
            float keep = exp(-max(first - 12000.0, 0.0) / 8000.0);
            return float4(C * keep, 1.0 - (1.0 - T) * keep);
        }

        // The low-resolution cloud read through a cubic B-spline (four bilinear reads): a lone
        // texel of cloud shows as a round soft puff, an edge as a curve, not soft squares.
        float4 CloudBSpline(float2 uv)
        {
            float2 size = _GlobeCloudParams.zw;
            float2 p = uv * size - 0.5;
            float2 i0 = floor(p);
            float2 f = p - i0;
            float2 f2 = f * f, f3 = f2 * f;
            float2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
            float2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
            float2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
            float2 w3 = f3 / 6.0;
            float2 g0 = w0 + w1, g1 = w2 + w3;
            float2 h0 = (i0 - 1.0 + w1 / g0 + 0.5) / size;
            float2 h1 = (i0 + 1.0 + w3 / g1 + 0.5) / size;
            return g0.y * (g0.x * SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_LinearClamp, float2(h0.x, h0.y), 0.0) + g1.x * SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_LinearClamp, float2(h1.x, h0.y), 0.0))
                + g1.y * (g0.x * SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_LinearClamp, float2(h0.x, h1.y), 0.0) + g1.x * SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_LinearClamp, float2(h1.x, h1.y), 0.0));
        }

        CloudOut FragMarch(Varyings input)
        {
            CloudOut o;
            o.colour = March(input.texcoord, input.positionCS.xy, true, o.dist);
            return o;
        }

        CloudOut FragMarchFree(Varyings input)
        {
            CloudOut o;
            o.colour = March(input.texcoord, input.positionCS.xy, false, o.dist);
            return o;
        }

        // The lens (GlobeLens) with a stated basis: where a walked point stood in last frame's view.
        float3 CloudLensWith(float3 xh, float h, float3 C, float3 E, float3 N)
        {
            float3 D = xh - C;
            float aw = 2.0 * asin(min(1.0, 0.5 * length(D)));
            float sGround = GLOBE_RW * aw;
            float3 t = D - dot(D, C) * C;
            float tl = length(t);
            float2 dir = tl > 1e-9 ? float2(dot(t, E), dot(t, N)) / tl : float2(0.0, 0.0);
            float av = sGround / GLOBE_RV;
            float sh = sin(0.5 * av);
            float H = (GLOBE_RV + h) * sin(av);
            return GlobeToUnity(float3(H * dir.x, h - 2.0 * (GLOBE_RV + h) * sh * sh, -H * dir.y));
        }

        // The accumulation over frames, at the march's resolution: this frame's march blended into
        // the history, which is first carried to where this pixel's cloud stood last frame (the
        // camera's turn and walk through the lens, and the cloud's drift with the wind) and then
        // held within the range of this frame's 3 x 3 neighbourhood, so nothing ghosts when the
        // view turns or the weather changes fast. A scrub or tape change starts it over.
        float4 FragAccumulate(Varyings input) : SV_Target
        {
            float2 uv = input.texcoord;
            float2 size = _GlobeCloudParams.zw;
            float4 cur = SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_PointClamp, uv, 0.0);
            bool reset = _GlobeCloudTaa.y > 0.5;

            // The new frame's 3 x 3 neighbourhood: its weighted mean is what goes into the history
            // (the march's per-texel noise averaged there before it is blended in: the frame-to-
            // frame flicker falls with it), and its mean and spread bound the history.
            float4 mn = cur, mx = cur, m1 = 0.0, m2 = 0.0, avg = 0.0;
            float wsum = 0.0;
            [unroll] for (int k = 0; k < 9; k++)
            {
                float2 o = float2(k % 3 - 1, k / 3 - 1);
                float4 c = SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_PointClamp, uv + o / size, 0.0);
                mn = min(mn, c);
                mx = max(mx, c);
                m1 += c;
                m2 += c * c;
                // (Each weighed down by its own brightness, 1 / (1 + luminance): a rare bright
                // sample is not let flash through the history.)
                float w = (2.0 - abs(o.x)) * (2.0 - abs(o.y)) / (1.0 + dot(c.rgb, float3(0.2126, 0.7152, 0.0722)));
                avg += w * c;
                wsum += w;
            }

            avg /= wsum;
            // A neighbourhood wholly clear: the box below closes on clear, so the history is clear
            // whatever it held (no reprojection or history read needed).
            if (reset || (mn.a >= 1.0 && max(mx.r, max(mx.g, mx.b)) <= 0.0))
            {
                return avg;
            }

            float4 mu = m1 / 9.0;
            float4 sigma = sqrt(max(m2 / 9.0 - mu * mu, 0.0));
            // (Wide enough, mean +- ClampSigma sigma or the neighbourhood's range, whichever is wider,
            // that a settled history is seldom clipped by one frame's noise: a tighter box clipped
            // it to a different noisy bound each frame, and that was most of the frame-to-frame
            // flicker in a still view.)
            float4 lo = min(mn, mu - _GlobeCloudClamp * sigma), hi = max(mx, mu + _GlobeCloudClamp * sigma);

            // Where this pixel's cloud stands: along its ray at the cloud's mean distance (far, for
            // a clear pixel), as a walked point and a height.
            float dist = SAMPLE_TEXTURE2D_LOD(_GlobeCloudDist, sampler_PointClamp, uv, 0.0).r;
            float3 rd = CloudRay(uv);
            float3 P = _WorldSpaceCameraPos + rd * (dist > 1.0 ? dist : 20000.0);
            float sSlab;
            float3 xh;
            CloudPlace(P, sSlab, xh);
            float h = length(P - float3(0.0, -GLOBE_RV, 0.0)) - GLOBE_RV;
            // Last frame the cloud stood up-wind by its drift.
            xh = normalize(xh - (_GlobeWxEast.xyz * _GlobeCloudTaa.z + _GlobeWxNorth.xyz * _GlobeCloudTaa.w) / GLOBE_RW);
            float3 Pprev = CloudLensWith(xh, h, _GlobeCloudPrevC.xyz, _GlobeCloudPrevE.xyz, _GlobeCloudPrevN.xyz);
            float4 cc = mul(_GlobeCloudCurVP, float4(P, 1.0));
            float4 cp = mul(_GlobeCloudPrevVP, float4(Pprev, 1.0));
            // Which way the projection's y runs against uv (it flips on some targets): from a ray
            // above the centre.
            float4 cref = mul(_GlobeCloudCurVP, float4(_WorldSpaceCameraPos + CloudRay(float2(0.5, 0.9)) * 100.0, 1.0));
            float sy = cref.y / cref.w > 0.0 ? 1.0 : -1.0;
            float2 uvPrev = uv + 0.5 * (cp.xy / max(cp.w, 1e-6) - cc.xy / max(cc.w, 1e-6)) * float2(1.0, sy);
            if (cp.w <= 0.0 || any(uvPrev < 0.0) || any(uvPrev > 1.0))
            {
                return avg;
            }

            // Catmull-Rom (nine bilinear reads): a bilinear read, repeated frame after frame while
            // the view turns, blurs the history away.
            float2 sp = uvPrev * size - 0.5;
            float2 t1 = floor(sp) + 0.5;
            float2 f = sp + 0.5 - t1;
            float2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
            float2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
            float2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
            float2 w3 = f * f * (-0.5 + 0.5 * f);
            float2 w12 = w1 + w2;
            float2 tc0 = (t1 - 1.0) / size, tc3 = (t1 + 2.0) / size, tc12 = (t1 + w2 / w12) / size;
            float4 hist = 0.0;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc0.x, tc0.y), 0.0) * w0.x * w0.y;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc12.x, tc0.y), 0.0) * w12.x * w0.y;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc3.x, tc0.y), 0.0) * w3.x * w0.y;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc0.x, tc12.y), 0.0) * w0.x * w12.y;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc12.x, tc12.y), 0.0) * w12.x * w12.y;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc3.x, tc12.y), 0.0) * w3.x * w12.y;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc0.x, tc3.y), 0.0) * w0.x * w3.y;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc12.x, tc3.y), 0.0) * w12.x * w3.y;
            hist += SAMPLE_TEXTURE2D_LOD(_GlobeCloudHistory, sampler_LinearClamp, float2(tc3.x, tc3.y), 0.0) * w3.x * w3.y;
            hist = clamp(hist, lo, hi);
            return lerp(hist, avg, _GlobeCloudTaa.x);
        }

        // At the march's own resolution: a 3 x 3 binomial.
        float4 FragBlurFree(Varyings input) : SV_Target
        {
            float2 size = _GlobeCloudParams.zw;
            float4 sum = 0.0;
            float wsum = 0.0;
            // The binomial 3 x 3 (1 2 1 each way): the accumulation has taken the march's noise;
            // this only softens the low resolution's texels.
            [unroll] for (int k = 0; k < 9; k++)
            {
                float2 o = float2(k % 3 - 1, k / 3 - 1);
                float w = (2.0 - abs(o.x)) * (2.0 - abs(o.y));
                sum += w * SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_PointClamp, input.texcoord + o / size, 0.0);
                wsum += w;
            }

            return sum / wsum;
        }

        // Laid over the scene at the depth where the ray enters the slab: the scene's own depth test
        // then hides the cloud behind whatever stands nearer (a hill below the base, a tree, a roof)
        // and shows it over what the slab reaches first (a hilltop in the cloud).
        float4 FragCompositeFree(Varyings input, out float depthOut : SV_Depth) : SV_Target
        {
            float2 uv = input.texcoord;
            float4 c = SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_LinearClamp, uv, 0.0);
            float3 rd = CloudRay(uv);
            float t0, t1;
            if (c.a > 0.998 || !CloudSpan(rd, t0, t1))
            {
                discard;
            }

            c = CloudFrontVeil(uv, CloudBSpline(uv));

            // The entry's depth as the depth buffer holds it: its distance along the view axis (the
            // far plane's point on this ray gives the ray's slant), through _ZBufferParams.
            #if UNITY_REVERSED_Z
                float farDevice = 0.0;
            #else
                float farDevice = 1.0;
            #endif
            float slant = _ProjectionParams.z / length(ComputeWorldSpacePosition(uv, farDevice, UNITY_MATRIX_I_VP) - _WorldSpaceCameraPos);
            float eyeDepth = max(t0, 0.3) * slant;
            depthOut = (1.0 / eyeDepth - _ZBufferParams.w) / _ZBufferParams.z;
            // Dithered by a step of the colour target (R11G11B10): its steps showed as contours in
            // the cloud's smooth greys.
            c.rgb = GlobeDitherHdr(c.rgb, input.positionCS.xy);
            return c;
        }

        // The camera in or above the slab (the march stopped each ray at the scene's depth): the
        // same blur and B-spline as below it, laid over the scene without a depth test. (Weighted
        // by the scene's depth read here through SampleSceneDepth, these passes showed the cloud as
        // blocks and its march's pattern as a mesh: the weights went astray.)
        float4 FragBlur(Varyings input) : SV_Target
        {
            return FragBlurFree(input);
        }

        float4 FragComposite(Varyings input) : SV_Target
        {
            float2 uv = input.texcoord;
            if (SAMPLE_TEXTURE2D_X_LOD(_BlitTexture, sampler_LinearClamp, uv, 0.0).a > 0.998)
            {
                discard;
            }

            float4 c = CloudFrontVeil(uv, CloudBSpline(uv));
            c.rgb = GlobeDitherHdr(c.rgb, input.positionCS.xy);
            return c;
        }
        ENDHLSL

        Pass
        {
            Name "GlobeCloudMarch"
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment FragMarch
            #pragma multi_compile_local _ GLOBE_HOLD_WALL
            ENDHLSL
        }

        Pass
        {
            Name "GlobeCloudBlur"
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment FragBlur
            ENDHLSL
        }

        Pass
        {
            Name "GlobeCloudComposite"
            Blend One SrcAlpha
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment FragComposite
            ENDHLSL
        }

        Pass
        {
            Name "GlobeCloudMarchFree"
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment FragMarchFree
            #pragma multi_compile_local _ GLOBE_HOLD_WALL
            ENDHLSL
        }

        Pass
        {
            Name "GlobeCloudBlurFree"
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment FragBlurFree
            ENDHLSL
        }

        Pass
        {
            Name "GlobeCloudCompositeFree"
            Blend One SrcAlpha
            ZTest LEqual
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment FragCompositeFree
            ENDHLSL
        }

        Pass
        {
            Name "GlobeCloudAccumulate"
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment FragAccumulate
            #pragma multi_compile_local _ GLOBE_HOLD_WALL
            ENDHLSL
        }

        // The sky's veil's table (GlobeCommon.hlsl GlobeWxSkyVeilParts), bearing by sqrt(elevation /
        // 90 degrees): drawn by GlobeWeather each frame so the sky and this composite read one fetch.
        Pass
        {
            Name "GlobeWxSkyVeilTable"
            ZTest Always
            ZWrite Off
            Cull Off

            HLSLPROGRAM
            #pragma vertex VertTable
            #pragma fragment FragTable

            struct TableAttributes
            {
                float4 positionOS : POSITION;
                float2 uv : TEXCOORD0;
            };

            struct TableVaryings
            {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
            };

            TableVaryings VertTable(TableAttributes v)
            {
                TableVaryings o;
                o.positionCS = float4(v.uv * 2.0 - 1.0, 0.5, 1.0);
                o.uv = v.uv;
                return o;
            }

            float4 FragTable(TableVaryings i) : SV_Target
            {
                if (GlobeWxSkyVeilOff())
                {
                    return 0.0;
                }

                float e = i.uv.y * i.uv.y * 1.5707963;
                return GlobeWxSkyVeilParts(i.uv.x, tan(min(e, 1.55)));
            }
            ENDHLSL
        }
    }
}
