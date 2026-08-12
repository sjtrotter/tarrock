extends Node2D
class_name PaintedWalk8

## SPIKE B2: the 8-frame painted walk cycle, the "give the frames path a fair
## showing" answer to the shipping 4-frame cycle's defects (bindle stick only in
## frame 1, bag changing shape, head-bob happening once per cycle instead of
## twice - godot/art/ART-REQUESTS.md and godot/art/fool-frames-v2/manifest.json).
##
## Structurally this is PaintedWalk (painted_walk.gd) with twice the frames and
## twice the contacts: frames 0 and 4 are the two mirrored contacts (opposite
## leg forward), frames 2 and 6 are the two mirrored passing poses, and 1/3/5/7
## are in-betweens. Same non-uniform timing rule - contacts held CONTACT_RATIO
## times as long as everything else, same CYCLE length, so it stays a fair,
## directly-comparable stride-matched treadmill next to PaintedWalk and the
## Skeleton2D rig.

const FRAMES := [
	preload("res://art/fool-frames-v2/walk-0.png"),
	preload("res://art/fool-frames-v2/walk-1.png"),
	preload("res://art/fool-frames-v2/walk-2.png"),
	preload("res://art/fool-frames-v2/walk-3.png"),
	preload("res://art/fool-frames-v2/walk-4.png"),
	preload("res://art/fool-frames-v2/walk-5.png"),
	preload("res://art/fool-frames-v2/walk-6.png"),
	preload("res://art/fool-frames-v2/walk-7.png"),
]

## Measured per frame from the alpha, same convention as scripts/player.gd and
## painted_walk.gd: x on the alpha centroid, y on the lowest opaque pixel.
## Sprite2D is centred, so offset = cell centre - anchor. See manifest.json.
const OFFSETS := [
	Vector2(-15.9, -138.0),
	Vector2(-7.2, -136.0),
	Vector2(26.0, -136.0),
	Vector2(41.1, -136.0),
	Vector2(-17.6, -135.0),
	Vector2(-4.6, -134.0),
	Vector2(20.6, -136.0),
	Vector2(43.6, -136.0),
]

const CYCLE := 0.6
## Contact hold : other-frame hold. 2*contact + 6*contact/RATIO = CYCLE.
const CONTACT_RATIO := 1.5
const CONTACT_FRAMES := [0, 4]

## The reference figure height inside the 320 px action cell, averaged across
## the 8 frames (they vary 268-281 px pose to pose) - see manifest.json
## "native_figure_px". This is what NATIVE_FIGURE_PX derives art_scale() from,
## and it is deliberately picked so figure_height=122 reproduces the shipping
## SE 4-frame cycle's on-screen height exactly (scale = 297*0.419/273.375).
const NATIVE_FIGURE_PX := 273.375
const CELL_PX := 320.0

## Palette size for the "chunky storybook" preview. 0 disables quantisation.
@export var posterize_levels := 0
## Figure height on screen, in real pixels. 122 = what ships today.
@export var figure_height := 122.0
## Set > 0 to force a speed instead of deriving it from the stride.
@export var speed_override := 0.0

var _sprite: Sprite2D
var _textures: Array[Texture2D] = []
var _offsets: Array[Vector2] = []


func _ready() -> void:
	build()


func build() -> void:
	if _sprite != null:
		return
	_sprite = Sprite2D.new()
	_sprite.name = "Art"
	add_child(_sprite)
	rebuild_fidelity()


## The corrected timing: contacts held CONTACT_RATIO times the other frames.
static func frame_durations() -> Array[float]:
	var other := CYCLE / (2.0 * CONTACT_RATIO + 6.0)
	var contact := other * CONTACT_RATIO
	var out: Array[float] = []
	for index in FRAMES.size():
		out.append(contact if CONTACT_FRAMES.has(index) else other)
	return out


static func frame_at(time: float) -> int:
	return _frame_in(frame_durations(), time)


static func _frame_in(durations: Array[float], time: float) -> int:
	var total := 0.0
	for duration in durations:
		total += duration
	var t := fposmod(time, total)
	for index in durations.size():
		if t < durations[index]:
			return index
		t -= durations[index]
	return durations.size() - 1


func cycle() -> float:
	return CYCLE


func durations() -> Array[float]:
	return frame_durations()


## Screen pixels of ground per cycle: the same stride-to-height ratio the rig
## and the 4-frame painted spike walk at, so this spike isn't flattered either.
func cycle_distance_px() -> float:
	if speed_override > 0.0:
		return speed_override * cycle()
	var ratio := FoolCutoutRig.cycle_distance_px() / FoolCutoutRig.FIGURE_HEIGHT_PX
	return figure_height * ratio


func speed_px() -> float:
	if speed_override > 0.0:
		return speed_override
	return cycle_distance_px() / cycle()


func art_scale() -> float:
	return figure_height / NATIVE_FIGURE_PX


func rebuild_fidelity() -> void:
	var s := art_scale()
	var cell := maxi(int(round(CELL_PX * s)), 8)
	_textures.clear()
	_offsets.clear()
	for index in FRAMES.size():
		var image := (FRAMES[index] as Texture2D).get_image().duplicate() as Image
		image.convert(Image.FORMAT_RGBA8)
		image.resize(cell, cell, Image.INTERPOLATE_LANCZOS)
		if posterize_levels > 0:
			_quantise(image)
		_textures.append(ImageTexture.create_from_image(image))
		_offsets.append(OFFSETS[index] * s)
	_sprite.scale = Vector2.ONE
	set_frame(0)


func _quantise(image: Image) -> void:
	var step := 256.0 / float(posterize_levels)
	for y in image.get_height():
		for x in image.get_width():
			var pixel := image.get_pixel(x, y)
			if pixel.a < 0.35:
				image.set_pixel(x, y, Color(0, 0, 0, 0))
				continue
			image.set_pixel(x, y, Color(
				floor(pixel.r * 255.0 / step) * step / 255.0,
				floor(pixel.g * 255.0 / step) * step / 255.0,
				floor(pixel.b * 255.0 / step) * step / 255.0,
				1.0
			))


func set_frame(index: int) -> void:
	_sprite.texture = _textures[index]
	_sprite.offset = _offsets[index]


func scrub(time: float) -> void:
	build()
	set_frame(_frame_in(durations(), time))


func sprite() -> Sprite2D:
	build()
	return _sprite
