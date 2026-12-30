# 20. Fast on every device

A beautiful land that stutters is not beautiful. This chapter shows where the time of a frame goes, how Ardora keeps it small on a laptop and on a phone, how you measure it, and which mistakes cost the most.

![Lake Aster from the hill: wildflowers in front, two windmills, red trees, a lake and a white castle under big clouds](images/build-laptop.jpg)

**In short**

- At 60 pictures a second you have 16.7 milliseconds for each. Keep a third of that free.
- Four things cost time: draw calls, triangles, pixels and JavaScript. Find out which one is too much before you change anything.
- Merge what stands still, repeat what looks alike, and let the graphics card move the leaves.
- Decide the number of pixels yourself. It is the strongest lever on a phone.
- Ask for all shaders at once and wait for them before the first picture. Never change the number of lights after that.
- Shadows of things that stand still are drawn once, not in each frame.

**Files**

| File | What it does |
| --- | --- |
| [src/world.js](../src/world.js) | Pixel budget, adaptive resolution, still shadow map, cleaning up |
| [src/shared/frame-meter.js](../src/shared/frame-meter.js) | Measures frames, processor and graphics card |
| [src/cast/prepare.js](../src/cast/prepare.js) | Asks for all shaders before the first picture |
| [src/real/lens.js](../src/real/lens.js) | The final picture, with a cheaper way for weak devices |
| [src/scenes/check.js](../src/scenes/check.js) | Refuses an art layer that is too heavy |
| [src/scenery/turf.js](../src/scenery/turf.js), [grove.js](../src/scenery/grove.js), [meadow.js](../src/scenery/meadow.js) | Grass, trees and stones that get simpler with distance |
| [src/scenery/terrain-tiles.js](../src/scenery/terrain-tiles.js) | Spends triangles of the ground only where it bends |
| [src/adventure/road-forest.js](../src/adventure/road-forest.js) | A forest in cells with three levels of detail |

## Where the time goes

A frame is made by two workers. The processor runs your JavaScript and tells the graphics card what to draw. The graphics card draws. They work side by side, and the slower one decides how fast the game is.

| Cost | Who pays | What it is | Typical cause |
| --- | --- | --- | --- |
| Draw calls | Processor | One order to draw one mesh with one material | Hundreds of small meshes |
| Triangles | Graphics card | Corners that must be placed | Round things with too many segments, full detail far away |
| Pixels | Graphics card | Each pixel runs a shader, often several times | Big screens, layers of transparent leaves, effects over the whole picture |
| JavaScript | Processor | Moving things, collisions, new objects | Loops over thousands of items, memory that must be cleaned up |

A draw call costs about the same for ten triangles as for ten thousand. So a hundred stones as a hundred meshes are bad, and a hundred stones in one mesh cost almost nothing. That is the most useful sentence in this chapter.

## Measure first

`world.stats` holds the numbers of the last half second. In the explorer, type `explorer.world.stats` in the console of the browser.

| Number | Meaning | Good value |
| --- | --- | --- |
| `fps` | Pictures per second | 60, or whatever your screen does |
| `p95` | 95 of 100 frames were faster than this, in milliseconds | Below 20 |
| `slow` | Frames above 20 ms in this window | 0 |
| `cpu` | Time of JavaScript in a frame, ms | Below 6 |
| `simulation` | The part of `cpu` before drawing | Below 3 |
| `gpu` | Time of the graphics card, ms. `null` if the browser does not tell | Below 11 |
| `calls`, `triangles` | From three.js | See the table below |
| `geometries`, `textures` | What lies on the graphics card | Must not grow with each journey |

The good values are rules of thumb. Only the code's own limits further down are fixed.

Why not only the average? Because it hides what you feel. If one frame in ten takes 40 milliseconds, the average still looks fine, but `p95` shows it. A single long frame is too rare even for `p95`. That is what `slow` counts.

The meter itself must cost nothing. It sorts its intervals in one `Float64Array` that is made once, and it asks the graphics card for the time only in every eighth frame:

<!-- code: src/shared/frame-meter.js -->
```js
  function simulationDone(){
    if(started===null||split!==null)return
    split=performance.now()
    if(ext&&++frames%8===0)sampleGPU()
  }
```

If the answer is not there yet, it skips the next question instead of waiting. **Asking the graphics card and waiting for the answer stops both workers.** A meter that does this would slow down what it measures.

### Which cost is too high?

