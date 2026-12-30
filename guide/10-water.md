# 10. Water

Water is the most looked at surface in Ardora, and it is only a flat sheet. This chapter shows how that sheet becomes a lake with a sandy bank, an open turquoise sea, black ice and a steaming spring. It also shows water that falls, and the world below the waves.

![Lake Aster from the bank: pale sand under clear water, then turquoise, then deep blue, with the castle mirrored in it](images/air-lake.jpg)

**In short**

- The waves you see are almost all light. The sheet itself moves only a few centimetres. A picture of slopes tells the shader how each spot is tilted.
- Depth decides the colour. The ground function of the land is asked once, and its answer is kept in a small picture.
- Looking straight down you see into the water. Looking along it you see the sky. That one rule is called the Fresnel effect, and it does more for water than any other line.
- Foam comes from the distance to the shore, torn by noise. It never closes into a white stripe.
- There are five ways to make a reflection here, from free to expensive. Each water uses the cheapest one that looks right for it.
- Under the sea there is no water at all. There is a blue haze, a bright ceiling, moving lines of light and bubbles.

**Files**

| File | What it does |
| --- | --- |
| [water-optics.js](../src/scenery/water-optics.js) | The shared parts: ripple picture, map of shores and depths, foam, Fresnel, sun glitter |
| [lake.js](../src/scenery/lake.js) | Lake Aster, and the dark lake of the Veil |
| [daylight.js](../src/scenery/daylight.js) | `ocean()`: the open sea of the Cobalt Line, with a live mirror |
| [sealine.js](../src/scenery/sealine.js) | The viaduct in that sea, with weed and wet stone at the water line |
| [rail.js](../src/scenes/rail.js) | `lace()` and `spray()`: foam around the piers, boat wakes, surf |
| [frost.js](../src/realms/frost.js) | `inlet()`: black ice with a mirror image. `frozenFalls()`: ice cataracts |
| [spring-air.js](../src/realms/spring-air.js) | `pools()`: hot springs, their fall and their steam |
| [skysea.js](../src/scenery/skysea.js) | Waterfalls from the edges of floating islands |
| [deep.js](../src/scenery/deep.js) | Everything under water |
| [throne.js](../src/scenes/throne.js) | A polished jade floor whose reflection is calculated |
| [road-shores.js](../src/adventure/road-shores.js) | The water along the High Road |

## What the eye looks for

Before any code, look at real water for a minute. You will notice five things, and they are the five steps of every water shader in this repository.

```mermaid
flowchart LR
  A[Slope of the ripples] --> B[Colour from the depth]
  B --> C[Mirror by angle]
  C --> D[Sparks of the sun]
  D --> E[Foam at the edge]
```

1. **Ripples.** You do not see their height. You see that light bounces off them in different directions.
2. **Depth.** Over sand the water is clear, then green, then blue. Water swallows red light first and blue light last.
3. **Mirror.** Near your feet you see the bottom. Far away you see the sky and the other shore.
4. **Glitter.** The sun is not one spot on the water. It is a road of small sparks, one for each ripple that is tilted the right way.
5. **Edge.** Where the water ends there is wet ground and a thin, broken line of foam.

If one of the five is missing, people say "it looks like plastic" and cannot say why.

## Build a small lake yourself

You need four small files. The first one is a stage: a renderer, a camera, one clock and one noise picture. The next two chapters use the same stage, so keep it.

The page. It loads three.js from the web, so there is nothing to install:

<!-- code: example -->
```html
<!doctype html>
<body>
<script type="importmap">
{"imports": {"three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js"}}
</script>
<script type="module" src="lake-page.js"></script>
```

Put all files in one folder and start any small web server there, for example `npx serve`. Opening the file with a double click does not work, because browsers do not load modules from the disk.

The stage. **Noise** here means a picture of soft random hills. It repeats without a seam, so you can lay it over a whole land. The function adds up four sizes of hills: large ones, and smaller ones with less and less weight.

<!-- code: example -->
```js
// stage.js: a small stage for all examples of these chapters
import * as THREE from 'three'

export const renderer = new THREE.WebGLRenderer({antialias: true})
export const scene = new THREE.Scene()
export const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500)
export const clock = {value: 0}          // one time, shared by every shader
const jobs = []
export const everyFrame = job => jobs.push(job)

document.body.style.margin = 0
document.body.append(renderer.domElement)

// Soft random hills in one repeating picture. Four sizes of hills are added up.
export function makeNoise(size = 256) {
  const data = new Uint8Array(size * size * 4)
  const ease = t => t * t * (3 - 2 * t)
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sum = new Float32Array(size * size)
  for (const [cells, weight] of [[16, .5], [32, .27], [64, .15], [128, .08]]) {
    const grid = Float32Array.from({length: cells * cells}, random)
    const at = (x, y) => grid[(x % cells) + (y % cells) * cells]
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const x = i * cells / size, y = j * cells / size
      const a = Math.floor(x), b = Math.floor(y), u = ease(x - a), v = ease(y - b)
      const top = at(a, b) * (1 - u) + at(a + 1, b) * u
      const low = at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u
      sum[i + j * size] += weight * (top * (1 - v) + low * v)
    }
  }
  sum.forEach((value, i) => data.fill(value * 255, i * 4, i * 4 + 4))
  const map = new THREE.DataTexture(data, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

export function start() {
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  resize()
  renderer.setAnimationLoop(ms => {
    clock.value = ms / 1000
    for (const job of jobs) job(clock.value)
    renderer.render(scene, camera)
  })
}
```

