# 26. Interface

The best thing on the screen is the land. Everything else only borrows a corner. This chapter shows how the pages, buttons and maps of the game are planned, how they fit on a laptop and on a phone, and what the page does in the seconds before the first picture. The style sheets of the game are not in this repository, but you will build a small complete interface of your own.

![A wooden bridge leads to a red pagoda between cherry trees, with a round map, one goal, a talk button and three spell buttons at the edges](images/play-hud-laptop.jpg)

**In short**

- The middle of the picture is free. Fixed things live in the corners.
- One layer over the world lets every touch through. Only real buttons catch one.
- Colours, distances and safe edges are named once and used everywhere.
- A phone on its side is not a small laptop. It is wide and very low, and two thumbs cover the lower corners.
- Prepare all shaders while a loading picture is shown.
- No window jumps in front of the game by itself. News waits at the side.

**Files**

| File | What it does |
|---|---|
| [prepare.js](../src/cast/prepare.js) | Asks for all shaders of a land before it is shown |
| [touch/list.js](../src/touch/list.js) | Things in the lands you can touch, and how each of them answers |
| [explore.js](explorer/explore.js) | A small page with buttons over a land, good for reading |
| `src/look/` | Style sheets, painted parts and fonts (in the game, not in this repository) |
| `src/minimap.js` | The round map in the corner (in the game, not in this repository) |

## Plan the screen

Draw four boxes before you write any CSS:

| Place | What lives there | Why |
|---|---|---|
| Top left | Round map, name of the land, the one goal | You look there when you are lost, not all the time |
| Top right | Bag, quests, map, menu | Rarely needed, far from the thumbs |
| Right of the middle, a little below | "Talk", "Pick up" and other things you can do now | Near the person or thing itself |
| Bottom right | Attack and spells | Under the right thumb |
| Bottom left | Nothing. On a phone the stick appears where the thumb lands | Under the left thumb |
| Middle | Nothing | This is what people came for |

Then ask of everything: does it have to be there **all the time**? The life bar of a creature appears when you fight it. The name of a land shows for a moment when you arrive. In a film, everything goes.

## A small interface to start with

First the page. The world is a canvas. Above it lies one layer called `hud`, short for head-up display.

<!-- code: example -->
```html
<canvas id="view" aria-label="The world"></canvas>
<div id="hud">
  <canvas id="map" width="232" height="232" role="img" aria-label="Map of the land, north is up"></canvas>
  <p id="goal" aria-live="polite"><b>Bring it to the gardener</b>Moonbells 4 / 4</p>
  <button id="action"><kbd>F</kbd> Talk</button>
  <div id="spells">
    <button aria-label="Moonburst">Moon</button>
    <button aria-label="Sunfall">Sun</button>
    <button aria-label="Attack">Attack</button>
  </div>
</div>
```

Then the style:

<!-- code: example -->
```css
:root {
  --ink: #2b3044;
  --gold: #ffce6b;
  /* Free space for the camera hole and the round corners of a phone. */
  --left: max(26px, calc(env(safe-area-inset-left, 0px) + 6px));
  --right: max(18px, calc(env(safe-area-inset-right, 0px) + 4px));
  --top: max(12px, env(safe-area-inset-top, 0px));
  --bottom: max(16px, calc(env(safe-area-inset-bottom, 0px) + 6px));
}
#view { position: fixed; inset: 0; width: 100%; height: 100dvh; touch-action: none; }

/* The layer lets every touch through to the world. Only its buttons catch one. */
#hud {
  position: fixed; inset: 0; pointer-events: none;
  color: #fff; font: 600 17px/1.3 "Avenir Next", "Segoe UI", sans-serif;
  text-shadow: 0 1px 2px #0e121dd9, 0 0 9px #0e121d99;
}
#hud button { pointer-events: auto; touch-action: manipulation; }

#map { position: absolute; left: var(--left); top: var(--top); width: 116px; aspect-ratio: 1;
  border-radius: 50%; border: 4px solid #e9c67d; background: #173e51; }
#goal { position: absolute; left: var(--left); top: calc(var(--top) + 134px); max-width: 300px; }
#goal b { display: block; font-size: 20px; color: #ffe2a0; }
#spells { position: absolute; right: var(--right); bottom: var(--bottom); display: flex; gap: 13px; align-items: end; }
#spells button { width: 64px; aspect-ratio: 1; border: 3px solid #e9c67d; border-radius: 50%;
  color: #fff; background: #1b2030cc; font: inherit; }
#spells button:last-child { width: 84px; }
#action { position: absolute; left: 66%; top: 55%; padding: 10px 20px; border: 0; border-radius: 24px;
  color: var(--ink); background: #faf8f2; font: inherit; text-shadow: none; }
button:focus-visible { outline: 3px solid #d9a441; outline-offset: 3px; }

/* Words for keys help nobody who plays with a thumb. */
kbd { padding: 0 6px; border-radius: 4px; color: var(--ink); background: #fff; text-shadow: none; }
@media (pointer: coarse) { kbd { display: none; } }
/* A phone on its side is wide and very low: ask for the height, not for the width. */
@media (max-height: 500px) { #hud { font-size: 15px; } #map { width: 96px; } #goal { top: calc(var(--top) + 108px); } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
```

The picture at the top shows exactly this, with a painted map on the small canvas. The parts one by one:

**`pointer-events: none`** on the layer is the most useful line. The layer covers the whole screen, but the mouse goes through it to the world. Only the buttons take it back with `auto`.

**`touch-action`** tells the phone what a finger may do. `none` on the world means: no scrolling and no zooming, the game takes it all. `manipulation` on buttons takes away the short wait for a double tap.

**A shadow behind the text.** White words over snow cannot be read. A dark glow of two layers works over everything: one narrow and strong, one wide and soft.

**`aria-live="polite"`** lets a screen reader say the new goal. A button with only a picture needs an `aria-label`.

## Safe edges

![The same interface on a phone held sideways: larger buttons for the thumbs, everything inside the free area beside the camera hole](images/play-hud-phone.jpg)

Phones have round corners, a hole for the camera and a line at the bottom for going home. The browser tells you how much room they need, but only if you ask for the whole screen first:

<!-- code: example -->
```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

Then `env(safe-area-inset-left)` has a value. On a phone held sideways it is often about 59 pixels, on a laptop 0. The world may fill the whole screen. Buttons and words stay inside. In the example the four values are computed once in `:root`, and no other line ever has to think about it.

## A phone on its side

| | Laptop | Phone on its side |
|---|---|---|
| Free height | 700 pixels and more | 320 to 430 |
| Pointer | Exact | A thumb, about 44 pixels wide |
| Hands | Beside the picture | On the picture |
| Keys | Yes | No |

What follows from this:

- **Ask for the height.** `@media (max-height: 500px)` finds a phone on its side. Asking for the width does not, because it is as wide as a small laptop.
- **Ask for the finger.** `@media (pointer: coarse)` finds touch screens. There the example hides the small key signs.
- **At least 44 pixels** for everything that can be touched, with some room between.
- **Use `100dvh`, not `100vh`.** The bar of the browser comes and goes, and `dvh` follows it.
- **Hover is for mice.** Put hover styles inside `@media (hover: hover)`, or they stick after a tap.
- **The stick comes to the thumb.** In the game it appears where the left thumb touches. A fixed stick is always a little beside it. The inner 12 % do nothing, half way is walking, further out she jogs, from 80 % on she sprints.

Held upright, the game shows a friendly picture that asks you to turn the phone, and it pauses.

How the touches are read is in [Walking, flying and touch](21-walking-flying-and-touch.md).

## Keys

Every action has a key **and** a button. Nobody should need both.

| Key | Action |
|---|---|
| W A S D, arrows up and down | Walk |
| Arrows left and right | Turn the view |
| Space | Jump and fly |
| Shift | Dash at once, and run for as long as it is held |
| Click, E, Q | Attack, Moonburst, Sunfall |
| F | Do what the button says: talk, pick up, open |
| M, O, J | Map, bag, quests |
| Esc or Tab | Menu |

Some rules behind it:

- **Esc always leads out**, one step at a time, and in the end back to the game.
- **The key stands on the button.** Nobody has to learn a list.
- **While someone writes, keys are letters.** Check for a text field before you act on a key.
- **A menu gives the mouse back.** While you play, the mouse is captured to turn the view. As soon as a page opens, it is free again.
- **Focus must be visible.** Use `:focus-visible` with a clear outline, so that you can move with the Tab key.

## Colours, fonts and painted parts

### Few colours with names

The game uses five main colours in its pages:

| Name | Value | For |
|---|---|---|
| Ink | `#2b3044` | Text on light pages |
| Soft | `#5a6078` | Less important text |
| Sun | `#ffce6b` | The one thing that matters now |
| Mist | `#eceef4` | Fields and lines |
| Cream | `#faf8f2` | Buttons and cards |

