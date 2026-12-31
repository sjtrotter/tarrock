using System;
using Tarrock.Sky;

namespace Tarrock.Weather
{
    /// <summary>
    /// The local weather (technical.md §The world in layers, layer 3): <c>(place, instant) →
    /// <see cref="LocalWeather"/></c>, a pure function of the source, the place, the instant and
    /// the world seed. No state: any call order gives the same answers, and it may be called
    /// from any thread. The port of tools/climate-vectors/weather-query.mjs, which writes the
    /// golden answers it is checked against; the construction is set out there and here:
    /// <list type="number">
    /// <item><b>Blend.</b> The model's own bilinear weights on its reduced grid (two nearest bands,
    /// two nearest cells in each), so no cell edge shows; land fields over land weight only.</item>
    /// <item><b>Time.</b> Linear between the two hours around the instant.</item>
    /// <item><b>The place.</b> Temperature by the lapse rate from the sea-level field; humidity with
    /// the column's vapour held at the place's temperature; rain and snow split by the place's own
    /// temperature (all rain above +1 C, all snow below -1 C): the freezing level at that height.</item>
    /// <item><b>Sub-cell shape, seeded; totals the model's.</b> g, a unit Gaussian field carried by
    /// the wind (<see cref="WeatherShape"/>). Cloud cover is Phi((g - theta)/<see cref="Edge"/>) with
    /// theta = -sqrt(1 + Edge^2) Phi^-1(c), whose expectation is exactly the cells' fraction c; rain
    /// is R max(0, g - theta_r) / E+(theta_r) with E+(t) = phi(t) - t (1 - Phi(t)), whose expectation
    /// is exactly the cells' rate R. A shower's area grows with the rate (<see cref="RainArea"/>).</item>
    /// <item><b>Derived.</b> Dew point and cloud base, fog, visibility, gusts, the ground's water,
    /// lying snow, and the kind: each a small stated rule (below).</item>
    /// </list>
    /// </summary>
    public sealed class WeatherQuery
    {
        /// <summary>Clock (real) seconds in a game day: the field is carried in clock time, as the wind is felt.</summary>
        public const double ClockSecondsPerDay = 1440.0;

        /// <summary>The cloud's edge softness, in g's standard deviations.</summary>
        public const double Edge = 0.3;

        /// <summary>Optical depth per mm of column cloud water (droplets of 10 um: tau = 3 LWP / (2 rho r)).</summary>
        public const double TauPerMm = 150.0;

        public const double TauMax = 150.0;

        /// <summary>A cumulus's liquid water content, g/m^3: the cloud's depth is its in-cloud water path over this.</summary>
        public const double LiquidWaterContent = 0.3;

        /// <summary>The ground's water is stepped every 20 game minutes over the last 48 game hours.</summary>
        public const double WetStepDays = 1.0 / 72.0;

        public const int WetSteps = 144;

        /// <summary>The share of trodden ground under puddles at 5 mm of standing water: they fill its hollows from 1 mm up to this.</summary>
        public const double PuddleMax = 0.35;

        private readonly WeatherShape _shape;

        public WeatherQuery(IWeatherSource source, int seed, double walkedRadius)
        {
            Source = source ?? throw new ArgumentNullException(nameof(source));
            if (!(walkedRadius > 0.0))
            {
                throw new ArgumentOutOfRangeException(nameof(walkedRadius));
            }

            Seed = seed;
            WalkedRadius = walkedRadius;
            _shape = new WeatherShape(seed);
        }

        public IWeatherSource Source { get; }

        public int Seed { get; }

        /// <summary>The walked globe's radius, m: the sub-cell shape is laid out in walked metres.</summary>
        public double WalkedRadius { get; }

        /// <summary>Everything, the ground's water included (it looks back 48 game hours: about 145 evaluations).</summary>
        public LocalWeather At(in WeatherPlace place, double instantDays)
        {
            LocalWeather a = Air(place, instantDays, true);
            double s = GroundWater(place, instantDays);
            GroundOf(s, out double wetness, out double puddles);
            return a.WithGround(s, wetness, puddles);
        }