Now the lake. The numbers in the comments are the five steps from above:

<!-- code: example -->
```js
// lake.js: one flat sheet that looks like water
import * as THREE from 'three'

export function makeLake({noise, clock, ground, size = 80, deepest = 3}) {
  // Ask the land once how deep the water is, and keep the answer as a picture.
  const cells = 128, depth = new Uint8Array(cells * cells)
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const x = ((i + .5) / cells - .5) * size, z = ((j + .5) / cells - .5) * size
    depth[i + j * cells] = 255 * Math.min(1, Math.max(0, -ground(x, z) / deepest))
  }
  const depthMap = new THREE.DataTexture(depth, cells, cells, THREE.RedFormat)
  depthMap.minFilter = depthMap.magFilter = THREE.LinearFilter
  depthMap.needsUpdate = true

  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: clock, noise: {value: noise}, depthMap: {value: depthMap},
      sun: {value: new THREE.Vector3(-.5, .35, -1).normalize()}
    },
    vertexShader: `
      varying vec3 at;
      uniform float time;
      void main() {
        at = position;
        at.y += .04 * sin(at.x * .5 + at.z * .3 - time * 1.2);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
      }`,
    fragmentShader: `
      varying vec3 at;
      uniform sampler2D noise, depthMap;
      uniform float time;
      uniform vec3 sun;

      // How steep the noise is here: that is the slope of a small wave.
      vec2 slopeAt(vec2 p) {
        const float e = .004;
        float h = texture2D(noise, p).r;
        return vec2(h - texture2D(noise, p + vec2(e, 0.)).r,
                    h - texture2D(noise, p + vec2(0., e)).r);
      }
      vec3 skyColour(vec3 d) {
        return mix(vec3(.72, .84, .95), vec3(.1, .32, .68), smoothstep(0., .6, d.y));
      }
      void main() {
        vec3 toEye = normalize(cameraPosition - at);

        // 1. Two sheets of ripples slide over each other in different directions.
        vec2 slope = slopeAt(at.xz * .031 + time * vec2(.006, .004))
                   + slopeAt(at.zx * .073 - time * vec2(.007, .003));
        vec3 normal = normalize(vec3(slope.x * 1.6, 1., slope.y * 1.6));

        // 2. Depth decides the colour: sand, then green, then blue.
        float depth = texture2D(depthMap, at.xz / ${size.toFixed(1)} + .5).r * ${deepest.toFixed(1)};
        float grain = texture2D(noise, at.xz * .11 + normal.xz * .1).r;
        vec3 sand = vec3(.62, .52, .34) * (.7 + .6 * grain);
        vec3 water = mix(vec3(.06, .42, .4), vec3(.01, .1, .22), smoothstep(.3, 2.6, depth));
        vec3 colour = mix(water, sand, exp(-2.2 * depth));

        // 3. Fresnel: from above you look in, from the side you see the sky.
        float glance = 1. - max(dot(toEye, normal), 0.);
        float mirror = .02 + .98 * pow(glance, 5.);
        vec3 bounce = reflect(-toEye, normal);
        colour = mix(colour, skyColour(bounce), mirror);

        // 4. The sun breaks into sparks on the slopes that face it.
        colour += vec3(1., .85, .6) * 2. * pow(max(dot(bounce, sun), 0.), 500.);

        // 5. Foam where the water is almost gone, torn by the noise.
        float reach = .22 + .1 * sin(time * 1.3 + grain * 9.);
        float foam = (1. - smoothstep(0., reach, depth)) * smoothstep(.35, .6, grain);
        colour = mix(colour, vec3(.9, .97, 1.), foam * .8);

        gl_FragColor = vec4(colour, 1.);
        #include <colorspace_fragment>
      }`
  })
  const sheet = new THREE.PlaneGeometry(size, size, 80, 80).rotateX(-Math.PI / 2)
  return new THREE.Mesh(sheet, material)
}
```

And a bowl of land to put it in. The important line is the last but three: the lake receives the same `ground` function that shaped the land.

<!-- code: example -->
```js
// lake-page.js: a bowl of land with the lake in it
import * as THREE from 'three'
import {scene, camera, clock, makeNoise, start} from './stage.js'
import {makeLake} from './lake.js'

const ground = (x, z) => {
  const rim = (Math.hypot(x, z) - 15) * .22 + .6 * Math.sin(x * .35) * Math.cos(z * .3)
  return Math.min(4, Math.max(-3, rim))
}
const land = new THREE.PlaneGeometry(80, 80, 160, 160).rotateX(-Math.PI / 2)
const points = land.attributes.position
for (let i = 0; i < points.count; i++) points.setY(i, ground(points.getX(i), points.getZ(i)))
land.computeVertexNormals()
scene.add(new THREE.Mesh(land, new THREE.MeshLambertMaterial({color: 0x9c8f5a})))

const sun = new THREE.DirectionalLight(0xffe2b8, 2.5)
sun.position.set(-5, 6, -10)
scene.add(sun, new THREE.HemisphereLight(0xbfdcff, 0x6a6048, 1.4))
scene.background = new THREE.Color(0xc4dcf0)

scene.add(makeLake({noise: makeNoise(), clock, ground}))
camera.position.set(4, 3.2, 17)
camera.lookAt(-2, 0, 0)
start()
```

