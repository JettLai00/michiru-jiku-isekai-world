# 22. Characters

The world of this game is written in code. Its people are not. Michiru, her cat Jiku, the fourteen people and the great bosses are 3D models that were made with other tools and then brought into the code world. This chapter shows how a model gets there, how it gets the same light and the same drawn line as everything around it, and how it walks, blinks and swings its hair without costing too much.

![Four small keepers with a red hood: with smooth light, with two flat values, with a drawn line, and the wide hull that makes the line](images/play-toon.jpg)

**In short**

- A model looks foreign as long as it has its own light. Give everything the same light direction, the same hard step into shadow and the same line.
- The line is the model once more: a little larger, dark, and seen only from behind.
- The distance she has gone turns the walk cycle, never the clock. Then no foot slides.
- Hair and cloth are chains of points on springs that must keep off the body.
- Do the heavy work once, at build time: throw away what nobody sees, pack the numbers small, keep a light copy for phones.
- Read the licence of a model before you use it. The model of Michiru may not be passed on. It is in this repository only because the person who made it said yes, and nobody else may use it.

**Files**

| File | What it does |
|---|---|
| [toon.js](../src/cast/toon.js) | The hard light step and two colours for every land |
| [figure/shade.js](../src/people/figure/shade.js) | Paint and drawn line for the models of the people |
| [cloth.js](../src/cast/cloth.js) | Hair, skirt and ribbons on springs |
| [stride.js](../src/cast/stride.js) | How far a step goes, and walking on the ground |
| [cast/shade.js](../src/cast/shade.js) | The soft dark spot under every figure |
| [figure-files.js](../src/adventure/figure-files.js) | Loads the packed file of a great figure |
| [dragon/bones.js](../src/adventure/dragon/bones.js) | The skeleton of the long sea dragon |
| `src/cast/michiru.js`, `src/cast/motion.js`, `src/cast/moves.js` | Michiru, her walk and her moves (in the game, not in this repository) |
| `src/cast/jiku.js`, `src/cast/travellers.js` | The cat, and the other players (in the game, not in this repository) |
| `tools/people/figures.mjs` | Makes a small file from a full model (in the game, not in this repository) |

## What is code and what is not

| Figure | Where it comes from |
|---|---|
| Wild creatures, slimes, animals, walking giants | Code. See [Animals, creatures and giants](15-animals-creatures-and-giants.md) |
| Michiru | A VRM model that may not be shared. VRM is a file format for anime figures with a face and springs for the hair |
| Jiku, the fourteen people, the bosses | Models made with AI model tools, then cleaned and packed by scripts |
| The sea dragon | Head and one leg from a model tool, the long body grown by a script |

Why not everything in code? A snowman is three balls and a bucket. A face is not. People look at faces their whole life and notice every wrong millimetre. A good model saves weeks there. For a creature with a simple idea, code is quicker and much smaller.

## The way from a picture to the game

```mermaid
flowchart TD
  A[One picture of the figure] --> B[Front, side and back view]
  B --> C[3D model]
  C --> D[Bones and face shapes]
  D --> E[Build script: rest pose, fewer triangles, one texture]
  E --> F[Small packed file]
  F --> G[Page: same light, drawn line]
  G --> H[Pose, face, hair]
```

1. **Picture.** Decide everything here: silhouette, colours, one thing that makes the figure easy to know from far away. Changes are cheap now and dear later.
2. **Views.** Draw the same figure from the front, the side and the back, standing straight with the arms away from the body. A model tool can only guess what it cannot see.
3. **Model.** Look at it in plain grey first. A pretty texture hides bad shapes.
4. **Bones and face.** Every point of the skin follows up to four bones. Face shapes, also called morph targets, are copies of the face with the eyes closed or the mouth open. The game mixes them.
5. **Build script.** The full model stays untouched. A script makes the small copy, so you can always do it again.

### What the build script does

This is the list for the fourteen people. Each line is there because of something that went wrong without it.

