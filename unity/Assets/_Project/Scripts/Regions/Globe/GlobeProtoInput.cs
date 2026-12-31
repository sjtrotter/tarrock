using System;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Tarrock.Regions.Globe
{
    /// <summary>
    /// The globe prototype's one seam to the Input System: the "GlobeProto" map of
    /// GlobeProtoActions.inputactions (technical.md §Port-readiness rules 1). Nothing else in
    /// the prototype reads a device. Discrete actions are latched as "pressed this frame".
    /// </summary>
    public sealed class GlobeProtoInput : IDisposable
    {
        public const string MapName = "GlobeProto";

        private readonly InputActionMap _map;
        private readonly InputAction _move;
        private readonly InputAction _lookMouse;
        private readonly InputAction _lookStick;
        private readonly InputAction _turn;
        private readonly InputAction _sprint;
        private readonly InputAction _scrubTape;

        public GlobeProtoInput(InputActionAsset asset)
        {
            if (asset == null)
            {
                throw new ArgumentNullException(nameof(asset));
            }

            _map = asset.FindActionMap(MapName, true);
            _move = _map.FindAction("Move", true);
            _lookMouse = _map.FindAction("LookMouse", true);
            _lookStick = _map.FindAction("LookStick", true);
            _turn = _map.FindAction("Turn", true);
            _sprint = _map.FindAction("Sprint", true);
            CaptureMouse = _map.FindAction("CaptureMouse", true);
            ReleaseMouse = _map.FindAction("ReleaseMouse", true);
            WalkMode = _map.FindAction("WalkMode", true);
            HorseMode = _map.FindAction("HorseMode", true);
            CartMode = _map.FindAction("CartMode", true);
            ToggleLens = _map.FindAction("ToggleLens", true);
            ToggleRadius = _map.FindAction("ToggleRadius", true);
            ToggleOrrery = _map.FindAction("ToggleOrrery", true);
            ToggleHaze = _map.FindAction("ToggleHaze", true);
            TimePause = _map.FindAction("TimePause", true);
            TimeX1 = _map.FindAction("TimeX1", true);
            TimeX60 = _map.FindAction("TimeX60", true);
            TimeX600 = _map.FindAction("TimeX600", true);
            AdvanceHour = _map.FindAction("AdvanceHour", true);
            ReleaseSun = _map.FindAction("ReleaseSun", true);
            ReleaseDeath = _map.FindAction("ReleaseDeath", true);
            ReleaseMoon = _map.FindAction("ReleaseMoon", true);
            ToggleOverlay = _map.FindAction("ToggleOverlay", true);
            ToggleOutlines = _map.FindAction("ToggleOutlines", true);
            ToggleShadows = _map.FindAction("ToggleShadows", true);
            CycleDepth = _map.FindAction("CycleDepth", true);
            CycleTape = _map.FindAction("CycleTape", true);
            TapeFollowClock = _map.FindAction("TapeFollowClock", true);
            ScrubTapeBack = _map.FindAction("ScrubTapeBack", true);
            ScrubTapeForward = _map.FindAction("ScrubTapeForward", true);
            ToggleWeather = _map.FindAction("ToggleWeather", true);
            ToggleCloud = _map.FindAction("ToggleCloud", true);
            TogglePrecipitation = _map.FindAction("TogglePrecipitation", true);
            ToggleWetGround = _map.FindAction("ToggleWetGround", true);
            ToggleFog = _map.FindAction("ToggleFog", true);
            ToggleWind = _map.FindAction("ToggleWind", true);
            OrbitSpotted = _map.FindAction("OrbitSpotted", true);
            OrbitCurrents = _map.FindAction("OrbitCurrents", true);
            ToggleHolds = _map.FindAction("ToggleHolds", true);
            _scrubTape = _map.FindAction("ScrubTape", true);
            _map.Enable();
        }

        public InputAction CaptureMouse { get; }
        public InputAction ReleaseMouse { get; }
        public InputAction WalkMode { get; }
        public InputAction HorseMode { get; }
        public InputAction CartMode { get; }
        public InputAction ToggleLens { get; }
        public InputAction ToggleRadius { get; }
        public InputAction ToggleOrrery { get; }
        public InputAction ToggleHaze { get; }
        public InputAction TimePause { get; }
        public InputAction TimeX1 { get; }
        public InputAction TimeX60 { get; }
        public InputAction TimeX600 { get; }
        public InputAction AdvanceHour { get; }
        public InputAction ReleaseSun { get; }
        public InputAction ReleaseDeath { get; }
        public InputAction ReleaseMoon { get; }
        public InputAction ToggleOverlay { get; }
        public InputAction ToggleOutlines { get; }
        public InputAction ToggleShadows { get; }
        public InputAction CycleDepth { get; }

        /// <summary>The weather: next tape, tape time follows the clock or not, six hours back or on, the layers on and off.</summary>
        public InputAction CycleTape { get; }
        public InputAction TapeFollowClock { get; }
        public InputAction ScrubTapeBack { get; }
        public InputAction ScrubTapeForward { get; }
        public InputAction ToggleWeather { get; }
        public InputAction ToggleCloud { get; }
        public InputAction TogglePrecipitation { get; }
        public InputAction ToggleWetGround { get; }
        public InputAction ToggleFog { get; }
        public InputAction ToggleWind { get; }

        /// <summary>The orrery's cloud with the seeded field at walked scale (spots; not the lens's scale): a dev view.</summary>
        public InputAction OrbitSpotted { get; }

        /// <summary>The orrery's sea currents as advected streaks, their speed exaggerated (a dev view; key G).</summary>
        public InputAction OrbitCurrents { get; }

        /// <summary>All office holds on the weather off and on (a dev view; key B).</summary>
        public InputAction ToggleHolds { get; }

        /// <summary>Scrub the weather tape while held (-1 back, +1 on).</summary>
        public float ScrubTape => _scrubTape.ReadValue<float>();

        public Vector2 Move => _move.ReadValue<Vector2>();
        public Vector2 LookMouse => _lookMouse.ReadValue<Vector2>();
        public Vector2 LookStick => _lookStick.ReadValue<Vector2>();
        public float Turn => _turn.ReadValue<float>();
        public bool SprintHeld => _sprint.IsPressed();

        public static bool Pressed(InputAction action) => action.WasPressedThisFrame();

        public void Dispose() => _map.Disable();
    }
}
