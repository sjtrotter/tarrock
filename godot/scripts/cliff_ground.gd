extends Node2D
class_name CliffGround

## Ground for the Cliff.
##
## The island is one authored polygon. The ground inside it is FOUR LARGE PAINTED
## PLATES, and that is the whole ground layer:
##   Base    - a flat fill of the polygon, in the plates' own average colour. It is
##             both belt-and-braces against a seam and the clip mask that trims the
##             plates back to the island silhouette.
##   Plates  - `GROUND_PLATES`, each covering a quadrant of the island at one texel
##             per world pixel. The zoning is IN THE PAINT: the dry scoured rim, the
##             rich sheltered bowl, the worn path, the campsites and the dead ground
##             under the tree were all painted at generation time against a layout
##             rendered from the constants in this file. Plates overlap their
##             neighbours and the overlap is feathered, so no two meet on a line.
##   Detail  - one sparse interspersal pass: flowers in the sheltered bowl.
##   Rim     - cliff edge sprites.
##   Motes   - suspended specks in the air layer.
##
## NOTHING IS TINTED AT RUNTIME. The previous ground was ~565 small blob sprites at
## random rotations, each multiplied by a zone colour sampled at its own centre. That
## composite is what the director read as a "paint-mixing look", and the blobs' baked,
## mutually disagreeing light directions are what read as a "weird depth look" on
## flat ground. Both are gone: there is no `modulate` on any ground node, and the
## plates are painted with flat ambient light and no cast shadows.
##
## The zone functions below (`exposure_at`, `shelter_at`, `worn_at`, `shade_at`)
## survive because they are still the source of truth for WHERE things go - they
## drove the layout the plates were painted from, and they place the grass, the
## flowers and the props. They no longer colour anything.
##
## Regenerating the plates: `art/ground-plates-v1/README.md`.

const ISLAND: PackedVector2Array = [
	Vector2(700, 900),
	Vector2(1000, 675),
	Vector2(1200, 525),
	Vector2(1500, 300),
	Vector2(2200, 260),
	Vector2(2900, 340),
	Vector2(3500, 560),
	Vector2(4050, 900),
	Vector2(4400, 1350),
	Vector2(4480, 1900),
	Vector2(4300, 2400),
	Vector2(3900, 2800),
	Vector2(3300, 3060),
	Vector2(2600, 3140),
	Vector2(1900, 3050),
	Vector2(1300, 2800),
	Vector2(850, 2400),
	Vector2(620, 1850),
	Vector2(600, 1350),
]

const LEAP_GAP_EDGE := 1
const LEAP_POINT := Vector2(1150, 650)

const PATH_POINTS: PackedVector2Array = [
	Vector2(3820, 2560),
	Vector2(3400, 2300),
	Vector2(2950, 2150),
	Vector2(2600, 1900),
	Vector2(2400, 1700),
	Vector2(2050, 1450),
	Vector2(1655, 1240),
	Vector2(1430, 1000),
	Vector2(1150, 650),
]

# --- zones ---------------------------------------------------------------------
# The sheltered bowl holds the campsites; the rim is exposed; the dead tree casts a
# dead patch nothing grows in. These are the shapes the plates were painted from, and
# they still decide where grass, flowers and props may stand.
const BOWL_CENTRE := Vector2(2900, 2100)
const BOWL_RADIUS := 980.0
const EXPOSURE_DEPTH := 700.0
const DEAD_TREE_POSITION := Vector2(2250, 1250)
const SHADE_RADIUS := 470.0
## Nothing grows in the dead tree's shade.
const GROWTH_SUPPRESSION_RADIUS := 520.0
const CAMPSITES: PackedVector2Array = [
	Vector2(3750, 2500),
	Vector2(2950, 2150),
	Vector2(2600, 1900),
	Vector2(3250, 1800),
]

