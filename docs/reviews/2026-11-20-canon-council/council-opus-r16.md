# Council round 16: Opus seat

This is a read-only review of the working tree on `docs/consistency-fixes`. I edited nothing.

**What I read:**
- `CLAUDE.md`, the brief and the whole rulings file.
- Opus r12, r13 and r15 in full; the Sol, Astra and Fable r13/r15 tables; the r11 brief for §O.
- In full or in the relevant sections: `world.md`, `arcana.md`, `characters.md`, `combat.md`, `npc-system.md`, `callings.md`, `narrative.md`, `GDD.md`, `GLOSSARY.md` and `technical.md`.
- Spot reads of `art-audio.md`, `art-bible.md`, `progression.md` and the quests cited below.

Every line number is from the current tree and was checked. **[J]** marks a judgement call.

---

## Q1. Rulings against rulings

**1.1 blocking: "Pip is held" (§S.2) contradicts canon on what Pip is.**
- §S.2 (rulings:402–403): "**Pip is the dog on the Fool's card**, so Pip is held too and has not aged."
- Canon puts Pip outside the deal:
  - `narrative.md:169–170`: "It does not gather what was never dealt into it: the Cliff, Pip, and the air."
  - `characters.md:67–68`: "a white dog has walked beside every Fool there has ever been."
  - `combat.md:322–324`: "he is simply the one creature the Reading never intended to lose."
- The Fool's card holds no office: "the one card that belongs to no position" (`characters.md:14–15`), and "No office holds the Cliff" (`world.md:300`).
- If Pip were held like a person, he would start ageing when Death is unbound and could join the ambient elder deaths (§P.2). That breaks `combat.md:322–324` and the MQ18 protection rule (`characters.md:82–84`).
- §S.2's intent (Pip has not aged) already holds in canon. Only the mechanism is wrong. **Wins:** the intent; keep canon's reason.

Wording for §S.2:
> Pip is the dog on the Fool's card. He is listed in the register of office creatures, but he is not held: he was never dealt into the Spread, and no Shuffle gathers him (`narrative.md` §Between deals). He has not aged in the Stall and does not begin to age when Death is unbound. No other creature shares this.

**1.2 blocking: §S.1 says plants and beasts are free, which contradicts every tableau that holds them.**
- §S.1 (rulings:397–398): "beasts, birds, fish, insects and plants live, breed, grow and die as normal throughout the Stall."
- `world.md:772–777` holds "the things the act is done with", for example:
  - the Bower's "uncut wheat" and "bowed boughs" (`world.md:329–330`);
  - the lion "held frozen in Strength's tableau" (`characters.md:319–320`);
  - the World-Tree (`world.md:359–360`);
  - the Coliseum's sunflowers, "forbidden for three centuries" to turn (MQ19).
- §T.4 itself assumes a held harvest.
- Read literally, §S.1 would have writers free the Bower's wheat. They are two different holds, and canon needs both named.

Wording, appended to §S.1:
> The Stall holds two ways. The **life hold** binds persons (§S.2) wherever they are: while Death is bound no person ages, is born or dies. The **tableau** holds an office's act wherever the act reaches (`world.md` §What the Stall holds): anything in the act, a beast, a crop or a tree among them, is held as a thing of the act until its unbinding, and afterwards lives and dies as its kind does. Outside a tableau, every beast and plant has lived as normal for 300 years.

**1.3 blocking: §T.4 "only the Bower's harvest was held" silently deletes the Noonlands' held harvest.**
- §T.4 (rulings:435): "only the Bower's harvest was held."
- §L/§M canon keeps the Noonlands' festival harvest held by the Sun's tableau:
  - `world.md:434–435`: "the harvest held for three hundred years can at last be brought in, in the rain";
  - the Sun row, `world.md:486`: "the Noonlands' held harvest can be brought in";
  - MQ19:135: "Best harvest anyone could ask for. It just never—";
  - the Harvest hand row, `callings.md:159`.
- §T.4 was answering the r15 break "the Empress's worldwide harvests" (rulings:421). It narrows the Empress, not the Sun. **Both stand.**

Wording for §T.4:
> The Empress held only the Bower's harvest, not the world's. The Bower is the granary, so bread has been dear for 300 years, and her unbinding brings the held harvest in and prices fall. (The Noonlands' festival harvest is the Sun's tableau, a different act, and stays held until MQ19.)

**1.4 blocking: the no-harm rule has no boundary, and every Arcanum fight breaks it as written.**
- §Q.5 (rulings:351): "**Nobody can be hurt or killed by the Fool**."
- §S.1 (rulings:399): "the §Q.5 no-harm rule covers people only."
- §T preamble (rulings:417): "office creatures cannot be harmed."
- Collisions:
  - (a) "People only" versus office creatures. The later ruling (§T) wins.
  - (b) Every encounter is a fight with "one person under the office" (`arcana.md:15`). MQ19:372 has "strike the pony's flank". MQ17:469 has "strike lands on someone who will not defend herself".
  - (c) Fog-masks are "lost people" whom the Fool fights (`combat.md:423–426`).
  - (d) Blanks are figures "where a person used to be" (`characters.md:285–286`).

Wording appended to §Q.5:
> The rule covers persons: people and office creatures (§S.2, §T). Three things are not breaches:
> 1. In an Arcanum's encounter the Fool's blows land on the office, never on the person beneath it, and unbinding is release (`arcana.md` rule 4). An office creature is never the target: the lion is calmed (MQ08) and the pony is never struck (MQ19).
> 2. Before `WS_MOON_UNBOUND` the staff breaks a fog-mask, and the lost person under it sinks back into the fog unhurt (MQ18:323 already stages this).
> 3. Blanks are a card's vessel, not persons.
>
> Any other swing at a person turns aside.

**1.5 should: §P.1 versus §S.3, on who is looped.**
- §P.1 (rulings:316–317): "In a held region people are stuck in their loop."
- §S.3 (rulings:404–409): "only some people are caught in a loop."
- §S.3 says it "clarifies §P.1", but §P.1 still reads universal. **§S.3 wins.**

Amend §P.1:
> In a held region the people in or bound up with its tableau are stuck in a loop (§S.3); the rest live constrained lives. Unbinding frees both.

Whether the worldwide verbs of life reach a held region's unlooped people is a gap (Q3.9).

