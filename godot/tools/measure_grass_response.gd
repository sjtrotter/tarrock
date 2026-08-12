extends SceneTree

## Numbers behind the "grass feels jarring" note: walks the Fool through the biggest
## swatch on the same path `capture_grass_clip.gd` records, and prints how fast the
## blades actually move.
##
##   godot --headless --path godot --script tools/measure_grass_response.gd
##
## Reports, in radians per second:
##   peak rate   - the fastest any single tuft rotates on any frame. This is the
##                 number that reads as a snap.
##   mean rate   - averaged over the tufts that are moving at all.
## and the peak lean displacement away from rest.

const SWATCH_CENTRE := Vector2(2750.0, 2350.0)
const WALK_START := Vector2(2750.0 - 560.0, 2350.0 + 40.0)
const STEP := 1.0 / 60.0
const WALK_STEPS := 168
const SETTLE_STEPS := 120


var _frame := 0


func _initialize() -> void:
	root.add_child((load("res://scenes/the_cliff.tscn") as PackedScene).instantiate())


## The scene's `_ready` has not run yet in `_initialize`, so the field is empty there.
func _physics_process(_delta: float) -> bool:
	_frame += 1
	if _frame < 3:
		return false
	var fool := root.find_child("Fool", true, false) as CharacterBody2D
	var grass := root.find_child("TallGrass", true, false) as Node2D
	var pip := root.find_child("Pip", true, false) as Node2D
	pip.global_position = Vector2(-9000, -9000)
	fool.set_physics_process(false)
	grass.set_physics_process(false)
	fool.global_position = WALK_START

	var count: int = grass.tuft_count()
	var previous := PackedFloat32Array()
	previous.resize(count)
	for index in count:
		previous[index] = grass.tuft_lean(index)

	var peak_rate := 0.0
	var rate_total := 0.0
	var rate_samples := 0
	var peak_lean := 0.0
	for step in WALK_STEPS + SETTLE_STEPS:
		fool.move(Vector2.RIGHT if step < WALK_STEPS else Vector2.ZERO, STEP)
		grass.step_displacement(STEP)
		for index in count:
			var lean: float = grass.tuft_lean(index)
			var rate := absf(lean - previous[index]) / STEP
			previous[index] = lean
			if rate > 0.0001:
				peak_rate = maxf(peak_rate, rate)
				rate_total += rate
				rate_samples += 1
			peak_lean = maxf(peak_lean, absf(lean - grass.tuft_rest_lean(index)))

	print("tufts=%d" % count)
	print("peak rate  = %.3f rad/s" % peak_rate)
	print("mean rate  = %.3f rad/s" % (rate_total / maxf(1.0, float(rate_samples))))
	print("peak lean  = %.3f rad from rest" % peak_lean)
	quit(0)
	return true
