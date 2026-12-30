# 25. Sound and music

Close your eyes in a forest and you still know where you are. Sound does half the work of a world, and it is the half that most small games forget. In this chapter you make wind, a bell and a small piece of music with nothing but code. Then you see how the game adds recorded music and voices, and why it stays silent until you touch it.

![A dark castle under a full moon in the rain, with a wet bridge and burning bowls of fire](images/play-storm.jpg)

**In short**

- Every browser has a sound studio inside: WebAudio. You connect small boxes with cables.
- Wind, water, fire and thunder all begin with noise. A filter decides which one it is.
- A bell is a few pure tones that die at different speeds.
- Music can be text. The game has fourteen pieces that fit in fifty lines.
- A browser allows sound only after a tap, a click or a key.
- Never cut a sound. Fade it, even if the fade takes only a tenth of a second.

**Files**

| File | What it does |
|---|---|
| [sound.js](../src/sound.js) | Wind, chimes, thunder, fire, rail and the sounds of spells |
| [score.js](../src/cast/score.js) | Fourteen written pieces and the player for them |
| [touch/answer.js](../src/touch/answer.js) | How a thing swings after you have touched it |
| `src/cast/tunes.js` | Recorded music for the lands (in the game, not in this repository) |
| `src/hearing.js` | When sound starts, and what the player chose (in the game, not in this repository) |

## Boxes and cables

WebAudio works like a table full of small devices. A source makes a sound. It runs through filters and volume knobs to the speaker.

```mermaid
flowchart LR
  N[Noise or tone] --> F[Filter: how bright]
  F --> G[Gain: how loud]
  G --> M[Master volume]
  M --> S[Speaker]
```

| Box | What it does |
|---|---|
| `OscillatorNode` | A tone. `frequency` is its height in Hertz |
| `AudioBufferSourceNode` | Plays a piece of sound that is in memory |
| `BiquadFilterNode` | Lets low tones through and holds back high ones, or the other way round |
| `GainNode` | Volume |
| `DelayNode` | The same sound a little later: an echo |

Every knob can be moved in time. `gain.setTargetAtTime(0, now, 0.09)` turns it down gently. This is the most important line in the chapter: **sound that stops at once makes a click.** Always give it a few hundredths of a second.

## When a browser allows sound

No page may make noise before the visitor has done something. This is a good rule. It means you create the sound inside the first tap, click or key press:

<!-- code: example -->
```js
let ctx, master

// Call this from a tap, a click or a key. Anywhere else the browser keeps it silent.
export function turnOn(on, loud = 0.7) {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
  }
  if (on) ctx.resume()
  // 0.09: the time in which about two thirds of the way are done. No click.
  master.gain.setTargetAtTime(on ? loud : 0, ctx.currentTime, 0.09)
  if (!on) setTimeout(() => { if (master.gain.value < 0.01) ctx.suspend() }, 460)
  return { ctx, master }
}
```

When sound is off, the example also puts the whole studio to sleep. A phone thanks you with a longer battery.

How the game behaves:

- The sound starts with the first tap after the journey has begun.
- If the player turned it off last time, it stays off. Only a real choice is saved, not the silence before the first tap.
- When the page goes into the background, everything sleeps.
- One bell button switches music and sounds. Voices have their own switch.

## Wind from nothing

Noise is a list of random numbers. Played as it is, it sounds like a broken radio. Take away the high part and it is wind. Move the filter slowly up and down and the wind has gusts.

<!-- code: example -->
```js
// One second of nothing but chance. Everything soft in nature begins with it.
export function hiss(ctx, seconds = 5) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1
  return buffer
}

export function wind(ctx, out, { tone = 410, loud = 0.2 } = {}) {
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
  source.buffer = hiss(ctx)
  source.loop = true
  filter.frequency.value = tone
  gain.gain.value = loud
  source.connect(filter).connect(gain).connect(out)
  // A very slow wave opens and closes the filter: gusts.
  const slow = ctx.createOscillator(), depth = ctx.createGain()
  slow.frequency.value = 0.127
  depth.gain.value = 153
  slow.connect(depth).connect(filter.frequency)
  source.start()
  slow.start()
  return filter
}

// A struck bell: partial tones that are no clean multiples. High ones die first.
export function bell(ctx, out, pitch = 392, loud = 0.12, when = ctx.currentTime) {
  for (const [times, part, long] of [[0.5, 0.5, 5], [1, 1, 4], [1.19, 0.6, 3], [2, 0.5, 2.2], [2.74, 0.25, 1.4], [4.07, 0.15, 0.8]]) {
    const tone = ctx.createOscillator(), gain = ctx.createGain()
    tone.frequency.value = pitch * times
    gain.gain.setValueAtTime(0, when)
    gain.gain.linearRampToValueAtTime(loud * part, when + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + long)
    tone.connect(gain).connect(out)
    tone.start(when)
    tone.stop(when + long)
  }
}
```

