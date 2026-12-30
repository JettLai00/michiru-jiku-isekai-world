# 23. Quests, fights and bosses

A beautiful land is worth a walk. Something to do makes you stay. This chapter shows how the fights, the creatures, the bosses and the quests of the game are built. Two ideas carry all of it: a fight must be fair, and everything that can be data should be data.

![A sunny meadow with a green tortoise and two striped wolves in front of giant stone elephants that carry castles](images/play-camp.jpg)

**In short**

- Every attack has three parts: it warns, it strikes, it rests. The place of the strike is fixed when the warning begins. Only the Chalk Mole follows you a little longer under the ground.
- A hit is felt through many small things: a short stop, a push, a sound, a number.
- Creatures, items, quests and boss moves are tables. The code that reads them is small.
- A quest never stores "step 3". It looks at what has happened and finds the step.
- Falling costs time, never progress.
- Let the computer play your fights before people do.

**Files**

| File | What it does |
|---|---|
| [faded/index.js](../src/adventure/faded/index.js) | Makes a wild creature of any kind |
| [faded/simple/kit.js](../src/adventure/faded/simple/kit.js) | Bodies, faces and ways to strike |
| [magic.js](../src/adventure/magic.js) | Spells, marks on the ground, numbers of light |
| [slime.js](../src/adventure/slime.js) | The slimes that live in nearly every land |
| [vault.js](../src/adventure/vault.js) | The halls of the Vault of Tides, with room for a fight |
| `src/adventure/foes.js` | What creatures do (in the game, not in this repository) |
| `src/adventure/battle.js` | Her attacks and what they do (in the game, not in this repository) |
| `src/adventure/quests.js`, `src/adventure/items.js` | Tables of quests and things (in the game, not in this repository) |
| `src/adventure/tutorial.js` | The first lessons (in the game, not in this repository) |

How the spells look is in [Spells and effects](17-spells-and-effects.md). How the creatures are shaped is in [Animals, creatures and giants](15-animals-creatures-and-giants.md).

## Decide the tone first

In this world nobody is killed. The wild creatures are the Faded: things that have lost their colour and are cross about it. When you beat one, it tips over, shuts its eyes and rises as light. It has its colour back.

This one decision answers many later questions. There is no blood. The sounds are bells. A child can watch. And it gives the player a kind reason to fight. Write such a sentence for your own game before you write the first line of code.

## A fair attack

![A crab three times under water: standing calmly, lifting both claws high, then pressing itself flat to the ground](images/play-attack.jpg)

The crab waits, lifts its claws, and slams down. You can read this without a word. The same three parts are in every attack of the game:

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Hunt: she comes near
  Hunt --> Warn: close enough
  Warn --> Strike: time is up
  Strike --> Rest
  Rest --> Hunt
  Hunt --> Idle: she is far away
```

This is called a state machine: a thing is always in exactly one state, and clear rules lead from one to the next. Here is a complete one:

<!-- code: example -->
```js
export const crab = { notice: 10.5, lose: 16, reach: 2.6, pace: 2.4, warn: 1.1, strike: 0.3, rest: 2.1, radius: 3.2, power: 15 }

