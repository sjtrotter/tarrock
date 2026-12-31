using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// One object of an authored scene drawn with an ordinary material (URP Lit or any other
    /// stock shader), no lens shader: its scene's <see cref="GlobeAnchor"/> moves its transform
    /// each frame to where the lens draws its origin, upright to the drawn ground there
    /// (<see cref="GlobeDrawnPose"/>), so Unity's own lights, shadows and culling apply to it
    /// as to any object. Its authored place (metres east, up and north of the anchor, its turn
    /// and scale) is read once when the scene is collected, since the anchor then owns its
    /// transform. A prototype experiment (technical.md, "The walked globe and the lens").
    /// </summary>
    [RequireComponent(typeof(Renderer))]
    public sealed class GlobeStockPlaced : MonoBehaviour
    {
        private Vector3 _authoredPosition;
        private Quaternion _authoredRotation = Quaternion.identity;
        private bool _captured;
        private Renderer _renderer;

        public Renderer Renderer => _renderer != null ? _renderer : (_renderer = GetComponent<Renderer>());

        /// <summary>Metres east, up and north of the anchor, as authored.</summary>
        public Vector3 AuthoredPosition => _authoredPosition;

        /// <summary>The authored turn (about up) and any tilt, in the scene's east-up-north frame.</summary>
        public Quaternion AuthoredRotation => _authoredRotation;

        /// <summary>Read the authored place from the transform (once; relative to <paramref name="anchor"/>).</summary>
        public void Capture(Transform anchor)
        {
            if (_captured)
            {
                return;
            }

            _authoredPosition = transform.position - anchor.position;
            _authoredRotation = transform.rotation;
            _captured = true;
        }
    }
}
