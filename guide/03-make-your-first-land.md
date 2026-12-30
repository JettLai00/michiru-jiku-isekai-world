# 3. Make your first land

In this chapter you build a small land from an empty folder: a meadow with a path, trees in autumn colours, a windmill that turns, a castle on an island, mountains, clouds and a lake that mirrors it all. At the end you walk through it. There is no model file and no picture file, only code. It takes twelve steps. Each step runs by itself, adds one idea and has a picture, so you always know what your screen should show.

![The finished land seen from a hill: a windmill and autumn trees in front, a castle with blue roofs on an island, a stone bridge, wooded hills and snowy mountains](images/first-11.jpg)

**In short**

- You start with an empty folder and end with a land of about 930,000 triangles in 28 draw calls. One picture takes about 4 milliseconds on the laptop used for this chapter.
- One function, `height(x, z)`, decides everything: the ground, where a tree stands, how deep the water is and where you can walk.
- Light and air come before detail. A plain hill in good light looks better than a detailed one in bad light.
- Three small tricks carry the look: noise fixed to the world, light gathered into steps, and round normals for flat leaves.
- The techniques are the ones of the real lands, written shorter and with longer names. At the end you turn the result into a real land of this project.

**Files**

| File | What it does |
| --- | --- |
| [common.js](examples/first-land/common.js) | The toolbox: numbers, dice, noise, shader helpers, the loop |
| [step-1.js](examples/first-land/step-1.js) to [step-12.js](examples/first-land/step-12.js) | One idea each |
| [main.js](examples/first-land/main.js), [index.html](examples/first-land/index.html) | The page with a button for every step |
| [serve.mjs](examples/serve.mjs) | Builds the page and serves it |

## The way