| Try this | It gets faster | So the problem is |
| --- | --- | --- |
| Make the browser window a quarter of the size | Much | Pixels |
| Look at the sky or at the ground right before you | Much | Draw calls or triangles |
| `cpu` is high, `gpu` is low | | JavaScript or draw calls |
| `gpu` is high, a small window does not help | | Triangles |

## The numbers of all 14 lands

These are measured, not estimated. A script opened each land in the explorer, turned once around at the start of the land in twelve steps, and then took five places from each drone flight. The laptop picture had 1440 × 810 pixels. The phone was imitated on a computer: a touch screen of 844 × 390 points and 1688 × 780 pixels. So its counts are right, but they say nothing about the speed of a real phone.

| Land | Laptop: draw calls | Laptop: thousand triangles | Phone: most calls | Phone: most thousand triangles | Shader programs |
| --- | --- | --- | --- | --- | --- |
| Lake Aster | 71 to 145 | 1014 to 1258 | 139 | 743 | 57 |
| Sunreach Isles | 51 to 153 | 875 to 1173 | 147 | 736 | 56 |
| The Veil | 71 to 141 | 1140 to 1452 | 130 | 775 | 70 |
| Skysea | 38 to 100 | 756 to 988 | 98 | 537 | 46 |
| Blue Deep | 51 to 132 | 422 to 953 | 138 | 605 | 57 |
| Cobalt Line | 70 to 90 | 944 to 1069 | 87 | 708 | 54 |
| Crown Vale | 60 to 94 | 1078 to 1362 | 87 | 817 | 41 |
| Starwatch | 64 to 104 | 931 to 1231 | 95 | 638 | 67 |
| The Hollow Castle | 23 to 47 | 200 to 411 | 42 | 299 | 40 |
| Dragonfall Caldera | 29 to 48 | 513 to 799 | 43 | 489 | 51 |
| Lanternwick | 26 to 58 | 489 to 776 | 53 | 466 | 48 |
| Aurorafall Fjord | 30 to 37 | 359 to 457 | 30 | 294 | 52 |
| Hanamori Springs | 24 to 84 | 493 to 583 | 85 | 406 | 62 |
| The Starleaf Archive | 30 to 31 | 581 to 582 | 26 | 402 | 47 |

What is in these numbers: the land without the characters, plus the passes of the final picture (11 calls on the laptop, 6 on the phone, one more where clouds are a volume). What is not in them: the shadow map, which is drawn once at the start, and mirror images in water and ice, which are drawn before and counted by themselves.

What they teach:

- **Nothing goes above 153 draw calls.** Lake Aster consists of 312 meshes. Fewer than half of them are in view at once.
- **The later lands are lighter.** They have one builder that merges everything from the beginning. The Archive is a whole forest with houses in 20 meshes.
- **The Archive never changes its count.** Its meshes are so big that some part of each is always in view. Merging saves calls and loses culling. At 580,000 triangles that is a good trade. At five million it would not be.
- **A phone draws a quarter to a half less**, and from the same hill you hardly see it.

## Budgets that a script enforces

A wish such as "not too many triangles" is forgotten in a week. A number in a test is not. The art layer of each land has this limit:

<!-- code: src/scenes/check.js -->
```js
export const budget={false:{triangles:260000,meshes:26},true:{triangles:80000,meshes:16}}
```