![The small lake from the example: sand and foam at the bank, green shallows, blue depth and a road of sun sparks](images/air-example-lake.jpg)

That is less than 200 lines, and it already has all five steps. The rest of this chapter is about doing each step better.

> `clock` is one object with one number in it, and every shader holds the same object. The stage changes the number once per picture, and all water, clouds and fires move on. Chapter [12](12-fire-lanterns-and-floating-things.md) says more about this.

## Ripples: a picture of slopes

The example reads the noise three times to find out how steep it is. The game does that work once, before the first picture, in `rippleTile()`. It adds up 36 sine waves with different directions and saves the result in a small picture of 256 by 256 points:

<!-- code: src/scenery/water-optics.js -->
```js
for(let k=0;k<36;k++){
  const a=(roll()-.5)*1.42+(k%4===0?1.15:0)
  const freq=5+k*.89,dx=Math.round(freq*Math.sin(a)),dy=Math.round(freq*Math.cos(a))
  const step=roll()*255|0,scale=6/freq
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)heights[j*n+i]+=scale*lut[(step+dx*i+dy*j)&255]
}
```

The trick is `Math.round`. Each wave has to fit into the picture a whole number of times, in both directions. Then the right edge continues at the left edge, and the picture can repeat forever without a seam. `scale=6/freq` makes short waves lower than long ones, as in nature.

Then four different things are packed into the four colour channels:

<!-- code: src/scenery/water-optics.js -->
```js
const gap=Math.sqrt(second)-Math.sqrt(first)
values[4*k]=byte(128+64*sx)
values[4*k+1]=byte(128+47*sy)
values[4*k+2]=byte(128+19*heights[k])
values[4*k+3]=byte(196*Math.exp(-gap*gap*211)+59*Math.exp(-gap*gap*23))
```

| Channel | Holds | Used for |
| --- | --- | --- |
| Red | Slope from left to right | Direction of the surface |
| Green | Slope from front to back | Direction of the surface |
| Blue | Height | Crests, sparks, tide |
| Alpha | A web of bright lines | Light on the sea floor, froth |

So one look into the picture answers four questions. There is a second gain. The graphics card keeps smaller copies of every picture for far surfaces, called **mipmaps**. In those copies the slopes are averaged, so distant water becomes calm by itself and does not flicker.

One layer of ripples would show its repetition at once. The shader lays three over each other, with different sizes, angles and speeds:

<!-- code: src/scenery/water-optics.js -->
```glsl
// Separate the capillary ripples from the slower, wind-driven trains.
vec4 waveField(vec2 p,float t){
  mat2 rot=mat2(.8,-.6,.6,.8);
  vec4 a=texture2D(waves,p*.013+vec2(.003,-.017)*t);
  vec4 b=texture2D(waves,rot*p*.033+vec2(-.012,-.024)*t);
  vec2 slope=(a.xy-.5)*.68+((b.xy-.5)*rot)*.42;
  if(detail>.25){
    vec4 c=texture2D(waves,(p*rot)*.092+vec2(.003,.037)*t);
    slope+=rot*(c.xy-.5)*.253;
  }
  return vec4(slope,.61*a.z+.39*b.z,b.w);
}
```

Look at the sizes: `.013`, `.033` and `.092`. None is a simple multiple of another, so the pattern never lines up with itself. The matrix `rot` turns the second layer. The third layer, the finest, is skipped when the player has chosen the fastest picture setting.

The sheet also really moves, but very little. In the lake two long waves of 5.3 and 2.7 centimetres lift the points of the sheet:

<!-- code: src/scenery/lake.js -->
```glsl
pos.y=.053*sin(dot(pos.xz,vec2(.21,.46))-time*1.23)+.027*sin(dot(pos.xz,vec2(-.51,.28))-time*.91);
```

This movement matters at the edge. The water line creeps up and down the sand. In the Veil the lily pads use the very same formula, so they ride on the water and never sink into it (`swell` in [veil.js](../src/scenes/veil.js)).

### Calm the distance

This is the most useful correction in the whole file:

<!-- code: src/scenery/lake.js -->
```glsl
// Ripples crowd together with distance. Lower them there, or the far
// shore breaks into scribbles instead of lying in long soft bands.
float calm=mix(.6,.27,smoothstep(14.,150.,rangeToEye));
vec3 n=normalize(vec3(.215*calm*wave.x-swell.x*.7,1.,.258*calm*wave.y-swell.y*.7)*vec3(shelter,1.,shelter));
```

Far away, hundreds of ripples fall into one row of pixels. If they stay as steep as near your feet, the mirrored shore breaks into scribbles. So the ripples are lowered from 60 % to 27 % between 14 and 150 metres. Near the bank they are lowered too (`shelter`), because small waves lose their force there.

### Numbers that matter

| Number | Where | Smaller | Larger |
| --- | --- | --- | --- |
| `.215` and `.258` | Lake, slope strength | Glass | Rough, dark, restless |
| `.013 .033 .092` | `waveField` | Broad waves | Fine ripples that soon look like noise |
| `.27` | Lake, far ripples | Long clean reflections | Scribbles on the far side |
| `.003 … .037` | `waveField`, speed | Oil | Boiling water |

## Depth and shore from the ground function

Every land in this repository has one function `ground(x, z)` that says how high the land is at a place. [Chapter 4](04-ground-and-paths.md) explains it. For water this is a gift: depth is only water level minus ground.