![Three sound pictures: wind as a long band that swells, two bell strokes that fade away, and a melody made of single notes](images/play-sounds.jpg)

Use it inside a click: `const { ctx, master } = turnOn(true); wind(ctx, master)`.

The function returns the filter, so the land can change it. The real one in [sound.js](../src/sound.js) does this when you travel:

<!-- code: src/sound.js -->
```js
      wind.frequency.setTargetAtTime(area===4?175:area===3?520:area===8?1170:area===9?222:410,ctx.currentTime,.56)
```

| Land | Filter in Hertz | You hear |
|---|---|---|
| Most lands | 410 | Mild wind |
| The Deep | 175 | A dull rumble, like under water |
| The Skysea | 520 | Open air above clouds |
| The rainy castle | 1170 | Rain and a sharp wind |
| The caldera | 222 | Heavy, hot air |

One noise and one number, and five places sound different.

### The recipe for other sounds of nature

| Sound | Noise through a filter at | Shape in time |
|---|---|---|
| Wind | 170 to 1200 Hz | Always there, swells slowly |
| Dodge, a quick swish | 2400 Hz | 0.24 seconds, fades out |
| Fire | 1350 Hz soft, and crackles from 1900 to 4700 | A new crackle every 0.07 to 0.29 seconds, by chance |
| Wheels on a rail | 510 and 1750 Hz together | One click for every 2.72 metres of track |
| Thunder | Five layers from 1850 down to 89 Hz | One after the other, up to 4.6 seconds long |

Thunder is a nice one to read. First the crack, high and short. Then the echoes from the hills, lower and longer each time:

<!-- code: src/sound.js -->
```js
    for(const [delay,freq,volume,tail] of [[.23,1850,.22,.32],[.29,310,.77,1.4],[.41,117,1.8,4.6],[.88,89,1.2,3.7],[1.43,130,.8,2.8]]){
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain(),t=ctx.currentTime+delay
      s.buffer=buffer;s.loop=true
      f.frequency.value=freq
      v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(level*volume,t+.036)
      v.gain.exponentialRampToValueAtTime(.0001,t+tail)
```

The first number is the wait. Light is faster than sound, so the thunder comes a moment after the flash. Without the 0.23 seconds the storm would be inside the room.

## A bell and other tones

A pure tone is boring because nothing in nature sounds like that. A bell has several tones at once, and they are not clean multiples of each other. The example above uses 0.5, 1, 1.19, 2, 2.74 and 4.07 times the main tone. The high ones are gone after a second, the low hum stays for five. This is why a bell first says "ting" and then "ooom".

Most sounds of the game need only one small helper:

<!-- code: src/sound.js -->
```js
  function note(pitch,when,length,gain){
    const v=ctx.createGain(),o=ctx.createOscillator(),t=ctx.currentTime+when
    o.frequency.value=pitch
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(gain,t+.06)
    v.gain.exponentialRampToValueAtTime(.00001,t+length)
    o.connect(v).connect(bus);o.start(t);o.stop(t+length)
  }
```

Up in 0.06 seconds, then down in a curve. The curve cannot end at zero, because zero cannot be reached by dividing. So it ends at a number nobody can hear.

With `note` a chime is one line:

<!-- code: src/sound.js -->
```js
    if(enabled)[392,587.33,739.99,880].forEach((f,i)=>note(f,i*.23,3,.054))
```

**Choose the tones of your sounds from one scale.** In the game every stroke of an attack is one step higher than the one before. Five stars tied one after another go up a scale. Whatever the player does, in whatever order, it sounds as if it belonged to the music.

![A ring of violet light runs over the ground under pink cherry trees, past a small stone lantern and a kettle](images/play-moon.jpg)

### Silent footsteps

