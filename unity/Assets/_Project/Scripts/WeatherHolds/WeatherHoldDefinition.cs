namespace Tarrock.WeatherHolds
{
    using System;
    using Tarrock.Sky;
    using Tarrock.Weather;
    using UnityEngine;

    /// <summary>
    /// An office's hold on the weather as data (technical.md §Architecture, "Office holds on the
    /// weather"): a centre on the globe, its zones (reach, edge and held fields each) and the state that
    /// ends it. Immutable at run time: the run makes a <see cref="WeatherHold"/> from it once.
    /// </summary>
    [CreateAssetMenu(menuName = "Tarrock/Weather Hold", fileName = "WeatherHold")]
    public sealed class WeatherHoldDefinition : ScriptableObject
    {
        [SerializeField] private string _id = "hold";
        [SerializeField] private double _latitudeDegrees;
        [SerializeField] private double _longitudeDegrees;
        [SerializeField] private bool _centreOnNearestLand = true;
        [SerializeField] private WeatherHoldZoneDefinition[] _zones = Array.Empty<WeatherHoldZoneDefinition>();
        [SerializeField] private WeatherHoldEnding _endsWith = WeatherHoldEnding.Never;
        [SerializeField, TextArea(2, 6)] private string _developerNote = string.Empty;

        /// <summary>Its identifier (developer text: the readout).</summary>
        public string Id => _id;

        /// <summary>The centre asked for, unit, ground frame (latitude and longitude; x east at longitude 0, z toward latitude 0, longitude 0).</summary>
        public Vec3d RequestedCentre
        {
            get
            {
                double la = _latitudeDegrees * Math.PI / 180.0, lo = _longitudeDegrees * Math.PI / 180.0;
                return new Vec3d(Math.Cos(la) * Math.Sin(lo), Math.Sin(la), Math.Cos(la) * Math.Cos(lo));
            }
        }

        /// <summary>Whether the run moves the centre to the land nearest the one asked for (a prototype's terrain may put the asked place at sea).</summary>
        public bool CentreOnNearestLand => _centreOnNearestLand;

        public WeatherHoldEnding EndsWith => _endsWith;

        public string DeveloperNote => _developerNote;

        /// <summary>The pure hold at <paramref name="centre"/> (the asked centre, or where the run placed it).</summary>
        public WeatherHold ToHold(Vec3d centre)
        {
            var zones = new WeatherHoldZone[_zones.Length];
            for (int i = 0; i < _zones.Length; i++)
            {
                zones[i] = _zones[i].ToZone();
            }

            return new WeatherHold(_id, centre, zones);
        }
    }
}
