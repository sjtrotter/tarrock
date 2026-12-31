using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The developer readout for the globe prototype (IMGUI; development builds and the
    /// editor only, so its English strings never reach a player). Rebuilt four times a second.
    /// </summary>
    public sealed class GlobeDevOverlay : MonoBehaviour
    {
        [SerializeField] private GlobeProtoBootstrap _bootstrap;

#if UNITY_EDITOR || DEVELOPMENT_BUILD
        private const float RefreshSeconds = 0.25f;

        private readonly System.Text.StringBuilder _builder = new System.Text.StringBuilder(1024);
        private string _text = string.Empty;
        private float _nextRefresh;
        private GUIStyle _style;

        private void Update()
        {
            if (_bootstrap == null || !_bootstrap.IsBuilt || Time.unscaledTime < _nextRefresh)
            {
                return;
            }

            _nextRefresh = Time.unscaledTime + RefreshSeconds;
            _text = GlobeReadout.Describe(_bootstrap, _builder);
        }

        private void OnGUI()
        {
            if (_bootstrap == null || !_bootstrap.IsBuilt || !_bootstrap.OverlayVisible)
            {
                return;
            }

            if (_style == null)
            {
                _style = new GUIStyle(GUI.skin.label) { fontSize = 14, richText = false };
                _style.normal.textColor = new Color(1f, 0.97f, 0.88f);
            }

            var rect = new Rect(12f, 10f, 760f, 400f);
            GUI.color = new Color(0f, 0f, 0f, 0.55f);
            GUI.Label(new Rect(rect.x + 1f, rect.y + 1f, rect.width, rect.height), _text, _style);
            GUI.color = Color.white;
            GUI.Label(rect, _text, _style);
        }
#endif
    }
}
