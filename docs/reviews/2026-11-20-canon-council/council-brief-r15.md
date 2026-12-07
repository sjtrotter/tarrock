Council round 15: animals, plants and the living land. Read-only.

Review only. Do not edit, commit, push, comment on PRs, or start subagents.

Repo: /home/betty/Projects/tarrock, branch docs/consistency-fixes. Read the WORKING TREE
(many uncommitted doc edits). Ignore `godot/`. Rulings from rounds 10–14 are recorded but
not yet in canon: read `docs/reviews/2026-11-20-canon-council/director-rulings-final.md`
§O to §S first (§S is the premise of Part A), then `council-*-r14.md` for context.

## What the director asked

> "Flora and fauna, bugs and animals, all sorts like that. I want to design the world
> with realistic types and populations."

Standing principle (§R.4): the Fool can do almost anything a person of the age could do,
and difficulty never rules a thing out. The director wants candour, not encouragement,
and there is no time cap. Never propose a cut to save schedule; do say what is hard for
this team (one human director plus AI agents; no artists, animators, writers or QA) and
why.

## Where canon stands

- Canon says almost nothing about animals or plants (the Maw is "savage limestone
  highlands of beasts and hunters", world.md §Regions). Read the region sketches, the
  climate and hydrology sections, §Time and §What the Stall holds in `world.md`, the
  Arcana in `arcana.md`, Pip in `characters.md`, `callings.md`, `npc-system.md`.
- §S: the hold binds only sentient beings; office-tied creatures count as sentient; Pip
  is held; loops catch only some people in a held region.
- §P: 10,000 people, real lives, lives returning region by region and verb by verb.
- No year, no seasons, until Death is unbound; no day and night until the Sun is. Each
  place keeps its standing weather until then.

## Part A: animals, plants and the living land

Q1. **The line and the exceptions.** Define "sentient" so it can be applied to any
    creature. List every creature tied to an office, Arcanum by Arcanum, defended from
    the card's traditional imagery and meanings and from what arcana.md already says;
    say which are actually present in the world and held. Check canon for talking or
    unusually clever animals, familiars and mounts, and place them.

Q2. **Three hundred years of free beasts and plants.** What has the land become? Cover
    farmed land worked by free people vs land whose keepers are looped (feral flocks,
    overgrazing, crashes, scrub and woodland returning), predators and prey, disease,
    pests. Plants and crops with no seasons: each climate band as an endless version of
    its weather (perpetual growing season, perpetual winter, perpetual dusk in the
    Stillmarsh, perpetual noon in the Noonlands); what grows, what flowers, what fruits,
    what cannot reproduce without a season. What changes when the Sun, then Death
    (the year) are unbound. How this shows on each region's map. Flag any canon line
    that now breaks.

Q3. **Real types and real numbers.** For each climate band and region, the realistic
    late-medieval European (or band-appropriate) flora and fauna: crops, trees, wild
    plants; livestock, working animals, pets; wild mammals, birds, fish, reptiles,
    amphibians, insects and other invertebrates. Give realistic densities and herd or
    flock sizes, and livestock per household for 10,000 people, with sources or clearly
    marked estimates. Say what the world's land area (§O) implies for wild populations.

Q4. **What the Fool can do with them.** Hunting, fishing, trapping, herding, husbandry,
    ploughing with oxen, riding, beekeeping, foraging, gardening, butchery, taming, pets,
    and anything else of the age. How each fits Callings, Renown and the suit-cultures;
    whether cruelty to animals is a deed with a Renown cost; how office-tied (held)
    creatures differ. Note the no-harm rule covers people only.

Q5. **Building it.** How to simulate thousands of animals and the plant cover cheaply
    (herds and flocks as aggregates, level of detail, planned lives like the people),
    with numbers against the village prototype (`concepts/village.html`, ~281 ms per game
    hour at 20k people in JS). The animation and modelling load (quadrupeds, birds, fish,
    insects, harness and riding, two-body contact) and audio, for a team with no artists
    or animators; what is hard and why, and what the director alone can judge.

## Part B: rating, the bathhouses, the Fool's gender

The director (2026-12-05): "why not make it mature? With an option for stream-safe that
blacks out and muffles or something. For the bathhouses.. I am thinking. We limit the
fools involvement there to maybe a houseboy type role or something if we do a calling
there, not an active participant, either sex working or partaking. Idk I'm not entirely
sure. I mean I could be wrong there. Because on the other hand .. it does make sense to
allow it. And that brings to question, should we let the player choose gender too"

Context: §R (bathhouses in about every other town; the Fool can do almost anything a
person of the age could; no harm). Round 14 found the Croupier a PEGI 18 risk and
recommended ESRB T; Baldur's Gate 3 is ESRB M (Strong Sexual Content, Nudity) and
reportedly PEGI 18; Fable II (brothels, fade to black) was ESRB M.

Q6. **A Mature rating with a stream-safe option.** What does targeting ESRB M / PEGI 18
    open up and cost (storefronts, platforms, marketing, regional bans or edits)? Does a
    toggle change the rating (raters judge all content on the disc, as far as the lead
    knows: confirm or correct)? What should stream-safe do (black out, muffle, skip,
    fade), what does it cover beyond sex (gore is not in play; language, drink), and how
    do streamers and platforms actually treat such modes? What it does to the tone
    (`GDD.md`, "Fable/MediEvil storybook — warm, dry, gently mournful").

Q7. **The Fool and the bathhouses.** Lay out the options: (a) reputation only, (b) a
    Calling that serves but does not take part (bath-attendant, houseboy, porter),
    (c) the Fool may be a customer, (d) the Fool may also do the work. For each: tone,
    the Fool as the card (innocence, the leap, the zero), Pip at the Fool's side, consent
    and how the workers are written as people, romance and relationships canon, the
    writing and animation load (two-body contact), rating. Recommend one; mark it a
    judgement call.

Q8. **Should the player choose the Fool's gender?** Canon has one Fool (`characters.md`,
    `GLOSSARY.md`; a male Fool model is being sculpted in `docs/design/3d-models-inwork/`).
    Weigh: the card (how decks draw the Fool), the twist and the past Fools' memory
    (world.md / narrative.md), dialogue and barks addressing the Fool, NPC reactions in a
    medieval world, romance, voice, the second full body and rig and its whole
    animation set, clothing and the Bindle, and what shipped games did (Fable II,
    Skyrim, Mass Effect, Dragon Age, Kingdom Come, The Witcher, Baldur's Gate 3). Options
    from one fixed Fool, through a chosen gender, to a full character creator. Recommend
    one; mark it a judgement call.

## Reply format

For each question: recommendation first, then reasons, risks, canon changes (doc and
section), TBDs. Mark judgement calls. Quote canon where you rely on it. Keep it under
about 4,000 words. End with a one-paragraph summary for the director in plain words.
