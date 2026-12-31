namespace Tarrock.Regions.Globe
{
    /// <summary>Speeds in metres per second, from the reference bench (SPEEDS, CART_V). Prototype values, not canon.</summary>
    public static class TravelSpeeds
    {
        public const double Walk = 2.5;
        public const double Run = 6.0;
        public const double Sprint = 8.0;
        public const double Horse = 11.0;
        public const double Cart = 5.5;

        /// <summary>The speed of a mode; sprinting overrides walking and running only.</summary>
        public static double Of(TravelMode mode, bool sprinting)
        {
            switch (mode)
            {
                case TravelMode.Walk: return sprinting ? Sprint : Walk;
                case TravelMode.Horse: return Horse;
                case TravelMode.Cart: return Cart;
                default: return sprinting ? Sprint : Run;
            }
        }
    }
}
