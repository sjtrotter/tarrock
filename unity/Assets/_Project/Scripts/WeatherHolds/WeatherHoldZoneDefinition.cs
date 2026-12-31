namespace Tarrock.WeatherHolds
{
    using System;
    using Tarrock.Weather;
    using UnityEngine;

    /// <summary>One zone of a hold's definition (<see cref="WeatherHoldDefinition"/>): its reach and edge in walked metres and what it holds.</summary>
    [Serializable]
    public sealed class WeatherHoldZoneDefinition
    {
        [SerializeField] private double _reach = 350.0;
        [SerializeField] private double _edge = 60.0;
        [SerializeField] private bool _clearSky;
        [SerializeField] private bool _holdPrecipitation;
        [SerializeField] private double _precipitationScale;
        [SerializeField] private bool _holdFog;
        [SerializeField] private double _fog;
        [SerializeField] private bool _holdTemperature;
        [SerializeField] private double _temperature = 20.0;
        [SerializeField] private bool _holdWind;
        [SerializeField] private double _windScale = 1.0;
        [SerializeField] private bool _dryGround;
        [SerializeField] private bool _clearingOpensUpward;
        [SerializeField] private double _clearingHalfAngleDegrees = 55.0;
        [SerializeField] private bool _holdPrecipitationRate;
        [SerializeField] private double _precipitationRate;
        [SerializeField] private double _innerReach;
        [SerializeField] private double _innerEdge;

        public WeatherHoldZoneDefinition()
        {
        }

        public WeatherHoldZoneDefinition(double reach, double edge, bool clearSky, double? precipitationScale, double? fog, double? temperature, double? windScale, bool dryGround)
        {
            _reach = reach;
            _edge = edge;
            _clearSky = clearSky;
            _holdPrecipitation = precipitationScale.HasValue;
            _precipitationScale = precipitationScale ?? 1.0;
            _holdFog = fog.HasValue;
            _fog = fog ?? 0.0;
            _holdTemperature = temperature.HasValue;
            _temperature = temperature ?? 20.0;
            _holdWind = windScale.HasValue;
            _windScale = windScale ?? 1.0;
            _dryGround = dryGround;
        }

        public double Reach => _reach;

        public double Edge => _edge;

        /// <summary>The pure zone (Tarrock.Weather).</summary>
        public WeatherHoldZone ToZone() => new WeatherHoldZone(_reach, _edge, new WeatherHeld(
            _clearSky,
            _holdPrecipitation ? _precipitationScale : (double?)null,
            _holdFog ? _fog : (double?)null,
            _holdTemperature ? _temperature : (double?)null,
            _holdWind ? _windScale : (double?)null,
            _dryGround,
            _clearingOpensUpward ? _clearingHalfAngleDegrees : (double?)null,
            _holdPrecipitationRate ? _precipitationRate : (double?)null), _innerReach, _innerEdge);
    }
}