# --- ground plates ---------------------------------------------------------------
# Array order is draw order. Each plate's `rect` is its world-space footprint; the
# texture is stretched onto it, so a plate can be stored at any resolution. Every
# plate after the first reaches `PLATE_OVERLAP` px into the ones already drawn and
# has that strip feathered out, which is why they can be independently painted
# images and still read as one page.
const PLATE_OVERLAP := 160.0
const GROUND_PLATES := [
	{
		"texture": preload("res://art/ground-plates-v1/plate-nw.webp"),
		"rect": Rect2(600, 260, 1940, 1440),
	},
	{
		"texture": preload("res://art/ground-plates-v1/plate-ne.webp"),
		"rect": Rect2(2380, 260, 2100, 1440),
	},
	{
		"texture": preload("res://art/ground-plates-v1/plate-sw.webp"),
		"rect": Rect2(600, 1540, 1940, 1600),
	},
	{
		"texture": preload("res://art/ground-plates-v1/plate-se.webp"),
		"rect": Rect2(2380, 1540, 2100, 1600),
	},
]
## Opacity at or above which the plate layer counts as covering a point. Plates are
## straight-alpha and overlap, so coverage is the composite, not any single plate.
const PLATE_OPAQUE := 0.99

## The plates' own average colour, so a sliver of base showing anywhere reads as more
## ground rather than as a hole. Measured, not eyeballed - see
## `art/ground-plates-v1/README.md`.
const BASE_GROUND_COLOR := Color(0.478, 0.424, 0.215, 1.0)

## The one interspersal pass over the plates. Flat-lit, so it cannot reintroduce the
## depth conflict the scattered stones and dug-pit earth blobs caused; see
## `art/derived-placeholder/make_flat_ground.py`.
const DETAIL_FLOWERS := preload("res://art/derived-placeholder/flat-ground/flowers-0.png")
const FLOWER_COUNT := 22

const CLIFF_NORTH := preload("res://art/game-ready-sprites-v1/frames/environment/terrain/cliff-north.png")
const CLIFF_EAST := preload("res://art/game-ready-sprites-v1/frames/environment/terrain/cliff-east.png")

## Motes hang in the air layer, above ground and characters both.
const MOTE_Z_INDEX := 60

## Decoded plate alpha, built on demand. Only the coverage query needs it, and that
## is a test and tooling path - the game never pays for the decode.
var _plate_images: Array[Image] = []


func _ready() -> void:
	# The base fill doubles as the clip mask: the plates deliberately overshoot the
	# rim so edge points stay covered, and clipping to the island polygon keeps that
	# overshoot from spilling out over the cloud-sea.
	var base := Polygon2D.new()
	base.name = "Base"
	base.polygon = ISLAND
	base.color = BASE_GROUND_COLOR
	base.clip_children = CanvasItem.CLIP_CHILDREN_AND_DRAW
	add_child(base)

	var plates := Node2D.new()
	plates.name = "Plates"
	base.add_child(plates)
	_build_plates(plates)

	var detail := Node2D.new()
	detail.name = "Detail"
	base.add_child(detail)
	_build_detail(detail)

	var rim := Node2D.new()
	rim.name = "Rim"
	add_child(rim)
	_build_rim(rim)

	_build_boundary()

	var motes := Node2D.new()
	motes.name = "Motes"
	motes.z_index = MOTE_Z_INDEX
	add_child(motes)
	_build_motes(motes)


static func island_polygon() -> PackedVector2Array:
	return ISLAND


# --- zone queries --------------------------------------------------------------

static func distance_to_island_edge(point: Vector2) -> float:
	var best := INF
	for edge_index in range(ISLAND.size()):
		var a := ISLAND[edge_index]
		var b := ISLAND[(edge_index + 1) % ISLAND.size()]
		best = minf(best, point.distance_to(Geometry2D.get_closest_point_to_segment(point, a, b)))
	return best


static func distance_to_path(point: Vector2) -> float:
	var best := INF
	for edge_index in range(PATH_POINTS.size() - 1):
		var closest := Geometry2D.get_closest_point_to_segment(point, PATH_POINTS[edge_index], PATH_POINTS[edge_index + 1])
		best = minf(best, point.distance_to(closest))
	return best