| Step | Why |
|---|---|
| Let the figure stand down from the T pose, arms at the sides, for 900 small moments of its springs | Hair and coat hang as they would after a while, and no springs are needed later |
| Make the two arms a little different | Two equal arms make a doll |
| Make this pose the new rest pose | Nothing to compute while the figure only stands and talks |
| Keep 17 bones and a few short hanging chains | Fingers and toes nobody sees moving cost time on every picture |
| Put all pictures into one texture, the face 2.6 times as large as its share | One texture means one drawing order. The eye goes to the face |
| Reduce triangles: face 7,500, hair 8,000, body 14,000 | Enough for a talk at arm's length |
| Store places in 16 bits and directions in 8 | Half the size, nobody can see it |

## Pack the numbers small

A 3D file is mostly long lists of numbers. Usually each takes four bytes, which is exact to a tiny part of a millimetre. A figure two metres tall does not need that. Two bytes give 32,767 steps from the middle to the furthest point: less than a tenth of a millimetre each.

<!-- code: example -->
```js
import * as THREE from 'three'

// Metres become whole numbers of 16 bits: 32767 is the point furthest away.
export function packShape({ position, normal, index }) {
  const count = position.length / 3
  const reach = position.reduce((far, v) => Math.max(far, Math.abs(v)), 0)
  const file = new ArrayBuffer(12 + count * 12 + index.length * 2)
  new Float32Array(file, 0, 1)[0] = reach
  new Uint32Array(file, 4, 2).set([count, index.length])
  const places = new Int16Array(file, 12, count * 4)
  const normals = new Int8Array(file, 12 + count * 8, count * 4)
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) {
      places[i * 4 + k] = Math.round(position[i * 3 + k] / reach * 32767)
      normals[i * 4 + k] = Math.round(normal[i * 3 + k] * 127)
    }
  }
  new Uint16Array(file, 12 + count * 12).set(index)
  return file
}

export function readShape(file, material) {
  const reach = new Float32Array(file, 0, 1)[0]
  const [count, corners] = new Uint32Array(file, 4, 2)
  const geometry = new THREE.BufferGeometry()
  // Four numbers for each corner, three of them used: graphics cards like steps of four bytes.
  const places = new THREE.InterleavedBuffer(new Int16Array(file, 12, count * 4), 4)
  const normals = new THREE.InterleavedBuffer(new Int8Array(file, 12 + count * 8, count * 4), 4)
  geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(places, 3, 0, true))
  geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(normals, 3, 0, true))
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(file, 12 + count * 12, corners), 1))
  const mesh = new THREE.Mesh(geometry, material)
  mesh.scale.setScalar(reach)
  return mesh
}
```

For a knot with 845 points this makes 19 kB out of 39 kB, and no point moves by more than 0.05 millimetres for each metre. `true` at the end of `InterleavedBufferAttribute` means "normalised": the graphics card turns 32,767 back into 1 by itself. The example uses 16 bits for the index, so it can hold up to 65,535 points.

The great figures of the game use the same idea. One file holds a short text with a table of contents, and behind it all lists in a row. [figure-files.js](../src/adventure/figure-files.js) reads each list in place, without copying it:

<!-- code: src/adventure/figure-files.js -->
```js
    const n=new DataView(buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),base=4+n
    const read=(k,Kind)=>new Kind(buffer,base+head.at[k][0],head.at[k][1])
```

The first four bytes say how long the text is. The text says where each list begins and how many numbers it has.

### How large the files are

| Figure | Shape | Triangles near | Triangles on a phone |
|---|---|---|---|
| Sea dragon | 667 kB | 21,000 | 6,600 |
| Dragon King | 947 kB | 60,000 with the line | 25,000 |
| Vesper | 1.3 MB | 75,000 with the line | 32,000 |
| Michiru | built into the page's own files | 93,000 | other players: 15,000, further away 7,600 |

A bad line is normal on a phone. So the loader asks again after 1, 2, 4 and then every 8 seconds, ten times in all. That is about a minute:

