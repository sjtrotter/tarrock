# Narrative — SSOT

Owns: story, themes, act structure, the twist, endings, what passes between deals (the
memory of past Fools), the Querent mystery, dialogue style (with the time words, the
address templates and what adult matter is shown). Character detail lives in [`characters.md`](characters.md); per-boss story beats
live in [`arcana.md`](arcana.md); quest-level scripting lives in `../quests/`.

## Premise

The world is a tarot reading. Not metaphorically — the Great Reading is dealt age by age,
each Major Arcana taking its turn "in position" to give its age meaning, and when the
final card turns, the Shuffle comes: the world is gathered up and dealt anew. It has
happened countless times. Every deal, a world; every world, a journey; every journey, a
Fool.

This world was dealt after the last Shuffle, age by age, one Arcanum to an age — twenty
ages, and how long any of them lasted is never stated. Three hundred years ago, the
Reading stalled one card from the end. The final card — The World — was never turned. Since the Stall, the 21 Arcana have been locked in position,
and their virtues have calcified into tyrannies: the Sun cannot set, the Emperor's law
cannot amend, the Lovers cannot choose, and Death cannot end anyone at all. The land
lives in a golden, airless *pause*.

**TBD (director call):** real wind (2026-11-23, [`world.md`](world.md) §What the Stall
holds) makes "airless" literally false; whether the word stays as a figure of speech or
is replaced, here and in MQ21's Answer, is undecided.

The Fool wakes at the Cliff with a dog, a rose, a bindle, and a voice in their ear — the
Querent, the one the Reading is for. The task, as first presented: the Arcana are stuck,
so unbind them. Set the world moving again.

## The Twist

**The 21st Arcana is The World. Unbinding The World destroys it.**

This is not a late-game rug-pull; it is the game's gravity, planted from the first hour
and confirmed in the middle, so that Act III is played in full knowledge. The player
spends Act I liberating. Somewhere in Act II they do the arithmetic: every unbinding
restarts something by letting it *end* — sunsets end days, verdicts end trials, death
ends lives. The Reading itself is one unbinding from complete. Finishing the journey
means turning the final card. Turning the final card is the Shuffle. The Shuffle is the
end of the world.

The design intent: the player should keep going anyway — not tricked, but convinced.
Every region they've revived has already taught the argument: **a thing that cannot end
cannot live.** The frozen world isn't safe, it's dead and politely pretending otherwise.
The Fool is not the world's savior. The Fool is the world's *ending* — the kindest one
it could have asked for.

**The World's identity:** the previous Fool. Whoever completes the journey becomes The
World — the wreath-dancer at the Axis — and holds the world together until the next
Fool comes to relieve them. The Dancer has held this world since the last Shuffle:
through all twenty ages, and through the Stall. There is only ever one World, and it is
the last Fool to finish a journey (§Between deals). The Stall happened because for three
hundred years, no Fool came (why is the Querent mystery, below). The final fight is not a villain; it is an
exhausted predecessor who must be *earned past*, testing whether this Fool is strong
enough to carry what comes next.

## The Querent

The voice that guides the Fool. Warm, wry, evasive about specifics — the game's
narrator in the Fable tradition. What the Querent knows and when they lie is tracked
here and nowhere else:

- The Querent knows from the first line that the journey ends the world. Early guidance
  is honest but incomplete ("the cards are stuck, little Excuse; go turn them loose").
- Mid-game, once the player can't be talked out of the journey by the truth, the Querent
  confirms the twist rather than letting the player feel cheated by it (MQ13, Death's
  quest, is the canonical confession scene — Death refuses to pretend, and the Querent
  stops pretending too).
- **Who is the Querent?** Canon: the Querent is *the world itself* — the Spread, dimly
  aware, asking the question every querent asks: *how does my story end?* The Reading
  was always being dealt **for the world, about the world**. It has been waiting three
  hundred years for its answer, afraid of it, and finally asking anyway. The Stall
  happened because the world flinched — it saw the last card coming and refused to hear
  it, and no Fool could be dealt into a reading the querent had abandoned. The Fool
  exists because the world has, at last, found the courage to ask again.