`false` is a laptop, `true` a phone. The check builds each land twice, stands at each of the six places of the land, counts and stops with a sentence such as "Lake Aster phone art layer draws 91234 triangles". Three more rules stand in the [scene contract](28-test-and-release.md#the-contract) without a script behind them: no new light that casts shadows, at most one point light on phones, no loop over more than a few hundred things in a frame.

This is what the art layers use:

| Land | Laptop: triangles | Meshes | Phone: triangles | Meshes |
| --- | --- | --- | --- | --- |
| Lake Aster | 221,426 | 14 | 43,040 | 14 |
| Sunreach Isles | 253,446 | 12 | 75,064 | 12 |
| The Veil | 243,239 | 10 | 48,044 | 10 |
| Skysea | 28,542 | 4 | 10,956 | 4 |
| Blue Deep, with the dragon on the roof | 259,836 | 16 | 79,934 | 16 |
| Cobalt Line | 158,371 | 9 | 41,651 | 9 |
| Crown Vale | 253,665 | 10 | 79,850 | 11 |
| Starwatch | 135,940 | 9 | 31,538 | 9 |
| The Hollow Castle | 95,145 | 5 | 33,683 | 5 |
| Dragonfall Caldera | 93,960 | 4 | 33,612 | 4 |
| Lanternwick | 82,038 | 5 | 28,656 | 5 |
| Aurorafall Fjord | 27,032 | 4 | 17,828 | 4 |
| Hanamori Springs | 36,408 | 6 | 26,798 | 6 |
| The Starleaf Archive | 61,132 | 5 | 26,516 | 5 |

Blue Deep is 164 triangles below its limit. You can see that somebody worked until the check was quiet. That is what a budget is for: it does not say how to save, it says when to stop.

## Merge what stands still

A fence of 80 posts and 160 rails is one thing, as long as nobody moves a rail. So put all its parts into one geometry. The colour of each part goes into the corners (`vertexColors`), so that one material is enough.

<!-- code: example -->
```js
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Gives every corner of a shape the same colour.
function tint(geometry, hex) {
  const color = new T.Color(hex)
  const colors = new Float32Array(geometry.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  return geometry
}

export function fence(ground, posts) {
  const parts = []
  for (const [x, z] of posts) {
    const y = ground(x, z)
    parts.push(tint(new T.BoxGeometry(0.12, 1.1, 0.12).translate(x, y + 0.5, z), 0x7a5a3e))
    parts.push(tint(new T.SphereGeometry(0.09, 8, 6).translate(x, y + 1.1, z), 0xe3a14e))
  }
  const mesh = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshLambertMaterial({ vertexColors: true })
  )
  // The small parts were copied. Give their memory back.
  for (const part of parts) part.dispose()
  mesh.name = 'Fence'
  return mesh
}
```

The source has several such "benches" on which parts are collected and then flushed as one mesh: `bench` in [kit.js](../src/adventure/kit.js), the mason's yard in [vault-craft.js](../src/adventure/vault-craft.js), [wood-kit.js](../src/realms/wood-kit.js). The comment in the vault says how far this goes:

<!-- code: src/adventure/vault-craft.js -->
```js
// The mason's yard for the vault. Every solid part of the hall is cut here and
// merged into one mesh with one shader, and everything that only shines (dust,
// flames, light shafts) into a second. Two draw calls for the whole place.
```

**Merge by place, not by kind.** three.js skips a mesh that is completely outside the view (frustum culling). A mesh that covers the whole land is never outside. So the houses of Lanternwick are merged in four quarters, the ground in 4 × 4 tiles, the trees in groups of at most four neighbours. "The houses share four buffers, so whole quarters leave the view together", says [village.js](../src/realms/village.js).

## Repeat what looks alike

For a thousand flowers, even merging is wasteful: the same flower would lie in memory a thousand times. An `InstancedMesh` keeps one flower and a list of places. The graphics card draws it at all of them in one call.

<!-- code: src/scenes/wood.js -->
```js
    spots.forEach(([x,y,z,a,size,c,tilt=0,high=size],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(tilt,a,tilt*.6,'YXZ');dummy.scale.set(size,high,size);dummy.updateMatrix()
      o.setMatrixAt(i,dummy.matrix);o.setColorAt(i,tint.set(c))
    })
```

Every copy has its own place, turn, size and colour. Turn and size alone hide that it is the same fern: nobody notices one fern turned by 200 degrees and 20 percent smaller.

| Use | When |
| --- | --- |
| A normal mesh | It exists once, or it moves by itself |
| Merged geometry | Many different parts that stand still |
| `InstancedMesh` | Many copies of the same shape, still or moving |
| Merged and instanced | A complex thing in many copies: merge the lantern, then instance it |

An `InstancedMesh` is culled as one body too. If it reaches across the whole land, sort it into cells or leave out copies by yourself, as below.

![Six sheep on a hillside in front of a dry stone wall, stone elephants with castles in the mist behind](images/build-flock.jpg)

The sheep of Crown Vale are one mesh. On a phone they are two: the six nearest are drawn in full, all others with a simple shape. The list is sorted again only when the eye has moved more than about 1.2 metres.

## Let the graphics card move things

To bend a hundred thousand blades of grass in JavaScript, you would have to write a hundred thousand values in every frame and send them over. Instead you send one number, the time, and the vertex shader works out the rest for each corner.

<!-- code: example -->
```js
const clock = { value: 0 }
const leaves = new T.MeshLambertMaterial({ color: 0x5b8a3a, side: T.DoubleSide })

leaves.onBeforeCompile = shader => {
  shader.uniforms.time = clock
  shader.vertexShader = 'uniform float time;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    // Where this copy stands. Neighbours get nearly the same wind.
    vec3 root = instanceMatrix[3].xyz;
    float wind = 0.14 * sin(time * 1.57 - root.x * 0.38 - root.z * 0.23)
               + 0.06 * sin(time * 2.61 + root.z * 1.41);
    // The foot stays, the tip swings: height times height.
    transformed.x += wind * position.y * position.y;`
  )
}

