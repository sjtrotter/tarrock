extends SceneTree

## Records a fixed walk through a tall-grass swatch, one PNG per frame.
##
##   godot --path godot --script tools/capture_grass_clip.gd -- /some/dir/prefix-
##
## The camera is pinned to the swatch centre and the Fool is driven along the same
## straight line by the same number of fixed sub-steps every run, so two recordings
## taken either side of a tuning change are frame-for-frame comparable. Like
## `capture_screens.gd` this needs a real (windowed) run: `--headless` has no
## framebuffer to read.
##
## Both the Fool and the grass are stepped by hand (their own `_physics_process` is
## off) because saving a PNG per frame drops the real frame rate to a crawl and
## Godot would otherwise clamp or pile up physics ticks.
##
## Turn the frames into a GIF with:
##   ffmpeg -framerate 30 -i prefix-%03d.png -vf scale=640:-1 out.gif

## The largest authored swatch (see `GrassField.SWATCHES`).
const SWATCH_CENTRE := Vector2(2750.0, 2350.0)
const WALK_START := Vector2(2750.0 - 560.0, 2350.0 + 40.0)
const ZOOM := 1.5

const SUB_STEP := 1.0 / 60.0
## Two 60 Hz sub-steps per recorded frame: the clip plays back at real speed as a
## 30 fps GIF.
const SUB_STEPS_PER_FRAME := 2
## 84 frames at 200 px/s covers the 1120 px crossing; then he stands and the field
## settles, so the recovery is on film too.
const WALK_FRAMES := 84
const SETTLE_FRAMES := 46
## Frames discarded at the start: the window needs a few to present anything.
const WARMUP_FRAMES := 20

var _prefix := "/tmp/grass-"
var _fool: CharacterBody2D
var _grass: Node2D
var _camera: Camera2D
var _frame := -WARMUP_FRAMES
var _saved := 0


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() > 0:
		_prefix = args[0]
	var packed: PackedScene = load("res://scenes/the_cliff.tscn")
	var scene := packed.instantiate() as Node2D
	root.add_child(scene)
	_fool = scene.get_node_or_null("World/Fool") as CharacterBody2D
	_grass = scene.get_node_or_null("World/TallGrass") as Node2D
	_camera = _fool.get_node_or_null("Camera2D") as Camera2D
	_camera.position_smoothing_enabled = false
	_camera.limit_left = -100000
	_camera.limit_right = 100000
	_camera.limit_top = -100000
	_camera.limit_bottom = 100000
	_camera.zoom = Vector2(ZOOM, ZOOM)
	# Park Pip well away: this clip is about one body moving through the field.
	var pip := scene.get_node_or_null("World/Pip") as Node2D
	if pip != null:
		pip.global_position = Vector2(-9000, -9000)
	_fool.global_position = WALK_START
	_pin_camera()


func _pin_camera() -> void:
	# The camera is parented to the Fool; cancel his motion out of it.
	_camera.position = SWATCH_CENTRE - _fool.global_position
	_camera.reset_smoothing()


func _process(_delta: float) -> bool:
	# Godot re-enables processing on ready, so switch it off once we are past that.
	_fool.set_physics_process(false)
	_grass.set_physics_process(false)

	_frame += 1
	if _frame > 0:
		var heading := Vector2.RIGHT if _frame <= WALK_FRAMES else Vector2.ZERO
		for step in SUB_STEPS_PER_FRAME:
			_fool.move(heading, SUB_STEP)
			_grass.step_displacement(SUB_STEP)
		_pin_camera()
	if _frame < 0:
		return false

	root.get_texture().get_image().save_png("%s%03d.png" % [_prefix, _saved])
	_saved += 1
	if _frame >= WALK_FRAMES + SETTLE_FRAMES:
		print("SAVED %d frames to %s*.png" % [_saved, _prefix])
		return true
	return false
