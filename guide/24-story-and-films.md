# 24. Story and films

The story of this game fits in one sentence: a girl and her winged cat tie loose stars back together. This chapter is about how such a story is told while you walk through it. It covers short cards, real films and what happens when a film does not arrive. It also covers a way to publish a story chapter by chapter. It does not tell you how the story goes. Play it.

![The great blue tree of The Veil at night, with glowing threads that hang from its branches and a green light in the sky](images/play-night.jpg)

**In short**

- Tell most of it while the player walks. Stop the game only for great moments.
- A film is made for a story moment, never for an attack.
- Behind every film waits a live version of the same scene. If the film fails, nobody notices more than a cut.
- One press on "skip" asks. The second one skips.
- One line on the screen always says what is next.
- Later chapters are closed when the game is built, so a story can go live one part at a time.

**Files**

| File | What it does |
|---|---|
| [drone.js](../src/cast/drone.js) | The camera flights that also carry the live scenes |
| [door.js](../src/adventure/door.js) | A small shrine that opens in the world, without a film |
| `src/story/` | Scenes, films, chapters and the quest line (in the game, not in this repository) |

## Three ways to tell something

| Way | How long | The game | Use it for |
|---|---|---|---|
| A line or a card | 3 to 8 seconds | goes on | Most things: a thought, a hint, an answer |
| A live scene | 6 to 15 seconds | the camera is guided | Showing a place, a door that opens |
| A film | 6 to 11 seconds, the opening is longer | waits | Moments people should remember |

Begin with the card. If it works as a card, it does not need to be a film. The story of the game has many scenes and few films, and players reach the next great moment faster because of it.

What makes short texts good:

- **One thought for each line.** If a line has two, make two lines.
- **Say what the picture cannot say.** "The tree is glowing" is wasted. Everyone can see it.
- **Never say what the player feels.** Say what happens, and leave the feeling to them.
- **Give the words time.** Count about 15 letters for a second, and one second more for looking up.

## A scene is a small table

