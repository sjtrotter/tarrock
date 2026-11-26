SEAT: GPT-6 (Codex)

Reviewed the working tree on `docs/consistency-fixes`, including the requested briefs, replies, and prototype. No files changed; no subagents used; `godot/` changes excluded.

**The model can hold. The canon should distinguish an office’s unfinished act from the land around it.** Keep the scorched hemisphere, ice sheets, thaw, seasonal winters, and background simulation. Preserve the cards through specific tableaux, credible placement, and small, explicitly authored exceptions.

**Q1 — What the Stall holds**

**RECOMMENDATION:** Improve “cards, not cloth” into **“the Stall holds unfinished acts.”** Define each office’s hold precisely; allow ordinary environmental processes throughout the surrounding landscape.

Suggested `world.md` wording:

> The Stall caught the offices in acts they could neither finish nor relinquish. An office can hold a particular tableau, repeat an action, or prevent its conclusion: the harvest cannot be gathered, the procession cannot arrive, the pour cannot finish. Around those compulsions, heat, cold, groundwater, wind and snow continued their work; three hundred years beneath the fixed sun scorched the exposed noon country and buried the night country in ice. A pall changes a region’s appearance without moving the heavens or sheltering its whole landscape from climate. Unbinding ends the office’s compulsion immediately; the land answers the released sky over time.

Three boundaries make this usable:

- **A tableau needs a named extent and subject.** Aurel holds the festival garden’s living noon; that does not preserve every field in the Noonlands. Damson holds abundance and the unfinished harvest; that does not require placing her orchard in a scorched biome.
- **Death withholds mortal passage, not every material transformation.** Freezing, evaporation, erosion and ecological damage remain possible. Rewrite “nothing can end” as the inhabitants’ predicament and the offices’ compulsions, rather than a prohibition on all physical change.
- **An unbinding’s immediate consequence and climate’s later response are separate.** Moon release clears deception immediately. It does not instantly melt the Mirrormarsh. Sun release starts rotation immediately. It does not instantly restore soil.

**WHY:** The existing encounters already require movement within stasis: the Chariot marches, the Star pours, and Temperance mixes. Their problem is the missing conclusion. That is stronger tarot logic than absolute immobility. See [arcana.md:208–213](/home/betty/Projects/tarrock/docs/design/arcana.md:208), [arcana.md:368–373](/home/betty/Projects/tarrock/docs/design/arcana.md:368), and [arcana.md:437–444](/home/betty/Projects/tarrock/docs/design/arcana.md:437).

It also makes reversed virtues legible: nurturing becomes suffocation; drive becomes pointless momentum; balance becomes interminable preparation. Release restores the possibility of an outcome. The characters’ card meanings already support this interpretation. [characters.md:113–175](/home/betty/Projects/tarrock/docs/design/characters.md:113).

This replaces the universal ambient prohibition in [art-audio.md:120–141](/home/betty/Projects/tarrock/docs/design/art-audio.md:120). Preserve posed banners, suspended motes and repetitive sound **where the office holds them**; let weather cross exposed land around them. Hydrology retains real sources, downhill courses and outlets, with named office-held interruptions. [world.md:82–93](/home/betty/Projects/tarrock/docs/design/world.md:82).

**OPTIONS:** **LEAN:** unfinished acts, with explicitly bounded tableaux; whole regional sanctuaries insulated from climate; minimal environmental change.

**DISAGREE:** With round 5’s proposed removal of the eyeball climate. Also with making every region a climate-proof bubble: that would preserve too much old prose and weaken the director’s chosen world.

---

**Q2 — Region by region**

**RECOMMENDATION:** Keep the fixed anchors. Move adaptable living regions into suitable bands; rewrite the anchored extremes substantially.

**WHY:** I reran the supplied 3,000-cell model. At the draft placements, locked Noonlands/Bower are approximately **57°C/45°C**, Mere/Mirrormarsh **−16°C/−18°C**, and spinning equinox Hollows/Axis approximately **−46°C**. These are prototype outputs, not validated physical predictions.

Placement helps: sampling the existing field near **15°S, 65° longitude** gives the Bower approximately **21°C locked and 23°C spinning at equinox**. Those samples screen placement; moving markers also changes the prototype’s generated terrain, so they do not establish final coordinates. [climate.js:28–39](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:28).

Bands below are recommendations. “After Sun” includes seasonal variation **only after Death**. All essential routes remain usable with the starting kit; cold adds no survival requirement.

