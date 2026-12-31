using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A yard an authored scene paints on the generated ground while it is loaded: a disc of
    /// dirt or cobble round this object's position (GlobeGroundPaint). The ground obeys the
    /// authored place (technical.md §The world in layers, "authored ground wins").
    /// </summary>
    public sealed class GlobeGroundMark : MonoBehaviour
    {
        [SerializeField] private float _radiusMetres = 12f;
        [SerializeField] private bool _cobbled;

        public float RadiusMetres => _radiusMetres;
        public bool Cobbled => _cobbled;
    }
}