| Step | Its idea |
| --- | --- |
| [1](#step-1-an-empty-world) | A sky colour, a camera, metres |
| [2](#step-2-the-ground) | One height function, a path in it |
| [3](#step-3-light-and-air) | Sun, sky light, shadows, haze |
| [4](#step-4-paint) | Colour and grain from noise |
| [5](#step-5-painted-light) | Light in steps, cool shadows |
| [6](#step-6-grass-and-flowers) | Thousands of copies, wind |
| [7](#step-7-trees) | Cards of leaves with round light |
| [8](#step-8-buildings) | Simple shapes, one mesh, one moving part |
| [9](#step-9-sky-and-mountains) | Clouds from a function, mist in the valleys |
| [10](#step-10-water) | Mirror, window, colour, foam |
| [11](#step-11-the-picture) | Glow, film curve, ink, colour |
| [12](#step-12-walk) | Feet on the ground, things in the way |

After that: [what it costs](#what-it-costs) and [how to make a real land of this project out of it](#from-here-to-a-real-land).

## Two ways to follow

**Look first.** In the folder of this repository ([chapter 1](01-start-here.md#start-the-explorer) shows how to download it), run:

```sh
npm install
node guide/examples/serve.mjs
```

Open <http://localhost:4174>. The buttons at the bottom show the steps. `?step=5` in the address opens step 5.

**Build it yourself.** Make an empty folder and put everything from this chapter into it. You need [Node.js](https://nodejs.org) 20 or newer.

```sh
mkdir first-land
cd first-land
npm init -y
npm install three@0.187.0 esbuild
```

Now two files that hardly change. The page:

<!-- code: example -->
```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Your first land</title>
<style>
  html, body { height: 100%; margin: 0; overflow: hidden; background: #12143a }
  canvas { width: 100%; height: 100%; display: block; touch-action: none }
</style>
<canvas id="view"></canvas>
<script src="main.bundle.js"></script>
</html>
```

Save it as `index.html`. And the program that starts a step, `main.js`:

<!-- code: example -->
```js
import {start} from './common.js'
import {build} from './step-1.js'       // change the number as you go on

start(build)
```

This command joins your files with three.js and serves them. Leave it running, and reload the page after each change.

```sh
npx esbuild main.js --bundle --outfile=main.bundle.js --servedir=. --serve=127.0.0.1:8000
```

Then open <http://127.0.0.1:8000>.

> The code blocks of one file follow each other. Put them into the file from top to bottom, and you have the whole file. Longer parts that you do not need to understand at once are folded in. Open them and copy them too.

## The toolbox

`common.js` holds what every step needs. You can copy it now and read it later, when a step uses it. The first lines bring in three.js and one helper that is part of it.

<!-- code: guide/examples/first-land/common.js -->
```js
// The small toolbox of the tutorial. Every step uses it.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// ---------------------------------------------------------------- numbers
export const mix = (a, b, t) => a + (b - a) * t

// 0 before a, 1 after b, a soft S-curve between them. Works with a > b too.
export function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Dice with a memory: the same seed always gives the same row of numbers.
// The land must look the same on every visit, so Math.random() is not used.
export function dice(seed) {
  return (low = 0, high = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return low + (high - low) * (seed / 4294967296)
  }
}
```

`mix` and `smooth` are the two functions you will see everywhere. `mix(a, b, t)` walks from `a` to `b`. `smooth(a, b, x)` says how far `x` has come between `a` and `b`, softly: it starts slowly and ends slowly. A hill that ends with `smooth` has no edge. The third one, `dice`, is chance with a memory. You will want the trees to stand in the same place tomorrow, so every random thing gets a **seed**, a start number. The real lands do the same with `random(seed)` in [route.js](../src/route.js).

### One picture of noise for everything

**Noise** is a picture of soft random clouds. It is the most useful thing in this chapter: it paints the grass, frays the path, dents the light, shapes the clouds in the sky and decides where flowers grow. It is made once, 256 by 256 pixels, and it repeats without a seam.

<details>
<summary>common.js, part 2: the noise</summary>

<!-- code: guide/examples/first-land/common.js -->
```js
// ------------------------------------------------------------------ noise
// One square of random clouds, 256 x 256, that repeats without a seam.
// Red and green hold soft clouds of two kinds, blue holds round puffs.
const SIZE = 256
const field = new Uint8Array(SIZE * SIZE * 4)

function softClouds(seed) {
  const roll = dice(seed), sum = new Float32Array(SIZE * SIZE)
  for (let cells = 4, power = 1; cells <= 64; cells *= 2, power /= 2) {
    const corner = Array.from({length: cells * cells}, () => roll())
    const at = (i, j) => corner[(j % cells) * cells + (i % cells)]
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE * cells, v = y / SIZE * cells
      const i = Math.floor(u), j = Math.floor(v)
      const s = smooth(0, 1, u - i), t = smooth(0, 1, v - j)
      const above = mix(at(i, j), at(i + 1, j), s)
      const below = mix(at(i, j + 1), at(i + 1, j + 1), s)
      sum[y * SIZE + x] += power * mix(above, below, t)
    }
  }
  return sum
}

function roundPuffs(seed) {
  const roll = dice(seed), sum = new Float32Array(SIZE * SIZE)
  for (let cells = 5, power = 1; cells <= 20; cells *= 2, power /= 2) {
    const dot = Array.from({length: cells * cells}, () => [roll(), roll()])
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE * cells, v = y / SIZE * cells
      let near = 9
      for (let j = Math.floor(v) - 1; j <= v + 1; j++) for (let i = Math.floor(u) - 1; i <= u + 1; i++) {
        const [a, b] = dot[((j + cells) % cells) * cells + (i + cells) % cells]
        near = Math.min(near, (i + a - u) ** 2 + (j + b - v) ** 2)
      }
      sum[y * SIZE + x] += power * Math.max(0, 1 - near)
    }
  }
  return sum
}

for (const [channel, sum] of [softClouds(7), softClouds(83), roundPuffs(19)].entries()) {
  // Stretch every kind to the full range from 0 to 255.
  let low = Infinity, high = -Infinity
  for (const n of sum) { low = Math.min(low, n); high = Math.max(high, n) }
  sum.forEach((n, i) => { field[i * 4 + channel] = (n - low) / (high - low) * 255 })
}

// The same noise for JavaScript (red channel, 0 to 1) ...
export function noiseAt(u, v) {
  const x = (u - Math.floor(u)) * SIZE, y = (v - Math.floor(v)) * SIZE
  const i = Math.floor(x), j = Math.floor(y)
  const at = (i, j) => field[((j % SIZE) * SIZE + (i % SIZE)) * 4] / 255
  return mix(mix(at(i, j), at(i + 1, j), x - i), mix(at(i, j + 1), at(i + 1, j + 1), x - i), y - j)
}

// ... and for the graphics card.
export const noise = new T.DataTexture(field, SIZE, SIZE)
noise.wrapS = noise.wrapT = T.RepeatWrapping
noise.magFilter = T.LinearFilter
noise.minFilter = T.LinearMipmapLinearFilter
noise.generateMipmaps = true
noise.anisotropy = 4
noise.needsUpdate = true
```

</details>

- `softClouds` adds five layers. Each has twice as many cells as the last and half the power. Large shapes, then smaller ones on top: that is how clouds, stains and hills are built.
- `% cells` makes the right edge meet the left edge. So the picture can repeat forever.
- `roundPuffs` measures the distance to the nearest of many random dots. That gives round bumps. The clouds in step 9 are made of them.
- `noiseAt` reads the same picture in JavaScript. So the grass in step 6 can ask the same question as the shader and get the same answer.

### A way into the shaders of three.js

A **shader** is a small program that runs on the graphics card. The vertex shader places every corner of a triangle, the fragment shader gives every pixel its colour. three.js writes them for you. You only want to add a few lines. The door for that is `onBeforeCompile`: three.js calls it with the finished text before it is translated, and you may change it.

<!-- code: guide/examples/first-land/common.js -->
```js
// ---------------------------------------------------------------- shaders
// Add lines to a shader that three.js has written. A material can be patched
// several times: every patch first lets the earlier ones do their work.
export function patch(material, name, change) {
  const earlier = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    earlier.call(material, shader, renderer)
    change(shader)
  }
  // Materials with the same key share one program, so the name must tell them apart.
  material.customProgramCacheKey = () => key + '|' + name
}

// Put code behind one of the #include lines of a shader.
export function after(shader, stage, include, code) {
  shader[stage] = shader[stage].replace(`#include <${include}>`, `#include <${include}>\n${code}`)
}

// Put declarations in front of main().
export function declare(shader, stage, code) {
  shader[stage] = shader[stage].replace('void main() {', `${code}\nvoid main() {`)
}
```

- `patch` can be used several times on one material: first wind, then grain, then toon light. Each one calls the earlier ones first. The real [sunlight.js](../src/cast/sunlight.js) wraps materials in just this way.
- `customProgramCacheKey` is easy to forget. three.js shares one program between materials that look alike, and it cannot see your changes. Without a name of its own, your grass would get the shader of your stones.
- `after` puts code behind an `#include` line. three.js shaders are made of such lines, for example `#include <color_fragment>`, where the colour of the surface is known.

### Many shapes, one mesh

Each mesh costs one **draw call**: the processor stops and tells the graphics card what comes next. A thousand small meshes are slow, one mesh with the same triangles is not. `Pieces` collects small shapes, gives each its colour and pours them together.

<!-- code: guide/examples/first-land/common.js -->
```js
// ----------------------------------------------------------------- pieces
// Collects many small shapes and turns them into ONE mesh: one draw call.
export class Pieces {
  list = []
  add(shape, color, x = 0, y = 0, z = 0, turn = 0, tilt = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    g.rotateZ(tilt).rotateY(turn).translate(x, y, z)
    const {r, g: green, b} = new T.Color(color), count = g.attributes.position.count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colors.set([r, green, b], i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    this.list.push(g)
    return this
  }
  mesh(name, material = new T.MeshLambertMaterial({vertexColors: true})) {
    const mesh = new T.Mesh(mergeGeometries(this.list), material)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}
```

### The loop

<!-- code: guide/examples/first-land/common.js -->
```js
// ------------------------------------------------------------------ start
// Opens the page, lets a step build its land and draws it again and again.
export function start(build) {
  const canvas = document.getElementById('view')
  const renderer = new T.WebGLRenderer({canvas, antialias: true})
  const land = {
    canvas, renderer,
    small: matchMedia('(pointer: coarse)').matches,   // a phone: build less
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(50, 1, .3, 1600),
    time: {value: 0},                       // seconds, shared with every shader
    moves: [],                              // functions to call before each picture
    solid: [],                              // circles nobody can walk through: {x, z, r}
    draw: () => renderer.render(land.scene, land.camera),
    resize: []                              // functions to call when the window changes
  }
  build(land)

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(width, height, false)
    land.camera.aspect = width / height
    land.camera.updateProjectionMatrix()
    for (const f of land.resize) f()
  }
  addEventListener('resize', resize)
  resize()

  // Count everything that belongs to one picture, not only its last pass.
  renderer.info.autoReset = false
  land.picture = (time, passed) => {
    renderer.info.reset()
    land.time.value = time
    for (const move of land.moves) move(time, passed)
    land.draw()
  }
  let before = 0
  renderer.setAnimationLoop(ms => {
    if (land.hold) return
    const time = ms / 1000
    land.picture(time, Math.min(.1, time - before))
    before = time
  })
  window.land = land                        // to look around in the console
  return land
}
```

`land` is the object that every step gets. The important entries:

| Entry | What it is |
| --- | --- |
| `scene`, `camera`, `renderer` | The three things every three.js program has |
| `time` | Seconds. It is an object, `{value: 0}`, so that all shaders can share it: change it once, and grass, water and flags all know |
| `moves` | Functions that run before each picture |
| `solid` | Circles nobody can walk through. Step 12 uses them |
| `draw` | How one picture is drawn. Step 11 replaces it |

`passed` is the time since the last picture. It is never more than a tenth of a second. If you look at another page and come back, nothing jumps.

`window.land = land` lets you play in the console of the browser. Try `land.camera.position.y = 5` later.

## Step 1: an empty world

![A flat green floor under a plain blue sky, with four white posts that get smaller with distance](images/first-1.jpg)

A sky colour, a camera and something to measure with. It is not pretty yet, but it settles the most important question: how big is a metre?

<!-- code: guide/examples/first-land/step-1.js -->
```js
// Step 1: a sky colour, a camera and something to measure with.
import * as T from 'three'

export function build(land) {
  land.scene.background = new T.Color(0x8ecbf0)

  // One unit is one metre. The eye of a grown person is about 1.7 m up.
  land.camera.position.set(0, 1.7, 0)
  land.camera.lookAt(0, 1.4, -10)

  const floor = new T.Mesh(
    new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({color: 0x7fae54})
  )
  land.scene.add(floor)

  // Four posts, each as tall as you, 5, 10, 20 and 40 metres away.
  const post = new T.BoxGeometry(.35, 1.7, .35).translate(0, .85, 0)
  const white = new T.MeshBasicMaterial({color: 0xffffff})
  for (const [x, away] of [[-1.6, 5], [-1.2, 10], [0, 20], [3, 40]]) {
    const mesh = new T.Mesh(post, white)
    mesh.position.set(x, 0, -away)
    land.scene.add(mesh)
  }
}
```

- `scene.background` is the simplest sky: one colour.
- The camera stands at a height of 1.7. In this project one unit is one metre, everywhere. Keep to that and you never have to guess how tall a door is.
- `-Math.PI / 2` turns the plane flat. In three.js a new plane stands upright. The camera looks along **minus z**, so "away from you" is a smaller z.
- The posts are 1.7 m high. The tops of all four lie on the horizon. That is a law of pictures: what is as tall as your eye touches the horizon, near or far. Use it to check the size of things.
- `MeshBasicMaterial` shows its colour and ignores light. There is no light yet.

**What changed for the eye:** there is an up, a down and a distance.

## Step 2: the ground

![Flat green hills, a brown path that forks, a small island and a plain blue lake](images/first-2.jpg)

Now the shape of the land. The idea is one function that answers one question: how high is it at `x`, `z`? Set `main.js` to `./step-2.js` and begin the file with this:

<!-- code: guide/examples/first-land/step-2.js -->
```js
// Step 2: the shape of the land. One function answers "how high is it here?".
import * as T from 'three'
import {smooth, mix} from './common.js'

export const EXTENT = 300                   // metres from edge to edge
export const LAKEBED = -7                   // the water will stand at height 0
export const ISLAND = {x: 12, z: -66}

// ------------------------------------------------------------------ paths
// Every path is a soft curve through a few points [x, z].
const PATHS = [
  [[4, 112], [0, 96], [7, 80], [1, 66], [-7, 55], [0, 42], [10, 33], [10, 25]],
  [[-7, 55], [-14, 58], [-22, 59]],
  [[7, 80], [22, 72], [36, 66], [52, 50], [70, 47]]
]
const steps = PATHS.flatMap(points => {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
  return curve.getSpacedPoints(Math.ceil(curve.getLength() / .6))
})

// Metres from here to the nearest path.
export function trail(x, z) {
  let best = Infinity
  for (const p of steps) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2)
  return Math.sqrt(best)
}
```

The three paths are lists of points. `CatmullRomCurve3` draws a soft curve through them. Then a point is placed every 60 cm, and `trail(x, z)` finds the nearest one. It returns metres, not yes or no. That is much more useful: with a distance you can paint a soft edge, keep trees 5 m away and let grass grow thicker beside the path. `trail()` in [route.js](../src/route.js) does the same, but it writes the distances into a map first, so that it can be asked thousands of times.

Now the height itself:

<!-- code: guide/examples/first-land/step-2.js -->
```js
// ----------------------------------------------------------------- height
const {sin, cos, exp, hypot, max, abs, atan2} = Math
// A round hill: 1 in its middle, almost 0 outside of its width.
const hill = (x, z, midX, midZ, wide, deep) => exp(-(((x - midX) / wide) ** 2) - ((z - midZ) / deep) ** 2)

export function height(x, z) {
  // The meadow rises from the shore to the lookout ...
  let y = 1.4 + 16 * smooth(4, 118, z)
  // ... rolls in long waves and shorter ones across them ...
  y += 1.5 * sin(x * .09 + z * .05) + 1.1 * cos(z * .13 - x * .08) + .45 * sin(x * .22 + z * .17)
  // ... and carries two knolls, one of them for the mill.
  y += 4.5 * hill(x, z, -27, 58, 15, 13) + 5 * hill(x, z, 40, 78, 20, 15)

  // The shore: a wavy line. Behind it the ground sinks to the bed of the lake.
  const shore = 14 + 7 * sin(x * .045 + .6) + 2.5 * sin(x * .13)
  y = mix(LAKEBED, y, smooth(-17, 11, z - shore))

  // Two wooded hills on the far side.
  const far = 38 * hill(x, z, -94, -58, 40, 34) + 34 * hill(x, z, 124, -78, 40, 36)
  y += far * (1 + .16 * sin(x * .11 + z * .07) + .12 * sin(z * .16 - x * .05))

  // A rocky island with a flat top. Its edge is not a perfect circle.
  const around = atan2(z - ISLAND.z, x - ISLAND.x)
  const reach = hypot(x - ISLAND.x, z - ISLAND.z) + 1.3 * sin(around * 5) + .8 * sin(around * 11 + 1)
  y = mix(y, 5, 1 - smooth(19, 24, reach))

  // Feet have worn the path a little into the ground.
  y -= .14 * (1 - smooth(.7, 1.8, trail(x, z)))
  // Past the last hills everything ends under water.
  return mix(y, LAKEBED, smooth(126, 146, max(abs(x), z)))
}
```

Read it like a recipe, from large to small:

| Line | What it makes |
| --- | --- |
| `1.4 + 16 * smooth(4, 118, z)` | The big gesture: a slope of 16 m from the lookout to the shore. It lets you see over everything |
| three `sin` and `cos` | Rolling ground. The waves are about 60, 40 and 23 m long and run in different directions, so they never line up |
| `hill(...)` | Two knolls. One lifts the mill, because important things stand high |
| `mix(LAKEBED, y, ...)` | The shore. It does not cut the land off. It fades it to a depth of 7 m over 28 m, so there is a beach |
| `far` | Two hills on the other side. They frame the view like curtains |
| `mix(y, 5, ...)` | The island: flat on top, steep at the side. The `sin(around * 5)` keeps it from being a circle |
| the path | 14 cm deep. You hardly see it, but the light does |

Then the mesh. A plane with 241 by 241 points is lifted to the right heights.

<!-- code: guide/examples/first-land/step-2.js -->
```js
// ------------------------------------------------------------------- mesh
export function addGround(land) {
  const cells = 240                         // 300 m / 240 = one point every 1.25 m
  const shape = new T.PlaneGeometry(EXTENT, EXTENT, cells, cells).rotateX(-Math.PI / 2)
  const place = shape.attributes.position
  const colors = new Float32Array(place.count * 3), way = new Float32Array(place.count)
  const grass = new T.Color(0x76a948), path = new T.Color(0xa58a66), sand = new T.Color(0xd8c793)
  const color = new T.Color()
  for (let i = 0; i < place.count; i++) {
    const x = place.getX(i), z = place.getZ(i), y = height(x, z)
    place.setY(i, y)
    way[i] = trail(x, z)
    color.copy(grass).lerp(path, 1 - smooth(.8, 1.7, way[i])).lerp(sand, 1 - smooth(.4, 1.4, y))
    color.toArray(colors, i * 3)
  }
  shape.setAttribute('color', new T.BufferAttribute(colors, 3))
  shape.setAttribute('way', new T.BufferAttribute(way, 1))   // step 4 paints the path with it
  shape.computeVertexNormals()

  land.ground = new T.Mesh(shape, new T.MeshBasicMaterial({vertexColors: true}))
  land.ground.name = 'Ground'
  land.scene.add(land.ground)

  // A plain blue sheet keeps the place of the lake until step 10.
  land.lake = new T.Mesh(
    new T.CircleGeometry(1100, 64).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({color: 0x3f9fc4})
  )
  land.lake.name = 'Lake'
  land.scene.add(land.lake)
}
```

- 240 cells on 300 m give one point every 1.25 m. Finer is smoother and costs more: twice as fine means four times as many triangles. The real lands use 408 cells on 272 m.
- `computeVertexNormals()` works out which way each point faces. A **normal** is an arrow that stands upright on a surface. Light needs it in the next step.
- `way` is stored in the mesh although nothing uses it yet. In step 4 the shader paints the path with it.
- The lake is a blue sheet for now. It keeps the place, so that you can judge the picture early.

At the end, the place to look from and the recipe:

<!-- code: guide/examples/first-land/step-2.js -->
```js
// The place this land is composed for: high above the path, looking at the lake.
export function lookout(land) {
  land.camera.position.set(5, 40, 122)
  land.camera.lookAt(3, 18, 0)
}

export function build(land) {
  land.scene.background = new T.Color(0x8ecbf0)
  lookout(land)
  addGround(land)
}
```

The lookout is part of the design. Choose one place from which your land is a picture, and build for it: something near on both sides, a path that leads in, one thing in the middle that you want to reach. The view above is laid out like Lake Aster:

![Lake Aster: two windmills and coloured trees in front, a path to the shore, a castle across the lake, mountains behind](images/land-aster.jpg)

**What changed for the eye:** there is a place. But it is as flat as paper, because every green is the same green. Only outlines tell you where a hill ends.

## Step 3: light and air

![The same hills with light and shadow sides, grey stones with shadows, and a lake that fades into pale haze](images/first-3.jpg)

This is the largest jump of the whole chapter, and it is only a few lines. From here on each file begins with what it borrows from the steps before:

<!-- code: guide/examples/first-land/step-3.js -->
```js
// Step 3: a sun, a sky that lights the shadows, and air between here and there.
import * as T from 'three'
import {dice} from './common.js'
import {addGround, height, trail, lookout} from './step-2.js'

// The direction TO the sun: from the left, over your shoulder.
export const SUN = new T.Vector3(-.72, .6, .34).normalize()
export const HAZE = 0xb9dcf2
```

`SUN` is the direction **to** the sun. It comes from the left and from behind you. Light from the side shows shape. Light from straight behind you flattens everything, like a flash.

<!-- code: guide/examples/first-land/step-3.js -->
```js
export function addLight(land) {
  const {scene, renderer, ground} = land

  // Warm light from one side, cool light from everywhere else.
  const sun = new T.DirectionalLight(0xffe7ba, 3)
  const sky = new T.HemisphereLight(0xd8ecff, 0xb9a894, 1.3)
  sun.position.copy(SUN).multiplyScalar(220)
  scene.add(sun, sky)
  land.sun = sun

  // The shadow camera looks from the sun. It has to hold the whole land.
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(4096)
  Object.assign(sun.shadow.camera, {left: -135, right: 135, top: 110, bottom: -110, near: 40, far: 420})
  sun.shadow.bias = -.0002
  sun.shadow.normalBias = .03
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  // The sun stands still, so the shadows are drawn once and kept.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  // The air is not empty. Far things turn towards its colour.
  scene.fog = new T.FogExp2(HAZE, .0019)
  scene.background = new T.Color(HAZE)

  // Lambert is the material that answers to light. Basic ignores it.
  ground.material = new T.MeshLambertMaterial({vertexColors: true})
  ground.castShadow = ground.receiveShadow = true
}
```

**Two lights are enough outdoors.** The sun is warm and strong and comes from one side. The `HemisphereLight` is the sky: pale blue from above, a warm grey-brown from below, as if the ground sends light back. Shadows are not black, they are the places that only the sky reaches. The relation of the two numbers, 3 to 1.3, sets how hard the day looks. A foggy morning would be 1 to 2.

**Shadows** are a picture taken from the sun. Everything the sun does not see is in shadow. So the shadow camera has to hold the whole land, 270 by 220 m here, and the picture has 4096 pixels on each side. That makes one shadow pixel about 6.6 cm wide.

- `bias` and `normalBias` push the comparison a little away from the surface. Without them the ground throws stripes of shadow on itself. With too much, shadows come loose from their stones.
- `autoUpdate = false` with `needsUpdate = true` draws the shadows once. The sun stands still, so why draw 900,000 triangles a second time for every picture? [world.js](../src/world.js) does this too.

**Haze** makes distance. `FogExp2` mixes every colour towards `HAZE`, more with each metre. At .0019 about 5% is gone at 120 m and 20% at 250 m. The sky gets the same colour, so far things melt into it. Lake Aster uses .00192.

And something that can throw a shadow:

<!-- code: guide/examples/first-land/step-3.js -->
```js
export function addStones(land) {
  // A ball with dents. The same place always gets the same dent,
  // so the triangles stay together.
  const shape = new T.IcosahedronGeometry(1, 3), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const dent = 1 + .2 * Math.sin(x * 3.1 + z * 2.3) + .15 * Math.cos(y * 4.3 - x * 2.7)
    const cut = v => Math.max(-.8, Math.min(.8, v * dent))     // flat sides, like broken rock
    p.setXYZ(i, cut(x) * 1.25, cut(y), cut(z))
  }
  shape.computeVertexNormals()

  const roll = dice(41), spots = []
  for (let i = 0; i < 4000 && spots.length < 90; i++) {
    const x = roll(-95, 95), z = roll(8, 112), size = .25 + roll() ** 3 * 1.1
    if (height(x, z) < -.4 || trail(x, z) < size + 1.3) continue
    spots.push({x, z, size, turn: roll(0, 6.28)})
  }
  const stones = new T.InstancedMesh(shape, new T.MeshLambertMaterial({color: 0x9a978f}), spots.length)
  const helper = new T.Object3D()
  spots.forEach(({x, z, size, turn}, i) => {
    helper.position.set(x, height(x, z) + size * .2, z)
    helper.rotation.y = turn
    helper.scale.set(size, size * .8, size)
    helper.updateMatrix()
    stones.setMatrixAt(i, helper.matrix)
    if (size > .5) land.solid.push({x, z, r: size})
  })
  stones.name = 'Stones'
  stones.castShadow = stones.receiveShadow = true
  land.scene.add(stones)
}
```

A ball with 320 triangles is dented by two waves, then cut flat at the sides. All stones are copies of this one shape, turned and scaled: an `InstancedMesh` draws them in one call. `roll() ** 3` makes many small stones and few large ones, as in nature. The condition `trail(x, z) < size + 1.3` keeps the path free, and larger ones are put on the list of solid things for step 12.

<!-- code: guide/examples/first-land/step-3.js -->
```js
export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  addStones(land)
}
```

Each step ends with such a recipe. It is the whole land at a glance.

**What changed for the eye:** hills have a round side, a lit side and a cool side. The far hills are paler than the near ones, so you feel the lake between them.

## Step 4: paint

![The hills with patches of light and dark grass, grey rock on steep slopes, a sandy shore and a path with a torn edge](images/first-4.jpg)

Real ground is never one colour. But a picture file of grass would repeat, stretch on steep slopes and cost a download. So you work the colour out for each pixel, from noise and from the place of the pixel in the world.

<details>
<summary>step-4.js, part 1: what it borrows</summary>

<!-- code: guide/examples/first-land/step-4.js -->
```js
// Step 4: colour and grain from noise, fixed to the world.
import {noise, patch, after, declare} from './common.js'
import {addGround, lookout} from './step-2.js'
import {addLight, addStones} from './step-3.js'
```

</details>

<!-- code: guide/examples/first-land/step-4.js -->
```js
// Small helpers for the fragment shader. vViewPosition points from the surface
// to the camera. Turned back into the world it tells where on earth a pixel is.
export const worldTools = `
  uniform sampler2D noiseMap;
  vec3 toWorld(vec3 v) { return (vec4(v, 0.) * viewMatrix).xyz; }
  vec3 worldPlace() { return cameraPosition - toWorld(vViewPosition); }
  // Look from above on flat ground and from the side at walls.
  vec2 flatten(vec3 p, vec3 n) {
    n = abs(n);
    return n.y > .55 ? p.xz : n.x > n.z ? p.zy : p.xy;
  }`
```

`worldPlace()` is the important one. In a three.js shader, `vViewPosition` is the arrow from the surface to the camera, seen by the camera. Multiplying it from the left with `viewMatrix` turns it back into the world. (Writing the vector on the left side of a matrix that only turns is the same as turning backwards.) Take it from the place of the camera and you know where on earth this pixel lies. **Because the noise is asked at a place in the world, it stays there.** Nothing slides when the camera moves, and nothing stretches when a shape is scaled.

`flatten` chooses from which side to look at the noise: from above for flat ground, from the side for walls. Otherwise a cliff would show long stripes.

<!-- code: guide/examples/first-land/step-4.js -->
```js
// ------------------------------------------------------------- the ground
export function paintGround(land) {
  patch(land.ground.material, 'ground', shader => {
    shader.uniforms.noiseMap = {value: noise}
    declare(shader, 'vertexShader', 'attribute float way; varying float vWay;')
    after(shader, 'vertexShader', 'begin_vertex', 'vWay = way;')
    declare(shader, 'fragmentShader', worldTools + 'varying float vWay;')
    after(shader, 'fragmentShader', 'color_fragment', `
      vec3 p = worldPlace();
      float steep = 1. - normalize(toWorld(vNormal)).y;
      float broad = texture2D(noiseMap, p.xz * .009).r;      // 110 m: meadows
      float middle = texture2D(noiseMap, p.xz * .047).g;     // 21 m: patches
      // 4 and 11 m: tufts. Two layers, one of them turned, hide the repetition.
      float fine = .5 * texture2D(noiseMap, p.xz * .093).r
                 + .5 * texture2D(noiseMap, mat2(.8, .6, -.6, .8) * p.xz * .24).g;

      vec3 grass = mix(vec3(.105, .235, .045), vec3(.27, .41, .065), smoothstep(.25, .75, broad * .55 + middle * .45));
      grass = mix(grass, vec3(.40, .43, .10), .55 * smoothstep(.56, .82, middle));
      grass *= .74 + .52 * fine;

      vec3 rock = mix(vec3(.22, .22, .25), vec3(.44, .41, .38), fine);
      vec3 color = mix(grass, rock, smoothstep(.25, .36, steep + .16 * (middle - .5)));

      vec3 sand = vec3(.68, .56, .34) * (.82 + .3 * fine);
      color = mix(sand, color, smoothstep(.5, 1.5, p.y + 1.5 * (middle - .5)));
      color *= mix(.6, 1., smoothstep(-.1, .45, p.y));       // wet at the waterline

      // The path: noise pushes its edge in and out, so it is never a clean stripe.
      float side = vWay + .9 * (fine - .5) + .7 * (middle - .5);
      vec3 earth = mix(vec3(.25, .17, .105), vec3(.44, .33, .215), smoothstep(.2, .8, fine));
      color = mix(color, color * vec3(.72, .68, .7), 1. - smoothstep(1.2, 2.2, side));
      color = mix(color, earth, 1. - smoothstep(.85, 1.2, side));
      diffuseColor.rgb = color;`)
  })
}
```

Go through it once:

1. **Three sizes of noise.** `broad` covers 110 m, `middle` 21 m, `fine` about 11 and 4 m. You need all three: the broad one is seen from the hill, the fine one from the path. The second layer of `fine` is turned with a small matrix. Two layers that are turned against each other do not repeat in a way you can see.
2. **Grass** is a mix of a cool dark green and a warm light green, with dry yellow patches where `middle` is high.
3. **Rock** appears by itself where the ground is steep. `steep` is 0 on flat ground and 1 on a wall. Nobody has to paint cliffs by hand.
4. **Sand** appears below a height of about 1 m, and it gets darker where the water wets it.
5. **The path** uses `vWay`, the distance you stored in step 2. Noise pushes the edge in and out, by up to 80 cm. Compare the edge with the picture of step 3: this one line is the difference between a drawn stripe and a trodden path.

The colours are given as numbers from 0 to 1 in **linear** light, not as in a paint program. .27 looks much brighter there than you expect. If you want to start from a colour you like, `new T.Color(0x76a948)` does the conversion, and `.toArray()` shows you the numbers.

For all other surfaces there is one common grain:

<!-- code: guide/examples/first-land/step-4.js -->
```js
// ------------------------------------------------------- grain for all else
// Every surface gets spots of light and dark and a little relief. The relief is
// only an idea in the light: the normal leans, the shape stays as it is.
export function addGrain(land) {
  const done = new Set()
  land.scene.traverse(({material}) => {
    if (!material?.isMeshLambertMaterial || material.userData.noGrain || done.has(material)) return
    done.add(material)
    patch(material, 'grain', shader => {
      shader.uniforms.noiseMap = {value: noise}
      if (!shader.fragmentShader.includes('worldPlace()')) declare(shader, 'fragmentShader', worldTools)
      declare(shader, 'fragmentShader', `
        float bumps(vec3 p, vec3 n) {
          vec2 q = flatten(p, n);
          return texture2D(noiseMap, q * .067).r * .2 + texture2D(noiseMap, mat2(.8, .6, -.6, .8) * q * .43).g * .04;
        }`)
      after(shader, 'fragmentShader', 'normal_fragment_maps', `{
        vec3 p = worldPlace(), n = toWorld(normal);
        float away = length(vViewPosition), fade = 1. - smoothstep(40., 190., away);
        // How far does the surface move when we go one pixel right, one pixel up?
        vec3 right = dFdx(-vViewPosition), up = dFdy(-vViewPosition);
        // How much higher are the bumps there?
        float here = bumps(p, n);
        float riseRight = bumps(p + toWorld(right), n) - here;
        float riseUp = bumps(p + toWorld(up), n) - here;
        // Lean the normal away from the rise.
        vec3 a = cross(up, normal), b = cross(normal, right);
        float area = dot(right, a);
        normal = normalize(abs(area) * normal - sign(area) * fade * (riseRight * a + riseUp * b));

        float stain = texture2D(noiseMap, flatten(p, n) * .05).r;
        float grit = texture2D(noiseMap, flatten(p, n) * .9).g;
        diffuseColor.rgb *= .76 + .28 * stain + .2 * grit;
      }`)
    })
  })
}
```

It walks through the finished scene and patches every Lambert material. The first half is **relief**. `bumps` says how high the surface would be if it were rough. The code asks at this pixel, one pixel to the right and one pixel up. If the bumps rise to the right, the normal leans to the left. The shape stays smooth, but the light believes that it is rough. `fade` takes the relief away between 40 and 190 m, where it would only flicker. You find the full version as `realRelief` in [light.js](../src/real/light.js).

The second half adds stains and grit to the colour. That is all it needs to keep a wall from looking like plastic.

<!-- code: guide/examples/first-land/step-4.js -->
```js
export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addGrain(land)
}
```

The order matters: `addGrain` comes last, because it only finds what is already in the scene.

**What changed for the eye:** the ground has places. There is a dry patch here and a rock there, and you could find your way back to them.

## Step 5: painted light

![The painted hills with slightly stepped light and soft shadows of clouds on the grass](images/first-5.jpg)

Until now light falls off smoothly from bright to dark. That is correct, and it looks like a computer. A painter uses few tones: light, half light, shadow. So you gather the light into steps. On open ground the change is quiet. On round walls it is clear, so here is a look ahead to step 8, first without and then with this step:

![The castle with smooth light: the towers fade slowly from bright to grey](images/first-5-before.jpg)

![The castle with stepped light: each tower has a bright side and a cool shadow side, with an edge as if made by a brush](images/first-5-after.jpg)

<!-- code: guide/examples/first-land/step-5.js -->
```js
// Step 5: gather the light into painted steps.
import * as T from 'three'
import {noise, patch, declare} from './common.js'
import {addGround, lookout} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain, worldTools} from './step-4.js'

// The two colours of the look: what shadows are dyed with, and the lit edge.
const SHADOW = new T.Color(0x8490cb), EDGE = new T.Color(0xffdc92)

// Walk through the finished scene once and teach every material the same light.
// Call it last. What is added later would keep the plain light.
export function addToon(land, strength = .8) {
  // Shared with every shader. Type land.toon.value = 0 into the console to compare.
  land.toon = {value: strength}
  const done = new Set()
  land.scene.traverse(({material}) => {
    if (!material?.isMeshLambertMaterial || done.has(material)) return
    done.add(material)
    patch(material, 'toon', shader => {
      Object.assign(shader.uniforms, {
        noiseMap: {value: noise}, time: land.time, strength: land.toon,
        shadowDye: {value: SHADOW}, edgeDye: {value: EDGE}
      })
      if (!shader.fragmentShader.includes('worldPlace()')) declare(shader, 'fragmentShader', worldTools)
      declare(shader, 'fragmentShader', `
        uniform float time, strength;
        uniform vec3 shadowDye, edgeDye;
        // A step from 0 to 1 at "edge". It is never sharper than one pixel,
        // or it would flicker in the distance.
        float band(float value, float edge, float soft) {
          float width = max(soft, min(.2, .7 * fwidth(value)));
          return smoothstep(edge - width, edge + width, value);
        }`)
      // opaque_fragment writes the finished light into the picture. Work on it before.
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `{
        vec3 p = worldPlace(), sunColor = directionalLights[0].color;
        float facing = dot(normal, directionalLights[0].direction);

        // Did the sun reach this pixel? Compare the light that came with the
        // light that would have come without any shadow.
        vec3 direct = reflectedLight.directDiffuse;
        vec3 full = diffuseColor.rgb * sunColor * max(facing, .02) * RECIPROCAL_PI;
        float reached = clamp(dot(direct, vec3(1.)) / dot(full, vec3(1.)), 0., 1.);

        // Shadows of clouds drift over the land.
        float cloud = 1. - .42 * smoothstep(.52, .72, texture2D(noiseMap, p.xz * .0042 + time * .0011).g);

        // Two steps instead of a slope. Noise makes their edge look brushed.
        float brush = facing + .16 * (texture2D(noiseMap, flatten(p, toWorld(normal)) * .15).r - .5);
        float lit = band(brush, .14, .03), bright = band(brush, .6, .03);
        float painted = .05 + .47 * lit + .42 * bright;
        direct *= mix(1., clamp(painted / max(.14, facing), .4, 1.7), strength) * cloud;

        // What the sun does not reach is dyed, not just dark.
        float shade = 1. - lit * smoothstep(.05, .4, reached) * cloud;
        vec3 light = direct + reflectedLight.indirectDiffuse;
        light *= mix(vec3(1.), mix(vec3(.66), vec3(1.2), shadowDye), strength * shade);

        // A thin warm line where a form turns away from you.
        float rim = 1. - band(clamp(dot(normal, normalize(vViewPosition)), 0., 1.), .2, .03);
        light += edgeDye * sunColor * rim * band(facing, -.1, .2) * strength * cloud * .07;
        outgoingLight = light + totalEmissiveRadiance;
      }
      #include <opaque_fragment>`)
    })
  })
}
```

This is the heart of the look, so line by line:

- **`opaque_fragment`** is the place where three.js writes the finished light into the picture. Just before it, `reflectedLight` still holds the parts separately: `directDiffuse` came from the sun, `indirectDiffuse` from the sky. You change the parts before they are added.
- **`facing`** is 1 if the surface looks at the sun, 0 if the light only grazes it, below 0 on the far side.
- **`reached`** finds out whether something stands in the way. three.js has already multiplied the shadow into the sunlight. Divide what came by what would have come, and the shadow is what is left.
- **`brush`** moves the edge between light and shadow with noise. A perfect edge looks like a computer, a frayed one like a brush.
- **`band`** makes one step. Its softness is at least .03. In the distance it is as wide as one pixel, which `fwidth` tells. Without that, far edges would crawl like ants.
- **`painted`** has three values: .05 in shadow, .52 in half light, .94 in full light. The sunlight is scaled to that value instead of being replaced. So the colour of the lamp and the shadow map stay valid.
- **`shadowDye`** is a blue violet. Shadows are multiplied with it. This is the oldest trick of painters: warm light, cool shadow. Compare the shaded sides of the towers above.
- **`rim`** draws a thin warm line where a form turns away from you. It lifts a tower off the wood behind it.

[toon.js](../src/cast/toon.js) and `realLight` in [light.js](../src/real/light.js) are the originals. There, each of the 14 lands has its own shadow colour and its own edge colour.

<!-- code: guide/examples/first-land/step-5.js -->
```js
export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addGrain(land)
  addToon(land)
}
```

`addToon` runs after everything else. From now on there is a fixed place for new things: before `addGrain`.

> `land.toon` is one number that all materials share. Type `land.toon.value = 0` into the console, then `land.toon.value = .8`, and watch.

**What changed for the eye:** it is an illustration now, not a rendering. And clouds that you do not see yet drift over the meadow as shadows.

## Step 6: grass and flowers

![The meadow from above with fine grass and drifts of white, yellow, pink and violet flowers](images/first-6.jpg)

One tuft of grass is nothing. 26,000 tufts are a meadow. The trick is **instancing**: the graphics card gets one small shape and a list of places, and draws them all in one call.

![A path between tufts of grass with curved blades, flowers in pink, violet and yellow](images/first-6-near.jpg)

<details>
<summary>step-6.js, part 1: what it borrows</summary>

<!-- code: guide/examples/first-land/step-6.js -->
```js
// Step 6: grass and flowers. Thousands of copies of one small shape, and wind.
import * as T from 'three'
import {dice, mix, smooth, noiseAt, patch, declare, after} from './common.js'
import {addGround, lookout, height, trail} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
```

</details>

<!-- code: guide/examples/first-land/step-6.js -->
```js
// ----------------------------------------------------------- small shapes
// A shape from plain lists: points, colours and which way each point faces.
export function shapeOf(points, colors, normals) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return g
}

// Seven curved blades out of one root. Each blade is three triangles.
function tuft() {
  const roll = dice(5), points = [], colors = [], normals = []
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4, c = Math.cos(angle), s = Math.sin(angle)
    const tall = roll(.6, 1), wide = roll(.035, .06), lean = roll(.2, .5), away = roll(0, .22)
    // side: -1 or 1 across the blade, t: 0 at the root, 1 at the tip
    const corner = (side, t) => {
      const out = away + lean * t * t, b = side * wide * (1 - t)
      points.push(c * out - s * b, tall * t, s * out + c * b)
      const light = .5 + .75 * t              // dark at the root, bright at the tip
      colors.push(light, light, light)
      normals.push(c * .3, 1, s * .3)         // up, like the ground it grows from
    }
    for (const [side, t] of [[-1, 0], [1, 0], [1, .55], [-1, 0], [1, .55], [-1, .55], [-1, .55], [1, .55], [0, 1]]) corner(side, t)
  }
  return shapeOf(points, colors, normals)
}

// A stem and five petals around a yellow middle.
function flower() {
  const points = [], colors = [], normals = []
  const corner = (x, y, z, color) => { points.push(x, y, z); colors.push(...color); normals.push(0, 1, 0) }
  const green = [.1, .3, .05], white = [1, 1, 1], gold = [1, .62, .08]
  corner(-.02, 0, 0, green); corner(.02, 0, 0, green); corner(0, 1, 0, green)
  for (let i = 0; i < 5; i++) {
    const at = (turn, out, y, color) => corner(Math.cos(i * 1.257 + turn) * out, y, Math.sin(i * 1.257 + turn) * out, color)
    at(0, 0, .98, white); at(-.5, .2, 1.04, white); at(0, .3, 1.02, white)
    at(0, 0, .98, white); at(0, .3, 1.02, white); at(.5, .2, 1.04, white)
    at(0, 0, 1.03, gold); at(-.63, .08, 1.05, gold); at(.63, .08, 1.05, gold)
  }
  return shapeOf(points, colors, normals)
}
```

- A blade has three triangles: two for the lower half, one for the tip. That is enough for a curve. `lean * t * t` bends it, more at the tip than at the root.
- `i * 2.4` is an old gardener's trick. 2.4 radians is close to the golden angle, by which many plants turn from leaf to leaf. No blade hides another one.
- The colour goes from .5 at the root to 1.25 at the tip. Between the blades it is dark, so the meadow has depth without any shadow being calculated.
- The normal points **up**, not sideways as the blade would suggest. So grass gets the same light as the ground below, and the two melt together.

<!-- code: guide/examples/first-land/step-6.js -->
```js
// ------------------------------------------------------------------- wind
// Wind is one wave that rolls over the whole land. Every plant asks for the
// wind at its own root, so neighbours bow one after the other.
export function addWind(land, material, power) {
  patch(material, 'wind' + power, shader => {
    shader.uniforms.time = land.time
    declare(shader, 'vertexShader', 'uniform float time;')
    after(shader, 'vertexShader', 'begin_vertex', `
      vec3 root = instanceMatrix[3].xyz;
      float gust = sin(time * 1.6 - root.x * .38 - root.z * .23);
      float flutter = .4 * sin(time * 4.1 + root.x * 1.7 + root.z * 2.3);
      vec3 push = vec3(1., 0., .35) * (gust + flutter + .5) * ${power.toFixed(3)};
      // The copy is turned and scaled. Turn the push the other way first.
      transformed += (push * mat3(instanceMatrix)) * position.y * position.y;`)
    // Back sides would face down and go dark. Let both sides face the sky.
    after(shader, 'fragmentShader', 'normal_fragment_begin', 'normal *= faceDirection;')
  })
}
```

`instanceMatrix[3]` is the place of this copy. The wave `sin(time * 1.6 - root.x * .38 - root.z * .23)` depends on it, so the wind visibly rolls over the hill. `position.y * position.y` keeps the root still and moves the tip most. All of it happens on the graphics card. JavaScript does not touch a single blade.

<!-- code: guide/examples/first-land/step-6.js -->
```js
// --------------------------------------------------------------- planting
// Throws the dice until "count" good places are found.
export function scatter(seed, count, area, accept) {
  const roll = dice(seed), spots = [], [x0, x1, z0, z1] = area
  for (let i = 0; i < count * 12 && spots.length < count; i++) {
    const x = roll(x0, x1), z = roll(z0, z1), y = height(x, z)
    if (accept(x, y, z, roll)) spots.push({x, y, z, luck: roll(), turn: roll(0, 6.28)})
  }
  return spots
}

export const steepness = (x, z) => Math.hypot(height(x + .5, z) - height(x - .5, z), height(x, z + .5) - height(x, z - .5))

export function plant(land, name, shape, material, spots, set) {
  const mesh = new T.InstancedMesh(shape, material, spots.length)
  const helper = new T.Object3D(), color = new T.Color()
  spots.forEach((spot, i) => {
    helper.position.set(spot.x, spot.y, spot.z)
    helper.rotation.set(0, spot.turn, 0)
    set(spot, helper, color)
    helper.updateMatrix()
    mesh.setMatrixAt(i, helper.matrix)
    mesh.setColorAt(i, color)
  })
  mesh.name = name
  mesh.receiveShadow = true
  land.scene.add(mesh)
  return mesh
}
```

`scatter` throws the dice for a place and asks `accept`. That is a good way to think about plants: not "where do I put them" but "where would they not grow".

<!-- code: guide/examples/first-land/step-6.js -->
```js
export function addMeadow(land) {
  const blades = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})
  blades.userData.noGrain = true
  addWind(land, blades, .16)

  // Most tufts stand beside the path, where people look and walk.
  const grass = scatter(11, land.small ? 9000 : 26000, [-85, 85, 6, 122], (x, y, z, roll) => {
    const way = trail(x, z)
    if (y < 1.1 || way < 1.15 + roll(0, .5)) return false
    if (roll() > .16 + .84 * smooth(16, 3, way)) return false
    return steepness(x, z) < .7
  })
  const dark = new T.Color(.13, .28, .05), sunny = new T.Color(.36, .5, .085)
  plant(land, 'Grass', tuft(), blades, grass, ({x, z, luck}, helper, color) => {
    const lush = noiseAt(x * .031, z * .031)
    helper.scale.set(mix(.7, 1.2, luck), mix(.3, .75, luck) * (.6 + .8 * lush), mix(.7, 1.2, luck))
    color.copy(dark).lerp(sunny, .25 + .5 * lush + .25 * luck)
  })

  // Flowers grow in drifts: noise says where, and which kind.
  const petals = blades.clone()
  addWind(land, petals, .1)
  const kinds = [0xffffff, 0xffd23e, 0xf2719f, 0x8f7bea].map(c => new T.Color(c))
  const drift = (x, z) => noiseAt(x * .021 + .37, z * .021)
  const flowers = scatter(23, 5200, [-75, 75, 10, 118], (x, y, z, roll) =>
    y > 1.4 && trail(x, z) > 1.5 && drift(x, z) > .54 + roll(0, .12) && steepness(x, z) < .6)
  plant(land, 'Flowers', flower(), petals, flowers, ({x, z, luck}, helper, color) => {
    helper.scale.setScalar(mix(.45, .85, luck))
    const kind = Math.floor(noiseAt(x * .012 + .7, z * .012 + .2) * 7.99 + luck * .8) % 4
    color.copy(kinds[kind])
  })
}
```

- **Spend blades where people look.** The second condition keeps every tuft within 3 m of the path, but only one in six at 16 m. From the hill you do not notice.
- The colour of each tuft comes from `noiseAt(x * .031, z * .031)`. Whole areas are lush or dry, with a little luck on top.
- Flowers grow only where `drift` is high. **Things in nature come in groups with gaps.** Evenly spread flowers look like wallpaper.
- On a phone only 9,000 tufts are planted.

<!-- code: guide/examples/first-land/step-6.js -->
```js
export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addGrain(land)
  addToon(land)
}
```

The real meadow goes further. [turf.js](../src/scenery/turf.js) lays square sods of dense grass only around you, and [meadow.js](../src/scenery/meadow.js) covers the rest with cards.

**What changed for the eye:** the ground is soft, and it is alive. Also you can feel how large a metre is, because everybody knows grass.

## Step 7: trees

![The meadow with green, amber and red trees, and two hills covered with a dark wood across the lake](images/first-7.jpg)

A tree has far too many leaves to build them one by one. Instead you paint one tuft of leaves on a transparent card and hang about 400 such cards into the boughs. Seen from the front it is a flat card. The trick that hides this is one line, and it is coming.

![An amber tree from close by: round clumps of leaves on dark boughs, other trees behind](images/first-7-near.jpg)

<details>
<summary>step-7.js, part 1: what it borrows</summary>

<!-- code: guide/examples/first-land/step-7.js -->
```js
// Step 7: trees. A trunk with boughs, and clouds of cards with painted leaves.
import * as T from 'three'
import {dice, mix, smooth, patch, after, declare} from './common.js'
import {addGround, lookout, height, trail, ISLAND} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow, scatter, steepness, plant, shapeOf} from './step-6.js'

const {sin, cos, PI} = Math
const vec = (x, y, z) => new T.Vector3(x, y, z)
```

</details>

First the picture of leaves. It is drawn by code when the page opens.

<!-- code: guide/examples/first-land/step-7.js -->
```js
// ------------------------------------------------------------ leaf picture
// One tuft of leaves, painted by code. It is grey: the colour comes later.
function leafPicture() {
  const size = 256, canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const pen = canvas.getContext('2d'), roll = dice(77)
  const leaves = []
  for (let i = 0; i < 150; i++) {
    const angle = roll(0, 2 * PI), out = 98 * Math.sqrt(roll())
    leaves.push({angle, out, long: roll(17, 27), light: roll(.45, .8) + .25 * out / 98})
  }
  leaves.sort((a, b) => a.light - b.light)    // the bright ones lie on top
  for (const {angle, out, long, light} of leaves) {
    pen.save()
    pen.translate(size / 2 + cos(angle) * out, size / 2 + sin(angle) * out)
    pen.rotate(angle + roll(-.9, .9))
    const grey = Math.round(255 * Math.min(1, light))
    pen.fillStyle = `rgb(${grey} ${grey} ${grey})`
    pen.beginPath()                           // a leaf is two curves with a tip
    pen.moveTo(-long * .5, 0)
    pen.quadraticCurveTo(0, -long * .55, long * .6, 0)
    pen.quadraticCurveTo(0, long * .55, -long * .5, 0)
    pen.fill()
    pen.restore()
  }
  // Where nothing is painted the canvas is black. Smaller copies of the picture
  // would mix that black into the leaves, so fill it with leaf grey.
  const {data} = pen.getImageData(0, 0, size, size)
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] < 10) data[i] = data[i + 1] = data[i + 2] = 165
  const map = new T.DataTexture(data, size, size)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  map.anisotropy = 4
  return map
}
```

- 150 leaves in a circle, darker ones first, brighter ones on top. So the tuft already has depth of its own.
- They are **grey**. Colour comes later from each tree, so one picture serves green, amber and red.
- The loop at the end mends a classic mistake. The transparent part of a canvas is black. From far away the graphics card uses smaller copies of the picture, and in them black mixes into the leaves. Trees get dark rims. Filling the empty part with leaf grey prevents it.

Then colours and boughs:

<!-- code: guide/examples/first-land/step-7.js -->
```js
// ------------------------------------------------------------- a big list
const newLists = () => ({points: [], colors: [], normals: [], uvs: [], sway: []})

// Four steps of colour from deep shade to full sun.
const PAINT = {
  green: [0x17503f, 0x3f8f3c, 0x8cc63a, 0xd6ea66],
  amber: [0x9a3a1e, 0xe8781a, 0xffb52e, 0xffe878],
  red: [0x74233c, 0xc23530, 0xf8602e, 0xffb052]
}
for (const kind in PAINT) PAINT[kind] = PAINT[kind].map(c => new T.Color(c))
function paintAt(kind, t) {
  t = Math.min(.999, Math.max(0, t)) * 3
  const i = Math.floor(t)
  return PAINT[kind][i].clone().lerp(PAINT[kind][i + 1], t - i)
}

// A bent tube with rings of "sides" points. It gets thinner from ring to ring.
function limb(wood, line, radii, sides, bend) {
  const bark = new T.Color(0x6d4a3a)
  const ring = i => {
    const along = (line[i + 1] ?? line[i]).clone().sub(line[i - 1] ?? line[i]).normalize()
    const right = vec(along.y, -along.x, .01).normalize(), front = right.clone().cross(along)
    return Array.from({length: sides + 1}, (_, j) => {
      const a = j / sides * 2 * PI
      const normal = right.clone().multiplyScalar(cos(a)).addScaledVector(front, sin(a))
      return {normal, place: line[i].clone().addScaledVector(normal, radii[i] * (1 + .12 * cos(a * 5)))}
    })
  }
  for (let i = 1; i < line.length; i++) {
    const low = ring(i - 1), high = ring(i)
    for (let j = 0; j < sides; j++) for (const p of [low[j], high[j + 1], low[j + 1], low[j], high[j], high[j + 1]]) {
      wood.points.push(...p.place)
      wood.normals.push(...p.normal)
      wood.colors.push(bark.r, bark.g, bark.b)
      wood.sway.push(bend(p.place), 0)
    }
  }
}
```

Four tones for each kind of tree, from deep shade to full sun. Look at the green: the shadow is almost blue, the light almost yellow. A tree that only goes from dark green to light green looks like a toy. `limb` builds a bent tube from rings. The trunk and all boughs are such tubes.

Now the clump, the most important part:

<!-- code: guide/examples/first-land/step-7.js -->
```js
// A round clump of cards. "heart" is the middle of the whole crown.
function clump(leaves, roll, middle, size, cards, kind, light, heart, bend) {
  for (let k = 0; k < cards; k++) {
    // Even directions over a ball, a few less below.
    const up = 1 - 1.75 * (k + .5) / cards, flat = Math.sqrt(1 - up * up), turn = k * 2.4 + roll(-.4, .4)
    const out = vec(cos(turn) * flat, up, sin(turn) * flat)
    const place = middle.clone().addScaledVector(out, size * roll(.35, .75))
    // The card faces outwards, but never exactly.
    const face = out.clone().add(vec(roll(-.5, .5), roll(-.3, .6), roll(-.5, .5))).normalize()
    const right = vec(0, 1, 0).cross(face).normalize().applyAxisAngle(face, roll(-.8, .8))
    const top = face.clone().cross(right)
    // The trick: light does not see single cards. It sees the round clump
    // and the round crown, because the normals point away from their middles.
    const normal = place.clone().sub(heart).normalize().multiplyScalar(.7).addScaledVector(out, .7)
    normal.y += .15
    normal.normalize()
    const color = paintAt(kind, light + .2 * up + roll(-.1, .1))
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      const corner = place.clone().addScaledVector(right, a * size * .8).addScaledVector(top, b * size * .8)
      leaves.points.push(...corner)
      leaves.normals.push(...normal)
      leaves.colors.push(color.r, color.g, color.b)
      leaves.uvs.push(a * .5 + .5, b * .5 + .5)
      leaves.sway.push(bend(corner), 1)
    }
  }
}
```

The cards sit all around a small ball and look outwards. Their colour is lighter on top. And then **the normals**: each card gets an arrow that does not belong to the card but to the ball. It points away from the middle of the clump and from the middle of the crown. So light treats the whole crown as one round, soft thing. The upper left is bright, the lower right is in shadow, and in step 5 this becomes clean painted steps. Without this line you would see 400 cards that glitter.

<!-- code: guide/examples/first-land/step-7.js -->
```js
function growTree(wood, leaves, {x, z, tall, kind}) {
  const roll = dice(Math.round(x * 911 + z * 357 + tall * 53)), y = height(x, z)
  const heart = vec(x, y + tall * .6, z), thick = tall * .045
  // Nothing moves at the foot, everything moves at the top.
  const bend = p => smooth(.1, 1.1, (p.y - y) / tall)
  const lean = roll(-.1, .1), turn = roll(0, 6.28)
  const trunk = [-.03, .03, .1, .2, .32, .45, .58, .7, .8].map(t =>
    vec(x + tall * (lean * t + .02 * sin(t * 9 + turn)), y + t * tall, z + tall * .025 * sin(t * 7 + turn)))
  limb(wood, trunk, [2.1, 1.35, 1, .88, .76, .62, .46, .3, .14].map(r => r * thick), 9, bend)

  for (let i = 0; i < 9; i++) {
    const f = i / 8, from = trunk[3 + Math.round(f * 5)], a = turn + i * 2.4
    const span = tall * roll(.21, .3) * (1 - .74 * f * f), rise = tall * roll(.1, .17)
    const at = t => from.clone().add(vec(cos(a) * span * t, rise * t * (1.3 - .3 * t), sin(a) * span * t))
    limb(wood, [at(0), at(.5), at(1)], [thick * .5, thick * .32, thick * .1], 5, bend)
    for (const [t, side] of [[1, 0], [.62, 1], [.66, -1]]) {
      const middle = at(t).add(vec(cos(a + 1.57) * side, .3, sin(a + 1.57) * side).multiplyScalar(tall * .09))
      const light = .3 + .5 * (middle.y - y - tall * .35) / (tall * .6) + roll(-.08, .08)
      clump(leaves, roll, middle, tall * roll(.1, .135), 16, kind, light, heart, bend)
    }
  }
}
```

Nine boughs, turned by 2.4 radians each, shorter towards the top. Each carries three clumps. `bend` tells the wind how much a point may move: 0 at the foot, 1 at the top.

<!-- code: guide/examples/first-land/step-7.js -->
```js
function crownMaterial(land) {
  const material = new T.MeshLambertMaterial({map: leafPicture(), vertexColors: true, side: T.DoubleSide, alphaTest: .42})
  material.userData.noGrain = true
  patch(material, 'leaves', shader => {
    after(shader, 'fragmentShader', 'normal_fragment_begin', 'normal *= faceDirection;')
    // Leaves are thin. A little sun always comes through them.
    after(shader, 'fragmentShader', 'emissivemap_fragment', 'totalEmissiveRadiance += diffuseColor.rgb * .2;')
  })
  return material
}

