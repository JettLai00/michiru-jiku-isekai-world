# 11. Skies, clouds and weather

The sky is the largest thing in almost every picture, and it sets the mood before you notice anything else. This chapter shows how a whole sky is painted inside a small ball, how clouds get light and shadow, how you can fly through some of them, and how snow and rain follow you without ever being everywhere.

![Sunset in Sunreach: a huge pale sun in a golden ring, a pink and yellow sky, and banks of cloud between red hills](images/air-sunset.jpg)

**In short**

- A sky here is not a picture file. It is one shader on a ball around the camera. It asks for each pixel: in which direction am I looking, and what is there?
- The ball only turns with the camera and never moves with it. So the sky is endlessly far away.
- Clouds get their shape from noise and their light from one simple question: is there more cloud toward the sun?
- There are three kinds of cloud: flat ones on the ball, cards that hang in the world, and real volumes that you can fly into.
- Snow, rain and petals exist only in a box around you. Whatever leaves the box on one side comes back on the other.
- Far mountains belong to the sky. They are mostly haze, with a little shape in it.

**Files**

| File | What it does |
| --- | --- |
| [horizon.js](../src/scenery/horizon.js) | The sky of Lake Aster, its painted clouds, mountains and hanging isles. Also the shared noise picture |
| [daylight.js](../src/scenery/daylight.js) | Blue sky and cloud banks for the Cobalt Line and Crown Vale |
| [celestial.js](../src/scenery/celestial.js) | Sunset of Sunreach and night of the Veil in one shader |
| [day.js](../src/real/day.js) | Clear morning over Skysea, and a sea of clouds with real depth |
| [night.js](../src/real/night.js) | The Milky Way over Starwatch, and mountains in moonlight |
| [starwatch.js](../src/scenery/starwatch.js) | Single stars, shooting stars, the moon over the camp |
| [volume.js](../src/real/volume.js) | A block of noise for clouds with depth |
| [sunreach.js](../src/scenes/sunreach.js) | The great sun, cloud walls around the land, floating isles |
| [veil.js](../src/scenes/veil.js) | A moon with seas and craters, mist in the hollows |
| [frost.js](../src/realms/frost.js) | Polar night with three curtains of northern lights, falling snow |
| [nest.js](../src/realms/nest.js) | A black sun over the crater |
| [castle.js](../src/realms/castle.js) | Storm clouds, rain and lightning |
| [weather.js](../src/adventure/weather.js) | Sky and small weather of the High Road, which crosses all climates |
| [winter.js](../src/realms/winter.js) | Clouds of frost for a dragon's breath |

## The idea

Stand outside and turn your head. The colour of the sky depends on two things only: how high you look, and how near to the sun. Everything else, clouds and stars and moon, is laid on top of that.

A shader is made for exactly this. For each pixel it gets a direction, a small arrow from your eye outward. From the arrow it works out a colour.

```mermaid
flowchart TB
  A[Direction of this pixel] --> B[Colour by height above the horizon]
  B --> C[Warm light near the sun, then the disc]
  C --> D[Stars, moon or northern lights]
  D --> E[Clouds in front of them]
  E --> F[Haze at the horizon]
```

The order is the order of distance. Stars are behind the moon, the moon is behind the clouds, and the haze is in front of all.

## Build a sky with clouds

This example uses the stage from [chapter 10](10-water.md#build-a-small-lake-yourself). Save it as `sky.js` next to `stage.js`:

<!-- code: example -->
```js
// sky.js: a ball around the camera with a whole sky painted on its inside
import * as THREE from 'three'

export function makeSky({noise, clock, sun}) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {time: clock, noise: {value: noise}, sun: {value: sun.clone().normalize()}},
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        // Only turn with the camera, never move with it. Then push it to the far end.
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform sampler2D noise;
      uniform float time;
      uniform vec3 sun;
      float cloudAt(vec2 p) {
        return texture2D(noise, p).r * .6 + texture2D(noise, p * 2.7).r * .28
             + texture2D(noise, p * 7.1).r * .12;
      }
      void main() {
        vec3 d = normalize(ray);
        float height = max(d.y, 0.);

        // 1. Pale at the horizon, deep overhead.
        vec3 sky = mix(vec3(.66, .82, .95), vec3(.05, .22, .6), 1. - exp(-height * 4.));

        // 2. The sun: a wide warm haze, a tight glow and a sharp disc.
        float toSun = max(dot(d, sun), 0.);
        sky += vec3(1., .7, .4) * (.25 * pow(toSun, 6.) + .4 * pow(toSun, 60.));
        sky += vec3(2.) * smoothstep(.9990, .9994, toSun);

        // 3. Clouds lie on a flat ceiling. Dividing by the height bends the
        //    ceiling down to the horizon.
        vec2 p = d.xz / (height + .12) * .06 + time * vec2(.0006, .0002);
        float here = cloudAt(p);
        float cover = smoothstep(.5, .62, here) * smoothstep(.03, .2, height);

        // 4. Look a small step toward the sun. More cloud there means shade here.
        float lit = smoothstep(-.04, .05, here - cloudAt(p + sun.xz * .012));
        vec3 cloud = mix(vec3(.55, .64, .78), vec3(1., .98, .94), lit);
        sky = mix(sky, cloud, cover);

        gl_FragColor = vec4(sky, 1.);
        #include <colorspace_fragment>
      }`
  })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), material)
  dome.frustumCulled = false
  dome.renderOrder = 100                 // last, so hidden sky costs nothing
  return dome
}
```

Use it like this:

<!-- code: example -->
```js
import * as THREE from 'three'
import {scene, camera, clock, makeNoise, start} from './stage.js'
import {makeSky} from './sky.js'

