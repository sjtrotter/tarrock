using System;
using UnityEngine;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The loader's index entry for one authored scene: which scene, where its anchor stands,
    /// and when to load and unload it. The loader must know where a scene is before it is
    /// loaded, so this repeats the scene's own anchor (GlobeAnchor); both are written by the
    /// generators from the same plan, and a test holds them equal.
    /// </summary>
    [Serializable]
    public sealed class GlobeAuthoredPlace
    {
        [SerializeField] private string _sceneName;
        [SerializeField] private double _latitudeDegrees;
        [SerializeField] private double _longitudeDegrees;
        [SerializeField] private float _loadMetres = 1500f;
        [SerializeField] private float _unloadMetres = 2000f;

        public GlobeAuthoredPlace()
        {
        }

        public GlobeAuthoredPlace(string sceneName, double latitudeDegrees, double longitudeDegrees, float loadMetres, float unloadMetres)
        {
            _sceneName = sceneName;
            _latitudeDegrees = latitudeDegrees;
            _longitudeDegrees = longitudeDegrees;
            _loadMetres = loadMetres;
            _unloadMetres = unloadMetres;
        }

        public string SceneName => _sceneName;
        public double LatitudeDegrees => _latitudeDegrees;
        public double LongitudeDegrees => _longitudeDegrees;
        public float LoadMetres => _loadMetres;
        public float UnloadMetres => _unloadMetres;
    }
}