<!-- code: src/adventure/figure-files.js -->
```js
export const patient=(ask,tries=10,wait=1000)=>ask().catch(e=>{if(tries<2)throw e;return new Promise(r=>setTimeout(r,wait)).then(()=>patient(ask,tries-1,Math.min(8000,wait*2)))})
```

Load a figure when its land opens, not at the start. Until it is there, show nothing or a painted picture, never half a person. In the game a full-size painting stands in when a model has not come after 12 seconds.

## The same light

Put a finished model into a painted world and it looks like a sticker. The reason is nearly always the light. The model came with soft gradients and round shiny spots. The world has flat colours with clear edges. In this game soft gradients on Michiru "made her look like gel", so they went.

Three things make a figure belong:

1. **One key light direction for all figures**, seen from the camera: from the upper left and a little from the front. The face is always well lit, wherever the sun stands.
2. **A hard step** between light and shadow, not a slope.
3. **Two colours of the land**: one for the shadow, one for the bright rim. In a green valley shadows are green, in the snow they are blue.

The step is one small function in [toon.js](../src/cast/toon.js):

<!-- code: src/cast/toon.js -->
```glsl
float celBand(float t,float center,float softness){
  float bandWidth=max(softness,min(.21,.72*fwidth(t)));
  return smoothstep(center-bandWidth,center+bandWidth,t);
}
```

`t` is how much a point faces the light. `fwidth(t)` is how much that value changes from one pixel to the next. A figure far away has few pixels, so the value changes fast and the step gets softer. Without this the edge crawls and flickers when she walks away.

[figure/shade.js](../src/people/figure/shade.js) uses it three times, for the shadow, the brightest part and the deepest part:

<!-- code: src/people/figure/shade.js -->
```glsl
        float roll=mix(.19,skin?.05:.03,toonPower);
        float band=celBand(nl,skin?-.2:-.02,roll),top=celBand(nl,.71,roll),deep=1.-celBand(nl,-.52,roll);
```

| Value | Skin | Cloth and hair | Why |
|---|---|---|---|
| Where the shadow begins | -0.2 | -0.02 | A face with much shadow looks tired. The step moves back |
| Softness of the edge | 0.05 | 0.03 | Skin is a little softer than cloth |
| Deepest shadow begins | -0.52 | -0.52 | A third value, only where hardly any light comes |
| Colour of the shadow | warm rose | cool grey violet | Skin that goes grey looks ill |

How does the shader know what is skin? Each point carries a small number called `kind`: 2 is skin, 3 is hair, 5 a coat with a lining, 7 a veil. It sits in the unused fourth byte beside the normal, so it costs nothing.

## The drawn line

The dark line around a figure is called an inverted hull. Draw the model a second time in one dark colour. Push every point a little outward. Show only the triangles that look away from you. The front of this larger copy is invisible, and its far side peeks out around the edge.

Here are paint and line in one small file of your own. The picture at the top was made with it.

<!-- code: example -->
```js
import * as THREE from 'three'

// Shared by every figure of a land. Change the two colours and all of them follow.
export const rimDye = { value: new THREE.Color(0xffd9a8) }
export const shadowDye = { value: new THREE.Color(0x8d86c9) }

export function paint(color) {
  const material = new THREE.MeshLambertMaterial({ color })
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { rimDye, shadowDye })
    shader.fragmentShader = `
      uniform vec3 rimDye, shadowDye;
      // A hard step that is never sharper than a pixel.
      float band(float value, float centre) {
        float soft = max(0.02, 0.72 * fwidth(value));
        return smoothstep(centre - soft, centre + soft, value);
      }
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 toEye = normalize(vViewPosition);
      vec3 keyLight = normalize(vec3(-0.62, 0.75, 0.36));
      float lit = band(dot(normal, keyLight), -0.02);
      float facing = clamp(dot(normal, toEye), 0.0, 1.0);
      outgoingLight = diffuseColor.rgb * mix(shadowDye, vec3(1.0), lit);
      outgoingLight += rimDye * (1.0 - band(facing, 0.24)) * lit * 0.35;
      #include <opaque_fragment>`)
  }
  return material
}

