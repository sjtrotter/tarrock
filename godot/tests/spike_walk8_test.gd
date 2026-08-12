extends SceneTree

## SPIKE B2: the 8-frame Codex-generated walk cycle (godot/art/fool-frames-v2,
## feat/anim-frames). This pins the wiring facts the anim-frames loop's Python
## measurement pipeline can't reach from inside Godot - frame count, contact
## timing, and that the new spike_stage.gd layouts actually configure - the
## same way spike_rig_test.gd pins painted_walk.gd's facts.
##
## The pixel-level craft bar (head-bob amplitude, aligned articulation vs the
## old 4-frame cycle, stride symmetry, item consistency across frames) was
## measured against the source art directly with PIL - see
## scratchpad/anim-frames/measure.py in the task report and
## godot/art/fool-frames-v2/manifest.json's "measured_vs_old_4_frame_cycle".
##
## Nothing here touches the shipping Cliff scene or its tests.

const Painted8Script := preload("res://scripts/spike/painted_walk8.gd")
const StageScript := preload("res://scripts/spike/spike_stage.gd")

var _all_passed := true
var _frame := 0


func _initialize() -> void:
	var packed: PackedScene = load("res://scenes/spike/anim_spike.tscn")
	root.add_child(packed.instantiate())


func _process(_delta: float) -> bool:
	_frame += 1
	if _frame < 3:
		return false

	_check_frames()
	_check_timing()
	_check_offsets()
	_check_fidelity()
	_check_stage_layouts()

	_finish()
	return true


func _check_frames() -> void:
	_ok(Painted8Script.FRAMES.size() == 8, "the 8-frame cycle carries 8 textures")
	var missing := 0
	for texture in Painted8Script.FRAMES:
		if texture == null:
			missing += 1
	_ok(missing == 0, "every frame texture loaded (%d missing)" % missing)


func _check_timing() -> void:
	var durations := Painted8Script.frame_durations()
	_ok(durations.size() == 8, "eight frame durations")
	var total := 0.0
	for duration in durations:
		total += duration
	_ok(
		is_equal_approx(total, Painted8Script.CYCLE),
		"the 8-frame cycle is %.2f s, same as the 4-frame spike and the rig" % total
	)
	_ok(
		is_equal_approx(Painted8Script.CYCLE, PaintedWalk.CYCLE),
		"the two painted spikes share one cycle length, so they're directly comparable"
	)

	var contact := durations[0]
	var other := durations[1]
	_ok(
		is_equal_approx(contact / other, Painted8Script.CONTACT_RATIO),
		"the two contacts (frames 0 and 4) are held %.2fx the other frames" % (contact / other)
	)
	for contact_index in Painted8Script.CONTACT_FRAMES:
		_ok(
			is_equal_approx(durations[contact_index], contact),
			"frame %d (a contact) is held the long duration" % contact_index
		)

	# All eight frames must actually play across one cycle - the defect this
	# spike exists to avoid is a cycle that reads as fewer distinct poses.
	var seen := {}
	for index in 240:
		seen[Painted8Script.frame_at(float(index) / 240.0 * Painted8Script.CYCLE)] = true
	_ok(seen.size() == 8, "all eight painted frames play (%d seen)" % seen.size())


func _check_offsets() -> void:
	_ok(
		Painted8Script.OFFSETS.size() == Painted8Script.FRAMES.size(),
		"one measured pivot offset per frame"
	)
	# The two contacts (0 and 4) are mirrored stride poses, not near-duplicates:
	# their measured anchors should differ in x (opposite leg forward shifts
	# the alpha centroid) while landing at very close to the same ground y.
	var contact_a: Vector2 = Painted8Script.OFFSETS[0]
	var contact_b: Vector2 = Painted8Script.OFFSETS[4]
	_ok(
		absf(contact_a.x - contact_b.x) > 0.5,
		"the two mirrored contacts have distinct horizontal anchors (%.1f vs %.1f)"
			% [contact_a.x, contact_b.x]
	)
	_ok(
		absf(contact_a.y - contact_b.y) < 4.0,
		"the two mirrored contacts share the same ground line (%.1f vs %.1f)"
			% [contact_a.y, contact_b.y]
	)


func _check_fidelity() -> void:
	var control: PaintedWalk8 = Painted8Script.new()
	control.figure_height = 122.0
	root.add_child(control)
	control.build()
	_ok(
		is_equal_approx(control.sprite().scale.x, 1.0),
		"the fidelity resample is drawn 1:1, same convention as the 4-frame spike"
	)

	var small: PaintedWalk8 = Painted8Script.new()
	small.figure_height = 49.0
	root.add_child(small)
	small.build()
	_ok(
		is_equal_approx(control.speed_px() / 122.0, small.speed_px() / 49.0),
		"every fidelity variant walks at the same stride-to-height ratio"
	)
	small.queue_free()
	control.queue_free()


func _check_stage_layouts() -> void:
	var stage := root.find_child("AnimSpike", true, false) as Node2D
	_ok(stage != null, "the spike scene boots")
	if stage == null:
		return

	for layout in ["walk8", "walk8_gamesize", "walk8_compare", "walk8_compare_gamesize"]:
		_ok(StageScript.LAYOUTS.has(layout), "layout '%s' is registered" % layout)

	stage.call("configure", "walk8_compare")
	stage.call("scrub", 0.31)
	var panels: Array = stage.call("panels")
	_ok(panels.size() == 2, "walk8_compare builds two panels (old 4-frame vs new 8-frame)")
	if panels.size() == 2:
		_ok(
			is_equal_approx(float(panels[0]["figure_height"]), float(panels[1]["figure_height"])),
			"old and new are compared at the same on-screen height"
		)
		var ratio_old: float = float(panels[0]["speed"]) / float(panels[0]["figure_height"])
		var ratio_new: float = float(panels[1]["speed"]) / float(panels[1]["figure_height"])
		_ok(
			absf(ratio_old - ratio_new) < 0.01,
			"old and new travel at the same stride-matched speed (%.1f vs %.1f px/s)"
				% [panels[0]["speed"], panels[1]["speed"]]
		)

	stage.call("configure", "walk8_compare_gamesize")
	stage.call("scrub", 0.0)
	var gamesize_panels: Array = stage.call("panels")
	_ok(
		gamesize_panels.size() == 2
			and is_equal_approx(float(gamesize_panels[0]["figure_height"]), 122.0),
		"the game-size comparison renders at 122 px, what ships today"
	)


func _ok(condition: bool, description: String) -> void:
	if condition:
		print("PASS: " + description)
	else:
		print("FAIL: " + description)
		_all_passed = false


func _finish() -> void:
	if _all_passed:
		print("SPIKE WALK8 TEST: PASS")
		quit(0)
	else:
		print("SPIKE WALK8 TEST: FAIL")
		quit(1)