**1.6 should: §P.2 and §Q.3 versus §S.1, on persons and beasts.**
- §P.2 (rulings:318): "No ageing, births or deaths while Death is bound."
- §Q.3 (rulings:343–344): "new conceptions also need the Empress."
- §S.1 has beasts breeding throughout the Stall.
- Both earlier rulings must say "persons". The Empress gate is then a person's verb of life (§P.1, key 2), not biology. That is also what makes it defensible when lambs need no Empress (Q4.4).
- Office creatures after Death: §S.2 holds them "like a person", so they age as persons do. None of them is in the ambient death pool (§P.2 rations elders). Pip is the exception (1.1).

**1.7 should: three superseded lines in §R are not marked.**
- §R.6 (rulings:387–388): "a stream-safe option that blacks out and muffles". §T.1 (rulings:426–427) replaces it: "skips or replaces scenes rather than blacking out and muffling".
- §R.6 (rulings:388): "a houseboy-type Calling only, or full participation". §R.3 (rulings:379–380): "Still open: what the Fool may do there". §T.2 (rulings:428–430) settles both: "bath-attendant (not 'houseboy')… bathe there… never does the sex work; customer open".
- §R.7 (rulings:390–391): "Still open: the rating target and the Croupier's game". §T.1 settles both.
- **Later wins.** Add "(superseded by §T.1/§T.2, 2026-12-06)" at each of these, and leave only inheritance and the land share open in §R.7.

**1.8 should: §R.4 versus §T.2, §T.8 and §Q.3, on where "almost anything" stops.**
- §R.4 (rulings:384): "The only standing exception is harm (1); where else 'almost' stops is open."
- §T.2 adds a second exception: the Fool never does sex work.
- §T.8 removes guns from the world, which is a limit of the period, not of the Fool.
- §R.4 lists "midwifery (after Death)", but §Q.3 (rulings:345) requires "birth off screen".

Wording for §R.4:
> Standing exceptions: harm (§Q.5, §R.1) and sex work (§T.2). The bathhouse customer is undecided (§T.2). The Fool cannot do what the period lacks (no guns, §T.8). Midwifery is the Fool's after Death, and births stay off screen (§Q.3, §T.1): the Fool fetches, boils water, holds a hand, and the scene cuts before the birth.

**1.9 should: the Empress row must carry both §T.4 and §Q.3.**
- `world.md:468` reads: "Harvests complete across the Spread; food prices halve; … famine sidequests resolve."
- §T.4 replaces the harvest clause.
- §Q.3's Empress gate on conception appears nowhere in the matrix and must be added to the same row. The exact text is in Q2.

**1.10 should: §M/§N versus §Q.2. "No day or night words" has no scope.**
- §Q.2 (rulings:336–338): "No day or night words in held places… vigils and rotas count turns…, never nights, days, mornings or evenings."
- Collisions:
  - A rest wakes "at morning, noon or midnight" (§A.6, rulings:40; `world.md:517–519`).
  - The clock's day is canon from the first step. `world.md:521–523` says "A quest that waits 'a day' waits a day of this clock… should be written meaning that", and `GLOSSARY.md:68` defines "The day".
  - The canon bark example "morning, librarian" (`npc-system.md:53`, `callings.md:42`).
  - Sequence barks that talk about night as a thing, e.g. "We had a winter before we ever had a night" (`world.md:901`).
  - §Q.2 says nothing about season and year words before Death: MQ08:106 "Won't last a winter"; MQ03:93 "this year. Same as every year".
- The brief points at §M/§N. Their own sky words ("the first sunset", the "eye", "evening" after the Sun) are all legitimate, because each is either the release itself or after it.

Wording **[J]**, for the director to confirm:
> §Q.2 governs speech. Until the Sun is unbound, nobody names a part of the day by its light (morning, evening, tonight, at dawn, overnight, sunrise) or counts time in nights or days of light. Until Death is unbound, nobody counts in seasons or years, except the reckoning everyone uses, "three hundred years". Vigils and rotas count turns, as ruled. Ordinary speech may count the clock, which people keep by bells and clocks (§T.8): "next bell", "after a sleep", "a shift". Speaking of night as something lost or never seen is allowed. The rule does not touch UI or design text: rest wake times, Days Lived and shifts belong to the clock.

**1.11 should: §O.1 versus §T.6, and §E.2/§N.6 superseded without a note.**
- §O.1 (rulings:290–292): "R_w starts at 12 km (Opus); a slider tests 8 km."
- §T.6 (rulings:440–441): "The world may grow… Sizing is next: land share, then radius."
- §E.2 (rulings:123–124) still targets "~1–1.5 hours pole to pole". That survives in `world.md:247–249` and `technical.md:214–216` ("make a globe a few kilometres in radius").
- At R_w = 12 km, pole to pole is π × 12 ≈ 37.7 km. Covering that in 1.5 h needs about 7 m/s throughout.
- **Later wins.**

Wording:
> §E.2's pole-to-pole target is retired. Travel time follows R_w and the speeds (§O.7); "almost boring, but balanced" stands as the test. R_w starts at 12 km and may grow when the land budget needs it (§T.6). [J] The 8 km slider stays a feel test only, since the r15 land budget does not fit 10,000 people at 8 km.

**1.12 should: the header contradicts §K.2, and §K.2/§K.3 are not in canon.**
- Rulings:10–11, standing rulings: "both 2D and 3D forms written side by side (form undecided)". §K.2 (rulings:215): "**Form: 3D.**" **§K.2 wins.**
- The brief says "§A–§N are already in canon". That is not true for two rulings:
  - `GDD.md:24` still reads "Form (open; director ruling 2026-11-21)".
  - §K.3 (rulings:217–222) turns the old roads into a climate seed ("lead reading, to confirm"), silently replacing §D.12 (rulings:112). Yet canon still routes old roads into the wind: `world.md:805–812`, `narrative.md:189–190`, `GLOSSARY.md:15`, `technical.md:245–246`.
- §T.3 ("one shared skeleton") and §O.1 (a vertex-stage lens) are 3D design, so §K.2 should land with this pass.
- Amend the header to "Form: 3D (§K.2); 2D material kept, not maintained". Mark §D.12 "superseded by §K.3 once confirmed". Either confirm §K.3 or say plainly that it waits.

**1.13 nit: §O.4 versus §K.4 on moving regions.**
- §O.4 (rulings:298): "moving regions no".
- §K.4 (rulings:224): "Regions may move to where the simulation puts their identity."
- The r11 brief shows §O.4 meant "move the regions closer together on the globe… not viable".

Reword §O.4:
> Moving regions closer together to shorten travel: no (it breaks the climate layout). §K.4 stands.

