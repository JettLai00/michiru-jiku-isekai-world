# Michiru & Jiku Isekai World

### How a whole anime world is made with code only

https://github.com/user-attachments/assets/2f76e56e-3ae1-46d7-9290-a55668a485e0

**This castle is a `.js` file. So is the lake, and every tree.** The film starts with an empty scene and puts in one thing after the other. Each tag names the file that makes it, and you can open every one of them here.

> ## 237 KB
> **the 13 files that build this scene**
>
> One screenshot of it is 4.2 MB, 17 times as much

This is the open guide to the world of the browser game *Michiru & Jiku's Isekai*. It shows how its **14 lands, its creatures, its water, its weather and its spells** are made from JavaScript and shader code. No game engine, no 3D model files for the world, no texture pictures. The full source of the world is here, with 31 chapters that explain it step by step.

[**Play the game**](https://michiru-jiku-isekai.isekaizero.app/) · [**Read the guide**](guide/README.md) · [**Build your first land**](guide/03-make-your-first-land.md)

| 14 lands | 28 kinds of wild creatures | 31 chapters | 44,000 lines of source | 0 model files for the lands |
| :---: | :---: | :---: | :---: | :---: |

**On this page:** [The 14 lands](#the-14-lands) · [Which file makes what](#which-file-makes-what) · [Why it looks so good](#why-it-looks-so-good) · [Creatures](#creatures) · [Living details](#living-details) · [Spells](#spells) · [Michiru and Jiku](#michiru-and-jiku) · [Walk through it yourself](#walk-through-the-world-on-your-own-computer) · [Your world on ISEKAI ZERO](#put-your-own-world-on-isekai-zero) · [All chapters](#all-chapters) · [Questions](#questions) · [Licence](#licence)

## The 14 lands

Under each picture stand the JavaScript files that build this land, and how big they are together. It is counted the same way as in the film above.

| ![A castle with blue roofs across a lake](guide/images/land-aster.jpg)<br>**1. Lake Aster**<br>A castle across the water<br>**<!--size:aster-->13 files, 237 KB<!--/size-->** | ![A giant ring in front of the setting sun](guide/images/land-sunreach.jpg)<br>**2. Sunreach Isles**<br>Red rock over a sea of clouds<br>**<!--size:sunreach-->12 files, 226 KB<!--/size-->** | ![A gigantic glowing tree by a dark lake](guide/images/land-veil.jpg)<br>**3. The Veil**<br>A glowing tree at night<br>**<!--size:veil-->14 files, 247 KB<!--/size-->** |
| :---: | :---: | :---: |
| ![Floating islands with ruins and waterfalls](guide/images/land-skysea.jpg)<br>**4. Skysea**<br>Islands in the morning sky<br>**<!--size:skysea-->14 files, 273 KB<!--/size-->** | ![Rays of light fall on coral and white sand](guide/images/land-deep.jpg)<br>**5. Blue Deep**<br>A palace on the sea floor<br>**<!--size:deep-->22 files, 299 KB<!--/size-->** | ![A stone viaduct curves over a turquoise sea](guide/images/land-rail.jpg)<br>**6. Cobalt Line**<br>A railway through the sea<br>**<!--size:rail-->14 files, 283 KB<!--/size-->** |
| ![Stone elephants with castles on their backs](guide/images/land-vale.jpg)<br>**7. Crown Vale**<br>Castles that walk<br>**<!--size:vale-->14 files, 267 KB<!--/size-->** | ![A camp on a hill under the Milky Way](guide/images/land-stars.jpg)<br>**8. Starwatch**<br>A camp under the Milky Way<br>**<!--size:stars-->16 files, 267 KB<!--/size-->** | ![A dark castle under a red sky](guide/images/land-castle.jpg)<br>**9. The Hollow Castle**<br>Storm over black stone<br>**<!--size:castle-->10 files, 201 KB<!--/size-->** |
| ![A white dragon in a crater under an eclipse](guide/images/land-nest.jpg)<br>**10. Dragonfall Caldera**<br>An eclipse and a dragon<br>**<!--size:nest-->16 files, 219 KB<!--/size-->** | ![A town of timber houses at dusk](guide/images/land-village.jpg)<br>**11. Lanternwick**<br>A town at dusk<br>**<!--size:village-->14 files, 261 KB<!--/size-->** | ![An ice palace between frozen waterfalls](guide/images/land-frost.jpg)<br>**12. Aurorafall Fjord**<br>An ice palace<br>**<!--size:frost-->9 files, 186 KB<!--/size-->** |
| ![A red wooden inn among cherry trees](guide/images/land-spring.jpg)<br>**13. Hanamori Springs**<br>An inn among cherry trees<br>**<!--size:spring-->11 files, 222 KB<!--/size-->** | ![A library in a giant tree at night](guide/images/land-wood.jpg)<br>**14. The Starleaf Archive**<br>A library in a forest<br>**<!--size:wood-->11 files, 179 KB<!--/size-->** | **All 14 lands together,**<br>with every creature and spell<br><br>**<!--size:world-->2,194 KB<!--/size-->**<br><br>about half of one screenshot |

### All of it together

| What | Size |
| --- | ---: |
| What only one land uses: its buildings, its secrets, its own plants and sky | <!--size:lands-->1,294 KB<!--/size--> |
| What several lands share: ground, light, water, trees, grass, the final picture | <!--size:shared-->493 KB<!--/size--> |
| 28 kinds of wild creatures | <!--size:creatures-->309 KB<!--/size--> |
| The seven spells | <!--size:spell-->76 KB<!--/size--> |
| Other magic: dodging, two signs together, things that light up when you touch them | <!--size:magic-->22 KB<!--/size--> |
| **All 14 lands, creatures and magic** | **<!--size:world-->2,194 KB<!--/size-->** |

> **14 whole lands are about half as big as one screenshot.** One Full HD screenshot (PNG) of Lake Aster is 4.2 MB.

This is our own code, without the 3D library three.js. The full game also loads its characters, music and story films.

**Why is the total smaller than all the lands added up?** Because they share. The files for grass, mountains and light, for example, work in many lands. In the total every file counts only once, and small helpers such as birds and butterflies are in it too. To be sure, we opened each land in a browser that notes which files really run.

[Chapter 19](guide/19-the-fourteen-lands.md) tells the idea, the colours and the best trick of every land.

## Which file makes what

The film shows Lake Aster, in the order in which its parts stand on each other. The film also lies here as a file, [build-aster.mp4](guide/films/build-aster.mp4), or start the explorer and press **B** to see it live from the real code.

| Step | The file | What it does | Read more |
| :---: | --- | --- | --- |
| 1 | [world.js](src/world.js) | Opens an empty scene, calls all the others, draws each frame | [Chapter 2](guide/02-how-it-is-built.md) |
| 2 | [route.js](src/route.js), [meadow.js](src/scenery/meadow.js) | **The ground.** One function answers "how high is it here?". Feet, trees, paths and the map all ask it, so nothing floats | [Chapter 4](guide/04-ground-and-paths.md) |
| 3 | [horizon.js](src/scenery/horizon.js) | **Mountains, far woods, floating rocks** and the sky | [Chapter 11](guide/11-skies-clouds-and-weather.md) |
| 4 | [lake.js](src/scenery/lake.js) | **The lake.** One flat surface. Its shader knows how deep the ground below is and turns sand into turquoise and deep blue | [Chapter 10](guide/10-water.md) |
| 5 | [citadel.js](src/scenery/citadel.js) | **The castle and the bridge.** Walls, towers and roofs from simple shapes, joined into a few meshes | [Chapter 13](guide/13-buildings-and-props.md) |
| 6 | [nearlands.js](src/scenery/nearlands.js) | **Windmills,** fences, bushes and butterflies | [Chapter 13](guide/13-buildings-and-props.md) |
| 7 | [relics.js](src/scenery/relics.js) | **Old stone gates** and other places to discover | [Chapter 13](guide/13-buildings-and-props.md) |
| 8 | [grove.js](src/scenery/grove.js) | **Trees** with bark and leaves that move in the wind | [Chapter 9](guide/09-grass-trees-and-flowers.md) |
| 9 | [meadow.js](src/scenery/meadow.js), [turf.js](src/scenery/turf.js) | **Flowers, stones and grass** | [Chapter 9](guide/09-grass-trees-and-flowers.md) |
| 10 | [scenes/aster.js](src/scenes/aster.js) | **Wheat, walls, reeds, a pier:** what makes a place feel used | [Chapter 19](guide/19-the-fourteen-lands.md) |
| 11 | [toon.js](src/cast/toon.js), [sunlight.js](src/cast/sunlight.js) | **Colour and light.** Coloured shadows, soft steps, the shade of clouds | [Chapter 6](guide/06-painted-surfaces.md) |
| 12 | [lens.js](src/real/lens.js) | **The final picture:** glow, ink, light shafts, film curve | [Chapter 7](guide/07-the-final-picture.md) |

`route.js` holds the ground of many lands, so it is not counted in the 13 files of Lake Aster.

### How small is it?

| What | Size |
| --- | ---: |
| The Hollow Stag, with its shape, colours and movements | **14 KB** |
| The castle and its bridge | **33 KB** |
| All 13 files in the film | **237 KB** |
| *To compare: one Full HD screenshot of Lake Aster (PNG)* | *4.2 MB* |

A picture has to store every pixel. Code only stores the idea: "a tower is a cylinder with a cone on top, put twelve of them here". The graphics card does the rest, at any size and from any side. That is why a whole world can be so small, and why you can walk around in it.

## Why it looks so good

The shapes are simple. The beauty comes from what is laid over them, one layer at a time:

| ![Plain grey shapes of castle, bridge, hills and mills](guide/images/apart-0-shapes.jpg) | ![Flat bright colours without shadow or haze](guide/images/apart-1-plain.jpg) | ![Pale blue haze puts the mountains far away](guide/images/apart-3-haze.jpg) |
| :---: | :---: | :---: |
| Only shapes | Flat colour | Shadows and haze |
| ![Paths, forests and snow appear on the hills](guide/images/apart-5-surface.jpg) | ![Calmer colours that belong together](guide/images/apart-6-light.jpg) | ![The finished picture with soft steps of light and a little glow](guide/images/apart-8-full.jpg) |
| Painted surfaces | One shared light | Toon steps and glow |

Five ideas do most of the work:

- **Shadows have a colour.** They are never grey or black. Lake Aster has violet blue shadows and warm edges. Every land has a pair of its own.
- **Haze makes distance.** Far things take on the colour of the sky. One line of code turns a toy into a landscape.
- **Everything shares one light.** One function adds the same sky light, relief and cloud shade to almost every material. So nothing looks as if it came from another game.
- **Light falls in soft steps,** as a painter would do it. The steps fade with distance, so the far view stays calm.
- **One landmark for each land.** You always see where to go, and you remember the place.

Haze really is one line. This is the whole trick:

<!-- code: example -->
```js
scene.fog = new THREE.FogExp2(0xb4d7f1, .00192)   // the colour of the sky near the horizon, and very thin
```

And this is how the lands get their coloured shadows and warm edges. One row for each land: the colour of its shadows, the colour of its edges, how far light spreads, how strong the contrast is.

<!-- code: src/cast/toon.js -->
```js
  [0x8490cb,0xffdc92,.19,1.10], // Aster
  [0xa368ab,0xffad56,.24,1.08], // Sunreach
  [0x6450bc,0x50ffed,.37,1.07], // Veil
```

[Chapter 16](guide/16-one-picture-taken-apart.md) takes one picture apart and explains every layer. In the explorer, press **L** to do it yourself.

## Creatures

https://github.com/user-attachments/assets/8948adab-d5cb-48a0-a522-e7e413b482bd

The Hollow Stag is one file, [stag.js](src/adventure/faded/stag.js), 138 lines long. Its shape, its colours and all its movements are in there. A few helpers that all creatures share do the rest. The film as a file: [build-stag.mp4](guide/films/build-stag.mp4)

A creature is a small text: a few **bones**, some lumps of **clay** that melt into one skin, a few **colours**, and a **pose** function that moves the bones. Here are the bones and the beginning of the clay of the snowman:

<!-- code: src/adventure/faded/simple/land.js -->
```js
  bones:{body:[null,[0,.30,0]],top:['body',[0,.62,0]],armL:['body',[.24,.52,.02]],armR:['body',[-.24,.52,.02]]},
  …
    clay.ball('body',[0,.31,0],[.355,.335,.34]).ball('top',[0,.815,0],[.245,.225,.235],{k:.05})
```

**No animation files.** Walking, drawing back, striking and becoming friendly are numbers from 0 to 1 that go into one function. That is why a creature can stop halfway, turn, or be surprised at any moment. Birds, fish, sheep, great rays and the white dragon are code as well.

| ![A row of small creatures: duck, sunflower, mushroom, crab, tortoise, snowman and kettle](guide/images/made-parade.jpg) | ![A stone elephant with a castle on its back](guide/images/made-elephant.jpg) | ![A white dragon with raised wings sits in lava](guide/images/made-elder.jpg) |
| :---: | :---: | :---: |
| One plain idea for each land | Elephants that carry castles | The dragon of the caldera |

Press **C** in the explorer and creatures build themselves in front of you. [Chapter 15](guide/15-animals-creatures-and-giants.md) shows how to make your own.

## Living details

| ![Clear water over sand, then turquoise, then deep blue, with the castle mirrored in it](guide/images/air-lake.jpg) | ![Tall daisies and lupins in fresh grass](guide/images/ground-grass.jpg) |
| --- | --- |
| **Water** knows its depth, mirrors the shore and foams where it meets stone. [Chapter 10](guide/10-water.md) | **Grass** grows only around you and bends in the wind. [Chapter 9](guide/09-grass-trees-and-flowers.md) |
| ![A campfire between a tent and a small table at night](guide/images/air-fire.jpg) | ![Green and violet curtains of light over an ice palace](guide/images/air-aurora.jpg) |
| **Fire** is noise that rises, coloured by its heat. [Chapter 12](guide/12-fire-lanterns-and-floating-things.md) | **The sky** is a shader. Every land has its own. [Chapter 11](guide/11-skies-clouds-and-weather.md) |

## Spells

https://github.com/user-attachments/assets/f622450a-fb85-4f59-b4c4-8530bbba8cbd

The film shows one spell, the Sun. First in slow motion, on an empty stage. Then the explosion stands still in the air while its parts come in one after the other, each with the file that draws it. At the end you see the same spell at full speed: all of it is over in 3.4 seconds.

This trick needs no extra work. Every effect is worked out from one number, its own age. Hold that number still, and the explosion holds still. The film as a file: [build-sun.mp4](guide/films/build-sun.mp4)

**Why the wait?** For the first second nothing is hit. Light gathers, the land grows dark, the sun holds its breath. Only then does it fall. Without that second it would be just a flash.

### The files behind it

| The file | What it does | Size |
| --- | --- | ---: |
| [casts.js](src/adventure/light/casts.js) | The timing of all seven spells. The Sun is one function in it, 40 lines long | <!--size:src/adventure/light/casts.js-->21 KB<!--/size--> |
| [magic.js](src/adventure/magic.js) | Starts the spells, runs them, lights up the land around them | <!--size:src/adventure/magic.js-->11 KB<!--/size--> |
| [washes.js](src/adventure/light/washes.js) | Light painted on the real ground: circles, pools, cracks | <!--size:src/adventure/light/washes.js-->10 KB<!--/size--> |
| [motes.js](src/adventure/light/motes.js) | Small lights: sparks, glows, the little sun | <!--size:src/adventure/light/motes.js-->9 KB<!--/size--> |
| [ink.js](src/adventure/light/ink.js) | The colours, the noise and what the others share | <!--size:src/adventure/light/ink.js-->7 KB<!--/size--> |
| [solids.js](src/adventure/light/solids.js) | Flames and crystals | <!--size:src/adventure/light/solids.js-->6 KB<!--/size--> |
| [strokes.js](src/adventure/light/strokes.js) | Everything long and thin: beams, blades, threads | <!--size:src/adventure/light/strokes.js-->6 KB<!--/size--> |
| [shells.js](src/adventure/light/shells.js) | Hollow bodies: dome, wave, pillar | <!--size:src/adventure/light/shells.js-->6 KB<!--/size--> |
| **All seven spells** | **8 files, no pictures, no models** | **<!--size:spell-->76 KB<!--/size-->** |

The other spells are made from the same parts, but each has a body of its own:

| ![A crescent of blue light](guide/images/magic-star2.jpg) | ![Long beams of light run from the corners of the picture into a round sign](guide/images/magic-charged.jpg) | ![A violet dome over a pool of light](guide/images/magic-moon.jpg) |
| :---: | :---: | :---: |
| Star | Star, charged | Moon |

[Chapter 17](guide/17-spells-and-effects.md) explains every step with the real code, and shows how to build your first own effect. In the explorer, press **1** to **7** to cast them.

## Michiru and Jiku

![Michiru, seen from behind with a white hat and long dark hair, and her small black cat Jiku look over Lake Aster to the castle](guide/images/pair-aster.jpg)

Michiru and her cat Jiku are the heroes of the game. **Their 3D models are in [src/models/](src/models), with the 14 people of the lands.** You may look at them and learn from them, but not use them in something of your own. The great bosses are not here. Everything you see around the two is code, and all of that is here.

[Chapter 22](guide/22-characters.md) explains how a finished 3D model gets the same light as the world, so that it does not look like a sticker, and how it walks without sliding feet. You can use it with a character of your own.

## Walk through the world on your own computer

This repository holds an **explorer**: a page on which you walk and fly through all 14 lands, watch them build themselves and cast the spells. It is the world only, without the heroes, the story and the fights of the game.

1. Install [Node.js](https://nodejs.org), version 20 or newer.
2. At the top of this page press **Code → Download ZIP**, and unpack the file.
3. Open **Terminal** on a Mac, or **Command Prompt** on Windows. Type `cd` and a space (on Windows `cd /d` and a space), drag the unpacked folder into the window and press Enter.
4. Type these two lines, one after the other:

   ```sh
   npm install
   npm start
   ```

5. Open <http://localhost:4173> in your browser. The first land takes a few seconds.

The page runs only on your computer. **Ctrl + C** in the same window stops it. If something does not work, look at the [common mistakes](guide/01-start-here.md#common-mistakes).

| Key in the explorer | What it does |
| :---: | --- |
| **B** | The land builds itself again. In Lake Aster with the name of every file |
| **C** | A creature builds itself in front of you |
| **L** | Take the picture apart, one layer at a time |
| **T** | The film camera flies through the land |
| **F** | Fly |
| **1** to **7** | Spells |
| **[** and **]** | The land before, the next land |

**For builders**, two more commands:

| Command | What it does |
| --- | --- |
| `npm run tutorial` | Shows the land you build in [chapter 3](guide/03-make-your-first-land.md), step by step, on <http://localhost:4174> |
| `npm test` | Checks all lands, camera flights and spells, and walks through the palace, the throne hall, the train and the caldera, without a browser |

**Four ways to begin**

| If you want to | Start with |
| --- | --- |
| Understand why it is pretty | [One picture taken apart](guide/16-one-picture-taken-apart.md), 15 minutes |
| Build something at once | [Make your first land](guide/03-make-your-first-land.md): lake, castle and windmill from an empty file, in 12 steps |
| Make a game like this with an AI | [Making it with AI](guide/29-making-it-with-ai.md): how one person and an AI went from an early version to this in ten days |
| Let others play your world | [Put your world on ISEKAI ZERO](guide/28-test-and-release.md#put-your-world-on-isekai-zero), in six steps |

## Put your own world on ISEKAI ZERO

The game runs as an app on [ISEKAI ZERO](https://www.isekaizero.ai), and yours can too. A world made with this guide is only a page and a script, so it fits as it is.

| 1. Build | 2. Add one button | 3. Create | 4. Upload | 5. Go live |
| :---: | :---: | :---: | :---: | :---: |
| One command packs your own land into a folder | It opens the ISEKAI ZERO menu. Every app needs it | **Create → Apps** on ISEKAI ZERO, start from **Blank** | Put the files into **Frontend** and press **Preview** | Run the **App check**, then press **Go live** |

**Or let your AI build it.** Connect Claude Code, Claude, ChatGPT or another AI tool to the **ISEKAI ZERO MCP**. It can then write the game with you, create the app, upload it and give you a preview link. This game is built that way.

```sh
claude mcp add --transport http isekai-zero https://mcp.isekaizero.ai/api/mcp
```

> *"Read chapter 3 of the guide. Build a land of my own with me: a harbour at night, with a lighthouse and fog. Then put it on ISEKAI ZERO and give me the preview link."*

[**Connect your AI, with more to say to it**](guide/28-test-and-release.md#or-let-your-ai-do-it-the-isekai-zero-mcp) · [**All steps by hand, with the code of the button**](guide/28-test-and-release.md#put-your-world-on-isekai-zero) · [Apply for Apps](https://www.isekaizero.ai/apps/alpha) · [Official guide and SDK](https://www.isekaizero.ai/apps/sdk) · [Content policy](https://docs.isekaizero.ai/books/creators-guides/page/apps-content-policy)

Apps are experimental and in closed alpha (30 December 2026): you have to apply and be approved before you can make one.

## All chapters

| First steps and the look | What stands in the world | The game around it |
| --- | --- | --- |
| 1. [Start here](guide/01-start-here.md) | 9. [Grass, trees and flowers](guide/09-grass-trees-and-flowers.md) | 20. [Fast on every device](guide/20-fast-on-every-device.md) |
| 2. [How it is built](guide/02-how-it-is-built.md) | 10. [Water](guide/10-water.md) | 21. [Walking, flying and touch](guide/21-walking-flying-and-touch.md) |
| 3. [Make your first land](guide/03-make-your-first-land.md) | 11. [Skies, clouds and weather](guide/11-skies-clouds-and-weather.md) | 22. [Characters](guide/22-characters.md) |
| 4. [Ground and paths](guide/04-ground-and-paths.md) | 12. [Fire, lanterns, floating things](guide/12-fire-lanterns-and-floating-things.md) | 23. [Quests, fights and bosses](guide/23-quests-fights-and-bosses.md) |
| 5. [Light and shadow](guide/05-light-and-shadow.md) | 13. [Buildings and props](guide/13-buildings-and-props.md) | 24. [Story and films](guide/24-story-and-films.md) |
| 6. [Painted surfaces](guide/06-painted-surfaces.md) | 14. [Rooms of their own](guide/14-rooms-of-their-own.md) | 25. [Sound and music](guide/25-sound-and-music.md) |
| 7. [The final picture](guide/07-the-final-picture.md) | 15. [Animals, creatures and giants](guide/15-animals-creatures-and-giants.md) | 26. [Interface](guide/26-interface.md) |
| 8. [Materials without images](guide/08-materials-without-images.md) | 16. [One picture taken apart](guide/16-one-picture-taken-apart.md) | 27. [Saves, friends and AI people](guide/27-saves-friends-and-ai-people.md) |
| **Working on your own** | 17. [Spells and effects](guide/17-spells-and-effects.md) | 28. [Test and release](guide/28-test-and-release.md) |
| 29. [Making it with AI](guide/29-making-it-with-ai.md) | 18. [Camera and composition](guide/18-camera-and-composition.md) | |
| 30. [Recipes and mistakes](guide/30-recipes-and-mistakes.md) | 19. [The fourteen lands](guide/19-the-fourteen-lands.md) | |
| 31. [Words](guide/31-words.md) | | |

## What is in this repository

| Folder | What |
| --- | --- |
| [guide/](guide/README.md) | The 31 chapters with their pictures |
| [guide/films/](guide/films) | The three building films, taken from the running world |
| [guide/explorer/](guide/explorer) | The page that lets you walk through the lands and watch them being built |
| [guide/examples/](guide/examples) | The small land of chapter 3, one idea at a time |
| [src/](src) | The source of the world as it is in the game, without its story texts |
| [src/models/](src/models) | The 3D models of Michiru, Jiku and the 14 people. Not free to use |

## Questions

**Is it really only code?** The world is: lands, animals, creatures, spells, wind and water. There are two small exceptions, both packed as text: a painted face for the traders of Lanternwick, and the shapes of one creature, the Windback beetle, which were drawn in a design program. The characters are 3D models, and the music, the voices, the story films and the painted buttons of the game were made with other tools. None of those are here. [The honest list](guide/01-start-here.md#what-is-code-and-what-is-not)

**What do I need to know before I start?** A little JavaScript. [Chapter 3](guide/03-make-your-first-land.md) begins with an empty file, and [chapter 31](guide/31-words.md) explains the technical words.

**Does it run on a phone?** Yes, the game does. [Chapter 20](guide/20-fast-on-every-device.md) shows what that takes.

**Which library is used?** [three.js](https://threejs.org), nothing else. [esbuild](https://esbuild.github.io) only packs the files.

**May I use the code in my own game?** Yes, also in one you sell. The characters, names and story are not part of that, see below.

**Why is the story missing?** So that nothing is spoiled. The diary texts of the places are left blank in this copy.

## Licence

The code and the texts of this repository are under the [MIT License](LICENSE). These are not part of it: the names and characters of the game, the 3D models in [src/models/](src/models), the picture that shows Michiru and Jiku, the story and place texts, and the small painting in `src/realms/trader-face.js`. Parts by others are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