const sun = new THREE.Vector3(-.5, .4, -1)
scene.add(makeSky({noise: makeNoise(), clock, sun}))
camera.lookAt(-2, 1.6, -6)
start()
```

Two lines need an explanation, because almost every sky in this repository has them.

**The ball that you can never reach.** `mat3(viewMatrix)` keeps only the turning of the camera and drops its position. Then `gl_Position.z = gl_Position.w` puts every point at the farthest depth there is. A ball with a radius of 5 metres now looks like the end of the world, and no mountain can ever stand behind it.

**Most skies are drawn last.** `renderOrder = 100` seems odd for something that lies behind everything. But the graphics card can skip pixels where something nearer has already been drawn. In a forest the sky shader then runs only in the few gaps between the leaves.

### Clouds on a ceiling

This line turns a direction into a place on a flat ceiling:

```text
p = d.xz / (height + .12)
```

Near the horizon the height is small, so you divide by a small number, and `p` runs away quickly. That is what a real cloud layer does: overhead the clouds are large, and toward the horizon they get flatter and closer together. The `.12` prevents a division by zero. It also decides how low the ceiling seems to hang. The game uses values between `.06` and `.16`.

### Light on a flat cloud

Real clouds are bright where the sun reaches them and grey where other cloud is in the way. The cheapest version of this is one more look into the noise, a small step toward the sun. If there is more cloud over there, this spot is in shade.

Here is the same thing in the sky of Skysea:

<!-- code: src/real/day.js -->
```glsl
vec2 u=p*.05-vec2(time*.0005,0.);
float body=fbm(u),lit=body-fbm(u+sun.xz*.018),edge=fbm(u*5.3);
float cover=smoothstep(.555,.66,body+.12*(edge-.5))*smoothstep(.05,.2,h);
vec3 puff=mix(vec3(.43,.51,.65),vec3(1.24,1.16,1.03),smoothstep(-.05,.07,lit+.09*(edge-.5)));
puff+=vec3(1.1,.8,.45)*pow(m,14.)*(1.-cover*.6);
c=mix(c,puff,cover*.9);
```

- `body` is the cloud here. `body-fbm(u+sun.xz*.018)` is the difference to the cloud a step toward the sun.
- `edge` is finer noise. It frays the outline and also ruffles the light a little.
- `cover` begins at `.555` and is full at `.66`. A narrow range gives a firm edge, a wide one gives fog.
- The bright colour, `vec3(1.24,1.16,1.03)`, is above 1. White that is brighter than white gets a soft glow in the [final picture](07-the-final-picture.md).

`fbm` means: the same noise read several times, each time finer and weaker, and added up. The name comes from mathematics (fractal Brownian motion), but it is just "large hills, plus small hills, plus bumps".

## The colour of the air

Why is the sky deep blue above and pale at the horizon? Because near the horizon you look through much more air. Skysea says it in these words:

<!-- code: src/real/day.js -->
```glsl
float h=max(d.y,0.),m=max(dot(d,sun),0.);
vec3 c=mix(vec3(.43,.6,.8),vec3(.1,.27,.62),1.-exp(-h*5.2));
c=mix(c,vec3(.028,.095,.33),smoothstep(.16,1.,h));
float path=exp(-h*4.);
c+=vec3(1.,.62,.3)*pow(m,5.)*path*.42+vec3(1.,.8,.55)*pow(m,42.)*.5+vec3(1.,.86,.66)*pow(m,420.)*1.6;
return c;
```

`path` is the length of the way through the air. It is 1 at the horizon and falls to 2 % overhead. The warm light around the sun is multiplied by it, so a low sun colours a wide part of the sky and a high one does not.

Three powers build the sun: `pow(m,5.)` is the wide warm side of the sky, `pow(m,42.)` the glare, `pow(m,420.)` the core. One bright disc alone looks like a sticker. The three soft layers make it shine.

| Number | Smaller | Larger |
| --- | --- | --- |
| `5.2`, how fast it gets blue | Milky, damp day | Dry, high mountain air |
| `vec3(.43,.6,.8)`, horizon | Heavy weather | Bright haze |
| `.42`, warm side | Cool noon | Evening |

The same function also colours the far mountains and the end of the cloud sea. That is the most important advice of this chapter: **ask one function for the colour of the air, and use it everywhere.** If the mountains fade to one blue and the sky behind them has another, you see a cut.

## Three kinds of cloud

| Kind | Where | Cost | You can fly |
| --- | --- | --- | --- |
| Painted on the ball | Most lands | Very small | Never closer |
| Cards in the world | Cobalt Line, Crown Vale | One draw for all | Past them |
| Volume | Skysea, Sunreach | High, so it is drawn small | Into them |

### Cards with light

![Blue sky with heaps of white cloud above a turquoise sea and a stone viaduct](images/air-sea.jpg)

`clouds()` in [daylight.js](../src/scenery/daylight.js) hangs about fifty banks of cloud into the world, from 1 to 1.2 kilometres away, with a few closer ones. Each bank is one flat card that turns to you. Six soft shapes are painted once into a small picture while the land loads. They are only density: how thick is the cloud here.

The shader then does three things. It tears the edge:

<!-- code: src/scenery/daylight.js -->
```glsl
float a=texture2D(tex,p*.31+creep).r,b=texture2D(tex,p*.93-creep*1.6).r,c=texture2D(tex,p*2.7+creep*2.).r;
float billow=a*.5+b*.33+c*.17;
// Vapour is torn where it is thin and heaped where it is deep.
float d=base*1.22+(billow-.52)*1.15*(1.-.45*base);
float flat_=smoothstep(.1,.3,at.y+.12*(b-.5));
float cover=smoothstep(.17,.62,d)*flat_;
```

`(1.-.45*base)` is the interesting part. Where the cloud is thick, the noise works less. So the middle stays whole and only the rim is torn. `flat_` cuts the lower side almost straight, since clouds of this kind have flat bellies.

Then it looks toward the sun, not once but three times, farther and farther:

<!-- code: src/scenery/daylight.js -->
```glsl
vec2 way=normalize(toSun.xy+vec2(.0001,.35))*vec2(.5,1.);
float ahead=mass(at+way*.055)*.5+mass(at+way*.13)*.34+mass(at+way*.24)*.24;
```

`exp(-ahead*1.7)` turns the sum into light. This is a tiny piece of the volume technique below, on a flat card.

All banks are in one shape and one draw. For this they have to be sorted once, far ones first, because half transparent things must be drawn from back to front. The clouds are so far away that this order never changes while you walk.

### Clouds with depth

![A white sea of clouds, soft and lumpy, with floating islands and waterfalls above it](images/air-cloudsea.jpg)

For a cloud that you can dive into, a card is not enough. The method is called **ray marching**: for each pixel, walk along the line of sight in small steps and ask at each step how much cloud is here.

Light works the same way. At each step, walk a few more steps toward the sun and add up the cloud in between. Much cloud in between means a dark spot.

Here is one cloud in a box, complete. It is the longest example of this chapter, and it is all you need to understand the big ones:

<!-- code: example -->
```js
// cloud.js: one real cloud in a box, 2 metres wide, 1 high
import * as THREE from 'three'

