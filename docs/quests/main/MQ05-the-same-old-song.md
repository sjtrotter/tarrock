---
id: MQ05
title: The Same Old Song
type: main
status: script
arcana: V. The Hierophant
region: The Chantry
requires: []
fires: [WS_HIEROPHANT_UNBOUND]
---

# MQ05 — The Same Old Song

## Introduction

The player walks into the Chantry mid-toll — the same hour, the same hymn, rung without
a break since the Stall, a whole cathedral-town keyed to one endless note. There is no
gate to earn here and no monster to corner: the Hierophant sits untouchable at the heart
of the organ-colosseum, and stays untouchable for exactly as long as his harmony holds.
The quest is a lesson in that harmony. The Fool learns the hymn's meter by attending the
service that teaches it, redirects the town's choir-pipes to loosen the music, silences a
stray bell-Blank in the square to prove the sky won't fall if the song breaks — and only
then can fight, landing hits in the off-beats the sabotage opens, to strict, audio-
telegraphed timing (with visual beat markers for accessibility). There is one soft,
mechanically weightless choice along the way: whether to coax the young chorister Linnet
into a note of her own. Unbinding the Hierophant fires `WS_HIEROPHANT_UNBOUND` — the
bells fall silent for the first time in three centuries, then learn new songs, and
the Chantry's weddings stop waiting on the sacred hour, and weddings and festivals grow common across every settled region. MQ05 has no requirements and
may be played in any order in Act I; if the Fool reaches the Chantry after MQ13 (Death,
"An Ending"), the marked scenes below carry their `[If CONFESSED: …]` variants — by then
everyone in the Chantry knows what a visit from the Fool finally costs.

---

## QUEST: THE SAME OLD SONG

### EXT. THE CHANTRY: The Lychgate — THE SACRED HOUR

GAMEPLAY

The road ends at a lychgate of grey stone, and past it the Chantry rises in tiers — nave,
cloister, and above it all the great pierced drum of the organ-colosseum, every window a
throat. The bells are mid-toll as the Fool arrives, and stay mid-toll: the same swing,
the same hour, the light itself hung at one unmoving angle of afternoon. Choir sound
comes off every surface — off the flagstones, the gutters, the gravestones worn smooth —
so that the hymn seems to rise out of the town rather than be sung by it.

[If WS_SUN_UNBOUND: the sky has learned to move again, here as everywhere, and the light
no longer holds its angle of afternoon; it comes and goes over the Chantry at its own
hours. The bells take no notice. They ring the one sacred hour still, doctrine
outweighing daylight, whatever the sun says.]

**[The hymn is audible from this first step: a slow four-beat measure the whole quest is
built to teach. Accessibility mode marks each beat with a soft visual pulse at the screen
edge from here on.]**

CHORISTER LINNET — a young singer in a plain choir-shift, sheet music rolled and clutched
though she has plainly not needed to read it in her life — breaks off from a procession
that never quite arrives anywhere and crosses to the Fool, openly, hungrily curious.

**CHORISTER LINNET Random Lines** *(repeatable greeting; pick one at random)*

> A new face! Do you hear it the way I do, I wonder — the hymn, I mean. You'll not have
> heard it before. Nobody's not-heard-it-before in three hundred years but you.

> Mind the third measure, it wanders — no. No, it doesn't. It never wanders. I only
> always think it's about to.

> [If WS_SUN_UNBOUND: The sky moves now. Even over us — the sun sets and everything. The
> bells ring as if it doesn't. Imagine — a thing that's allowed to be different tomorrow.]

