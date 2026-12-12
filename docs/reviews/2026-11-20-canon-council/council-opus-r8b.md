VERDICT: APPROVE
SCORE: 9/10
Findings, most severe first, one per line:
S1 [nit] docs/design/art-audio.md:124 "Tableau assets are posed or looped and take no weather" can be read as settling the open question that :140-141 of the same section and world.md:741 leave TBD ("whether rain wets it and snow settles on it"). Fix: "take no wind" or "do not move with the weather", and leave wetting and snow to the TBD.
S2 [nit] docs/design/combat.md:73 (F9) The Rod row keeps "a bound region's water does not bite" as canon and sends the *why* to world.md's living-drift TBD. That TBD (world.md:743) covers pollen, seed, leaves and fireflies, not fish, so the pointer leads nowhere. Fix: add fish (or "living things in free water") to the world.md:743 TBD bullet, or give the Rod its own TBD.
S3 [nit] docs/GLOSSARY.md:84 The Tide site row still says tides show "once the Sun or the Moon is unbound". After F16, world.md:595-597 leaves open whether there is any tide while the Moon is bound. Fix: "once there are tides (world.md §Time, Tides)".
S4 [nit] docs/design/characters.md:20 (F14) still ends "a player's Fool can look like anything", which promises the full-customisation option the TBD below leaves open. Fix: "can look as the player likes, within that scope, without ever touching balance".
S5 [nit] docs/quests/side/SQ-NOONLANDS-01-the-canal-that-ran-dry.md:48 Beat 6 is keyed `[If WS_SUN_UNBOUND]` but stages the drought as already breaking. A.11 keys climate events off the region's state, and in the first days after the release the flag is set while the drought has not yet broken. Fix: key the reframe on the climate event ("once the drought has broken"), with a plain cooling variant for the days between.
S6 [nit] docs/quests/main/MQ20-the-last-trumpet.md:89-90 "the Hollows are never fully dark" carries world.md:510's pole rule out to the Hollows. The Hollows' latitude extent is unset, and at the 8° tilt only places within about 10° of the pole avoid full dark in winter. (Sol r8 S2 was declined correctly for world.md:510; this line is narrower.) Fix: "the Axis is never fully dark", or tie the Hollows claim to the polar-light TBD.
Checked: all 17 accepted round-8 fixes are in the working tree and agree with their pointers:
- **F1:** drought quests are no longer gated, in world.md:416, MQ19:630 and SQ-NOONLANDS-01:70-73/83-85.
- **F2:** Trump IX counts as true light whenever carried (arcana.md:266-270, MQ09, the manifest). The MQ18 note says the flag stands in for possession, Nettle says "the hermit's lantern", and the Daybreak variants are tagged DAY HERE / NIGHT HERE with no sky thinning.
- **F3:** technical.md writes once per run ID, the latest run replaces, and test surfaces are added. This is consistent with :148's "only the newest ever passes on".
- **F4 and F12:** both are visible TBDs. The world.md Axis line agrees with narrative.md:50-53 ("since the last Shuffle … for three hundred years, no Fool came").
- **F5–F8:** these match world.md:325-331, :540-545 and :752-761.
- **F9:** the Lantern row now reads the sky query.
- **F10:** the Owed note and "merely old" are in.
- **F11:** the glossary rows match npc-system.md:121 and world.md:797.
- **F13–F17:** all applied. MQ13 "funerals, and seasons" is right under A.2 (Death unbound brings the year).
Declined items: the four declines hold. world.md:510's poles never being fully dark follows from the ruled 8° tilt. SQ-MAW-01 is outside the change set (the material rule predates it). Opening a tracking issue is process, not canon. The Undervault does lie under the night side. No ruling reverses any of them.
New issues in the full change set: none of blocker or should weight. No new or unmatrixed `WS_*` flag; no new Fool lines; the reversal records (still air with the 2026-07-31 ruling, the tilt, the LOCKED keepsake, now hydrology) are intact.
Summary: the round-8 fixes landed cleanly and introduced no new contradictions; six small wording nits remain (tableau "no weather", the Rod's TBD pointer, the glossary tide row, "look like anything", the SQ-NOONLANDS-01 beat 6 key, the Hollows darkness), so approve.