| Region | Climate: locked → after Sun | Suggested placement | Sketch change | Main-quest changes and rewrite sites | Card defence |
|---|---|---|---|---|---|
| **Cliff — 0** | Cool equinoctial dawn above cloud → seasonal frost and polar light if subsequently shown | **South pole**, fixed | Keep the opening meadow as the initial condition. Show ice country below the cloud margins. Later views may change; no return route is implied. | Keep one held dawn throughout the tutorial. Replace the flat, whole-world reveal with sightlines the globe permits; the Axis cannot simply sit in the southern sky. [MQ00:68](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:68), [MQ00:125](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:125), [MQ00:293](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:293). | The Fool begins at a threshold. Dawn expresses beginning; permanent planetary dawn is unnecessary. |
| **Prestige — I** | Warm sheltered country → temperate country with cooler nights and seasonal winters | **Living band**, preferably low southern latitude near the landing | Gaslit carnival surrounded by real vegetation and weather. Its show repeats while its roadside landscape changes. | Replace unconditional bruised dusk and perpetual wind with the actual held light and office-held show effects. Add later packing/settlement stages. [MQ01:37–45](/home/betty/Projects/tarrock/docs/quests/main/MQ01-the-greatest-trick.md:37), [MQ01:423–432](/home/betty/Projects/tarrock/docs/quests/main/MQ01-the-greatest-trick.md:423). | Skill trapped in repetition remains the encounter; changing scenery makes the repetition stranger. |
| **Veil — II** | Cold, misted cloister with snow/rime → thawing approaches, then seasonal cold | **Night-side ice edge**, low northern latitude; retain a view toward the bound Moon | A sheltered library built into cold stone. Its pall supplies pearly illumination; the celestial Moon follows the real sky. | Replace the fixed bright Moon and make the examination independent of its position. Use a fixed lunar examination lamp and an occluded stone: “stand where the light cannot read you.” Rewrite the causeway, bell clues and second task. [MQ02:43–55](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:43), [MQ02:201–217](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:201), [MQ02:346–361](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:346). | Intuition, concealment and guarded knowledge defend the test. A physically stationary Moon is not load-bearing. |
| **Bower — III** | Warm, moist growing country → fertile country with nights and eventual seasonal rest | **Living band**, roughly 10–20°S; approximately 60–75° from the initial subsolar point | Keep the heavy orchards and suffocating abundance. Dry outer scrub establishes the approach from hotter country. | Preserve pruning and harvest. Rewrite the establishing heat/light and use actual local daylight, darkness and Star state when the canopy opens. [MQ03:16](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:16), [MQ03:183](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:183), [MQ03:371–379](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:371). | **Abundance must survive.** Making the entire Bower barren would betray the Empress. Moving this unfixed region is the least disruptive model adjustment. |
| **Bastion — IV** | Dry, sunward stone city → cooler nights, rain and winter snow where latitude permits | **Sunward living band**, about 20–35°N | Snow gathers in perfect grids; citizens clear it to the gong. Structure becomes an inhabited response to climate. | Keep bureaucracy and the colossus. Add seasonal approach dressing; stop equating Sun release with the current local hour. [MQ04:44–55](/home/betty/Projects/tarrock/docs/quests/main/MQ04-set-in-stone.md:44). | Order versus rigidity: a schedule that refuses to adapt to changing conditions becomes more expressive. |
| **Chantry — V** | Mild sunward country → mild days, nights and seasonal weather | **Living band**, low latitude | The hymn holds its sacred hour in ritual, acoustics and architecture. The exterior sky remains shared. | Remove the independent stalled sky and automatic evening on release. New bells answer the present sky, even if the Sun remains bound. [MQ05:43–50](/home/betty/Projects/tarrock/docs/quests/main/MQ05-the-same-old-song.md:43), [MQ05:445–450](/home/betty/Projects/tarrock/docs/quests/main/MQ05-the-same-old-song.md:445). | Tradition can repeat a ceremonial hour without controlling astronomy. |
| **Divide — VI** | Warm canyon and navigable channel → cooler nights, seasonal rain and upland snow | **Sunward living band**, low southern latitude | Retain the two inhabited banks, ferry and unfinished bridge. Keep the ferry’s required channel usable in winter. | Update perpetual wind and ferry presentation; wedding outcome and permanent bridge remain unchanged. [MQ06:44–58](/home/betty/Projects/tarrock/docs/quests/main/MQ06-the-longest-engagement.md:44). | Partnership and choice remain the problem. Climate must not choose which bank is viable. |
| **Longroad — VII** | A circuit through warm country, twilight and night ice → a seasonal northern belt | **All four bands** along a northern ring; latitude awaits travel proof | Causeway, cleared cuts and covered stations cross markedly different landscapes. The same triumph keeps passing them. | Stage the train across the local climate of the boarding section. Keep a continuously usable road and boarding point in every season. [MQ07:16–25](/home/betty/Projects/tarrock/docs/quests/main/MQ07-the-triumph.md:16), [MQ07:37–55](/home/betty/Projects/tarrock/docs/quests/main/MQ07-the-triumph.md:37). | Directed will has become motion without arrival. Crossing an entire changing world strengthens that failure. |
| **Maw — VIII** | Warm limestone foothills, colder high crags → cooler lowlands and seasonal snow above | **Living band**, low latitude with authored elevation | Dry grass, pale crags, shaded animal refuges; snow belongs chiefly to elevation. | Adjust approach and ridge weather; keep the calm encounter, starting-kit access and no-stamina ruling. [MQ08:41–57](/home/betty/Projects/tarrock/docs/quests/main/MQ08-the-gentlest-hand.md:41), [MQ08:340–348](/home/betty/Projects/tarrock/docs/quests/main/MQ08-the-gentlest-hand.md:340). | Compassion remains the answer to fear and force. Exposure must not turn it into an endurance contest. |
| **Dim — IX** | Cold mountain, rime and sparse forest beneath its pall → thawing slopes with recurring winter | **Ice edge**, roughly 30–40°N; elevation supplies additional cold | Keep frost, darkness and warm windows. Some snow retreats after Sun; later winter returns along recognizable contours. | Rewrite “never once melted” as the locked condition. Hermit release restores guidance and visibility; it does not permanently remove cold. Give Widow Fenner’s shelter a later winter purpose. [MQ09:41–49](/home/betty/Projects/tarrock/docs/quests/main/MQ09-the-light-on-the-mountain.md:41), [MQ09:476–480](/home/betty/Projects/tarrock/docs/quests/main/MQ09-the-light-on-the-mountain.md:476). | The lantern guides through difficulty; it need not abolish the mountain’s climate. |
| **Wheelhouse — X** | Chilly or dry causeway city → pronounced seasons, depending on final ring latitude | **Living band/ice edge**, on the Longroad | Warm interiors and sheltered streets keep the casino functioning through snow or rain. | Give fountains and puddles winter forms. Keep fortune cycles separate from weather and use local light in arrival variants. [MQ10:40–54](/home/betty/Projects/tarrock/docs/quests/main/MQ10-round-and-round.md:40). | Fortune governs changing fortunes, not exclusive ownership of every natural cycle. |
| **Assize — XI** | Mild/cool courts beneath grey pall → seasonal courts, including snow if placed farther north | **Living band**, preferably 15–30°N | Grey remains office-made; weather stains the outer courts and queues shelter beneath colonnades. | Justice’s release lifts its pall immediately. Replace “the fog is the same” and the Sun’s supposed later-card dependency. [MQ11:41–49](/home/betty/Projects/tarrock/docs/quests/main/MQ11-the-adjourned.md:41), [MQ11:555–562](/home/betty/Projects/tarrock/docs/quests/main/MQ11-the-adjourned.md:555). | Clear judgment restores visibility; the verdict need not wait for another card. |
| **Gallowwood — XII** | Cool, viable forest beneath evening pall → warmer growing conditions, seasonal variation | **Living band**, roughly 5–15°S, sunward of the geometric terminator | Keep living canopy, inversion and ceiling-brooks. Place ice beyond the wood rather than through its essential traversal. | Make the evening explicitly the pall. Righting changes gravity and paths; ambient light and brook volume follow current world conditions. [MQ12:41–46](/home/betty/Projects/tarrock/docs/quests/main/MQ12-a-change-of-perspective.md:41), [MQ12:438–453](/home/betty/Projects/tarrock/docs/quests/main/MQ12-a-change-of-perspective.md:438). | Suspension, surrender and changed perspective require a functioning traversal wood, not a dead ice field. |
| **Stillmarsh — XIII** | Cool wetland beneath candle-dusk → seasonal wetland, with genuine winter margins | **Living band**, low southern latitude; cold country nearby | Preserve open ferry lanes and reed-beds. Southern placement makes its first seasonal movement autumnal. | Replace Sun-flag-as-night conditions; distinguish pall release, seasonal autumn and any later daily sunrise. Keep weather after Death possible before Sun. [MQ13:40–54](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:40), [MQ13:153](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:153), [MQ13:623–642](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:623). | Mortality and transformation stay central. Autumn is this hemisphere’s response, not a worldwide season label. |
| **Confluence — XIV** | Habitable delta receiving cold ice-edge water and warmer water → changing runoff and seasonal flows | **Living band at the ice edge**, low southern latitude preferred | Give both rivers visible sources. The office exaggerates their contrast into scald and frost at the cups. | Retain the tempering fight. Rewrite drainage as opening a permanent lower outlet, sized for later meltwater; keep caves above maximum post-release water. [MQ14:45–50](/home/betty/Projects/tarrock/docs/quests/main/MQ14-the-perfect-measure.md:45), [MQ14:332–335](/home/betty/Projects/tarrock/docs/quests/main/MQ14-the-perfect-measure.md:332), [MQ14:492–517](/home/betty/Projects/tarrock/docs/quests/main/MQ14-the-perfect-measure.md:492). | Balance becomes an actual relationship between unlike sources. Completed drainage must remain Temperance’s permanent accomplishment. |
| **Undervault — XV** | Insulated, warm underground city beneath cold surface country → similar interior, changing entrances | **Under the night side**, potentially sharing the spring-bearing geology | Warmth makes its comfort more seductive. Snow and thaw water change the upper stairs, never their usability. | Replace unconditional last-sky dusk with the actual sky; preserve negotiation, chains and voluntary return. [MQ15:37–53](/home/betty/Projects/tarrock/docs/quests/main/MQ15-terms-and-conditions.md:37). | A comfortable cage beneath a hostile-looking surface strengthens temptation without adding a survival requirement. |
| **Spire — XVI** | Cold high country beneath storm pall → recurrent snow, thaw and storms | **Northern ice edge/highlands**, approximately 40–55°N | Rime on suspended masonry; cleared undertown routes. Collapse remains an authored transformation. | Correct Sun-flag-as-starry-night staging. Tower-first permits local storms; Sun enables their travelling circulation. Replace worldwide skyline visibility with actual sightlines and distant reports. [MQ16:16–35](/home/betty/Projects/tarrock/docs/quests/main/MQ16-already-falling.md:16), [MQ16:53–55](/home/betty/Projects/tarrock/docs/quests/main/MQ16-already-falling.md:53), [MQ16:473–480](/home/betty/Projects/tarrock/docs/quests/main/MQ16-already-falling.md:473). | The suspended catastrophe and its necessary completion remain intact. |
| **Mere — XVII** | Frozen lake-country containing an always-open spring pool → retreating ice, widening water and renewed shores | **Night side**, near Mirrormarsh; roughly 5–15°N preferred | Jetties reach across clear ice to black spring water. The impossible star doubles in both. Esther pours liquid water beside the open pool. | Rewrite the shoreline and “cold that isn’t there.” Keep the marked dive at the spring in every order. After Sun, offer an evening invitation; the committed vigil holds its night. Correct worldwide-star branches. [MQ17:41–55](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:41), [MQ17:71–75](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:71), [MQ17:288](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:288), [MQ17:362–367](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:362), [MQ17:476–491](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:476). | Hope and renewal become a small, trustworthy source of water inside immense cold. **Removing her water or requiring Sun first would betray the encounter.** |
| **Mirrormarsh — XVIII** | Mirror-ice, frozen reeds, fog and small spring-fed channels → thawing wetland, eventually warm and wet | **Exact night-side anchor**, equator opposite Noonlands | Make the black glass literal ice where frozen. Springs provide real water and fog; the arena supports ice and water presentations. | Lies expose cold slush or return the Fool to an honest ledge. Anti-Fool rises through mirror-ice or water; Luned emerges from the opened pool. Replace dawn with clear midnight; daylight arrives later only if Sun moves. [MQ18:266–270](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:266), [MQ18:368–385](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:368), [MQ18:457–470](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:457), [MQ18:518–524](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:518). | Reflection, fear, deceptive surfaces and their fracture all survive—and gain force. Revealing truth does not require sunrise. |
| **Noonlands — XIX** | Scorched exposed country surrounding an unnaturally living festival garden → cooling country with nights, later recovering vegetation | **Subsolar equatorial anchor**, fixed | Approaching players cross bleached fields and dry channels before finding the impossible golden celebration. Keep the living sunflower coliseum as Aurel’s held vitality. | Rewrite “drought at the edges” into a regional wound surrounding the held celebration. Preserve Aurel’s delight and shadow-reading. Release at noon; sunset follows in real time; drought recovery follows later. [MQ19:16–18](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:16), [MQ19:43–58](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:43), [MQ19:147–160](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:147), [MQ19:346–425](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:346). | The Sun’s joy must remain real. A living, generous center whose endless noon exhausts the surrounding country expresses vitality corrupted into excess. |
| **Hollows — XX** | Cool polar terraces → much colder polar country, seasonal light and snow | **Northern polar ring**, fixed | Headstones and tended stone paths emerge through snow. Judgement’s bloom becomes grave-born flowers shining through frost—a limited card miracle, not regional warming. | Rewrite the automatic dusk and green-earth assumptions. Show living tenders before Death and preserve open roads throughout. [MQ20:62–79](/home/betty/Projects/tarrock/docs/quests/main/MQ20-the-last-trumpet.md:62), [MQ20:27–38](/home/betty/Projects/tarrock/docs/quests/main/MQ20-the-last-trumpet.md:27). | Resurrection and renewal can flower in winter. Judgement must not require a thaw before it can answer Death. |
| **Axis — XXI** | Low equinoctial light → polar seasonal light above a very cold approach | **North pole**, fixed | Keep weather outside the wreath, as already written. The silver sanctum remains clear; the surrounding world may be ice-bound. | Rewrite universal visibility and the approach’s climate dressing. Preserve the always-open, long finale and every imbued phase. [MQ21:16–21](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:16), [MQ21:39–47](/home/betty/Projects/tarrock/docs/quests/main/MQ21-the-shuffle.md:39). | Completion remains available at every stage. The World contains the journey; it cannot demand a particular season before accepting it. |

