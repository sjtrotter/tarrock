Council round 16: cement the rulings before the canon pass. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(uncommitted doc edits from the §K–§N canon pass are present). Ignore `godot/`, the
`.docx` files and `docs/README.md`'s uncommitted edit.

## What the director asked

> "do a council pass on all the canon rulings I've made to cement them and then run the
> fable subagent to make the changes and commit them after review"

Next, a Fable orchestrator with writing subagents will put rulings §O–§T of
`docs/reviews/2026-11-20-canon-council/director-rulings-final.md` into canon (with the
round-13 replacement tables in `council-*-r13.md`). Your job is to make sure the
rulings are coherent, complete enough to write without inventing, and card-true, and to
give the writers an exact edit list. The writers follow `CLAUDE.md` (SSOT: one fact in
its owning doc; new terms to GLOSSARY.md; `WS_*` flags only from world.md's matrix;
card meanings are load-bearing; quests never invent canon; undecided points are TBD).

Read: `CLAUDE.md`; `docs/README.md` (doc map); the whole rulings file (§A–§N are
already in canon, §O–§T are not); `council-*-r12.md` to `council-*-r15.md` where a
ruling points to them; then the canon docs the rulings touch (`GDD.md`, `GLOSSARY.md`,
`docs/design/world.md`, `arcana.md`, `characters.md`, `narrative.md`, `npc-system.md`,
`callings.md`, `progression.md`, `combat.md`, `technical.md`, `art-audio.md`,
`art-bible.md`, and the quests the rulings or r13/r15 tables name).

**Not ruled; writers must keep these TBD, not decide them:** hunting (free verb or a
Calling); inheritance resuming on Death; the share of people who farm; the globe's land
share and radius (§T.6 allows growth); the bathhouse discreet-customer option; §T.7's
lead proposals (no wild wolves, aurochs, arctic animals); §O.9 free climbing; how many
Fool bodies. §T.5 records the Chariot's team as two horses on the lead's reading of an
ambiguous answer: write it, and flag it in your reply only if the card or canon argues
for the sphinxes.

## Questions

Q1. **Rulings against rulings.** Find every place where two rulings (any of §A–§T)
    contradict, overlap unclearly, or where a later ruling silently supersedes an
    earlier one without saying so. For each: quote both, say which should win and why
    (later date wins unless the director said otherwise), and give the exact wording
    the rulings file should carry. Pay attention to: §P.1 vs §S.3 (who is looped);
    §P.2/§Q.3 vs §S.1 (ageing and birth for persons vs beasts); §Q.5 vs §S.2/§T
    (no-harm for office creatures, MQ19's pony); §R.3 vs §T.2 (bathhouses); §R.4 vs
    §T.2/§T.8 (where "almost anything" stops); §T.4 vs world.md's Empress row; §M/§N vs
    §Q.2 (day/night words); §O.1 vs §T.6.

Q2. **Rulings against canon: the edit list.** For every ruling in §O–§T, list each canon
    line in the working tree that must change, as `file:line — current text (short) —
    required change`, grouped by owning doc. Include the r13 and r15 "lines that break"
    tables, checked against the current working tree (lines may have moved; some may
    already be fixed). Say where a new section is needed and which doc owns it (e.g. a
    §How people live, a §Living land, an office-creature register, a rating and
    presentation section). List new GLOSSARY terms (e.g. Person, Office creature,
    bath-attendant, Courts-as-lords terms) and any matrix rows that change. No new
    `WS_*` flag unless you show it is needed.

Q3. **Gaps the writers would otherwise invent.** List each point where a ruling is too
    thin to write without inventing canon (a name, a place, a mechanic, a number). For
    each: either propose the smallest lead-level resolution consistent with the rulings
    and the cards, or mark it a director-only TBD. Keep these few and real.

Q4. **Card truth.** For each new canon element (Courts as the lords and limited
    serfdom; bathhouses; the no-harm rule; births and the Empress; Aurel's release with
    the Sun; the hold binding persons and office creatures; the office-creature
    register including Death's horse, the Chariot's horses and the Star's bird; the
    Bower-only held harvest; the printing press under the High Priestess; gunpowder as
    fireworks and blasting; pestilence cured by period remedies; the Mature ceiling;
    character customisation and the Dancer keeping the previous Fool's look), say
    whether it is defensible from the card's traditional upright/reversed meanings and
    canon. Flag only real failures, with the fix.

Q5. **Edit plan.** Propose the order of edits as PR-sized units (one system per unit;
    a canon change and its ripples together), owners first, then quests. Say which
    units can run in parallel without two writers touching one file, and what the
    reviewer should check for each unit.

## Reply format

Q1–Q4: numbered findings, each tagged **blocking** (the writers cannot proceed or would
write a contradiction), **should**, or **nit**, with file:line and quoted text. Q5: a
table. Mark judgement calls **[J]**. No word cap, but no padding. End with a
one-paragraph summary for the director in plain words.