        /// <summary>How wet the ground looks (1 - e^(-S / 0.4 mm)) and the share of trodden ground under puddles for <paramref name="groundWater"/> mm standing.</summary>
        public static void GroundOf(double groundWater, out double wetness, out double puddles)
        {
            wetness = 1.0 - Math.Exp(-groundWater / 0.4);
            puddles = PuddleMax * WeatherMath.SmoothStep(1.0, 5.0, groundWater);
        }

        /// <summary>Everything but the ground's water: what a cloud map or a far place needs.</summary>
        public LocalWeather Sample(in WeatherPlace place, double instantDays) => Air(place, instantDays, true);

        /// <summary>The cells' own values blended to the place and refined by it, with no sub-cell shape (the far sky).</summary>
        public LocalWeather Mean(in WeatherPlace place, double instantDays) => Air(place, instantDays, false);

        /// <summary>The share of a cell's cloud that rains at a cell rate of <paramref name="rate"/> mm/h: wider with heavier rain.</summary>
        /// <summary>
        /// The sea at a place and instant (weather-query.mjs ocean): the surface current, the sea surface
        /// temperature and the sea-ice cover, blended with the grid's weights, each cell weighted by its
        /// sea share (1 less its land fraction), linear in time; the temperature over cells that have sea
        /// only. A source without the sea's fields (a version-1 tape) gives no current, no temperature and
        /// the ice cover from its thickness (as <see cref="LocalWeather.SeaIce"/>).
        /// </summary>
        public SeaState Ocean(in WeatherPlace place, double instantDays) => Ocean(place.Up, instantDays);

        /// <summary>The sea under the unit direction <paramref name="up"/> (ground frame) at an instant: see the overload.</summary>
        public SeaState Ocean(Vec3d up, double instantDays)
        {
            IWeatherSource src = Source;
            WeatherGrid grid = src.Grid;
            double lat = Math.Asin(WeatherMath.Clamp(up.Y, -1.0, 1.0)), lon = Math.Atan2(up.X, up.Z);
            WeatherBlend bw = grid.Blend(lat, lon);
            WeatherHours hours = src.Hours(instantDays);
            WeatherFrame fa = hours.Earlier, fb = hours.Later;
            double a = hours.Weight;
            bool known = fa.HasSea && fb.HasSea;
            double sw = 0.0, ue = 0.0, un = 0.0, ice = 0.0, tw = 0.0, temp = 0.0;
            for (int q = 0; q < 4; q++)
            {
                int c = bw.Cell(q);
                double g = bw.Weight(q) * (1.0 - grid.LandFraction(c));
                if (!(g > 0.0))
                {
                    continue;
                }

                sw += g;
                if (known)
                {
                    ue += g * Lerp(fa[WeatherField.CurrentEast, c], fb[WeatherField.CurrentEast, c], a);
                    un += g * Lerp(fa[WeatherField.CurrentNorth, c], fb[WeatherField.CurrentNorth, c], a);
                    ice += g * Lerp(fa[WeatherField.SeaIceFraction, c], fb[WeatherField.SeaIceFraction, c], a);
                    float s0 = fa[WeatherField.SeaSurfaceTemp, c], s1 = fb[WeatherField.SeaSurfaceTemp, c];
                    if (!float.IsNaN(s0) && !float.IsInfinity(s0) && !float.IsNaN(s1) && !float.IsInfinity(s1))
                    {
                        temp += g * Lerp(s0, s1, a);
                        tw += g;
                    }
                }
                else
                {
                    ice += g * Math.Min(1.0, Lerp(fa[WeatherField.SeaIce, c], fb[WeatherField.SeaIce, c], a) / 0.3);
                }
            }

            if (sw > 0.0)
            {
                ue /= sw;
                un /= sw;
                ice /= sw;
            }

            return new SeaState(known, sw, ue, un, tw > 0.0 ? temp / tw : double.NaN, ice);
        }