// In every frame, this is all:
function tick(seconds) {
  clock.value = seconds
}
```

The two waves and their numbers are those of the real grass in [turf.js](../src/scenery/turf.js). Everything small in Ardora moves this way: leaves, flags, washing lines, lanterns over Lanternwick, birds that beat their wings, bats, petals.

The shoals of Blue Deep go furthest. "Schools steer entirely in the vertex shader", says [deep.js](../src/scenes/deep.js). Each fish has a number (`gl_InstanceID`), the shader makes a path out of it, turns the fish along that path, and pushes it aside when somebody swims through:

<!-- code: src/scenes/deep.js -->
```glsl
        spot+=vec3(go.z,0.,-go.x)*trip.y*1.5+vec3(0.,trip.z*1.25+.12*sin(seaTime*1.7+trip.x*40.),0.);
        vec3 shy=home+spot-guest;float part_=length(shy);spot+=shy/max(part_,.1)*max(0.,3.4-part_);
```

The second line is the whole reaction: `guest` is the swimmer. A fish closer than 3.4 metres is moved out to 3.4 metres. For the 475 fish of the two shoals, JavaScript only hands over that one place.

One warning: three.js does not know that your shader moves a mesh. If a mesh swings far out of its resting box, it disappears at the edge of the picture. Set `mesh.frustumCulled=false`, or give it a bigger `boundingSphere`.

## Less detail far away

A tree at 200 metres is 30 pixels high. Drawing its 24 bunches of leaves in full is waste. There are several ways to save, and Ardora uses each where it fits:

| Way | Where | How |
| --- | --- | --- |
| Fewer triangles where the ground is flat | [terrain-tiles.js](../src/scenery/terrain-tiles.js) | Blocks of 8 × 8 steps are divided only while the error is above 14 mm (24 mm on a phone). Decided once, so nothing changes while you walk |
| Fewer copies | [turf.js](../src/scenery/turf.js) | Far tufts keep 34 percent of their blades (42 on a phone), and those get wider |
| Shorter index | [grove.js](../src/scenery/grove.js) | A tree has three tiers of wood and 24 shares of leaves. A distant tree uses the first ones |
| Two lists, near and far | [deep.js](../src/scenery/deep.js), [meadow.js](../src/scenery/meadow.js) | Corals and stones are sorted into a fine and a coarse mesh |
| `THREE.LOD` | [nest-drakes.js](../src/realms/nest-drakes.js), [hatch.js](../src/realms/hatch.js) | Complete shapes that swap at a distance |
| Cells with levels | [road-forest.js](../src/adventure/road-forest.js) | The forest of the High Road, in cells of 48 metres |
| Leave it out | [aster.js](../src/scenes/aster.js) | Fishing gear at the shore vanishes on a phone from 75 metres on |

### How nobody sees the change

A thing that suddenly has fewer leaves catches the eye. This is called popping. The trick in the grass and in the trees is the same: **the shader folds away what is too much, before JavaScript stops drawing it.**

<!-- code: src/scenery/grove.js -->
```js
// The share of a crown's tufts kept at a distance. The rest fold away in the
// vertex shader first, while those that stay spread out to hold the outline.
const crownShare=(d,mobile)=>Math.min(1,Math.max(mobile?.26:.32,1-(d-(mobile?7:13))/(mobile?40:72)))
```

On a laptop a tree keeps all leaves up to 13 metres. Then the share falls slowly until 32 percent are left at 62 metres. The bunches that stay grow wider, so the crown keeps its outline. When the shorter index comes, the missing bunches already have the size zero.

Three small rules help everywhere:

1. **Overlap.** Lay new grass where it is still folded flat. In `turf.js` the outer three metres are.
2. **Do not decide in every frame.** The stones look again after a step of 3 metres, the corals after about 2.5 metres or a turn of the head.
3. **Do one thing at a time.** When you walk, the grass lays one new square of 8 × 8 metres at its far edge in a frame, never five.

### The mistake with the shadow

The shadow map is drawn once. If a distant tree has only a third of its leaves at that moment, it throws the shadow of a bare tree for ever. So the first picture keeps everything:

<!-- code: src/scenery/grove.js -->
```js
    // The still shadow map is drawn once and must see every branch.
    whole=!!renderer?.shadowMap.needsUpdate