## 1.0 on the wind-scoured rim, 0.0 deep inside.
static func exposure_at(point: Vector2) -> float:
	return clampf(1.0 - distance_to_island_edge(point) / EXPOSURE_DEPTH, 0.0, 1.0)


## 1.0 in the middle of the sheltered bowl, 0.0 outside it.
static func shelter_at(point: Vector2) -> float:
	var bowl := clampf(1.0 - point.distance_to(BOWL_CENTRE) / BOWL_RADIUS, 0.0, 1.0)
	return bowl * (1.0 - exposure_at(point))


## 1.0 directly under the dead tree, 0.0 beyond its shade.
static func shade_at(point: Vector2) -> float:
	var t := clampf(1.0 - point.distance_to(DEAD_TREE_POSITION) / SHADE_RADIUS, 0.0, 1.0)
	return t * t * (3.0 - 2.0 * t)


## 1.0 on trodden ground - the path and the campsites - 0.0 where nobody walks.
static func worn_at(point: Vector2) -> float:
	var worn := clampf(1.0 - distance_to_path(point) / 210.0, 0.0, 1.0)
	for campsite in CAMPSITES:
		worn = maxf(worn, clampf(1.0 - point.distance_to(campsite) / 300.0, 0.0, 1.0))
	return worn


## Growing things are suppressed in the dead tree's shade.
static func growth_allowed_at(point: Vector2) -> bool:
	return point.distance_to(DEAD_TREE_POSITION) >= GROWTH_SUPPRESSION_RADIUS


# --- ground coverage -----------------------------------------------------------

## Opacity of the plate layer at a world point, compositing every plate that reaches
## it. This is the regression-testable form of "no cloud shows through the island".
func plate_opacity_at(point: Vector2) -> float:
	_ensure_plate_images()
	var transparency := 1.0
	for index in range(GROUND_PLATES.size()):
		var rect: Rect2 = GROUND_PLATES[index]["rect"]
		if not rect.has_point(point):
			continue
		var image: Image = _plate_images[index]
		var local := (point - rect.position) / rect.size
		var x := clampi(int(local.x * image.get_width()), 0, image.get_width() - 1)
		var y := clampi(int(local.y * image.get_height()), 0, image.get_height() - 1)
		transparency *= 1.0 - image.get_pixel(x, y).a
		if transparency <= 0.0:
			break
	return 1.0 - transparency


## True when the painted plates cover this point on their own.
func plate_coverage_at(point: Vector2) -> bool:
	return plate_opacity_at(point) >= PLATE_OPAQUE


## True when anything opaque is under this point - the base fill counts.
func has_ground_at(point: Vector2) -> bool:
	if plate_coverage_at(point):
		return true
	return Geometry2D.is_point_in_polygon(point, ISLAND)


func ground_plate_count() -> int:
	return GROUND_PLATES.size()


func _ensure_plate_images() -> void:
	if not _plate_images.is_empty():
		return
	for plate in GROUND_PLATES:
		var texture: Texture2D = plate["texture"]
		_plate_images.append(texture.get_image())


# --- builders ------------------------------------------------------------------

func _build_plates(parent: Node2D) -> void:
	for plate in GROUND_PLATES:
		var texture: Texture2D = plate["texture"]
		var rect: Rect2 = plate["rect"]
		var sprite := Sprite2D.new()
		sprite.texture = texture
		# Anchored top-left so the plate lands on its world rect exactly, whatever
		# resolution it happens to be stored at.
		sprite.centered = false
		sprite.position = rect.position
		sprite.scale = rect.size / Vector2(texture.get_size())
		parent.add_child(sprite)


## The plates carry the ground. This is the only thing scattered on top of them: a
## few flowers in the sheltered bowl, where nobody walks and the tree has not killed
## everything. No stones and no dug earth - see the class comment.
func _build_detail(parent: Node2D) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 74072
	_scatter(parent, rng, DETAIL_FLOWERS, FLOWER_COUNT, 0.34, 0.6, func(point: Vector2) -> float:
		if not growth_allowed_at(point):
			return 0.0
		return shelter_at(point) * (1.0 - worn_at(point)))