function treeWind(land, material) {
  patch(material, 'tree wind', shader => {
    shader.uniforms.time = land.time
    declare(shader, 'vertexShader', 'uniform float time; attribute vec2 sway;')
    after(shader, 'vertexShader', 'begin_vertex', `
      float gust = sin(time * 1.6 - position.x * .38 - position.z * .23);
      float shiver = sin(time * 4.3 + position.x * 2.5 + position.z * 1.9 + position.y);
      transformed.x += sway.x * .16 * gust;
      transformed.y += sway.y * .035 * shiver;
      transformed.z += sway.x * .06 * gust + sway.y * .03 * shiver;`)
  })
}

function meshOf(land, name, lists, material) {
  const shape = shapeOf(lists.points, lists.colors, lists.normals)
  shape.setAttribute('sway', new T.Float32BufferAttribute(lists.sway, 2))
  if (lists.uvs.length) shape.setAttribute('uv', new T.Float32BufferAttribute(lists.uvs, 2))
  const mesh = new T.Mesh(shape, material)
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  land.scene.add(mesh)
}
```

- `alphaTest: .42` drops every pixel that is less than 42% opaque. So leaves can be drawn in any order. Real transparency would have to be sorted.
- `side: DoubleSide` shows cards from behind too, and `normal *= faceDirection` undoes the turned normal that three.js gives to back sides. We want the round light from both sides.
- `totalEmissiveRadiance` adds light that is always there, 20% of the leaf colour. Leaves are thin and let the sun through.

Where do they stand?

<!-- code: guide/examples/first-land/step-7.js -->
```js
export function addTrees(land) {
  // The first ones are placed by hand, because they make the picture.
  const trees = [
    {x: 24, z: 92, tall: 13, kind: 'amber'}, {x: -21, z: 88, tall: 11, kind: 'green'},
    {x: -40, z: 66, tall: 9, kind: 'red'}, {x: -14, z: 44, tall: 8, kind: 'amber'},
    {x: 26, z: 44, tall: 9, kind: 'green'}, {x: 40, z: 60, tall: 8, kind: 'red'}
  ]
  // The others find their own place, never too near to the path or to each other.
  const kinds = ['green', 'amber', 'green', 'red']
  for (const {x, z, luck} of scatter(97, 200, [-90, 90, 14, 108], (x, y, z) =>
    y > 1.8 && trail(x, z) > 5 && steepness(x, z) < .6 && !(Math.abs(x - 3) < 20 && z > 72))) {
    if (trees.length > 30) break
    if (trees.some(t => Math.hypot(t.x - x, t.z - z) < 11) || Math.hypot(x + 27, z - 56) < 11) continue
    trees.push({x, z, tall: mix(6, 11, luck), kind: kinds[trees.length % 4]})
  }
  const wood = newLists(), leaves = newLists()
  for (const tree of trees) {
    growTree(wood, leaves, tree)
    land.solid.push({x: tree.x, z: tree.z, r: tree.tall * .06})
  }
  // Bushes are clumps without a trunk.
  const roll = dice(31)
  for (const {x, y, z, luck} of scatter(53, 90, [-85, 85, 12, 112], (x, y, z) => y > 1.2 && trail(x, z) > 2.6)) {
    const size = mix(.45, 1.1, luck), heart = vec(x, y - size, z)
    for (let i = 0; i < 3; i++) {
      const middle = vec(x + roll(-1, 1) * size, y + size * .3, z + roll(-1, 1) * size)
      clump(leaves, roll, middle, size * roll(.6, 1), 10, luck > .82 ? 'red' : 'green', .28 + roll(0, .2), heart, () => .1)
    }
  }
  const bark = new T.MeshLambertMaterial({vertexColors: true}), crown = crownMaterial(land)
  treeWind(land, bark)
  treeWind(land, crown)
  meshOf(land, 'Wood', wood, bark)
  meshOf(land, 'Leaves', leaves, crown)
}
```

Six trees are placed by hand. The amber one at the right edge and the green one on the left are the frame of the picture. The rest is scattered by rule, at least 11 m apart. All trees together are two meshes, one of wood and one of leaves.

Across the lake a tree is a few pixels high. So it gets a few triangles:

<!-- code: guide/examples/first-land/step-7.js -->
```js
// ------------------------------------------------------------- the far wood
// 170 metres away a tree is three cones or one dented ball. Its colour does the rest.
export function addForest(land) {
  const points = [], colors = [], normals = [], sides = 7
  for (const [low, high, wide, light] of [[.08, .5, .3, .62], [.3, .74, .23, .8], [.54, 1, .16, 1]]) {
    for (let j = 0; j < sides; j++) {
      const a = j / sides * 2 * PI, b = (j + 1) / sides * 2 * PI
      for (const [angle, y, r, shade] of [[a, low, wide, .62], [(a + b) / 2, high, 0, 1.15], [b, low, wide, .62]]) {
        points.push(cos(angle) * r, y, sin(angle) * r)
        normals.push(cos(angle), .45, sin(angle))
        colors.push(light * shade, light * shade, light * shade)
      }
    }
  }
  const material = new T.MeshLambertMaterial({vertexColors: true})
  material.userData.noGrain = true
  const spots = scatter(61, 1500, [-146, 146, -110, 4], (x, y, z) => {
    const island = Math.hypot(x - ISLAND.x, z - ISLAND.z)
    return y > 2 && (island > 26 || island > 18 && z < ISLAND.z + 12)
  })
  const deep = new T.Color(0x2f6b4c), fresh = new T.Color(0x86b04a)
  const firs = spots.filter((_, i) => i % 4), round = spots.filter((_, i) => i % 4 === 0)
  plant(land, 'Far firs', shapeOf(points, colors, normals), material, firs, ({luck}, helper, color) => {
    helper.scale.set(mix(6, 9, luck), mix(5, 10.5, luck), mix(6, 9, luck))
    color.copy(deep).lerp(fresh, .8 * luck ** 2)
  }).castShadow = true

  const ball = new T.IcosahedronGeometry(1, 2), p = ball.attributes.position, tones = []
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const dent = 1 + .14 * sin(x * 5 + y * 3) + .12 * cos(z * 6 - y * 4), light = .75 + .3 * y
    p.setXYZ(i, x * dent, y * dent * .9 + .8, z * dent)
    tones.push(light, light, light)
  }
  ball.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  plant(land, 'Far round trees', ball, material, round, ({luck}, helper, color) => {
    helper.scale.setScalar(mix(1.6, 3, luck))
    color.copy(deep).lerp(fresh, .45 + .55 * luck)
  }).castShadow = true
}
```

Three cones or one dented ball, up to 1500 of them in two draw calls. **Never build what nobody can see.** From the hill you would not guess it.

<details>
<summary>step-7.js, the last lines: the recipe so far</summary>

<!-- code: guide/examples/first-land/step-7.js -->
```js
export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addTrees(land)
  addForest(land)
  addGrain(land)
  addToon(land)
}
```

</details>

The real trees are in [grove.js](../src/scenery/grove.js). They have roots, moss, and crowns that lose cards when you walk away while the others grow a little, so nobody notices.

**What changed for the eye:** warm red and amber against blue and green. The near trees frame the view, the far wood gives it size.

## Step 8: buildings

![A white castle with blue roofs on the island, a stone bridge, and a red and white windmill on the knoll](images/first-8.jpg)

The land needs somebody who lived there. Buildings are simpler than trees: boxes, cylinders and cones, sorted well. What makes them pretty is proportion and a few colours that come back: cream and white walls, blue and red roofs, gold where something ends.

<details>
<summary>step-8.js, part 1: what it borrows</summary>

<!-- code: guide/examples/first-land/step-8.js -->
```js
// Step 8: buildings. Boxes, cylinders and turned profiles, poured into one mesh.
import * as T from 'three'
import {Pieces, patch, declare, after} from './common.js'
import {addGround, lookout, height, ISLAND} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow} from './step-6.js'
import {addTrees, addForest} from './step-7.js'
```

</details>

<!-- code: guide/examples/first-land/step-8.js -->
```js
const {sin, cos, PI} = Math
const box = (w, h, d) => new T.BoxGeometry(w, h, d)
const tube = (top, bottom, h, sides = 18) => new T.CylinderGeometry(top, bottom, h, sides)
// A turned profile: [radius, height] from below to above, spun around.
const turned = (profile, sides = 18) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)