The Mere and Mirrormarsh springs should become **one small geological proposition**, established in `world.md`: groundwater rises along a fissure system beneath this night-side district. It supplies limited open water, not an unfrozen hemisphere. The Mere’s existing spring-fed seep gives this a useful foothold. [SQ-MERE-01:35–40](/home/betty/Projects/tarrock/docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:35).

**OPTIONS:** **LEAN:** the placements and selective rewrites above; preserve more old scenery through larger office-protected enclaves.

**DISAGREE:** With preserving every old landscape literally. The hard card limits are the Empress’s abundance, the Star’s liquid-water kindness, the Sun’s genuine joy, and the World’s open completion—not golden fields everywhere or liquid wetlands across the entire night side.

---

**Q3 — The sky canon, reshaped**

**RECOMMENDATION:** Replace §Time with a single contract covering clock, celestial releases, local illumination and encounter holds.

Suggested canon text:

> **The clock.** The Spread counts twenty-four clock hours in twenty-four real minutes of advancing play. Its reference meridian is the Noonlands: clock noon is the same instant as midnight at the Mirrormarsh. Days Lived, wages and elapsed-day events use this clock even before there are astronomical days.
>
> **The held heavens.** The world begins at an equinox, with the Noonlands facing the sun and the bound Moon riding above the opposite Mirrormarsh. The Sun’s office prevents daily turning relative to the sun. Death’s office holds the world at its place in the year. Unbinding the Sun releases the daily turn; unbinding Death releases the orbit and the seasons associated with the world’s small axial lean. Either may happen first.
>
> **Held hours and seasons.** Before the Sun is unbound, a place keeps its daily position relative to the sun, but after Death its light and shadows change with the season. The Noonlands keep their solar noon while the sun moves north and south of the equator. The poles begin on the horizon’s twilight; after Death they receive seasonal light and darkness. The year begins at northern spring and southern autumn. Its proposed length is twenty-eight clock days.
>
> **The Moon.** While bound, the Moon stays above the Mirrormarsh and turns with the world. It is copper-red when it lies within the world’s shadow; this is its opening condition, not a condition lasting until its release. Sunlight and seasonal movement can change its illumination while it remains bound. Unbinding the Moon releases an independent orbit from its present position, without resetting its phase or moving it instantaneously.
>
> **Eclipses.** With the Sun turning, the Moon still bound and the year still at its opening equinox, an eclipse recurs at Mirrormarsh noon—clock midnight. Once Death starts the tilted year, this alignment becomes seasonal: the daily passage continues, but an eclipse requires the bodies to align. A freed Moon can eclipse a still-held Sun during suitable passages. With both released, eclipses follow their actual alignment.
>
> **Encounters and release.** The Sun’s and Moon’s encounters begin only at clock noon. Their offices hold that instant throughout the encounter, and release it at exactly 12:00; no clock time is skipped. Other Arcana likewise hold the clock during their committed encounters. Retreat or defeat ends the hold. Waystations offer explicit waits to clock noon or midnight, with the corresponding local meaning shown.
>
> **After the Sun.** Daily light follows each place’s position on the globe, the season, eclipses and any remaining pall. The first Noonlands sunset follows the release in ordinary advancing time; elsewhere the same turning may bring sunrise, moving shadows or polar light. “The Sun is unbound” records a permanent release. “It is day here” is a query about the present place.
>
> **True light.** The Mirrormarsh recognizes an earned true light: Lantern, Wish or Daybreak. Possessing one supplies its gate light without slotting, Fortune expenditure or dependence on the current sky. Daylight determines the daylight arrival presentation; at night or during an eclipse, Daybreak supplies a carried golden light instead. Once the Moon is unbound, the region no longer requires true light.

