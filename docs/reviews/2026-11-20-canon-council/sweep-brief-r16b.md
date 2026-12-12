Sweep brief: finish the round-16 quest sweeps (2026-12-11)

You are one of several parallel writers finishing the quest half of the round-16 canon
pass for the Tarrock docs. Repo: /home/betty/Projects/tarrock, branch
`docs/consistency-fixes`. The pass started from base commit `45220bb`; the owner-doc half
(units 1–5) is done and committed in WIP commit `b61c571`. The previous orchestrator died
mid-sweep, so some quest files were edited without a surviving report and others were
never touched. **You own only the quest files named in your task. Edit nothing else.**

## Read first

1. `CLAUDE.md`: the SSOT rules and review checklist sections 1 and 2 (you run them on
   each of your files).
2. `docs/reviews/2026-11-20-canon-council/orchestrator-brief-r16.md`: the original brief.
   Its **Hard constraints** section (including the **Keep TBD, do not decide** fence) binds
   you exactly. Ignore its "How to run it" staffing section: you are a writer, not an
   orchestrator, and you do not spawn agents.
3. `docs/reviews/2026-11-20-canon-council/director-rulings-final.md` §O–§U. **§U wins over
   everything earlier**, including the council seats' replies.
4. The owner-doc changes already made: `git diff 45220bb b61c571 -- docs/design
   docs/GLOSSARY.md docs/GDD.md docs/quests/README.md docs/quests/TEMPLATE.md`, plus
   `orchestrator-ledger-r16.md` (rows for units 1–5). Quests must agree with the owner
   docs as they now stand; you link to them, never restate them.
5. For each of your files: every mention of it in the round-16 seats' Q2 edit lists
   (`grep -n '<quest id>' docs/reviews/2026-11-20-canon-council/council-*-r16.md`) and in
   the round-13 replacement tables (`council-*-r13.md`). These are your work list. Where
   seats differ, follow §U; where §U is silent, follow the most specific seat text
   consistent with the rulings; where still unclear, write **TBD** in the quest's
   `Open questions` (never choose between seats on a director-level point).
6. `docs/design/narrative.md` §Dialogue style guide, and the Pip protection rule in
   `docs/design/characters.md`.

## What to do for each file you own

1. **Check what is already there.** `git diff 45220bb -- <file>` shows any earlier sweep's
   edit. If there is one, verify it line by line against the rulings and the seats' edit
   lists for that file: finish anything missing, fix anything wrong, and keep what is
   right. If there is none, do the full sweep from the edit lists.
2. **The §U.8 time-word sweep.** Grep the file for light words (night, tonight, overnight,
   nightly, morning, evening, dawn, dusk, afternoon, sunrise, sunset, midnight, noon,
   season words: spring/summer/autumn/winter as seasons). Judge each hit by where and when
   the line plays: who says it, which region, which world state. Spoken lines that name a
   part of the day by its light where the sky gives no alternation get rewritten (bells,
   clocks, turns, "after the next bell"); lines that play after the Sun is unbound get
   `[If DAY/NIGHT HERE]` variants per §U.8; narration and doc prose keep the names of held
   light (held noon, candle-dusk); interface words are untouched; speaking of night as lost
   or forgotten is allowed. No present or coming season before Death is unbound.
3. **The other rulings that touch quests**, each checked against the file: persons and the
   two holds, the register of office creatures and the no-harm boundary (§U.1–U.5);
   verbs of life, harvests (§U.6–U.7); MQ00's thesis line (§U.9); the small repairs and
   address templates (§U.16, §T.3, template syntax as defined by unit 5 in the owner
   docs); tenure language (never "bound" or "held" for tenancy); "person" never
   "sentient"; pestilence premise only (§U.17); the press (§U.18).
4. **Checklist.** Run CLAUDE.md sections 1 and 2 on the file: glossary terms exactly,
   frontmatter flags real, `[If WS_…]` variants and `[If CONFESSED]` variants where the
   rulings change a key scene, Fool lines ≤ 12 words with one earnest/foolish option, one
   honest beat per comic scene and one laugh per sad one, no modern slang, at most one
   Querent wink. Do not promote any quest's status.
5. **When a quest needs canon that is not in an owner doc,** do not invent it and do not
   edit the owner doc. Write the gap as TBD in the quest's `Open questions` and report it
   as an owner-doc request.

Match each file's existing voice and structure. Keep edits as small as the rulings allow;
do not rewrite scenes for taste. Do not commit, stage, stash or run any git command that
changes state (read-only git is fine). Other writers are editing other quest files in the
same working tree at the same time: never touch a file outside your list, and never
revert changes you did not make.

## Your report (your final message)

For each file you own:
- **State found:** edited earlier / untouched; whether the earlier edit was complete.
- **Changes:** one row per change, `| file:line (post-edit) | ruling | what changed |`.
- **TBDs** written or kept, and why.
- **Owner-doc requests:** canon the quest needs that the owner docs lack (file, the gap,
  the ruling it comes from).
- **Departures** from a seat's suggested text, and why.
- **Checks run** and their result (say plainly which checks you did not run).
Also list any place where you believe a ruling is wrong or contradicts another
(file:line). Do not claim checks you did not run.