But a shader cannot call a JavaScript function. So `bathymetry()` asks once for every point of a map and writes the answers into a picture with two channels: metres to the nearest shore, and depth. The lake uses 768 by 768 points for 448 metres, so one point is about 60 centimetres.

Rocks, piers and boat landings stand in the water too, and the ground function knows nothing about them. For these the code takes the real triangles, cuts them at the height of the water, and marks the cut as shore. After that it has to turn "here is a shore" into "how far is the shore from here". This takes only two walks over the map:

<!-- code: src/scenery/water-optics.js -->
```js
for(const d of [1,-1])for(let j=d>0?1:h-2;j>=0&&j<h;j+=d){
  for(let x=d>0?1:w-2;x>0&&x<w-1;x+=d){
    const i=x+j*w,k=i-d*w
    shore[i]=Math.min(shore[i],shore[i-d]+dx,shore[k]+dz,shore[k-1]+diag,shore[k+1]+diag)
  }
}
```

Each point looks at the neighbours that were already visited and asks: is it shorter to go through you? First from top left to bottom right, then back. This is known as a **distance transform**. All of it happens once, while the land loads.

In the shader, the ground under the water is then coloured by how much water the light had to cross:

<!-- code: src/scenery/lake.js -->
```glsl
float offshore=smoothstep(3.,30.,bed.x+9.*(band-.5));
vec3 c=mix(vec3(.105,.49,.425),vec3(.014,.252,.352),smoothstep(.4,2.7,d));
c=mix(c,vec3(.007,.108,.226),offshore*(.68+.32*smoothstep(.35,.7,band)));
c=mix(c,sediment*mix(vec3(.62,.7,.66),vec3(1.),smoothstep(.02,.5,d)),exp(-1.55*d)*.92);
```

- The second line goes from clear green to dark blue within 2.7 metres.
- `offshore` in the first and third line makes the middle of the lake quiet and deep, whatever the map says about depth.
- The last line brings back the sand. `exp(-1.55*d)` is the physical part: each metre lets only a fixed share of the light through. At half a metre you see 42 % of the sand, at two metres 4 %.

The sand is not read straight below. The line of sight bends when it enters water (`refract` with the value `.751`, close to the true 0.75), so the bottom seems to swim under the ripples.

## The mirror rule

This is the Fresnel function, complete:

<!-- code: src/scenery/water-optics.js -->
```glsl
float fresnelWater(vec3 v,vec3 n){
  float f=1.-clamp(dot(v,n),0.,1.);
  return .021+.979*f*f*f*f*f;
}
```

`dot(v,n)` is 1 when you look straight down and 0 when you look along the surface. Straight down, 2 % of the light is mirrored. At a flat angle it is all of it. The fifth power keeps the mirror small for a long time and lets it rise quickly at the end.

Then the two pictures are mixed. In the lake the line is `c=mix(c,refl,.07+.8*f)`. True water would be `mix(c,refl,f)`. The game adds a little mirror everywhere, so the palace is visible even when you stand close, and it stops at 87 %, so that far water keeps some of its own colour. This is a painter's choice.

## Five ways to make a reflection

A mirror needs a second picture of the world, and drawing the world twice costs up to twice the time. Here is what the game does instead.

| Way | Used by | Extra cost in each picture | Weak point |
| --- | --- | --- | --- |
| Only the sky colour | High Road water, your example | None | No shore, no castle |
| Room picture, taken once | Lake Aster, the Veil, hot springs | None. Six small pictures while loading | Nothing that moves is in it |
| Live mirror, chosen objects only | The open sea | One small picture of bridge and train | You must choose what may appear |
| Live mirror, far shore only | Black ice | One small picture of the backdrop | Near things are missing |
| Calculated from measures | Jade floor | Some arithmetic per point | Works only for rooms you can describe in numbers |

### A room picture that is taken once

A **cube camera** takes six pictures from one point: front, back, left, right, up and down. The shader can then ask "what is in this direction?". Lake Aster does it once, with 512 points per side:

<!-- code: src/scenery/lake.js -->
```js
const probe=new T.WebGLCubeRenderTarget(mobile?320:512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const camera=new T.CubeCamera(.4,1300,probe)
camera.position.set(0,1,-64)
camera.update(renderer,scene)
```

There is a catch. The pictures were taken from one place, but you stand somewhere else. Without a correction the palace would slide along with you. So the shader guesses how far the mirrored ray travels until it reaches the far shore, and asks for the direction from the camera's place to that spot:

<!-- code: src/scenery/lake.js -->
```glsl
vec3 r=reflect(-v,n);
float travel=mix(165.,clamp((-215.-p.y)/min(-.02,r.z),18.,310.),smoothstep(.17,.79,-r.z));
vec3 corrected=pos-vec3(0.,1.,-64.)+r*travel;
vec3 refl=textureCube(probe,corrected,.8).rgb;
```

The far shore lies near z = −215, so this is a very simple guess, and it is enough. The last number in `textureCube(probe,corrected,.8)` asks for a slightly blurred copy. Mirrors in water are never sharp.

### A live mirror

The open sea has a train that crosses a bridge. It must move in the water too. The idea: put a second camera as deep under the water as the real one is above it, looking up as much as the real one looks down. What it sees is the reflection.

Here is the whole technique in small:

<!-- code: example -->
```js
// mirror.js: the world once more, seen from below the water
import * as THREE from 'three'

export function makeMirror(renderer, scene, water, size = 512) {
  const picture = new THREE.WebGLRenderTarget(size, size)
  const eye = new THREE.PerspectiveCamera()
  const toPicture = new THREE.Matrix4()
  const ahead = new THREE.Vector3()
  const aboveWater = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)]
  function update(camera) {
    // Same place, but as deep below the water (y = 0) as the camera is above it.
    eye.position.copy(camera.position)
    eye.position.y *= -1
    camera.getWorldDirection(ahead)
    ahead.y *= -1
    eye.up.set(0, -1, 0)
    eye.lookAt(ahead.add(eye.position))
    eye.fov = camera.fov
    eye.aspect = camera.aspect
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    // This turns a place in the world into a place in the mirror picture.
    toPicture.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)

    water.visible = false                // the water must not see itself
    renderer.clippingPlanes = aboveWater // and nothing under it may stand in the way
    renderer.setRenderTarget(picture)
    renderer.render(scene, eye)
    renderer.setRenderTarget(null)
    renderer.clippingPlanes = []
    water.visible = true
  }
  return {update, uniforms: {mirrorImage: {value: picture.texture}, toPicture: {value: toPicture}}}
}
```

To use it, give the two uniforms to the lake, declare them in the shader and replace step 3:

<!-- code: example -->
```js
import {renderer, scene, camera, everyFrame} from './stage.js'
import {makeMirror} from './mirror.js'

export function addMirror(lake) {
  const mirror = makeMirror(renderer, scene, lake)
  Object.assign(lake.material.uniforms, mirror.uniforms)
  lake.material.fragmentShader = lake.material.fragmentShader
    .replace('uniform vec3 sun;', `uniform vec3 sun;
      uniform sampler2D mirrorImage;
      uniform mat4 toPicture;`)
    .replace('colour = mix(colour, skyColour(bounce), mirror);', `
      vec4 spot = toPicture * vec4(at, 1.);
      vec2 uv = spot.xy / spot.w * .5 + .5;
      vec3 seen = texture2D(mirrorImage, uv + normal.xz * .06).rgb;
      colour = mix(colour, seen, .1 + .9 * mirror);`)
  everyFrame(() => mirror.update(camera))
}
```

The number `.06` pushes the mirrored picture around by the slope of the ripples. That is all it takes to turn a glass mirror into water.

![A stone pier in the turquoise sea: its arches are mirrored in soft pieces, foam lies around the foot](images/air-sea-pier.jpg)

The real one in `ocean()` is the same idea, with three savings:

1. **It draws only what matters.** The bridge, the train, the great ray and the lights are on their own layer, and the mirror camera sees only this layer. Grass and flowers on the cliff never enter it.
2. **It is small.** 752 points wide at best and 336 on a phone in the fastest setting. The ripples hide the difference.
3. **It rests.** If the camera has not moved, the old picture is used again for a moment:

<!-- code: src/scenery/daylight.js -->
```js
// Reuse a stationary view between updates. Keep the previous projection
// together with that image so a skipped update cannot slide the arches.
const now=clock.value
if(now>=rendered&&now-rendered<(tier===0?1/25:mobile?1/34:1/61)&&
   camera.position.distanceToSquared(eye)<.025&&Math.abs(view.dot(camera.quaternion))>.99994)return
rendered=now;eye.copy(camera.position);view.copy(camera.quaternion)
```

The comment names a mistake that is easy to make. If you skip the picture but update the matrix, the arches slide over the water. Picture and matrix belong together.

The water then finds its place in the picture and pushes it with the ripples. The push is smaller from left to right (`.031`) than up and down (`.098`), because mirrored things in real water stretch toward you:

<!-- code: src/scenery/daylight.js -->
```glsl
vec4 projected=mirrorView*vec4(surface,1.);
vec2 st=.5+.5*projected.xy/max(.01,projected.w);
vec2 ripple=vec2(.031,.098)*slope*(1.-.58*smoothstep(85.,353.,depth));
vec4 reflected=texture2D(mirrorImage,st+ripple);
```

### A mirror calculated from measures

The jade hall has a floor so polished that you see pillars, lanterns and the round window in it. Nothing is drawn twice, and there is no second camera. The hall is a box with known walls, so the shader can work out where a ray from the floor ends. Here is that idea for an empty room:

<!-- code: example -->
```glsl
// A room 12 metres wide, 5 high and 20 long, worked out instead of drawn.
// p is a point on the floor, d the direction the light bounces to.
vec3 roomColour(vec3 p, vec3 d) {
  vec3 wall = vec3(d.x < 0. ? -6. : 6., 5., d.z < 0. ? -10. : 10.);
  vec3 way = (wall - p) / d;                    // metres to the side, the roof, the end
  float t = min(way.x, min(way.y, way.z));      // the nearest one is what you see
  vec3 hit = p + d * t;
  if (t == way.y) return vec3(.05, .06, .12);   // the dark ceiling
  if (t == way.z) return mix(vec3(.9, .8, .5), vec3(.1, .2, .3),
                             smoothstep(1.5, 1.6, length(hit.xy - vec2(0., 2.5))));  // a round window
  return mix(vec3(.5, .08, .05), vec3(.1, .4, .5), step(.5, fract(hit.z / 4.)));     // pillars and gaps
}
```

To use it, take the direction from your eye to a point on the floor, turn it around with `reflect(look, vec3(0., 1., 0.))`, and add `roomColour(point, direction)` to the floor colour.

