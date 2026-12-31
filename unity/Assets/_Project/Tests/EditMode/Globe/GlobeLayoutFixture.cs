namespace Tarrock.Tests.EditMode
{
    using Tarrock.Regions.Globe;

    /// <summary>
    /// One road slice for the layout and scatter tests, built once: the plan, both walked
    /// globes' ground (a coarser atlas than play uses, for speed; the rules are the same) and
    /// the layout laid out on the 12 km globe.
    /// </summary>
    internal static class GlobeLayoutFixture
    {
        public const int Seed = 20261222;
        public const int Texels = 257;

        private static GlobeRoute _route;
        private static GlobeWorld _main;
        private static GlobeWorld _small;
        private static GlobeLayout _layout;

        public static GlobeRoute Route => _route ?? (_route = GlobeRoute.Plan(Seed));

        public static GlobeWorld Main => _main ?? (_main = GlobeWorld.Build(Seed, 12000.0, Texels, Route));

        public static GlobeWorld Small => _small ?? (_small = GlobeWorld.Build(Seed, 8000.0, Texels, Route));

        public static GlobeLayout Layout => _layout ?? (_layout = GlobeLayout.Build(Route, Main.Field, Main.Atlas));
    }
}