```

The same line stands in the stones, and the corals have a `first` of their own. If you thin things out, remember who else is looking.

## One shadow map, drawn once

A shadow map is a picture of the land from the sun. It contains only distances. A point is in shadow when something stood closer to the sun.

Drawn anew in each frame, it costs nearly the whole land a second time. But the sun of a land does not move, and neither do the houses. So:

<!-- code: src/world.js -->
```js
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
```

What that saves was measured in the explorer, in the size of a laptop: the first picture of Lake Aster, the one with the shadow map, takes 203 draw calls and 1.61 million triangles. Every later one from the same place takes 145 calls and 1.26 million. In Starwatch it is 1.72 against 1.23 million.

| | Whole land | Around her |
| --- | --- | --- |
| Drawn | Once | Up to 38 times a second, 18 on a phone |
| Area | 238 × 238 m | 6 × 6 m |
| Size | 2048 pixels, 1024 on a phone, 3072 in the explorer | 288 pixels, 144 on a phone |
| Contains | Everything that stands still | Only the two travellers |

The second map is what makes this possible. A person needs a moving shadow, and it must be sharp. With 2048 pixels over 238 metres, one pixel is 12 centimetres wide: enough for a tree, not for a hand. The small map has 2 centimetres. `travellingShadow` in [sunlight.js](../src/cast/sunlight.js) moves it along with her.

Swinging leaves have a still shadow in this scheme. Hardly anybody notices. [Chapter 5](05-light-and-shadow.md) explains both maps.

## Decide the number of pixels

A phone may have three real pixels for each point of the page in each direction, so nine in all. A canvas of 844 × 390 points would have three million of them. No phone needs that for a moving picture.

So the game does not take what the screen offers. It has a budget:

<!-- code: src/world.js -->
```js
    const budget=quality==='smooth'?(mobile?400000:930000):quality==='auto'?(mobile?760000:1900000):2550000
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,2,Math.sqrt(budget/(w*h)))*scale)
```

| Setting | Phone | Laptop |
| --- | --- | --- |
| Performance (`smooth`) | 0.4 million pixels | 0.93 million |
| Adaptive (`auto`), the normal one | 0.76 million | 1.9 million |
| High detail | 2.55 million | 2.55 million |

Read the formula like this: `w*h` is the number of points. `budget/(w*h)` is how many pixels each point may have. The square root turns that area into a length. Then the smallest of three wins: what the screen has, 2, or the budget. The phone from above gets 1.52 pixels for a point in each direction instead of 3, so a quarter of the work. The browser scales the picture up, and because the lines are soft and the glow is wide, it looks good.

### Adaptive

The budget is a guess about a device nobody has seen. So the game watches itself and corrects:

<!-- code: src/world.js -->
```js
    if(quality==='auto'&&!api.pin&&++frames%80===0&&meter.stats.fps>0){
      const {fps,gpu,cpu}=meter.stats
      // A compositor can schedule at 30 Hz with plenty of GPU headroom.
      // Do not spend image quality chasing an external refresh ceiling.
      const pressure=gpu==null?fps<26&&cpu<14:gpu>15.6
      slow=pressure?slow+1:0;fast=(!pressure&&(fps>56||gpu!=null&&gpu<11))?fast+1:0
      const next=slow>=1?Math.max(.67,scale-.13):fast>=4?Math.min(1,scale+.08):scale
      if(Math.abs(next-scale)>.01){scale=next;fast=slow=0;resize()}
    }