Gold is only for what is important. If five things are golden, none is.

For plain pages without paintings, such as a help page or a table of numbers, one colour family is enough: dark indigo and white. More colours were tried there and looked like a carnival. The land is colourful, so the page around it can be quiet.

### Two fonts

One with character for titles (Philosopher), one that reads well for everything else (Alegreya Sans). Each file is only 14 to 17 kB. Both are under the SIL Open Font License. It allows you to use and ship them, and you keep the licence text beside the files. Check this for every font. "Free to download" is not a licence.

`font-display: swap` shows the text at once in another font and changes it when the file is there. Words are never invisible.

### Painted frames that stretch

The frames and plates of the game are small paintings made with an AI image tool. A button can be short or long, but the painted ends must keep their shape. CSS can cut a picture into nine parts and stretch only the middle:

<!-- code: example -->
```css
.plate {
  height: 48px;
  padding: 0 18px;
  border: solid transparent;
  border-width: 0 20px;
  /* 60 pixels at each end of the picture stay as they are. The middle is stretched. */
  border-image: url(plate.webp) 0 60 fill / 0 20px stretch;
}
```

Paint such a plate three to four times as large as it is shown, so that it stays sharp on a phone.

## The map

The round map in the corner is a canvas. North is always up. It shows 2.1 pixels for each metre and is only drawn again when something has changed: she moved, turned, or a sign came or went.

<!-- code: example -->
```js
// Where does a thing of the land lie on the round map? Her own place is the middle.
export function onMap(hero, thing, size = 196, scale = 2.1) {
  let x = (thing.x - hero.x) * scale
  let y = (thing.z - hero.z) * scale
  const far = Math.hypot(x, y), edge = size / 2 - 14
  // The goal never leaves the map. It waits at the rim and shows the way.
  if (far > edge) { x *= edge / far; y *= edge / far }
  return { x: size / 2 + x, y: size / 2 + y, atEdge: far > edge }
}
```

A star at the rim is a compass. You never have to open a map to know the direction.

The large map is one painted picture with fourteen small photos of the lands. A tap on one asks once: "Travel to The Veil?" It asks because it takes you away from where you are.

## The loading page

The first seconds decide whether somebody stays. The game does it in this order:

```mermaid
flowchart TD
  A[Tiny page: picture, name, bar] --> B[Load the code]
  B --> C[Read the save]
  C --> D[Build the land]
  D --> E[Prepare all shaders]
  E --> F[Draw the first picture behind the page]
  F --> G[The page fades, the land is there]
```

- The loading page is written straight into the HTML. It needs no script to appear.
- The bar moves by real stages. A bar that only pretends is noticed.
- If nothing happens for 20 seconds, a button "Try again" comes. If the script breaks, the page says so in one friendly sentence and says that the journey is safe.
- When you travel, a painting of the next land is shown.

### Why prepare the shaders