const CREAM = 0xf0e4cd, STONE = 0xb7aea2, RED = 0xc8322b, WOOD = 0x7a4a34, GOLD = 0xe0a83c
const WHITE = 0xf3eee6, BLUE = 0x2f5db3, NIGHT = 0x2c3557
```

`turned` is a lathe: you give the outline of one side and it is spun around. It makes roofs that bend outwards at the bottom like a hat, which a plain cone cannot do.

<!-- code: guide/examples/first-land/step-8.js -->
```js
// ---------------------------------------------------------------- the mill
export const MILL = {x: -27, z: 56, turn: .42}

export function addMill(land) {
  const {x, z, turn} = MILL, y = height(x, z) - .4
  const mill = new Pieces()
  mill.add(tube(4.5, 4.9, 1.2), STONE, 0, .6)
  mill.add(tube(3.1, 4.2, 7.4), CREAM, 0, 4.8)
  mill.add(tube(3.9, 3.3, .5), WOOD, 0, 8.6)             // the gallery
  mill.add(tube(2.75, 3, 3.6), CREAM, 0, 10.6)
  for (let i = 0; i < 12; i++) {                         // rail and beams all around
    const a = i / 12 * 2 * PI
    mill.add(box(.14, 1, .14), WOOD, cos(a) * 3.75, 9.3, sin(a) * 3.75, -a)
    mill.add(box(.16, 3.6, .3), RED, cos(a) * 2.86, 10.6, sin(a) * 2.86, -a)
  }
  mill.add(new T.TorusGeometry(3.75, .09, 5, 24).rotateX(PI / 2), WOOD, 0, 9.8)
  mill.add(turned([[3.7, 12.1], [3.5, 12.4], [2.6, 13.6], [1.5, 15.2], [.5, 16.5], [0, 17]]), RED)
  mill.add(new T.SphereGeometry(.3, 10, 8), GOLD, 0, 17.2)
  // Everything that has a front looks towards +z before the mill is turned.
  mill.add(box(1.7, 2.7, .7), WOOD, 0, 2.5, 3.75)
  mill.add(box(1.25, 2.3, .8), 0x4b2d25, 0, 2.3, 3.78)
  for (const [side, up, out] of [[-1.6, 6, 3.2], [1.6, 6, 3.2], [0, 6.6, 3.45]]) {
    mill.add(box(.95, 1.35, .5), WOOD, side, up, out)
    mill.add(box(.65, 1.05, .56), NIGHT, side, up, out)
  }
  mill.add(tube(.34, .34, 2.2, 10).rotateX(PI / 2), WOOD, 0, 11.6, 3.6)
  const body = mill.mesh('Mill')
  body.position.set(x, y, z)
  body.rotation.y = turn

  // The sails are a mesh of their own, because they move.
  const sails = new Pieces()
  for (let arm = 0; arm < 4; arm++) {
    const a = arm * PI / 2, place = (u, v) => [cos(a) * v - sin(a) * u, sin(a) * v + cos(a) * u]
    const bar = (w, h, d, color, u, v, out) => {
      const [px, py] = place(u, v)
      sails.add(box(h, w, d), color, px, py, out, 0, a)
    }
    bar(.24, 8.6, .22, WOOD, 0, 4.4, 0)
    for (let i = 0; i < 7; i++) bar(1.75, .84, .07, i % 2 ? WHITE : RED, .85, 2.3 + i * .94, .1)
    bar(.12, 6.7, .14, WOOD, 1.75, 5.1, .1)
  }
  sails.add(new T.SphereGeometry(.55, 12, 10), GOLD, 0, 0, .1)
  const wheel = sails.mesh('Sails')
  wheel.position.set(0, 11.6, 4.9)
  wheel.castShadow = false                               // its shadow would stand still
  body.add(wheel)
  land.moves.push(time => { wheel.rotation.z = -time * .5 })
  land.scene.add(body)
  land.solid.push({x, z, r: 4.9})
}
```

- The mill stands 40 cm deep in the ground: `height(x, z) - .4`. On a slope one side would float otherwise.
- The windows are boxes that stick out of the wall by about a third of a metre, a wooden one and a smaller dark one inside. They throw small shadows, and that is why you believe them.
- The sails turn, so they are a mesh of their own. They must not throw a shadow, because the shadows were drawn once and would stand still.
- `land.moves.push(...)` turns them a little before each picture. This is the only thing in the land that JavaScript moves.

The castle is a table of towers and a function that builds one:

<!-- code: guide/examples/first-land/step-8.js -->
```js
// -------------------------------------------------------------- the castle
// [x, z, radius, height of the wall, height of the roof], measured from the island
const TOWERS = [
  [0, -2, 4.6, 30, 15], [-5.5, 1.5, 2.3, 27, 10], [5.2, 0, 2.1, 33, 11],
  [-9, -3, 2.7, 18, 9], [9.5, -2, 2.7, 20, 9], [-3.6, 5.5, 2, 18, 8], [4, 6, 2.1, 16, 8],
  [-14, 3, 2.3, 11, 7], [14, 4, 2.3, 12, 7], [-10.5, 8.5, 1.9, 9, 6], [10.5, 9, 1.9, 9, 6],
  [-3, 13, 1.7, 9.5, 5.5], [3, 13, 1.7, 9.5, 5.5]
]
const FLAGS = [[0, -2, 46], [5.2, 0, 44.3], [-5.5, 1.5, 37.3]]

