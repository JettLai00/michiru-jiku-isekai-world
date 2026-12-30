# 27. Saves, friends and AI people

This chapter is about everything that happens outside your own screen: progress that is still there tomorrow, other players who walk beside you, and people in the game who answer in their own words. The game runs on ISEKAI ZERO Apps, a platform that brings accounts, storage, rooms and AI models. The calls differ from platform to platform. The thinking behind them does not.

![A town at dusk with many warm lanterns between wooden houses and a round tower](images/land-village.jpg)

**In short**

- "I could not read the save" is not "there is no save". Mixing up these two destroys journeys.
- One place in the code writes, a moment after the last change, and only if nobody else has written since.
- Other players are shown a third of a second in the past. That is why they glide.
- The server decides what belongs to everyone. Your page decides what only concerns you.
- An AI person needs a short, clear role, short answers, and something to say when the model does not answer.
- Everything works alone and without a connection. Together is an extra.

**Files**

| File | What it does |
|---|---|
| [network.js](../src/adventure/network.js) | Which lands are connected, the same for everyone |
| [wild.js](../src/adventure/wild.js) | Foxes and hares that every page moves by itself, because nothing depends on them |
| `src/diary.js` | The save (in the game, not in this repository) |
| `src/together/` | Rooms, other players, chat and friends (in the game, not in this repository) |
| `src/people/` | The fourteen people and their talks (in the game, not in this repository) |
| `backend/` | The part that runs on the server (in the game, not in this repository) |

## What belongs to the platform

These are the most important calls the game uses from the ISEKAI ZERO Apps SDK. An SDK is a set of ready functions that a platform gives you.

| Call | What the game uses it for |
|---|---|
| `isekai.saves.all`, `isekai.saves.get`, `isekai.saves.set` | Reading and writing the journey |
| `isekai.player.get`, `isekai.player.signIn` | Who is playing, and signing in |
| `isekai.rooms.join`, then `send` and `leave` on the room | Playing together |
| `isekai.server.call` | Asking the game's own code on the server |
| `isekai.app.exit` | Leaving the game |