export function creature(kind, x, z) {
  const me = { x, z, state: 'idle', time: 0, mark: null }
  const go = state => { me.state = state; me.time = 0 }

  me.tick = (dt, hero, hit) => {
    me.time += dt
    const dx = hero.x - me.x, dz = hero.z - me.z, far = Math.hypot(dx, dz)

    if (me.state === 'idle') {
      if (far < kind.notice) go('hunt')
    } else if (me.state === 'hunt') {
      if (far > kind.lose) return go('idle')
      if (far > kind.reach) {
        me.x += dx / far * kind.pace * dt
        me.z += dz / far * kind.pace * dt
      } else {
        // From here on the place is fixed. It never follows her.
        me.mark = { x: me.x, z: me.z, radius: kind.radius, share: 0 }
        go('warn')
      }
    } else if (me.state === 'warn') {
      me.mark.share = Math.min(1, me.time / kind.warn)
      if (me.time >= kind.warn) go('strike')
    } else if (me.state === 'strike') {
      if (me.time >= kind.strike) {
        const inside = Math.hypot(hero.x - me.mark.x, hero.z - me.mark.z) < me.mark.radius
        if (inside && (hero.height || 0) < 1.2) hit(kind.power)
        me.mark = null
        go('rest')
      }
    } else if (me.state === 'rest' && me.time >= kind.rest) go('hunt')
  }
  return me
}
```

Call `tick` once for each picture. `hero` has `x`, `z` and `height`. `hit` is called with the damage. Draw the circle from `mark`: its place, its radius and `share`, which runs from 0 to 1.

Why it is fair:

| Rule | In the example | Why |
|---|---|---|
| The place is fixed at the start of the warning | `mark` is made once | You can always walk out of what you have seen |
| The time is long enough | 1.1 seconds | Seeing takes a third of a second, walking 3 metres takes 0.7 |
| It rests afterwards | 2.1 seconds | This is your turn. Without it there is no rhythm |
| A jump helps | `height` over 1.2 metres | A second answer for people who see it late |
| It gives up | `lose` is larger than `notice` | With one number it would flicker between two states at the edge |

### Show the danger on the ground

![A red circle and a long red strip on the snow in front of a snowman and a penguin, both with a bright line that grows](images/play-marks.jpg)

The mark shows two things at once. The outline says **where**. The bright line that grows inside says **when**: at the moment it reaches the edge, the strike comes. The game knows two shapes, a circle and a strip. More would have to be learned.

### The numbers of the wild creatures

| Value | In the game |
|---|---|
| Warning | 0.75 to 1.7 seconds. Weak and quick, or strong and slow |
| Strike | 0.3 (leap) to 0.95 seconds (a thrown thing that flies) |
| Notices her from | 9 to 13 metres |
| Gives up | After 4 seconds beyond 16 metres, or 26 metres from its home |
| First attack | 0.5 to 1.6 seconds after it has noticed her |
| At once | At most two creatures prepare an attack against one player |
| Comes back | After 60 seconds, great ones after 90 |

The rule of two is the most useful line in this table. Five creatures that attack whenever they can are a wall of red circles. Two that attack while three walk around you look just as dangerous and can be played.

A creature itself is one line in a table. This is the snowman, shortened:

<!-- code: example -->
```js
const kinds = {
  // wind: seconds of warning. rest: seconds after it. r: radius in metres.
  snowman: { name: 'Snowman', power: 12, pace: 2, reach: 12, wind: 1.15, rest: 2.6, shape: { r: 2.1 }, throws: true },
  crab: { name: 'Crab', power: 15, pace: 2.4, reach: 2.6, wind: 1.1, rest: 2.1, shape: { r: 3.2, here: true } }
}
```

`here` means the circle is around the creature. Without it the circle lies where she stands. A new creature is a new line and a new body, no new code.

Each kind lives in one land only. Slimes are the exception: they live in every land but the Hollow Castle, stand in groups of three and only fight when they are hit. They are for people who want peace.

### Everyone sees the same creatures

The creatures stroll around while nobody is near. Two players side by side must see them in the same place, but sending every step would be a waste. So the walk is computed from the clock: the number of the creature and the current time, in steps of about ten seconds, give the next place. Every page gets the same answer without a single message. Only when a creature hunts somebody does the page of that player lead it.

## Her side of the fight

| Move | Key | Damage | Waits |
|---|---|---|---|
| Four strokes in a row | Click | 42, 46, two of 30, 88 | 0.3 to 0.6 s |
| Held stroke | Hold 0.75 s | 168, others beside it 92 | |
| Moonburst | E | 118 to all within 6.2 m | 6 s |
| Sunfall | Q | 460 to all within 9 m | 12 s and a full ring |
| Dash | Shift or right click | Untouchable for 0.36 s | 1.5 s |

The great spell needs a full ring of energy. Every star that hits gives 4, a creature set free gives 18. So you get the biggest moment by playing, not by waiting.

![A golden dome of light bursts on a meadow in front of the stone elephants, with a beam that comes down from the sky](images/play-sun.jpg)

### Make a hit feel like one

Numbers do not feel like anything. These do, all in the same moment:

- The game stops for 0.055 seconds on hits above 100 damage. This is called hit-stop. You do not see it, you feel it.
- The creature flinches, squeezes its eyes shut and is pushed 15 to 20 centimetres, by a strong blow a metre or more.
- A number jumps up. One of about six is a strong hit with one and a half times the damage.
- The camera shakes a little, but only for blows over 100.
- A sound that goes one step up the scale with each stroke.

Shaking and stopping are off when the player's device asks for reduced motion.

### Three lights and what they do together

Her attacks have three colours: star, moon and sun. A light stays on a creature for six seconds. When a different one follows, the two react.

![A burst of golden and blue crystals spreads in a ring over the snow, around a snowman and a penguin that squeeze their eyes shut](images/play-nova.jpg)

| Together | Name | What happens |
|---|---|---|
| Star and moon | Stardust | 1.3 times the damage, 45 % of it to others within 5 m |
| Star and sun | Nova | 1.3 times the damage, 45 % to others within 6.5 m |
| Moon and sun | Eclipse | A quarter at once, 1.7 times after 0.3 s |

<!-- code: example -->
```js
// The last light stays on a creature for six seconds. A different one sets off a reaction.
const pairs = { 'moon+star': 'stardust', 'moon+sun': 'eclipse', 'star+sun': 'nova' }
const effect = {
  stardust: { times: 1.3, spread: 0.45, within: 5 },
  nova: { times: 1.3, spread: 0.45, within: 6.5 },
  eclipse: { times: 0.25, later: { times: 1.7, after: 0.3 } }
}