The final paragraph is my recommended resolution of the existing gate ambiguity. It preserves an earned route through night and eclipses while separating **entry permission** from **daylight presentation**. It requires a small, explicit utility rule in `arcana.md`.

For MQ19, move the personal Trump handover into the noon release. Then resume the clock and let Aurel’s growth, the flowers’ turning and the first evening unfold as the aftermath. At the established rate, equatorial noon to sunset takes approximately **six real minutes** of advancing play. Dialogue pauses extend the viewing time without changing the solar clock. Current handover and flag timing need rearrangement. [MQ19:375–425](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:375), [MQ19:588](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:588).

**WHY:** Sun as daily vitality, Death as transition and the year, and Moon as changing reflected appearances remain card-defensible. The essential correction is that their releases have different responsibilities.

The noon gate solves the clock jump. **It cannot synchronize an already freed Moon back into opposition.** Probing the actual sky functions reproduced approximately **52° of opposition error** when Moon release precedes Sun release by one day. That is legitimate orbital history, not a problem to conceal.

Two prototype corrections follow:

- Its polar readout always says “Sun on the horizon,” even after seasonal declination changes. [index.html:547–553](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:547).
- Its Moon-release projection can jump approximately **8°** after Death advances a quarter-year. Preserve the current direction when constructing the released orbit; let the initial orbital plane accommodate that direction. [index.html:487–490](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:487).

The replacement map is:

| Existing canon | Replacement |
|---|---|
| [world.md:50–51](/home/betty/Projects/tarrock/docs/design/world.md:50), [world.md:153–155](/home/betty/Projects/tarrock/docs/design/world.md:153) | Cliff’s dawn is the opening equinox condition. |
| [world.md:112](/home/betty/Projects/tarrock/docs/design/world.md:112) | Explicit earned-light gate, including Daybreak at night/eclipse. |
| [world.md:253](/home/betty/Projects/tarrock/docs/design/world.md:253) | Death releases orbit/year as well as mortality and seasons. |
| [world.md:258–259](/home/betty/Projects/tarrock/docs/design/world.md:258) | Moon releases its orbit from current state; Sun releases daily turning and subsequent climate response. |
| [world.md:275–276](/home/betty/Projects/tarrock/docs/design/world.md:275) | Death can change solar declination before Sun changes daily motion. |
| [world.md:283–305](/home/betty/Projects/tarrock/docs/design/world.md:283) | Clock reference, waits, seasonal held hours, tilt and polar light. |
| [world.md:306–310](/home/betty/Projects/tarrock/docs/design/world.md:306) | Retain local palls; clarify that their appearance does not fix celestial geometry or regional temperature. |
| [world.md:325–335](/home/betty/Projects/tarrock/docs/design/world.md:325) | Surface-bound Moon, conditional redness, continuous release, conditional daily eclipses. |
| [world.md:336–346](/home/betty/Projects/tarrock/docs/design/world.md:336) | Stars appear wherever visibility permits; local light and encounter hold replace global-clock-only illumination. |
| [world.md:374–376](/home/betty/Projects/tarrock/docs/design/world.md:374) | Eclipse motif respects season; Sun/Star motifs apply to places receiving their first daily nights. |
| [GLOSSARY.md:55–59](/home/betty/Projects/tarrock/docs/GLOSSARY.md:55) | Day, held hour, twilight ring and red Moon definitions follow this contract. |
| [art-audio.md:142–148](/home/betty/Projects/tarrock/docs/design/art-audio.md:142) | Light can drift seasonally before daily turning; shadows follow local geometry. |
| [technical.md:253–263](/home/betty/Projects/tarrock/docs/design/technical.md:253) | Replace flag-only time bands with sky queries; add encounter holds and noon waits. |
| [npc-system.md:58–62](/home/betty/Projects/tarrock/docs/design/npc-system.md:58), [npc-system.md:131–140](/home/betty/Projects/tarrock/docs/design/npc-system.md:131) | Separate civil routines, daily light, seasonal awareness and local office repetition. |
| [arcana.md:102–105](/home/betty/Projects/tarrock/docs/design/arcana.md:102), [arcana.md:260](/home/betty/Projects/tarrock/docs/design/arcana.md:260), [arcana.md:437–441](/home/betty/Projects/tarrock/docs/design/arcana.md:437), [arcana.md:461–468](/home/betty/Projects/tarrock/docs/design/arcana.md:461), [arcana.md:485–504](/home/betty/Projects/tarrock/docs/design/arcana.md:485) | Examination illumination, permanent gate-light utility, held vigil, Moon staging and Sun release sequence. |

**OPTIONS:** **LEAN:** this contract, with a provisional 28-day year; actual-sunlight-only marsh entry plus waiting at night. The latter adds waiting to an already earned route.

**DISAGREE:** With unconditional daily eclipses after tilted seasons begin, permanent redness while Moon-bound, or a release that resets lunar position. Those promises conflict with the retained geometry. The smallest adjustment is to qualify the prose.

---

**Q4 — Time as reward**

**RECOMMENDATION:** Give time three kinds of consequence: **physical development, recurring opportunities, and remembered companionship**. None becomes an additional ending requirement.

Keep the prototype’s six-day climate redistribution as the initial tuning target. Let ecological recovery and human responses continue beyond that numerical blend.

| Time after the relevant release | What the player sees | Reward type |
|---|---|---|
| **Day 3 after Sun** | Mirrormarsh ice has opened into dark seams; the Mere’s spring pool has widened; runoff reaches marked channels. Noonlands nights offer relief, but exposed fields remain damaged. Northern polar paths acquire new snow. A returning NPC distinguishes “you saw the ice hold” from “you arrived after it cracked.” | **Systems:** climate blend, snow/wetness, runoff presentation. **Content:** first-crack scene, first snow in a formerly mild district, reunion lines. |
| **Day 15 after Sun** | The initial thermal transition has settled. The first newly exposed shore has a maintained footpath, a bench or an occupied fishing spot. Bramble is organizing an evening gathering rather than repeating the old reel. The old ice margin remains visible as a scar or marker. | **Systems:** settled climate and ordinary weather. **Content:** occupied shore, changed festival, follow-up dialogue. |
| **Day 40 after Sun** | The player recognizes recurring weather and several familiar tidal states. Previously visited changes have acquired ordinary uses: children play on an exposed quay; a former guide now keeps a route through new terrain. Without Death, there is still no advancing year. | **Systems:** recurring weather, tides and schedules. **Content:** established-life variants and callbacks to earlier visits. |
| **Day 3 after Death** | Northern spring/southern autumn is developing. Stillmarsh leaves begin falling; the first authored farewells become available; people begin discussing plans with actual ends. | **Systems:** year phase and seasonal climate targets. **Content:** funerals, conversations and seasonal work. |
| **Day 15 after Death** | With a 28-day year, northern autumn/southern spring has begun. Stillmarsh’s first winter has passed into spring; the Fool can return to a household whose mourning has become daily life. | **Systems:** seasonal recurrence. **Content:** household aftermaths and changed work. |
| **Day 40 after Death** | The second year is underway: northern late summer/southern late winter. NPCs can remember a first winter together. The world has a short shared history with the player. | **Systems:** continuing calendar. **Content:** “last winter” recognition, selected second-year lines. |

These are separate release-relative timelines. They do not assume Sun, Death and Moon were freed together. Three, fifteen and forty clock days equal approximately **72 minutes, six hours and sixteen hours** of advancing play; rests advance the world sooner, while holds pause it.

Author four climate-transition events first:

1. **A long winter breaks:** the Mere’s outer inlet opens; existing spring access remains.
2. **Winter arrives somewhere new:** snow settles on a northern city’s cleared streets after Sun release.
3. **The ice withdraws:** Mirrormarsh reveals an old quay and a legible former shoreline.
4. **Drought breaks:** the Noonlands receive their first suitable rain after cooling and moisture conditions permit it.

Each has a persistent aftermath. If the player misses the spectacle, they find the result, hear a witness and can encounter a later seasonal version. The exact first event need not replay.

Eclipses and tides supply recurrence. An eclipse can bring a brief hush, a festival custom or a revealing reflection. Low water can expose optional carvings, lore or a shorter approach. A later cycle returns the opportunity; no unique quest expires with it.

**Callings:** retain the existing five interaction archetypes and change their work data. The same carry-and-place loop stacks sheaves, stores winter supplies or prepares spring beds. Wish-tending moves from ice-edge lamps to shore lamps. The Groundskeeper tends frost flowers and clears paths. Keep wages, recognition and outfits; add no Calling-exclusive quest access, Trumps or power rewards. [callings.md:25–57](/home/betty/Projects/tarrock/docs/design/callings.md:25), [callings.md:80–93](/home/betty/Projects/tarrock/docs/design/callings.md:80).

Fix the Noonlands successor explicitly:

- Sun free, Death bound: work can finish and evenings arrive.
- Death free, Sun bound: seasonal conditions change under a held daily position.
- Both free: ordinary seasonal harvest work.

Its current Sun-only “seasonal” wording is wrong. [callings.md:121](/home/betty/Projects/tarrock/docs/design/callings.md:121).

