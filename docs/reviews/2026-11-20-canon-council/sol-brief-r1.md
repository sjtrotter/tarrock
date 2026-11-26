Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock   Branch: docs/callings-ripple (HEAD da5e4ed; review the working tree)

## Context

Tarrock is a planned tarot-themed open-world action-adventure. The player is the Fool, unbinding
the 21 Major Arcana who hold a frozen world in place; the 21st is The World itself, so finishing
the journey ends the world, on purpose. Tone: Fable / MediEvil storybook — warm, dry, gently
mournful. The project is docs-first: `docs/` is the single source of truth (SSOT). Each
`docs/design/*.md` file declares what it **Owns** in its header; other docs must link, not
restate. `CLAUDE.md` at the repo root holds the SSOT rules and the review checklist — read it
first, then `docs/README.md` (the doc map).

The director (sole human) asked for a full consistency review of the story and the main SSOT
docs. Two further things are on the director's mind, and they are in scope:

1. **Return to 3D.** In Aug 2026 the project switched to a 2D top-down Godot game
   (`docs/final-claude-2d.md`, `docs/design/technical.md` §Engine status). The director now
   thinks 3D (the original Unity direction, `unity/`) is the right call. Flag every place in the
   canon docs where design depends on the 2D decision (camera, side-view sequences, "Overturn
   bubble", tile layouts, sprite-specific rules, combat readability tied to top-down, etc.) so
   the reversal can be scoped. Do not argue the engine decision itself; map what it touches.
2. **Hand-waved interactions.** The director's example: "how exactly does the player choose for
   the Lovers?" Find every place where the design says a choice, a judgment, a test, or a
   transformation happens but never says what the player physically does (which verb/input,
   what UI, what feedback, what failure looks like), or where two docs describe the same
   interaction differently. Include unbinding beats, Trump use, confessing, callings, Pip,
   the Querent, the endings, and any "the player decides/chooses/proves/offers" phrasing.

## Scope (read these)

- `CLAUDE.md`, `docs/README.md`, `docs/GDD.md`, `docs/GLOSSARY.md`
- `docs/design/narrative.md`, `world.md`, `arcana.md`, `characters.md`, `combat.md`,
  `progression.md`, `callings.md`, `npc-system.md`, `art-audio.md`, `art-bible.md`
- `docs/design/technical.md` — only §Engine status and anything that states game-design facts
- `docs/quests/README.md`, `docs/quests/TEMPLATE.md`, all of `docs/quests/main/` (MQ00–MQ21),
  and `docs/quests/side/SLATE.md`. Side quests: check frontmatter flags and spot-check content.
- `docs/final-claude-2d.md` for the 2D decision record.

Out of scope: Blender/3D modeling docs (`character-modeling-*`, `character-sculpt-reference.md`,
`3d-*` folders), `docs/gauntlet*/` run logs, code under `godot/` and `unity/`, the `.docx` files.

## What to find

A. Contradictions between docs (one fact stated two ways), and SSOT violations (a fact restated
   at length outside its owning doc, or canon living in a non-owning doc).
B. Glossary drift: spellings, region names, titles, terms used but not in `GLOSSARY.md`.
C. World-state flags: any `WS_*` used in a quest or design doc that is not in `world.md`
   §World-state matrix; quest `requires`/`fires`/`branches` naming flags or quests that don't
   exist; flags fired by two quests; flags nobody fires; order-independence holes.
D. Arcana: content not defensible from the card's traditional upright/reversed meaning; any
   Arcana dropping loot or being killed; unbinding beats out of the canon order
   (office cracks → name returns → Trump handed over personally).
E. Narrative: anything that quietly alters the twist, the endings, or the act structure owned by
   `narrative.md`; plot holes; motivations that don't hold; the Pip protection rule (only MQ18
   threatens Pip); CONFESSED handling.
F. Systems vs story: places where progression/combat/callings/economy contradict the story's
   premise (e.g. a frozen world that still has wages, day cycles, or rumor travel — check how
   the docs reconcile it, and flag where they don't).
G. The 2D-dependency map (item 1 above).
H. The hand-wave list (item 2 above): for each, quote the line, say what is missing, and propose
   the question the director must answer. Do not invent canon answers; pose questions.

Quote file:line for every finding. Prefer fewer, real findings over many speculative ones; a
"I would have written it differently" is not a finding.

## Reply format

VERDICT: CONSISTENT or CHANGES
SCORE: <n>/10 (consistency of the canon as it stands)

Then sections A–H. Each finding:
S<n> [blocker|should|nit] <file>:<line> <claim>. Evidence: <quote(s)>. Question/fix: <one line>

blocker = contradicts the twist/endings/acts, or two docs disagree about a load-bearing fact.
should = a real inconsistency or gap a builder will hit. nit = the rest.

End with "TOP QUESTIONS FOR THE DIRECTOR": the 10 most important open decisions, one line each.