export function shine(target, light, damage, now) {
  const old = now < target.markUntil ? target.mark : null
  const name = old && pairs[[old, light].sort().join('+')]
  if (name) {
    target.mark = null
    return { name, damage: damage * effect[name].times, ...effect[name] }
  }
  target.mark = light
  target.markUntil = now + 6
  return { name: null, damage }
}
```

Three lights give only three pairs. A player learns them in ten minutes. With six lights there would be fifteen, and people would need a table. Sorting the two names before looking them up means that moon after sun is the same as sun after moon.

### When she is hit

Her ward, a shield of light, has 100 points. After a hit nothing can touch her for 0.6 seconds, so two strikes at once never count twice. From 30 damage on she falls to one hand instead of only stepping back. Outside a boss fight the ward fills up by 7 points a second, and every creature she sets free gives 9 more.

## Bosses

A boss is the same three parts, only bigger, with more kinds of marks and with a story to tell in between.

### The order of the moves is a list

<!-- code: example -->
```js
// What he does and the seconds until the next move. Server and page read the same list.
const calm = [[['rings', 3]], [['fan', 4]], [['dash', 3], ['back', 4]]]
const wild = [[['roar', 2], ['dash', 3], ['back', 3]], [['fan', 1], ['fan2', 3]]]
export const fresh = () => ({ turn: 0, left: [], wild: false })