A shader is a small program for the graphics card. It has to be translated on each device before it can run. A land of this game needs about seventy. If you simply draw, the browser translates them one after another, and the page stands still for seconds.

[prepare.js](../src/cast/prepare.js) asks for all of them at once, waits while the page stays alive, and draws only then:

<!-- code: src/cast/prepare.js -->
```js
    if(!renderer.info.programs.every(p=>p.isReady())){
      // A window in the background sends nothing by itself, and then the answer never comes.
      renderer.getContext().flush?.()
      return open=now-since>PATIENCE
    }
```

`PATIENCE` is 20 seconds. After that it draws anyway, because a late picture is better than none. For a small world, three.js has this built in:

<!-- code: example -->
```js
// Ask for all shaders at once, keep the loading picture, and draw when they are there.
export async function openLand(renderer, scene, camera, loading, patience = 20000) {
  loading.hidden = false
  await Promise.race([
    renderer.compileAsync(scene, camera),
    new Promise(done => setTimeout(done, patience))
  ])
  renderer.render(scene, camera)
  loading.hidden = true
}
```

The real file does one thing more: it also asks for the shaders of the shadows, which `compile` does not see.

## Words

Players read very little. So every word has to work.

| Instead of | Write | Why |
|---|---|---|
| "OK" | "Travel" | The button says what will happen |
| "Error 503" | "The land did not load. Your journey is safe." and a button "Try again" | What is wrong, what is safe, what to do |
| "You feel a deep sadness." | "The lamp is out." | Say what happens, not what the player feels |
| "Please note that you can also press M" | "Map" with the key M on it | Show it where it is needed |

Short sentences, common words, one name for one thing. If the bag is once called "bag" and once "inventory", people look for two things. Read each text aloud. If you run out of breath, cut it.

## Nothing jumps in front of you

The game never opens a window by itself while you play. No offers, no "rate us", no news in the middle of a fight.

- **News comes as a card at the side** and leaves again.
- **A new version waits as a small letter** until a calm moment.
- **Only two things ask:** what cannot be undone, and what takes you somewhere else.
- **One message at a time.** If three things happen together, they wait in a line.

## For everyone

- `prefers-reduced-motion`: some people get sick from movement. The example switches off all animation. The game also switches off shaking, hit-stop and films.
- Never say something by colour alone. The spell signs of the three lights also have three shapes.
- Text of about 15 pixels or more, even on a phone.
- Everything that is heard can also be read.

## Many small things that move

Numbers in a fight, names over heads, life bars: these are normal HTML elements over the picture. They stay sharp and are easy to style. To keep them cheap:

- Make a fixed number at the start and use them again and again. The game has 22 for numbers and 8 for life bars.
- Move them only with `transform` and `opacity`. Changing `left` or `width` makes the browser lay out the whole page again.
- Write a text only when it has changed.

## Try it

1. Build the example page, put any picture behind it, and open it on your phone. Hold it with both hands and touch everything with your thumbs.
2. Remove `pointer-events: none` from the layer and try to turn the camera. Then you know what the line is for.
3. Take a screenshot of your game and make it as small as a stamp. What do you still see? It should be the land and one golden thing.
4. Write down every text in your game. Cut each one by a third.

## Common mistakes

| What you see | Why | What to do |
|---|---|---|
| The world cannot be touched | The layer catches every touch | `pointer-events: none`, buttons `auto` |
| Buttons under the camera hole | `viewport-fit=cover` without safe edges | Named edges with `env()` in one place |
| Phone layout on a small laptop window | You asked for the width | Ask for the height and for `pointer: coarse` |
| The page scrolls while you play | The browser takes the finger | `touch-action: none` on the canvas |
| White text cannot be read over snow | No shadow, or a weak one | Two dark glows |
| The game freezes at the first look at a land | Shaders are translated while drawing | Prepare them behind the loading page |
| It stutters when many numbers appear | New elements are made all the time | A fixed set, moved with `transform` |

**Next:** [27. Saves, friends and AI people](27-saves-friends-and-ai-people.md)
