# 2. How it is built

This chapter shows how the whole program fits together: what happens from the moment you choose a land until its first picture, what happens in every frame after that, and where each part of the source lives. After it you can find any part of Ardora by yourself.

![Lake Aster from high above: a green island with paths and red trees, a lake around it, a white castle with blue roofs and mountains behind](images/build-above.jpg)

**In short**

- There is one canvas, one renderer and one land at a time. Going somewhere else throws the old land away and builds the new one.
- One function, `makeWorld` in [src/world.js](../src/world.js), builds a land from beginning to end and hands back a `draw` function.
- The ground is a function, not an object: `ground(x,z)` answers "how high is it here?". Feet, grass, trees, houses and cameras all ask the same one.
- A land is a row of data plus a builder. Its finest details and its look live in a second file, the art layer.
- All parts share one small object called `world`. Whoever gets it can add things to the land.
- three.js is used directly. There is no game engine, no physics engine and no editor. esbuild turns the source into one script.

**Files**

| File | What it does |
| --- | --- |
| [src/world.js](../src/world.js) | Builds one land, draws each frame, cleans up |
| [src/route.js](../src/route.js) | Height of the ground, paths, the current land |
| [src/regions.js](../src/regions.js) | The first eight lands as data: names, places, texts |
| [src/realms/install.js](../src/realms/install.js) | Adds the six later lands to that list |
| [src/scenes/index.js](../src/scenes/index.js) | The list of art layers, in the same order |
| [src/cast/prepare.js](../src/cast/prepare.js) | Waits for the graphics card before the first picture |
| [src/cast/sunlight.js](../src/cast/sunlight.js) | Gives every ordinary material the shared light |
| [src/real/lens.js](../src/real/lens.js) | Turns the drawn land into the final picture |
| [guide/explorer/explore.js](explorer/explore.js) | The smallest complete program around a land |

## The idea: a stage that is rebuilt

Think of a theatre with one stage. When the scene changes, the curtain falls, everything is carried out, and the next scene is built from nothing. You never have two scenes on the stage, so each one may use all the space and all the light.

Ardora works like that. The curtain is a page with a painting. Behind it one land is thrown away and the next one is built, from code, in the browser of the player. On the computer used for this guide that building takes between 0.2 and 1.6 seconds. There is no file to download for it.

This has three good effects:

1. **Each land can spend the whole budget.** Nothing else is in memory.
2. **Lands cannot break each other.** They share tools, but no objects.
3. **Nothing has to be streamed.** Open worlds need clever code that loads pieces while you walk. Here you can walk about 240 metres from side to side, and what you see behind it is scenery you never reach.