        public static double RainArea(double cloud, double rate) => WeatherMath.Clamp(cloud * (0.25 + 0.75 * (1.0 - Math.Exp(-rate / 3.0))), 0.02, 0.995);

        /// <summary>The cloud threshold whose excursion set covers <paramref name="mean"/> of the sky on average.</summary>
        public static double CloudThreshold(double mean) => -Math.Sqrt(1.0 + Edge * Edge) * WeatherMath.InverseCdf(mean);

        /// <summary>Plane waves in the sea ice's floe field (<see cref="FloeWaves"/>).</summary>
        public const int FloeWaveCount = 10;

        /// <summary>The floe field's wavelengths, walked metres: floes tens to hundreds of metres across.</summary>
        public const double FloeLambdaMin = 25.0, FloeLambdaMax = 400.0;

        /// <summary>The floe field's salt (its own layer of the seeded field; the weather's is WeatherShape.Salt).</summary>
        public const int FloeSalt = 7013;

        /// <summary>
        /// The sea ice's floes inside a cell: a seeded Gaussian field of the same construction as the
        /// weather's shaping field, its own layer and scales (<see cref="FloeWaveCount"/> waves of
        /// <see cref="FloeLambdaMin"/> to <see cref="FloeLambdaMax"/> m, unit variance with amplitude
        /// sqrt(2 / count)), standing still in the water (it rides the current). Floes are where it
        /// passes the threshold whose excess is the cover: Phi^-1(1 - cover). Written into
        /// <paramref name="waves"/> (count x (k x, k y, k z, phase)) for the GPU.
        /// </summary>
        public void FloeWaves(float[] waves)
        {
            if (waves == null || waves.Length < 4 * FloeWaveCount)
            {
                throw new ArgumentException(nameof(waves));
            }

            double[] w = WeatherShape.MakeWaves(Seed, FloeSalt, 0, FloeLambdaMin, FloeLambdaMax, FloeWaveCount);
            for (int i = 0; i < w.Length; i++)
            {
                waves[i] = (float)w[i];
            }
        }

        /// <summary>Plane waves in each shaping layer (the GPU's copy of the field reads this many per layer).</summary>
        public const int ShapeWaves = WeatherShape.Waves;

        /// <summary>
        /// The sub-cell shape's two live layers at <paramref name="instantDays"/>, for drawing the same
        /// field on the GPU: g at walked position p (m) carried by the wind u (m/s) is
        /// weight0 x sum cos(k . (p - u age0) + phase) over layer 0's waves plus the same for layer 1.
        /// <paramref name="waves"/> receives 2 x <see cref="ShapeWaves"/> x (k x, k y, k z, phase).
        /// </summary>
        public void ShapeLayers(double instantDays, float[] waves, out double weight0, out double age0, out double weight1, out double age1)
        {
            if (waves == null || waves.Length < 8 * ShapeWaves)
            {
                throw new ArgumentException(nameof(waves));
            }

            _shape.Layers(instantDays * ClockSecondsPerDay, waves, out weight0, out age0, out weight1, out age1);
        }

        /// <summary>The seeded field g at a place and instant, carried by <paramref name="windEastNorth"/> (for tests and the drawing's checks).</summary>
        internal double FieldAt(Vec3d up, double windEast, double windNorth, double instantDays)
        {
            double lat = Math.Asin(WeatherMath.Clamp(up.Y, -1.0, 1.0)), lon = Math.Atan2(up.X, up.Z);
            return _shape.Field(up * WalkedRadius, Wind3(lat, lon, windEast, windNorth), instantDays * ClockSecondsPerDay);
        }

        private static Vec3d Wind3(double lat, double lon, double ue, double un)
        {
            double sl = Math.Sin(lat), cl = Math.Cos(lat), so = Math.Sin(lon), co = Math.Cos(lon);
            return new Vec3d(ue * co - un * sl * so, un * cl, -ue * so - un * sl * co);
        }