- This is revealed only in the finale (MQ21), and only if the player has unbound all twenty
  Arcana (true ending). Rush endings leave the Querent's identity an open question.

## Act structure

Acts are narrative *weather*, not gates — the world is open throughout. Acts advance by
count of Arcana unbound (thresholds owned by [`world.md`](world.md) §Global states).

### Act I — The Deal (0–6 unbound)
Tone: storybook adventure. The Fool discovers the Spread and the rules of stasis.
Unbindings feel purely joyous: the carnival ends, crops fruit, roads open. The Querent
is playful. Seeds planted: every region has one NPC who *mourns* the change (drafted in
each quest doc), and Death's region is visibly the place the whole world refuses to
mention.

### Act II — The Turning (7–14 unbound)
Tone: awake and uneasy. World-changes compound visibly (night + weather + seasons +
mortality interact). NPCs start asking where this is heading. MQ13 (Death, "An Ending")
is the act's keystone and may be done any time — but if the player reaches 14 unbindings
without it, the Querent steers them to the Stillmarsh (soft narrative pressure only).
After MQ13, all remaining quest scripts use their post-confession dialogue variants:
everyone knows what the Fool's journey is now, and treats them accordingly — some with
gratitude, some with terror. (Every main quest doc from MQ02 on carries both variants.)

### Act III — The Shuffle (15–20 unbound)
Tone: elegiac, tender, resolved. The world is more alive than it has been in three
centuries and everyone knows it is ending. Regions get "last days" content: festivals,
goodbyes, debts settled, the traveling troupe's final show. The approach to the Axis is
the emotional summit; the fight itself is the release.

## The Fool's Reading (order matters)

The game is modeling a real divinatory act, so the player's own sequence is sacred: the
order in which the Arcana are unbound is recorded, card by card, as **the Fool's
Reading** — a 21-card spread whose first twenty cards the player deals across their whole playthrough without
being told they are dealing it. It is displayed in the Almanack as cards laid left to
right in the order they were turned. (Runtime representation: `world.md` §Global
states; glossary: `GLOSSARY.md`.)

How the order is felt:

1. **The world comments on sequence.** Quest docs already carry `[If WS_…]` variants for
   order-dependent pairs (world.md's order-independence rule); on top of that, ambient
   bark pools may reference notable sequence facts ("the sun set on us before we ever
   had stars," "Death came to the carnival before the show even closed"). Canonical
   motif examples live in `world.md` §The Fool's Reading; quests add theirs locally.
2. **The true ending is styled by it.** In MQ21, on the True Shuffle path only, the
   Querent lays the player's twenty cards out in the order they were turned, The World face-down at their end — *"your
   reading, little Excuse — you've been dealing it since the cliff"* — and reads three
   positions aloud:
   - **The first card turned** — *how the world woke*. Styles the ending's opening
     image and the dawn of the new deal.
   - **The eleventh card** (the middle) — *the heart of the journey*. Styles the
     Querent's reading of who this Fool was.
   - **The last card before The World** — *the world's final lesson*. Styles the tone
     of the gathering-up and the final farewell line.
3. **The Shuffle gathers in your order.** During the True Shuffle, regions fold closed
   in the order the player unbound them — the world ends in the order it woke.
4. **Rushed endings are unstyled**, deliberately. The Early Shuffle is a reading left
   incomplete — there is nothing to read, which is its own statement — and the
   Querent's identity likewise stays unrevealed there (§The Querent).

Design guardrail: the Reading *styles*; it never *branches* the endings into different
outcomes. There are three endings, not thousands — but no two True Shuffles read the
same.

## Endings

1. **The True Shuffle** (all twenty unbound, then MQ21): the Fool relieves the previous
   Fool, learns the Querent's identity, hears the Fool's Reading read back (§above),
   and turns the final card. The Shuffle plays out — not fire, but a gathering-up:
   regions fold closed **in the order the player unbound them**, each with a one-line
   farewell drawn from the player's choices. Final scene: a new deal, and a new Fool
   waking on the Cliff — the same Cliff, which no Shuffle gathers — its opening dawn
   styled by the first card the player ever turned; beside the player's Fool's old fire
   rests the carving they whittled on the road, finished (§Between deals). The player's
   Fool is now The World; Pip is already waiting beside the new one.
2. **The Early Shuffle** (MQ21 attempted with 1–20 Arcana still bound): the final fight
   includes a phase per still-bound Arcana. Brutally hard by design; beating it earns a
   shorter, harsher ending — the Shuffle comes with the world still half-frozen, and the
   farewell montage shows what never got to wake: still-bound regions fold frozen
   mid-gesture, no Reading is read, the Querent stays unrevealed, and the new deal comes
   up in a plain grey dawn. It completes the deal all the same, and passes everything on
   that the True Shuffle does, except that the carving is left half-whittled (§Between
   deals). Legendary for challenge runners, melancholy on purpose.
3. **The Refusal** (at the final choice, walk away): the game continues; the world stays
   alive at whatever state it has reached — its persons mortal, and aging, only if Death has been unbound. The Axis stays open.
   This is not a fail state — it is a genuine, playable "not yet," and the Querent
   respects it. The credits roll only on a Shuffle ending. The deal is not finished, so
   the Refusal passes nothing on; a Shuffle taken later from the same journey does.

## Between deals (the memory of past Fools)

The Shuffle gathers the Spread. It does not gather what was never dealt into it: the
Cliff, Pip, and the air. So a finished journey leaves a little of itself in the next
deal — never the old world, its people or its choices, only the traces below. Card
defence: the World is completion and the seed of the next cycle; and in the card game the
Excuse is never taken with the trick — it goes back to the hand that played it.

- **One World, and it is the last Fool.** Only the most recent finished journey passes
  on. The player's last Fool becomes the next deal's Dancer — **appearance only**; the
  fight is unchanged ([`arcana.md`](arcana.md) §XXI) and the name stays withheld (MQ21).
  "Appearance" is the body the player chose for that Fool, from the authored set
  ([`characters.md`](characters.md) §The Fool); what else of their look it carries is
  **TBD** ([`characters.md`](characters.md) §The Fool).
- **The Cliff is the same place every deal.** Each new deal wakes the Fool at one of a
  few authored wake spots on it, and the last Fool's fire — the one they woke beside —
  is there, cold. Layout and camp counts: [`world.md`](world.md) §Regions (the Cliff).
- **The carving.** Every Fool whittles at their rests ([`characters.md`](characters.md)
  §The Fool); the finished carving is the next Fool's keepsake, and it sits beside the
  last Fool's fire. A True Shuffle leaves it finished, crude or fine by what the Fool
  learned; an Early Shuffle leaves it half-whittled. The opening that finds it is MQ00's.
- **Pip remembers.** He digs up a bone he buried himself last deal (MQ00;
  [`characters.md`](characters.md) §Pip). The dog remembers what the Fool can't.
- **The old roads** the last Fool walked enter the next deal's wind, and only its wind,
  never its heat ([`world.md`](world.md) owns the wind; how is prototype work, **TBD**).

**Which endings pass it on.** Any Shuffle completes the deal and passes all of the above.
The Early Shuffle keeps its own tone (§Endings), plain grey dawn included where a True
Shuffle's first card would style it (§The Fool's Reading), and differs in one trace
only: the half-whittled carving. The Refusal passes nothing.

**The pristine state.** A world nobody has played still has its history: the canon
predecessor's own road, fire and camps, all authored, with their carving beside their
fire; they are the Dancer at the Axis.

**Ambient, never spoken.** The memory is shown, never said: nothing speaks of it beyond
the Querent's existing one-wink rule (§Dialogue style guide), which it does not extend.
No NPC recognises the Fool from a past deal, and the Fool remembers nothing of one
([`characters.md`](characters.md) §The Fool — not an amnesiac, genuinely new). No quest
requires the memory, no `WS_*` flag records it, and deleting it loses nothing: it is
presentation only (storage: [`technical.md`](technical.md)).

**TBD:** why the next deal stalls in its turn, and whether canon ever says. The Fool who
holds it did not cause its Stall (a Stall is a world's flinch, §The Querent); whether to
state that each world is its own querent with its own flinch, or to leave it unanswered,
is undecided.

## Themes (writer's checklist)

Every quest should touch at least one; MQ quests should touch the first.

1. **Endings are a mercy.** The frozen world is the villain; no Arcana is.
2. **Offices eat people.** Every Arcana is a person calcified into a role; unbinding
   returns their name. (Watch for this in dialogue: bound Arcana never use "I" with a
   personal name; unbound ones do.)
3. **Freedom isn't wanted by everyone.** Every unbinding hurts someone ordinary. Show
   them. Don't resolve them.
4. **The Fool is nobody, and that is a power.** Doors open for the card that belongs
   nowhere.

## Dialogue style guide

- **Register:** storybook British — Fable's warmth, MediEvil's gallows-cheer. Contractions
  yes; modern slang no; anachronism only as deliberate comedy and sparingly.
- **The Fool is voiced by choice, not monologue** — dialogue trees per the quest template.
  The Fool's selectable lines stay short (≤ 12 words) and include one foolish/earnest
  option wherever possible; it is the character's soul.
- **Humor rule:** jokes come from character and situation, never from the game winking
  at the player. The one exception is the Querent, who is allowed exactly one wink per
  quest.
- **Melancholy rule:** every comic scene owns one honest beat; every sad scene owns one
  laugh. This is the Fable/MediEvil tone in one sentence.
- **Card language:** common folk swear and bless by the deck ("by the Deal," "gods turn
  your card," "he's a few pips short of a suit"). Build the lexicon in quest docs; add
  recurring coinages to the glossary.
- **Time words.** This governs what people say. Where the sky gives no alternation
  (anywhere before `WS_SUN_UNBOUND`; the Stillmarsh before `WS_DEATH_UNBOUND`), nobody
  names a part of the day by its light: night, tonight, overnight, nightly, morning,
  evening, dawn, afternoon, sunrise. "Day" and "year" as counts of the clock stay
  ("three days' walk"); people keep the clock by bells and clocks
  ([`world.md`](world.md) §How people live). Vigils and rotas count turns ("till I
  tire"). Speaking of night as lost or forgotten is allowed. Before `WS_DEATH_UNBOUND`
  nobody speaks of a season as present or coming. Docs and narration keep the names of
  held light (held noon, candle-dusk); interface words (rest wake times, Days Lived,
  shifts) are untouched. A line that plays where the sky alternates (after
  `WS_SUN_UNBOUND`; in the Stillmarsh, after `WS_DEATH_UNBOUND` too) and names a part of
  the day gets day and night variants from the sky query ([`world.md`](world.md) §Time), written
  `[If DAY HERE: …]` / `[If NIGHT HERE: …]` as
  [`../quests/README.md`](../quests/README.md) defines them.
- **Addressing the Fool.** The player chooses the Fool's gender
  ([`characters.md`](characters.md) §The Fool), so a word that genders the Fool is an
  **address template**: "son", "lad", "boy", "sir", and kin and age words such as
  "grandfather" when they are aimed at the Fool. The template gives a word for each
  gender the line has one for and ends with a neutral word that any other gender takes
  ("friend", "stranger"; never a modern one). Words that speak *of* the Fool (he, she, his, her)
  follow the same rule; whether pronouns are chosen apart from the body is **TBD**.
  Only words about the Fool are templated: "Good lad" to Pip, or a grandfather calling
  his granddaughter "girl", stay as written. The string syntax is **TBD**
  ([`technical.md`](technical.md) §Localization). Until it is fixed, scripts write the
  address as a stopgap in brackets, masculine word first, feminine second, neutral word
  last: `[Address: lad/lass/friend]`. A line may give the neutral word alone. How a
  voiced line carries a template is **TBD** ([`art-audio.md`](art-audio.md) §VO plan).
- **Adult matter.** The Spread is a grown-up world and its themes may be mature, up to
  the rating ceiling ([`../GDD.md`](../GDD.md) §Target Platforms), but nothing explicit
  is shown. The **stream-safe** setting skips a scene or plays an authored replacement;
  it never blacks out or muffles. Which scenes it covers is **TBD**. How scenes are tagged: [`technical.md`](technical.md) §Stream-safe scenes.