export function addCastle(land) {
  const castle = new Pieces(), floor = 4.6
  const tower = (x, z, r, wall, roof) => {
    castle.add(tube(r, r * 1.08, wall, 14), WHITE, x, wall / 2, z)
    castle.add(tube(r * 1.2, r, r * .4, 14), WHITE, x, wall, z)
    castle.add(tube(r * 1.25, r * 1.25, r * .12, 14), GOLD, x, wall + r * .25, z)
    // The roof bends outwards at the eaves, like a hat.
    const top = wall + r * .3
    castle.add(turned([[r * 1.35, top], [r * 1.02, top + roof * .16], [r * .55, top + roof * .5], [r * .16, top + roof * .87], [0, top + roof]], 14), BLUE, x, 0, z)
    castle.add(new T.SphereGeometry(r * .11, 8, 6), GOLD, x, top + roof, z)
    for (let level = wall - r * 1.1, i = 0; level > 3 && i < 4; level -= 4.4, i++) for (const a of [-.75, 0, .75]) {
      castle.add(box(r * .22, r * .62, .3), NIGHT, x + sin(a) * r * 1.01, level, z + cos(a) * r * 1.01, a)
    }
  }
  for (const t of TOWERS) tower(...t)
  // Halls between the towers: a box and a roof with two slopes.
  const hall = (x, z, w, h, d) => {
    castle.add(box(w, h, d), WHITE, x, h / 2, z)
    const gable = new T.Shape([[-d / 2 - .5, 0], [d / 2 + .5, 0], [0, d * .62]].map(p => new T.Vector2(...p)))
    castle.add(new T.ExtrudeGeometry(gable, {depth: w + .6, bevelEnabled: false}).translate(0, 0, -w / 2 - .3), BLUE, x, h, z, PI / 2)
    for (let i = -1; i <= 1; i++) castle.add(box(w * .1, h * .28, .3), NIGHT, x + i * w * .3, h * .66, z + d / 2)
  }
  hall(0, 1, 15, 14, 7)
  hall(-8, 4, 9, 8, 6)
  hall(8, 4, 9, 9, 6)
  // The outer wall with its battlements, and the gate.
  for (const [x, z, w, turn] of [[-8.6, 11.4, 10.5, .3], [8.6, 11.4, 10.5, -.3], [-14.6, 5.5, 8, 1.1], [14.6, 5.5, 8, -1.1]]) {
    castle.add(box(w, 5.4, 1.2), WHITE, x, 2.7, z, turn)
    for (let i = 0; i < 6; i++) {
      const along = (i - 2.5) * w / 6
      castle.add(box(w / 12, .8, 1.3), WHITE, x + cos(turn) * along, 5.8, z - sin(turn) * along, turn)
    }
  }
  castle.add(box(5, 7.4, 2), WHITE, 0, 3.7, 13)
  castle.add(box(2.6, 4.6, 2.2), WOOD, 0, 2.3, 13.05)
  castle.add(tube(1.3, 1.3, 2.2, 16).rotateX(PI / 2), WOOD, 0, 4.6, 13.05)
  castle.add(box(5.4, .4, 2.3), GOLD, 0, 7.5, 13)
  for (const [x, y, z] of [[-1.7, 20, 2.9], [1.7, 20, 2.9], [-5, 10, 4.8], [5, 10, 4.8]]) castle.add(box(1.1, 6, .2), RED, x, y, z)
  const mesh = castle.mesh('Castle')
  mesh.position.set(ISLAND.x, floor, ISLAND.z)
  land.scene.add(mesh)

  // Flags. A wave runs through the cloth in the shader.
  const cloth = new Pieces(), poles = new Pieces()
  for (const [x, z, y] of FLAGS) {
    poles.add(tube(.08, .08, 4, 6), GOLD, x, y + 1.6, z)
    cloth.add(new T.PlaneGeometry(3.4, 1.5, 8, 1).translate(1.7, 0, 0), RED, x, y + 2.7, z)
  }
  const waving = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})
  patch(waving, 'flag', shader => {
    shader.uniforms.time = land.time
    declare(shader, 'vertexShader', 'uniform float time;')
    after(shader, 'vertexShader', 'begin_vertex', `
      transformed.z += .3 * sin(position.x * 1.9 - time * 5.);`)
  })
  mesh.add(cloth.mesh('Flags', waving), poles.mesh('Flag poles'))
}
```

Look at the table first. The tallest tower stands in the middle, the others get lower to both sides and to the front. From far away the outline is a triangle. **Judge a building by its outline first.** Squint, or look at it from 200 m. Everything else is detail: a thicker ring under each roof, a gold line, windows on three sides, battlements.

`Flags` shows once more how little a moving thing needs: a plane with eight parts and one sine wave.

<!-- code: guide/examples/first-land/step-8.js -->
```js
// -------------------------------------------------------------- the bridge
export function addBridge(land) {
  const bridge = new Pieces(), deck = 9, span = 12, z = ISLAND.z - 2
  // One bay: a wall with an arch cut out of its lower side.
  const bay = new T.Shape()
  bay.moveTo(-span / 2, -deck - 7).lineTo(-span / 2, 0).lineTo(span / 2, 0).lineTo(span / 2, -deck - 7)
  bay.lineTo(span / 2 - 1.3, -deck - 7).lineTo(span / 2 - 1.3, -5.6)
  bay.absarc(0, -5.6, span / 2 - 1.3, 0, PI, false)
  bay.lineTo(-span / 2 + 1.3, -deck - 7)
  for (let i = 0; i < 6; i++) {
    const x = ISLAND.x + 24 + i * span
    bridge.add(new T.ExtrudeGeometry(bay, {depth: 5, bevelEnabled: false, curveSegments: 14}).translate(0, 0, -2.5), WHITE, x, deck, z)
    bridge.add(box(1.9, deck + 2.4, 6.2), WHITE, x + span / 2, (deck + 2.4) / 2 - 1, z)
    bridge.add(new T.ConeGeometry(1.1, 1.8, 4).rotateY(PI / 4), GOLD, x + span / 2, deck + 2.4, z + 2.4)
    for (const side of [-1, 1]) {
      bridge.add(box(span, .9, .4), WHITE, x, deck + .45, z + side * 2.5)
      bridge.add(box(span, .2, .6), GOLD, x, deck + .95, z + side * 2.5)
    }
  }
  land.scene.add(bridge.mesh('Bridge'))
}
```

A bay of the bridge is a flat outline with an arch cut out, pulled 5 m deep. Six of them, a pillar between each two.

<!-- code: guide/examples/first-land/step-8.js -->
```js
// ------------------------------------------------------------- the landing
// Its measures stand here once. Step 12 walks on the same numbers.
export const LANDING = {x: 10, half: 1.3, top: 1.02, from: 25.4, to: 12.6}

export function addLanding(land) {
  const wood = new Pieces(), {x, half, top, from, to} = LANDING
  for (let i = 0; i < 16; i++) {
    wood.add(box(half * 2, .14, .72), i % 3 ? 0x94684a : 0x7f5840, x, top - .07, from - .4 - i * .8, .02 * sin(i * 7))
  }
  for (const z of [from - 2, (from + to) / 2, to + .4]) for (const side of [-1, 1]) {
    wood.add(tube(.13, .15, 6, 8), WOOD, x + side * (half - .1), -1.2, z)
  }
  land.scene.add(wood.mesh('Landing'))
}