**These calls belong to the platform, not to this game, and they can change.** The official [SDK page of ISEKAI ZERO](https://www.isekaizero.ai/apps/sdk) is the reference; the older [Apps Guide](https://docs.isekaizero.ai/books/creators-guides/page/apps-guide) now leads there. Look up names, limits and rules there before you build on them. How to get a world onto the platform is in [chapter 28](28-test-and-release.md#put-your-world-on-isekai-zero). The examples in this chapter are written so that you can put any storage or any connection behind them.

## A save that is never lost

The journey is one record under one name: where she is, what she found, what she chose. It is small, so it is always written as a whole.

### The most dangerous line

This looks harmless:

<!-- code: example -->
```js
// Wrong: a failed read looks like a new player.
async function openWrong(store) {
  let journey = await store.get('journey').catch(() => null)
  journey ??= { lands: [], stars: 0 }
  await store.set('journey', journey)
}
```

The line is bad for a second. `get` fails, `catch` makes `null` of it, the code believes in a new player and writes an empty journey over weeks of play. So the first rule is: **after a failed read, nothing may be written.**

Here is a small, complete save with this and three more rules:

<!-- code: example -->
```js
// One journey, one record, one writer. store: get(key) and set(key, value, {ifSame}).
export function journal(store, key, blank) {
  let state = null, stored = null, timer = 0, busy = false, again = false, status = 'loading'
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

  async function open() {
    try {
      stored = await store.get(key) ?? null
      state = structuredClone(stored ?? blank)
      status = 'ready'
    } catch {
      // Not read is not the same as empty. Nothing may be written now.
      state = structuredClone(blank)
      status = 'closed'
    }
    return status === 'ready'
  }
  async function write() {
    clearTimeout(timer)
    if (status === 'closed' || status === 'loading' || status === 'conflict') return
    if (busy) { again = true; return }
    if (same(state, stored)) return
    busy = true
    const sent = structuredClone(state)
    try {
      // Only if nobody else has written since: another tab, another device.
      if (await store.set(key, sent, { ifSame: stored }) === false) status = 'conflict'
      else { stored = sent; status = 'ready' }
    } catch {
      status = 'waiting'
      timer = setTimeout(write, 5000)
    }
    busy = false
    if (again) { again = false; await write() }
  }
  return {
    open, write,
    get data() { return state },
    get status() { return status },
    // Many small changes in a row become one save.
    change(edit, pause = 2000) {
      edit(state)
      clearTimeout(timer)
      timer = setTimeout(write, pause)
    }
  }
}
```

| Rule | Where | What it prevents |
|---|---|---|
| No writing before a good read | `status` is `closed` or `loading` | An empty save over a full one |
| One writer | `busy` and `again` | Two saves that overtake each other |
| Only if it is still the same | `ifSame` | Two open tabs that delete each other's progress |
| Wait a moment | `change` | A hundred saves while someone picks up a hundred things |

`ifSame` is a feature of the storage: "write this, but only if what is there is still what I read". If the answer is `false`, somebody else has written, usually the same player on their phone. Then the game stops writing and offers to load the newer journey. It never guesses.

```mermaid
flowchart TD
  A[Open] --> B{Could it be read?}
  B -- no --> C[Play without saving, say so, try again later]
  B -- yes, empty --> D[A new journey]
  B -- yes, full --> E[Go on where she was]
  D --> F[Change]
  E --> F
  F --> G[Wait for a pause]
  G --> H{Still what I read?}
  H -- yes --> I[Saved]
  H -- no --> J[Ask which journey counts]
  I --> F
```

### When it saves

- When she stops walking, or after about ten seconds of travel.
- At once for things that matter: a found star, a finished quest, a new land.
- When the page goes into the background. On a phone this may be the last moment you get.

If the line is gone, it tries again after 2 seconds, then 4, then 8, and from then on about every 15. After other faults the waits grow up to a minute. Add a little chance to each wait. Otherwise all players come back in the same second after a short failure, and the server falls again.

There is a trap here. A save can arrive while its answer gets lost. Then the next try finds "somebody else has written", but that somebody was you. So the game remembers what it has sent and recognises its own save.

### A save that grows old

People come back after months with a save from an old version.

- Put a `version` into it.
- Check every field when you read it. A missing or strange one gets a sensible value, and the rest stays.
- Never rename the names of things, quests or lands inside the save. Only their visible words may change.
- If you want everyone to start again, use a new name for the record and leave the old one where it is. You may need it.

### Guests

Many people want to look before they sign in. They play as guests, and the platform keeps their save for this browser. When they sign in later, there can be two journeys: the one of the guest and an older one of the account. The game shows both with a few facts, such as lands and stars, and asks which one goes on. Until the answer is there, it keeps both safe. An account without a journey simply takes over the one of the guest.

## Playing together

### Rooms

A room is a place on the server where a few pages meet. What one page sends, the others get. In the game every land has its own rooms, a boss fight has a small one for up to four, and a group of friends can stay together.

A room can only handle a certain number of messages a second. Find out this number for your platform and stay well below it. When a land gets full, the game splits it into several rooms. Each page listens to all of them and sends to one.

### Send little

A page does not send every picture. It sends where she is and what she does, a few times a second, and only when something has changed:

| People in the land | One message every |
|---|---|
| Alone | 2.5 s at most |
| Fewer than 13 | 0.2 s |
| Fewer than 26 | 0.3 s |
| More | 0.4 s and slower |

One message is five numbers: x, z, height, direction and one number for walking, running, flying or being in the air. Everything else, such as moving legs or swinging hair, is computed by the page that shows it.

### Show the past

Five places a second would make a jumping figure. The trick is to show others a little late. Then the next place is already known, and you can glide between two of them.

![Three lines over time: the real way as dots, the messages as steps, and a smooth line that follows a third of a second later](images/play-glide.jpg)

<!-- code: example -->
```js
// Shows another traveller a third of a second in the past, between two known steps.
export function glide(late = 0.34) {
  const steps = []
  return {
    hear(time, x, z) {
      const last = steps.at(-1)
      // A long way at once is an arrival, not a run through the hills.
      if (last && Math.hypot(x - last.x, z - last.z) > 30) steps.length = 0
      // Whoever stood still for a while starts to walk now, not back then.
      else if (last && time - last.time > 0.9) steps.push({ ...last, time: time - 0.24 })
      steps.push({ time, x, z })
      if (steps.length > 16) steps.shift()
    },
    at(now) {
      const t = now - late
      while (steps.length > 2 && steps[1].time <= t) steps.shift()
      const [a, b] = steps
      if (!a) return null
      if (!b) return { x: a.x, z: a.z }
      const share = Math.min(1, Math.max(0, (t - a.time) / (b.time - a.time)))
      return { x: a.x + (b.x - a.x) * share, z: a.z + (b.z - a.z) * share }
    }
  }
}
```

Call `hear` for each message and `at` for each picture, both with the same clock in seconds. The third of a second is longer than the pause between two messages plus the usual delay of the line. In a full land, where messages are rare, the game waits up to 2.8 seconds. Nobody notices, because nobody can compare.

The direction needs one more thought. From 350 degrees to 10 degrees it is 20 degrees, not 340. Always turn the short way.

In a fight a third of a second matters. That is why a dodge is judged by what the player saw, not by the late picture of the others. See [who decides](23-quests-fights-and-bosses.md#who-decides).

### What the server decides

A page runs on somebody else's computer. Its owner can change it. So the rule is simple: **never trust a page with something that concerns others.**

| Who | Decides |
|---|---|
| The server | Who is in which room, the life of shared creatures and bosses, the next move of a boss, what may be said in the chat, everything about accounts |
| Your page | Your steps, your picture, your settings |

The server also checks everything that comes in: Is it a number? Is it in a possible range? Does it come too often? If not, it is dropped without a fuss.

Ask of every new idea: what happens if somebody cheats here? In a game where nobody can trade or take anything from others, little depends on it. As soon as you add trade or a list of the best, a lot does. Think about this before you invent such a thing.

### Alone is normal

- Without a connection the game goes on. Creatures and bosses then follow the same rules on your own page.
- When the line comes back, the page joins again by itself.
- Everything can be played alone. Friends make it nicer, not possible.

### Being kind to each other

Wherever people can write, some will write bad things. Plan for this from the first day, not after the first complaint:

- Only signed-in players write. Messages are short.
- No links and no addresses or numbers to contact someone.
- Rude words are covered.
- Everyone can hide or report somebody with two taps, and the reports are read.
- Gestures work without words: wave, dance, cheer, bow. Most people want nothing more.

The achievements of a player are only shown to that player. There is also a small shop with looks, which nobody needs for playing.

## People who answer

Fourteen people live in the lands. Each has recorded lines, written by hand, that always work. Whoever wants can also write to them in their own words. Then a language model answers in the role of that person, and a voice reads it.

```mermaid
sequenceDiagram
  participant P as Player's page
  participant S as Game server
  participant M as Language model
  P->>S: What the player wrote
  S->>S: Check length, rules and how often
  S->>M: Role, facts, the last lines, the question
  M-->>S: A mood and one or two sentences
  S-->>P: Words for the screen, mood for the face
  S-->>P: The voice, sentence by sentence
```

The role stays on the server. A page never needs to see it.

### A talk in one small file

<!-- code: example -->
```js
// ask(messages): your call to a model. It gives back text, or throws.
export function talker({ rules, ask, fallback, wait = 12000, longest = 500, most = 12 }) {
  let memory = []
  return async function answer(words) {
    const question = String(words).trim().slice(0, longest)
    if (!question) return null
    memory.push({ role: 'user', content: question })
    memory = memory.slice(-most)
    let timer
    const late = new Promise((_, no) => { timer = setTimeout(() => no(Error('Too late')), wait) })
    try {
      const text = await Promise.race([ask([{ role: 'system', content: rules }, ...memory]), late])
      // The feeling comes first, in brackets: it chooses the face.
      const [, mood = 'calm', said] = /^\s*(?:\[(\w+)\])?\s*([^]*)$/.exec(text)
      if (!said.trim()) throw Error('Empty')
      memory.push({ role: 'assistant', content: said.trim() })
      return { mood, said: said.trim() }
    } catch {
      memory.pop()
      return { mood: 'thinking', said: fallback }
    } finally { clearTimeout(timer) }
  }
}
```

`ask` is the call to the model of your platform. `rules` is the text that describes the role. The player never sees an error. When the model is late or silent, the person says something that fits, such as "Let me think about that. Ask me again in a while."

### What to write into the role

This is a made-up example, not one of the people in the game:

```text
You are Oda, who mends clocks in a small harbour town.
You are patient, a little deaf, and proud of your work.

Facts you know:
- The ferry comes at noon.
- The tower clock has been slow for a week.
If you are asked about something else in the town, say that you do not know.

How you speak:
- One or two short sentences. Plain words.
- Begin with your mood in brackets: [happy], [sad], [calm] or [thoughtful].
- Never speak or decide for the player.
- If someone seriously asks whether you are an AI, say yes.
- If someone seems to be in danger, be kind and tell them to get help from people near them.
```

| Part | Why |
|---|---|
| Two or three traits, not twenty | A model plays a short role better than a long one |
| A list of facts | Without it the model invents places, and players look for them |
| "Say that you do not know" | It needs permission, or it will make something up |
| One or two sentences | Nobody reads a wall of text in a game, and a long voice takes long |
| The mood first | The face can change before the first word is spoken |
| "Never speak for the player" | Otherwise it writes what you feel and do |

A true story about moods: one of them was once called "thinking". The model took it as an order and began to think aloud, with plans and lists. The word was changed to "thoughtful", and it was gone. **Small words in a role have large effects.** Change one at a time and read ten answers after each change.

### Limits

- **How often.** Every answer costs something. Give each player a fair number a day, and let the person say good night in a friendly way when it is used up. The written lines stay.
- **How long.** Cut the question, for example at 500 letters. Keep only the last twelve lines of the talk. The model does not need more to stay in the conversation.
- **How slow.** After 12 seconds without a voice, only the text is shown.
- **A second model.** If the first one does not answer, ask another one before you give up.

### Voice and mouth

The voice is made for one part of the answer at a time. While the first sentence is spoken, the second is being made. That way the wait at the start is short. If the times of the words are known, the words appear as they are spoken and the mouth moves with them. If not, they are guessed from the length of the words. This is good enough that hardly anyone notices.

See [Characters](22-characters.md#a-face-that-lives) for the face and [Sound and music](25-sound-and-music.md) for the music that steps aside.

## Try it

1. Write a pretend storage for `journal`: an object with `get` and `set` that fails every third time. Change things for a minute and check that nothing is ever lost.
2. Open the same journey twice, change both and save both. The second one should end in `conflict`, not in a lost star.
3. Feed `glide` with five places a second and draw a dot. Then set `late` to 0. You will see why the past is better.
4. Write a role in eight lines. Ask it ten questions it cannot know the answer to. Improve the facts until it stops inventing.

## Common mistakes

| What you see | Why | What to do |
|---|---|---|
| Someone's progress is gone | A failed read was treated as a new player | No writing before a good read |
| Progress jumps back | Two tabs write over each other | `ifSame`, and ask on a conflict |
| The server is overrun after a short failure | Everyone tries again in the same second | Longer waits with some chance |
| Other players jump | They are shown where the last message says | Show them a little in the past |
| A player spins around once | The direction goes the long way | Turn the short way |
| An AI person talks for a minute | No limit in the role | "One or two short sentences", and cut the rest |
| An AI person invents a secret cave | It has no facts and no way to say no | Give facts, allow "I do not know" |
| Everything stops without a connection | The game waits for the server | Let each part work alone first |

**Next:** [28. Test and release](28-test-and-release.md)