> [If CONFESSED: You're the one who ends things. I've heard. I find I'm less frightened
> of that than I ought to be, and I can't for the life of me tell you why.]

TRANSITION TO CUT SCENE

### CUT SCENE

**CHORISTER LINNET**
> Chorister, third row, second voice — that's me, that's the whole of me. I've sung this
> hymn every day I've been alive, which is every day there's ever been, and I love it,
> truly I do.

**THE FOOL**
> But?

**CHORISTER LINNET**
> But nothing. There's no *but*. It's perfect. It's the same perfect thing it was
> yesterday and the thousand yesterdays before.

She stops. Looks at her own rolled-up music as though it might have a different answer in
it than the one she's sung.

**CHORISTER LINNET**
> ...I should like to hear one new note before I die. Just the one. I don't even know
> what it would sound like. Isn't that a wicked thing to want.

END CUT SCENE

### CHOICE DIALOG — Linnet at the lychgate *(all questions may be exhausted)*

| The Fool | Chorister Linnet's response |
|---|---|
| Who leads the hymn? | The Hierophant, up in the colosseum, hands on the great organ. He's led it since before leading was a thing that needed doing. You can't reach him — nobody reaches the middle. |
| Why can't the song change? | Because it's *right*, and a right thing doesn't change, or so we're taught, every day, in the hymn that says so. Go around in a circle long enough and you forget it's a circle. |
| What would a new note cost? | I've truly no idea. That's the frightening part, and — [she flushes] — the lovely part. I'd give a year to find out, if years were a thing we still spent here. |
| It isn't wicked to want it. *(earnest)* | ...No? You say that so plainly. Nobody's ever said it plainly. Everyone here would tell me to pray it down. You just — let me keep it. |

**If the Fool asked "Who leads the hymn?":**

| The Fool | Chorister Linnet's response |
|---|---|
| How do I reach the middle? | You don't, is the honest answer. But you might learn the song well enough to *stop* it. That's different from reaching him. Better, maybe. Come and hear the service first — you can't break a thing you haven't learned. |

[All versions pick up here:]

Linnet tucks her music under her arm and starts toward the nave, glancing back to be sure
the Fool follows — the first time in three centuries she has led anyone anywhere.

**THE QUERENT**
> Listen to it properly, little Excuse — the whole town keyed to one note like a nail
> keyed to one board. You'll not fight your way to the middle of that. You'll have to
> learn the tune and then ruin it. Cheerful work. My favourite sort.

### INT. THE CHANTRY: The Nave, the Endless Service — THE SACRED HOUR

GAMEPLAY

Inside, the service is always in progress and never in conclusion. Rows of choristers
hold a chord that resolves and re-begins without a seam; the congregation sits in the
long patience of people who stopped waiting for the end so long ago they've forgotten
there was meant to be one. It should be oppressive. It is, instead, unbearably gentle —
which is worse.

**[This scene is the rhythm tutorial disguised as worship. The hymn's four-beat measure
is diegetic; the player learns to read it by matching a simple call-and-response — Pip
included, tail thumping the flagstones on the beat. Audio carries the meter fully; the
accessibility beat-pulse from the lychgate continues. No combat.]**

Linnet takes a place at the aisle and beckons the Fool alongside, keeping the measure
with a small motion of two fingers against her palm.

**CHORISTER LINNET**
> There — feel it? One, two, three, four, and around. The beat you can hear. What matters
> for you isn't the beat, though. It's the *space* between — the off-beat, the little gap
> where nobody's singing yet. That gap's the only unguarded moment in the whole Chantry.

**[Tutorial: match the off-beat. The player learns to input on the silent half of the
measure rather than the sung one — the exact timing the fight will demand.]**

**CHORISTER LINNET**
> Good. *Good.* You've the ear for it. Most here couldn't find the off-beat with both
> hands and a lantern — they've been on the beat so long they think the beat's the only
> place there is.

BROTHER TOLLIVER — an elder chorister, robe worn to a shine at the elbows, eyes closed,
face lifted into the chord like a man warming his hands at it — does not open his eyes,
but speaks toward the Fool with the certainty of long doctrine.

**BROTHER TOLLIVER**
> Do not let the child teach you to hear the gaps, pilgrim. The gaps are where doubt
> gets in. The hour holds because we sing the sound and not the silence. Three hundred
> years it has held. It will hold three hundred more.

He says it kindly. He believes it entirely. It is the most comforting thing anyone has
said to the Fool all day, and it is a cage with the door painted to look like a window.

**THE FOOL**
> *(to Linnet, low)* Is he happy?

**CHORISTER LINNET**
> He's *certain*. He'd tell you that's the same thing. Some verses I even believe him.

### CHOICE DIALOG — a note of Linnet's own *(first pick commits; colours the ending, changes nothing else)*

[This is the quest's one soft choice. It sets no flag and gates nothing — it only shapes
Linnet's closing song. Present it warmly; the "confirm" is Linnet's reaction, not a UI
prompt.]

| Choice | Consequence |
|---|---|
| Coax her to try one note off the hymn, here, now. | Linnet, terrified and delighted, sings a single note that isn't in the hymn — flat, wobbling, *hers*. Nothing falls. Brother Tolliver flinches as though slapped. In the aftermath, Linnet's new song is bold, unafraid, plainly the seed she planted in this moment grown up. |
| Tell her to keep the note for when the song is free. | Linnet nods, holds it in like a coin in a closed fist. In the aftermath, her first free note is more tentative, more astonished — a woman meeting her own voice for the very first time rather than the second. |

**If the Fool coaxed her:**

**CHORISTER LINNET** *(having sung it, hands over her own mouth)*
> Oh. *Oh.* The sky's still up. The bells didn't stop. I did a wrong thing and the world
> just — let me. I think I've been more frightened of that one note than of dying.

**If the Fool told her to wait:**

**CHORISTER LINNET**
> When the song's free, then. You promise me the song can be free? ...No, don't promise.
> Nobody's promised me anything in three hundred years and I'd not know where to put it.

[All versions pick up here:]

**BROTHER TOLLIVER** *(to no one, troubled, eyes still shut)*
> ...The third measure wandered. It never wanders. I must have miscounted. I have never
> once miscounted.

### EXT. THE CHANTRY: The Rooftops and Bell-Towers — THE SACRED HOUR

GAMEPLAY

Above the nave, the town's music is fed by choir-pipes — great copper throats mounted
along the ridge-lines and the bell-towers, each piping one held voice into the endless
hymn. Three of them can be reached and turned: redirect a pipe and its voice bends out of
true, thinning the harmony that keeps the middle untouchable.

**[Traversal + light-stealth loop, repeated three times. Each choir-pipe is guarded by a
bell-Blank — a faceless card-soldier shaped like a bell-ringer, a cracked handbell for a
head — that rings the alarm and re-locks the pipe if the Fool is caught on the beat. The
window to act is the off-beat taught in the nave. Pip's Harry command can pull a bell-
Blank's attention onto the beat so the Fool works the pipe on the gap.]**

**THE QUERENT** *(first pipe)*
> There's the shape of it. Turn the pipe on the gap, not the note — same as the child
> told you. Get greedy and clang about on the beat, and that bell-headed fellow rings the
> whole town down on you. Patience, little Excuse. The song's teaching you its own weak
> spot; rude not to listen.

As each pipe turns, its held voice sours a half-step, and — very faintly, town-wide — the
perfect hymn develops a wobble it has not had in three centuries. Somewhere below, a
chorister falters and recovers.

**THE QUERENT** *(third pipe turned)*
> Three down. Hear that? The whole town's a hair off true now and hasn't the first idea
> why. That wobble is every door you're about to walk through. Go and prove it in the
> square before you climb to the middle — no sense learning to swim in the deep end.

### EXT. THE CHANTRY: The Town Square — THE SACRED HOUR

GAMEPLAY

The square sits under the shadow of the colosseum drum. With the harmony loosened, one
bell-Blank has come unmoored from the hymn entirely — its cracked handbell tolling a
half-beat behind everything else, staggering in slow circles, ringing an alarm nobody
answers because the note is *wrong* and the town has no word for wrong. Passers-by drift
around it, uneasy, unable to name what troubles them.

Linnet arrives at the square's edge, drawn by the off-note like everyone else, but unlike
everyone else knowing exactly what it is.

**CHORISTER LINNET**
> That's — that shouldn't be possible. A bell out of true, ringing on and on and nothing
> struck down for it. Go on. *Please.* Silence it. I have to see it silenced and the sky
> stay up. I have to see it with my own eyes or I'll never believe the middle can break.

**[Set-piece fight: one bell-Blank, silenced by striking on the off-beats it now rings
in. Audio telegraphs its every swing; the accessibility beat-pulse marks each. This is
the fight's mechanics rehearsed at single-enemy scale — the proof, to the player and to
Linnet both, that the harmony breaks without catastrophe.]**

The Fool lands the silencing blow. The bell-Blank does not shatter dramatically — it
simply stops, sits down in the square like a marionette with its strings gone slack, and
its cracked handbell rolls away ringing nothing at all.

The town holds its breath. The sky stays up. The other bells toll on, untroubled, over a
square that has just watched a piece of its eternal music be switched off — and survived
it.

**CHORISTER LINNET** *(barely a whisper, radiant)*
> Nothing ended. Something *stopped*, and nothing ended. Those aren't the same. Nobody
> ever told me those weren't the same.

**THE FOOL**
> Now you tell everyone else.

**CHORISTER LINNET**
> ...I might. When the song's free, I might tell the whole square. Go up, then. Go and
> stop the biggest bell of the lot.

### INT. THE CHANTRY: The Organ-Colosseum — THE SACRED HOUR

GAMEPLAY

The doors of the colosseum stand open — they have never once been shut, because no one
who understood the hymn ever thought to try to enter and end it. Inside is a great round
of tiered stone seating with no audience, ringing a floor of inlaid staves, and at the
centre, raised on the console of an organ grown into the very walls, THE HIEROPHANT — mitre,
worn cope, both hands laid on the manuals — conducts the eternal hymn without looking up,
because in three hundred years nothing has ever arrived worth looking up for.

He is untouchable. The player can walk the whole ring and find no opening; every strike
slides off the held harmony like rain off a roof.

**[No damage is possible while the harmony holds — established, not merely stated: the
first attempts visibly deflect. The three redirected town-pipes now sour the chord enough
that off-beat windows begin to open in his guard.]**

CUT SCENE

The Hierophant lifts his head at last — the way a shepherd counts a flock and finds the
number wrong by one.

**THE HIEROPHANT**
> A newcomer. On the staves themselves. You have walked into the middle of the Rite,
> child, which cannot be done, and so you have not done it. Stand in the seats. Be sung
> to. That is what the middle is *for*.

**THE FOOL**
> The song's already wobbling. Did you hear?

**THE HIEROPHANT**
> The song does not wobble. *(a fraction too quickly)* The song is the one thing that has
> never wobbled. You are new, and the new mishear — that is not a sin, it is merely a
> lack, and the hour is patient with lacks. Come. Let it correct you.

He speaks with the practiced patience of a man who has corrected ten thousand novices and
never once feared one — over the smallest flicker of something that is not patience at
all, gone before it can be named.

[If CONFESSED: he holds the Fool's gaze a beat longer, and the flicker does not go.]

> [If CONFESSED: They say what you are, now. Out past my walls. The card that finishes
> things. So I know what your *new note* is the beginning of — I have had it explained to
> me, between verses, by frightened people. And still you stand on the staves. And still
> I must sing you back into the seats. What else is an hour to do but hold?]

END CUT SCENE

### THE FIGHT — the Rite

**[The organ-colosseum boss, per `arcana.md` §V. Structure:**

- **He is untouchable while the harmony holds.** The three redirected town-pipes have
  opened recurring off-beat windows in his guard; damage lands ONLY in those gaps, never
  on the beat, and only ever on the office, never on the man beneath it (`arcana.md`
  design rule 4).
- **His attacks arrive in strict meter** — organ-stabs, bell-Blank summons, a sweeping
  chord that crosses the whole floor — every one telegraphed *by the audio itself*, on
  the beat, readable to anyone listening. Accessibility mode marks each beat and each
  incoming strike with a visual pulse.
- **Silence the bell-Blanks** he calls up onto the staves — they ring the beat back into
  true and re-close his windows if left alone; silence them (off-beat strikes, as
  rehearsed in the square) to keep the gaps open.
- **The finisher is the last pipe.** The organ's own great voice — the master pipe the
  Hierophant plays through, at the colosseum's heart — is the fourth and final one, reachable
  only mid-fight once his guard is broken. Redirecting it is the killing sabotage; see the
  climax cut scene.]**

**THE HIEROPHANT Random Lines** *(mid-fight patter, on the beat, over the hymn)*

> Back to the seats. Back to the seats. It is not a punishment, child, it is a *place*
> for you — everyone has a place, that is the whole comfort of the hour.

> You strike in the gaps. Who taught you the gaps? There are no gaps. There is only the
> measure and the measure and the measure.

> [If CONFESSED, between verses, quieter: You think you bring mercy. I have been told the
> sum of it now. Every note you free ends one more thing that need not have ended. Sing
> with me and nothing ends. Is that so cruel a bargain? Is it?]

As the Fool holds the off-beats and silences the bell-Blanks, the Hierophant's playing
grows harder, faster, the patience thinning:

**THE HIEROPHANT**
> Stop. *Stop.* You are unpicking three hundred years with a — with a *tune-deaf child's*
> trick, you cannot, the hour is not *yours* to— 

He hears himself. The doctrine cracks for one bar and the fear underneath it stands plain
in his voice for the first time in three centuries:

**THE HIEROPHANT**
> ...What if the child is right. What if there was always a gap. What if I have been
> singing over the gap so long because I could not bear to hear what was in it.

[If CONFESSED: he does not catch himself this time.]

> [If CONFESSED: And what is in it is the end of everything, and you are walking toward
> it *singing*, and the worst of it — the very worst — is that I am not certain any more
> that you are wrong to.]

### CUT SCENE — the hymn breaks

The Fool reaches the master pipe at the colosseum's heart and turns it on the final off-
beat. The great voice bends, cracks, gutters — and the whole hymn, town-wide, three
centuries deep, breaks off mid-note.

Silence.

Not a pause. Not a held rest waiting to resolve. *Silence* — genuine, total, the first
the Chantry has known since the Stall. Somewhere far below, a congregation that has not
heard silence in three hundred years makes a sound like a whole town flinching.

The Hierophant's hands lift off the manuals as though the keys have gone cold. He looks
at the office around him — the mitre, the cope, the endless certainty — and it splits, top
to bottom, with a sound exactly like an organ pipe rupturing: a long tearing overtone and
then nothing.

**THE HIEROPHANT**
> There is a gap. There was always a gap. And in the gap there is—

He draws a breath to name it. And the breath brings up a name that is not doctrine's — a
name surfacing mid-inhale, the way a drowning man's head breaks water:

**THE HIEROPHANT**
> ...*Bede.*

He says it as if he has caught it before it could get away again. He tries it a second
time, gentler, to be sure it holds.

**BEDE**
> Bede. That's — that was mine. Before the hour. Before I was a *when* instead of a
> *who*. I had a name and I set it down to carry the office and I never — nobody told me
> I could pick it back up.

He steps down off the console a smaller man than sat at it — not beaten, not fallen,
simply *unburdened*, the mitre gone crooked and no longer minded. He looks at the Fool
without a scrap of doctrine in his face, humbled and, underneath it, appallingly relieved.

**BEDE**
> [If CONFESSED: I know what you are. I sang against it as long as I had a song. And now
> that it's quiet enough to think, I find I'm not afraid of the ending. I'm afraid of how
> *tired* I've been. Three hundred years of holding one note. Let someone else hold it.
> Or let it fall. Either. Either is a mercy I forgot the shape of.]
>
> First new note in three hundred years, and it turns out to be a *name*. Mine. You gave
> an old shepherd back the one thing his own hour took off him. That's — that is a better
> sermon than I ever preached.

He lifts a card from the folds of the cope — no flourish, no rite, just a man handing over
what is finally, simply, his to give.

**BEDE**
> Trump V. Rite, if anyone writes it down kindly. Blessings, and a circle nothing unwelcome
> may cross, and one litany for when your last petal's spent. Take it. A rite's only ever
> been a kindness people forgot to stop performing. Perform it better than I did.

**[The Fool receives Trump V (Rite). Its Present, Past, and Future effects slot into the
Pocket Spread per `arcana.md` §V.]**

END CUT SCENE

### INT./EXT. THE CHANTRY: The Town — THE FIRST NEW HOUR

GAMEPLAY

The Fool comes down out of the colosseum into a town that does not know what to do with
silence, and is finding out. For a long moment the bells hang still. Then — tentatively,
badly, gloriously — a bell-ringer's mate up in the tower tries a peal that is *not the
old one*: three notes, a fumble, a laugh, and three notes again. The town flinches at it,
and then, one by one, leans toward it.

[If WS_SUN_UNBOUND: and for the first time the bells may follow the sky instead of the
hymn — the days have turned over the Chantry ever since the Sun let go, and only now is
the town allowed to ring them.]

Whatever the light is doing, the bells no longer hold the hour. The hour is over. Every
hour after this one will be a different hour.

Linnet stands in the middle of the square where the bell-Blank fell, sheet music unrolled
and — for the first time in her life — being written *on* rather than read from.

CUT SCENE

**CHORISTER LINNET**
> Listen to us. We're *terrible*. Nobody's ever been terrible here before — you have to be
> allowed to change to be allowed to be terrible, and we were never allowed either. It's
> the best sound I've ever heard.

**If the Fool coaxed her in the nave:**

She sings — out loud, unafraid, the note she stole in the nave grown into a whole phrase
of her own, wobbling and bright and entirely unlike the hymn.

**CHORISTER LINNET**
> I've had that one saved up since you let me keep it. Turns out it had friends.

**If the Fool told her to wait:**

She sings — one note, then stops, astonished at it, then one more, feeling for each like
stepping-stones across a river she's never been allowed near.

**CHORISTER LINNET**
> It's mine. I don't even know if it's *good*. I've never once got to make a thing that
> might not be good. Oh, it's frightening. Keep me company while I'm frightened?

[All versions pick up here:]

**THE FOOL** *(choice)*

| The Fool | Chorister Linnet's response |
|---|---|
| It's a beautiful note. | It's a *wrong* note, is what it is, and it's *mine*, and those turn out to be the same wonderful thing. |
| Now teach the whole square. | [If CONFESSED: ...I will. I truly will. Give me a hundred years. We've got them again now — that's the joke, isn't it. We've got them back the same day we found out they'll run out.] [If NOT CONFESSED: ...I will. I truly will. Give me a hundred years. We've got them again now, haven't we? Years with something *in* them.] |
| Sing it badly forever. *(foolish)* | *(laughs)* Badly forever! Put it on the bells! That's the first hymn I'd actually choose. |

END CUT SCENE

### CUT SCENE — Brother Tolliver, the one it wasn't good for

Away from the square, in the emptied nave, BROTHER TOLLIVER stands where the choir used to
hold its chord, hands lifted to warm at a fire that has gone out. The new peal reaches him
faintly through the stone, and he cannot make his face do anything with it.

**BROTHER TOLLIVER**
> I knew the hour. Do you understand me — I *knew* it. When to rise, when to kneel, when
> to hope and when to let hoping be. Sixty years and then three hundred more, and every
> one of them I knew exactly where I was in the song.

He listens to the fumbling new peal. It is joyful. It is not his.

**BROTHER TOLLIVER**
> Listen to that. Flat as a dropped plate, and off the beat besides. Sixty years I'd have
> had a novice scrubbing the crypt for that. *(a small, helpless, wet laugh)* And now it's
> the sound of everyone being happy, and me being wrong to mind. There's a joke in there.
> I was never any good at the jokes.

He wipes his face with the back of a robed wrist, and the certainty does not come back.

**BROTHER TOLLIVER**
> And now there's a new song, and everyone's so *pleased*, and I don't know when to kneel
> any more. What do I pray *by*, if the hour won't tell me? How does a man keep faith with
> a clock that's allowed to be wrong?

[If CONFESSED, his grief shifts register — no longer the loss of routine alone:]

> [If CONFESSED: And they tell me it's all ending, besides — the whole Reading, the whole
> world, when your Fool's done turning cards. So it isn't only my hour that's over. It's
> *the* hour. The last one. I built a life on a thing that would hold forever, and it
> turns out forever was the lie and the ending was the mercy, and I'm too old to learn to
> be glad of it. I'll try. Gods turn my card, I'll try. But not today.]

He does not curse the Fool. He is not owed a resolution and does not get one. He simply
lifts his hands again to the cold air where the chord used to be, and holds them there.

END CUT SCENE

### EXT. THE CHANTRY: The Square — THE NEW HOUR (idle, post-unbinding)

GAMEPLAY

**[The Fool may leave whenever ready. The town is now audibly learning: false starts,
laughter, a wedding party assembling that has plainly waited a very long time to assemble.
The quest is complete on receiving Trump V; this space is the aftermath the player walks
out through. MQ05 ends here.]**

### BARKS — the Chantry *(pre-unbinding, the endless hour)*

**Chantry Congregant Random Lines**

> We're very blessed, you know. Same blessing, every hour, so we must be. It would be
> ungrateful to want a different one.

> My daughter was to be married at the sacred hour. We're still waiting on the hour. She's
> waited so long she's stopped being sure it's the wedding she wants, or only the waiting.

> [If WS_SUN_UNBOUND: The sun sets now, even here. Sets and comes back different. I don't
> look. The bells say it's the sacred hour, and I'm told that's a mercy, and I believe
> it, mostly.]

**Chorister Random Lines**

> On the beat, always on the beat. Off the beat is where the mistakes live, and we don't
> keep mistakes here.

> [If READING_ORDER: the Bower woke before us: Down the road they say the wheat gets cut,
> now, properly cut, and stays cut. Fancy that — a thing you finish. We've never once
> finished the hymn. That's the point of the hymn.]

**Bell-Ringer's-Mate Random Lines** *(the Chantry Calling)*

> Ring the changes on the cue, same changes, same cue. My hands know it better than my
> own name. Truth be told my hands know it *instead* of my own name.

### BARKS — the Chantry *(post-unbinding, the new hour)*

**Chantry Congregant Random Lines**

> The bells rang something *new* at first bell. Well — at *a* bell. Well — we'll have to
> learn to count the bells again, won't we. Fancy needing to count them.

> A wedding! An actual wedding, at an hour of their own choosing! I cried. I didn't know
> I still could. I'd got out of the habit.

> [If CONFESSED: New songs, and the end of songs, both at once. I ring the new peal and I
> think — how many more times, then. Doesn't stop me ringing it. Might be why I ring it.]

**Bell-Ringer's-Mate Random Lines** *(post-MQ05: learning new peals)*

> New peal today. Got it wrong four times and right once and I'll take that trade every
> hour there is. My hands hate it. The rest of me's never been happier.

> Old rhythm's still in these hands if I want it. Turns out I mostly don't. Turns out.

**THE QUERENT Random Lines** *(idle, the Chantry)*

> Hear that? That's a town learning to be bad at something. Sweetest sound on the Spread,
> a fresh mistake. Took them three hundred years to earn the right to it.

> You'll have this tune stuck in your head for the rest of the game, little Excuse. Sorry
> about that. I don't write the hymns — I only ever have to sit through them.

> One shepherd, one name, back where it belongs. On to the next stuck card. There's always
> a next card. There's always one more.

---

## World-state changes

| Trigger | Flag(s) | Player-visible result |
|---|---|---|
| Hierophant unbound (harmony broken + unbinding cut scene) | `WS_HIEROPHANT_UNBOUND` | The bells fall silent for the first time since the Stall, then begin ringing *new* songs (badly, joyfully); the bells' fixed hour ends and the town keeps the clock's hours again (the light was always the sky's: the Chantry has no pall); weddings and festivals resume as ambient events in every settled region. The Fool receives Trump V (Rite). |
| Soft choice: coax Linnet to sing off-hymn in the nave | none — NPC-level only | Linnet's aftermath song is bold and grown-in; Brother Tolliver's nave discomfort is seeded a beat earlier. Sets no flag; read only by this quest's own closing scene. |
| Soft choice: tell Linnet to save the note | none — NPC-level only | Linnet's aftermath song is tentative and astonished — first voice rather than second. Sets no flag; read only by this quest's own closing scene. |

## Consistency references

- `arcana.md` §V. The Hierophant — organ-colosseum encounter; untouchable while the
  harmony holds; sabotage choir-pipes, silence bell-Blanks, land hits in the off-beat;
  attacks in strict meter with audio telegraph and accessibility visual beat markers;
  Trump V — Rite (Past/Present/Future effects, reversed *dogma* burden); unbinding =
  "the bells learn new songs."
- `world.md` §Regions, the Chantry — cathedral-town, the same hour/same hymn since the
  Stall, doctrine-as-weather, choir acoustics off every surface; its tableau is **TBD**
  (see Open questions). §What the Stall holds — Two holds (Bede, Linnet, Tolliver and the
  congregation are persons under the life hold), Loops (who in the Chantry is looped waits
  on its tableau). §Time (held hours, palls, the sky query) — the Chantry has no pall: its
  held afternoon is the sky's held hour, which `WS_SUN_UNBOUND` lets turn whatever the
  bells do; `WS_HIEROPHANT_UNBOUND` frees the bells, never the light.
- `world.md` §World-state matrix (`WS_HIEROPHANT_UNBOUND`) — exact aftermath (bells fall
  silent, then ring new songs; the Chantry's weddings stop waiting on the sacred hour; weddings and festivals grow common in every settled region). The
  matrix's Verbs of life note keeps **TBD** whether a worldwide verb reaches the unlooped
  people of a region whose own office is still bound; this quest states only the row.
- `combat.md` §Ordinary people (no harm) and §Enemies: the Blanks — the bell-Blanks are not
  persons, so silencing them is no breach; `arcana.md` design rule 4 — in the Rite every
  landed blow falls on the office, never on Bede.
- `characters.md` §V. The Hierophant — Bede; "genuine comfort to his flock" turned sermon-
  worn; practiced patience with novices over a flicker of real fear the novice is right.
- `characters.md` §Regional named NPCs — The Chantry — Chorister Linnet (hopes for a new
  note; MQ05), Brother Tolliver (built his faith on the certain hour; mourns; MQ05).
  Sister Perpetua Vane, Rennick Coombe, and Wren & Sorrel Tamsin are the Chantry side-
  quest NPCs and are deliberately left to their own quests here.
- `narrative.md` §Themes (1 endings-as-mercy, 2 offices-eat-people/name-return, 3 freedom-
  isn't-wanted via Tolliver, 4 the Fool-is-nobody), §Act structure (Act I joy, Act II
  `CONFESSED`), §Dialogue style guide (Fool ≤ 12 words with an earnest/foolish option;
  bound Arcana never couple "I" with a personal name; one Querent wink per quest;
  melancholy rule; card-language; Time words — MQ05 may play while the Sun is bound, so
  the Chantry counts by bells and verses and no spoken line names a part of the day by its
  light).
- `npc-system.md` §Bark layers — pre/post-unbinding world-state barks (layer 3), `ACT_II`/
  `CONFESSED` pool (layer 4), a `READING_ORDER` sequence bark (layer 2).
- `callings.md` — Bell-ringer's mate ("ring the changes on cue"; post-MQ05 "learn *new*
  peals") seeded in the bark pools.
- `SQ-CHANTRY-01/02/03` — the flat note, the bell-ringer's mate who can't learn new songs,
  and the wedding that waits; MQ05 leaves each its own NPC and does not pre-empt them, and
  the weddings aftermath is the shared world-state those side quests read.
- `quests/TEMPLATE.md` — script format followed throughout.

## Open questions

- Should Brother Tolliver be introduced earlier in the approach (as a counterpoint to
  Linnet's hope) rather than appearing only at the mourning beat — affects pacing and
  whether he needs his own approach-step scene. *(Carried forward unresolved. Provisional
  staging in this draft: he is given one early appearance in the nave service as a
  doctrinal counterweight AND the full mourning cut scene; if canon prefers him held to
  the mourning beat only, cut the nave appearance. Flagged rather than decided.)*
- Does the "new song" the town learns in the aftermath need to be an actual composed motif
  reused elsewhere (audio callback shared with SQ-CHANTRY-01's flat note and SQ-CHANTRY-02's
  new peal), or is it left undefined at outline stage? *(Carried forward unresolved; this
  script keeps the new song deliberately unnamed so the audio decision stays open.)*
- **New (scripting delta):** beat 4 stages "three choir-pipes across the town's rooftops
  and bell towers" and beat 9 stages "the final choir-pipe redirected: the hymn breaks
  mid-note." This script reads those as three *town* pipes (redirected in the approach) plus
  the organ's own **master pipe** at the colosseum's heart as the fourth-and-final,
  redirected mid-fight as the killing sabotage. If canon intends exactly three pipes total
  — with the third held back for the fight rather than a distinct organ pipe — the
  colosseum finisher should be re-labelled the third town pipe and the approach reduced to
  two. Flagged for the arcana.md owner.
- **New (scripting delta):** the Chantry's scenes are time-stamped "THE SACRED HOUR"
  (pre-unbinding) / "THE NEW HOUR" (post) rather than DAY/NIGHT, because the region's fixed
  single hour is its defining stasis. Confirm this state-dependent slug convention is
  acceptable for a region whose whole premise is that time does not advance.
  *(2026-11-23: the held hour these slugs name is the bells' and the hymn's. The light is
  the sky's — the Chantry has no pall (`world.md` §Time) — so after `WS_SUN_UNBOUND` it
  turns over the Chantry while the bells still ring the one hour.)*
- **The Chantry's tableau is TBD** (`world.md` §Regions, the Chantry). This script stages
  the Hierophant at the organ, the endless service and the bells' one hour as held. Who is
  looped (in or bound up with the act) waits on `world.md` (§What the Stall holds, Loops):
  the choristers holding the chord, the congregation, the bell-ringers. Linnet breaks off
  from the procession to greet the Fool and leads the Fool to the nave; if the choristers
  are looped, how she steps out of the act is settled with the tableau.