export function order(state, belowHalf) {
  // At the far end of the hall he flies home first.
  if (belowHalf && !state.wild && state.left[0]?.[0] !== 'back')
    Object.assign(state, { wild: true, turn: 0, left: [] })
  const list = state.wild ? wild : calm
  if (!state.left.length) state.left = [...list[state.turn++ % list.length]]
  return state.left.shift()
}
```

This was tried with chance first. Chance makes the same move three times in a row, and then none of it for a minute. A fixed order can be learned, and learning is the fun of a boss. From half of his life on he plays another list. The first thing in it is a loud moment, so everyone notices that something has changed.

| Move | Mark | Damage | The answer |
|---|---|---|---|
| Rings | Circles of 4.4 m | 30 | Walk out |
| Rain | Three or four circles of 3 m | 24 | Keep moving |
| Fan | Five long strips that spread from his hand | 28 | Stand between two of them |
| Quake | A circle, then a ring that runs outward | 40 and 26 | Go away, then jump |
| Dash | A long strip | 42 | One step aside |
| Roar | The whole hall | 9, and half speed for 3.6 s | Moonburst ends it |

These are moves of Vesper, who is about 18 metres tall. Every mark is shown for 1.2 to 1.7 seconds. For each move there is one clear answer, and no two moves ask for the same one.

### Rules that made the bosses better

- **The first strike waits.** Vesper does nothing for 2.6 seconds after the entrance. People are still looking.
- **More players, more life, not more damage.** Each further player adds 65 % of the life. A blow never gets harder.
- **When someone falls, the boss shrinks to what the others can bear.** Friends are not a burden.
- **The first time is easier.** The Dragon King has 0.6 of the life and of the damage for someone who has never beaten him, and he rests one and a half times as long.
- **What was reached counts.** Until you have beaten the Dragon King once, a fall loses nothing: he keeps his wounds, and the second part does not begin at the first.
- **Damage is dealt once per picture.** Two overlapping circles do not hit twice.

### Who decides

When several people fight one boss, somebody has to say what is true. The game splits it:

| Question | Who answers | Why |
|---|---|---|
| Which move comes next? | The server's room | Everyone must see the same move |
| How much life is left? | The room | Everyone hits it at the same time |
| Did it hit me? | What I saw on my own screen counts | Nobody accepts a hit they had dodged on their screen |
| What does it look like? | Every page for itself | No need to send it |

For one player alone, the page does all of it. Write the order of the moves so that both can use the same file.

## Falling and waking up

She sinks to the ground in 1.3 seconds and wakes up at the teleporter of the land. The creatures there are whole again. Quests, things and finds stay. That is all.

Ask yourself what a punishment is for. Walking back is enough to make a fight matter. Losing half an hour only makes people close the page.

## Quests are data

A quest in this game is one entry in a list: who asks, what is needed, what it is called. Three kinds of steps are enough for all of them: **beat** something, **collect** something, **talk** to someone.

<!-- code: example -->
```js
// A quest is only data. The keys are marks in the save: never rename one.
export const quest = {
  name: 'A Light for the Garden',
  steps: [
    { key: 'light0', kind: 'collect', want: { glow: 3, moonbell: 4 }, text: 'Find a light for the flowers' },
    { key: 'light1', kind: 'talk', text: 'Bring it to the gardener' }
  ],
  done: 'lightDone', keep: 'cutting'
}

// Which step is it? Read from the save each time, so nothing can get out of step.
export function step(quest, save) {
  if (save.marks[quest.done]) return 'done'
  return quest.steps.filter(s => save.marks[s.key]).at(-1) || 'new'
}
const missing = (want, bag) => Object.entries(want).filter(([item, n]) => (bag[item] || 0) < n)

// Called when it is taken and after every thing that comes into the bag.
export function advance(quest, save) {
  const now = step(quest, save)
  if (now === 'done') return
  if (now === 'new') save.marks[quest.steps[0].key] = true
  else if (now.kind === 'collect' && !missing(now.want, save.bag).length)
    save.marks[quest.steps[quest.steps.indexOf(now) + 1].key] = true
  else return
  advance(quest, save)
}
```

Look at `step`. The save does not say "you are at step 2". It has marks for what has happened, and the step is computed from them each time. This has saved the game more than once:

- Things that are already in the bag count at once. Nobody has to find four moonbells a second time.
- A new step can be added later, and old saves still fit.
- Nothing can get out of step after a crash.

The keys of the marks are for ever. You can change every visible word, but never `light0`.

### Lead the way without taking it away

| Sign | Meaning |
|---|---|
| `!` over a head | Someone asks for help |
| `…` | You are on it |
| `?` | You have everything, come back |
| A circle on the map | Somewhere here. Not the exact place |
| A flame with a number | That far, that way. Only for the one quest you follow |
| Sixteen small lights on the ground | Which way to walk. They go after 9 seconds |

One big message for the start and the end of a quest. A small line at the side for single things. If everything is loud, nothing is.

What a creature leaves lies on the ground beside it, with a beam of light in the colour of its rarity. You pick it up by hand. It is a small thing to do, and it makes a find out of a number.

In this game the main story comes first. The other quests open when it is told. Fourteen exclamation marks in the first minute are not freedom, they are noise.

### Achievements

24 achievements in five groups read what the save knows already: lands seen, stars found, creatures freed. Each is one line with a function that counts:

<!-- code: example -->
```js
const awards = [
  // id, name, what to do, how many, and how to count it
  ['firstLight', 'First Light', 'Set a creature free', 1, save => save.freed],
  ['allLands', 'Fourteen Skies', 'Visit every land', 14, save => save.lands.length]
]
export const earned = save => awards.filter(([id, , , need, count]) => count(save) >= need).map(([id]) => id)
```

Six of the real ones are hidden until you get them. They give nothing but the joy of it, so nobody has to do them.

## Teach by doing

The first lessons start ten seconds after the journey begins, so the first look belongs to the land. There are five: walk; run and jump; fly through three rings of light and land; attack three times and dodge; the two spells.

- **One line of text, one thing to do.** The lesson is over when you have done it, not when you have clicked it away.
- **The words fit the device.** Keys on a laptop, buttons on a phone.
- **Nothing can go wrong.** The practice creature cannot hurt you and cannot be beaten by accident. The rings are generous: 3 to 3.8 metres.
- **Holding a key for one second skips it.** It can be done again from the menu.
- **The place is searched for.** The game looks for open ground first, so no lesson takes place inside a tree.

## Let the computer play first

A fight cannot be checked by reading it. But a computer can fight a thousand times while you drink your tea. Give it two players: one who watches and walks away, one who stands still.

<!-- code: example -->
```js
import assert from 'node:assert/strict'
import { creature, crab } from './attack.js'

