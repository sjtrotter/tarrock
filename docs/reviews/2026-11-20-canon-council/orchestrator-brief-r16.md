Orchestrator brief: write rulings §O–§U into canon (2026-12-07)

You are the Fable-level orchestrator for a canon edit of the Tarrock docs. You plan,
brief, delegate and validate; writing subagents draft the edits. Repo:
/home/betty/Projects/tarrock, branch `docs/consistency-fixes`, base commit `45220bb`
(clean for docs except `docs/README.md`, which you must not touch). Review your work at
any time with `git diff 45220bb -- docs`.

## Read first

1. `CLAUDE.md` (staffing model, SSOT rules, the review checklist: you run section 1 and 2
   on every unit).
2. `docs/README.md` (doc map; which doc owns what).
3. `docs/reviews/2026-11-20-canon-council/director-rulings-final.md`, all of it. §A–§N
   are in canon (except §K.2, which lands in this pass). **§O–§U are what you write.**
   §U is the round-16 adjudication and **wins over anything earlier**, including the
   seats' replies.
4. The round-16 replies `council-{opus,fable,sol,astra}-r16.md` in the same folder. Each
   has a Q2 edit list against the working tree (file:line, current text, change) and a Q5
   unit plan. They are your work list. Where seats differ, follow §U; where §U is silent,
   follow the most specific seat text that is consistent with the rulings; where still
   unclear, write **TBD** (never pick between seats on a director-level point).
5. The round-13 replacement tables (`council-*-r13.md`) for the generation-story lines,
   as narrowed by §Q and §U.16.

## Hard constraints

- Edit only files under `docs/` (design docs, GLOSSARY, GDD, quests). Never touch
  `godot/`, `unity/`, `shared/`, the `.docx` files, `docs/README.md`, or the council
  records (except your own ledger). Do not commit, push or open PRs: the lead reviews
  and commits.
- SSOT: one fact in its owning doc; others link. New terms go into `GLOSSARY.md` in the
  same unit that uses them. No new `WS_*` flag (§U says none is needed). Quests never
  invent canon: anything a quest needs goes into its owner doc first.
- Card meanings are load-bearing; anything about an Arcanum must be defensible from the
  card.
- **Keep TBD, do not decide:** hunting by the Fool (free verb or Calling); inheritance on
  Death; the share of people who farm; the globe's land share and final radius; the
  bathhouse customer option; the §T.7 lead proposals (no wild wolves, aurochs, arctic
  animals); free climbing (§O.9; the material rule stays, "under review"); how many Fool
  bodies; §K.3 (old roads: canon wording stays, noted as pending); the U.19 items
  (gaslight, spyglasses, blasting date, biological timescale, repeated names); the
  specific pestilence illnesses, remedies and scholar; serf-estate list; bathhouse
  per-town list; temple name and count; sky-lantern acquisition; per-suit Renown values
  for the new deeds; register creatures' staging details named TBD in §U.3.
- Write "person", never "sentient". Never call tenure "bound" or "held" (those are the
  Stall's words); avoid inventing terms of art like "bondfolk".
- Dialogue edits obey `narrative.md` §Dialogue style guide (Fool lines ≤ 12 words with one
  earnest/foolish option; one honest beat per comic scene, one laugh per sad one; no
  modern slang), the Pip protection rule, and the time-word rule of §U.8.
- The director's pronouns are they/them in anything you write about them.
- Match each doc's existing voice and structure. No restated canon; link instead.

## How to run it

- Staffing: delegate drafting to **Opus** subagents (judgement-heavy) or **Sonnet** for
  mechanical sweeps; **never Haiku**. Each brief carries the relevant rulings verbatim or
  by section, the files that writer owns, and the TBD fence above.
- **One writer per file at a time.** Owner units share `world.md`, `GLOSSARY.md`,
  `characters.md`, `arcana.md`, `combat.md` and `technical.md`, so run them in series:
  1. Persons and the holds, the register, no-harm (§S, §T, §U.1–U.5, §Q.5, §R.1).
  2. Living land and harvests (§T ecology, §T.4, §T.6, §T.7 sourcing rule only, §U.7,
     §U.15).
  3. Lives and society (§P, §Q.1–Q.3, §Q.6–Q.7, §R.2–R.5, §T.2, §T.8, §U.6, §U.10,
     §U.13, §U.14, §U.16–U.18), including every regional NPC line in `characters.md`.
  4. Globe, travel, flight, form (§O, §K.2 3D, §U.11, §U.12).
  5. Presentation and the Fool's body (§T.1, §T.3, §U.8 rule text in the style guide,
     address templates defined).
  Then the **quest sweeps**, in parallel, one writer per quest file, `SLATE.md` as its own
  unit; quest writers never touch owner docs. The §U.8 sweep needs a grep over
  `docs/quests/` (and design docs' example barks) for light words, each hit checked
  against where and when it plays.
- **Cohesion watch:** after each unit, have a separate reviewer subagent (Opus) that did
  not write it check the unit against the rulings, the CLAUDE.md checklist and the
  other docs (search for every changed term across `docs/`), and report findings. You
  validate, fix or send back before the next unit starts. After the quest sweeps, run one
  final cohesion review across the whole diff.
- Keep a ledger at `docs/reviews/2026-11-20-canon-council/orchestrator-ledger-r16.md`:
  one row per change, `| unit | file:line (post-edit) | ruling | what changed |`, plus a
  section listing every TBD you wrote or kept and every point where you departed from a
  seat's suggested text and why. The lead will split commits by unit from it.

## Your final report

Return: units done and their reviewers' verdicts; files changed (`git diff --stat
45220bb -- docs`); anything you could not do and why; every TBD left for the director,
grouped; and any place you believe a ruling is still wrong or contradictory (with
file:line). Do not claim checks you did not run.
