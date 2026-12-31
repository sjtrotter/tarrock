namespace Tarrock.Weather
{
    /// <summary>Four cells and their weights (WeatherGrid.Blend); the weights sum to 1.</summary>
    public readonly struct WeatherBlend
    {
        public WeatherBlend(int c0, int c1, int c2, int c3, double w0, double w1, double w2, double w3)
        {
            C0 = c0;
            C1 = c1;
            C2 = c2;
            C3 = c3;
            W0 = w0;
            W1 = w1;
            W2 = w2;
            W3 = w3;
        }

        public int C0 { get; }
        public int C1 { get; }
        public int C2 { get; }
        public int C3 { get; }
        public double W0 { get; }
        public double W1 { get; }
        public double W2 { get; }
        public double W3 { get; }

        public int Cell(int q) => q == 0 ? C0 : (q == 1 ? C1 : (q == 2 ? C2 : C3));

        public double Weight(int q) => q == 0 ? W0 : (q == 1 ? W1 : (q == 2 ? W2 : W3));
    }
}