**The Almanack:** add dated observations, sketches of retreating ice, forecasts for known sites, eclipse/tide predictions, and remembered visits alongside existing Calling stamps. Keep it a diary: no completion percentage, attendance streak or forty-day checklist. [art-audio.md:198–203](/home/betty/Projects/tarrock/docs/design/art-audio.md:198), [callings.md:133–134](/home/betty/Projects/tarrock/docs/design/callings.md:133).

**Before/after memory:** distinguish witnessing a transition, knowing somebody before it, and arriving afterward. Use the established memory model rather than generic “you changed everything” greetings. [npc-system.md:89–104](/home/betty/Projects/tarrock/docs/design/npc-system.md:89).

**NPC lives after Death:** keep authored mortality. Sedge’s funeral and Bettony’s empty room are episodes; later visits show how others live afterward. Do not run an unseen lifespan countdown that removes quest-givers. Present-tense named interactions remain available until their authored resolution; background crowds may use scheduled funerals and household changes. This preserves the existing “scripted only” rule. [world.md:253](/home/betty/Projects/tarrock/docs/design/world.md:253), [MQ13:623–655](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:623).

**WHY:** Callings already make staying meaningful, and the Refusal explicitly permits continued life. The additional systems give that life changing surroundings. [callings.md:10–21](/home/betty/Projects/tarrock/docs/design/callings.md:10), [narrative.md:151–154](/home/betty/Projects/tarrock/docs/design/narrative.md:151).

The card argument is especially strong for Death, Fortune and the Star: transition, recurrence and patient attention become lived experience.

Protect these rules:

- The finale never checks elapsed days, seasons, climate stages or attendance.
- True Shuffle still checks the twenty releases; Early Shuffle remains legitimate.
- Essential routes and rewards survive every environmental phase.
- Waiting advances environmental history; it does not award worked shifts or bypass the Calling Renown cap. [callings.md:64–75](/home/betty/Projects/tarrock/docs/design/callings.md:64).
- Forty days receive a bounded set of authored developments. Continuing indefinitely comes from recurring systems and ordinary life, not a promise of endless unique scenes.

**OPTIONS:** **LEAN:** recurring systems plus a finite sequence of authored developments; a larger calendar of bespoke festivals later.

**DISAGREE:** With round 5’s implication that a six-day transition has little value. It provides precisely the return-visit history the director wants, provided it produces recognizable consequences.

---

**Q5 — The background simulation**

**RECOMMENDATION:** Run a persistent world-state service independent of loaded regions. Render only nearby consequences. The computational model can continue across the whole world without keeping every scene or NPC active.

| Component | What genuinely runs in the background | Required data | What must be tested |
|---|---|---|---|
| **Analytic sky** | Evaluate Sun/Moon directions, seasonal phase, illumination, eclipse alignment and event times from clock and saved release epochs. No gravitational integration. | Globe coordinates; axial lean; year/day periods; release epochs; Moon position and orbital basis at release; apparent body sizes/distances; clock-hold state. | All six Sun–Death–Moon orders and all eight bound/free combinations; position continuity; noon releases; seasonal polar light; correct local midnight; eclipses; long waits and save/load equivalence. |
| **Baked climate, blended live** | Sample regional or coarse-grid tables for locked/turning states and seasonal positions. Blend after Sun release; update simple regional thermal, snow/ice and moisture state at fixed clock intervals, including unloaded regions. | Terrain/catchment version; climate-table version; temperature, precipitation, wind and runoff targets; interpolation rules; response times; initial ice/snow; spring overrides; saved response state. | Seamless year wrapping; frame-rate independence; identical results loaded/unloaded; continuous transitions after each release; winter after thaw; polar cooling; table-version migration; bounded catch-up cost. |
| **Threshold-fired events** | Detect crossings such as sufficient melt, exposed shoreline or first eligible rain. Record occurrence globally; instantiate the persistent result when the region loads. | Event ID; region; predicates; threshold and hysteresis; required world states; occurrence time; witnessed/unwitnessed state; aftermath definition. | Exactly-once firing; multiple thresholds crossed by one rest; no lost offscreen events; no duplicate scenes after loading; later eligibility; permanent quest access. |
| **Weather tables** | Generate deterministic regional weather intervals from climate and eligibility. Forecast the same schedule used by runtime. Local standing weather can exist before Sun; travelling patterns begin with its turn. Tower enables thunderstorms. | World seed; region/neighbour graph; seasonal/climate inputs; transition weights; duration ranges; wind direction; Tower/local-office rules; scheduled intervals or deterministic generator state. | Forecast equals outcome; independence from region-load order and random calls elsewhere; legal storm eligibility; continuity across boundaries; waits and saves; office-held objects retain their intended poses. |
| **Tides at named sites** | Evaluate lunar and weaker solar forcing globally; convert it to authored water levels at selected shores. Only loaded sites animate water and interactions. | Site coordinates; mean level; lunar/solar amplitudes; basin lag; safe level envelope; shore/landing anchors; protected cave and route elevations. | Continuity at Moon release; pinned lunar component while bound; weak moving solar component where applicable; both bulges; optional-content recurrence; safe swimming exits; save/load and long waits; no re-flooding of Temperance caves. |

Use **six named tidal sites initially**: Divide ferry landing, Confluence outer quay, Confluence seaward flats, Mere outlet, Mirrormarsh outlet and one Longroad coastal station. The Mere’s enclosed basin should have a very small response; its inclusion is useful precisely because it demonstrates that every body of water does not share an ocean-sized tide. Final amplitudes and basin lags require the water prototype.

The model already computes suitable background fields, but its current thaw is **interpolation between solutions**, not a simulation of stored glacier mass. Its runoff calculation is likewise a diagnostic field. [index.html:354–360](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/index.html:354), [climate.js:95–112](/home/betty/Projects/tarrock/docs/reviews/2026-11-20-canon-council/concepts/climate.js:95).

To make “ice retreats over time” persist honestly, add a small regional ice/snow reservoir or authored retreat parameter driven by accumulated conditions. Do not simply reclassify a lake from ice to water whenever today’s temperature crosses zero. Seasonal freeze and long-term retreat need different response times.

Climate tables do not require a separate expensive solution for every flag combination. Bake the physically distinct locked/turning and seasonal cases; Moon state usually changes tides rather than the mean climate table. Palls, local tableaux and permanent terrain changes are explicit overlays.