function makeNoise3(size = 32, cells = 8) {
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grid = Float32Array.from({length: cells ** 3}, random)
  const at = (x, y, z) => grid[x % cells + cells * (y % cells + cells * (z % cells))]
  const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t
  const data = new Uint8Array(size ** 3)
  for (let k = 0; k < size; k++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const [x, y, z] = [i, j, k].map(n => n * cells / size)
    const [a, b, c] = [x, y, z].map(Math.floor)
    const [u, v, w] = [x - a, y - b, z - c].map(ease)
    const row = (q, r) => mix(at(a, b + q, c + r), at(a + 1, b + q, c + r), u)
    data[i + size * (j + size * k)] = 255 * mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w)
  }
  const block = new THREE.Data3DTexture(data, size, size, size)
  block.format = THREE.RedFormat
  block.minFilter = block.magFilter = THREE.LinearFilter
  block.wrapS = block.wrapT = block.wrapR = THREE.RepeatWrapping
  block.unpackAlignment = 1
  block.needsUpdate = true
  return block
}

export function makeCloud({clock, sun}) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,                // the back faces are still there when you stand inside
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: clock, noise: {value: makeNoise3()},
      sun: {value: sun.clone().normalize()}, eye: {value: new THREE.Vector3()}
    },
    vertexShader: `
      varying vec3 at;
      void main() {
        at = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      precision highp sampler3D;
      varying vec3 at;
      uniform sampler3D noise;
      uniform vec3 sun, eye;
      uniform float time;

      // How thick the cloud is at one point. 0 is clear air.
      float density(vec3 p) {
        vec3 q = p + vec3(time * .03, 0., 0.);
        float lumps = texture(noise, q * .55).r * .6 + texture(noise, q * 1.7).r * .28
                    + texture(noise, q * 4.9).r * .12;
        float ball = 1. - length(p * vec3(1.15, 2.3, 1.15));   // round, and gone before the walls
        return clamp((ball * 1.3 + (lumps - .55) * 1.8) * 3., 0., 1.);
      }
      void main() {
        // Where does this line of sight enter the box, and where does it leave?
        vec3 ray = normalize(at - eye);
        vec3 a = (vec3(-1., -.5, -1.) - eye) / ray, b = (vec3(1., .5, 1.) - eye) / ray;
        vec3 lo = min(a, b), hi = max(a, b);
        float enter = max(max(max(lo.x, lo.y), lo.z), 0.), leave = min(min(hi.x, hi.y), hi.z);

        const int STEPS = 40;
        float stride = (leave - enter) / float(STEPS);
        // Start each pixel a little earlier or later: fine grain instead of bands.
        float t = enter + stride * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
        vec3 colour = vec3(0.);
        float open = 1.;                 // how much light still comes through
        for (int i = 0; i < STEPS; i++) {
          vec3 p = eye + ray * t;
          float d = density(p);
          if (d > .01) {
            // How much cloud lies between this point and the sun?
            float above = density(p + sun * .12) + density(p + sun * .3);
            vec3 light = mix(vec3(.42, .5, .66), vec3(1.15, 1.08, .98), exp(-above * 1.5));
            float passes = exp(-d * stride * 9.);
            colour += open * light * (1. - passes);
            open *= passes;
            if (open < .02) break;       // nothing behind this can be seen
          }
          t += stride;
        }
        float cover = 1. - open;
        gl_FragColor = vec4(colour / max(cover, .001), cover);
        #include <colorspace_fragment>
      }`
  })
  const cloud = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), material)
  cloud.onBeforeRender = (renderer, scene, camera) => {
    // The eye, measured from inside the box.
    material.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)
    cloud.worldToLocal(material.uniforms.eye.value)
    material.uniformsNeedUpdate = true
  }
  return cloud
}
```

![One round white cloud with blue grey hollows, hanging in front of a painted sky](images/air-example-cloud.jpg)

Put it into the scene with `cloud.scale.set(3, 3, 3)` and look at it from a few metres away. The parts that matter:

- **`open` starts at 1 and shrinks.** It says how much of what lies behind is still visible. Each step adds its light, multiplied by `open`. When only 2 % is left, the walk ends. Thick clouds are therefore cheaper than thin ones.
- **The random start.** With 40 steps you would see 40 layers, like a stack of glass. If each pixel starts a little earlier or later, the layers turn into fine grain, which nobody notices.
- **Two steps to the sun**, short and long. The near one gives crisp folds, the far one gives the dark belly.

The noise has to be a block now, not a picture, because the cloud has depth. [volume.js](../src/real/volume.js) makes a block of 64 × 64 × 64 points with four kinds of noise in it: soft hills, round cells, fine cells and plain noise. It is made once and shared by all clouds.

The cloud sea of Skysea lies between two heights, −20 and 16.5 metres. This is its inner loop:

<!-- code: src/real/day.js -->
```glsl
float far_=smoothstep(120.,420.,t),d=cloudAt(p,far_);
if(d>.004){
  float s=0.,k=2.6;
  for(int j=0;j<${mobile?2:3};j++){s+=cloudAt(p+sun*k,2.)*k;k*=2.3;}
  float direct=exp(-s*.105)*.78+exp(-s*.024)*.3,powder=1.-.55*exp(-d*3.2);
  float h=clamp((p.y-LOW)/(TOP-LOW),0.,1.);
  vec3 lit=vec3(1.36,1.21,1.)*direct*powder*phase+mix(vec3(.12,.18,.3),vec3(.33,.44,.62),h);
  float ext=d*.17,tr=exp(-ext*dt);
  sum+=through*lit*(1.-tr);where+=t*through*(1.-tr);weight+=through*(1.-tr);through*=tr;
  if(through<.012)break;
}
```

Compared with the example there are three improvements:

1. **Steps grow with distance** (`k*=2.3` toward the sun, and `dt` along the view). Close cloud is walked carefully, far cloud in long strides.
2. **`powder`** makes thin parts darker. In real clouds a thin rim that faces you has not scattered much light yet. Without it, clouds look like cotton wool.
3. **`phase`** makes cloud brighter when you look toward the sun. This gives the glowing rims.

Shadow steps use a simpler cloud without fine detail (the `2.` in `cloudAt(p+sun*k,2.)`). Nobody can see fine detail in a shadow inside a cloud, and it saves two of four reads.

Sunreach uses the same method for another shape: the clouds form walls around the land, and inside a circle of 122 metres in the middle the air always stays clear, down to the low layer of cloud at the bottom. Its loop also walks back to find the exact edge when it first meets cloud, by halving the last step three times.

**What makes it affordable.** The volume is drawn into a small picture with a third of the width and a third of the height. That is one ninth of the pixels. Then it is laid over the big picture. The difficulty is the edge of things: a small, blurred cloud picture would spill over the rim of a rock that stands in front of it. So each pixel looks at the four nearest cloud pixels and prefers the ones that lie at a similar distance:

<!-- code: src/real/lens.js -->
```glsl
vec2 grid=vec2(textureSize(volume,0)),base=(floor(at*grid-.5)+.5)/grid,mixing=fract(at*grid-.5);
vec4 v=vec4(0.);float total=0.;
for(int j=0;j<2;j++)for(int i=0;i<2;i++){
  vec2 o=vec2(float(i),float(j)),q=base+o/grid,b=mix(1.-mixing,mixing,o);
  float k=(b.x*b.y+.002)/(.02+abs(min(range(q),900.)-min(z,900.))/(1.+min(z,900.)));
  v+=texture2D(volume,q)*k;total+=k;
}
v/=total;
c=c*(1.-v.a)+v.rgb;
```

On a phone the loop takes 24 steps in place of 40. In the fastest picture setting there is no volume at all, and a modelled surface of cloud takes its place.

## Painted day, painted dusk

Lake Aster has a different sky. The clouds are painted once with round brush strokes on a canvas of 2048 by 256 points (`cumulus()` in [horizon.js](../src/scenery/horizon.js)), sunlit side warm, inner side cool. The shader lays this strip around the horizon twice, in two sizes and at two speeds. The near one moves one way a little faster than the far one, and you feel depth.

The land also has a large pale moon by day. Its dark side is not black. It has the colour of the sky, because the air is between you and the moon. If you ever paint a day moon and it looks wrong, this is the reason.

Sunreach and the Veil share one shader in [celestial.js](../src/scenery/celestial.js), with the word `DUSK` set to 1 or 0. The two skies differ in every colour and in what hangs in them, but height, haze and noise are the same code. A sunset is warm at the bottom, red in the middle and violet at the top. If you go straight from orange to blue, you get grey or green between them. The red in the middle is the bridge.

## Night

![The Milky Way over a camp, with dark lanes of dust in it and a shooting star](images/air-night.jpg)

### Stars

For a simple sky, cut the directions into small cells and light a dot in some of them. And here are northern lights to go with it:

<!-- code: example -->
```glsl
// Stars: cut the sky into small cells and put a dot into one cell of ten.
float stars(vec3 d) {
  vec2 p = d.xz / (abs(d.y) + .7) * 90.;
  float seed = fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 43758.5);
  float spot = 1. - smoothstep(.04, .16, length(fract(p) - .5));
  return spot * step(.9, seed) * (.8 + .2 * sin(time * 1.3 + seed * 90.));
}
// Northern lights: a curtain with a sharp lower edge that fades upward.
vec3 aurora(vec3 d) {
  float turn = atan(d.x, -d.z);                  // compass direction
  float foot = .28 + .08 * sin(turn * 2. + time * .05) + .04 * sin(turn * 5. - time * .08);
  float up = d.y - foot;                         // how far above the lower edge
  float curtain = smoothstep(-.02, .03, up) * exp(-max(up, 0.) * 7.);
  float folds = texture2D(noise, normalize(d.xz) * .35 + time * .002).r;
  vec3 colour = mix(vec3(.05, .9, .6), vec3(.5, .15, .9), smoothstep(0., .25, up));
  return colour * curtain * folds * folds * 3.;
}
```

Put both functions above `main` in `sky.js` and replace the line that writes the colour:

<!-- code: example -->
```glsl
sky = mix(vec3(.05, .09, .2), vec3(.004, .008, .03), height);
sky += stars(d) * smoothstep(.03, .2, height) + aurora(d);
gl_FragColor = vec4(sky, 1.);
```

![Stars and a green and violet curtain of light, made by the example](images/air-example-night.jpg)

`normalize(d.xz)` is a small trick in the aurora. If you read noise along an angle, the angle jumps from 180 to −180 degrees somewhere and leaves a vertical seam. A point on a circle has no such place.

The mountain camp of Starwatch does more, because there the sky is the main thing. Its 36,000 stars are real points, one for each star, in one draw. 122 of them are bright and have a halo. More than a third are pushed toward the band of the Milky Way. The best lines are these:

<!-- code: src/scenery/starwatch.js -->
```glsl
float px=size*projectionMatrix[1][1]*high/max(.05,-p.z),drawn=clamp(px,1.7,64.);
gl_PointSize=drawn;
reach=size*980.;
lum=vec3(mag,fade*(.89+.11*sin(time*(1.2+color.z)+color.y))*pow(min(1.,px/drawn),1.3),color.z);
```

A star that is smaller than a pixel flickers when you turn, because it falls between the pixels. So no star is ever drawn smaller than 1.7 pixels. In exchange it gets dimmer: `px/drawn` says how much too large it is. The light stays right and the sky stays calm.

### The Milky Way

The band itself is a soft shape in `night.js`. First a line across the sky, bent by large noise. Then light along it, brighter near the core. And then the part that makes it real: dust in front.

<!-- code: src/real/night.js -->
```glsl
float lane=b+.17*(big-.5)+.07*(mid-.5);
float width=.105+.12*near;
float disk=gauss(lane/width)+.35*gauss(lane/(width*2.6));
// Dark lanes branch off the middle and eat into the bright cloud.
float rift=gauss((lane+.012)/(.024+.03*mid))*smoothstep(.36,.6,mid+.35*(fine-.5));
float wisps=1.-abs(fbm(p*vec2(.8,1.5)+4.4)*2.-1.);
float branch=smoothstep(.62,1.05,wisps+.3*(fine-.5))*gauss(lane/(width*1.5));
float dust=clamp(rift*1.05+branch*.8,0.,.95);
```

`gauss` is a soft bump. `disk` is the bright band, two bumps wide. `rift` is a dark lane that follows the middle, and `branch` lets side arms grow out of it. The dust is not a dark colour painted on top. It takes light away: the band is multiplied by `1.-dust*.93`. The warm old stars at the core and the blue young ones in the arms are two colours mixed by the distance to the core.

### A shooting star

One card and one line of arithmetic:

<!-- code: src/scenery/starwatch.js -->
```glsl
float cycle=floor((time+4.)/12.7);
float t=clamp(mod(time+4.,12.7)*.81,0.,1.);
float x=fract(12.317*sin(cycle*4.+1.))-.5;
```

The clock is cut into pieces of 12.7 seconds. `cycle` is the number of the piece, and everything about this meteor comes from it: where it starts, and whether it goes left or right. `t` runs from 0 to 1 in the first 1.2 seconds, and then the meteor is invisible until the next piece begins. No list, no timer, no random call. Everybody who has the same clock sees the same star.

### A moon worth looking at

![Night in the Veil: a full moon with grey seas next to a huge glowing tree, purple leaves in front](images/air-moon.jpg)

The moon of the Veil is one square that turns with the sky. The shader knows for each point where it lies on a ball, so light falls on it from the side. Seas are four soft spots with ragged edges. Craters are written down by hand, nine of them, each with a bright rim, a dark floor and thin rays. Fine, even noise would make a stone ball. A few large things that you can remember make a moon.

## Northern lights

![Green and violet curtains of light over an ice palace, with a white moon](images/air-aurora.jpg)

Each curtain has a lower edge that waves, and light that streams up from it:

<!-- code: src/realms/frost.js -->
```glsl
vec3 curtain(vec2 p,float seed){
  float x=p.x+seed+t*.027;
  float edge=.297+.099*sin(x*2.+seed)+.051*sin(5.1*x+.19*t)+.022*sin(11.*x);
  float fold=noiseAt(vec2(x*.17,seed+.005*t));
  float y=p.y-edge-seed*.024-(fold-.5)*.097;
  float strands=noiseAt(vec2(.81*x-.044*p.y,.001*t+seed));
  float visible=smoothstep(-.023,.045,y)*exp(-max(y,0.)*(5.8+4.*strands));
  vec3 c=mix(vec3(.014,.86,.66),vec3(.19,.23,.99),smoothstep(.035,.186,y));
  c=mix(c,vec3(.93,.12,.78),smoothstep(.134,.375,y)+.41*smoothstep(.29,.68,sin(x*3.)));
  return c*visible*pow(.18+fold*.81+.62*strands,2.);
}
```

- `edge` adds three sines with different lengths. One alone is a snake, three are a curtain.
- `strands` is noise that changes quickly from left to right and hardly from bottom to top (`.81*x` against `.044*p.y`). This gives the vertical rays.
- `smoothstep(-.023,.045,y)` makes the lower edge fairly sharp. `exp(-y*…)` lets the light fade slowly upward. The other way round it looks like a rainbow.
- Green below, blue above, magenta on top. In nature green is the most common too, but the red lies above it.

The land uses three of them with different seeds, at 100 %, 68 % and 27 % strength. Then it does the thing that makes the light believable: the same slow pattern colours the snow and the rock (`aurora()` in the same file), green and violet in turn, on faces that look up. A light in the sky that leaves the ground unchanged is only a picture of a light.

## The black sun

![A black disc with a burning ring over a crater. Dark clouds glow at their edges, lava falls down a far wall](images/air-eclipse.jpg)

An eclipse is three circles around one direction. `radius` is the distance from the pixel to the centre of the sun:

<!-- code: src/realms/nest.js -->
```glsl
c+=vec3(1.,.2,.034)*exp(-abs(radius-.092)*48.);
c=mix(vec3(.068,.019,.097),c,smoothstep(.087,.091,radius));
c+=vec3(1.9,1.,.62)*(1.-smoothstep(.002,.007,abs(radius-.092)));
```

First a soft red glow on both sides of the ring. Then everything inside turns dark violet. Then a very thin and very bright line at the edge itself. The disc is dark violet and not pure black, as if smoky air lay in front of it. The clouds around it take their light from the ring: they are bright where they get thinner in its direction.

## Storm, rain and lightning

![Lightning strikes behind a dark castle. Torches burn along a wet causeway](images/air-lightning.jpg)

The storm over the Hollow Castle has two layers of cloud that move against each other. Behind them a red dusk shines at the horizon, so the towers stand as black shapes in front of something bright. A storm that is dark everywhere hides your building.

**Rain** is 7200 short lines, all in one draw, and no line is ever moved by JavaScript:

<!-- code: src/realms/castle.js -->
```glsl
vec3 p=position;
float tail=.39*mod(float(gl_VertexID),2.);
p.y=9.+mod(p.y-tail-t*13.,37.)+tail;
p.x-=p.y*.31;
vec4 eye=modelViewMatrix*vec4(p,1.);
```

The line has two ends. The shader knows by the number of the point whether it is the upper or the lower one (`mod(…,2.)`), and puts the upper end 39 centimetres higher. The drops fall at 13 metres per second and start again at the top after 37 metres. The wind is the last line: the higher, the farther to the side. Rain that falls straight down looks like a bead curtain.

The rain stops at the wall of the hall, so the covered part stays dry. Rain is also faint, 24 % at most. You should notice it against dark stone and forget it against the sky.

**Lightning** is a shape that was made once. A function draws a crooked line from the cloud to the ground, and every few pieces it calls itself again for a smaller side arm. Then the bolt hides and waits:

<!-- code: src/realms/castle.js -->
```js
if(t>=next&&!reduce?.matches){
  strike=t
  next=t+8+sin(sequence*13.93)*2.4
  arc.position.fromArray(strikes[sequence++%strikes.length])
  world.thunder?.(z<-17?.54:.92)
}
const dt=t-strike
flash.value=reduce?.matches?0:Math.exp(-dt*6.4)
arc.material.opacity=flash.value
arc.visible=dt<.74&&!reduce?.matches
```

Every 5.6 to 10.4 seconds it moves to the next of four places and lights up. `Math.exp(-dt*6.4)` is the whole flash: full at once, half after a tenth of a second, almost gone after half a second. The same number brightens the sky, the wet stone and the main light, and it starts the thunder. One number for everything that belongs together is a good habit.

**Look at `reduce`.** Some people get ill from flashing light. Every system has a setting for less motion, and a page can read it with `matchMedia('(prefers-reduced-motion: reduce)')`. Then there is no flash and no bolt here, only distant thunder. If you put flashes into a game, please do this too. It is one line.

## Snow and rain that are always where you are

A land is 200 metres wide. To fill it with snow you would need a million flakes, and you would see a few hundred of them. The answer is a box that belongs to the camera:

<!-- code: example -->
```js
// snow.js: a box of snow that is always around the camera
import * as THREE from 'three'