**1.14 nit: §D.2's customisation TBD is now mostly settled.**
- §D.2 (rulings:88–89): "Fool customisation scope… is still open → TBD."
- §T.3 settles most of it: gender chosen from authored bodies on one skeleton, no creator.
- Mark §D.2 "settled by §T.3, except how many bodies".

**1.15 should: §O.9 leaves canon stating a rule the director has questioned.**
- §O.9 (rulings:307–308): free climbing is "wanted… not yet ruled".
- Canon still says "**No free-climb.** The old reason stands" (`combat.md:197–198`) and "No free-climb." (`GLOSSARY.md:57`).
- Writers should not delete the rule, and should not leave it reading as settled. Add "under review (director, 2026-11-27, §O.9)".

**1.16 nit: §S.1 and §T.9 on hunting.**
- §S.1 says there has been hunting for 300 years. §T.9 leaves open whether the *Fool* hunts.
- They do not conflict: NPCs hunt; the Fool's hunting is TBD. Writers must not give the Fool a hunting verb or a hunting Calling.

---

## Q2. Rulings against canon: the edit list

**General notes:**
- None of the r13 "broken" lines has been fixed in the working tree. The current lines are listed below.
- The r15 breaks are all still present.
- **No new `WS_*` flag is needed.** Births, ageing, deaths, the press, the cure and the ecology are all row text, derived state, or NPC-level state.

### New sections (owner first)