```

- It looks once in 80 frames, a little more than a second.
- **Pressure** means: the graphics card needs more than 15.6 ms. If the browser does not tell its time, fewer than 26 pictures a second count, but only if JavaScript is not the reason. Fewer pixels would not help then.
- One bad look is enough to go down by 0.13. Four good ones in a row are needed to go up by 0.08. Down fast, up slowly: otherwise it swings between two sizes, and you see that.
- It never goes below 0.67, which is 45 percent of the pixels.
- The comment is a lesson: some browsers show only 30 pictures a second to save power. A naive rule would make the picture worse and worse and never get faster.
- `pin` holds the size while pictures are taken for this guide.

The same number switches other things off, one after the other:

| When `scale` is below | This happens |
| --- | --- |
| 0.8 | No soft contact shading, clouds in a coarser picture |
| 0.76 | No moving shadow around her, only the soft one under her feet |
| 0.7, on a phone | Straight to the screen, without glow and ink |

### The cheap way must look the same

In Performance mode the land is drawn directly to the screen: no glow, no lines, no second pass. If you just leave the passes out, the colours change too, because the exposure happened in the last pass. So the film curve moves into every material:

<!-- code: src/real/lens.js -->
```js
  // Performance mode draws straight to the screen. Give every shader the same
  // exposure and film curve there, so the picture changes in cost, not colour.
  const plain=on=>{renderer.toneMapping=on?T.CustomToneMapping:T.NoToneMapping;renderer.toneMappingExposure=look.exposure??1}
```

The player loses the glow and keeps the evening.

## What a phone gets

| On a laptop | On a phone |
| --- | --- |
| ![The hill over Lake Aster in the large version, dense flowers and grass](images/build-laptop.jpg) | ![The same hill in the small version, slightly fewer flowers, the same view](images/build-phone.jpg) |

The right picture was made in a window 736 pixels wide, which switches `world.mobile` on: 790,000 triangles in place of 1,233,000.

The rule behind every line below is: **take away repetition, not things.** A phone has the same castle, the same paths, the same bells. It has fewer blades of grass, and a round thing has fewer sides.

| Part | Laptop | Phone |
| --- | --- | --- |
| Grass near the eye | 18 m around you, 17 blades in a tuft, up to 15 tufts on a square metre | 10 m, 11 blades, up to 6 tufts |
| Fish in Blue Deep | 285 and 190 | 74 and 52 |
| Smoothing of edges in the picture | 4 samples | 2 samples |
| Glow | 5 pictures, the first half as wide as the screen | 3 pictures, the first a quarter as wide |
| Contact shading in corners | 11 samples in half size | Only in High detail |
| Sun shafts | 18 steps | 9 steps |
| Shadow map | 2048 | 1024 |
| Soft dark spots under things | One map of 640 × 640 | 384 × 384 |
| Mirror image on the Cobalt Line | 752 pixels wide | 456 pixels |
| Lamps in the throne hall | 4 point lights | 1 |
| Throne hall | 235,000 triangles | 54,000 |

Two things stay **exactly** the same:

- **The random numbers.** Fewer things come from the same row of dice, so what is there stands at the same place. "Phones draw fewer, from the same dice, so both share one layout", says [highroad.js](../src/adventure/highroad.js). When players on different devices meet in one land, that matters.
- **Most of what stops you.** The walls of the throne hall and the rocks of the caldera are compared in a check: "a phone has the same walls".

The first point is easy to get wrong. If you write `if(!mobile) x=random()`, every later random number shifts, and the phone gets a different land. Roll the dice first, then decide whether to draw. The same happens when you take something out of a finished land. [village.js](../src/scenes/village.js) has a helper called `spare(n)` that throws n numbers away: "The spare draws hold the rest of the town where it always was."

## Ask for all shaders before the first picture

This is the least known trick in the chapter, and the one you feel most.

A shader is a program. The graphics card has to translate it before it can run. Depending on the device and the shader, that takes from a few milliseconds to a part of a second you can feel. A land in Ardora needs 40 to 70 of them. three.js normally asks for a shader when it draws something with it for the first time. Then the page waits, asks for the next, waits. On a slow device the page stands still for seconds, and later it stutters each time something new comes into view.

[prepare.js](../src/cast/prepare.js) turns this around:

```mermaid
flowchart LR
  A[Land is built] --> B[Ask for all shaders at once]
  B --> C[Page stays alive, loading picture moves]
  C --> D{All ready?}
  D -- no --> C
  D -- yes --> E[Read their inputs, 40 ms at a time]
  E --> F[First picture]
```

<!-- code: src/cast/prepare.js -->
```js
    if(!renderer.info.programs.every(p=>p.isReady())){
      // A window in the background sends nothing by itself, and then the answer never comes.
      renderer.getContext().flush?.()
      return open=now-since>PATIENCE
    }
