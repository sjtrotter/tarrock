Council round 4: the Axis approach and the traversal kit. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(the design docs have uncommitted changes). Ignore the `godot/` changes.

## Context

Read these first, in this folder (`docs/reviews/2026-11-20-canon-council/`):
- `council-brief-r1.md` §Overall context: the project, the twist and the SSOT rules.
- `council-brief-r3.md` and the three `council-*-r3.md` replies: the finale debate.

Canon now (working tree):
- **The world is a small globe under one sun.** The Axis is at the north pole and the
  Cliff at the south pole. Regions are placed by their light; placement is not yet ruled.
  Bound Arcana hold palls. See `docs/design/world.md` §The Spread, §Layout (its status
  banner) and §Time.
- **The finale stays open (director ruling).** It is long either way, and longest with
  offices still bound. Each bound office is imbued into the Dancer's own moveset, not
  copied. See `docs/design/arcana.md` §XXI and MQ21's gauntlet.
- **Before/after NPC memory (director ruling).** See `docs/design/npc-system.md` §Named
  vs. ambient NPCs.
- **Traversal canon today:**
  - `docs/design/combat.md` §Traversal in the top-down grammar (around lines 120-150)
    says there is no climbing verb and that free-climb dissolves the soft-gates.
  - `combat.md` §Unfoldings: the Bindle's sack and knot become a lantern or a rod;
    further unfoldings are TBD. Unfoldings are verbs, not growth, and no Arcana hands
    one over.
  - `docs/design/arcana.md`: the Hanged Man's feather-fall (Past, traversal headline
    #2), Overturn, and the Chariot mount (Triumph).
  - `world.md` §Hard and soft gates.
  - The director has said the game is returning to 3D (round 1). The top-down grammar
    lines are pre-3D.

## The director's words (verbatim, from two messages)

> remember, we are talking about an open world so ... how is the entrance only thru the
> hollows? how can we enforce that, and if its thru the hollows then wouldn't the player
> have unbound death already? i am kind of comparing this to breath of the wild, where
> hyrule castle is always there and available to go to but again it has phases of each
> other boss and whatnot. and there, there's also like mechanics you learn that if you are
> replaying make it easier to get to the castle once you know them (like parrying). and
> even there, there is the 'muck' i forget the name of it which hinders your progress up
> thru the castle too. i'm not saying we should adopt any of that per se, just giving an
> example.
> there's also the implication of allowing climbing (to an extent maybe?) as well as
> swimming (some?) and perhaps sailing too...
> maybe the bindle can actually transform? like for 'gliding' maybe even, or helping you
> float when you swim, or into a sail when you sail?
> unsure. again i am just naming things that could happen.

The lead's proposals to stress-test, not accept:
- **(P1)** Un-gate the Hollows land on every side, and keep the Death gate on MQ20 only
  (MQ20 already `requires: [WS_DEATH_UNBOUND]`). Before Death the graves are tended,
  empty and waiting; afterwards they fill.
- **(P2)** A "Malice" analog from canon: around the Axis approach, the palls of every
  still-bound Arcanum gather, and each unbinding thins the band, so the approach scales
  like the fight. Players who know the way through cross faster.
- **(P3)** Glide, float and sail become Bindle unfoldings.

## Questions

Q1. **The Axis approach.**
    (a) Is P1 right? What breaks: MQ20, MQ21's approach (MQ21:39 "from the Hollows'
        terraces"), world.md's gates and adjacency, the Hollows matrix effects, and
        side quests set in the Hollows or at the Axis?
    (b) Is P2 worth having? It costs one long finale plus a hard approach. Is it
        card-defensible (the World's wreath; the Stall converging)? Does it make the
        open finale feel gated? What does it look like and play like, concretely? Offer
        alternatives.
    (c) What "knowledge that speeds a replay" (like BotW's parry or known routes) fits
        this game, without new systems?

Q2. **The traversal kit in 3D.** For each of climbing, swimming, sailing and gliding:
    - in or out, and in what form (free, stamina-bound, marked surfaces only, places
      only)
    - who grants it: a base verb, a Bindle unfolding, a Trump, a Calling, or a
      world-state
    - what it does to the soft-gates, the difficulty bands, the globe's scale and
      streaming, and the prototype
    - its conflicts with canon: feather-fall (traversal headline #2), Overturn, the
      Chariot mount, the Waystation fast travel, hydrology, "bound water" (held breath,
      nothing moves; combat.md §Unfoldings, the Rod row), the Mere, the Confluence delta,
      the Divide's ferry and bridge, and the cloud sea
    - Address specifically: free-climb was ruled out because it dissolves geographic
      soft-gates (combat.md, around line 130). The director now floats "climbing to an
      extent". Propose the extent.

Q3. **P3: Bindle unfoldings for glide, float and sail.**
    - Does each fit the unfolding rules (verbs not growth; never from an Arcana; learned
      in the world or from a Minor) and the Fool card (the bindle holds what the
      traveler needs)?
    - How is each learned, and where on the globe? Remember a first-hour player can be
      anywhere.
    - If the Bindle glides, what is left for the Hanged Man's feather-fall to be? If it
      sails, what is left for the Chariot? Propose the split.
    - Sailing implies seas or large waters between regions. What does that do to globe
      placement and to the east-west pull (round 3's gap)?

Q4. **Order of work.** What must the globe prototype prove for traversal before canon is
    written? What can be written now?

## Reply format

SEAT: <your model>
Q1–Q4, each with: RECOMMENDATION, WHY (file:line evidence; card meaning where
relevant), OPTIONS (lean marked), DISAGREE (with canon, the director, the lead's P1–P3,
or "none"). Q2 as a table, one row per verb.
End with a ONE-LINE VERDICT, the TOP 5 DIRECTOR DECISIONS (ranked, one line each) and the
TOP 3 RISKS.
