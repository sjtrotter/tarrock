// The sky dome round the camera (bench SKY_V / SKY_F). Walked view (_SkyMode 0): its horizon
// sits at the drawn dip, its colours follow the sun at the camera's own place, the sun and the
// moon stand where the sky query puts them, lifted by the air's bending near the horizon
// (moon phase from its own lit side, red when the world's shadow covers it), and the stars
// turn with the spin angle. The sun is a disc of its true width with a hard edge; the moon
// lies in front of it and hides it where they overlap (an eclipse). Space (_SkyMode 1, the
// orrery): black, stars and the sun only. Drawn first, behind everything.
Shader "Tarrock/Globe/Sky"
{
    Properties
    {
        _SkyMode ("Mode (0 walked, 1 space)", Float) = 0
    }

    SubShader
    {
        Tags { "RenderType" = "Background" "RenderPipeline" = "UniversalPipeline" "Queue" = "Background" "PreviewType" = "Skybox" }

        Pass
        {
            Name "GlobeSky"
            Tags { "LightMode" = "UniversalForward" }
            Cull Off
            ZWrite Off
            ZTest Always

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex Vert
            #pragma fragment Frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "GlobeCommon.hlsl"

            CBUFFER_START(UnityPerMaterial)
                float _SkyMode;
            CBUFFER_END

            float3 _GlobeSkyZenith;
            // (The sky's own colours, _GlobeSkyZenithOpen and the rest, are GlobeCommon.hlsl's: the cloud
            // over the sky is drawn where it is, and the far sky past the cloud's drawn reach is greyed by
            // the cover where each ray meets the cloud's base, OvercastFar.)
            float3 _GlobeSkyDisc;
            float4 _GlobeSunDisc;    // walked view, Unity frame: xyz = where the disc is drawn (lifted by the air), w = its angular radius (rad)
            float _GlobeDip;
            float3 _GlobeMoonView;   // walked view, Unity frame
            float4 _GlobeMoonParams; // x = angular radius (rad), y = world's shadow on it (the readout's; drawn per point below), z = shown, w = daylight
                                     // (_GlobeMoonView is where the moon is drawn: lifted by the air like the sun)
            float4 _GlobeMoonCentre; // xyz = the moon's centre from the world's centre, view axes, world radii; w = its radius
            float4 _GlobeUmbra;      // x = the umbra's tip behind the world's centre, y = tan of its half-angle, z = tan of the sun's angular radius
            float _GlobeSpin;
            float _GlobeStarK;
            // The walked view's stars on the same scale as all light (GlobeFarLight): a star's
            // middle is drawn at this x (its brightness to the 2.2nd power) / its size squared,
            // linear: pi x game units per lux x the brightest star's lux / the shape's area.
            float _GlobeStarScale;
            float3 _GlobeSunSpace;   // orrery: the sun's direction in Unity world
            TEXTURE2D(_GlobeMoonTex);  // Moon_Albedo.png: equirectangular, display values
            SAMPLER(sampler_GlobeMoonTex);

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
                float3 p = _WorldSpaceCameraPos + v.positionOS * 10.0;
                o.positionCS = TransformWorldToHClip(p);
                o.dir = v.positionOS;
                return o;
            }

            // Stars fixed among the stars (inertial frame): ground = inertial turned by +spin about +Y.
            float Stars(float3 ground)
            {
                // inertial = ground turned by -spin about +Y (SkyAnswer.SpinAngle).
                float c = cos(-_GlobeSpin), s = sin(-_GlobeSpin);
                float3 d = float3(ground.x * c + ground.z * s, ground.y, ground.z * c - ground.x * s);
                float3 p = d * 70.0;
                float3 cell = floor(p);
                float pick = GlobeHash13(cell + 0.37);
                if (pick < 0.955)
                {
                    return 0.0;
                }

                float3 star = cell + float3(GlobeHash13(cell + 1.7), GlobeHash13(cell + 5.3), GlobeHash13(cell + 9.1));
                float ang = acos(clamp(dot(d, normalize(star)), -1.0, 1.0));
                float size = 0.0009 + 0.0012 * GlobeHash13(cell + 3.3);
                return smoothstep(size, size * 0.35, ang) * (0.35 + 0.65 * (pick - 0.955) / 0.045);
            }

            // The same star field as light (walked view): each star's middle at its share of the
            // brightest star's lux (its old display brightness to the 2.2nd power) over its drawn
            // solid angle, so its light at the eye is that share of GlobeFarLight.BrightestStarLux.
            float StarLight(float3 ground)
            {
                float c = cos(-_GlobeSpin), s = sin(-_GlobeSpin);
                float3 d = float3(ground.x * c + ground.z * s, ground.y, ground.z * c - ground.x * s);
                float3 p = d * 70.0;
                float3 cell = floor(p);
                float pick = GlobeHash13(cell + 0.37);
                if (pick < 0.955)
                {
                    return 0.0;
                }

                float3 star = cell + float3(GlobeHash13(cell + 1.7), GlobeHash13(cell + 5.3), GlobeHash13(cell + 9.1));
                float ang = acos(clamp(dot(d, normalize(star)), -1.0, 1.0));
                float size = 0.0009 + 0.0012 * GlobeHash13(cell + 3.3);
                float brightness = 0.35 + 0.65 * (pick - 0.955) / 0.045;
                return smoothstep(size, size * 0.35, ang) * pow(brightness, 2.2) / (size * size);
            }

            // The far sky greyed by the cloud it lies behind: where this ray meets the cloud's base, the
            // maps' cover there, as far as the cloud's own drawing has thinned away (GlobeCloud.shader:
            // from 12 km, 8 km scale); near rays are left to the drawn cloud. (Display colour.)
            float3 OvercastFar(float3 c, float3 d)
            {
                if (_GlobeWxNorth.w < 0.5 || _GlobeWxCloud.z < 0.5 || _SkyMode > 0.5 || _GlobeWxGrainParams.z > 0.5)
                {
                    return c;
                }

                float hl = length(d.xz);
                float tanE = d.y / max(hl, 1e-4);
                float rise = max(_GlobeWxCloud.x - _GlobeRadii.z, 1.0);
                float sBase = tanE <= 0.0 ? 30000.0 : 2.0 * rise / (tanE + sqrt(tanE * tanE + 2.0 * rise / GLOBE_RV));
                float slantD = sBase * sqrt(1.0 + max(tanE, 0.0) * max(tanE, 0.0));
                float thinned = 1.0 - exp(-max(slantD - 12000.0, 0.0) / 8000.0);
                if (thinned < 0.002)
                {
                    return c;
                }

                float3 bdir = hl > 1e-4 ? normalize(d.x * _GlobeE + d.z * _GlobeN) : _GlobeN;
                float2 xy = GlobeWxMapXY(_GlobeC) + float2(dot(bdir, _GlobeWxEast.xyz), dot(bdir, _GlobeWxNorth.xyz)) * min(sBase, 29000.0);
                float2 uv = GlobeWxMapUV(xy);
                float cover = saturate(SAMPLE_TEXTURE2D_LOD(_GlobeWxMapC, sampler_GlobeWxMapC, uv, 0.0).b);
                float tauIn = SAMPLE_TEXTURE2D_LOD(_GlobeWxMapA, sampler_GlobeWxMapA, uv, 0.0).g;
                float grey = dot(c, float3(0.2126, 0.7152, 0.0722)) * (0.55 + 0.45 * sqrt(1.0 / (1.0 + 0.1125 * tauIn)));
                return lerp(c, grey * float3(0.95, 1.0, 1.05), cover * thinned);
            }

            half4 Frag(Varyings i) : SV_Target
            {
                float3 d = normalize(i.dir);
                float3 c;
                if (_SkyMode > 0.5)
                {
                    float3 ground = GlobeToUnity(d); // the flip is its own inverse
                    c = float3(0.004, 0.005, 0.012) + Stars(ground) * float3(0.9, 0.92, 1.0);
                    float sd = max(dot(d, normalize(_GlobeSunSpace)), 0.0);
                    c += float3(1.0, 0.95, 0.86) * _GlobeSunTint * (pow(sd, 3000.0) * 3.0 + pow(sd, 200.0) * 0.25);
                    return half4(GlobeOutput(GlobeLin(c)), 1.0);
                }

                // The eye adapts to the ground's light; the sky is let brighten only part as far,
                // so a night sky stays a night sky (GlobeSkyLight.Exposure).
                float exposure = _GlobeExposure > 0.0 ? _GlobeExposure : 1.0;
                float skyGain = GlobeSkyGain();
                float el = asin(clamp(d.y, -1.0, 1.0)) + _GlobeDip;
                float t = saturate(el / 1.2);
                float2 hz = d.xz, sz = _GlobeSunView.xz;
                float side = (length(hz) > 1e-4 && length(sz) > 1e-4) ? max(dot(normalize(hz), normalize(sz)), 0.0) : 0.0;
                float3 hor = lerp(_GlobeHazeColorOpen, _GlobeHazeSunColorOpen, side * side * side);
                c = el < 0.0 ? hor * 0.96 : lerp(hor, _GlobeSkyZenithOpen, pow(t, 0.5));
                c = OvercastFar(c, d);

                // Stars, faded by the day's glow and by the haze near the horizon, as light (added
                // below, after the sky's own gain: they take the eye's exposure as all light does).
                float3 groundDir = d.x * _GlobeE + d.y * _GlobeC + d.z * _GlobeN;
                float starLight = StarLight(groundDir) * _GlobeStarScale * _GlobeStarK * smoothstep(-0.01, 0.12, el);

                // The sun's glow: light scattered in the air round it, dimmed with the sunlight
                // in an eclipse (_GlobeParams.w). It stays well under the disc, so the edge shows.
                float3 sunDir = normalize(_GlobeSunDisc.xyz);
                float sd = max(dot(d, sunDir), 0.0);
                c += _GlobeSkyDisc * _GlobeParams.w * (pow(sd, 160.0) * 0.2 + pow(sd, 8.0) * 0.08);
                c *= skyGain;
                if (starLight > 0.0)
                {
                    // The old cool white (0.85, 0.88, 1.0), linear, at luminance 1.
                    c = GlobeDisp(GlobeLin(c) + starLight * float3(0.92, 0.99, 1.31));
                }

                // The sun's disc: its true angular radius, a hard edge a pixel wide. The angle
                // from the chord keeps its precision near the centre.
                float sunAng = 2.0 * asin(saturate(0.5 * length(d - sunDir)));
                float sunR = _GlobeSunDisc.w;
                float sunPx = max(fwidth(sunAng), 1e-6);
                float disc = saturate((sunR - sunAng) / sunPx + 0.5);

                // The moon: a lit sphere of the query's direction and size. Its phase is its own
                // lit side; the world's shadow on it turns it red. By day the air in front of it
                // still glows, so the sky partly shows over it; the sun's disc, behind it, does not.
                float moonCover = 0.0;
                if (_GlobeMoonParams.z > 0.5)
                {
                    float3 m = normalize(_GlobeMoonView);
                    float r = _GlobeMoonParams.x;
                    float ca = dot(d, m);
                    float ang = 2.0 * asin(saturate(0.5 * length(d - m)));
                    float moonPx = max(fwidth(ang), 1e-6);
                    float edge = saturate((r - ang) / moonPx + 0.5);
                    moonCover = edge;
                    if (edge > 0.0)
                    {
                        float3 q = (d - m * ca) / max(sin(r), 1e-5);
                        float q2 = saturate(dot(q, q));
                        float3 n = q - m * sqrt(1.0 - q2);
                        float3 sunV = normalize(_GlobeSunView);
                        float lit = saturate(dot(n, sunV));

                        // The world's shadow on this point of the moon (SkyMath.MoonShadow, per
                        // point): inside the umbra's cone it is red; the edge is softened over
                        // the penumbra's width there, about twice its distance times the sun's
                        // angular radius.
                        float3 onMoon = _GlobeMoonCentre.xyz + n * _GlobeMoonCentre.w;
                        float behind = -dot(onMoon, sunV);
                        float offAxis = length(onMoon + sunV * behind);
                        float umbraR = (_GlobeUmbra.x - behind) * _GlobeUmbra.y;
                        float soft = max(2.0 * behind * _GlobeUmbra.z, 1e-4);
                        float shadow = behind > 0.0 ? smoothstep(umbraR + 0.5 * soft, umbraR - 0.5 * soft, offAxis) : 0.0;

                        // Its face from Moon_Albedo.png: the moon keeps one face to the world,
                        // its poles on the world's axis (ground frame +Y).
                        float3 toWorld = -m;
                        float3 pole = normalize(GlobeToView(float3(0.0, 1.0, 0.0)) - toWorld * dot(GlobeToView(float3(0.0, 1.0, 0.0)), toWorld));
                        float3 side = cross(pole, toWorld);
                        float3 nb = n; // the surface point seen (outward from the moon's centre)
                        float lon = atan2(dot(nb, side), dot(nb, toWorld));
                        float lat = asin(clamp(dot(nb, pole), -1.0, 1.0));
                        float2 muv = float2(lon / (2.0 * PI) + 0.5, lat / PI + 0.5);
                        float3 albedo = SAMPLE_TEXTURE2D_LOD(_GlobeMoonTex, sampler_GlobeMoonTex, muv, 1.0).rgb;
                        float3 body = albedo * 0.95 * lit * (1.0 - shadow);
                        body += albedo * float3(0.70, 0.18, 0.08) * shadow * (0.55 + 0.45 * lit);
                        body += albedo * float3(0.035, 0.037, 0.045); // a dim unlit body
                        body /= exposure; // the moon keeps its own brightness at any adaptation
                        float day = _GlobeMoonParams.w;
                        c = c * (1.0 - edge * (1.0 - 0.75 * day)) + edge * body;
                    }
                }

                // The sun's disc is a light the eye cannot take in, so it is laid on after the
                // eye's curve at full brightness in its own colour (the palette's, tinted): the
                // curve keeps hues, and would sink a reddened low sun into the orange sky round
                // it. Near the horizon it is lightened so it still outshines that sky. Hidden
                // where the moon lies in front of it.
                float discMax = max(_GlobeSkyDisc.r, max(_GlobeSkyDisc.g, _GlobeSkyDisc.b));
                float3 discColour = _GlobeSkyDisc / max(discMax, 1e-4);
                discColour = saturate(discColour * (1.0 + 0.6 * (1.0 - smoothstep(0.0, 0.3, sunDir.y))));
                float discShown = disc * (1.0 - moonCover) * saturate(discMax);
                // The sky is worked out in display values, as the bench did, then given to the eye's
                // step as linear light; the disc is drawn so the eye's step shows its own colour.
                // The weather (GlobeWeather.hlsl): the rain's and the fog's veil lies over the sky.
                // The cloud is a body, drawn over the whole scene by GlobeCloudPass (GlobeCloud.shader).
                float3 lin = GlobeLin(lerp(c, GlobeShownAs(discColour), discShown));
                float4 veil = GlobeWxSkyVeil(d, false);
                lin = lerp(lin, veil.rgb, veil.a);
                if (_GlobeWxProbe.x > 0.5)
                {
                    // As the terrain's: 1 and 5 the veil's colour, 2 its opacity, 3 its light, 4 the row of
                    // the rain's distance read (sBase's); 6 black (the cloud's wall share over it).
                    float hlp = length(d.xz);
                    float tanEp = d.y / max(hlp, 1e-4);
                    float3 bdp = hlp > 1e-4 ? normalize(d.x * _GlobeE + d.z * _GlobeN) : _GlobeN;
                    float up = atan2(dot(bdp, _GlobeWxEast.xyz), dot(bdp, _GlobeWxNorth.xyz)) * 0.15915494 + 0.5;
                    float4 pp = GlobeWxSkyVeilParts(up, tanEp);
                    float riseP = max((_GlobeWxCloud.z > 0.5 ? _GlobeWxCloud.x : 2000.0) - 200.0 - _GlobeRadii.z, 1.0);
                    float sBaseP = tanEp <= 0.0 ? 30000.0 : 2.0 * riseP / (tanEp + sqrt(tanEp * tanEp + 2.0 * riseP / GLOBE_RV));
                    float rowP = saturate(log(max(min(sBaseP, 30000.0), 50.0) / 50.0) / log(600.0));
                    lin = (_GlobeWxProbe.x < 1.5 || (_GlobeWxProbe.x > 4.5 && _GlobeWxProbe.x < 5.5)) ? veil.rgb : (_GlobeWxProbe.x < 2.5 ? veil.aaa
                        : (_GlobeWxProbe.x < 3.5 ? pp.zzz : rowP.xxx));
                    // (6: the cloud's wall share is drawn over a black sky.)
                    lin = _GlobeWxProbe.x > 5.5 ? 0.0 : lin;
                }
                return half4(GlobeOutput(GlobeDitherHdr(lin, i.positionCS.xy)), 1.0);
            }
            ENDHLSL
        }
    }
}