For waits, advance the analytic sky directly and process environmental state through bounded fixed intervals. Update the event ledger without replaying every particle, pedestrian or animation. This is genuine background progression with deterministic catch-up.

Also define precedence:

1. Permanent quest geometry and access guarantees.
2. Explicit card effects and bounded tableaux.
3. Climate-driven local presentation.
4. Weather and tide variation within safe limits.

Temperance’s released outlet must carry the largest authored meltwater flow, and cave entrances must remain above the permitted water envelope. That is a terrain requirement, not a flag that silently cancels every later flood.

**WHY:** Existing architecture already separates persistent state from region residency and stores mutable state apart from definitions. Extend that structure rather than keeping whole scenes alive. [technical.md:268–299](/home/betty/Projects/tarrock/docs/design/technical.md:268), [technical.md:599–643](/home/betty/Projects/tarrock/docs/design/technical.md:599).

The card defence remains causal: released offices create ongoing consequences; the world need not wait for the Fool’s camera to acknowledge them.

**OPTIONS:** **LEAN:** analytic sky, baked fields, persistent low-frequency environmental state and threshold events; later add a coarse global water/snow transport layer if a demonstrated effect needs it.

**DISAGREE:** With calling background simulation infeasible because full fluid simulation would be expensive. The requested world can continue through small persistent records. Also with describing the current interpolation as a completed glacier simulation.

---

**Q6 — The edit plan**

**RECOMMENDATION:** Establish causal ownership, then revise environments, systems and scripts together. Keep numerical tuning and exact geography provisional until tested.

Change the owning documents in this order:

1. **`world.md`:** unfinished-act rule; climate; sky/time contract; regional sketches; protected routes; hydrology; matrix effects and release epochs. Update Death, Temperance, Tower, Star, Moon, Sun and Judgement rows. Seasonal phases and climate stages are derived state, not dozens of permanent flags.
2. **`arcana.md`, then `narrative.md`:** preserve each encounter’s card argument; establish the Veil’s independent examination light, Star’s liquid-water vigil, Sun/Moon noon gates, true-light utility and Sun handover timing. Revise the premise’s “airless pause” into compulsions within an environmentally changing world. [narrative.md:15–23](/home/betty/Projects/tarrock/docs/design/narrative.md:15).
3. **`art-audio.md` and relevant `art-bible.md` guidance:** replace whole-region immobility with bounded held subjects; document shared climate materials, snow/wetness, seasonal foliage, ice states and event transitions. Preserve separate 3D/2D presentation guidance.
4. **`combat.md` and `progression.md`:** safe water/ice transitions, marked dives, permanent ordinary routes, noon/midnight waits. Keep material climbing and no stamina; add no cold-resistance progression requirement.
5. **`npc-system.md`, `characters.md`, `callings.md`:** seasonal and event awareness, return memory, civil routines in prolonged polar light/dark, suitable clothing, scripted mortality and seasonal work successors. Suit identity remains cultural; it does not change when a biome changes.
6. **`technical.md`:** one engine-neutral sky/environment contract, reflected in both form sections; tables, epochs, event ledger, saved environmental state, deterministic catch-up and migration tests.
7. **Quest scripts and side quests:** apply the following ripple; update their consistency references.
8. **`GLOSSARY.md`, `GDD.md`, `README.md`:** settle terms and summaries against the owners. Do not duplicate the detailed model.

The **complete main-quest ripple is the 22-row Q2 table**, including the exact passages cited there. Additional passages that must join those edits:

| Main quest | Additional rewrite sites |
|---|---|
| MQ00 | Time-progressing scene labels at [125](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:125), [152](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:152), [189](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:189), [214](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:214), [269](/home/betty/Projects/tarrock/docs/quests/main/MQ00-the-leap.md:269). |
| MQ02 | Frozen moonlight at [163](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:163), [312](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:312), [579–580](/home/betty/Projects/tarrock/docs/quests/main/MQ02-between-the-pillars.md:579). |
| MQ03 | Post-harvest lighting and season language at [434](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:434), [462](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:462), [497](/home/betty/Projects/tarrock/docs/quests/main/MQ03-the-endless-harvest.md:497). |
| MQ13 | Southern autumn and release effects at [742–754](/home/betty/Projects/tarrock/docs/quests/main/MQ13-an-ending.md:742). |
| MQ14 | Permanent dry-access explanation at [519–522](/home/betty/Projects/tarrock/docs/quests/main/MQ14-the-perfect-measure.md:519). |
| MQ17 | Vigil commitment/hold at [349–364](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:349); star visibility and return presentation at [465–510](/home/betty/Projects/tarrock/docs/quests/main/MQ17-the-vigil.md:465). |
| MQ18 | Gate and lighting at [24–29](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:24), [203–239](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:203); noon commitment before [368](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:368); release/handover at [503–531](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:503); “morning” at [563](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:563). |
| MQ19 | Gate at [158–160](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:158); release before movement at [346–369](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:346); handover at [423–435](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:423); local reactions at [543–550](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:543); worldwide-night claims at [573–588](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:573); Calling reference at [613–614](/home/betty/Projects/tarrock/docs/quests/main/MQ19-the-first-sunset.md:613). |
| MQ20 | Polar bloom interpretation supplements the existing goodbye wave; preserve Death as the encounter’s sole prerequisite. [MQ20:27–38](/home/betty/Projects/tarrock/docs/quests/main/MQ20-the-last-trumpet.md:27). |
| MQ21 | Its environmental approach and memory variants change; the long finale and imbued-office contract remains the owner rule. [arcana.md:529–545](/home/betty/Projects/tarrock/docs/design/arcana.md:529). |

The **side-quest ripple requiring actual text or staging changes** is:

| Quest | Rewrite |
|---|---|
| [SQ-NOONLANDS-01:16–19](/home/betty/Projects/tarrock/docs/quests/side/SQ-NOONLANDS-01-the-canal-that-ran-dry.md:16), [47–50](/home/betty/Projects/tarrock/docs/quests/side/SQ-NOONLANDS-01-the-canal-that-ran-dry.md:47) | Local canal repair can happen before release; broader recovery takes time. Separate cooling from seasons and rainfall. |
| [SQ-NOONLANDS-02:16–48](/home/betty/Projects/tarrock/docs/quests/side/SQ-NOONLANDS-02-the-reveller-afraid-of-the-dark.md:16) | Add a later-evening version. Sunny’s support scene cannot be lost because the player missed the literal first night. |
| [SQ-NOONLANDS-03:44](/home/betty/Projects/tarrock/docs/quests/side/SQ-NOONLANDS-03-the-harvest-hands-wager.md:44) | Sun returns days; Death returns seasons. |
| [SQ-MERE-01:27–40](/home/betty/Projects/tarrock/docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:27), [51–52](/home/betty/Projects/tarrock/docs/quests/side/SQ-MERE-01-what-the-lake-holds.md:51) | Put the marked dive in the always-open spring pool; distinguish old clock-years from the newly released astronomical year; provide frozen/thawed surroundings. |
| [SQ-MIRRORMARSH-01:18–26](/home/betty/Projects/tarrock/docs/quests/side/SQ-MIRRORMARSH-01-the-one-truth-in-the-fog.md:18), [39–47](/home/betty/Projects/tarrock/docs/quests/side/SQ-MIRRORMARSH-01-the-one-truth-in-the-fog.md:39) | Trace spring channels, drainage contours and water beneath clear ice. Keep the “water doesn’t lie” deduction available before thaw; update gate-light wording. |
| [SQ-MIRRORMARSH-03:27–28](/home/betty/Projects/tarrock/docs/quests/side/SQ-MIRRORMARSH-03-the-fog-wardens-rope.md:27), [50](/home/betty/Projects/tarrock/docs/quests/side/SQ-MIRRORMARSH-03-the-fog-wardens-rope.md:50) | Rope-line anchors and return routes work through frozen and thawed terrain. |
| [SQ-CONFLUENCE-01:41](/home/betty/Projects/tarrock/docs/quests/side/SQ-CONFLUENCE-01-where-the-two-rivers-actually-meet.md:41), [53–57](/home/betty/Projects/tarrock/docs/quests/side/SQ-CONFLUENCE-01-where-the-two-rivers-actually-meet.md:53) | Survey remains valid as discharge changes; record the permanent outlet and seasonally varying banks. |
| [SQ-CONFLUENCE-02:28](/home/betty/Projects/tarrock/docs/quests/side/SQ-CONFLUENCE-02-the-bridge-brokers-last-case.md:28) | Completed bridge and crossing remain valid at high runoff and every permitted tide. |
| [SQ-CONFLUENCE-03:28–36](/home/betty/Projects/tarrock/docs/quests/side/SQ-CONFLUENCE-03-the-tea-that-never-steeps-right.md:28) | Distinguish the office’s scald/frost bands from ambient winter or thaw. |
| [SQ-DIM-01:35–43](/home/betty/Projects/tarrock/docs/quests/side/SQ-DIM-01-the-stream-that-starts-in-the-dark.md:35) | Supply icy and open-water evidence of the same underground course; preserve the discovery in winter. |
| [SQ-SPIRE-01:28](/home/betty/Projects/tarrock/docs/quests/side/SQ-SPIRE-01-the-debris-reader.md:28) | Distinguish her held-debris divination from an actual weather forecast. |
| [SQ-SPIRE-02:39–46](/home/betty/Projects/tarrock/docs/quests/side/SQ-SPIRE-02-the-spotters-last-watch.md:39) | First correct warning can concern a local storm before Sun or a travelling storm afterward. |
| [SQ-HOLLOWS-01:16–20](/home/betty/Projects/tarrock/docs/quests/side/SQ-HOLLOWS-01-the-groundskeepers-empty-plot.md:16), [41–49](/home/betty/Projects/tarrock/docs/quests/side/SQ-HOLLOWS-01-the-groundskeepers-empty-plot.md:41) | Garden and Calling use frost-bloom presentation; tending remains possible in polar winter. |
| [SQ-SPREAD-01:63–71](/home/betty/Projects/tarrock/docs/quests/side/SQ-SPREAD-01-the-scattered-deck.md:63) | Moon-angle and water clues need valid alternate presentations. A changing shoreline must not swallow a collectible permanently. |

Other side quests can inherit the new environmental presentation without changing their narrative outcomes. Their staging pass should verify reachable anchors, readable props and persistent NPC availability; it need not manufacture new branches for every weather state.

**What waits on the globe prototype:** exact coordinates and adjacency, Longroad latitude, catchments and coastlines, visibility from the Cliff, Axis/Spire sightlines, globe scale and travel time, safe ice/water transitions, tidal amplitudes, climate response rates, and the final tilt/year/lunar tuning. The 28-day year and six-day redistribution are coherent starting values, not measured pacing conclusions. Form and engine remain open; both presentations continue to be documented.

**The single smallest first PR:** **noon gates and release timing**, with no regional climate conversion. Amend `world.md`, `arcana.md`, the shared time contract in `technical.md`, Waystation waits in `progression.md`, MQ18/MQ19 staging and Sunny’s later-evening fallback. Record that waiting does not award Calling work. This produces a concrete, independently reviewable contract before the broader climate rewrite.

**WHY:** Owners must establish facts before quests use them, and dependent edits belong in the same change. [README.md:35–49](/home/betty/Projects/tarrock/docs/README.md:35). The card safeguard is equally clear: environmental implementation serves the encounter’s meaning and preserves the right to finish. [arcana.md:11–22](/home/betty/Projects/tarrock/docs/design/arcana.md:11).

**OPTIONS:** **LEAN:** the independent timing PR, followed by the complete climate canon-and-ripple change; one larger canon PR containing both.

**DISAGREE:** With waiting for exact coordinates before settling these causal rules, or canonizing the prototype’s generated terrain and temperatures as final geography.

---

**ONE-LINE VERDICT:** Keep the full world model; rewrite stasis as unfinished acts, preserve card-defining sanctuaries, and make environmental history a persistent reward for staying.

**TOP 5 DIRECTOR DECISIONS**

1. Approve the unfinished-act rule, including environmental change around bounded tableaux.
2. Approve the regional identities: scorched Noonlands around a living festival, relocated fertile Bower, frozen night waters with limited springs, and cold polar approaches.
3. Approve conditional redness/eclipses and continuous lunar release; noon gates synchronize the clock, not an already orbiting Moon.
4. Approve a provisional 28-day year, six-day climate redistribution, and authored developments extending through day 40.
5. Approve permanent earned-light entry at the Mirrormarsh, with Daybreak supplying light during night and eclipses.

**TOP 3 RISKS**

1. Environmental phases quietly introduce prerequisites or erase permanent quest access.
2. Tableau exceptions expand until the climate ceases to matter.
3. Presentation combinations grow faster than review capacity; control them through shared layers and a bounded event catalogue.