export function addBuildings(land) {
  addMill(land)
  addCastle(land)
  addBridge(land)
  addLanding(land)
}
```

The measures of the landing are written once, in `LANDING`. In step 12 you will walk on the planks, and the walking code reads the same numbers. When looks and floor come from one source, they can never disagree. The palace in Blue Deep works that way too: see [palace-ground.js](../src/palace-ground.js).

<details>
<summary>step-8.js, the last lines: the recipe so far</summary>

<!-- code: guide/examples/first-land/step-8.js -->
```js
export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addTrees(land)
  addForest(land)
  addBuildings(land)
  addGrain(land)
  addToon(land)
}
```

</details>

**What changed for the eye:** there is a goal. The path, the bridge and the sails all lead to the castle.

## Step 9: sky and mountains

![White banks of cloud, a large pale moon and snowy mountains with misty feet behind the castle](images/first-9.jpg)

The sky fills a third of the picture. A plain colour wastes it. The new sky is a large ball around you, and each pixel of it asks: in which direction do I look?

<details>
<summary>step-9.js, part 1: what it borrows</summary>

<!-- code: guide/examples/first-land/step-9.js -->
```js
// Step 9: a sky with banks of cloud, and mountains whose feet stand in mist.
import * as T from 'three'
import {noise, noiseAt, smooth, patch, declare} from './common.js'
import {addGround, lookout} from './step-2.js'
import {addLight, addStones, SUN, HAZE} from './step-3.js'
import {paintGround, addGrain, worldTools} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow} from './step-6.js'
import {addTrees, addForest} from './step-7.js'
import {addBuildings} from './step-8.js'
```

</details>

<!-- code: guide/examples/first-land/step-9.js -->
```js
// ---------------------------------------------------------------- the dome
export function addSky(land) {
  const material = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: {time: land.time, noiseMap: {value: noise}, sun: {value: SUN}, haze: {value: new T.Color(HAZE)}},
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        // Only the turn of the camera counts, not its place: nobody reaches the sky.
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform float time;
      uniform sampler2D noiseMap;
      uniform vec3 sun, haze;

      // How deep inside a cloud is this point of the sky? Below 0 is clear air.
      // at.x goes once around the horizon from 0 to 1, at.y is the height.
      float cloud(vec2 at) {
        float drift = time * .0002;
        // The upper edge of the bank rises and falls along the horizon.
        float top = .02 + .31 * smoothstep(.42, .78, textureLod(noiseMap, vec2(at.x * 2. + .55 + drift, .37), 0.).r);
        vec2 q = vec2(at.x * 6. + drift * 3., at.y * 1.6);
        float puffs = textureLod(noiseMap, q, 0.).b * .55
                    + textureLod(noiseMap, q * 2. + .31, 0.).b * .28
                    + textureLod(noiseMap, q * 5. + .17, 0.).b * .11
                    + textureLod(noiseMap, q * 11., 0.).r * .06;
        return (top - at.y) * 3. + (puffs - .62) * 1.3;
      }

      void main() {
        vec3 d = normalize(ray);
        float up = max(d.y, 0.);

        // Pale at the horizon, deep blue above.
        vec3 color = mix(haze, vec3(.06, .34, .86), smoothstep(.01, .17, up));
        color = mix(color, vec3(.01, .13, .55), smoothstep(.12, .7, up));

        // Thin streaks, very high. Dividing by the height lays them on a flat ceiling.
        vec2 ceiling = d.xz / (up + .16);
        float streak = texture2D(noiseMap, ceiling * vec2(.05, .19) + time * .0005).r;
        color = mix(color, vec3(.86, .94, 1.), .5 * smoothstep(.5, .85, streak) * smoothstep(.1, .3, up));

        // A pale moon by day: a disc that is brightest at its rim.
        float moon = length(d - normalize(vec3(.40, .185, -1.))) / .085;
        float disc = 1. - smoothstep(.985, 1.01, moon);
        color = mix(color, vec3(.80, .93, 1.), disc * (.12 + .62 * pow(min(moon, 1.), 7.)));

        // The bank of cloud. A second look a little nearer to the sun tells
        // whether there is more cloud in the way: then this side is in shade.
        vec2 at = vec2(atan(d.x, -d.z) / 6.2832 + .5, d.y);
        float here = cloud(at);
        float toSun = cloud(at + vec2(-.008, .026));
        float cover = smoothstep(0., .04, here);
        float light = smoothstep(-.12, .22, here - toSun);
        vec3 white = mix(vec3(.42, .58, .82), vec3(1.12, 1.06, .97), light);
        // Its foot melts into the haze.
        white = mix(haze, white, smoothstep(.0, .13, up));
        color = mix(color, white, cover * .97);

        // The air glows around the sun.
        float glow = max(dot(d, sun), 0.);
        color += vec3(1., .82, .52) * (.22 * pow(glow, 12.) + 3. * smoothstep(.9993, .9997, glow));

        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`
  })
  const dome = new T.Mesh(new T.SphereGeometry(1200, 32, 20), material)
  dome.name = 'Sky'
  dome.frustumCulled = false
  dome.renderOrder = -1
  land.scene.add(dome)
}
```

- **The ball never comes nearer.** `mat3(viewMatrix)` keeps the turn of the camera and drops its place. And `depthWrite: false` with `renderOrder = -1` lets everything else be drawn over it.
- **Three blues.** Haze at the horizon, a clear blue above it, a deep one at the top. The haze is the same colour as the fog of step 3. This is why the far water and the sky meet without a line.
- **The clouds** are one function, `cloud(at)`. It says how deep inside a cloud a point lies. `(top - at.y)` is a wall of cloud with a wavy upper edge. The round puffs of the noise bite into it in three sizes, and a finer noise frays it. That is why the edges look like cauliflower.
- **Their light** is the best trick here. Ask `cloud` a second time, a little nearer to the sun. If there is less cloud in that direction, this point is on the lit side. The difference of two numbers makes all of the white and blue in the picture.
- `textureLod(..., 0.)` always reads the sharp noise. The angle `atan` jumps from 1 to 0 behind you, and without this you would see a thin line there.

<!-- code: guide/examples/first-land/step-9.js -->
```js
// ----------------------------------------------------------- the mountains
// A ring around the land. Noise folded in the middle gives sharp ridges.
export function addMountains(land) {
  const around = 360, deep = 22, points = [], index = []
  const ridge = (u, v) => 1 - Math.abs(2 * noiseAt(u, v) - 1)
  for (let j = 0; j <= deep; j++) for (let i = 0; i <= around; i++) {
    const turn = i / around, across = j / deep, r = 390 + 330 * across
    const x = Math.sin(turn * 2 * Math.PI) * r, z = -Math.cos(turn * 2 * Math.PI) * r
    const big = ridge(x * .0011 + .13, z * .0011 + .4), small = ridge(x * .0043, z * .0043 + .2)
    const chain = smooth(0, .55, across) * smooth(1.15, .7, across)
    points.push(x, -6 + 128 * chain * (big ** 2 * .72 + .2 * small + .05 * ridge(x * .013, z * .013)), z)
    if (i && j) {
      const k = points.length / 3 - 1, below = k - around - 1
      index.push(below - 1, below, k - 1, below, k, k - 1)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  const material = new T.MeshLambertMaterial({fog: false})
  material.userData.noGrain = true
  patch(material, 'mountains', shader => {
    shader.uniforms.noiseMap = {value: noise}
    shader.uniforms.haze = {value: new T.Color(HAZE)}
    declare(shader, 'fragmentShader', worldTools + 'uniform vec3 haze;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `
        vec3 far = worldPlace();
        float level = toWorld(vNormal).y;
        float rough = texture2D(noiseMap, far.xz * .012 + far.y * .006).r;
        // Snow lies high up and where the rock is not too steep.
        float snow = smoothstep(44., 74., far.y + 30. * (rough - .5) + 40. * (level - .62));
        diffuseColor.rgb = mix(vec3(.10, .19, .29) * (.7 + .6 * rough), vec3(.92, .96, 1.), snow);`)
      // Mist fills the valleys: thick at the lake, thin at the peaks.
      .replace('#include <tonemapping_fragment>', `
        gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, mix(.96, .26, smoothstep(-5., 70., far.y)));
        #include <tonemapping_fragment>`)
  })
  const mesh = new T.Mesh(shape, material)
  mesh.name = 'Mountains'
  land.scene.add(mesh)
}
```

`ridge` folds noise: values around the middle become the highest. That turns soft hills into sharp ridges. The large folds are squared, so valleys get wide and peaks steep.

Then two rules paint them. Snow lies where it is high and not too steep. And **mist fills the valleys**: at the lake 96% of the colour is haze, at 70 m only 26%. So the mountains float above the water, and they look as if they were very far away. In truth they begin 390 m from the middle of the land.

<details>
<summary>step-9.js, the last lines: the recipe so far</summary>

<!-- code: guide/examples/first-land/step-9.js -->
```js
export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addTrees(land)
  addForest(land)
  addBuildings(land)
  addSky(land)
  addMountains(land)
  addGrain(land)
  addToon(land)
}
```

</details>

Some of the real lands have clouds with real volume, which is a chapter of its own: [Skies, clouds and weather](11-skies-clouds-and-weather.md).

**What changed for the eye:** the world does not end at the edge of the picture any more.

## Step 10: water

![The lake mirrors the castle and the sky, turquoise at the shore and deep blue in the middle](images/first-10.jpg)

Water is four things at once. It is a **mirror**, a **window**, a **colour** and **foam**. If one of them is missing, it looks like glass or like paint.

![The shore from close by: sand shines through clear water, a white line of foam rolls in, the castle is mirrored farther out](images/first-10-shore.jpg)

<details>
<summary>step-10.js, part 1: what it borrows</summary>

<!-- code: guide/examples/first-land/step-10.js -->
```js
// Step 10: water. It is four things at once: a mirror, a window, a colour and foam.
import * as T from 'three'
import {noise, dice} from './common.js'
import {addGround, lookout, height, EXTENT, ISLAND} from './step-2.js'
import {addLight, addStones, SUN, HAZE} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow} from './step-6.js'
import {addTrees, addForest} from './step-7.js'
import {addBuildings} from './step-8.js'
import {addSky, addMountains} from './step-9.js'
```

</details>

<!-- code: guide/examples/first-land/step-10.js -->
```js
// A chart of the lake: how deep is it at every place? The shader reads it like a picture.
function depthChart() {
  const n = 384, data = new Uint16Array(n * n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const depth = -height(((i + .5) / n - .5) * EXTENT, ((j + .5) / n - .5) * EXTENT)
    data[j * n + i] = T.DataUtils.toHalfFloat(depth)     // half floats can be smoothed on every device
  }
  const chart = new T.DataTexture(data, n, n, T.RedFormat, T.HalfFloatType)
  chart.magFilter = chart.minFilter = T.LinearFilter
  chart.needsUpdate = true
  return chart
}
```

The shader has to know how deep the lake is. You have a function for that, but the graphics card cannot call it. So you ask it 147,456 times and write the answers into a picture. This is a general trick: **whatever JavaScript knows can become a picture for the shader.**

<details>
<summary>step-10.js, part 3: a picture of waves</summary>

<!-- code: guide/examples/first-land/step-10.js -->
```js
// The slopes of many crossing waves in one picture that repeats without a seam.
function waveSlopes() {
  const n = 256, data = new Uint8Array(n * n * 4)
  const roll = dice(9)
  const waves = Array.from({length: 34}, (_, k) => {
    // Whole numbers of waves across the picture, so that the edges fit.
    const angle = (roll() - .5) * 2, count = 4 + k * .8
    return {u: Math.round(Math.sin(angle) * count), v: Math.round(Math.cos(angle) * count), shift: roll() * 6.28, power: 1 / (3 + k * .5)}
  })
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let x = 0, y = 0, crest = 0
    for (const w of waves) {
      const a = (w.u * i + w.v * j) / n * 6.2832 + w.shift, c = Math.cos(a) * w.power * .16
      x += c * w.u; y += c * w.v; crest += Math.sin(a) * w.power
    }
    data.set([128 + 46 * x, 128 + 46 * y, 128 + 52 * crest, 255], (j * n + i) * 4)
  }
  const slopes = new T.DataTexture(data, n, n)
  slopes.wrapS = slopes.wrapT = T.RepeatWrapping
  slopes.magFilter = T.LinearFilter
  slopes.minFilter = T.LinearMipmapLinearFilter
  slopes.generateMipmaps = slopes.needsUpdate = true
  slopes.anisotropy = 8
  return slopes
}
```

</details>

The picture of waves holds slopes, not heights, because a mirror only cares about slopes. 34 waves cross each other. Each fits a whole number of times into the picture, so the edges meet.

<!-- code: guide/examples/first-land/step-10.js -->
```js
export function addWater(land) {
  const {scene, renderer, lake} = land

  // The mirror: six pictures of the finished land, taken once from the middle
  // of the lake. Call this after everything else, or it will be missing in them.
  const eye = new T.Vector3(ISLAND.x - 2, 3, -10)
  const mirror = new T.WebGLCubeRenderTarget(1024, {type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter})
  const six = new T.CubeCamera(.5, 1500, mirror)
  six.position.copy(eye)
  lake.visible = false
  six.update(renderer, scene)
  lake.visible = true

  lake.material = new T.ShaderMaterial({
    uniforms: {
      time: land.time, noiseMap: {value: noise}, slopes: {value: waveSlopes()}, chart: {value: depthChart()},
      mirror: {value: mirror.texture}, eye: {value: eye}, sun: {value: SUN}, haze: {value: new T.Color(HAZE)}
    },
    vertexShader: `
      varying vec3 place;
      void main() {
        place = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.);
      }`,
    fragmentShader: `
      varying vec3 place;
      uniform float time;
      uniform sampler2D noiseMap, slopes, chart;
      uniform samplerCube mirror;
      uniform vec3 eye, sun, haze;

      float depthAt(vec2 p) {
        vec2 uv = p / ${EXTENT.toFixed(1)} + .5;
        vec2 edge = step(vec2(0.), uv) * step(uv, vec2(1.));
        return mix(7., texture2D(chart, uv).r, edge.x * edge.y);
      }

      void main() {
        vec2 p = place.xz;
        vec3 view = normalize(cameraPosition - place);
        float away = distance(cameraPosition, place);
        float depth = depthAt(p);

        // 1. Ripples. Three sizes run in different directions.
        vec3 a = texture2D(slopes, p * .017 + vec2(.004, -.013) * time).xyz - .5;
        vec3 b = texture2D(slopes, mat2(.8, .6, -.6, .8) * p * .045 + vec2(-.012, -.019) * time).xyz - .5;
        vec3 c = texture2D(slopes, mat2(.6, -.8, .8, .6) * p * .13 + vec2(.02, .031) * time).xyz - .5;
        vec2 slope = a.xy * .5 + b.xy * .34 + c.xy * .2;
        float crest = .5 + a.z * .7 + b.z * .5;
        // Calm near the bank and far away. Far ripples would only flicker.
        float calm = mix(.28, .06, smoothstep(20., 220., away)) * mix(.45, 1., smoothstep(0., 2.5, depth));
        vec3 normal = normalize(vec3(-slope.x * calm, 1., -slope.y * calm));

        // 2. The mirror. The pictures were taken from ONE place. Ask where the
        // ray would meet a wall 62 m around that place, and look there.
        vec3 ray = reflect(-view, normal);
        ray.y = abs(ray.y);
        vec3 from = place - eye;
        float along = dot(from, ray), room = 62. * 62. - dot(from, from);
        float reach = max(-along + sqrt(max(along * along + room, 0.)), 0.);
        vec3 reflection = textureCube(mirror, from + ray * reach, 1.).rgb;
        // Outside of that wall only the misty feet of the mountains are left to see.
        reflection = mix(reflection, haze, smoothstep(44., 66., length(from)));

        // 3. The window. Looking down you see the bed, colder and darker with depth.
        vec2 below = p - view.xz / max(view.y, .35) * depth * .5 + slope * .5;
        float bedDepth = max(depthAt(below), 0.);
        float grain = texture2D(noiseMap, below * .06).r;
        vec3 bed = vec3(.66, .56, .34) * (.7 + .5 * grain);
        // Light nets on the bed: two layers of puffs, only where they meet.
        float net = texture2D(noiseMap, below * .09 + slope * .12 + time * .006).b * texture2D(noiseMap, below * .11 - time * .005).b;
        bed += vec3(.5, .6, .4) * smoothstep(.42, .75, net) * .5;
        vec3 body = mix(vec3(.045, .46, .47), vec3(.006, .15, .31), smoothstep(.6, 6., depth + 2.5 * (texture2D(noiseMap, p * .006).r - .5)));
        body += vec3(.01, .07, .08) * (crest - .5);
        // exp() is how water takes light away: the same share with every metre.
        vec3 color = mix(body, bed * vec3(.72, .95, .88), exp(-1.15 * bedDepth));

        // Flat views mirror, steep views look inside. This is Fresnel's rule.
        float grazing = 1. - max(dot(view, normal), 0.);
        color = mix(color, reflection, .05 + .72 * pow(grazing, 4.5));

        // 4. Foam. A line at the bank and a second one that rolls in,
        // both torn by noise.
        float tear = texture2D(noiseMap, p * .16 + slope * .1 + time * .01).r;
        float line = 1. - smoothstep(.02, .16, depth + .16 * (tear - .5));
        float wave = fract(depth * .8 + time * .09 + .4 * tear);
        float rolling = smoothstep(.80, .92, wave) * (1. - smoothstep(.92, 1., wave)) * (1. - smoothstep(.5, 1.7, depth));
        float foam = clamp(line * smoothstep(.25, .5, tear) + .55 * rolling * smoothstep(.4, .65, tear), 0., 1.);
        color = mix(color, vec3(.86, .95, .95), .8 * foam);

        // The sun breaks into sparks on the crests.
        float spark = pow(max(dot(ray, sun), 0.), 420.) * smoothstep(.5, .75, crest);
        color += vec3(1., .88, .62) * spark * 5.;

        color = mix(haze, color, exp(-pow(away * .0021, 2.)));
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`
  })
}
```

**The mirror.** A `CubeCamera` takes six pictures from one place in the lake: ahead, behind, left, right, up, down. It does so once. That is why `addWater` comes after everything else, even after `addToon`. The lake hides itself meanwhile.

One problem remains. The pictures were taken from one place, but you look at every place of the lake. If you only use the direction of the ray, the castle in the mirror would hang in the wrong spot. So the code pretends that there is a round wall, 62 m around the camera place. It works out where the ray hits this wall and looks there. The castle stands about 56 m from that place, so its mirror image is nearly right. The real [lake.js](../src/scenery/lake.js) uses the same idea with a flat wall.

**The window.** Water bends the light. Here that is simply this: look at the bed not straight below, but a little shifted by the wave. Two layers of moving noise make the net of light on the sand.

**The colour.** `exp(-1.15 * bedDepth)` is the share of light that comes back from the bed. At 20 cm it is 80%, at 1 m it is 32%, at 3 m only 3%. What is missing becomes turquoise, then deep blue.

**Fresnel's rule** decides between mirror and window. If you look down steeply, you see into the water. If you look across it flatly, you see the sky. Go to any lake and try it. `pow(grazing, 4.5)` is a cheap form of it.

**Foam** follows the depth too: a line where the water is only a few centimetres deep, and a second line that rolls in. `fract(depth * .8 + time * .09)` counts from 0 to 1 again and again, and because depth is part of it, the line runs along the shore. Noise tears both open.

<details>
<summary>step-10.js, the last lines: the recipe so far</summary>

<!-- code: guide/examples/first-land/step-10.js -->
```js
export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addTrees(land)
  addForest(land)
  addBuildings(land)
  addSky(land)
  addMountains(land)
  addGrain(land)
  addToon(land)
  addWater(land)
}
```

</details>

**What changed for the eye:** the lake holds the picture together. Everything in it appears twice, once sharp and once soft.

## Step 11: the picture

![The same view with richer colours, a soft glow on the clouds, thin dark outlines and darker corners](images/first-11.jpg)

So far three.js writes straight to the screen, and everything brighter than white is cut off. A photographer does it in two stages: take the picture, then develop it. You do the same. The land is drawn into a hidden page that can hold any brightness (HDR, high dynamic range). After that a few small shaders work on it as on a photo.

```mermaid
flowchart LR
  A[Land] --> B[Hidden page: colour and depth]
  B --> C[Only the bright parts]
  C --> D[Five smaller, softer pages]
  D --> E[Glow]
  B --> F[Develop]
  E --> F
  F --> G[Screen]
```

<details>
<summary>step-11.js, part 1: what it borrows</summary>

<!-- code: guide/examples/first-land/step-11.js -->
```js
// Step 11: the picture. Draw into a hidden page first, then develop it like a photo.
import * as T from 'three'
import {addGround, lookout} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow} from './step-6.js'
import {addTrees, addForest} from './step-7.js'
import {addBuildings} from './step-8.js'
import {addSky, addMountains} from './step-9.js'
import {addWater} from './step-10.js'
```

</details>

<!-- code: guide/examples/first-land/step-11.js -->
```js
const LOOK = {exposure: .8, glow: .09, saturation: 1.14, ink: .42, gain: [1.03, 1, .97], lift: [.004, .006, .016]}

const vertexShader = `
  varying vec2 at;
  void main() { at = position.xy * .5 + .5; gl_Position = vec4(position, 1.); }`
```

`LOOK` is the whole mood in one line. In the real project each land has such an object, called `look`.

The glow needs two small shaders. One makes the picture half as large and softer, five times. The other one goes the way back and adds.

<!-- code: guide/examples/first-land/step-11.js -->
```js
// Half the size, four times softer. The first time only bright light passes.
const shrink = `
  varying vec2 at;
  uniform sampler2D source; uniform vec2 pixel; uniform float first;
  vec3 tap(vec2 d) {
    vec3 c = texture2D(source, at + d * pixel).rgb;
    c = c.r + c.g + c.b < 1e4 ? clamp(c, 0., 20.) : vec3(0.);   // a broken pixel must not spread
    if (first > .5) c *= smoothstep(.75, 1.5, max(c.r, max(c.g, c.b)));
    return c;
  }
  void main() {
    vec3 c = tap(vec2(0.)) * .25;
    c += (tap(vec2(-1., -1.)) + tap(vec2(1., -1.)) + tap(vec2(-1., 1.)) + tap(vec2(1., 1.))) * .125;
    c += (tap(vec2(-2., 0.)) + tap(vec2(2., 0.)) + tap(vec2(0., -2.)) + tap(vec2(0., 2.))) * .0625;
    gl_FragColor = vec4(c, 1.);
  }`

// Twice the size again, smoothed with its eight neighbours.
const grow = `
  varying vec2 at;
  uniform sampler2D source; uniform vec2 pixel;
  void main() {
    vec3 c = texture2D(source, at).rgb * 4.;
    for (int i = 0; i < 4; i++) {
      float a = float(i) * 1.5708;
      vec2 side = vec2(cos(a), sin(a)), corner = vec2(cos(a) - sin(a), sin(a) + cos(a));
      c += texture2D(source, at + side * pixel).rgb * 2. + texture2D(source, at + corner * pixel).rgb;
    }
    gl_FragColor = vec4(c / 16., 1.);
  }`
