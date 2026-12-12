VERDICT: CHANGES  
SCORE: 7/10

S1 [should] [docs/quests/main/MQ18-the-path-that-lies.md:9](/home/betty/Projects/tarrock/docs/quests/main/MQ18-the-path-that-lies.md:9) The gate comment and arrival variants at lines 231/237 still equate `WS_SUN_UNBOUND` with carried Daybreak. MQ19 explicitly permits leaving after noon release but before the sundown handover, so these are different states. This contradicts A.7. Fix: check actual Trump possession for admission and light-selection variants.

S2 [should] [docs/design/world.md:414](/home/betty/Projects/tarrock/docs/design/world.md:414) Drought quests still “become resolvable” when the drought breaks, contradicting A.10 and this document’s prohibition on climate-event gates. SQ-NOONLANDS-01 already allows clearing the culvert before Sun release. Fix: remove the climate prerequisite here, in MQ19:629, and in SQ-NOONLANDS-01:70; remove that quest’s climate auto-resolution proposal at line 81.

S3 [should] [docs/design/technical.md:164](/home/betty/Projects/tarrock/docs/design/technical.md:164) The TBD reopens whether repeat Shuffles overwrite a run and whether Early may replace True. D.13 already requires one write per run ID; D.2–D.3 require the latest finished run to pass memory regardless of ending. Fix: state those rules consistently and test repeated completion and a later Early Shuffle following a True Shuffle.

S4 [should] [docs/design/world.md:717](/home/betty/Projects/tarrock/docs/design/world.md:717) Remembered roads alter wind without separating their contribution from the physical wind driving sailing in combat.md:228. That permits profile memory to change travel, contradicting D.13’s presentation-only contract. Fix: explicitly exclude remembered-road wind from sailing forces; retain implementation and visual-strength details as TBD.

S5 [should] [docs/quests/main/MQ16-already-falling.md:486](/home/betty/Projects/tarrock/docs/quests/main/MQ16-already-falling.md:486) “We’ve got weather now,” together with “FIRST REAL WEATHER,” contradicts B.1: weather already crossed the bound region. The staging TBD at line 422 incorrectly makes this correction depend on the unresolved pall-body behavior. Fix: describe the first unobstructed sky or newly released tableau; keep only the pall’s movement undecided.

S6 [should] [docs/design/art-audio.md:192](/home/betty/Projects/tarrock/docs/design/art-audio.md:192) The Veil’s mist “never drifts” selects the stationary-pall option that world.md:540 explicitly leaves unresolved. The spec’s opening instruction requires TBD where seats disagreed. Fix: remove the stationary claim or mark it TBD.

S7 [should] [docs/design/world.md:593](/home/betty/Projects/tarrock/docs/design/world.md:593) Sun-only tides are asserted, although round-six Fable Q5 requires constant tides while the Moon is bound and the other seats propose solar variation. No final ruling resolves that disagreement; marking only visibility TBD does not preserve it. Fix: mark Sun-only tidal variation itself TBD.

The main rulings and dated reversals are largely implemented, but these gate, memory, weather, and unresolved-option conflicts need correction.