The game has no footsteps. They were left out on purpose. She takes about three steps a second when she jogs, so in an hour you would hear many thousands of them. Anything you hear that often has to be perfect, or it has to go. The wind stays.

The same thought helps with voices in a fight. Never play the same cry twice in a row, and let a few seconds pass between two of them.

## Music as text

The fourteen pieces in [score.js](../src/cast/score.js) look like this:

<!-- code: src/cast/score.js -->
```js
  ['Blue Rooftops',62,major,74,'reed','16451251',
    '3--5.6-5 2---..12 3-2-1--3 2---.567 8--5-3.2 6---.5-3 2--345-2 1----...'],
```

| Part | Meaning |
|---|---|
| `62` | The home tone, as a number of the piano keyboard (MIDI). 60 is middle C, so this is D |
| `major` | Which seven tones of the twelve belong to the piece |
| `74` | Tempo in beats a minute |
| `'reed'` | The voice that plays the melody |
| `'16451251'` | One chord for each of the eight bars |
| The long line | The melody. A digit is a step of the scale, `-` holds the tone, `.` is a rest |

Steps instead of tones are the trick. Change `major` to another scale, and the same melody becomes sad or strange, and it still fits. Change `62`, and everything moves up or down.

Here is a small player of your own, with two lines. The melody is the beginning of "Blue Rooftops":

<!-- code: example -->
```js
// Digits are steps of the scale. A dash holds the note, a dot is silence.
const song = {
  root: 62, scale: [0, 2, 4, 5, 7, 9, 11], tempo: 84,
  melody: '3--5.6-5 2---..12 3-2-1--3 2---....',
  bass:   '1---5--- 5---2--- 6---3--- 5-------'
}
const pitch = (degree, octave = 0) => {
  const i = degree - 1
  const key = song.root + song.scale[i % 7] + 12 * (Math.floor(i / 7) + octave)
  return 440 * 2 ** ((key - 69) / 12)
}

export function player(ctx, out) {
  const lines = [[song.melody, 'triangle', 0, 0.12], [song.bass, 'sine', -1, 0.14]]
    .map(([text, shape, octave, loud]) => ({ text: text.replaceAll(' ', ''), shape, octave, loud }))
  const step = 30 / song.tempo
  let n = 0, time = ctx.currentTime + 0.06

  function note({ text, shape, octave, loud }) {
    const i = n % text.length, degree = Number(text[i])
    if (!degree) return
    let hold = 1
    while (text[i + hold] === '-') hold++
    const tone = ctx.createOscillator(), gain = ctx.createGain(), end = time + hold * step
    tone.type = shape
    tone.frequency.value = pitch(degree, octave)
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(loud, time + 0.03)
    gain.gain.exponentialRampToValueAtTime(loud * 0.3, end)
    gain.gain.exponentialRampToValueAtTime(0.0001, end + 0.4)
    tone.connect(gain).connect(out)
    tone.start(time)
    tone.stop(end + 0.4)
  }
  // Call it often. It writes the notes of the next half second and no more.
  return function tick() {
    if (time < ctx.currentTime - 0.1) time = ctx.currentTime + 0.03
    while (time < ctx.currentTime + 0.44) {
      lines.forEach(note)
      n++
      time += step
    }
  }
}
```

Start it with `const tick = player(ctx, master)` and call `tick()` in your game loop, or every 100 milliseconds.

Two things to understand:

**From step to Hertz.** Twelve keys on a piano double the frequency. Key 69 is the tone A with 440 Hertz. So the formula is `440 * 2 ** ((key - 69) / 12)`.

**Write ahead.** A game loop is never exactly on time. If you started each note when its moment comes, the rhythm would stumble. So `tick` looks 0.44 seconds ahead and hands the notes to the sound studio with their exact times. The studio has its own clock, and that one never stumbles. If the page was asleep, the player skips the gap instead of playing all missed notes at once.

### What the real one does in addition

- **Voices from partial tones.** `glass`, `horn` or `silk` are short lists of how strong each overtone is. `createPeriodicWave` makes a tone from them.
- **A soft echo** of 0.394 seconds for the whole orchestra. It hides how simple the tones are.
- **Low strings and a broken chord** under the melody, from the digit of the bar.
- **The second time is different.** A second voice joins, so eight bars last twice as long before you know them.
- **The land changes the piece.** The old one fades away quickly, the new one comes slowly.