| Section | Owner | Holds |
|---|---|---|
| §Who the Stall holds (inside §What the Stall holds) | `world.md` | The two holds (1.2); persons and office creatures, pointing to the register; Pip's exception (1.1); loops (§S.3); the side-by-side rule (§Q.1); persons only for §P.2/§Q.3 |
| §Living land (after §Climate bands) | `world.md` | The seasonless ecology. Cold-needing crops and orchards fail or need help. The night side grows nothing and is fed from the day side. Few large predators, each known. Every species has a source inside the Spread (§T.7, without the lead's TBD proposals). The world may grow (§T.6). Land share TBD |
| §How people live | `world.md` | §P.3 technology; §T.8 period knowledge, gunpowder for fireworks and blasting only, pestilence and its remedies; land tenure: Courts as lords (pointer to `characters.md`), late-medieval tenancy, a few serf estates (§R.5, which ones TBD); bathhouses about every other town, thinning where the Chantry's hand is heavy (§R.3; per-town list TBD) |
| §Office creatures (register) | `characters.md` | Pip (special case), the lion, Aurel's pony, the Chariot's two horses, Death's white horse, the Star's bird, the Moon's dog, wolf and crayfish. Not held: the Wheel's and the World's beasts (carvings), and every Minor-card animal |
| §Ordinary people | `combat.md` | §Q.5 with the 1.4 boundary; brandishing reactions point to `npc-system.md`; theft and breaking as deeds point to `progression.md` |
| §Lives (replaces §Daily life), §Ambient lives, §Population | `npc-system.md` | §P.1 two keys with the reason kept; §S.3 loops; §P.2/§Q.3 births, ageing and off-screen elder deaths; §P.4 10,000 people, stress-tested at 20,000; remedies spreading by word of mouth (§T.8) |
| Rating and presentation | Rating ceiling: `GDD.md` §Target Platforms. What is shown and how: `narrative.md` §Dialogue style guide ("Adult matter"). The option's mechanism: `technical.md`. Its menu: `art-audio.md` UI | §T.1 |
| Temples (inside §Travel on the globe) | `world.md` | §O.5. Working name only, since "Card House" is parked |

### `GLOSSARY.md`

| Line | Current (short) | Required change |
|---|---|---|
| :12 | Tableau | Add: a beast, crop or tree in the act is held as a thing of the act (1.2) |
| :31 | Courts "Queens and Kings (local rulers)" | "the lords: Kings and Queens hold land or govern towns, Knights hold for service, Pages serve" (§R.2) |
| :32 | Blanks | Add "not persons" (1.4) |
| :57 | Material rule "No free-climb." | "under review (§O.9)" (1.15) |
| :65 | Callings "One per region." | "At least one per region; a few, like the bath-attendant, are found across the Spread" |
| :113 | Stillmarsh "Nothing ends here." | nit: "No one dies here", since beasts and reeds do |
| :13, :15 | memory of past Fools / Old roads ("enter the next deal's wind") | Only if §K.3 is confirmed (1.12) |

New entries: **Person**, **Office creature**, **Loop** (looped), **Verb of life**, **Bath-attendant**, **Sky-lantern**, **Temple** (working name), and the lens terms (**walked globe / view globe**, R_w and R_v).

Courts-as-lords needs no new coinage: tenant, serf and estate are plain English. Writers should not invent terms of art such as "bondfolk".

### `world.md`

| Line | Current (short) | Required change |
|---|---|---|
| :12, :16–18 | "a small globe… scale… unproven" | §O.1 lens in one sentence (walked R_w, drawn with the curve of R_v ≈ 1,000 km), pointing to `technical.md`. Add §T.6 (may grow) |
| :43–48 (Layout) | — | §O.4 note: corridors hand-built; regions not moved closer together |
| :80–84 | Axis "a column of silver light… in the northern sky at a height equal to the viewer's latitude" | §O.6 glow, not beam. §O.2: seen only within view distance like any landmark; no skymarks |
| :247–249 | "Draft targets… 1–1.5 hours pole to pole" | Retire the targets (1.11). Add §O.7 speeds (cart slower than one's own horse, faster than walking, a little slower than running; tune later) and a pointer to the sky-lantern (§O.3) |
| §Travel (new paragraph) | — | §O.5 temples: on a road between two cards, themed on both, limited in number, need not stand on the road; leaning-card look rejected |
| :299–300 | "one tree here is the only thing on the plateau that visibly *dies*" | [J] "one dead tree stands here, the plateau's only death". Plants die everywhere now; the image is the director's |
| :315 | Prestige "Warm, gaslit, uncanny" | [J] "lamplit". Gas lighting implies gasworks, against §P.3 and §T.8. The same word appears at `art-audio.md:191`, MQ00:379, MQ01:41, MQ10:134/184/225/509 and MQ15:48/73/83 |
| :326–330 | Bower | Add §T.4: the Spread's granary, bread dear for 300 years. If Q3.12 is adopted, add the skeps to the tableau |
| :343–345 | Maw "beasts and hunters… monster hunts" | Realistic beasts: most flee; few large predators, each known (§Living land). Hunting by NPCs stands; the Fool's hunting is TBD |
| :392–401 | Mirrormarsh | The night side grows nothing: its reed beds are dead and frozen since the Stall (Q3.13). The Moon's dog, wolf and crayfish at the black glass, pointing to the register |
| :384–391 | Mere | The Star's held bird, pointing to the register |
| :820–824 | TBD: whether bound-region people "are in the act" | Resolved by §S.3: the looped are in the act and their cloth is held; the rest are free |
| :828–829 | TBD: living drift and falling leaves | Answered (r15 unanimous): drift moves everywhere except inside a tableau; leaves fall one by one all year; the first autumn is the event |
| :716–718 | "Deaths stay scripted (the `WS_DEATH_UNBOUND` row)" | "Named deaths stay scripted; ambient elder deaths: `npc-system.md` §Ambient lives" |
| :467 Priestess row | "NPCs begin dreaming" | Append §T.8: "the cloister's press prints its first sheet; printed sheets, almanacs and reading aloud spread worldwide (remedies spread faster)" |
| :468 Empress row | "Harvests complete across the Spread; food prices halve… famine sidequests resolve" | "The Bower's held harvest comes in: the granary opens and the price of bread falls everywhere; Bower stranglevines recede, opening its interior; the Bower's famine side quests resolve. With `WS_DEATH_UNBOUND` also fired, new conceptions become possible among free people (§Q.3)." Drop "halve" (§T.4 says "fall") |
| :475 Strength row | "Wild beasts world-wide become neutral-until-provoked… Maw hunts change from cull to rescue" | Per Q3.5: no beast attacks the Fool first, and prey lets them near. Change "cull to rescue" to "the Maw's culls end". Hunting stays TBD (§T.9) |
| :480 Death row | "NPCs can die (scripted only — no systemic aging sim)" | "Persons age again; pregnancies held since the Stall come to term; named deaths stay scripted; ambient elders may die gently, off screen and rationed, each followed by a funeral (`npc-system.md` §Ambient lives); office creatures age as persons do (Pip never)" |
| :470 Hierophant row | "in every settled region" | Hold until Q3.9 is ruled |
| :805–812 | old roads into the wind | §K.3 only (1.12) |

### `characters.md`

| Line | Current (short) | Required change |
|---|---|---|
| :18–24 | Appearance "scope still open… **TBD**" | §T.3: the player chooses the Fool's gender from a small set of authored bodies on one shared skeleton (how many is TBD), with limited face and hair; no full creator. The Dancer keeps the previous Fool's look |
| :57–85 Pip | — | Pip does not age, before or after Death (1.1). Pointer to the register |
| :220 Aurel | "never been allowed to grow up" | Add §Q.4: at the release he returns to his own age (Q3.7) |
| :274–277 | Page "Messenger, apprentice…"; Knight "Wanderer…"; Queen and King "Local ruler" | §R.2: Kings and Queens hold land or govern towns; Knights hold for service (keep "the horse-folk"); Pages serve. Add one sentence on the relation: an Arcanum holds an office, not a lordship |
| :319–322 | The Lion "a beast, not a talker" | Keep, and add "an office creature (§Office creatures)" |
| :382 | Tibb Wren "races the tide every morning" | §Q.2: "every turn" or "every shift" |
| :383–385 | Coraline: bees "not swarmed, foraged…" | Per Q3.12 |
| :386–389 | Boll | Check the "prices halve" wording against §T.4 |
| :430–432 | Fenn "latest of three generations" | r13: "with his son and grandson at the ropes beside him" (eldest, §Q.1) |
| :437 | Betrothed "letters by messenger-bird… for 300 years" | Successive trained birds (r15) |
| :531 | Bettony "years-long vigil" | Fine. Align to "three-century" |
| :540–542 | Hallows "generations of vigil-keepers" | r13 side-by-side text |
| :543–545 | Corse "a widower… for his wife" | §Q.6: not a widower; his wife is among the waiting; he keeps the candle in his own window nearby (Q3.15) |
| :549 | "neither baker is alive to bake" | r13: both bakers are among the waiting |
| :561, and the Q.7 name list | Repeated surnames | Q3.14 |
| :642–645 | Sunny Loft "has never once experienced night" | §Q.7: "has forgotten night" |
| :668–670 | Loach "across four generations" | "four living generations at one bench" |

### `arcana.md`

| Line | Current (short) | Required change |
|---|---|---|
| :21–23 rule 4 | "Unbinding is release, never death" | Add the 1.4 encounter clause and point to `combat.md` §Ordinary people |
| :126–127 | Priestess "the mist lifts; the world starts dreaming" | Add the press (§T.8) |
| :147 | Empress "harvests complete everywhere" | "the Bower's held harvest comes in" (+ §Q.3 pointer) |
| :212–231 VII | — | The team is two held horses, office creatures (§T.5). Whether the Triumph mount (`:224`) is one of them is TBD (Q3.8) |
| :244 | Tame Past "Beasts everywhere are neutral until provoked" | Q3.5 text |
| :249, :251 | Reversed "beast neutrality is suspended"; "the lion becomes a friend of the road" | Align :249 with :244 |
| :348–375 XIII | — | Death's white horse is present and held (Q3.8). It is not in the duel ("no adds", `:71`, `:353`). `:365` Reap: "never a person" |
| :458–460 | Star "The player *can* attack her. She does not resist" | Keep the beat under 1.4: the blow lands on the office, not on Esther [J] |
| :449–473 | — | Add the held bird |
| :475–501 XVIII | — | Add the dog, wolf and crayfish at the black glass. Their link to the false Pip is TBD (MQ18) |
| :506 | "on a white pony" | Office creature |
| :512–514 | "he grows up in the light of the first sunset" | §Q.4: "returns to his own age as the sun goes down (the office kept him the card's child; this is not the year turning)" |

### `combat.md`

| Line | Current (short) | Required change |
|---|---|---|
| :73 Rod | "A bound region's water does not bite; its fish arrive with its unbinding. **TBD**…" | "Fish bite in any free water; held water has none." Delete the TBD |
| :197–198 | "No free-climb. The old reason stands" | Under review, per 1.15 |
| :204–206, :506–508 | "Whether the Bindle gets any air form is **TBD**" | Answered by §O.3. Add a **Sky-lantern** row to the §Unfoldings table: rise about 200–250 m above launch, hang, sink, drift on the real wind, then the Hanged Man's glide. The Cliff refuses it. How it is learned is TBD (Q3.10) |
| :319–324 | Pip "nothing in the Spread can truly end before `WS_DEATH_UNBOUND`" | "no person in the Spread can die before…; Pip never" |
| :327–331 | Defeat "**nothing in the Spread can truly end…**" | "no person" |
| :375–378 | Blanks | Add "not persons" |
| :407–410 | "consistent with the rule that nothing truly ends" | "consistent with the Stall's hold on the card" |
| :421–422 | Beasts "Hostile by default" | Q3.5: predators, boar, bull, and a mother with young fight; most beasts flee |
| :423–426 | Fog-masks | 1.4 wording: the staff breaks the mask; the person is unhurt |
| new | — | §Ordinary people |

### `progression.md`

- **§Renown table, `:191–196`:** add rows for menacing, theft (found out), breaking someone's work (§Q.5), and cruelty to animals, a witnessed deed (§T unanimous).
- The seats' per-suit values differ, so the values are **TBD**. Do not pick them.

### `npc-system.md`

| Line | Current (short) | Required change |
|---|---|---|
| :53 | "morning, librarian" | §Q.2-safe example: "evening, librarian" only with `[If DAY/NIGHT HERE]`. Better: "afternoon, librarian" becomes "bell's rung, librarian" |
| :87 | Ambient memory "None per-individual" | Minimal deed memory for menacing, theft and breaking (needed for rumour and the watch, §Q.5) |
| :126 | "This is not an aging simulation: deaths stay scripted" | §P.2 |
| :149–180 | "§Daily life: light schedules, not a sim"; :164–170 "bound-region NPCs hold tableau-still routines" | Rewrite per §P.1 and §S.3 (method TBD at the village prototype). Only the looped hold routines |
| new | — | §Ambient lives, §Population, brandishing reactions by suit and rank (§Q.5), what the watch does (Q3.6), word-of-mouth spread of remedies (§T.8) |

### `callings.md`

- **:42:** "morning, librarian" needs the same fix as `npc-system.md:53`.
- **The Callings table:** add **Bath-attendant**, Spread-wide wherever a bathhouse stands. Carry-and-place: water, linen, fuel. No new archetype.
- **New subsection** for §R.4's activities (ploughing with oxen, weaving, childcare, midwifery after Death): each is a Calling candidate. Which region and archetype is TBD.
- Hunting is TBD.

### `narrative.md`

- **§Dialogue style guide, `:226–241`:** add three rules:
  - the time-word rule (1.10);
  - gendered addresses as templates (§T.3);
  - "Adult matter": nothing explicit is shown; stream-safe skips or replaces scenes (§T.1).
- **`:176–179`:** "What 'appearance' carries waits on… **TBD**" becomes the chosen body and look (§T.3).
- **`:189–190`:** §K.3 only.

### `GDD.md`

| Line | Current (short) | Required change |
|---|---|---|
| :23 | "Nothing has truly ended here for 300 years." | "No one has been born, grown old or died here in 300 years" (or keep the theme line and qualify it) |
| :24 | "Form (open; …)" | §K.2 (1.12) |
| :53–58 | Target Platforms | Add §T.1: ESRB M / PEGI 18 ceiling, nothing explicit shown, stream-safe option. Add §O.8: the Intel iGPU laptop as the low-end target |
| :125 | "nothing — sunsets, verdicts, harvests, deaths — has been able to end" | nit: "the Bower's harvest" |

### `technical.md`

| Line | Current (short) | Required change |
|---|---|---|
| :214–219 | "How big the globe is… TBD… a few kilometres in radius" | §O.1: the lens in the vertex stage only; metres walked, angles shared; R_w 12 km and may grow |
| :239–240 | "the Fool's appearance… waits on the scope" | Body choice plus look IDs (§T.3) |
| :245–246 | old roads | §K.3 only |
| :863 NPCProfile, :937 Save, :1028–1036 Testing | — | §P.1/§P.4: lives, per-person deltas, a soak at twice the population. Mark them TBD where the rulings are silent |
| :1071–1081 Performance guardrails | — | §O.8 target, and detail scaled by distance from the camera |
| new | — | The stream-safe mechanism: scenes tagged, each with a skip or a replacement (§T.1). Herd records, with individuals drawn only near the Fool (§T unanimous) |

### `art-audio.md`

- **`:132–134`:** living drift is answered (as in `world.md:828`).
- **`:191`:** "gaslit" (see `world.md:315`).
- **UI:** the stream-safe setting.

### Quests (r13 and r15 tables, rechecked, plus new findings)

| File:line | Current (short) | Change and ruling |
|---|---|---|
| MQ01:128 | "Since before my mum was born" | r13: "Since I was eight, I think. I'm still eight." (§Q.1) |
| MQ02:320–321 | owl "held perfectly still" | A free owl, not held (§S.1). The penmanship joke at :343 can stay |
| MQ03:93–94 | "not having this year… before he starved of it" | §Q.1 (no deaths) and §Q.2 (no years): e.g. "Consistency's worth something, my old dad says. He's said it three hundred years." |
| MQ03:520 | "Harvests complete across the Spread; food prices halve" | Mirror the new row (§T.4) |
| MQ04:613–615 | "Births, deaths — well, not deaths" | Astra r13: "neither, while the Stall held" |
| MQ06:223–224 | "Her grandmother… Nobody living remembers" | r13 (Opus) |
| MQ06:264–265 | "generation on generation" | r13 |
| MQ06:325 | "Cutwright Fenn's work, generations of it" | "three centuries of it" |
| MQ07:44, :622 | "a column of silver light stands high in the sky" | §O.2/§O.6: the glow, seen only when near |
| MQ07:246 | "a team the Fool cannot see" | Keep. Consistency note: the two held horses (§T.5) |
| MQ07:592 | "since before my great-grandfather, or I would have if I aged" | Still muddled: r13 "long enough to be my own great-grandfather, if I'd aged a day of it" |
| MQ08:49–50 | "The Maw's beasts are hostile by default" | Q3.5 |
| MQ08:105 | "Son, …" | Address template (§T.3) |
| MQ08:106 | "Won't last a winter" | Season word (1.10) |
| MQ08:132 | "a mountain cat… twice the length of a hound" | A lynx, as MQ08:469 already names it (r15) |
| MQ08:184 | "a camp-hand takes a knock going down" | §Q.5: "the hands scatter; one sits down hard in the mud, unhurt and furious" |
| MQ08:469 | "a lynx this morning" | §Q.2 |
| MQ11:78–79 | "when my grandson was born" | r13 (Opus or Astra) |
| MQ13:258, :624 | "neither baker's alive"; "when either baker's reborn" | r13: the bakers are three beds down, waiting. :624 then works as a joke |
| MQ13:287–290 | Corse's window; Hallows "outlived four sets" | §Q.6 (window kept, Q3.15); r13 Hallow text |
| MQ13:356 | Bettony "My mother sat here, and hers" | The §Q.2 line verbatim (rulings:339–341) |
| MQ13:357 | "No, lad." | Template |
| MQ13:603–606 | a woman's "watching simply, gently, ends" | §P.2/§Q.7 [J]: the Fool sees her lamp go out; the death is off screen |
| MQ13:613 | "never a systemic aging sim" | §P.2 |
| MQ13:651, :678, :697, :705, :712 | "this morning", "Three nights back", "last week" | §Q.2: `[If WS_SUN_UNBOUND]` variants, or turns and sleeps |
| MQ13:798 | "generational vigil" | r13 |
| MQ13 (new) | — | Death's white horse at the landing (Q3.8) |
| MQ14:253 | "His too. His father's before that." | r13 |
| MQ14:316 | "lad" | Template |
| MQ16:75–76, :90, :138 | "rigged generations back"; "my grandmother's grandmother kept it" | r13 (Opus). Do **not** use Astra's "morning watch… evening" (§Q.2) |
| MQ17:454–470 | the strike that lands | Recast per 1.4 [J] |
| MQ18 | — | The Moon's three creatures. False Pip link TBD |
| MQ19:346 | "grandfather" | Template ({grandfather/grandmother}). The age joke stays |
| MQ19:372 | "strike the pony's flank" | "strike Aurel's shield as he passes" (1.4) |
| MQ19:482–488 | Aurel grows on screen, "paced to the sunset" | §Q.4 staging: the camera pans up to the moving sun and back down near the horizon; he is older and the dialogue resumes |
| SQ-ASSIZE-03:37–38 | "alive, old now… descendants" | Astra r13 |
| SQ-AXIS-01:16, :28, :71 | "four generations"; "column of silver light" | r13; §O.6 |
| SQ-BOWER-02:16–23 | bees "held-still" | Q3.12 |
| SQ-BOWER-03:20, :31 | "every harvest completes, food prices halve"; "Prices have halved" | §T.4 |
| SQ-CONFLUENCE-01:30–31 | "have for generations" | r13 |
| SQ-DIM-02:39 | "grown old on the mountain" | r13 |
| SQ-DIVIDE-01:16, :20, :34, :40 | "For three generations"; "Fenn's father or grandfather"; "four hundred and something" | r13. Q3.14 for the tally: "a hundred thousand and something" or similar |
| SQ-DIVIDE-03:17, :28 | messenger-bird "for three hundred years"; "elderly messenger-bird" | Successive birds. The elderly one is the latest of the line |
| SQ-MAW-03:17, :29 | "every night"; "at dusk" | §Q.2 |
| SQ-MERE-03:76 | "or long dead?" | "or did she die before the Stall?" |
| SQ-MIRRORMARSH-02:19 | "for generations… or a grave" | r13 |
| SQ-MIRRORMARSH-03:40 | "from the warden who taught her" | Date it before the Stall |
| SQ-NOONLANDS-02:17–18, :36–37 | "never once seen night" | "forgotten night" (§Q.7) |
| SQ-PRESTIGE-01:187 | "Every night." | §Q.2 |
| SQ-STILLMARSH-01:41 | "the patient dead themselves" | Astra r13: "the patient people still waiting to die" |
| SQ-STILLMARSH-02:17–18, :29–30 | "for generations"; "a rota that has outlived four generations… the very night" | r13. §Q.2 on "night" |
| SQ-STILLMARSH-03:17–18, :32, :38 | "Widower… late wife"; "comes round weekly" | §Q.6 |
| SQ-VEIL-03:21, :34, :37 | "dead for centuries"; "outlived everyone" | r13 |
| SLATE:130, :136, :145–151, :163, :265, :291, :584–585, :592, :598, :604, :854, :950, :955, :962 | Each entry mirrors its quest or NPC above | Same fixes, one writer |

**The §Q.2 sweep needs a grep, not this list.** A grep over `quests/` for tonight, nights, this morning, this evening, overnight, sunrise, every night, by night, night or day watch (excluding `[If … NIGHT HERE/DAY HERE]` variants) finds about 85 lines. Each needs a check: held place, before the Sun, or Stillmarsh before Death. If yes, add a variant or reword.

---

## Q3. Gaps the writers would otherwise invent

**3.1 blocking: the scope of the time-word rule.**
- Writers need it before touching about 85 quest lines.
- Lead proposal: the 1.10 wording, which keeps the clock's day and bells.
- **Director to confirm**, because §Q.2 lists "days" among the banned words for vigils.

**3.2 blocking: who is a person.** Lead resolution, the 1.4 boundary:
- persons are people and office creatures;
- Blanks are not persons;
- fog-masks: the mask is struck, never the person;
- Arcanum encounters strike the office.

**3.3 blocking: Pip.** Lead resolution: 1.1.

**3.4 should: the biological timescale.**
- §S.1 has beasts breeding in play, and after Death persons age (including the Fool under the Refusal, `narrative.md:162`). At a 28-day year, children visibly grow within one Refusal playthrough.
- **Director-only TBD.**
- Lead proposal for the sim: one biological year equals one 28-day year. No visible ageing of named NPCs beyond authored beats. The Fool's own ageing is TBD.

**3.5 should: Strength, once beasts are no longer hostile by default.**
- Lead resolution [J], card: Strength is the gentle hand on the beast; reversed it is force.
- Before MQ08: what would fight, fights the Fool on sight (predators, boar, bull, a mother with young). The rest flee.
- Tame Past and the row: no beast attacks the Fool first, and prey lets them near.
- Reversed: the wild flees or attacks as before.

**3.6 should: the watch.**
- §Q.5 makes "the watch" react to menacing but never says what it does.
- Lead resolution [J]: it follows, warns, escorts the Fool out of town, or closes a gate for a clock day. It never fights, which keeps generated events non-violent.

**3.7 should: "his own age" (§Q.4).**
- Lead resolution: the age Aurel was the night of the Stall, a young man, not 300-odd years. Nobody has aged since; the office kept him the card's child.
- MQ19's "young man" staging already fits.
- The pony: **TBD**. Lead lean: unchanged; a young man on a small pony is a fair laugh.

**3.8 should: where the new register creatures stand.**
- **Death's horse:** lead resolution: saddled at the Ferry Landing since the Stall; not in the duel. What it does at the release is TBD (MQ13).
- **The Chariot's horses:** whether the Triumph mount is one of them is TBD (MQ07).
- **The Star's bird:** lead resolution: a bird on a dead tree at the head of the longest jetty, since the night side grows nothing; it flies at the release [J]. The species is TBD; "ibis" is an interpretation.
- **The Moon's three:** at the black glass. The false-Pip link is TBD (MQ18).

**3.9 should: do the worldwide verbs of life reach the unlooped people of a held region?**
- Lead lean: yes, unless the region's own office forbids that verb by its nature.
- The verb table itself stays TBD. Writers carry only the verbs already in the matrix.

**3.10 should: the sky-lantern.**
- Lead resolution: a learned knot, like the float, not innate. It never reaches the Cliff, which floats above the cloud deck and "touches nothing" (`world.md:101`).
- How it is learned and from whom is TBD. Never a Major, by analogy with the sail.

**3.11 should: temples.**
- Lead resolution: optional, never a key, each with one central idea joining its two cards (Opus and Sol r11).
- The count is TBD, at most one per rim corridor. The name is TBD.

**3.12 should: Coraline's bees.**
- Lead resolution [J]: the skeps are inside the Empress's tableau. Pollination is the fertility act, and this keeps SQ-BOWER-02 intact.

**3.13 should: the night side's standing plants (MQ18's reeds).**
- Lead resolution: dead reed beds and timber, frozen since the Stall. Nothing on the night side grows.

**3.14 should: repeated names (§Q.7).**
- Rule: a surname shared across regions means kin; otherwise rename.
- The collisions:
  - Fenn: Cutwright, Osgood, Isolde, and the forenames Fenn Dusk and Fenn Cobblewright;
  - Fenner: the Widow Fenner, Fenner Straw, Sedge Fenner;
  - Marrow: Marrow Vance, Sister Marrow, Betsy Marrow;
  - Loach: Tarn Loach and the Axis Loach family;
  - Wren: Wren Astley, Tibb Wren, Wren Tamsin;
  - Halloway: Yew and Deuce Halloway, beside the Hallow family;
  - Marsh: Sculley and Bettony Marsh.
- The new names are Fable-level creative work, not a writer's.
- Fenn's tally: lead resolution, a number that fits 300 years of daily attempts.

**3.15 should: where Corse lives.**
- Lead resolution: within sight of the vigil-house, across the reeds beyond the marsh's edge (MQ13:287). Do not name which neighbouring region, because the Stillmarsh's borders are strained (`world.md:107–112`).
- She asked him not to watch, as the lead suggested.
- His candle stays held because it is part of the vigil act wherever it stands (`world.md:776–777`).

**3.16 should: the pestilence scholar.**
- Lead resolution [J]: place them at the Confluence, where "nothing may ever be finished" (`world.md:370`). It is Temperance's held incompletion; the card is healing in the right measure.
- The Fool learns the remedies and needs no unbinding to use them.
- The remedies must genuinely work. Lead examples: clean rye bread against rotten-rye fire (the historical Antonine practice), sulphur for the itch, fine combs and washing for lice, quarantine for cattle plague. No bloodletting.
- Never show gangrene on a person who cannot die.

**3.17 nit: what the press prints.**
- Lead resolution: what was always meant to be read. The sealed shelves stay sealed, as the Priestess's third task requires ("be told a secret and keep it", `arcana.md:110–111`).
- Printed "almanacs" sit beside the game's **Almanack**. The glossary should note that the Spread's printed almanacs are not the Fool's.

**3.18 director-only TBDs to keep TBD:**
- what stream-safe covers beyond sex and nudity (oaths, drink);
- which estates bind their tenants (§R.5);
- the name and region of the §Q.3 birth story (lead lean: the Bower);
- which per-suit Renown values the new deeds carry;
- plus everything the brief already lists.

---

## Q4. Card truth

1. **Courts as the lords, and limited serfdom: pass.** Kings and Queens are mastery and governance, Knights are service and quest, Pages are students and messengers. The Coins/earth suit carries land and yield. [J] Placing a serf estate where an office's reversed meaning defends bondage (the Emperor's rule that cannot amend) would make it card-true, not only period-true.
2. **Bathhouses: pass.** They are Cups pleasures and hospitality (Three and Nine of Cups). The Fool as attendant who never does sex work is the upright Fool's innocence.
3. **The no-harm rule: pass.** It rests on the Fool's innocence and arcana rule 4. It fails only as written, without the 1.4 boundary; fix it there.
4. **Births and the Empress: pass.** The Empress is fertility and motherhood, and canon's Empress is "huge with the garden" (MQ03:268). Death finishes the held act. Beasts breeding without her is defensible only if her gate is a person's verb of life (1.6). Say so.
5. **Aurel's release with the Sun: pass.** The Sun reversed is the inner child held back, and release restores him. **Fail as staged:** `arcana.md:512–514` and MQ19:482–488 show ageing while Death may still be bound. Use the §Q.4 wording ("returns", camera off him).
6. **The hold binding persons and office creatures: pass** (the World reversed is incompletion). **Fail for Pip as worded:** the Fool's card is no office and Pip is never dealt. Fix per 1.1.
7. **The register:**
   - **Death's horse: pass** (RWS).
   - **The Chariot's horses: pass.** The Marseille deck draws horses, and canon argues for horses too: "no horse born could keep pace" (MQ07:21, :118) and "at full gallop" (`arcana.md:215`). **No case for the sphinxes.**
   - **The Star's bird: pass.** Waite has a bird in a tree. On the lightless night side the tree must be dead; a held bird on a dead tree reads as hope on hold.
   - **The Moon's dog, wolf and crayfish, and Aurel's pony: pass.**