```

1. **Ask.** `renderer.compile(scene,camera)` requests all programs of a scene without drawing it. The graphics card translates several at the same time.
2. **Wait without standing still.** In each frame the game asks `isReady()`. While the answer is no, it returns, and the loading page goes on moving.
3. **Be patient, not for ever.** After 20 seconds (`PATIENCE`) it draws anyway. Some browsers never say "ready".
4. **Read the inputs in slices.** `getUniforms()` also takes time, so it is done for 40 ms (`SLICE`) in a frame.

What makes it hard is that you must ask for *every* program, in exactly the form in which it will be used. three.js puts many conditions into a shader. These are the traps the code has met:

| Trap | What the code does |
| --- | --- |
| The shadow map is drawn with other materials, which `compile` never sees | `askShadows` lends each mesh its shadow material, compiles, and gives the old one back |
| Shadows are drawn without haze, and that changes the shader | `scene.fog=null` during that step |
| A picture drawn into a texture needs another shader than one drawn to the screen | `lens.ask` sets the same target and the same film curve that `draw` will use |
| A mirror image has its own camera and its own list of lights | The builder puts a function into `world.alsoAsk` |
| Grass is only laid at the first call | `details(0,camera,hero)` is called once before asking |

### Never change the number of lights

The number of lights is written into every shader as a constant. If you add a lamp, hide one with `visible=false`, or remove it, **all** materials of the land need a new shader. The game freezes at the most dramatic moment, when the lamp goes on.

So a land has all its lamps from the beginning. A lamp that is off has `intensity=0`:

<!-- code: example -->
```js
// Wrong: every material is translated again when the lamp appears.
function lightTheLampWrong(scene) {
  scene.add(new T.PointLight(0xffb870, 20, 15))
}

// Right: the lamp was always there. Only a number changes.
const lamp = new T.PointLight(0xffb870, 0, 15)
scene.add(lamp)
function lightTheLamp() {
  lamp.intensity = 20
}
```

Some smaller changes have the same effect on one material: its first `map` (give it an empty one from the start), and a change of `transparent`, `side` or the first `alphaTest`. Switching the haze on or off changes all of them again.

Something that is hidden at first needs its shader too. The bats of the Hollow Castle are the simplest solution. They are drawn twice with nothing to see:

<!-- code: src/realms/castle.js -->
```js
  // Two empty draws at the start ready the shader before the gate opens.
  let warm=2
```

## No garbage in a frame

When JavaScript makes objects, the browser must clean them up later. It decides when, and then your frame waits. A few hundred new vectors in each frame are enough for a small, regular stutter.

<!-- code: example -->
```js
// Wrong: two new objects for each bird, sixty times a second.
function flyWrong(birds, time) {
  for (const bird of birds) {
    bird.position.add(new T.Vector3(1, 0, 0).applyAxisAngle(new T.Vector3(0, 1, 0), time))
  }
}

