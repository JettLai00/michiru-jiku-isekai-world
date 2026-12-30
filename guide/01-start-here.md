# 1. Start here

This chapter gets the world running on your computer, shows you how to look at it, and lets you change something in the first five minutes. After that you will know where to read on.

![The explorer over Lake Aster: windmills and trees in front, a castle with blue roofs across the water](images/start-explorer.jpg)

**In short**

- You need [Node.js](https://nodejs.org) 20 or newer and a browser with WebGL 2. Nothing else.
- Two commands start the explorer. It holds all 14 lands, three rooms and the long road between the lands.
- There is no engine, no model file and no picture file for the lands. What you see is JavaScript and shader code on top of three.js.
- Press **B** in the explorer to watch a land being built, and **C** to watch a creature being built.
- Press **L** in the explorer to take the picture apart, one part of the look at a time.

## Start the explorer

1. Install [Node.js](https://nodejs.org), version 20 or newer.
2. On the [front page of the repository](../README.md) press **Code → Download ZIP**, and unpack the file. If you use Git, clone the repository instead.
3. Open **Terminal** on a Mac, or **Command Prompt** on Windows. Type `cd` and a space (on Windows `cd /d` and a space), drag the unpacked folder into the window and press Enter.
4. Type these two lines, one after the other. The first one is needed only once.

```sh
npm install
npm start
```

Then open <http://localhost:4173>. **Ctrl + C** in the same window stops the explorer. The first land takes a few seconds, because the graphics card has to prepare its programs first. [Chapter 20](20-fast-on-every-device.md) explains why, and how the game hides that wait.

| Key | What it does |
| --- | --- |
| Mouse | Look around. Click once so that the page may catch the mouse, Esc gives it back |
| W A S D | Walk. Hold Shift to run |
| Space | Jump. In flight: rise |
| F | Fly, and land again |
| Z | Sink while flying |
| 1 to 7 | Four star strokes, a charged stroke, the moon spell, the sun spell |
| B | The land builds itself again, from the bare ground to the last spark. In Lake Aster every thing shows the name of its file, and any key ends the film |
| C | A wild creature builds itself in front of you. Press again for the next one |
| L | Take the picture apart, one part at a time |
| T | The film camera flies through the land |
| [ and ] | The land before, the next land |
| H | Hide the controls, for a clean picture |

The explorer also has touch controls: on a phone, held sideways, the left half of the picture walks and the right half looks around. A phone cannot open the address above, because it belongs to your computer alone. [Chapter 28](28-test-and-release.md) shows how to put a page online.

You can also open one land directly: `http://localhost:4173/?land=wood`. The names are `aster`, `sunreach`, `veil`, `skysea`, `deep`, `rail`, `vale`, `stars`, `castle`, `nest`, `village`, `frost`, `spring` and `wood`, the rooms `vault`, `throne` and `train`, and `road`.

> The explorer is only the world. The full game adds the heroine and her cat, people to talk to, fights, quests, a story, music and other players. Those chapters explain how it is done, but their files are not in this repository. See [what is code and what is not](#what-is-code-and-what-is-not).

## Change something in five minutes

Each land has one small file with its look. Open [src/scenes/aster.js](../src/scenes/aster.js) and find the line that starts with `export const look`.

1. Change `exposure` to `1.2`. Save, reload the page. The land is now overexposed, like a photograph taken with the wrong setting.
2. Put it back and change `saturation` to `0`. You see the land in grey. A picture that still reads well in grey has good light and good shapes. This one does.
3. Put it back. Open [src/cast/toon.js](../src/cast/toon.js) and change the first colour of the first row in `palettes` from `0x8490cb` to `0xcc4422`. Reload and look at the tree trunk, the rocks and the shaded side of the windmills. They lose their blue and turn a little brown. The change is small on purpose: you should feel the colour of a shadow, not see it. [Chapter 6](06-painted-surfaces.md#shade-has-a-colour) shows how to make it plain to see. Then put it back.

You have just touched the three things this guide comes back to again and again: how bright the picture is, how strong its colours are, and what colour its shadows have.

## Which chapter do I need?

| You want to | Read |
| --- | --- |
| Understand why it looks good | [16. One picture taken apart](16-one-picture-taken-apart.md), then [6](06-painted-surfaces.md) and [7](07-the-final-picture.md) |
| Build your own land from an empty file | [3. Make your first land](03-make-your-first-land.md) |
| Know how the whole program fits together | [2. How it is built](02-how-it-is-built.md) |
| Copy one technique, such as water or grass | The chapter with that name in the [contents](README.md) |
| Make it run on a phone | [20. Fast on every device](20-fast-on-every-device.md) |
| Work the way this game was made, with an AI writing the code | [29. Making a game like this with AI](29-making-it-with-ai.md) |
| Find out what went wrong | [30. Recipes and mistakes](30-recipes-and-mistakes.md) |
| Look up a word | [31. Words](31-words.md) |

If you read from front to back, the chapters build on each other: ground, light, surface, picture, then the things that stand in it, then the game around it.

## The folders

| Folder | What is in it |
| --- | --- |
| `guide/` | These chapters, their pictures, the explorer and the tutorial |
| [src/world.js](../src/world.js) | Builds one land and draws each frame. The best single file to begin with |
| [src/route.js](../src/route.js) | How high the ground is at any place, and where the paths run |
| [src/regions.js](../src/regions.js) | The lands as data: names, places, colours |
| `src/scenery/` | The first eight lands: terrain, water, trees, castles, giants |
| `src/realms/` | The six later lands, one builder for each |
| `src/scenes/` | The art layer of each land: its look, its camera flights and its finest details |
| `src/real/` | The shared light, the final picture, fire, night, clouds |
| `src/cast/` | The toon colours, the sun, birds, small animals, movement and camera |
| `src/adventure/` | The road, the vault, the spells and the wild creatures |

The source is written densely: short names, few empty lines. The comments say why something is done, seldom what. When a line is hard to read, look for the chapter that takes it apart.

## What is code and what is not

This matters, because "made with code only" is easy to claim.

| Part | How it is made |
| --- | --- |
| The 14 lands, the rooms, the road | Code. No model and no picture is loaded |
| Animals, wild creatures, the stone giants, the white dragon of the caldera | Code |
| Spells and effects | Code |
| Wind, water, bells and thunder | Code, made with the sound functions of the browser |
| The faces of the traders in Lanternwick | One small painting, packed as text in [src/realms/trader-face.js](../src/realms/trader-face.js) |
| The shapes of one creature, the Windback beetle | Drawn in a design program and packed as text in [windback-shapes.js](../src/adventure/faded/windback-shapes.js) |
| The heroine, her cat, the 14 people and the great bosses | 3D models. Michiru, Jiku and the 14 people are in the folder `src/models/`, the bosses are not in this repository. In the explorer the blue sea dragon is missing from the roof of his palace for that reason |
| Interface pictures, portraits, travel paintings, story films, recorded music and voices | Made with AI tools. Not in this repository |

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| `npm` is not found | Node.js is not installed, or the window was open before you installed it | Install it, then open a new window |
| `npm install` warns about install scripts of `esbuild` | Newer versions of npm do not run them by themselves | Nothing. The explorer works without them |
| `npm start` says it could not read `package.json` | The window is in another folder | Go into the unpacked folder with `cd`. It is the one that holds `package.json` |
| `npm start` says the address is in use | Something else runs on port 4173 | Start it with another one. Mac: `PORT=4180 npm start`. Windows: `set PORT=4180`, Enter, then `npm start` |
| The page stays on "Building the land…" | The graphics card is still working, or WebGL 2 is off | Wait ten seconds. Then look at the console of the browser |
| A change has no effect | The page was not loaded again | Reload. The explorer is built anew with every load |
| The mouse does not turn the view | The browser did not give the mouse to the page | Click into the picture, or hold the button and drag |

**Next:** [2. How it is built](02-how-it-is-built.md)