```

Why not blur once with a large brush? A glow that is 100 pixels wide would need thousands of samples for each pixel. Five small pages need nine each, and most of them are tiny.

Then the developing:

<!-- code: guide/examples/first-land/step-11.js -->
```js
const develop = `
  varying vec2 at;
  uniform sampler2D source, depths, bloom;
  uniform vec2 pixel;
  uniform float near, far, exposure, glow, saturation, ink, time;
  uniform vec3 gain, lift;

  // The depth picture keeps small numbers in a crooked way. This makes metres of them.
  float metres(float d) { return near * far / (far - d * (far - near)); }

  // On a flat wall the depth left and right cancel out. At an outline they do not.
  float outline(vec2 p, float z) {
    float d = texture2D(depths, p).r;
    vec2 x = vec2(pixel.x, 0.), y = vec2(0., pixel.y);
    float across = texture2D(depths, p + x).r + texture2D(depths, p - x).r - 2. * d;
    float down = texture2D(depths, p + y).r + texture2D(depths, p - y).r - 2. * d;
    return smoothstep(.014, .07, max(across, down) * z / near);
  }

  // Film: dark stays dark, bright light bends softly towards white.
  vec3 film(vec3 x) {
    x *= exposure;
    return (x * (2.38 * x + .045)) / (x * (2.27 * x + .66) + .115);
  }

  void main() {
    vec3 c = texture2D(source, at).rgb;
    float z = metres(texture2D(depths, at).r);

    // Ink: the colour itself gets darker, a little towards blue. Far lines fade.
    float line = outline(at, z) * ink * (1. - smoothstep(25., 260., z));
    c = mix(c, c * .25 + vec3(.006, .008, .02), line);

    c += texture2D(bloom, at).rgb * glow;
    c = film(max(c, 0.));

    float grey = dot(c, vec3(.2126, .7152, .0722));
    c = mix(vec3(grey), c, saturation);
    c = c * gain + lift * (1. - c) * (1. - c);   // tint the lights, open the shadows
    vec2 edge = at * 2. - 1.;
    c *= 1. - .16 * smoothstep(.4, 2., dot(edge, edge));

    gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    #include <colorspace_fragment>
    // One grain of noise hides the steps in smooth sky.
    gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.99, 78.23))) * 43758.5) - .5) * .012;
  }`
```

In this order, and the order matters:

1. **Ink.** Look at the depth of the pixels left and right. On a flat wall one is nearer and one is farther by the same amount, so the sum cancels out. At the edge of a roof it does not. There a line is drawn: the colour itself, made darker. It fades out between 25 and 260 m, so the far wood does not turn black.
2. **Glow.** Only light above .75 passes the first page, and 9% of the result is added. If you notice the glow, it is too much.
3. **Film.** The curve keeps dark tones dark and bends bright ones towards white without cutting them. The numbers are the ones of [lens.js](../src/real/lens.js).
4. **Colour.** A bit more saturation, `gain` tints the bright parts warm, `lift` tints the dark parts blue.
5. **Corners** get 16% darker. The eye stays in the middle.
6. **Grain.** One speck of noise. Smooth sky has fewer tones on a screen than it needs, and without grain you would see stripes.

<!-- code: guide/examples/first-land/step-11.js -->
```js
export function addLens(land) {
  const {renderer, scene, camera} = land
  const page = extra => new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, depthBuffer: false, ...extra})
  // Half float: a pixel may be brighter than white. samples: smooth edges.
  const frame = page({depthBuffer: true, samples: 4, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType)})
  const levels = [page(), page(), page(), page(), page()]

  // One big triangle covers the whole screen.
  const triangle = new T.BufferGeometry()
  triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const make = (fragmentShader, uniforms, more) => new T.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: T.NoBlending, ...more
  })
  const pixel = () => ({value: new T.Vector2()})
  const shrinking = make(shrink, {source: {value: null}, pixel: pixel(), first: {value: 0}})
  const growing = make(grow, {source: {value: null}, pixel: pixel()}, {blending: T.AdditiveBlending, transparent: true})
  const developing = make(develop, {
    source: {value: frame.texture}, depths: {value: frame.depthTexture}, bloom: {value: levels[0].texture}, pixel: pixel(),
    near: {value: camera.near}, far: {value: camera.far}, time: land.time,
    exposure: {value: LOOK.exposure}, glow: {value: LOOK.glow}, saturation: {value: LOOK.saturation}, ink: {value: LOOK.ink},
    gain: {value: new T.Vector3(...LOOK.gain)}, lift: {value: new T.Vector3(...LOOK.lift)}
  })
  land.look = developing.uniforms

  const quad = new T.Mesh(triangle, developing), still = new T.Camera()
  quad.frustumCulled = false
  const pass = (material, to, from) => {
    if (from) {
      material.uniforms.source.value = from.texture
      material.uniforms.pixel.value.set(1 / from.width, 1 / from.height)
    }
    quad.material = material
    renderer.setRenderTarget(to)
    renderer.render(quad, still)
  }

  land.resize.push(() => {
    const {width, height} = renderer.domElement
    frame.setSize(width, height)
    developing.uniforms.pixel.value.set(1 / width, 1 / height)
    levels.forEach((level, i) => level.setSize(Math.max(2, width >> i + 1), Math.max(2, height >> i + 1)))
  })

  land.draw = () => {
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    // Down: each page takes the one before it.
    levels.forEach((level, i) => {
      shrinking.uniforms.first.value = i ? 0 : 1
      pass(shrinking, level, i ? levels[i - 1] : frame)
    })
    // Up: add every small, wide glow to the next larger one.
    renderer.autoClear = false
    for (let i = levels.length - 1; i > 0; i--) pass(growing, levels[i - 1], levels[i])
    renderer.autoClear = true
    pass(developing, null)
  }
}
```

- `HalfFloatType` lets a pixel be brighter than 1. `samples: 4` gives smooth edges, because the smoothing of the screen does not work on hidden pages.
- `depthTexture` keeps the depth as a picture. The ink needs it.
- One big triangle covers the screen. Two triangles would have a seam in the middle.
- `renderer.autoClear = false` while the glow is added up. Otherwise each page would be emptied before the next one is added.

The complete recipe now gets a name, so that the last step can use it:

<!-- code: guide/examples/first-land/step-11.js -->
```js
// From here on the recipe of the land is finished.
export function addEverything(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addTrees(land)
  addForest(land)
  addBuildings(land)
  addSky(land)
  addMountains(land)
  addGrain(land)
  addToon(land)
  addWater(land)
  addLens(land)
}

export const build = addEverything
```

**What changed for the eye:** less than you might think, and still it is the difference between a program and a picture. Go back and forth between steps 10 and 11.

## Step 12: walk

![The view of somebody who stands on the path: tall grass, flowers, the mill on the left, castle and moon ahead](images/first-12.jpg)

A land is only yours when you can walk to the shore. This step has no graphics at all.

<!-- code: guide/examples/first-land/step-12.js -->
```js
// Step 12: walk on it. Keys, eyes, the ground under your feet and things in the way.
import {mix} from './common.js'
import {height} from './step-2.js'
import {LANDING} from './step-8.js'
import {addEverything} from './step-11.js'

const EYE = 1.7, WALK = 4.2, RUN = 9

// What carries you: the ground, or the planks of the landing above it.
function floor(x, z) {
  const planks = Math.abs(x - LANDING.x) < LANDING.half && z > LANDING.to && z < LANDING.from
  return planks ? Math.max(LANDING.top, height(x, z)) : height(x, z)
}

// May somebody stand here, coming from there?
function free(land, x, z, fromX, fromZ) {
  const y = floor(x, z), step = Math.hypot(x - fromX, z - fromZ)
  if (y < -.35) return false                               // the lake: only wet feet
  if (y - floor(fromX, fromZ) > Math.max(.15, step * 1.2)) return false  // too steep to climb
  return true
}
```

`floor` is the ground, or the planks of the landing if you are on them. `free` says no in two cases: water deeper than 35 cm, and ground that rises too steeply. `Math.max(.15, step * 1.2)` allows a step of 15 cm, so you get onto the planks.

<!-- code: guide/examples/first-land/step-12.js -->
```js
export function addWalker(land) {
  const {canvas, camera} = land
  const you = {x: 1, z: 101, turn: .02, tilt: -.03, up: 0, speedX: 0, speedZ: 0, path: 0}
  const keys = new Set()
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    keys.add(e.code)
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  })
  addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('blur', () => keys.clear())             // or you would walk on forever

  // Drag to look around, with the mouse or a finger.
  canvas.addEventListener('pointerdown', e => canvas.setPointerCapture(e.pointerId))
  canvas.addEventListener('pointermove', e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    you.turn += e.movementX * .003
    you.tilt = Math.max(-1.3, Math.min(1.3, you.tilt - e.movementY * .003))
  })

  function move(dx, dz) {
    // Short steps, so that nobody jumps through a thin tree.
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .1))
    for (let i = 0; i < parts; i++) {
      let x = you.x + dx / parts, z = you.z + dz / parts
      for (const o of land.solid) {
        const away = Math.hypot(x - o.x, z - o.z), least = o.r + .35
        // Push out of the circle. Along its edge you keep sliding.
        if (away < least && away > 0) {
          x = o.x + (x - o.x) / away * least
          z = o.z + (z - o.z) / away * least
        }
      }
      // If the way is closed, try the two halves of the step alone.
      if (free(land, x, z, you.x, you.z)) { you.x = x; you.z = z }
      else if (free(land, x, you.z, you.x, you.z)) you.x = x
      else if (free(land, you.x, z, you.x, you.z)) you.z = z
      else break
    }
  }

  land.moves.push(function walk(time, passed) {
    const down = (...codes) => codes.some(code => keys.has(code)) ? 1 : 0
    const ahead = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown')
    const side = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
    const pace = (down('ShiftLeft', 'ShiftRight') ? RUN : WALK) / Math.max(1, Math.hypot(ahead, side))
    const s = Math.sin(you.turn), c = Math.cos(you.turn)

    // Do not jump to full speed. This also works the same at 60 and 120 pictures a second.
    const soft = 1 - Math.exp(-passed * 11)
    you.speedX = mix(you.speedX, (s * ahead + c * side) * pace, soft)
    you.speedZ = mix(you.speedZ, (-c * ahead + s * side) * pace, soft)
    move(you.speedX * passed, you.speedZ * passed)

    // Hold Space to rise and see the land from above.
    you.up = mix(you.up, down('Space') * 24, 1 - Math.exp(-passed * 1.6))
    you.path += Math.hypot(you.speedX, you.speedZ) * passed
    const bob = .035 * Math.sin(you.path * 4.1)
    camera.position.set(you.x, floor(you.x, you.z) + EYE + bob + you.up, you.z)
    camera.rotation.set(you.tilt, -you.turn, 0, 'YXZ')
  })
  land.you = you
}
```

- **Keys are remembered, not acted on.** `keys` knows what is held down right now. The movement happens once per picture. If you moved in the `keydown` event, you would move at the speed of the keyboard.
- **Trees push you out.** Every solid thing is a circle. If you are inside, you are set back to its edge. So you glide around a trunk instead of sticking to it. Circles are enough for a whole game: the real lands use them too, see `stepBody` in [stride.js](../src/cast/stride.js).
- **Small steps.** A movement is cut into pieces of 10 cm. Somebody who runs at 9 metres per second with a slow computer would otherwise jump over a thin trunk.
- **Halves of a step.** If the way ahead is closed, the code tries only x, then only z. That lets you walk along the shore.
- `1 - Math.exp(-passed * 11)` eases the speed. It gives the same result with 60 and with 120 pictures a second. A fixed number, such as `* .2` per picture, would not.
- Hold the space bar to rise. It is a cheat, but everybody wants it.

On a phone you can look around with a finger. Walking there needs a thumb stick, which is left out here.

<!-- code: guide/examples/first-land/step-12.js -->
```js
export function build(land) {
  addEverything(land)
  addWalker(land)
}
```

![The end of a wooden landing over blue water, the castle and the bridge ahead](images/first-12-landing.jpg)

**What changed for the eye:** now you are in the picture.

## What it costs

Measured at 1440 by 810 pixels on the laptop used for this chapter, from the lookout. The time is for one picture, with waiting until the graphics card is done.

| Step | Draw calls | Triangles | Milliseconds |
| --- | --- | --- | --- |
| 1. Empty world | 5 | 50 | 1.2 |
| 2. Ground | 2 | 115,264 | 1.3 |
| 3. Light | 3 | 144,064 | 2.9 |
| 4. Paint | 3 | 144,064 | 1.9 |
| 5. Toon | 3 | 144,064 | 2.0 |
| 6. Meadow | 5 | 773,264 | 3.0 |
| 7. Trees | 9 | 906,617 | 3.5 |
| 8. Buildings | 16 | 916,857 | 3.2 |
| 9. Sky | 18 | 933,913 | 3.5 |
| 10. Water | 18 | 933,913 | 3.7 |
| 11. Picture | 28 | 933,923 | 4.5 |
| 12. Walk | 28 | 933,923 | 3.9 |

Differences of less than half a millisecond are chance. The grass alone brings 546,000 triangles and costs about a millisecond. The five pages of glow and the developing add ten draw calls. The number of draw calls stays small all the time because everything was merged or instanced. For a phone, plant less grass first (`land.small`), then lower the pixel ratio in `common.js`. [Chapter 20](20-fast-on-every-device.md) goes on from here.

## From here to a real land

Your land is a program of its own. A land of this project is a guest: it gets a world with sun, sky colour, shared light and lens, and brings what is special about it. So a good part of your code is no longer needed.

| In this chapter | In the project |
| --- | --- |
| `height(x, z)` | `height` in your data file. Everybody asks it through `ground(x, z)` |
| `PATHS`, `trail` | `roads` in your data file, `trail(x, z)` from [route.js](../src/route.js) |
| `addLight`, `SUN`, `HAZE` | `sun`, `hemi` and `fog` in your data file |
| `addGrain`, `addToon` | Done for you: [sunlight.js](../src/cast/sunlight.js) patches every Lambert and Standard material |
| `addLens`, `LOOK` | Done for you by [lens.js](../src/real/lens.js). You export `look` |
| `addGround`, `paintGround`, `addSky`, `addWater` | `build(world)` in your land file |
| Meadow, trees, mill | `enrich(world)` in your scene file |
| `land.time`, `noise` | `world.clock`, `world.tex` |
| `land.solid.push` | `world.block(x, z, r, height)` |
| `land.moves.push` | The function that `build` and `enrich` return |
| `dice(seed)` | `random(seed)` from route.js |

![A small example land in the real engine: a green meadow with clover, a path and a windmill by the sea](images/first-bay.jpg)

This is the example that follows, "Windmill Bay". It ran in a copy of this project, and `check.js` accepted it. It is small on purpose. Three files make a land.

### 1. The data: `bay-data.js` in `src/realms/`

No three.js in here. The map, the walking code and the checks read it too.

<!-- code: example -->
```js
// src/realms/bay-data.js
// Where everything is. No three.js here: the map and the checks read this file too.
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const site = (x, z, name, by, line, note) => ({x, z, name, by, line, note})
const sites = [
  site(0, 42, 'Mill Green', 'The miller', 'The sails turn without a sound.', 'Somebody has oiled them this morning.'),
  site(-38, 24, 'The Flat Stone', 'The shepherd', 'The stone is warm.', 'It keeps the sun for the evening.'),
  site(36, 20, 'Clover Bank', 'The beekeeper', 'Everything hums.', 'I count seven kinds of bees, then I stop.'),
  site(-16, -4, 'Reed Corner', 'The angler', 'A float dances on the ripples.', 'Nobody holds the rod.'),
  site(14, -10, 'The Landing', 'The ferryman', 'A rope waits for a boat.', 'The knot is one I know.')
]

function meadow(x, z) {
  return 3 + 10 * smooth(-20, 84, z) + 1.1 * Math.sin(x * .09 + z * .05) + .7 * Math.cos(z * .13 - x * .08)
}

export const realm = {
  name: 'Windmill Bay', subtitle: 'The High Meadow', water: 'The Bay', land: 'The Green', east: 'Clover Bank',
  homeAction: 'Return to the meadow', intro: 'A mill, a meadow and a bay.', epilogue: 'The sails wave goodbye.',
  fog: [0xb9dcf2, .0022],                   // colour and density of the haze
  sun: [0xffe7ba, 2.4],                     // colour and power
  hemi: [0xe2f3ff, 0xcfb2ae, 1.8],          // sky, ground, power
  sites,
  // Paths: [from, to, points between]. 0 to 4 are the sites, 5 is the start at (0, 72).
  roads: [
    [5, 0, [2, 62], [-2, 52]],
    [0, 1, [-12, 36], [-26, 32]],
    [0, 2, [12, 34], [26, 30]],
    [1, 3, [-36, 10], [-26, 0]],
    [2, 4, [34, 6], [24, -4]],
    [3, 4, [-6, -8], [4, -6]]
  ],
  // The one height function. It must give an answer everywhere.
  height(x, z) {
    let y = meadow(x, z)
    for (const p of sites) {                // every site stands on level ground
      const near = 1 - smooth(5, 12, Math.hypot(x - p.x, z - p.z))
      y += (meadow(p.x, p.z) - y) * near
    }
    const shore = Math.hypot(x / 84, (z - 30) / 58) + .03 * Math.sin(x * .13 + z * .09)
    return -3 + (y + 3) * (1 - smooth(.86, 1.06, shore))
  }
}
```

- There are always **five sites** and a start at `(0, 72)`. The roads name them by number, 5 is the start.
- `height` flattens the ground around each site, so that something can stand there. It falls to -3 all around. `ground()` works in a square of 272 m, and 3 m under water is where every land ends.
- `fog`, `sun` and `hemi` are what steps 3 and 9 were about.

### 2. The land itself: `bay.js` in `src/realms/`

Ground, sky and water, in the short form.

<!-- code: example -->
```js
// src/realms/bay.js
// What the land is made of: ground, sky and water.
import * as T from 'three'