// Two make-believe players: one stands still, one walks out of what she has seen.
function fight(clever, seconds = 60) {
  const foe = creature(crab, 0, 5), hero = { x: 0, z: 0 }
  let wounds = 0, seen = 0
  for (let t = 0; t < seconds; t += 1 / 60) {
    foe.tick(1 / 60, hero, () => wounds++)
    seen = foe.mark ? seen + 1 / 60 : 0
    // Eyes and thumbs need a third of a second.
    if (clever && seen > 0.33) {
      const dx = hero.x - foe.mark.x, dz = hero.z - foe.mark.z, far = Math.hypot(dx, dz) || 1
      if (far < crab.radius + 0.3) {
        hero.x += dx / far * 4.2 / 60
        hero.z += dz / far * 4.2 / 60
      }
    }
  }
  return wounds
}
assert.equal(fight(true), 0, 'an attack that nobody can avoid')
assert(fight(false) > 5, 'an attack that hurts nobody')
console.log('fair: 0 wounds for who watches,', fight(false), 'for who stands still')
```

Save both files and run it with Node. It prints:

```text
fair: 0 wounds for who watches, 17 for who stands still
```

Now set `warn` to 0.1 in `attack.js` and run it again. The check fails before any person gets angry. It fails that late because the strike itself takes 0.3 seconds, and the hit only counts at its end. The checks of the game do the same for real:

- Every creature stands at its real place, with 260 made-up rocks around it, for 40 seconds. It must attack at least once and must never stand in water or in a wall.
- A clever player who understands each mark 0.33 seconds after it appears must come through a whole fight with Vesper unharmed. One who stands still must be hit.
- Every mark of the Dragon King must be shown for at least 1.1 seconds, through whole fights at 60 pictures a second.
- A creature may have at most 13,000 triangles and 4 drawing orders. A great one may have 20,000 triangles.

More about such checks is in [Test and release](28-test-and-release.md).

## Try it

1. Draw the mark of the example as a flat ring on the ground, and a second ring that grows with `share`. Play it for a minute.
2. Make a second creature from the same code that is weak and quick: warning 0.75, rest 1.2, radius 1.6, power 8. Set `reach` to 1.2 as well. A creature that stops further away than its circle reaches never hits anybody. Run the check with it.
3. Put five creatures in one place. Then add a rule: a creature may only begin a warning if fewer than two others are warning. Compare.
4. Add a third step to the example quest while a save is in the middle of it. Check that the save still works.

## Common mistakes

| What you see | Why | What to do |
|---|---|---|
| "That did not hit me!" | The mark follows the player until the end | Fix the place when the warning begins |
| Hits from nowhere | An attack begins behind the camera | Let few attack at once, give a sound with the warning |
| A creature trembles at the edge of its area | It notices and gives up at the same distance | Two distances, the second clearly larger |
| Nobody dares to come close | No rest after an attack | At least 1.2 seconds |
| A fight feels like work | Only the numbers got bigger | Fewer life points, more different moves |
| A quest is stuck | The save stores the number of the step | Store what happened, compute the step |
| Two players see different fights | Each page rolls its own dice | One place decides, or everything comes from the clock |

**Next:** [24. Story and films](24-story-and-films.md)