![A hall with red pillars and rows of lanterns. All of it is mirrored in a polished green floor](images/air-jade.jpg)

The real function `mirror` in `throne.js` also knows ten round pillars, a shell, a pearl and the garlands of lanterns. The floor uses it like this:

<!-- code: src/scenes/throne.js -->
```glsl
vec3 look=normalize(seaP-cameraPosition),d=reflect(look,vec3(0.,1.,0.));
d.xz+=(vec2(b,texture2D(seaGrit,seaP.zx*.33+.1).r)-.5)*.035+(vec2(c)-.5)*.005;d.y=max(.004,d.y);d=normalize(d);
float f=.14+.72*pow(max(0.,1.-max(0.,-look.y)),2.4),rough=.22+.5*plan.g+.35*plan.r;
totalEmissiveRadiance+=mirror(vec3(seaP.x,${Y.toFixed(1)},seaP.z),d,rough)*f*(1.-.4*rough);
```

Three details make it stone and not glass:

- The direction is bent a little by noise (`.035`), as if the slabs were not quite even.
- `rough` is larger in the joints, so they mirror less sharply.
- Inside `mirror`, all edges get softer the farther the ray has travelled. In a real polished floor, the foot of a pillar is sharp and its top is blurred.

## The open sea

![A stone railway bridge curves over a turquoise sea. White foam lies around every pier, and pale lines of light cover the shallows](images/air-sea.jpg)

The sea of the Cobalt Line uses the same parts as the lake, but its colours are bolder. Three layers decide the blue:

<!-- code: src/scenery/daylight.js -->
```glsl
vec3 lagoon=mix(vec3(.009,.303,.457),vec3(.022,.765,.617),shelf);
vec3 col=mix(vec3(.004,.106,.363),lagoon,shallow);
col=mix(col,vec3(.012,.291,.302),smoothstep(.534,.67,reef)*shallow*.77);
```

`shelf` and `shallow` come from the noise picture, stretched so far that one copy covers more than 600 metres. So bright shallows and dark reefs change slowly along the coast. That is why the water looks rich even where nothing happens.

On the sand lies the **caustic** web: the bright lines that waves throw on the ground of a pool. It is the fourth channel of the ripple picture, read at the place where the bent line of sight meets the bottom, and multiplied by `shallow`, so there are no lines over deep water.

Whitecaps, the small white crests, appear only where three things come together: high wave, coarse noise and the web. If you use only the height, you get a regular pattern of white dots.

The horizon has its own rule. From 418 to 1100 metres the sea turns into the colour of the haze. Without this, the edge of the world is a hard line. [Chapter 11](11-skies-clouds-and-weather.md) has more about far edges.

One sheet covers 6.9 kilometres. Its points are not spread evenly: `surfaceGrid()` bends the grid so that they are close together near the middle and far apart outside. You get fine waves where you stand, without paying for the horizon.

## Foam that is not a stripe

The first idea for foam is always "white where the depth is small". It gives a white line of the same width everywhere, like the edge of a map. Here is what the game does:

<!-- code: src/scenery/water-optics.js -->
```glsl
float foamCover(float bank,vec4 wave,float grit,float scale,float t){
  // A thin lace that thickens and tears with each small wave, with one older
  // line left behind it. It never closes into a solid band around the shore.
  float u=bank/scale;
  float tide=.46+.25*sin(t*1.46+wave.z*7.+grit*5.)+.7*(grit-.5)+.6*(wave.z-.5);
  float rim=smoothstep(-.16,.12,u)*(1.-smoothstep(.02,.82,u-tide));
  float froth=smoothstep(.3,.8,wave.w*.8+.62*grit+.3*wave.z);
  float gap=smoothstep(.3,.62,grit+.35*wave.z);
  float backwash=1.-smoothstep(.02,.3,abs(u-1.3-.8*tide));
  return clamp(rim*(.13+.77*froth)*(.4+.6*gap)+.3*backwash*froth*gap,0.,1.);
}
```

Read it from the top:

- `bank` is the distance to the shore in metres. `scale` is the width of the foam: 0.86 in the lake, 1.93 at sea, 0.338 in the hot spring.
- `tide` moves the edge in and out. The wave height and the noise are inside the sine, so each piece of the shore has its own rhythm.
- `froth` and `gap` tear holes. No hole, no foam. A closed white area looks like paint.
- `backwash` is a second, thinner line farther out: the foam that the last wave left behind.

Around the 74 nearest feet of the viaduct lies another layer, `lace()` in `rail.js`. These are flat cards just above the sea, all in one draw. The shader knows the pointed shape of a pier's foot and calculates the distance to it. The same cards make the wakes behind the boats. Where the swell meets rock, `spray()` lets soft white bursts rise and fall back.

The stone answers as well. In `sealine.js` the piers are dark and wet just above the sea, with weed and barnacles, then bleached. This belt costs a few lines in the stone's shader, and it is what makes the bridge stand *in* the water.

## Sun glitter

<!-- code: src/scenery/water-optics.js -->
```glsl
vec3 glimmer(vec3 refl,vec3 sun,float wave,float roughness){
  float k=clamp(dot(refl,sun),0.,1.);
  float tight=exp2(-(1.-k)*roughness*1010.);
  float soft=exp2(-(1.-k)*roughness*54.);
  return vec3(1.,.906,.704)*(soft*.198+tight*(.68+3.36*smoothstep(.48,.71,wave)));
}
```