function groundMesh({ground, trail, mobile, tex}) {
  const cells = mobile ? 120 : 180
  const shape = new T.PlaneGeometry(220, 220, cells, cells).rotateX(-Math.PI / 2)
  const p = shape.attributes.position, way = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    p.setY(i, ground(p.getX(i), p.getZ(i)))
    way[i] = trail(p.getX(i), p.getZ(i))
  }
  shape.setAttribute('way', new T.BufferAttribute(way, 1))
  shape.computeVertexNormals()
  const material = new T.MeshLambertMaterial()
  material.onBeforeCompile = shader => {
    shader.uniforms.grain = {value: tex}
    shader.vertexShader = 'attribute float way; varying float vWay; varying vec3 place;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = way; place = position;')
    shader.fragmentShader = 'uniform sampler2D grain; varying float vWay; varying vec3 place;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        float broad = texture2D(grain, place.xz * .013).r, fine = texture2D(grain, place.xz * .11).r;
        vec3 color = mix(vec3(.10, .24, .045), vec3(.30, .42, .07), broad) * (.7 + .6 * fine);
        color = mix(vec3(.66, .55, .34), color, smoothstep(.4, 1.3, place.y + fine - .5));
        color = mix(vec3(.40, .30, .19) * (.7 + .6 * fine), color, smoothstep(.8, 1.3, vWay + .9 * (fine - .5)));
        diffuseColor.rgb = color;`)
  }
  const mesh = new T.Mesh(shape, material)
  mesh.name = 'Bay ground'
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

const skyShader = {
  vertexShader: `
    varying vec3 ray;
    void main() {
      ray = position;
      gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
    }`,
  fragmentShader: `
    varying vec3 ray;
    uniform float time; uniform sampler2D grain;
    void main() {
      vec3 d = normalize(ray);
      float up = max(d.y, 0.);
      vec3 color = mix(vec3(.49, .72, .89), vec3(.02, .22, .66), smoothstep(0., .5, up));
      vec2 ceiling = d.xz / (up + .2) * .06 + time * .0004;
      float cloud = texture2D(grain, ceiling).r * .7 + texture2D(grain, ceiling * 3.1).r * .3;
      color = mix(color, vec3(1.), smoothstep(.5, .72, cloud) * smoothstep(.02, .2, up) * .9);
      gl_FragColor = vec4(color, 1.);
      #include <colorspace_fragment>
    }`
}

const waterShader = {
  vertexShader: `
    varying vec3 place;
    void main() {
      place = (modelMatrix * vec4(position, 1.)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.);
    }`,
  fragmentShader: `
    varying vec3 place;
    uniform float time; uniform sampler2D grain;
    void main() {
      vec2 p = place.xz;
      float a = texture2D(grain, p * .02 + time * .006).r, b = texture2D(grain, p * .051 - time * .008).r;
      vec3 normal = normalize(vec3((a - .5) * .22, 1., (b - .5) * .22));
      vec3 view = normalize(cameraPosition - place);
      float mirror = .06 + .8 * pow(1. - max(dot(view, normal), 0.), 4.);
      vec3 color = mix(vec3(.01, .21, .33), vec3(.03, .40, .44), a * b * 2.);
      color = mix(color, vec3(.45, .69, .88), mirror);
      color = mix(color, vec3(.485, .716, .888), smoothstep(120., 480., distance(cameraPosition, place)));
      gl_FragColor = vec4(color, 1.);
      #include <colorspace_fragment>
    }`
}

export function build(world) {
  const {scene, clock, tex} = world
  const uniforms = {time: clock, grain: {value: tex}}
  const sky = new T.Mesh(new T.SphereGeometry(900, 24, 16), new T.ShaderMaterial({...skyShader, uniforms, side: T.BackSide, depthWrite: false}))
  sky.name = 'Bay sky'
  sky.renderOrder = -1
  const water = new T.Mesh(new T.CircleGeometry(850, 48).rotateX(-Math.PI / 2), new T.ShaderMaterial({...waterShader, uniforms}))
  water.name = 'Bay water'
  scene.add(groundMesh(world), sky, water)

  // Called for every picture. "ride" is set while the game shows the land from the air.
  return (time, camera, ride) => {
    if (!ride) return
    const angle = (time - ride.since) * .1
    camera.position.set(60 * Math.sin(angle), 34, 24 + 60 * Math.cos(angle))
    camera.lookAt(0, 8, 20)
  }
}
```

Two things differ from your tutorial code. The noise is called `world.tex`. It has soft clouds only in its red channel, green and blue are pure random specks, so use `.r`. And there is no grain, no toon light and no film curve in this file, although the picture has all three.

### 3. The art layer: `bay.js` in `src/scenes/`

This is the file that the contract below speaks about. It exports three things.

<!-- code: example -->
```js
// src/scenes/bay.js
// The art layer: what makes this land this land.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random, ground} from '../route.js'

export const look = {exposure: .78, glow: .08, saturation: 1.06, chroma: .94, cel: .82}

// Absolute heights: ask ground() and add what you want to be above it.
const above = (x, z, up) => [x, Math.max(0, ground(x, z)) + up, z]
export const shots = [
  {seconds: 9, fov: 50, camera: [[30, 26, 92], [14, 24, 78], [-4, 21, 66]], look: [[0, 12, 30], [-6, 11, 26]]},
  {seconds: 10, fov: 52, rider: [[2, 18, 66], [-6, 17, 48], [-22, 14, 30], [-24, 13, 8]], camera: {side: 4, up: 1.2, back: 4, swing: -6}, look: 'rider'},
  {seconds: 8, fov: 46, camera: [[-40, 13, -44], [-12, 12, -48], [18, 14, -44]], look: [[0, 10, 20]]}
]

const MILL = {x: 13, z: 47, turn: -.5}

function painted(shape, color, x, y, z, turn = 0) {
  const g = shape.toNonIndexed().rotateY(turn).translate(x, y, z), c = new T.Color(color)
  g.deleteAttribute('uv')
  const n = g.attributes.position.count, colors = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.toArray(colors, i * 3)
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return g
}

export function enrich(world) {
  const {scene, trail, block, mobile, clock} = world
  const roll = random(4101)                 // seeded: the same land for everybody

  // 1. The mill. Two meshes: what stands still and what turns.
  const wall = new T.MeshLambertMaterial({vertexColors: true})
  const mill = new T.Mesh(mergeGeometries([
    painted(new T.CylinderGeometry(2.2, 3.1, 8, mobile ? 12 : 20), 0xf0e4cd, 0, 4, 0),
    painted(new T.CylinderGeometry(3.2, 3.4, .9, 20), 0xa9a196, 0, .3, 0),
    painted(new T.ConeGeometry(2.9, 3.4, mobile ? 12 : 20), 0xc8322b, 0, 9.7, 0),
    painted(new T.BoxGeometry(1.2, 2.2, .5), 0x6b4231, 0, 1.5, 2.95),
    painted(new T.BoxGeometry(.8, 1, .4), 0x2c3557, 0, 5.4, 2.65)
  ]), wall)
  const arms = [0, 1, 2, 3].flatMap(i => [
    painted(new T.BoxGeometry(.18, 6.4, .16), 0x7a4a34, 0, 3.2, 0).rotateZ(i * Math.PI / 2),
    painted(new T.BoxGeometry(1.3, 4.8, .06), i % 2 ? 0xf3eee6 : 0xc8322b, .7, 3.8, .08).rotateZ(i * Math.PI / 2)
  ])
  const sails = new T.Mesh(mergeGeometries(arms), wall)
  mill.name = 'Bay mill'
  sails.name = 'Bay mill sails'
  mill.position.set(MILL.x, ground(MILL.x, MILL.z) - .3, MILL.z)   // sunk into the slope
  mill.rotation.y = MILL.turn
  sails.position.set(0, 8, 3)
  mill.castShadow = mill.receiveShadow = sails.receiveShadow = true
  mill.add(sails)
  scene.add(mill)
  block(MILL.x, MILL.z, 3.4, 11)            // solid, 11 m high

  // 2. Clover: one shape, many copies, moved by the wind in the shader.
  const petal = (turn, color) => painted(new T.CircleGeometry(.1, 5).rotateX(-1.2), color, 0, .34, .08, turn)
  const clover = mergeGeometries([0, 2.1, 4.2].map(a => petal(a, 0xffffff)).concat(painted(new T.ConeGeometry(.02, .34, 3), 0x3f7a35, 0, .17, 0)))
  const stuff = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})
  stuff.userData.real = false               // thin and tiny: no relief, please
  stuff.onBeforeCompile = shader => {
    shader.uniforms.time = clock
    shader.vertexShader = 'uniform float time;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      transformed.x += .3 * position.y * sin(time * 1.6 - root.x * .38 - root.z * .23);`)
  }
  const spots = [], wanted = mobile ? 900 : 3200
  for (let i = 0; i < wanted * 9 && spots.length < wanted; i++) {
    const x = roll() * 130 - 65, z = roll() * 110 - 24
    if (ground(x, z) < 1.4 || trail(x, z) < 1.4 || Math.sin(x * .17) + Math.sin(z * .21 + x * .06) < .5) continue
    spots.push([x, z, .8 + roll() * .8, roll() * 6.28])
  }
  const field = new T.InstancedMesh(clover, stuff, spots.length), helper = new T.Object3D(), tone = new T.Color()
  spots.forEach(([x, z, size, turn], i) => {
    helper.position.set(x, ground(x, z), z)
    helper.rotation.y = turn
    helper.scale.setScalar(size)
    helper.updateMatrix()
    field.setMatrixAt(i, helper.matrix)
    field.setColorAt(i, tone.set(i % 5 ? 0xf6ddea : 0xf08ab4))
  })
  field.name = 'Bay clover'
  field.receiveShadow = true
  scene.add(field)

  // 3. Everything that moves in JavaScript: one number.
  return time => { sails.rotation.z = -time * .5 }
}
```

### 4. Tell the project about it

| File | What to add |
| --- | --- |
| [install.js](../src/realms/install.js) | Import `realm` and `build`, then `regions.push({...bay, build: shoreland})` at the end. The place in this list is the number of your land: the 15th land has number 14 |
| [regions.js](../src/regions.js) | Nothing. It holds the first eight lands. `install.js` adds the others to the same list |
| [scenes/index.js](../src/scenes/index.js) | `import * as bayScene from './bay.js'` and `bayScene` at the end of `scenes`. The order must be the same |
| [toon.js](../src/cast/toon.js) | One more line in `palettes`: shadow colour, edge colour, glow, contrast |
| [sunlight.js](../src/cast/sunlight.js) | The number in the list `cloudy`, if shadows of clouds should drift over it |
| [explore.js](explorer/explore.js) | The short name `'bay'` at the end of `slugs`, so that the explorer finds it |

In code:

<!-- code: example -->
```js
// src/realms/install.js
import {realm as bay} from './bay-data.js'
import {build as shoreland} from './bay.js'
regions.push({...bay, build: shoreland})        // after the push that is already there

// src/scenes/index.js: import it and put it at the end of the list
import * as bayScene from './bay.js'

// src/cast/toon.js: one more row at the end of `palettes`, after a comma
//   [0x8490cb, 0xffdc92, .19, 1.10]   // Bay
```

Then look at it and check it:

```sh
npm start
node src/scenes/check.js
node src/cast/check-scenery.js
```

Open <http://localhost:4173/?land=bay>. `check.js` counts triangles and meshes, flies every camera path and complains if something solid stands on a path. `check-scenery.js` looks for broken numbers.

> `check.js` may say that the dragon on the palace roof is missing. That is all right: his shape is a model and not part of this repository. More about the checks is in [chapter 28](28-test-and-release.md).

**In the full game** a land needs more. These parts are not in this repository, or are of no use here, but this is the list:

- the atlas: a name, a place on the map and at least one connection in [network.js](../src/adventure/network.js) (`labels`, `layout`, `connections`), a painting for the map and one for the journey
- the short name in the lists of `src/main.js` and `src/cast/gallery.js` (in the game, not in this repository)
- a piece of music with the same number in [score.js](../src/cast/score.js)
- the things one can touch at the five sites, in [touch/list.js](../src/touch/list.js), with their sounds
- the checks that count lands on purpose, such as `src/cast/check.js` (in the game, not in this repository), so that nobody adds half a land by mistake

### The contract in plain words

Many people, or many AI helpers, can build lands at the same time only if everybody keeps the same few promises. They are written down in `docs/scene-contract.md` (in the game, not in this repository). This is what they mean and why they exist.

| Promise | Why |
| --- | --- |
| **One land, one file.** It exports `look`, `shots` and `enrich(world)` | Two people never edit the same file |
| **`enrich` adds, it does not change.** It puts named meshes into `world.scene` and returns a function for each picture, or `null` | You can leave it out, and the land still works. The explorer does so when you press L |
| **At most 260,000 triangles and 26 meshes. On a phone 80,000 and 16** | This is the art layer alone. Ground, water, people and spells need room too. Read `world.mobile` and build less |
| **Every mesh has a name** | If a check says "invalid normal", you want to know where |
| **Ask `ground(x, z)` for every height, and sink things a little** | Nothing floats, nothing flickers. Two surfaces at exactly the same height fight for each pixel |
| **Keep the path and the sites free: `trail(x, z)` larger than the radius plus 28 cm** | A tree on the path stops the walk. `block` in the check refuses it |
| **Only seeded chance** | The land is the same for everybody, and a picture taken today can be compared with one from yesterday |
| **No lights with shadows of their own. On a phone at most one point light** | Every such light draws the land again |
| **Never add, remove or hide a light later. Change its strength** | The number of lights is part of every shader. A new light means building all of them again, and the picture stops for a moment |
| **Give a material its `map` at once, even an empty one** | For the same reason |
| **Move plants in the shader. Make no new objects in the function that runs for each picture** | 3,000 flowers in JavaScript are slow, and rubbish has to be collected, which you feel as a jerk |
| **Lambert or Standard materials get the shared light by themselves.** `userData.bump` sets the relief, `userData.real = false` switches it off | All lands look like one world |
| **Your own `ShaderMaterial` writes linear colour and ends with `#include <colorspace_fragment>`** | The lens needs plain light, and it hooks its film curve to this line |
| **A canvas only behind `typeof document`** | The checks run without a browser |
| **No image files, no model files, no new packages** | The whole world stays a small text |
| **`shots`: 3 or 4 camera flights of 4 to 16 seconds, slower than 60 metres per second, clear of ground and trees** | The game shows them, and they are the best way to see your own work with fresh eyes |
| **Calm for those who ask for it.** Respect `prefers-reduced-motion` for flashes and large motion | Some people get sick from it |

The palace in Blue Deep, the vault and the throne hall add rules for floors that people walk on. [Chapter 14](14-rooms-of-their-own.md) is about them.

## Try it

1. **Another time of day.** In `step-3.js` set the sun to `0xff9a5c`, `SUN` to `(-.8, .22, .3)`, `HAZE` to `0xf2c4a8`. Run step 11. The long shadows come by themselves. Then change the two blues of the sky in `step-9.js`.
2. **Another season.** Use only `red` and `amber` in `addTrees`, and turn the light grass in `step-4.js` to `vec3(.42, .36, .08)`. Or make `PAINT.pink` for a spring with blossoms.
3. **Move the castle.** Set `ISLAND` to `{x: -20, z: -50}` in `step-2.js`. Island, castle and bridge move together, because all of them ask the same object. Then look at the mirror picture in the water of step 10. What does not fit any more? Why?
4. **Your own building.** Write `addWell(land)` with `Pieces`: a ring of stone, two posts, a small roof. Put it beside the path near `(18, 84)`, call it before `addGrain`, and add it to `land.solid`.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| A black land in step 3 | Lambert materials without light, or `computeVertexNormals()` is missing | Call `addLight`, check the normals |
| Stripes of shadow on the ground | The surface throws a shadow on itself | Raise `normalBias` a little |
| No shadows at all | The object lies outside the shadow camera, or it was added after the shadows were drawn | Make the box larger. Set `renderer.shadowMap.needsUpdate = true` once |
| A new object looks smooth and foreign | It was added after `addGrain` and `addToon` | Add it before them |
| A new object is missing in the lake | It was added after `addWater` | `addWater` comes after everything that should be mirrored |
| Two materials have the same strange look | They share one program | Give each `patch` its own name |
| "redefinition" in the error text | Two patches declare the same uniform | Declare it once and test for it, as `addGrain` does |
| Trees with dark rims | Black behind the leaves gets into the small copies of the picture | Fill the empty part with grey |
| Leaves glitter like broken glass | Each card has its own normal | Let normals point away from the middle of the clump |
| Plants all bow at once | The wind does not know where they stand | Use the place of the copy in the wave |
| The pattern on the ground repeats | Only one layer of noise | Add a second one with another size, and turn it |
| Things float on slopes | The height was asked in the middle only | Sink them by 5 to 40 cm |
| Stripes in the sky | Too few tones | Keep the grain of step 11 |
| The mill stops when you change the page | The browser pauses hidden pages | Nothing. It is meant to be so |

**Next:** [4. Ground and paths](04-ground-and-paths.md)