A script plays all fourteen pieces with a pretend clock and checks that never more than twenty tones sound at once.

## Recorded music

The hosted game plays recorded pieces, made with an AI music tool, two for each land and one for fights. The written music plays when a recording is missing. It also belongs to the copy of the game that is one single file. So there is never silence because of a lost file.

Recordings are long. A piece of three minutes takes about 60 MB of memory once it is unpacked. So do not load it like a short sound. Let an `<audio>` element stream it, and run that through WebAudio for the volume:

<!-- code: example -->
```js
// Two players that take turns. The old one goes while the new one comes.
export function crossfade(ctx, out, make = () => new Audio()) {
  const decks = [0, 1].map(() => {
    const element = make(), gain = ctx.createGain()
    gain.gain.value = 0
    ctx.createMediaElementSource(element).connect(gain).connect(out)
    return { element, gain }
  })
  let now = 0
  return function play(path, seconds = 2.2) {
    const old = decks[now], next = decks[now = 1 - now]
    next.element.src = path
    next.element.play().catch(() => {})
    next.gain.gain.setTargetAtTime(1, ctx.currentTime, seconds / 3)
    old.gain.gain.setTargetAtTime(0, ctx.currentTime, seconds / 3)
    setTimeout(() => { if (decks[now] !== old) old.element.pause() }, seconds * 1600)
  }
}
```

Create this inside the first tap as well. Some phones only allow a player to start later if it was once started by a finger. The game even plays a moment of silence on each of its four players during that first tap, only for this reason.

| Change | How long |
|---|---|
| From one land to the next | 2.2 s |
| Into a fight | 0.7 s |
| Back from a fight | 2.6 s, and the land's piece goes on where it was |
| From one piece to the next | 4 s, they overlap |

Music that starts from the beginning after every small fight gets on your nerves in ten minutes. Remember the place.

### Who may be loud

| Moment | Music |
|---|---|
| Walking | 0.62 of full volume |
| Someone speaks | Down to about a third |
| A film is running | 0 |

This is called ducking. The music steps aside for what matters more, and comes back slowly.

## Voices and short recordings

- **One file for each person, not one for each line.** A table says where each line begins and ends. One request instead of thirty.
- **The times of the words are stored too,** in steps of 0.02 seconds. So the words appear on screen as they are spoken, and the mouth moves with them.
- **Every spoken word can be read.** Many people play without sound.
- **Text and recording belong together.** If you change a word, record the line again. People notice at once when they read one thing and hear another.
- **Fetch before it is needed, but only what is near.** The things you can touch in the lands have 58 small sounds. Each land fetches only its own.
- **Answer within half a second.** A thing that rings one second after you touched it seems to be ringing for someone else.

[touch/answer.js](../src/touch/answer.js) shows the picture side of it. This is how a lantern swings after a push:

<!-- code: src/touch/answer.js -->
```js
export const ring=(age,speed=6,hold=1.1)=>age<=0||age>hold*7?0:sin(age*speed)*exp(-age/hold)*(1-soft(age/hold/7))
```

`age` is the time since the touch. The same curve could be the volume of its sound. When eye and ear follow one curve, a thing feels real.

## Try it

1. Start the wind and move the filter with a slider from 100 to 2000. Find snow, sea and desert.
2. Change the numbers in `bell` to 1, 2, 3, 4, 5. It becomes an organ. This is the difference between clean and unclean multiples.
3. Write four bars of your own in the `song` of the small player above. Then change the scale to `[0, 2, 3, 5, 7, 8, 10]` (minor) and listen again.
4. Play any page of the game for five minutes and write down every sound you noticed. Then ask which one you would miss.

## Common mistakes

| What you hear | Why | What to do |
|---|---|---|
| Nothing at all | The studio was created before the first tap | Create it and call `resume()` inside the tap |
| A click at the start or the end | The volume jumps | Always fade, at least 0.03 seconds |
| The rhythm stumbles | Notes are started by the game loop | Write half a second ahead |
| A burst of notes when you come back | Everything that was missed is played | Skip the gap |
| It gets louder and harsh in a fight | Too many sounds add up | Quieter single sounds, a limit for each kind |
| The phone gets warm in the pocket | The sound never sleeps | `suspend()` when off or in the background |
| Music starts anew all the time | Every change begins at zero | Remember where the piece was |

**Next:** [26. Interface](26-interface.md)
