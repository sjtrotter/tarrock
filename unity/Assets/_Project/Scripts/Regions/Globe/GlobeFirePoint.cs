using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// A fire of an authored scene: this object's position is its flame point (metres east, up
    /// and north of the scene's anchor, up being above the ground under it), its kind and its
    /// number in the scene (its seed: GlobeFire.Seed with the authored salt). The scene's
    /// <see cref="GlobeAnchor"/> hands it to the firelight (GlobeFirelight) each frame; the
    /// fixture it burns in is an ordinary placed object beside it.
    /// </summary>
    public sealed class GlobeFirePoint : MonoBehaviour
    {
        [SerializeField] private GlobeFireKind _kind = GlobeFireKind.TorchPost;
        [SerializeField] private int _number;

        public GlobeFireKind Kind => _kind;

        public int Number => _number;

        public double Seed => GlobeFire.Seed(GlobeFire.AuthoredSalt, _number);
    }
}