func _scatter(
	parent: Node2D,
	rng: RandomNumberGenerator,
	texture: Texture2D,
	count: int,
	min_scale: float,
	max_scale: float,
	weight: Callable
) -> void:
	var bounds := _island_bounds()
	var placed := 0
	var attempts := 0
	while placed < count and attempts < count * 400:
		attempts += 1
		var point := Vector2(
			rng.randf_range(bounds.position.x, bounds.end.x),
			rng.randf_range(bounds.position.y, bounds.end.y)
		)
		if not Geometry2D.is_point_in_polygon(point, ISLAND):
			continue
		if rng.randf() > float(weight.call(point)):
			continue
		var sprite := Sprite2D.new()
		sprite.texture = texture
		sprite.position = point
		sprite.rotation = rng.randf_range(0.0, TAU)
		var detail_scale := rng.randf_range(min_scale, max_scale)
		sprite.scale = Vector2(detail_scale, detail_scale)
		parent.add_child(sprite)
		placed += 1


func _build_rim(parent: Node2D) -> void:
	for edge_index in range(ISLAND.size()):
		var a := ISLAND[edge_index]
		var b := ISLAND[(edge_index + 1) % ISLAND.size()]
		var edge := b - a
		var normal := edge.normalized().orthogonal()
		var midpoint := (a + b) * 0.5
		if Geometry2D.is_point_in_polygon(midpoint + normal * 8.0, ISLAND):
			normal = -normal
		# Tighter than the 320 px tile width so neighbouring rim sprites overlap and
		# the clipped ground edge never shows between them.
		var steps := maxi(1, ceili(edge.length() / 160.0))
		for step_index in range(steps):
			var sprite := Sprite2D.new()
			sprite.position = a.lerp(b, (step_index + 0.5) / float(steps))
			# TODO(art): only north- and east-facing rim tiles exist; south and west
			# reuse them. Proper facings are on godot/art/ART-REQUESTS.md.
			if absf(normal.y) >= absf(normal.x):
				sprite.texture = CLIFF_NORTH
			else:
				sprite.texture = CLIFF_EAST
				sprite.flip_h = normal.x < 0.0
			parent.add_child(sprite)


func _build_boundary() -> void:
	var boundary := StaticBody2D.new()
	boundary.name = "IslandBoundary"
	add_child(boundary)
	for edge_index in range(ISLAND.size()):
		if edge_index == LEAP_GAP_EDGE:
			continue
		var a := ISLAND[edge_index]
		var b := ISLAND[(edge_index + 1) % ISLAND.size()]
		var edge := b - a
		var rectangle := RectangleShape2D.new()
		rectangle.size = Vector2(edge.length(), 48.0)
		var collision := CollisionShape2D.new()
		collision.name = "Edge%d" % edge_index
		collision.shape = rectangle
		collision.position = (a + b) * 0.5
		collision.rotation = edge.angle()
		boundary.add_child(collision)


func _build_motes(parent: Node2D) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 74074
	var bounds := _island_bounds()
	var placed := 0
	while placed < 60:
		var point := Vector2(rng.randf_range(bounds.position.x, bounds.end.x), rng.randf_range(bounds.position.y, bounds.end.y))
		if not Geometry2D.is_point_in_polygon(point, ISLAND):
			continue
		var mote := Polygon2D.new()
		# A diamond rather than a square: motes are specks of light, not pixels.
		var size := rng.randf_range(2.4, 4.6)
		mote.polygon = PackedVector2Array([
			Vector2(0.0, -size), Vector2(size * 0.7, 0.0), Vector2(0.0, size), Vector2(-size * 0.7, 0.0)
		])
		mote.color = Color(1.0, 0.97, 0.88, rng.randf_range(0.22, 0.38))
		mote.position = point
		parent.add_child(mote)
		placed += 1


func _island_bounds() -> Rect2:
	return island_bounds()


static func island_bounds() -> Rect2:
	var bounds := Rect2(ISLAND[0], Vector2.ZERO)
	for point in ISLAND:
		bounds = bounds.expand(point)
	return bounds