        private LocalWeather Air(in WeatherPlace place, double t, bool shaped)
        {
            IWeatherSource src = Source;
            WeatherGrid grid = src.Grid;
            double lapse = src.LapseRate;
            Vec3d up = place.Up;
            double lat = Math.Asin(WeatherMath.Clamp(up.Y, -1.0, 1.0)), lon = Math.Atan2(up.X, up.Z);

            // 1 and 2: the blend in space and time.
            WeatherBlend bw = grid.Blend(lat, lon);
            WeatherHours hours = src.Hours(t);
            WeatherFrame fa = hours.Earlier, fb = hours.Later;
            double a = hours.Weight;
            double tsl = 0, ue = 0, un = 0, rhBlend = 0, cfBlend = 0, cwBlend = 0, rainBlend = 0, snowBlend = 0;
            double zc = 0, zl = 0, landW = 0, seaW = 0, snow = 0, snowA = 0, snowB = 0, soil = 0, ice = 0, rivW = 0, riv = 0;
            for (int q = 0; q < 4; q++)
            {
                int c = bw.Cell(q);
                double g = bw.Weight(q);
                if (g == 0.0)
                {
                    continue;
                }

                tsl += g * Lerp(fa[WeatherField.TempSeaLevel, c], fb[WeatherField.TempSeaLevel, c], a);
                ue += g * Lerp(fa[WeatherField.WindEast, c], fb[WeatherField.WindEast, c], a);
                un += g * Lerp(fa[WeatherField.WindNorth, c], fb[WeatherField.WindNorth, c], a);
                rhBlend += g * Lerp(fa[WeatherField.Humidity, c], fb[WeatherField.Humidity, c], a);
                cfBlend += g * Lerp(fa[WeatherField.CloudFraction, c], fb[WeatherField.CloudFraction, c], a);
                cwBlend += g * Lerp(fa[WeatherField.CloudWater, c], fb[WeatherField.CloudWater, c], a);
                rainBlend += g * Lerp(fa[WeatherField.Rain, c], fb[WeatherField.Rain, c], a);
                snowBlend += g * Lerp(fa[WeatherField.Snow, c], fb[WeatherField.Snow, c], a);
                zc += g * grid.CellHeight(c);
                double gl = g * grid.LandFraction(c), gs = g - gl;
                landW += gl;
                seaW += gs;
                zl += gl * grid.LandHeight(c);
                double s0 = fa[WeatherField.SnowDepth, c], s1 = fb[WeatherField.SnowDepth, c];
                snow += gl * (s0 + (s1 - s0) * a);
                snowA += gl * s0;
                snowB += gl * s1;
                soil += gl * Lerp(fa[WeatherField.SoilWetness, c], fb[WeatherField.SoilWetness, c], a);
                ice += gs * Lerp(fa[WeatherField.SeaIce, c], fb[WeatherField.SeaIce, c], a);
                double r0 = fa[WeatherField.RiverRatio, c], r1 = fb[WeatherField.RiverRatio, c];
                if (gl > 0.0 && r0 >= 0.0 && r1 >= 0.0)
                {
                    rivW += gl;
                    riv += gl * (r0 + (r1 - r0) * a);
                }
            }

            if (landW > 0.0)
            {
                snow /= landW;
                snowA /= landW;
                snowB /= landW;
                soil /= landW;
                zl /= landW;
            }

            if (seaW > 0.0)
            {
                ice /= seaW;
            }

            double riverRatio = rivW > 0.0 ? riv / rivW : -1.0;
            double melt = Math.Max(0.0, snowA - snowB) / (StepDays(src) * 24.0);

            // 3: the place.
            double h = Math.Max(0.0, place.GroundHeight);
            double T = tsl - lapse * h;
            double tref = tsl - lapse * zc;
            double rhc = WeatherMath.Clamp(rhBlend, 0.0, 1.0);
            double RH = Math.Min(1.0, rhc * WeatherMath.SaturationPressure(tref) / WeatherMath.SaturationPressure(T));
            double U = Math.Sqrt(ue * ue + un * un);
            Vec3d u3 = Wind3(lat, lon, ue, un);
            double cbar = WeatherMath.Clamp(cfBlend, 0.0, 1.0), cw = Math.Max(0.0, cwBlend);
            double rbar = Math.Max(0.0, rainBlend) + Math.Max(0.0, snowBlend);

            // 4: the sub-cell shape.
            double gField = 0.0, cover = cbar, tau = Math.Min(TauMax, TauPerMm * cw), rate = rbar;
            if (shaped)
            {
                double ts = t * ClockSecondsPerDay;
                var p = new Vec3d(up.X * WalkedRadius, up.Y * WalkedRadius, up.Z * WalkedRadius);
                gField = _shape.Field(p, u3, ts);
                cover = cbar <= 1e-6 ? 0.0 : (cbar >= 1.0 - 1e-6 ? 1.0 : WeatherMath.Cdf((gField - CloudThreshold(cbar)) / Edge));
                tau = Math.Min(TauMax, TauPerMm * cw / Math.Max(cbar, 0.02)) * cover;
                if (rbar > 0.0)
                {
                    double th = WeatherMath.InverseCdf(1.0 - RainArea(cbar, rbar));
                    rate = rbar * Math.Max(0.0, gField - th) / WeatherMath.Excess(th);
                }
                else
                {
                    rate = 0.0;
                }
            }

            double sf = WeatherMath.Clamp((1.0 - T) / 2.0, 0.0, 1.0);
            double rain = rate * (1.0 - sf), snowRate = rate * sf;

            // 5: derived. Dew point (Magnus) and the cloud base 125 m above the place per degree of spread.
            double gam = Math.Log(Math.Max(RH, 1e-4)) + 17.67 * T / (243.5 + T);
            double td = 243.5 * gam / (17.67 - gam);
            double baseAbove = Math.Max(0.0, 125.0 * (T - td));

            // Fog: near-saturated air in light wind, likelier in hollows and over water; patchy by g.
            double boost = 0.6 * WeatherMath.Clamp(place.Hollow / 40.0, 0.0, 1.0) + (place.Water ? 0.4 : 0.0);
            double rhf = 0.98 - 0.03 * boost;
            double fog0 = WeatherMath.SmoothStep(rhf - 0.04, rhf + 0.01, RH) * WeatherMath.SmoothStep(6.0, 2.0, U);
            double fog = shaped ? WeatherMath.Clamp(fog0 * (0.5 + WeatherMath.Cdf(-gField)), 0.0, 1.0) : fog0;

            // Visibility (Koschmieder, 3.912 / extinction): clear air 30 km at half humidity, the haze
            // growing with humidity, rain 2.5e-4 R^0.63 /m, snow 1.3e-3 S^0.7 /m, thick fog 150 m.
            double beta = 3.912 / 30000.0 * Math.Sqrt(0.5 / Math.Max(1.0 - RH, 0.02)) + 2.5e-4 * Math.Pow(rain, 0.63)
                + 1.3e-3 * Math.Pow(snowRate, 0.7) + 3.912 / 150.0 * fog;

            // Gusts: turbulence 1 / ln(10 m / z0) over the place's ground, peak factor 3.
            double turb = 1.0 / Math.Log(10.0 / Math.Max(place.Roughness, 2e-4));

            // Lying snow: the cells' depth at their mean land height, thinned where the place is warmer than there and above freezing.
            double tl = tsl - lapse * zl;
            double snowDepth = snow * Math.Exp(-Math.Max(0.0, T - Math.Max(tl, 0.0)) / 1.5);
            double vis = 3.912 / beta;
            double depth = WeatherMath.Clamp(1000.0 * cw / Math.Max(cbar, 0.02) / LiquidWaterContent, 150.0, 3000.0) * (1.0 + 0.5 * Math.Min(1.0, rbar / 5.0));
            double cloudBase = (fog > 0.5 ? 0.0 : baseAbove) + h;
            WeatherKind kind = KindOf(rain, snowRate, sf, U, vis, cbar);
            return new LocalWeather(
                T, tsl / lapse, RH, td, ue, un, U, U * (1.0 + 3.0 * turb), turb,
                cbar, cover, tau, cw, cloudBase, cloudBase + depth,
                rain, snowRate, sf, fog, vis,
                snowDepth, 1.0 - Math.Exp(-snowDepth / 10.0), Math.Min(1.0, ice / 0.3), soil, riverRatio,
                gField, melt, false, 0.0, 0.0, 0.0, kind);
        }

