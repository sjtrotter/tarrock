// The cloud's threshold on the seeded field for a cover (WeatherQuery.CloudThreshold): theta =
// -sqrt(1 + edge^2) Phi^-1(cover), clamped to +-6, for reads that interpolate the cover itself (a
// linear quantity, smooth between texels): the cloud's body and the orbit's shell. Interpolating
// the threshold, which runs off toward +6 as the cover goes to nothing, drew the maps' texels as
// squares on far cloud edges where the cover thinned out. Phi^-1 by Giles' single-precision erfinv (2010).
#ifndef TARROCK_GLOBE_WX_THRESHOLD_INCLUDED
#define TARROCK_GLOBE_WX_THRESHOLD_INCLUDED

float GlobeWxErfInv(float x)
{
    float w = -log(max((1.0 - x) * (1.0 + x), 1e-30));
    float p;
    if (w < 5.0)
    {
        w -= 2.5;
        p = 2.81022636e-08;
        p = 3.43273939e-07 + p * w;
        p = -3.5233877e-06 + p * w;
        p = -4.39150654e-06 + p * w;
        p = 0.00021858087 + p * w;
        p = -0.00125372503 + p * w;
        p = -0.00417768164 + p * w;
        p = 0.246640727 + p * w;
        p = 1.50140941 + p * w;
    }
    else
    {
        w = sqrt(w) - 3.0;
        p = -0.000200214257;
        p = 0.000100950558 + p * w;
        p = 0.00134934322 + p * w;
        p = -0.00367342844 + p * w;
        p = 0.00573950773 + p * w;
        p = -0.0076224613 + p * w;
        p = 0.00943887047 + p * w;
        p = 1.00167406 + p * w;
        p = 2.83297682 + p * w;
    }

    return p * x;
}

// The threshold for a cover (0 to 1); edge 0.3 (GLOBE_WX_EDGE).
float GlobeWxThreshold(float cover)
{
    if (cover <= 1e-6)
    {
        return 6.0;
    }

    if (cover >= 1.0 - 1e-6)
    {
        return -6.0;
    }

    float probit = 1.41421356 * GlobeWxErfInv(2.0 * cover - 1.0);
    return clamp(-1.04403065 * probit, -6.0, 6.0);
}

#endif