// Right: made once, used again and again.
const step = new T.Vector3()
const up = new T.Vector3(0, 1, 0)
function fly(birds, time) {
  for (const bird of birds) {
    step.set(1, 0, 0).applyAxisAngle(up, time)
    bird.position.add(step)
  }
}
```

In the source you see this at the top of nearly every returned function: `const last=vec(),aim=vec(),ahead=vec()` and then only `set` and `copy`. Lists that change their length keep their arrays and only change a count, as `mesh.count=n` or `setDrawRange(0,n)`.

Three more habits:

- **Skip what did not change.** The mirror image of the Cobalt Line is not drawn again while the camera stands still and the last one is fresh enough.
- **Sort seldom.** The grass, stones and corals compare the place of the eye with the last one before they do anything.
- **Copy whole blocks.** The forest of the High Road keeps the matrices of a cell ready in a `Float32Array` and copies them with one `set`. It marks only the used part for the graphics card with `addUpdateRange`.

## Give it back

Leaving a land frees everything on the graphics card. [Chapter 2](02-how-it-is-built.md#changing-lands) shows `dispose`. To test it, travel through a few lands and come back to the first. `geometries` and `textures` in `explorer.world.stats` must be the same as before.

## Reduced motion

Some people get dizzy from large movements, and flashes can be dangerous. The system has a setting for that, and a page can ask for it:

<!-- code: src/scenes/castle.js -->
```js
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
```

With it, the lightning in the castle does not flash, the pigeons of Lanternwick hold still, spells do not bend the picture, and in the game the camera does not sway. It is not a performance setting, but it belongs to "every device", because it is about every person. A check makes sure that it stays: `check-light.js` plays all spells with `reduced` on and fails if a ring still bends the picture.

## Traps of phones and browsers

All of these cost somebody an evening. They stand as comments in the source.

| Trap | What happens | What the code does |
| --- | --- | --- |
| Safari changes the height of the page when its toolbar folds away, without a `resize` event | The picture is stretched | A `ResizeObserver` watches the canvas itself ([world.js](../src/world.js)) |
| A new canvas size empties the canvas | A paused game shows black | `stale` says that one more picture is needed |
| A phone with a mouse calls its pointer "fine" | The game thinks it is a laptop | Also ask `navigator.maxTouchPoints` and the shorter side of the window ([mobile.js](../src/adventure/mobile.js)) |
| The browser sends a click only for the first finger | While one thumb walks, buttons are dead | `bindTaps` turns the second finger into a click |
| Some browsers send the click later as well | The button fires twice | Clicks within 0.6 seconds after the own one are dropped |
| Turning the screen may be refused | The game stays upright | The request is only a wish. A page asks the player to turn the phone |
| WebGL checks every texture in a shader, also in a branch that is never used | A shadow texture that does not exist yet stops the draw | It is created at once with `initRenderTarget` ([sunlight.js](../src/cast/sunlight.js)) |
| Not every device can draw into a texture with this much range | A black picture | `checkFramebufferStatus` is asked once. If it says no, the cheap way is used ([lens.js](../src/real/lens.js)) |
| One broken pixel (not a number) spreads through the glow | Black squares that grow | Each sample is tested before it is added |
| A window in the background sends nothing to the graphics card | The land never gets ready | `flush()` while waiting |
| The graphics card can be taken away at any time | The meter waits for an answer that never comes | It listens to `webglcontextlost` and starts anew |

## In which order to optimise

1. Measure, and find out which of the four costs is too high.
2. **Pixels:** set a budget. It is one line and often the end of the story.
3. **Draw calls:** merge and instance.
4. **Triangles:** fewer sides on round things first. A lantern of 12 centimetres needs 8, not 32.
5. **Stutter:** shaders before the first picture, no new lights, no garbage.
6. **Levels of detail last.** They are the most work and the most likely to be seen.
7. Write the limit into a check, so that you never have to do it again.

## Try it

1. **Watch the counts.** Type `setInterval(()=>console.log(explorer.world.stats.calls,explorer.world.stats.triangles),1000)` in the console and turn around slowly in Lake Aster. Compare with the Archive (`?land=wood`).
2. **See the pixels.** In [src/world.js](../src/world.js), in `resize`, change `2550000` to `100000`. Reload. The picture is coarse. Now try `900000`: how much do you really lose?
3. **See the folding.** In [src/scenery/turf.js](../src/scenery/turf.js) change `real?18:15` to `real?6:15`. Reload and walk through the grass. You see the ring in which blades rise, which you never noticed at 18 metres.
4. **Draw the shadow each time.** In [src/world.js](../src/world.js) change `renderer.shadowMap.autoUpdate=false` to `true`. Reload, compare `calls` and `gpu`.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| A freeze when something first appears | Its shader is translated at that moment | Have it in the scene from the start, drawn empty once, or ask in `alsoAsk` |
| A freeze when a lamp goes on | The number of lights changed | Keep the lamp, change its `intensity` |
| Good on the laptop, slow on the phone | Too many pixels | Set a budget, do not use `devicePixelRatio` as it is |
| A small stutter once a second | Memory is cleaned up | Look for `new` and for `map`, `filter` and `[...list]` in functions that run in each frame |
| Things disappear at the edge of the screen | A shader moved them out of their box | `frustumCulled=false` or a bigger `boundingSphere` |
| Few calls, but everything is always drawn | All was merged into one mesh | Merge by quarter or by tile |
| Trees change as you walk | The level swaps at a hard border | Fold in the shader first, then drop |
| The phone version has other trees at other places | The dice were not rolled on the phone | Roll first, then decide |
| Shadows are missing under distant trees | Detail was already thinned out when the shadow map was drawn | Keep everything while `shadowMap.needsUpdate` is true |
| It gets slower with each land | Something is not disposed | Watch `geometries` and `textures` |

**Next:** [21. Walking, flying and touch](21-walking-flying-and-touch.md)