export function makeSnow({clock, count = 2500}) {
  const places = Float32Array.from({length: count * 3}, Math.random)
  const flakes = new THREE.BufferGeometry()
  flakes.setAttribute('position', new THREE.BufferAttribute(places, 3))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {time: clock},
    vertexShader: `
      uniform float time;
      varying float show;
      void main() {
        vec3 box = vec3(40., 24., 40.);
        float own = position.x * 50.;                  // every flake is a little different
        vec3 world = position * box;
        world.y -= time * (.8 + .5 * position.z);      // fall
        world.x += time * .5 + .4 * sin(time + own);   // wind
        // Whatever leaves the box on one side comes back on the other.
        world = cameraPosition + mod(world - cameraPosition, box) - box * .5;
        vec4 view = viewMatrix * vec4(world, 1.);
        float far = length(view.xyz);
        show = smoothstep(.8, 2.5, far) * (1. - smoothstep(7., 12., far));
        gl_PointSize = clamp(70. / far, 1.5, 10.);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying float show;
      void main() {
        float r = length(gl_PointCoord - .5);
        gl_FragColor = vec4(.93, .97, 1., show * (1. - smoothstep(.15, .5, r)));
      }`
  })
  const snow = new THREE.Points(flakes, material)
  snow.frustumCulled = false                           // its real place is only known in the shader
  return snow
}
```

The important line is the one with `mod`. Think of a corridor with a door at each end. A flake that leaves through the left door comes in through the right one. If you walk forward, flakes fall behind you out of the box and appear in front of you. They never move with you, because their place in the world stays the same as long as they are inside.

Two fades hide the trick. Flakes near the wall of the box are transparent, so you never see one appear. And flakes right in front of your eye are transparent too.

The game's version in Aurorafall holds 3600 flakes (1650 on a phone) in a box of 60 × 32 × 60 metres:

<!-- code: src/realms/frost.js -->
```glsl
float i=float(gl_VertexID);
vec3 size=vec3(60.,32.,60.);
vec3 fall=vec3(t*.63+sin(.83*t+i),-t*(.77+.41*position.x),t*.21+.49*sin(i*.71+t*.6));
vec3 at=cameraPosition+mod(position*size+fall-cameraPosition+size*.5,size)-.5*size;
```

`gl_VertexID` is the number of the point, a free random value. Each flake sways with its own rhythm because of it.

Try to resist large flakes. Here they are between 1 and 6 pixels. Snow is felt more than seen.

## Weather that changes with the place

![A snowy road at night with dark firs, warm lamps, and green light in the sky](images/air-snow-road.jpg)

The High Road joins all fourteen lands, from the cherry trees to the ice. Its weather is four numbers between 0 and 1: night, ice, fire, petals. They come from your distance to the fourteen gates:

<!-- code: src/adventure/weather.js -->
```js
let near=Infinity,sum=0
for(let i=0;i<gates.length;i++)near=Math.min(near,share[i]=distance(hero,gates[i]))
for(let i=0;i<gates.length;i++)sum+=share[i]=Math.exp((near-share[i])/13)
let dark=0
for(let i=0;i<gates.length;i++)dark+=(share[i]/=sum)*night[i]
const ice=share[11],fire=share[8]+share[9]
blend.set(dark,ice,fire,share[12])
```

`Math.exp((near-d)/13)` gives a gate that is 13 metres farther away than the nearest one a little more than a third of its weight. All weights together are always 1. So the climate changes slowly over some dozen metres, whatever way you take, and it never jumps. This method works for anything that has to change between places: music, fog, colours.

One set of 590 points shows all of it. By day it is dust in the sun, by night fireflies, near the volcano embers that rise, in the cold snow that falls, near Hanamori petals. The shader mixes the motion and the colour with the same four numbers, and also the sky, the sun and the haze follow them. There are no falling tree leaves in this file. The trees in warm colours do that job.

The explorer opens this road with `?land=road`.

## The far edge of the world

A land ends somewhere. The far distance has to hide it. Most lands use the same recipe, from near to far: trees that are only simple shapes, two or three ranges of mountains one behind another, then the sky.

On the High Road there are three ranges at 690, 930 and 1240 metres. Each one is higher than the one before, and each is paler. This is the oldest trick of landscape painting: **every range takes on more of the colour of the air.** Three steps are enough for the eye.

The amount of air is worked out with one more idea, that haze is thick in the valley and thin at the top:

<!-- code: src/real/day.js -->
```glsl
float air=1.-exp(-d*.0021-exp(-max(at.y,0.)*.024)*d*.0024);
```

The first part grows with distance `d`. The second one, too, but it is multiplied by `exp(-height*.024)`, so 40 metres up there is only 38 % of it left. The feet of the mountains sink into white, and the peaks stand clear. This one line does more for mountains than any detail in the rock.

Floating islands follow the same rule. Those of Sunreach exist in two levels of detail, a rich one for near and a simple one for far. The far ones are pale and slightly warm. The small dark ones over Lake Aster are only there to tell you: this is not our world.

## A cloud that somebody breathes

[winter.js](../src/realms/winter.js) makes the frost breath of the ice dragon: 980 small cards in one draw. A part of them is a fast jet, another part is slow, rising cloud, and the rest are sparks. Each card knows its kind and its delay, and the shader works out from the time since the breath began where it is now. The method is the same as for smoke and fire, and [chapter 12](12-fire-lanterns-and-floating-things.md) explains it from the beginning.

## What it costs

| Part | Price | What keeps it low |
| --- | --- | --- |
| Sky ball | One shader for the free pixels | Mostly drawn last, so hidden pixels cost nothing |
| Stars | Up to 36,000 points | One draw, 2 pixels each |
| Cloud cards | About 50 | One draw, sorted once |
| Volume | 24 to 42 steps, each with up to 3 steps to the sun | A ninth of the pixels, early end, simple shadow cloud |
| Rain and snow | 2,000 to 7,000 | One draw, all motion in the shader |
| Far mountains | A few thousand triangles | No shadows, no lamps |

Large clear sky is cheap. What is expensive are many half transparent layers in front of each other, because then the same pixel is painted again and again. [Chapter 20](20-fast-on-every-device.md) is about that.

## Try it

Start the explorer with `npm start`. Reload the page after each change.

1. **More cloud.** In [day.js](../src/real/day.js), find `smoothstep(.555,.66,` in `daySky`. Change it to `smoothstep(.45,.56,`. Open <http://localhost:4173/?land=skysea> and look up. The sky closes. Then try `.45,.75` and see firm clouds turn into fog.
2. **A calm aurora.** In [frost.js](../src/realms/frost.js), in `curtain`, delete `+.051*sin(5.1*x+.19*t)+.022*sin(11.*x)`. One wave is left. Open `?land=frost` and compare. Which one looks alive?
3. **A thin ring.** In [nest.js](../src/realms/nest.js), change all `.092` in the sky to `.2`, `.087,.091` to `.195,.199` and `.088,.16` to `.196,.27`. The eclipse is now twice as large. Open `?land=nest`. Notice how small the mountains have become.
4. **Heavy snow.** In [frost.js](../src/realms/frost.js), change `3600` in `flurries` to `12000` and `t*.63` to `t*6.`. A blizzard. Watch how the palace loses its beauty: weather always competes with the picture behind it.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| The sky comes closer when you fly | The ball moves with the world | Use only the turning of the camera, `mat3(viewMatrix)` |
| Mountains are cut off by the sky | The ball is smaller than the land | `gl_Position.z = gl_Position.w` |
| Clouds stretch into stripes at the horizon | Division by a very small height | Add `.1` or more, and fade clouds out near the horizon |
| Clouds look like stains | No light in them | One look toward the sun, bright side warm, dark side blue |
| Volume cloud shows layers | All rays start at the same distance | Start each pixel at a random part of the first step |
| A cloud has a white rim around every rock | Small cloud picture, blurred over an edge | Prefer cloud pixels at a similar depth |
| A cut between mountain and sky | Two different haze colours | One function for the colour of the air |
| Stars flicker when you turn | Stars smaller than a pixel | Never below 1.7 pixels, dimmer in exchange |
| A vertical line in the sky | Noise read along an angle | Read it along a point on a circle |
| Colour bands in a dark sky | Too few steps of dark colour on the screen | Add a very small grain (`grainAt` in [volume.js](../src/real/volume.js)) |
| Snow moves with the camera | Flakes are stored relative to the camera | Keep the place in the world and wrap it with `mod` |

**Next:** [12. Fire, lanterns and floating things](12-fire-lanterns-and-floating-things.md)