8. **The Bower-only held harvest: pass** (the Empress's wheat), once worded as 1.3.
9. **The printing press under the High Priestess: pass, with a caveat.** It is "knowledge that stopped teaching" (`arcana.md:106`) teaching again. Her upright side keeps secrets, so it must not print the sealed shelves (3.17). It is period: c. 1450.
10. **Gunpowder for fireworks and blasting: no card at stake.**
    - **Nit, period:** fireworks are late-medieval, but gunpowder blasting in mines is first recorded in 1627, at Banská Štiavnica (my confidence: medium-high). Accept it as a deliberate anachronism, like the sunflowers, or drop it.
    - Related existing anachronisms against §P.3/§T.8: gaslight (Q2) and spyglasses, which date from about 1608 (SQ-AXIS-01; `characters.md:669`). **[J]** These are the director's call.
11. **Pestilence cured by period remedies: pass if Temperance carries it** (3.16). **Fail risk:** a game that teaches period quackery as a cure, or shows ergotism's gangrene on people who cannot die.
12. **The Mature ceiling: pass.** Fable was M and is canon's tone source (`GDD.md:98`).
13. **Customisation, and the Dancer keeping the previous Fool's look: pass.** The World's dancer is drawn female or androgynous in both RWS and Marseille, while the Fool is a youth. The deck already draws the Fool and the World differently.

---

## Q5. Edit plan

The owner units share `world.md`, `GLOSSARY.md` and `combat.md`/`arcana.md`/`technical.md`, so **they run in series**. Quest units run **in parallel**, one writer per file. `SLATE.md` belongs to one writer. Regional NPC lines in `characters.md` are done in unit 3, so quest writers never touch `characters.md`.

| # | Unit (one system) | Files | Parallel? | Reviewer checks |
|---|---|---|---|---|
| 0 | Rulings amendments (Q1) and director confirmations (3.1, 3.4, 3.18; §K.3) | `director-rulings-final.md` | First, lead only | Each superseded line is marked; no new decision slips in |
| 1 | Persons, the hold, no-harm (§S, the §T register, §Q.5, §R.1) | `world.md` §What the Stall holds (+ :820–824); GLOSSARY (Person, Office creature, Loop, Blanks); `characters.md` (Pip, new register, the Lion); `arcana.md` (rule 4, VII, XIII, XVII, XVIII, XIX pony); `combat.md` (§Pip, §Defeat, Blanks, Fog-masks, new §Ordinary people); `progression.md` §Renown (values TBD); `npc-system.md` :87; `GDD.md`:23 | Serial | "Sentient" appears nowhere. The two holds are stated once. Pip is excepted. The encounter clause is present. The §T.7 lead proposals are not written. No `WS_*` |
| 2 | Living land and harvests (§S.1, §T ecology, §T.4, §T.6, §T.7) | `world.md` (new §Living land; Bower, Maw, Mere, Mirrormarsh, Cliff; rows :468, :475; :828); `arcana.md` :147, :244–251; `combat.md` :73, :421–422; `art-audio.md` :132–134; `technical.md` (herd records); `GDD.md`:125 | Serial | The Noonlands' held harvest is kept. Hunting and land share stay TBD. Strength wording per 3.5. No wolves, aurochs or arctic animals named |
| 3 | Lives and society (§P, §Q.1–Q.3, §Q.6–Q.7, §R.2/3/5, §T.2 Calling, §T.8) | `world.md` (side-by-side paragraph, new §How people live, rows :467/:480, :716–718, :315 gaslit); `npc-system.md` (§Lives, §Ambient lives, §Population, :126, the watch); `characters.md` (§Courts and every regional NPC fix); `callings.md` (Bath-attendant, §R.4 list); `technical.md` (NPCProfile, save, tests); GLOSSARY (Courts, Callings, Bath-attendant, Verb of life); `arcana.md` :126–127; `art-audio.md`:191 | Serial | No birth, ageing or death in the Stall anywhere. Named deaths stay scripted. Serf estates and the birth story's name stay TBD. Corse is not a widower |
| 4 | Globe, travel, flight (§O; §K.2 if confirmed) | `world.md` (:12–18, Layout note, :80–84, :247–249, temples); `technical.md` :214–219 and Performance; `combat.md` (sky-lantern, :197, :506–508); GLOSSARY (Material rule, Sky-lantern, Temple, lens terms); `GDD.md`:24 | Serial | No skymarks. The Cliff refuses air. All numbers marked TBD. Free climbing stays open, not deleted |
| 5 | Presentation and the Fool's body (§T.1–T.3, §Q.2 rule) | `GDD.md` §Target Platforms; `narrative.md` (style guide, :176–179); `characters.md` :18–24; `technical.md` (stream-safe, :239–240); `npc-system.md`:53; `callings.md`:42; `art-audio.md` UI | Serial | No customer option written. Nothing explicit. Templates defined. The time-word rule matches unit 0 |
| 6 | §K.3 old roads to seed (only if confirmed) | `world.md` :805–812; `narrative.md` :189–190; GLOSSARY :13, :15; `technical.md` :245–246 | Serial | The "memory never changes play" wording is tweaked as §K.3 asks |
| Q | Quest units, one per file: MQ01, MQ02, MQ03, MQ04, MQ06, MQ07, MQ08, MQ11, MQ13, MQ14, MQ16, MQ17, MQ18, MQ19 (plus the gaslit MQ00, MQ10 and MQ15 lines); the SQs in the Q2 table; SLATE as one unit | One file each | **All parallel** after units 0–5 | Each fix matches its owner section. `Consistency references` are updated (add §Who the Stall holds and §Ordinary people). §Q.2 variants are written against the sky query, not the flag. Fool lines ≤ 12 words. Pip rule. No new canon |

---

## Summary for the director

Your rulings hang together. Three places need a sentence before the writers start, or they will write contradictions:
- **Pip:** you said he is "held" by the Stall, but canon says he was never dealt into the world at all. Keep him ageless for canon's own reason, and he never starts ageing even after Death.
- **Two kinds of hold:** "animals and plants live normally" has to sit beside the fact that some crops and beasts are frozen inside an Arcanum's tableau (the Bower's wheat, the lion). Write down that these are two different holds.
- **The Bower's harvest:** "only the Bower's harvest was held" should say "of the Empress's", or it quietly deletes the Noonlands' festival harvest.

The no-harm rule needs one sentence too, so that boss fights, the fog-mask monsters and the Blanks still work. I've written all four.

Two older rulings haven't reached the docs yet: 3D as the form, and the old roads becoming a climate seed.

Your rule against day and night words needs one call from you: may people still say "tomorrow" by the clock and the bells? I'd say yes, with vigils counting turns as you ruled. About 85 quest lines depend on that answer.

I found no card problems except two period slips that are yours to rule on: gunpowder blasting in mines is about 150 years too late for the period, and so are the Prestige's gaslights and the Axis family's spyglasses.

After that, the work splits into five canon passes done one after another, then the quests, which can all be fixed in parallel.