`k` says how well the mirrored line of sight hits the sun. There are two answers: a very tight one that gives single sparks, and a soft one that gives the warm road around them. The sparks are about six times stronger on wave crests, so they jump from crest to crest instead of glowing everywhere.

The spark values go far above 1. They are supposed to. The bright parts of the picture later get a glow around them, see [chapter 7](07-the-final-picture.md).

## Black ice

![Black ice with white cracks. The lit palace and the green northern lights are mirrored in it](images/air-ice.jpg)

Ice is water that does not move, and that makes it harder. Ripples hide mistakes, and here there are none. What makes ice look like ice is that you see *into* it. The shader draws cracks in more than one depth:

<!-- code: src/realms/frost.js -->
```glsl
// Buried layers slide against the surface as the eye moves.
vec2 sink=v.xz/max(v.y,.16);
vec4 a=texture2D(plates,q*.0121),b=texture2D(plates,(q-sink*.55)*.0121),c=texture2D(plates,mat2(.8,.6,-.6,.8)*q*.0173+.37);
```

`sink` is the direction of your eye, laid flat. The lower layer of cracks is read a little farther along that direction. When you walk, the lower cracks slide against the upper ones. The brain reads this as thickness, although the sheet is as flat as paper. This trick is called **parallax**.

The mirror is a live one, but it draws only the far backdrop: mountains, falls, palace and sky. And it does it rarely:

<!-- code: src/realms/frost.js -->
```js
return (t,camera)=>{
  if(!renderer)return
  camera.updateMatrixWorld()
  if(saved.equals(camera.matrixWorld)&&lastFov===camera.projectionMatrix.elements[0]&&t-timestamp<.17)return
  timestamp=t;lastFov=camera.projectionMatrix.elements[0];saved.copy(camera.matrixWorld)
```

If you stand still, the ice gets a new mirror about six times per second, just enough for the moving northern lights. The picture is also taken with a slightly wider view (`.92`), so that the bending at the edges never reaches a border.

The snow is part of the same shader. It lies in tongues behind the cracks and along the shores, because the depth map also tells the ice where land is.

The frozen falls at the sides are different. They are real shapes: `frozenFalls()` builds flutes and folds from noise and hangs icicles under them. Ice that you can walk up to needs real edges against the sky.

## Hot springs

![A milky green pool under pink cherry trees, a small fall, white steam, and petals drifting on the water](images/air-spring-pool.jpg)

The pools of Hanamori use the lake's parts with other values: milky green, gentle ripples, almost no swell. Four things make them warm.

**Rings around the fall.** Water that is hit sends out circles. One line does it: a sine of the distance minus time, which fades quickly.

<!-- code: src/realms/spring-air.js -->
```glsl
vec2 away=uv-vec2(-45.,34.);
float r=length(away);
float hot=1.-smoothstep(4.,13.,length(uv-vec2(-43.,34.)));
float wake=sin(7.3*r-4.9*t)*exp(-.43*r)*flow;
```

**A warm spot.** `hot` makes the water paler near the source.

**Petals that gather.** They are not objects. The shader divides the pool into small cells and draws a petal into some of them. Slow noise decides where they crowd, so they form rafts and lie along the banks, as they do on real ponds.

**Steam.** Nine soft points rise from every source. Each one grows, turns with its own noise and fades in and out with half a sine:

<!-- code: src/realms/spring-air.js -->
```glsl
float u=fract(seed+drift.y*t),s=drift.z;
vec3 p=position+vec3(u*s*(.26+.29*cos(seed*58.+u*7.)),s*u*.91,s*u*.13*sin(seed*52.+u*3.));
vec4 mv=modelViewMatrix*vec4(p,1.);
gl_Position=projectionMatrix*mv;
gl_PointSize=min(358.,pixels*s*(.41+u*.84)/max(.59,-mv.z));
opacity=.268*sin(3.14159*u)*smoothstep(.46,4.,-mv.z);
```

The last line has two parts. `sin(3.14159*u)` is zero at birth and at the end, so no puff ever pops in or out. The `smoothstep` makes a puff transparent when it is closer than four metres to your eye. Without it, steam in front of the camera would fill the whole picture and cost a lot.

## Falling water

![A floating island with three white falls that dissolve into mist before they reach the clouds](images/air-falls.jpg)

The falls of Skysea are bent sheets. Their shape comes from one school formula: things that fall go faster and faster, so the way down grows with the square of time.

<!-- code: src/scenery/skysea.js -->
```glsl
float age=stream.z*stream.y-clock;
float x=stream.x;
vec2 p=vec2(x*.84+.015*sin(age*5.+stream.w),age*.074+stream.w);
float ribbon=texture2D(tex,p).r;
float spray=texture2D(tex,p*vec2(.7,2.55)).r;
float fog=1.-exp(-distanceToEye*distanceToEye*.000007);
float foam=smoothstep(.37,.64,ribbon+.19*spray+max(0.,stream.y-.5)*.29);
```

`age` is the heart of it. It is "how long has this water been falling" minus the clock. The noise is read along `age` and not along the height. So the pattern starts slowly at the edge and stretches on the way down, exactly like the water.

Toward the end the sheet becomes transparent, and the last part is torn by noise. Below it hang five cards of soft mist per island. A waterfall that ends in a clean edge looks like a curtain.

The small fall in the hot spring is even simpler. Nine narrow ribbons follow `7.65-4.91*u*u`. The number 4.91 is half of 9.81, the pull of the earth in metres per second squared. If you use true numbers for falling, the size of the scene reads right without any further work.

