Council round 13: the generation stories, harm, and how many people. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(many uncommitted doc edits). Ignore `godot/`. Round 12 asked whether to give ordinary
people real lives; read your own and the other seats' replies in
`docs/reviews/2026-11-20-canon-council/council-{sol,astra,opus,fable}-r12.md`. A browser
village prototype (`concepts/village.js`, `village.test.mjs`) passes its 28 checks.

## The director's round-12 rulings (decided; do not reopen)

1. **Lives return two ways.** Unbinding a region frees its people's lives; each Arcanum
   freed adds a "verb of life" worldwide. In a held region people are stuck in their
   loop, and the director adds: *the player could eventually recognise a loop and tip
   people off to go looking for the office that holds it.*
2. **Deaths: Opus's position.** No deaths while Death is bound. After Death is unbound,
   ambient elders may die gently and **off screen, for the player to discover later**
   (rationed, followed by a funeral). Named NPCs' deaths stay authored.
3. **No ageing and no births while Death is bound.** Births come after Death is
   unbound, possibly also needing the Empress (open, see Q2). The director noticed the
   consequence: *some women may have been with child for 300 years.*
4. **The Fool can hurt ordinary people if the player chooses**, and it should feed the
   Renown system. "If we are going to make this full sim style then yeah it makes sense."
   This reverses all four seats' round-12 advice.
5. **Technology:** storybook late-medieval comfort with real domestic function; no
   electricity; progress resumes as completion.
6. **Population: more than 3,500 in the world.** "The world is big."

Canon writing is held until a later canon pass; your replies feed it. Give **exact
replacement text** where you propose fixes, so the pass can apply them without inventing.

## Q1. The generation stories (the director asked for this by name)

Sol and Astra flagged that canon contradicts itself: the Wren is unaged, but the Hallow
family and Cutwright Fenn imply generations born during the 300-year Stall. With
ruling 3 that is now plainly wrong. The director: "have the council review their stories
and fix them."

- Sweep **all** canon and quests for anything that implies birth, ageing, growing up or
  death during the Stall: `docs/design/*.md` (characters, world, narrative, art-bible,
  npc-system, callings, arcana), `docs/GLOSSARY.md`, `docs/quests/**`. Known hits to start
  from, not a complete list:
  - `characters.md:430` Cutwright Fenn, "latest of three generations"; `MQ06` lines 113,
    325, 581–597, 703, 750; `SQ-DIVIDE-01`.
  - `characters.md:540` the Hallow family, "generations of vigil-keepers … great-grandmother
    for 300 years"; `MQ13` lines 288–289 ("outlived four sets of the people keeping it"),
    798, 854, 874; `SQ-STILLMARSH-02`.
  - `characters.md:531` Bettony Marsh, "a years-long vigil"; `:533` Gaffer Corlin.
  - `characters.md:573` Fessy Dunmore, "generations ago"; `:668` the Loach family, "four
    generations"; `SQ-WANDS-01:26` "once-a-generation".
  - The Wren (`characters.md:348`, `MQ01:115`) is the consistent case; confirm it.
  - Children anywhere: any child described as born, raised or grown during the Stall.
- For each hit say: **broken / fine as an idiom / fine as is**, and why.
- For each broken story give the fixed text. Keep each story's heart; the stories are good.
  One tool to consider (judge it, don't just adopt it): generations who were all alive
  when the Stall began, living side by side for 300 years, rather than succeeding each
  other. A great-grandmother kept by four living generations still works; "outlived four
  sets of keepers" does not.
- Ripples: glossary, quest Consistency references, Open questions.

## Q2. Births, the Empress, and the 300-year pregnancies

- Should births need the Empress as well as Death? Argue from the cards (Death: endings,
  transition, the turning year; the Empress: fertility, motherhood, abundance, nature;
  `arcana.md` for both) and from play order (any legal order must work).
- One candidate to weigh: Death restarts time, so pregnancies held since the Stall come
  to term after `WS_DEATH_UNBOUND`, and new conceptions need the Empress. Better or worse
  than "both cards for any birth"?
- The women with child for 300 years: is this a story canon should tell, and how, in the
  tone ("storybook — warm, dry, gently mournful"; "every comic scene one honest beat,
  every sad scene one laugh")? Where would it live (a named NPC, a region's last-days
  content, an ambient bark)? What must it never become (body horror, a joke at the
  women's expense)? Mark it a judgement call.
- Canon changes: `world.md` Death and Empress rows (`WS_DEATH_UNBOUND` currently says
  "NPCs can die (scripted only — no systemic aging sim)"), `npc-system.md`.

## Q3. The Fool can hurt people (ruling 4): design it

- What counts as harm (staff strikes, Trumps, theft, pushing someone off a ledge)? How
  does a person react: flee, fight back, call help, hold a grudge, tell others (rumour
  propagation in `npc-system.md`)?
- **While Death is bound nobody can die.** What happens to a person the Fool fells:
  they cannot die, so what do they do (`characters.md` Gaffer Corlin and the Stillmarsh
  are canon for the deathless)? Is there a card-true, storybook way to show it?
- **After Death is unbound,** can the Fool kill an ordinary person? Recommend, and say
  what it costs the tone, the quests (booked people, quest-givers) and Pip.
- Who is never harmable (Pip by `characters.md` rule; children; anyone else)? How is
  that shown without an invisible wall feel?
- Renown (`progression.md` §Renown: per suit, "not a morality meter"): how each suit
  reads harm, theft and violence differently; tiers, decay, forgiveness, and what a
  disgraced Fool loses (prices, greetings, Callings, quests). Is there law (guards, the
  Emperor's order, Justice), and does it depend on which offices are bound?
- What harm does **not** do: the round-12 rule "nothing happens that nobody can talk
  about" still holds, so every harm must be barkable. Generated events (NPC on NPC)
  stay non-violent unless you argue otherwise.
- Canon changes: `combat.md` (it has no rule for ordinary people), `progression.md`
  §Renown, `npc-system.md`, `characters.md` Pip rule, the CLAUDE.md "nobody is killed"
  line (which is about the Arcana).

## Q4. How many people

The director wants more than 3,500. Facts to use:
- Walked globe radius 8–12 km (slider; 12 km is the start): surface 804–1,810 km².
  Regions and their sizes are in `world.md`; land and sea split is not settled.
- Prototype cost (JavaScript, all people far from the Fool, one core, this machine):

  | People | ms per game hour (mean / worst) | night planning ms per day | save JSON / gzip |
  |---|---|---|---|
  | 4,998 | 69 / 378 | 978 | 18.2 MB / 3.9 MB |
  | 19,992 | 281 / 1,500 | 4,020 | 73.9 MB / 15.7 MB |

  A game hour is one real minute. The worst hour is the planning roll, which is already
  spread across 00:30–05:30 by village. Save is about 3.7 KB per person as JSON.
- Recommend a number for the world and a range per region type (city, town, village,
  wilds), with reasons: what makes a place feel peopled at walking scale, what the
  Intel iGPU low-end target can act out near the Fool (bodies on screen at once), the
  save size in Unity (binary, deltas against authored defaults), and dialogue volume.
- Say what the number costs and what breaks first as it grows.

## Reply format

For each question: recommendation first, then reasons, risks, canon changes (doc and
section), TBDs. Mark judgement calls. Quote canon where you rely on it. Q1's fixes as a
table of file:line, verdict, and replacement text. Keep it under about 3,000 words.
End with a one-paragraph summary for the director in plain words.
