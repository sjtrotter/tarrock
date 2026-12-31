using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// One hand-placed object of an authored scene: an ordinary mesh renderer (material on
    /// GlobePlaced.shader) that its scene's <see cref="GlobeAnchor"/> stands on the walked
    /// globe each frame. Its position is metres east (x), up (y) and north (z) of the anchor,
    /// up being above the ground under it; it may be turned about its up axis. The anchor
    /// chooses its level of detail by distance (its band set) and culls it through the lens.
    /// </summary>
    [RequireComponent(typeof(MeshFilter), typeof(MeshRenderer))]
    public sealed class GlobePlacedObject : MonoBehaviour
    {
        [SerializeField] private Mesh _lod0;
        [SerializeField] private Mesh _lod1;
        [SerializeField] private GlobeBandSet _bands = GlobeBandSet.Buildings;
        [SerializeField] private float _footprintMetres = 4f;
        [SerializeField] private float _heightMetres = 6f;
        [SerializeField] private int _glowNumber = -1;
        [SerializeField] private float _windowCandela;

        private MeshFilter _filter;
        private MeshRenderer _renderer;

        public GlobeBandSet Bands => _bands;
        public float FootprintMetres => _footprintMetres;
        public float HeightMetres => _heightMetres;

        /// <summary>Its lit windows' summed candela, seen from afar as one point (GlobeFarLight); 0 if it has none.</summary>
        public float WindowCandela => _windowCandela;

        /// <summary>The seed of what it glows with at night (its windows, coals or lantern; GlobeFire), or 0 if it has no number.</summary>
        public float GlowSeed => _glowNumber < 0 ? 0f : (float)GlobeFire.Seed(GlobeFire.AuthoredSalt, _glowNumber);
        public MeshRenderer Renderer => _renderer != null ? _renderer : (_renderer = GetComponent<MeshRenderer>());
        public MeshFilter Filter => _filter != null ? _filter : (_filter = GetComponent<MeshFilter>());

        /// <summary>The mesh for a tier: LOD0, or LOD1 (if there is one) for any coarser tier.</summary>
        public Mesh MeshFor(int tier) => tier == 0 || _lod1 == null ? _lod0 : _lod1;
    }
}