Every scene is data, like the quests in [the last chapter](23-quests-fights-and-bosses.md#quests-are-data). One entry has the name of the film if there is one, the lines with their times, and the camera flights for the live version:

<!-- code: example -->
```js
export const scenes = {
  firstStar: {
    title: 'The First Star',
    film: 'first-star.mp4',
    length: 8,
    // Seconds from the start, and what is said.
    say: [[0.6, 'There. Do you see it?'], [4.2, 'It is only loose.']],
    // The same moment with the camera of the game: from, to, looking at.
    shots: [
      { seconds: 5, from: [12, 6, 40], to: [8, 4, 32], look: [0, 9, 0] },
      { seconds: 4, from: [-6, 2, 20], to: [-4, 3, 16], look: [0, 12, 0] }
    ]
  }
}
```

Two rules are checked by a script. When the film is missing, the live version must tell the scene to its end. And every line must stay long enough to be read before the next one comes.

## Films from the game's own models

The films are short clips made with AI video tools. They start from pictures of the game itself, so the figures look like the ones you have been walking with.

```mermaid
flowchart TD
  A[Write the moment in one sentence] --> B[Pictures of the game's own models and lands]
  B --> C[A cheap draft]
  C --> D{Does it tell the sentence?}
  D -- no --> A
  D -- yes --> E[The final clip]
  E --> F[Look at every single picture, cut]
  F --> G[Sound, two sizes, first and last picture]
  G --> H[Blend into the live land]
```

What was learned on the way:

1. **One clip, one action.** "She reaches for the star" works. "She reaches for it, turns around and laughs" gives a new person halfway.
2. **Use renders of the real models as reference, not older paintings.** A painting has other proportions. The tool will mix them.
3. **Say what the figure is.** A black cat with small ears was a dog in one take. Now the text always says that it is a cat with tall, upright ears.
4. **Draft first.** Most ideas fail because of the idea, and a small draft shows that just as well.
5. **Look at every picture of the clip, one by one.** Many clips begin with the reference picture for a moment, from one frame up to 0.8 seconds. Cut it off.
6. **End on a picture the game can show.** The last picture and the first live picture should have the same place, light and direction.

Films were also tried for a great spell. It was impressive once. The second time it was in the way, because the fight had to wait. The film was taken out again and the spell got better light instead. **A film is for something that happens once.**

## Play a film safely

A video on a web page can fail in many ways: a slow line, a browser that forbids sound, a phone that saves power. So the player follows three rules:

- **Fetch the whole file first.** A film that streams may stop in the middle. One that is already here cannot.
- **Ask for it early.** The game fetches a film some time before it is needed and tries again after 20 seconds.
- **Watch the clock of the film.** If it does not move for 0.7 seconds, it counts as failed, and the live version takes over.

<!-- code: example -->
```js
// A finished clip over the game. If it does not come or stops, the live scene goes on.
export async function film(path, { patience = 700, melt = 580 } = {}) {
  const answer = await fetch(path)
  if (!answer.ok) throw Error('No film')
  const video = document.createElement('video')
  video.playsInline = true
  video.src = URL.createObjectURL(await answer.blob())
  Object.assign(video.style, {
    position: 'fixed', inset: 0, width: '100%', height: '100%', objectFit: 'contain',
    background: '#000', opacity: 0, pointerEvents: 'none', transition: `opacity ${melt}ms`
  })
  document.body.append(video)
  let last = -1, moved = 0

  return {
    begin(sound) {
      video.muted = !sound
      video.style.opacity = 1
      moved = performance.now()
      // Some browsers only play it without sound.
      video.play().catch(() => { video.muted = true; return video.play() }).catch(() => {})
    },
    // Ask with every picture of the game: 'on', 'over' or 'failed'.
    state() {
      const now = performance.now()
      if (video.ended || video.duration && video.currentTime > video.duration - 0.12) return 'over'
      if (video.currentTime !== last) { last = video.currentTime; moved = now }
      return now - moved > patience ? 'failed' : 'on'
    },
    // The last picture melts into the land that has been waiting behind it.
    end() {
      video.style.opacity = 0
      setTimeout(() => { video.pause(); URL.revokeObjectURL(video.src); video.remove() }, melt)
    }
  }
}
```

And in the game loop:

<!-- code: example -->
```js
import { film } from './film.js'

let clip = null

export async function tell(scene, sound) {
  // Eight seconds at most. Then the live version has to do.
  const late = new Promise(done => setTimeout(done, 8000, null))
  const coming = film(scene.film).catch(() => null)
  clip = await Promise.race([coming, late])
  // A film that comes too late is put away again.
  if (!clip) coming.then(tooLate => tooLate?.end())
  clip?.begin(sound)
  return clip ? 'film' : 'live'
}
export function eachPicture(goLive) {
  if (!clip) return
  const state = clip.state()
  if (state === 'on') return
  clip.end()
  clip = null
  if (state === 'failed') goLive()
}
```

`play()` may refuse when sound is on and the player has not touched the page yet. Then the example plays it silent, which is better than not at all.

### Melt, do not cut

When the clip has 0.12 seconds left, the live land behind it is already drawing. The clip fades away in 0.58 seconds while it still runs. The eye takes both for one picture. For this the camera of the game must already stand where the film ends.

The sound of a clip rises in 0.05 seconds and fades in 0.6. The music of the land is silent under a film and comes back afterwards. See [Sound and music](25-sound-and-music.md).

### The live version

When a film is missing, the land tells the scene itself. The camera flies the shots of the table, the same lines appear, the same sound plays. It is used in three cases:

- The film did not come or stopped.
- The player's device asks for reduced motion. Then the scene is a calm card for 14 seconds.
- You are still writing. Make the live version first, and you can play the whole story before a single film exists.

## Small files

| | Large | For phones |
|---|---|---|
| Size of the picture | 1920 × 1080 | 1280 × 720 |
| Quality (`crf`, smaller is better) | 25 | 26 |
| A clip of 6 to 10 seconds | 1.4 to 4 MB | 0.6 to 2 MB |

With the free tool ffmpeg, the small one is made like this:

```sh
ffmpeg -i take.mov -vf "scale=1280:720,fps=24" \
  -c:v libx264 -crf 26 -profile:v high -level 4.1 -pix_fmt yuv420p \
  -c:a aac -b:a 128k -movflags +faststart first-star-small.mp4
```

| Part | Why |
|---|---|
| `fps=24` | The usual speed of films, and fewer pictures to store |
| `-level 4.1` | Older phones cannot decode more |
| `-pix_fmt yuv420p` | Without it some browsers show nothing |
| `+faststart` | Puts the table of contents at the front, so the film can start at once |

## Skipping is a question

People skip by accident. They click fast in a fight, the fight ends, a film begins, and the next click throws it away. So no film listens to a quick click. The X key asks, a second X within a few seconds leaves, the space bar keeps watching. On a phone it is the same with two buttons.

<!-- code: example -->
```js
// The first press only asks. The second, within five seconds, ends the film.
export function skipping({ ask, end, wait = 5000, now = () => performance.now() }) {
  let asked = -Infinity
  return key => {
    if (key === 'Space') { asked = -Infinity; ask(false); return }
    if (key !== 'KeyX') return
    if (now() - asked < wait) { asked = -Infinity; end() }
    else { asked = now(); ask(true) }
  }
}
```

The parts that a film brings, such as an opened door, must happen in every case: watched, skipped or failed. Give the story its mark in the save when the film **begins**, not when it ends. Then a closed page costs nobody anything. And let people see a film again from the journal.

## One line that says what is next

A player who comes back after a week has forgotten everything. One line in the corner helps: where to go, in a few words. It is found the same way as the step of a quest. Look at the save, take the first thing that is not done.

<!-- code: example -->
```js
// The story as a list. The first step that is not done is the one she is on.
export const steps = [
  { chapter: 1, line: 'Look up at the sky', land: 0, done: save => save.sawStar },
  { chapter: 2, line: 'Travel to The Veil', land: 2, done: save => save.beenTo?.includes(2) },
  { chapter: 2, line: 'Tie the five stars', land: 2, done: save => save.tied >= 5 }
]

export function nextLine(save, here, told) {
  const step = steps.find(s => s.chapter <= told && !s.done(save))
  if (!step) return null
  return { text: step.line, showMap: step.land !== here }
}
```

The line says **where**, never **how**. "Tie the five stars" is a goal. The order of the stars is the puzzle, and it stays with the player. If they slip three times in a row, a hint comes.

About puzzles, one more rule from the game: when you take the wrong star, only the loose end falls. What is tied stays tied. Start over from zero, and a riddle turns into a chore.

![A lake on a bright day with a white castle with blue roofs on its shore, two windmills in front and mountains behind](images/land-aster.jpg)

## Publish a story in chapters

A long story is never finished on the day you want to show it. In this game all chapters are in the code, but the build is told how many may be played (this script belongs to the game and is not in this repository):

```sh
CHAPTERS=2 node src/cast/build.js
```

The builder esbuild puts the number into the code with its `define` option:

<!-- code: example -->
```js
import { build } from 'esbuild'

const told = Number(process.env.CHAPTERS) || 7
await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  outfile: 'out/app.js',
  // In the game code, CHAPTERS becomes this number.
  define: { CHAPTERS: String(told) }
})
```

In the game code, `nextLine` from above gets it as `told`. What this needs:

- **Leave the later films out of the package.** A closed chapter whose film lies on the server is not closed.
- **Every chapter where the story may stop needs last words.** "More of the story is coming" is enough, but it must be there.
- **Saves go on.** Because the step is computed, a player who waits at the end of chapter two simply finds a next line when chapter three is built.
- **No secret address or key to jump ahead.** Somebody finds it, and then it is on a forum. To test a chapter, load a save that stands before it.
- **Tell open pages.** The page asks about every four minutes whether there is a newer version and shows a small letter at the side.

## Try it

1. Take a scene you know from a film and tell it in three lines of at most eight words. Then take one line away.
2. Use `film.js` with any short clip. In the developer tools, block the file and check that your live version starts.
3. Write three steps for `next.js` and test them with an empty save, a half-finished one and a finished one.
4. Record ten seconds of your game, make both sizes with ffmpeg and compare them on a phone.

## Common mistakes

| What you see | Why | What to do |
|---|---|---|
| A black screen instead of a film | The file is still loading, or sound was refused | Fetch it before, fall back to silent, then to the live version |
| A flash at the start of a clip | The reference picture is still in it | Look at the first second picture by picture and cut |
| The figure changes during the clip | Too much happens in one clip | One action for each clip |
| A hard jump from film to game | Camera or light differ | End the film on a view the game can show, then melt |
| Players skip a film they wanted to see | A click or the attack button skips | Ask first |
| Nobody knows where to go | The goal was only said in a scene | One line that is always there |
| The story hangs after a crash | The mark is set after the film | Set it when the film begins |

**Next:** [25. Sound and music](25-sound-and-music.md)