## Under the sea

![Under water: slanting rays of light, a great ray above a pale reef, and the far distance lost in blue](images/air-deep-light.jpg)

In the Blue Deep there is no sheet of water in front of you. There are five effects that together say "under water".

**1. Water takes the colours away, red first.** This is the most important line of the land. It runs in the material of the ground, plants and stones:

<!-- code: src/scenery/deep.js -->
```glsl
vec3 pass=exp(-vec3(.0125,.0042,.0022)*far);
pass*=mix(vec3(.25,.42,.55),vec3(1.),smoothstep(-34.,2.,seaP.y));
gl_FragColor.rgb=mix(vec3(.002,.095,.17),gl_FragColor.rgb,pass);
```

The three numbers are red, green and blue: how much of each is lost per metre. At 100 metres, red has 29 % left, green 66 %, blue 80 %. Normal fog mixes everything toward one colour at the same speed. This one first turns things teal and only then hides them.

**2. A bright ceiling.** `surface()` draws the underside of the sea on a dome. Light from above can reach your eye only inside a round window, because water mirrors everything that hits it too flat. This is known as Snell's window. In the code it is one `smoothstep(.609,.737,…)` on the angle: daylight inside, deep blue outside.

**3. Lines of light on the sand.** The caustic web again, twice, sliding over itself. It is laid only on faces that look up and are lit, and it fades with distance. The two webs are added and also multiplied (`.34*a+.22*b+1.1*a*b`). The multiplied part flares where two lines cross, and that is what makes it dance.

**4. Rays.** `shafts()` stands 48 long, soft cards in the water, all along the direction of the sun. Each card turns around its own length toward you, so you never see its thin side:

<!-- code: src/scenery/deep.js -->
```glsl
vec3 axis=vec3(-74.,122.,-51.);
vec3 right=normalize(cross(axis,cameraPosition-position));
vec3 p=position+axis*uv.y+uv.x*color.x*right*(1.22-.52*uv.y);
```

**5. Small things that rise or sink.** 48 vents give 33 bubbles each, and 4180 grains of plankton hang between them. All are one draw. A single number tells them apart: a positive speed is a bubble, a negative one is plankton. A bubble is a ring with a bright spot at the upper left. [Chapter 12](12-fire-lanterns-and-floating-things.md) shows how such swarms work.

## What it costs

Water often fills half the picture, so each line of its shader runs a million times and more. These choices keep it fast:

| Choice | Saves |
| --- | --- |
| All maps are made once while the land loads | Any work with the shore during play |
| Slopes, height and web in one picture | Three more reads per layer |
| `detail`: 1, 0.5 or 0 | The finest ripple layer in the fastest setting |
| Smaller maps on phones (512 instead of 768) | Memory and loading time |
| Room picture taken once | A second drawing of the world |
| Live mirror: own layer, small, rests when you stand still | Most of the second drawing |
| No sharing of light with other materials | Water has its own small shader and ignores the lamps |

The water also throws no shadows and receives none. In the sea, the shadow of the bridge is painted by its own flat shape just above the water (`shadowPainter()` in `sealine.js`), and the shadow of the great ray is calculated in the sea's shader from the ray's position.

## Try it

Start the explorer with `npm start` and reload the page after each change. [Chapter 1](01-start-here.md) shows how.

1. **Make a mirror.** In [lake.js](../src/scenery/lake.js), change `c=mix(c,refl,.07+.8*f);` to `c=mix(c,refl,1.);`. Open <http://localhost:4173/?land=aster>. The whole lake is now liquid metal. You see how much the angle rule was doing.
2. **Clear mountain water.** In the same file, change `exp(-1.55*d)` to `exp(-.4*d)`. The sand stays visible much farther out.
3. **A storm on the lake.** Change `.215*calm` and `.258*calm` to `.9*calm`. Look at the reflection of the palace. Then set the second number of `mix(.6,.27,` to `.6` as well and look at the far shore.
4. **Another sea.** In `ocean()` in [daylight.js](../src/scenery/daylight.js), change the second colour of `lagoon` from `vec3(.022,.765,.617)` to `vec3(.5,.35,.12)`. The holiday sea becomes a muddy river. Open `?land=rail`.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Water like blue plastic | One colour, no depth, no angle rule | Add depth colour and Fresnel first, ripples second |
| The pattern repeats like a carpet | One noise layer, or sizes that are multiples | Two or three layers, odd sizes, one of them turned |
| Far water flickers | Ripples smaller than a pixel | Mipmaps, and lower the slope with distance |
| A white stripe around every island | Foam from depth alone | Distance to shore, torn by noise, with gaps |
| The mirrored castle walks with you | Room picture read without correction | Guess the distance to the far shore, correct the ray |
| Arches slide when the mirror rests | New matrix with an old picture | Keep picture and matrix together |
| The mirror shows the ground under the water | The second camera stands below the land | Cut everything below the water away (`clippingPlanes`), or give the mirror its own layer |
| A hard line where water meets the bank | Bright water right up to the edge | Darken the last half metre like wet sand (`brim` in the lake) |
| The horizon is a sharp edge | The sheet simply ends | Mix toward the haze colour well before the end |
| Water covers the steam behind it | Draw order of transparent things | Water solid and first, steam later with `depthWrite: false` |

**Next:** [11. Skies, clouds and weather](11-skies-clouds-and-weather.md)
