namespace Tarrock.Regions.Globe
{
    /// <summary>How much each of the pack's models sways in the wind (GlobeWeather.hlsl GlobeWxSway): trees and bushes; nothing built or stone.</summary>
    public static class GlobeSway
    {
        public static double Amount(GlobeAsset asset)
        {
            switch (asset)
            {
                case GlobeAsset.TreeBroadleaf:
                case GlobeAsset.TreeBroadleafB:
                    return 1.0;
                case GlobeAsset.TreeConifer:
                    return 0.7;
                case GlobeAsset.Bush:
                    return 0.5;
                default:
                    return 0.0;
            }
        }
    }
}