        /// <summary>
        /// The kind from the numbers: snow or a blizzard (1 mm/h and 9 m/s) when at least 0.1 mm/h
        /// falls mostly as snow; rain, heavy past 4 mm/h; fog under 1 km of visibility; cloud when
        /// half the sky is clouded; else clear.
        /// </summary>
        public static WeatherKind KindOf(double rain, double snow, double snowFraction, double windSpeed, double visibility, double skyCover)
        {
            double total = rain + snow;
            if (total >= 0.1 && snowFraction >= 0.5)
            {
                return snow >= 1.0 && windSpeed >= 9.0 ? WeatherKind.Blizzard : WeatherKind.Snow;
            }

            if (total >= 0.1)
            {
                return total >= 4.0 ? WeatherKind.HeavyRain : WeatherKind.Rain;
            }

            if (visibility < 1000.0)
            {
                return WeatherKind.Fog;
            }

            return skyCover >= 0.5 ? WeatherKind.Cloud : WeatherKind.Clear;
        }

        /// <summary>
        /// The water standing on the ground at a place (mm): rain and snow-melt in; out by soaking
        /// away (over 12 game hours) and by evaporation, 0.25 x (1 - humidity) x (1 + wind / 2)
        /// x e_s(T) / e_s(15 C) mm/h off a 1 mm film (a tenth of that frozen), so the drying time is
        /// set by temperature, wind and humidity; capped at 5 mm (the rest runs off). Stepped
        /// exactly (a linear store per step) every 20 game minutes over the last 48 game hours.
        /// </summary>
        public double GroundWater(in WeatherPlace place, double instantDays)
        {
            double t = instantDays;
            long kEnd = (long)Math.Floor(t / WetStepDays);
            long k0 = kEnd - WetSteps;
            double s = 0.0;
            for (long k = k0; k <= kEnd; k++)
            {
                double ta = k * WetStepDays, tb = k == kEnd ? t : (k + 1) * WetStepDays;
                double hours = (tb - ta) * 24.0;
                if (!(hours > 0.0))
                {
                    continue;
                }

                LocalWeather a = Air(place, 0.5 * (ta + tb), true);
                s = StepWater(s, a, hours);
            }

            return s;
        }

        /// <summary>One step of the ground's water (see <see cref="GroundWater"/>).</summary>
        internal static double StepWater(double s, in LocalWeather a, double hours)
        {
            bool frozen = a.Temperature < 0.0;
            double evap = 0.25 * (1.0 - a.Humidity) * (1.0 + 0.5 * a.WindSpeed) * WeatherMath.SaturationPressure(a.Temperature) / WeatherMath.SaturationPressure(15.0) * (frozen ? 0.1 : 1.0);
            double rate = 1.0 / 12.0 + evap;
            double input = a.RainRate + (a.Temperature > 0.0 ? a.Melt : 0.0);
            double sInf = input / rate;
            s = sInf + (s - sInf) * Math.Exp(-hours * rate);
            return Math.Min(s, 5.0);
        }

        private static double StepDays(IWeatherSource src) => src is WeatherTape tape ? tape.StepDays : 1.0 / 24.0;

        private static double Lerp(float x0, float x1, double a) => x0 + (x1 - (double)x0) * a;
    }
}