// The same shape once more, a little larger, dark, and only its far side.
export function ink(mesh, width = 0.004) {
  const material = new THREE.MeshBasicMaterial({ color: 0x251d38, side: THREE.BackSide })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vec3 outward = normalize(normalMatrix * normal);
      float aspect = projectionMatrix[0][0] / projectionMatrix[1][1];
      // Times w: the line is as wide far away as close by. The limit keeps it thin far away.
      gl_Position.xy += outward.xy * vec2(aspect, 1.0) * min(0.02, ${width.toFixed(4)} * gl_Position.w);`)
  }
  const hull = new THREE.Mesh(mesh.geometry, material)
  mesh.add(hull)
  return hull
}
```

Use it like this: `const mesh = new THREE.Mesh(geometry, paint(0xc8574f)); ink(mesh)`. The mesh needs smooth normals. If each face has its own points, as in a box, the hull breaks open at the corners.

Two details decide whether it looks drawn or cheap:

- **The width is counted on the screen, not in metres.** Multiplying by `gl_Position.w` cancels the shrinking with distance. The limit takes over far away: from there on the line gets thinner with her, or a small figure would be all line.
- **Hair gets a thinner line.** Strands are narrow. The full line would fill the gaps and make a helmet. In the game it is 0.6 of the usual width, and the hull of the hair sits a touch further back.

Leave the line out for veils, for people far away on phones, and in the setting for weak devices. It costs as many triangles as the figure itself.

### The dark spot under the feet

A real shadow map can be coarse or switched off. Then a figure floats. A soft dark disc under the feet helps in every case and costs two triangles. In [cast/shade.js](../src/cast/shade.js):

<!-- code: src/cast/shade.js -->
```js
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,color:0x231736,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
    m.rotation.x=-Math.PI/2
```

`polygonOffset` pulls it a hair towards the camera, so it does not flicker with the ground. Tilt it with the slope, and let it fade when she jumps.

## Walking without sliding feet

A walk is a loop: left foot, right foot. If you play it by the clock while the figure moves at another speed, the feet slide over the ground like on ice. The cure is one sentence: **turn the loop by the distance she has gone.**

<!-- code: src/cast/stride.js -->
```js
export const walkRate=4.15,runRate=2.25
export const gaitRate=speed=>speed>3.5?runRate:walkRate
```

These are radians for each metre. A full loop is 2π, so one loop of walking is 2π / 4.15 = 1.51 metres and one loop of running is 2.79 metres. Every frame the game adds the metres she really moved, times the rate. If she stops at a wall, her legs stop too.

<!-- code: example -->
```js
// One full cycle is two steps. The way she has gone turns the cycle, never the clock.
export function gait(cycleLength = 1.51, lift = 0.12) {
  let way = 0
  // Where a foot is, seen from the hips: forward and up, in metres.
  function foot(cycle) {
    const c = cycle - Math.floor(cycle)
    const half = cycleLength / 4
    if (c < 0.5) return { forward: half - c * cycleLength, up: 0 }
    const swing = (c - 0.5) * 2
    const eased = swing * swing * (3 - 2 * swing)
    return { forward: -half + 2 * half * eased, up: lift * Math.sin(swing * Math.PI) }
  }
  return function step(metres) {
    way += metres
    const cycle = way / cycleLength
    return { left: foot(cycle), right: foot(cycle + 0.5) }
  }
}
```

While a foot is on the ground it goes back, seen from the hips, exactly as fast as she goes forward. So it stands still in the world. Then it swings to the front in a curve.

The foot is known now, and the hip too. The knee follows from the lengths of the two bones. This is called two-bone IK, short for inverse kinematics: you give the end, the joints between are computed.

<!-- code: example -->
```js
// Hip and foot are given. Where is the knee? Two circles meet there.
export function knee(hip, foot, thigh, shin) {
  const dx = foot.forward - hip.forward, dy = foot.up - hip.up
  // Never quite straight: a leg at full length snaps when it bends again.
  const far = Math.min(Math.hypot(dx, dy), thigh + shin - 0.001)
  const along = (far * far + thigh * thigh - shin * shin) / (2 * far)
  const out = Math.sqrt(Math.max(0, thigh * thigh - along * along))
  const ux = dx / far, uy = dy / far
  // Out to the front, because knees bend that way.
  return { forward: hip.forward + ux * along - uy * out, up: hip.up + uy * along + ux * out }
}
```

In the game the places of the feet come from six recorded clips (stand, look around, wait, walk, run, wave), stored at 30 pictures a second. Then, for each leg:

1. Take the place of the foot from the clip, mixed by speed.
2. Ask for the height of the ground at the heel and at the ball of the foot.
3. Lift the foot by that height and tilt it with the slope, at most 0.52 radians (30 degrees).
4. If a leg would be too short, lower the hips.
5. Compute the knee.

| Speed | Metres per second |
|---|---|
| Walk | 1.7 |
| Jog, the usual pace | 4.2 |
| Sprint | 6.6 with keys, 5.4 with the stick |

More about moving on the ground is in [Walking, flying and touch](21-walking-flying-and-touch.md).

## Attacks and gestures from key poses

A sword stroke does not need a recording. In the game 24 moves and 13 gestures are written as a few key poses: where the hands are, how the hips and the chest are turned, how many seconds until the next pose. Elbows and knees are computed as above.

What made them feel strong:

- **Start with the strike.** The first stroke lasts 0.44 seconds and hits after 0.16. A long swing back looks good in a film and feels late under a finger.
- **Hips first, then chest, then arm.** Give each the same movement a few hundredths of a second later.
- **Hold the end.** The last pose stays a moment. The eye reads it there.
- **Fade between moves** in 0.1 to 0.25 seconds in, and 0.2 to 0.45 out.

## Hair and cloth

Each lock of hair is a chain of points. Every point wants to go back to where the artist drew it. It is late when she starts and swings on when she stops. This is the whole idea in one file of your own:

<!-- code: example -->
```js
import { Vector3 } from 'three'

// A lock of hair: points on a line. rest[] is the shape it was drawn in, seen from the head.
export function strand(rest, { stiffRoot = 900, stiffTip = 120, calm = 0.62 } = {}) {
  const joints = rest.map((place, i) => ({
    place, at: place.clone(), before: place.clone(),
    hold: stiffRoot + (stiffTip - stiffRoot) * Math.sqrt(i / (rest.length - 1)),
    length: i ? place.distanceTo(rest[i - 1]) : 0
  }))
  const home = new Vector3(), speed = new Vector3(), away = new Vector3()

  function moment(dt, head, body) {
    joints[0].at.copy(home.copy(joints[0].place).applyMatrix4(head))
    for (let i = 1; i < joints.length; i++) {
      const j = joints[i]
      home.copy(j.place).applyMatrix4(head)
      speed.copy(j.at).sub(j.before).multiplyScalar(Math.exp(-2 * calm * Math.sqrt(j.hold) * dt))
      j.before.copy(j.at)
      j.at.add(speed).addScaledVector(home.sub(j.at), Math.min(0.5, j.hold * dt * dt))
      // Keep off the body, then keep the length.
      away.copy(j.at).sub(body.centre)
      if (away.length() < body.radius) j.at.copy(body.centre).add(away.setLength(body.radius))
      const last = joints[i - 1].at
      j.at.sub(last).setLength(j.length).add(last)
    }
  }
  return {
    joints,
    // Always small moments of the same size, so it swings alike at 30 and at 120 pictures a second.
    update(dt, head, body) {
      const parts = Math.max(1, Math.min(6, Math.ceil(dt * 60 - 0.2)))
      for (let i = 0; i < parts; i++) moment(1 / 60, head, body)
    }
  }
}
```

![Hair on a simple figure in three moments: hanging while she stands, trailing behind while she runs, falling back when she stops](images/play-strand.jpg)

The game does the same in [cloth.js](../src/cast/cloth.js) for 5 locks of hair with ten joints, 9 strands of the skirt and the ribbons. The two settings that matter most:

<!-- code: src/cast/cloth.js -->
```js
const HAIR={body:9,upright:.55,hold:[900,120],calm:.62,air:1,size:.05,shy:['back','arms'],first:['arms']}
const SKIRT={body:1,upright:.35,hold:[520,330],calm:.75,air:.16,size:.02,shy:['legs','arms']}
```

| Name | Meaning | If you raise it |
|---|---|---|
| `hold` | How hard it keeps its shape, at the root and at the tip | Stiffer. Below 100 it hangs like wet wool |
| `calm` | How soon it stops swinging | 1 stops at once, 0.3 swings for long |
| `air` | How much the wind takes it | More flutter |
| `upright` | How much of her leaning it ignores | It hangs straight down when she bends |
| `size` | Half the thickness | More distance to the body |
| `shy` | Which parts of the body push it away | Fewer holes, more work |

The body is a handful of round bars, thick at one end and thin at the other. This is how a point is kept out of one:

<!-- code: src/cast/cloth.js -->
```js
      v.copy(p).sub(o.p);const k=min(1,max(0,v.dot(o.d)/o.n)),r=(o.r0+(o.r1-o.r0)*k+size)*share
      v.addScaledVector(o.d,-k);const d=v.length()
      if(d<r&&d>1e-6)p.addScaledVector(v,(r-d)/d)
```

`k` is the nearest place along the bar, from 0 to 1. `r` is how thick the bar is there. If the point is closer than that, it moves straight out to the surface.

Three lessons from many tries:

- **Give every point its own spring to its own place.** A chain where each point only follows the one before it can whip itself up until it explodes.
- **Pass a push on.** What moves one joint aside moves the next by 0.7 of it. Otherwise the hair bends sharply at the shoulder.
- **Take small, equal moments.** Sixty a second, at most six in one picture. If the page was asleep, do 60 moments at once and show the calm result.

The people who only stand and talk have no springs at all. Their hair was laid once, at build time. Spend the work where someone moves.

## A face that lives

Even a perfect face is dead while it stands still. Little is needed:

| What | Values in the game |
|---|---|
| Blink | Michiru and Jiku about every 4.4 seconds, the people about every 2 to 3. Each blink takes about a fifth of a second |
| Breath | A slow sine wave in the chest, one breath in about four seconds |
| Looking at you | From 9 metres, the eyes first and the head a little later |
| Small habits | A look aside or a shift of weight every 4 to 10 seconds |
| Greeting | From 6.5 metres. Again only after you were more than 14 metres away |
| Mouth | Open with the loudness of the voice or with the vowels a, o and e |

<!-- code: example -->
```js
const clamp = v => Math.min(1, Math.max(0, v))

// Weights for three face shapes: lids, open mouth and smile.
export function face() {
  let mouth = 0
  return (time, dt, { loudness = 0, happy = 0 } = {}) => {
    // Every 4.7 seconds a blink of a fifth of a second.
    const moment = (time + 0.9) % 4.7
    const blink = clamp(1.6 * (1 - Math.abs(moment - 0.09) / 0.09))
    // Lips are quick, but they do not jump.
    mouth += (loudness - mouth) * (1 - Math.exp(-18 * dt))
    // An open mouth already moves the cheeks: take most of the smile away while it talks.
    return { blink, mouth, smile: happy * (1 - 0.75 * mouth) }
  }
}
```

Use the three results as weights: `mesh.morphTargetInfluences[0] = blink`. The last line matters. A smile and an open mouth both pull at the same corners of the lips. Added together they tear the face.

Eyes first, head second is a small trick with a large effect. A head that turns with fixed eyes is a machine.

## Two levels of detail

Nobody sees 12,000 triangles from thirty metres. A light copy uses the same points but skips most of them. Picture a snowman from the wild creatures: the light copy has less than half the triangles, and at the size of a phone you will not find the difference.

![A snowman twice with colours and twice as a net: 11,998 triangles for a laptop and 4,848 for a phone](images/play-lod.jpg)

For models from a tool, the library `meshoptimizer` can do it. Tell it to protect the normals and the texture places, or faces melt. A very useful property: it only makes a new list of triangles. The points stay the same, so both levels share one skin and one set of bones.

How many people get a real body depends on the device:

| Who | Laptop | Phone |
|---|---|---|
| Nearest players, full model | 5 (7 in the high setting, 1 in the smooth one) | 1 |
| Light copy up to | 38 m (48 high, 24 smooth) | 22 m (16 smooth) |
| Beyond that | A flat picture of the model, photographed from eight sides | the same |

All flat pictures together are one drawing order. That is why a full square stays fast. See [Fast on every device](20-fast-on-every-device.md).

Clothes follow the same thinking. Every outfit uses the same first 231 bones in the same order, so every move fits every outfit. Only the differences are stored, and a file is fetched when somebody nearby wears it.

## Great figures

**Never show half of one.** The game draws a boss only when shape, picture and shaders are ready. Otherwise the hall freezes at the most exciting moment.

**Paint details, do not store them.** The scales of the sea dragon are computed in the shader, row by row. They are as sharp at one metre as at fifty, and there is no huge texture.

**A long body is a chain along a path.** The sea dragon has 48 links of 2.35 metres. That makes nearly 113 metres. The thickness is one line of arithmetic in [bones.js](../src/adventure/dragon/bones.js):

<!-- code: src/adventure/dragon/bones.js -->
```js
export const links=48,step=2.35,long=links*step
// How thick the body is s metres behind the neck.
export const girth=s=>{const k=Math.min(1,Math.max(0,s/long)),a=Math.min(1,k/.16);return (1.42+.34*a*a*(3-2*a))*(k<.36?1:1-.86*((k-.36)/.64)**1.25)}
```

The body is a little thinner behind the neck, full until about a third of the length, then it runs out into the tail. When the dragon flies, every link simply asks: where is the path so many metres behind the head?

## Who owns a model

This part is short and important.

- **Read the licence before you build on a model.** VRM files carry it inside: who made it, who may use it, whether it may be changed, sold or passed on.
- **"I may use it" is not "I may share it".** In a public repository everyone can download the file. If the licence does not allow that, keep the file out. That is the case for Michiru here.
- **A new name or a new colour changes nothing.** It is still the work of the person who made it.
- **Ask, and keep the answer in writing.**
- **Look at the rest too:** motion clips, textures, fonts, sounds. Each has its own licence.
- **For AI tools, read the terms of your plan.** They say who may use the results and how.

If you follow this guide, use your own figure or one with a clear, open licence. All of the code here works with it.

## Try it

1. Take `paint` and `ink` from above and put them on a `THREE.TorusKnotGeometry`. Change `shadowDye` to green, then to dark red. See how it suddenly belongs to another land.
2. In `strand`, set `calm` to 0.2, then to 1. Then set `stiffTip` to 20. Find the values for a heavy braid.
3. Turn the walk cycle by time instead of distance for a moment, and halve the speed. You will never again overlook a sliding foot.
4. Give your figure only a blink and the turn of eyes and head. Compare it with the same figure standing still.

## Common mistakes

| What you see | Why | What to do |
|---|---|---|
| The figure looks like a sticker | Its own soft light and highlights | The same step, shadow colour and rim as the world |
| The line breaks open at edges | Points at one place have different normals | Merge the points, compute smooth normals |
| The line is thick far away | No limit to the width | Use a limit as in `ink` |
| Hair looks like a helmet | The line fills the gaps | Thinner line for hair, hull further back |
| Feet slide | The cycle runs by the clock | Turn it by the distance |
| Knees snap at the end of a step | The leg reaches full length | Stop a millimetre before it, lower the hips |
| Hair explodes after a pause | One huge time step | Small equal moments, at most six |
| The face tears when it talks and smiles | Two shapes pull at the same lips | Take the smile back while the mouth is open |
| The page stands still when a boss comes | Shaders are made at the first picture | Prepare them before, see [Interface](26-interface.md#the-loading-page) |

**Next:** [23. Quests, fights and bosses](23-quests-fights-and-bosses.md)
