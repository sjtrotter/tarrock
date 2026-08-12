extends SceneTree

## Regression test for the "cloud swatches inside the island" bug.
##
## The cloud-sea sits at z=-100 behind everything. The first ground layer placed one
## organic blob per 256 px cell; each blob only paints about half its cell, so the
## island was a grid of grass islands with cloud showing through every gap. The blob
## lattice that fixed it has since been replaced by four large painted ground plates,
## and the guarantee has to survive that change: sample a grid of points inside the
## island polygon and require painted ground under every one of them.
##
## The plates are straight-alpha and deliberately overlap, so "covered" is the
## composite opacity of every plate that reaches a point, not any single plate. That
## is what makes the feathered seams testable: a seam that faded to nothing between
## two plates would show up here as a line of uncovered samples.

const CliffGroundScript := preload("res://scripts/cliff_ground.gd")
const SAMPLE_STEP := 37.0

var _all_passed := true
var _frame := 0


func _initialize() -> void:
	var packed_scene: PackedScene = load("res://scenes/the_cliff.tscn")
	root.add_child(packed_scene.instantiate())


func _physics_process(_delta: float) -> bool:
	_frame += 1
	if _frame < 3:
		return false

	var ground := root.find_child("Ground", true, false)
	_all_passed = check(ground != null, "Ground node exists") and _all_passed
	if ground == null:
		_finish()
		return true

	_all_passed = check(
		ground.ground_plate_count() >= 4,
		"The ground is painted plates, not scattered blobs (%d plates)" % ground.ground_plate_count()
	) and _all_passed

	var plates := ground.get_node_or_null("Base/Plates") as Node2D
	_all_passed = check(plates != null and plates.get_child_count() == ground.ground_plate_count(),
		"Every plate is in the scene") and _all_passed

	# Nothing in the ground layer is tinted at runtime any more. This is the
	# director's "paint-mixing look" nailed down as an assertion: a plate or a piece
	# of interspersal that came back with a modulate on it fails here.
	var tinted := _tinted_descendants(ground)
	_all_passed = check(tinted.is_empty(),
		"No ground node is tinted at runtime (%s)" % ", ".join(tinted)) and _all_passed

	# A base fill sits under the plates so nothing can bleed through a seam.
	var base := ground.get_node_or_null("Base") as Polygon2D
	_all_passed = check(base != null and base.polygon == CliffGroundScript.ISLAND,
		"Base ground layer fills the whole island polygon") and _all_passed
	_all_passed = check(base != null and base.color.a >= 1.0,
		"Base ground layer is opaque") and _all_passed
	# The plates overshoot the rim, so the base must also clip them back to the island.
	_all_passed = check(base != null and base.clip_children == CanvasItem.CLIP_CHILDREN_AND_DRAW,
		"Base ground layer clips the plate overshoot to the island polygon") and _all_passed

	var samples := 0
	var uncovered_by_plates := 0
	var uncovered_at_all := 0
	var worst := Vector2.ZERO
	var bounds: Rect2 = CliffGroundScript.island_bounds()
	var y := bounds.position.y
	while y <= bounds.end.y:
		var x := bounds.position.x
		while x <= bounds.end.x:
			var point := Vector2(x, y)
			x += SAMPLE_STEP
			if not Geometry2D.is_point_in_polygon(point, CliffGroundScript.ISLAND):
				continue
			samples += 1
			if not ground.plate_coverage_at(point):
				uncovered_by_plates += 1
				worst = point
			if not ground.has_ground_at(point):
				uncovered_at_all += 1
		y += SAMPLE_STEP

	_all_passed = check(samples > 4000, "Sampled the island densely (%d points)" % samples) and _all_passed
	_all_passed = check(
		uncovered_by_plates == 0,
		"Every sampled point inside the island has painted plate over it (%d gaps, worst %s)" % [uncovered_by_plates, worst]
	) and _all_passed
	_all_passed = check(
		uncovered_at_all == 0,
		"Every sampled point inside the island has ground of some kind beneath it (%d gaps)" % uncovered_at_all
	) and _all_passed

	# The rim itself must be covered - that is where the old tiler failed worst, and
	# it is where a plate's ragged generated edge is most likely to fall short.
	var rim_samples := 0
	var rim_gaps := 0
	for edge_index in range(CliffGroundScript.ISLAND.size()):
		var a: Vector2 = CliffGroundScript.ISLAND[edge_index]
		var b: Vector2 = CliffGroundScript.ISLAND[(edge_index + 1) % CliffGroundScript.ISLAND.size()]
		var steps := maxi(2, int(a.distance_to(b) / 25.0))
		for step_index in range(steps):
			var edge_point := a.lerp(b, step_index / float(steps))
			var inward := ((a + b) * 0.5).direction_to(CliffGroundScript.BOWL_CENTRE)
			var point := edge_point + inward * 6.0
			rim_samples += 1
			if not ground.plate_coverage_at(point):
				rim_gaps += 1
	_all_passed = check(rim_gaps == 0, "Island rim is covered right up to the edge (%d/%d gaps)" % [rim_gaps, rim_samples]) and _all_passed

	# The seams specifically: walk the two internal plate boundaries end to end.
	var seam_gaps := 0
	var seam_samples := 0
	for offset in range(-1, 2):
		var seam_x := 2540.0 + offset * CliffGroundScript.PLATE_OVERLAP * 0.5
		var seam_y := 1700.0 + offset * CliffGroundScript.PLATE_OVERLAP * 0.5
		var along := bounds.position.y
		while along <= bounds.end.y:
			var point := Vector2(seam_x, along)
			along += 9.0
			if not Geometry2D.is_point_in_polygon(point, CliffGroundScript.ISLAND):
				continue
			seam_samples += 1
			if not ground.plate_coverage_at(point):
				seam_gaps += 1
		along = bounds.position.x
		while along <= bounds.end.x:
			var point := Vector2(along, seam_y)
			along += 9.0
			if not Geometry2D.is_point_in_polygon(point, CliffGroundScript.ISLAND):
				continue
			seam_samples += 1
			if not ground.plate_coverage_at(point):
				seam_gaps += 1
	_all_passed = check(
		seam_gaps == 0,
		"The feathered plate seams stay opaque all the way along (%d/%d gaps)" % [seam_gaps, seam_samples]
	) and _all_passed

	_finish()
	return true


## Names of any ground node carrying a runtime tint.
func _tinted_descendants(node: Node) -> PackedStringArray:
	var found := PackedStringArray()
	for child in node.get_children():
		var item := child as CanvasItem
		if item != null and item.modulate != Color.WHITE and not (item is Polygon2D):
			found.append(String(item.name))
		found.append_array(_tinted_descendants(child))
	return found


func check(condition: bool, description: String) -> bool:
	if condition:
		print("PASS: " + description)
		return true
	print("FAIL: " + description)
	return false


func _finish() -> void:
	if _all_passed:
		print("GROUND COVERAGE TEST: PASS")
		quit(0)
	else:
		print("GROUND COVERAGE TEST: FAIL")
		quit(1)