The price is a short wait between two lands. [Chapter 20](20-fast-on-every-device.md#ask-for-all-shaders-before-the-first-picture) shows how that wait is kept from freezing the page.

## What you need to know about three.js

| Word | What it is |
| --- | --- |
| Canvas | The rectangle in the page that the graphics card draws into |
| Renderer | The three.js object that talks to the graphics card. It owns all the memory there |
| Scene | A tree of everything that exists in the land |
| Mesh | One thing that is drawn: a shape (geometry) with a surface (material) |
| Shader | A small program that runs on the graphics card. One part places the corners of a shape, another colours its pixels |
| Uniform | A value you hand to a shader, such as the time |
| Draw call | One order to the graphics card: "draw this mesh". See [chapter 20](20-fast-on-every-device.md) |

The simplest program that has all of it:

<!-- code: example -->
```js
import * as T from 'three'

const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(58, innerWidth / innerHeight, 0.08, 1400)

const sun = new T.DirectionalLight(0xffe7ba, 2.3)
sun.position.set(-160, 155, -110)
scene.add(sun, new T.HemisphereLight(0xe2f3ff, 0xcfb2ae, 1.9))

// The ground is a function. The mesh below only draws what it says.
const ground = (x, z) => 2 * Math.sin(x * 0.1) * Math.cos(z * 0.1)
const shape = new T.PlaneGeometry(200, 200, 100, 100).rotateX(-Math.PI / 2)
const points = shape.attributes.position
for (let i = 0; i < points.count; i++) {
  points.setY(i, ground(points.getX(i), points.getZ(i)))
}
shape.computeVertexNormals()
scene.add(new T.Mesh(shape, new T.MeshLambertMaterial({ color: 0x6a9a3f })))

const hero = { x: 0, z: 40 }
renderer.setAnimationLoop(() => {
  hero.z -= 0.03
  // Eyes are 1.72 m above the ground, wherever she walks.
  camera.position.set(hero.x, ground(hero.x, hero.z) + 1.72, hero.z)
  renderer.render(scene, camera)
})
```

Everything in this chapter is that program with more in it. The field of view of 58 degrees, the near limit of 8 centimetres and the eye height of 1.72 metres are the real values.

## Why no engine

An engine such as Unity or Unreal brings an editor, physics, a file format for levels, and much more. Ardora needs little of that:

| An engine brings | Here it is |
| --- | --- |
| A level editor | Functions. A fence is a loop that asks `ground(x,z)` for each post |
| A physics engine | The height function plus a list of circles that stop you. `stepBody` in [src/cast/stride.js](../src/cast/stride.js) does the walking |
| Asset import | There are no assets to import for the lands |
| A renderer | three.js, with its own hooks used to change the light and the final picture |
| Tests that need the editor | Plain Node scripts that walk through the land, see [chapter 28](28-test-and-release.md) |

It works because the rules of the world are simple and because everything is text. Text can be searched, compared and checked by a script. It can also be written by an AI, which is how this game was made. The other side is honest too: there is no tool to drag a tree one metre to the left. You change a number, reload and look.

## Which land are we in

Before anything is built, [src/route.js](../src/route.js) has to know the land. It keeps that in a few exported variables:

<!-- code: src/route.js -->
```js
export let region=0,below=false,overland=null
export function useLandscape(field){overland=field}
// A room of its own under this land: 'vault', 'throne', 'train' or none.
export function cellar(room){below=room||false}
```

- `region` is the number of the land, 0 to 13.
- `below` is the name of a room, or `false`.
- `overland` is the landscape of the High Road, the long road between the lands, or `null`.

`setRegion(id)` does the main work. It picks the places of the land, turns the points of the paths into smooth curves, and fills two tables:

| Table | Size | What it answers |
| --- | --- | --- |
| `pathField` | 1041 × 1041 numbers, one every 25 cm | `trail(x,z)`: how many metres to the nearest path, at most 12 |
| `heights` | 409 × 409 numbers over 272 m, one every 67 cm | `ground(x,z)`: how high the land is here |

A table is much faster to ask than the formula behind it, and the terrain mesh is made from the same points. So her feet never sink in and never float. `ground` also decides about rooms:

<!-- code: src/route.js -->
```js
export function ground(x,z){
  if(overland)return overland.ground(x,z)
  if(below)return below==='throne'?throneFloor(x,z):below==='train'?trainFloor(x,z):vaultFloor(x,z)
  if(region===4&&z<=-47){const y=palaceFloor(x,z);if(y!==null)return z>-56?Math.max(y,seabed(x,z)):y}
  return seabed(x,z)
}
```

One question, four possible answers: the road, a room, the Dragon Palace of Blue Deep, or the plain land. Nobody who asks has to know which one it was. [Chapter 4](04-ground-and-paths.md) takes the height function apart.

> The order matters. Call `setRegion`, then `cellar` or `useLandscape`, and only then `makeWorld`. The function `open` in the [explorer](explorer/explore.js) does exactly this.

## A land is a row of data and a builder

The first eight lands stand in [src/regions.js](../src/regions.js) as plain data: a name and five places (those of Lake Aster stand in `route.js`). The diary texts of the places are left blank in this copy. Their shapes and builders are chosen by number inside `route.js` and `world.js`. That was fine for eight lands. It does not scale well, because each new land needs a change in several files.

The six later lands do it better. All that is special about them stands in their own row, and one file adds them:

<!-- code: src/realms/install.js -->
```js
regions.push({...castle,build:keep},{...nest,build:volcano},{...village,build:town},
  {...frost,build:fjord},{...spring,build:baths},{...wood,build:archive})
```

`castle` is the data, `keep` is the function that builds it. A row can hold these fields:

| Field | Meaning |
| --- | --- |
| `name`, `subtitle`, `intro`, `epilogue` | Words for the player |
| `sites` | The five places: `x`, `z`, name and text |
| `roads` | Paths as lists of points between two places. Number 5 is the start of the land |
| `height(x,z)` | The shape of the ground, as a formula |
| `fog` | Colour and thickness of the haze |
| `sun` | Colour and strength of the sun |
| `hemi` | Light from the sky, light from the ground, strength |
| `build(world)` | The builder |

This is the whole light and ground of Lanternwick:

<!-- code: src/realms/village-data.js -->
```js
  height(x,z){
    const fade=(a,b,t)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
    const r=Math.hypot(x*1.336,z-19)
    return 5+9.5*fade(40,74,z)+fade(44,66,r)*(1.15*Math.sin(x*.165)+.88*Math.cos(z*.193))-22*fade(66,82,r)
  },
  startPitch:-.163,fog:[0xffab84,.0061],sun:[0xffbf81,2.38],hemi:[0xffdac2,0x9987b1,1.69],
```

Read the height from left to right. The town stands at 5 metres. Toward the start, from z 40 to z 74, the land climbs 9.5 metres, so you arrive on a hill and look down. Outside a circle of about 44 metres small waves begin. At 66 to 82 metres the land drops by 22 metres, and that is the edge.

![The roofs of Lanternwick at sunset, a windmill and a clock tower in front of a violet sky](images/build-village.jpg)

## The art layer

The second half of a land is a file in `src/scenes/`. It has three exports, and every land follows the same contract:

| Export | What it is |
| --- | --- |
| `look` | Numbers for the final picture: exposure, glow, saturation, strength of the toon bands |
| `shots` | Three or four camera flights through the land |
| `enrich(world)` | Adds meshes. Returns a function that is called in every frame, or `null` |

<!-- code: src/scenes/index.js -->
```js
// Region order. The High Road is kept apart because it has no region index.
export const scenes=[aster,sunreach,veil,skysea,deep,rail,vale,stars,castle,nest,village,frost,spring,wood]
export {road}
export const sceneOf=(region,overland)=>overland?road:scenes[region]
```

Why two files for one land? The builder in `scenery/` or `realms/` makes the place itself. The art layer makes it rich, has a fixed budget and a check of its own, and several people or agents can work on different lands at the same time without touching one file together.

How much the art layer does differs. In Crown Vale it builds the valley floor in the distance, the cliffs, the pine woods, the stone walls and the flock:

| Without the art layer | With it |
| --- | --- |
| ![A stone elephant with a castle on its back stands in empty white haze](images/build-no-art.jpg) | ![The same elephant stands in a green valley with pine woods and high cliffs behind it](images/build-full.jpg) |

You can see this yourself: open a land in the explorer and press **L** until it says "Without the art layer".

## makeWorld from first line to last

`makeWorld(canvas,existing,party,audio,game,inside)` gets the canvas, the renderer of the land before (if there was one) and the parts of the game that must reach into the picture. The explorer passes `null` for `party`, `audio` and `game`. That the function still works is no accident: every use is written as `party?.` or behind an `if`.

```mermaid
flowchart TD
  A[setRegion: paths and heights] --> B[Renderer: take the old one or make it]
  B --> C[Scene, camera, haze, sun, sky light]
  C --> D[world object and block function]
  D --> E[The land itself: road, room or builder]
  E --> F[Shadow map settings]
  F --> G[Trees, grass, keepsakes]
  G --> H[Details and art layer]
  H --> I[Shared light on every material]
  I --> J[Lens: the final picture]
  J --> K[Drone, resize, shader preparation]
  K --> L[draw is ready to be called]
```

### 1. The renderer is kept

<!-- code: src/world.js -->
```js
  const area=regions[region],mobile=matchMedia('(pointer: coarse)').matches||canvas.clientWidth<740
  const renderer=existing||new T.WebGLRenderer({canvas,antialias:!(party&&mobile&&party.quality()==='smooth'),alpha:false})
```

A browser allows a page only a limited number of WebGL contexts, and making one is slow. So the renderer moves from land to land. `mobile` is true on a touch screen or in a window narrower than 740 pixels. It is decided once for each land and handed to everybody.

### 2. Haze, sun and sky light

A land has two lights that reach everything: a `DirectionalLight` for the sun or moon and a `HemisphereLight` for the sky above and the ground below. The later lands take the values from their row, the first eight from lists in this function. The haze is a `FogExp2`, which gets thicker with distance. Its colour is important, because everything far away ends in it. [Chapter 5](05-light-and-shadow.md) has the details.

### 3. Things that stop you

<!-- code: src/world.js -->
```js
  const obstacles=[],block=(x,z,r,height=Infinity,over)=>{
    const base=ground(x,z)
    // A solid with no height given still ends somewhere. "over" is where she can
    // fly across it. It is no platform, so nobody lands on empty air.
```

Every builder calls `block(x,z,r,height)` for each thing you cannot walk through. A solid is always an upright cylinder. A wall is a row of them. `r+.32` adds the width of her body, so the walking code can treat her as a point. Lake Aster has 787 of these, Skysea 1,405.

### 4. The `world` object

Now one object collects what builders need. This is the most important object in the program:

| Field | What it is | Who sets it |
| --- | --- | --- |
| `scene`, `renderer` | The three.js objects | `makeWorld` |
| `ground`, `trail`, `sites` | Height, distance to a path, the five places | `route.js` |
| `block`, `obstacles` | The function and the list from above | `makeWorld` |
| `clock` | `{value: seconds}`. Shaders hold this same object, so one line moves all wind and water | `draw` sets the value |
| `tex` | One small tiling noise picture, made in code | `noiseMap()` in [horizon.js](../src/scenery/horizon.js) |
| `mobile` | Phone or not | `makeWorld` |
| `sun` | The directional light, so that an art layer may recolour it | `makeWorld` |
| `look`, `chroma` | The numbers for the final picture | the `look` of the art layer |
| `night` | Whether it is the clear night of Starwatch | `makeWorld` |
| `pigments` | Shadow colour and rim colour of the land | [toon.js](../src/cast/toon.js) |
| `glow` | A second scene for spells, drawn with its own depth handling | [glow.js](../src/real/glow.js) |
| `trees` | Where the big trees stand | `forest()` in `world.js` |
| `touched` | When something was last touched | the game |
| `party`, `prompt`, `chime` … | Doors into the game. `null` or missing in the explorer and in the checks | the game |

Some builders add a field that others then use:

| Field | Meaning | Example |
| --- | --- | --- |
| `volume` | A cloud that the lens draws as a real volume | Skysea, Sunreach |
| `canopy` | Called with the camera to thin out distant trees | [grove.js](../src/scenery/grove.js) |
| `reflect` | Called before the picture to draw a mirror image | Aurorafall Fjord |
| `alsoAsk` | Extra shaders that must be ready before the first picture | Cobalt Line, Aurorafall Fjord |

An object that everybody may write into is not the cleanest design. It is a practical one: a builder needs one parameter, a check can hand in a small imitation of it, and you can print it to see what a land consists of. In the explorer, type `explorer.inner` in the console of the browser (in one of the 14 lands; in the rooms it is empty).

### 5. The land itself

<!-- code: src/world.js -->
```js
  if(overland)scenery=highroad(world)
  else if(inside)scenery=inside==='throne'?throneHall(world):inside==='train'?trainRoom(world):vault(world)
  else if(area.build)scenery=area.build(world)
  else if(region<3){
    reveal=horizon(scene,tex,clock,party)
    clearLake=dusk?cloudSea(world):lake(world)
    drift(world)
  }else if(region>=5){
    if(region<7)environment=daylight(world)
    scenery=region===5?buildSealine(world):buildPanoramas(world)
    grass=meadow(world)
  }else{
    environment=sky?buildSkysea(world):buildDeep(world)
    rays=migration(scene,deep,sun.position)
  }
```

This is the switchboard. Each branch adds meshes to the scene and keeps a function for later. That is the pattern of the whole program:

> **Build once, return a small function that moves it.** The builder may be slow and may allocate as much as it likes. The function it returns runs sixty times a second and must be cheap.

### 6. Shadows

The sun looks at a square of 238 metres and draws the shadows of the whole land into one map, once. `autoUpdate=false` tells three.js not to repeat it. This single line saves drawing the land a second time in every frame. See [chapter 20](20-fast-on-every-device.md#one-shadow-map-drawn-once).

### 7. Details, then the shared light

The order here is the one to remember. First everything is added:

<!-- code: src/world.js -->
```js
export function sceneDetails(world,index){
  const animate=(index<5?nearlands:index<10?farlands:heartlands)(world,index)
  const blades=index<8&&index!==4?turf(world):null
  const birds=[0,1,3,5,6].includes(index)?swifts(world,index):null
  const art=sceneOf(index).enrich(world)
```

Then the light goes over all of it:

<!-- code: src/world.js -->
```js
  const lighting=(party||world.real)&&sunlight(world,region,overland?[]:obstacles)
  if(world.real)gradeShaders(scene)
  const finish=world.real?lens(world):finishFrame(world)
```

- `sunlight` walks once through the scene. Every solid Lambert, Phong or Standard material it finds gets the same extra shader code: painted light bands, coloured shadows, drifting cloud shade. Transparent materials and those marked `userData.real=false` or `userData.own` are left alone. It also paints soft dark spots under all `obstacles`.
- `gradeShaders` adds the exposure curve to hand-written shaders, so that a sky and a wall react alike.
- `lens` makes the final picture: it draws the land into a texture and develops it like a photograph.

It follows that **something you add to the scene later does not get the shared light**. Add your meshes inside the builder or in `enrich`, even if they are invisible at first.

`finishFrame` in [finish.js](../src/cast/finish.js) is the older, simpler final picture. It is kept for a painted mode.

### 8. The last pieces

The drone gets its shots, `resize` picks the number of pixels, a `ResizeObserver` watches the canvas, and `preparation` collects every shader that will be needed. Then `makeWorld` returns a small object:

<!-- code: src/world.js -->
```js
  const api={get stale(){return stale},view:null,pin:false,prepared:shaders.ready,draw,renderer,dispose,obstacles,drone,scene,stats:meter.stats,begin:meter.begin,reset:meter.reset}
  return api
```

Outside code sees `prepared`, `draw`, `dispose`, a few lists and the frame meter. All else stays inside.

## The loop around it

The world does not draw itself. The program around it calls it. This is the loop of the explorer:

<!-- code: guide/explorer/explore.js -->
```js
function frame(ms){
  requestAnimationFrame(frame)
  if(hold||!world.prepared(hero))return
  const dt=before?Math.min(.1,(ms-before)/1000):0;before=ms;time+=dt
  if(touring&&!world.drone.active()){touring=false;buttons()}
  if(!touring&&!playing)move(dt)
  …
  else draw(time,dt)
  document.body.classList.remove('waiting')
}
```

1. The browser calls `frame` before it paints, usually 60 times a second.
2. While the shaders are not ready, nothing is drawn.
3. `dt` is the time since the last frame in seconds. It is never more than a tenth of a second. If the page was asleep for a minute, she does not jump a minute ahead through a wall.
4. Movement first, then the picture. While the building film of Lake Aster plays, the film moves the camera and nobody walks.

The loop of the game (`src/main.js`, in the game, not in this repository) is the same with more cases: a paused page, a talk, a film, saving after she stood still.

## One frame

`draw(time,hero,visited,dt)` is one long function on purpose. The order inside it is the design:

```mermaid
flowchart TD
  A[Pick the resolution] --> B[Set the clock, put the camera at her eyes]
  B --> C[Field of view for this window]
  C --> D[Large movers: rays, train, builder of the land]
  D --> E[Characters, then the camera behind them or the drone]
  E --> F[Small life: animals, grass near the eye, birds, art layer]
  F --> G[Mirror images: water and ice]
  G --> H[Meadow, stones, distant trees]
  H --> I[Small moving shadow of the characters]
  I --> J[Lens: land, glow, ink, exposure]
```

| Step | Why it is at this place |
| --- | --- |
| Resolution | It may change the size of the canvas, and that empties it. So it comes first |
| Clock and camera | Everything below asks where the eye is and what time it is |
| Large movers | A train carries the rider, so it must move before she is placed |
| Characters, then camera | The camera follows her, so she must stand where she will be seen. The drone lends her its path before she is posed and moves the camera after |
| Small life | It reacts to the final camera: grass is laid around the eye, not around where the eye was |
| Mirror images | They show the world, so the world must have moved already |
| Shadow of the characters | It needs the final pose |
| Lens | Last. Nothing may change after it |

Here is the end of it in the source:

<!-- code: src/world.js -->
```js
    details(time,camera,hero)
    world.reflect?.(time,camera)
    environment?.(time,sky?camera.position:camera,visited)
    grass?.(camera);relics?.(time,visited)
    gate=Math.min(1,gate+(visited.size===5?dt*.22:0))
    reveal?.(gate,time)
    meter.simulationDone()
    lighting?.update(time,stage?.on?stage.centre:hero,scale)
    finish.draw(camera,quality,scale)
    shaders.drawn()
```

`meter.simulationDone()` splits the time: before it the processor works, after it mostly the graphics card. [Chapter 20](20-fast-on-every-device.md#measure-first) uses these numbers.

### The field of view changes with the window

<!-- code: src/world.js -->
```js
    const walking=58+Math.max(0,1.16-camera.aspect)*21
```

`fov` in three.js is the angle from bottom to top. On an upright phone the sides would then be cut off. So a window narrower than 1.16 to 1 gets a wider angle. Lands with something huge in them, such as the train or the great rays, have rules of their own right below this line.

## Changing lands

`dispose()` is the opposite of `makeWorld`. JavaScript cleans up its own memory by itself. Memory on the graphics card is not cleaned by itself. Every geometry, material and texture must be given back with `dispose()`, or each journey makes the game heavier until the browser closes the page.

<!-- code: src/world.js -->
```js
    const trash=new Set([tex])
    scene.traverse(node=>{
      if(node.isInstancedMesh)trash.add(node)
      if(node.geometry)trash.add(node.geometry)
      if(node.skeleton)trash.add(node.skeleton)
```

- It walks through the whole scene and puts everything into a `Set`. A set holds each thing once, so a material shared by twenty meshes is thrown away once.
- It looks for textures in three places: in the fields of a material (`map` and others), in its uniforms, and in uniforms that were added later through `onBeforeCompile`. A comment in the source warns about the last kind: "Pictures handed over in onBeforeCompile are only listed by the renderer."
- Textures that belong to a render target are left out. Their owner disposes them.
- The characters are taken out of the scene first. They travel along.
- The renderer stays.

In the explorer the whole journey is three lines inside `open`: `world?.dispose()`, `setRegion(id)`, `makeWorld(canvas,world?.renderer,…)`.

## Rooms and the road

A room such as the throne hall is not a house inside a land. It is a small world of its own:

![The throne hall: a dark nave with red pillars, lanterns and a shell throne](images/room-throne.jpg)

1. A file with its measures, for example [src/throne-ground.js](../src/throne-ground.js): how wide, how high, where the pillars stand, how high the floor is at any place.
2. A builder that makes the stones from the same measures: [src/scenes/throne.js](../src/scenes/throne.js).
3. A check that walks through it: [src/scenes/check-throne.js](../src/scenes/check-throne.js).

Because floor, stones and check read the same numbers, they cannot disagree. If you move a pillar in the measures, the stone, the wall that stops you and the test all move along. [Chapter 14](14-rooms-of-their-own.md) builds one.

The **High Road** joins all lands on foot, over 5.3 kilometres of paths. It is far bigger than a land, so it brings its own height grid with a point every 2 metres ([landscape.js](../src/adventure/landscape.js)), and a forest that is sorted into cells of 48 metres. In the published game it is switched off with one line, `openRoad` in [network.js](../src/adventure/network.js), and the lands are visited one by one. The explorer can open it: `?land=road`.

## From source to page

The browser could load the source files one by one. That would be about 170 requests. esbuild joins them into one script and makes it small:

<!-- code: guide/explorer/serve.mjs -->
```js
const options={entryPoints:[here+'explore.js'],outfile:dist+'/explorer.js',bundle:true,minify:true,target:'es2020',format:'iife',legalComments:'inline',
  define:{HOSTED:'false',STUDIO:'false',CHAPTERS:'99',LINES:JSON.stringify(lines)},logLevel:'warning'}
```

| Option | Meaning |
| --- | --- |
| `bundle` | Follow all imports and join them |
| `minify` | Short names, no spaces |
| `target:'es2020'` | Write newer JavaScript in a way that browsers from 2020 on understand |
| `format:'iife'` | One script that runs at once, also when you open the page as a file |
| `legalComments:'inline'` | Keep licence texts, three.js needs that |
| `define` | Replace a word by a value while building. `HOSTED` is false here, so code for the hosted game can be left out |

The finished explorer is one script of about 2.5 megabytes, three.js included, for 14 lands, three rooms and the road.

The game has its own build, `src/cast/build.js` (in the game, not in this repository). It makes two editions from one source:

| Edition | What it is | What it is for |
| --- | --- | --- |
| Single file | One HTML page with everything packed inside, characters and pictures too | Play and test on your own computer, without a server |
| Hosted | A small page, the script, and pictures, voices and music as separate files | The real game. A phone only loads what it needs |

The `HOSTED` word decides inside the code, for example whether there is a server for other players.

## A map of the folders

This repository holds the world. The table also names the other folders of the game, so that you know what surrounds it.

| Folder | What is in it | Here? |
| --- | --- | --- |
| the top of `src/` | The core: `world.js`, `route.js`, `regions.js`, `sound.js`, measures of the palace, the throne hall and the train | Most of it |
| `src/scenery/` | What the first eight lands are built of: sky, water, meadows, trees, castles, giants, keepsakes | Yes, 26 files |
| `src/realms/` | The six later lands: a data file and one or more builders each | Yes, 27 files |
| `src/scenes/` | The art layer of each land, the palace, the throne hall, the train, and their checks | Yes, 26 files |
| `src/real/` | Light, final picture, fire, night, clouds | Yes |
| `src/cast/` | Toon colours, sun, birds, small animals, movement, camera. In the game also the heroine and her cat | Part of it |
| `src/adventure/` | Road, vault, spells, wild creatures. In the game also quests, fights and maps | Part of it |
| `src/shared/`, `src/touch/` | Helpers for several folders; how things answer a touch | Part of it |
| `src/people/`, `src/together/`, `src/story/`, `src/home/`, `src/look/`, `src/updates/` | People, other players, story, home page, styles, news | No, except one small shadow helper from `src/people/` |
| `backend/` | The server: rooms, chat, friends | No |

A rule keeps this readable: new scenery goes into `scenery/`, `realms/` or `scenes/`, never to the top of `src/`.

### Where do I find…

| You look for | Start in | Then |
| --- | --- | --- |
| The water of a land | the builder in the table below | [water-optics.js](../src/scenery/water-optics.js) |
| Why a wall looks painted | [sunlight.js](../src/cast/sunlight.js) | [light.js](../src/real/light.js) |
| Why the picture glows | [lens.js](../src/real/lens.js) | `look.glow` in the art layer |
| Where the paths run | `setRegion` in [route.js](../src/route.js) | `roads` in the data file of a later land |
| What stops me here | search for `block(` in the builder | `stepBody` in [stride.js](../src/cast/stride.js) |
| A thing on screen with no idea what it is | `explorer.inner.scene.children.map(o=>o.name)` in the console | search the source for that name |

The last row works because meshes are named. The check of the art layers even refuses a mesh without a name.

| Land | Builder | Art layer |
| --- | --- | --- |
| Lake Aster, Sunreach Isles, The Veil | [horizon.js](../src/scenery/horizon.js), [lake.js](../src/scenery/lake.js), [celestial.js](../src/scenery/celestial.js), [grove.js](../src/scenery/grove.js) | [aster](../src/scenes/aster.js), [sunreach](../src/scenes/sunreach.js), [veil](../src/scenes/veil.js) |
| Skysea | [skysea.js](../src/scenery/skysea.js), [tidewing.js](../src/scenery/tidewing.js) | [skysea](../src/scenes/skysea.js) |
| Blue Deep | [deep.js](../src/scenery/deep.js), [tidewing.js](../src/scenery/tidewing.js) | [deep](../src/scenes/deep.js) and [palace](../src/scenes/palace.js) |
| Cobalt Line | [sealine.js](../src/scenery/sealine.js), [daylight.js](../src/scenery/daylight.js) | [rail](../src/scenes/rail.js) |
| Crown Vale | [panoramas.js](../src/scenery/panoramas.js), [giants.js](../src/scenery/giants.js), [daylight.js](../src/scenery/daylight.js) | [vale](../src/scenes/vale.js) |
| Starwatch | [panoramas.js](../src/scenery/panoramas.js), [starwatch.js](../src/scenery/starwatch.js) | [stars](../src/scenes/stars.js) |
| The Hollow Castle | [castle.js](../src/realms/castle.js) | [castle](../src/scenes/castle.js) |
| Dragonfall Caldera | [nest.js](../src/realms/nest.js) | [nest](../src/scenes/nest.js) |
| Lanternwick | [village.js](../src/realms/village.js) | [village](../src/scenes/village.js) |
| Aurorafall Fjord | [frost.js](../src/realms/frost.js) | [frost](../src/scenes/frost.js) |
| Hanamori Springs | [spring.js](../src/realms/spring.js) | [spring](../src/scenes/spring.js) |
| The Starleaf Archive | [wood.js](../src/realms/wood.js) | [wood](../src/scenes/wood.js) |

## Try it

1. **Meet the world object.** Open the explorer, open the console of the browser and type `explorer.inner`. Look at `obstacles`, `sites` and `trees`. Then type `explorer.world.stats` and walk around: calls and triangles change with the direction you look.
2. **Lift the camera.** In [src/world.js](../src/world.js), in `draw`, find `ground(x,z)+1.72+bob`. Change `1.72` to `6`. Reload. The same land now looks like a model railway. Eye height decides how big a world feels.
3. **Turn the light off.** In `makeWorld`, put `null&&` in front of `(party||world.real)&&sunlight(`. Reload. This is plain three.js light on the same shapes. Put it back.
4. **Add something.** In [src/scenes/aster.js](../src/scenes/aster.js), as the first lines of `enrich(world)`, add a red ball at a place you can see from the start:

<!-- code: example -->
```js
const ball = new T.Mesh(
  new T.SphereGeometry(1.5, 32, 16),
  new T.MeshLambertMaterial({ color: 0xd03030 })
)
ball.name = 'My first thing'
ball.position.set(-6, world.ground(-6, 60) + 1.5, 60)
ball.castShadow = ball.receiveShadow = true
world.scene.add(ball)
world.block(-6, 60, 1.5, 3)
```

It gets painted light and a shadow, and you cannot walk through it, without another line. That is what the shared parts are for. [Chapter 3](03-make-your-first-land.md) goes on from here.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| My new object has plain, smooth light | It was added after `sunlight` had walked through the scene | Add it in the builder or in `enrich`. Hide it with `visible=false` until you need it |
| My object floats or is buried | Its height was typed in as a number | Ask `world.ground(x,z)` at its place |
| The land is right, the floor is that of another place | `makeWorld` ran before `setRegion` or `cellar` | Choose the place first, build second |
| Each journey makes the page slower | Something on the graphics card was not disposed | Keep it in the scene, so that `dispose` finds it, or dispose it yourself. Watch `stats.geometries` and `stats.textures` |
| Everything jumps after the page was in the background | `dt` was the whole pause | Cap it, here at 0.1 seconds |
| An animation runs twice as fast on a new screen | It moves a fixed step in each frame | Multiply with `dt`, or use the clock |
| Water shows the birds where they were a moment ago | The mirror image was drawn before they moved | Keep the order: move, reflect, draw |

**Next:** [3. Make your first land](03-make-your-first-land.md)
