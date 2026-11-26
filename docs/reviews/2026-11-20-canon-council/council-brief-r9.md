Council round 9: an honest feasibility assessment. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(many uncommitted doc edits). Ignore `godot/` changes.

## What the director asked

> "Give me an honest assessment from the council: is this actually doable? Is it too
> complicated? Maybe we could try to test it out somehow?"

The director wants candour, not encouragement. "Ambitious but doable" without numbers,
names and a reason is not an answer. If the honest answer is "not as written", say so and
say what would make it doable. Do not soften to be agreeable; do not inflate to look
rigorous either: a risk with no plausible failure path is a nit.

## Who is building it

- One human director (design, final calls, hand-sculpting the hero character in Blender)
  plus an AI dev team (Claude Fable/Opus/Sonnet agents, GPT Codex seats). No artists,
  animators, audio people or QA beyond these. Time is the budget; the bar is "iterated
  until polished" (`docs/GDD.md` §Iteration clause).
- Compute: one 16 GB Linux desktop whose NVIDIA GPU is CUDA-only (no display path) and
  which has had stability trouble under heavy load; a headless build server without a
  GPU may become available.
- What exists in code today: a Unity project (`unity/`) with one shipped greybox scene,
  the Cliff (MQ00), with EditMode/PlayMode tests; a Godot 4 project (`godot/`) with 2D
  top-down game systems built in an earlier phase; the shared C# library (`shared/`); a
  browser globe/climate prototype (`docs/reviews/2026-11-20-canon-council/concepts/`).
  The hero character model is still being sculpted. Form (2D vs 3D) is officially
  undecided; the director has said they want to go back to 3D.

## What to read

- `CLAUDE.md`, `docs/GDD.md`, `docs/README.md`.
- `docs/reviews/2026-11-20-canon-council/director-rulings-final.md`: every design decision
  from rounds 4–7 (sky, climate, real wind, the Fool's wake, the memory of past Fools,
  travel, water, horses, weather and the body).
- `docs/reviews/2026-11-20-canon-council/orchestrator-ledger.md` (skim; its last section
  lists the 148 TBDs) and the round-8 replies `council-*-r8b.md`.
- The owning docs as you need them: `docs/design/world.md` (now ~800 lines: §Time, §What
  the Stall holds, §The Fool's wake, §Travel on the globe, §Hydrology, the matrix),
  `combat.md`, `arcana.md`, `narrative.md`, `technical.md`, `callings.md`,
  `progression.md`, `npc-system.md`, `art-audio.md`; the 22 main quests in
  `docs/quests/main/` and the side-quest SLATE.
- `concepts/index.html` and `climate.js`; you may run climate.js headless with node; do
  not write into the repo.

## Questions

Q1. **Is it doable, as written, by this team?**
    - Size the whole game honestly: regions, Arcana encounters, quests, NPCs, systems,
      art and animation (2D vs 3D), audio. Give rough orders of magnitude (assets,
      encounters, person-months of AI-team work, or whatever unit you can defend).
    - Name the single hardest thing, and the thing most likely to sink the project.
    - What does the AI-team staffing make easy here, and what does it make hard (art
      consistency, animation, feel, tuning, playtesting)?

Q2. **Is it too complicated?**
    - Rank the systems (sky/spin/orbit, climate model and baked tables, real wind + the
      wake, the memory of past Fools, time-as-reward stages and climate events, Callings,
      the water kit, horses, passage, Renown, the Reading/ending styling, the 21
      encounters, the 2D/3D dual form) by **cost** against **what a player actually
      feels**. Which pay for themselves? Which are complexity a player will never notice?
    - Where do systems multiply each other's bug surface (e.g. sky × climate × wind ×
      sailing × memory × time stages × order-independence across 20 Arcana)? Count the
      states a tester would have to cover if you can.
    - Name cuts: what to drop, what to keep in the docs but defer, and what to simplify
      (with the simpler version). Keep the twist, the endings and the card meanings.

Q3. **Is the canon itself in shape to build from?** Contradictions, 148 TBDs, docs ahead
    of code, a dual form still undecided. Which open decisions *block* building, and
    which can safely wait?

Q4. **How do we test it?** Design the smallest experiments that would tell the director
    whether this works — before more canon is written.
    - For each: what it builds (browser prototype, headless sim, paper/greybox, an engine
      vertical slice), its pass/fail criteria, a timebox, and what decision it unlocks.
    - Include: what can be learned now in the existing browser globe; what needs an
      engine; one test of whether the *feel* (travel "almost boring but balanced", the
      Stall's held tableau with moving air, a Callings shift) is fun, not just
      functional; and one test of the AI team's ability to produce consistent art and
      animation at the needed volume.
    - Order them. Say which one to run first and why.

Q5. **Verdict and the next step.** GO, GO WITH CUTS, or RETHINK. One paragraph a director
    can act on tomorrow.

## Reply format

SEAT: <your model>
Q1–Q5, each with: ASSESSMENT, WHY (file:line evidence where it helps), OPTIONS (lean
marked), DISAGREE (with the rulings or the docs, or "none").
End with a ONE-LINE VERDICT, the TOP 5 CUTS OR SIMPLIFICATIONS, the TOP 3 TESTS (in order)
and the TOP 3 RISKS. Aim for under ~3,000 words.
