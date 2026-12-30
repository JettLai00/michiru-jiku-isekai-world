# 12. Fire, lanterns and floating things

Small lights and small moving things tell you that a place is alive. This chapter shows how to make a flame, smoke, lava, a glowing lantern and a meadow full of fireflies. It also shows the trick behind all of them: thousands of things can move although the program does not touch a single one.

![A campfire at night between a tent and a small table. Logs glow, the flame leans, paper lanterns hang behind it](images/air-fire.jpg)

**In short**

- Everything here is made from flat cards. A card is a small square that turns to you, and a shader paints fire, smoke or light on it.
- The program sends one number to the graphics card for each picture: the time. From it the shader works out where every spark, petal and lantern is now.
- Light is **added** to the picture, so its order does not matter. Smoke **covers** the picture, so its order does.
- A thing that glows does not have to light anything. Real lamps are expensive, so most lands have none at all, and the largest number in any land is four. One room, the vault, has five.
- The warmth around a torch is worked out once, while the land loads, and stored in the stone.
- No card may end at a hard line. It fades near the ground, near your eye and at the end of its life.

**Files**

| File | What it does |
| --- | --- |
| [fire.js](../src/real/fire.js) | The campfire: logs, coals, flame, smoke, sparks and two lamps |
| [camp.js](../src/real/camp.js) | A tent whose cloth glows from the lamp inside |
| [castle.js](../src/realms/castle.js) | Torches, baked firelight, wet reflections, embers, the lava around the castle |
| [nest.js](../src/realms/nest.js) | The lava lake and its fountains of fire |
| [fumaroles.js](../src/realms/fumaroles.js) | Smoke over the crater, white steam from the vents |
| [village.js](../src/realms/village.js) | Sky lanterns, chimney smoke, sparks of light over the fair |
| [spring.js](../src/realms/spring.js) | Paper lanterns that look round and lit |
| [spring-air.js](../src/realms/spring-air.js) | Steam and falling petals |
| [wood.js](../src/realms/wood.js) | Fireflies, lamp halos and flying books |
| [starwatch.js](../src/scenery/starwatch.js) | Fireflies in the meadow |
| [sealine.js](../src/scenery/sealine.js) | Steam of the train |
| [deep.js](../src/scenery/deep.js) | Bubbles and plankton |
| [ink.js](../src/adventure/light/ink.js) | Soft edges where light meets a wall, used by the spells |

## The one idea: a place is a function of time

Think of a firefly. The usual way is to keep a list of positions, add a little to each in every picture, and send the list to the graphics card. With 2000 fireflies this is 2000 small jobs, 60 times per second, and then the way over to the graphics card.

The other way is to ask: **where is firefly number 7 at 12.4 seconds?** If you can answer that with a formula, you need no list. Each firefly gets its home and two or three random numbers once. After that only the time changes.

```mermaid
flowchart LR
  A[Once: home and random numbers] --> C[Vertex shader]
  B[Each picture: one time value] --> C
  C --> D[Place, size and strength now]
  D --> E[Pixel shader paints a soft shape]
```

The **vertex shader** is the part that runs for each corner of a shape and says where it lands on the screen. It runs on the graphics card, which does thousands of such jobs at once.

Things that come and go need one more formula. It is the most used line in this chapter:

```text
age = fract(own + time * speed)
```

`fract` keeps only the part after the point. So `age` runs from 0 to 1 and jumps back to 0, again and again. `own` is a random number, so that not all begin together. At 0 the spark leaves the fire, at 1 it is gone, and then the same spark starts again as a new one.

There is one rule: at 0 and at 1 it has to be invisible. Otherwise you see the jump.

All land shaders share one clock object. The world writes into it once per picture (`clock.value=time` in [world.js](../src/world.js)). If you stop that one line, wind, water, fire and stars all stop together. The photos of this guide are made that way.

## Fireflies

This example uses the stage from [chapter 10](10-water.md#build-a-small-lake-yourself):

<!-- code: example -->
```js
// fireflies.js: small lights that never touch the processor again
import * as THREE from 'three'

export function makeFireflies({clock, ground, count = 200, spread = 14}) {
  const places = [], traits = []
  for (let i = 0; i < count; i++) {
    const x = (Math.random() * 2 - 1) * spread, z = (Math.random() * 2 - 1) * spread
    places.push(x, ground(x, z) + .4 + Math.random() * 1.8, z)
    traits.push(Math.random() * 6.283, .4 + Math.random() * .8)      // phase, speed
  }
  const swarm = new THREE.BufferGeometry()
  swarm.setAttribute('position', new THREE.Float32BufferAttribute(places, 3))
  swarm.setAttribute('trait', new THREE.Float32BufferAttribute(traits, 2))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {time: clock},
    vertexShader: `
      attribute vec2 trait;
      uniform float time;
      varying float glow;
      void main() {
        float t = time * trait.y + trait.x;
        // Three sines that never meet: a small path without a visible circle.
        vec3 p = position + vec3(.5 * sin(t), .3 * cos(t * 1.38), .4 * sin(t * .89 + trait.x));
        vec4 view = viewMatrix * vec4(p, 1.);
        float far = length(view.xyz);
        glow = smoothstep(-.5, .9, sin(t * 2.4))       // breathes, and is dark for a while
             * smoothstep(.6, 2., far)                 // nothing right before the lens
             * (1. - smoothstep(16., 30., far));
        gl_PointSize = clamp(170. / far, 3., 60.);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying float glow;
      void main() {
        vec2 q = gl_PointCoord * 2. - 1.;
        float d = dot(q, q);
        // A tiny hot point inside a wide faint veil.
        float light = 1.3 * exp(-60. * d) + .2 * exp(-6. * d) * (1. - d);
        gl_FragColor = vec4(vec3(1., .8, .25) * max(light, 0.) * glow, 1.);
        #include <colorspace_fragment>
      }`
  })
  const lights = new THREE.Points(swarm, material)
  lights.frustumCulled = false
  return lights
}
```

What makes them look right:

- **Three sines with numbers that do not fit together** (`1`, `1.38`, `.89`). With equal numbers a firefly flies a circle. With these it takes a very long time until the path repeats.
- **They go dark.** `smoothstep(-.5, .9, sin(…))` stays at zero for about a third of the time. A meadow in which every light is always on looks like a string of bulbs.
- **Two layers in one dot.** `exp(-60.*d)` is a tiny hot point, `exp(-6.*d)` a wide and faint veil. The eye reads a small thing with a strong light.
- **Size falls with distance**, as with everything else. But it never gets below 3 pixels, because tinier dots flicker.

The meadow at the mountain camp has 390 of them, with nearly the same formula:

<!-- code: src/scenery/starwatch.js -->
```glsl
float t=time*color.y+color.x;
vec3 p=position+vec3(.36*sin(t),.24*cos(t*1.38),.27*sin(t*.89+color.x));
vec4 view=viewMatrix*vec4(p,1.);
float d=length(view.xyz);
view.xy+=uv*color.z;
gl_Position=projectionMatrix*view;
radial=uv;
brightness=smoothstep(-.54,.9,sin(2.4*t))*(1.-smoothstep(18.,46.,d))*smoothstep(1.,3.,d);
```

![A hill at night with warm lamps, a tent and yellow fireflies over the grass. The Milky Way stands above](images/air-wisps.jpg)

Two different ways to make a card are used here. The example uses **points**, the simplest kind: one corner for each light, always square and always facing you. The game uses four corners and pushes them apart after the turn of the camera (`view.xy+=uv*color.z`). This has no size limit and can be stretched, which points cannot.

In the forest of Starleaf, 1700 fireflies, 265 wide flat veils of light just above the ground and the halos of the lamps are one draw. A single number for each card says which kind it is.

![A forest library at night: lamps, floating pages and books, blue shafts of light and many small golden lights](images/air-firefly.jpg)

## Added light and covering smoke

A half transparent card can be mixed into the picture in different ways. This is called **blending**.

| Kind | What happens | Use it for | Order |
| --- | --- | --- | --- |
| Additive | Card is added to the picture | Fire, sparks, halos, rays, fireflies | Does not matter |
| Normal | Card covers what is behind it, as much as its alpha says | Smoke, steam, mist, spray | Far ones first |
| Premultiplied | Card adds its own light and covers separately | A flame with soot in it | Far ones first |

Additive cards can only make things brighter. Black smoke with additive blending is invisible. Against a bright day sky, additive light nearly disappears as well, and this is why most fires stand in dark lands.

For all of them, `depthWrite` is `false`. A card that writes its depth would cut a square hole into everything drawn after it.

## A torch flame

A small flame is one card with a drop painted on it:

<!-- code: example -->
```js
// flame.js: one card for each flame, always turned to the camera
import * as THREE from 'three'

export function makeFlames({noise, clock, places}) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {time: clock, noise: {value: noise}},
    vertexShader: `
      varying vec2 at;
      varying float own;
      void main() {
        at = position.xy;                              // -1 to 1 on both axes
        vec4 view = viewMatrix * instanceMatrix[3];    // the middle of this flame
        view.xy += position.xy * instanceMatrix[0].x;  // spread the card flat to the eye
        own = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 1.7;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec2 at;
      varying float own;
      uniform sampler2D noise;
      uniform float time;
      void main() {
        vec2 p = at;
        p.y = p.y * .5 + .5;                           // 0 at the foot, 1 at the tip
        // Noise climbs through the flame. It bends the tip and leaves the foot alone.
        float climb = texture2D(noise, vec2(p.x * .12 + own, p.y * .16 - time * .32)).r;
        p.x += (climb - .5) * 1.1 * p.y;
        // A drop: round below, thin above. The noise also bites into its edge.
        float width = .95 * sqrt(p.y) * pow(1. - p.y, 1.4);
        float inside = 1. - abs(p.x) / max(width, .001) - (climb - .35) * 1.4 * p.y;
        float body = smoothstep(0., .45, inside) * smoothstep(0., .08, p.y);
        float heart = smoothstep(.35, 1., inside);
        vec3 fire = vec3(1., .22, .03) * body + vec3(.9, .62, .2) * heart * body;
        // A soft round glow in the air around it.
        float halo = pow(max(0., 1. - length(at)), 3.);
        fire += vec3(1., .3, .06) * halo * (.25 + .1 * sin(time * 9. + own));
        gl_FragColor = vec4(fire, 1.);
        #include <colorspace_fragment>
      }`
  })
  const flames = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), material, places.length)
  const place = new THREE.Matrix4()
  places.forEach(([x, y, z, size], i) => {
    flames.setMatrixAt(i, place.makeScale(size, size, size).setPosition(x, y, z))
  })
  flames.frustumCulled = false
  return flames
}
```

The secret is the direction of time. The noise is read at `p.y - time`, so its pattern climbs. It pushes the flame to the side, but only as much as `p.y` allows: nothing at the foot, much at the tip. A flame is fixed below and free above.

The colour comes in two layers, too. Red orange for the whole body, and yellow added in the middle. Where both meet, the value is above 1, and the final picture makes it glow.

The torches of the Hollow Castle use the same recipe with other numbers:

<!-- code: src/realms/castle.js -->
```glsl
vec2 u=p;u.y+=.43;
float grain=texture2D(noiseMap,u*.088+vec2(.043*phase,-.172*t)).r;
u.x+=(grain-.5)*.48*max(u.y,0.);
float line=abs(u.x)*2.24+abs(u.y-.17)*.81-grain*.6;
float flame=(1.-smoothstep(.22,.58,line))*smoothstep(-.11,.06,u.y);
vec3 c=vec3(1.,.25,.022)*flame+vec3(1.,.83,.33)*flame*flame;
c+=vec3(1.,.122,.008)*pow(max(0.,1.-length(p)*.51),3.)*(.63+.29*grain);
```

All torches of the castle are one draw. Each one is just a place and a size. `phase`, made from the place, moves each flame into another part of the noise, so no two burn alike.

![A dark castle at the end of a wet causeway. Two large torches burn in front, and red light lies on the stones](images/air-torch.jpg)

## A real campfire

You can walk up to the fire at Starwatch and look at it from all sides, so one card is not enough. `campfire()` builds it the way a fire is built.

**Logs, coals and stones** are one mesh. Each corner of it stores how hot it is. The material turns heat into colour with one line:

<!-- code: src/real/fire.js -->
```js
const ramp=`vec3 ember(float t){t=clamp(t,0.,1.);return vec3(pow(t,1.15)*3.4,pow(t,2.7)*1.55,pow(t,5.6)*.55);}\n`
```

Three different powers for red, green and blue. At half heat there is much red, a little green and almost no blue: dark red. Near 1 all three are strong: yellow white. This is how glowing iron and wood behave, and you can use the line for anything hot.

**The flame** is a volume in a box about one metre wide and one and a half metres high. The method is the same as for clouds, see [chapter 11](11-skies-clouds-and-weather.md#clouds-with-depth): walk through the box in 60 small steps (28 on a phone) and add up the light. In it stand six tongues, one tall in the middle and five short ones around it. Noise carries them upward, faster at the top:

<!-- code: src/real/fire.js -->
```glsl
vec3 slow=texture(vol,vec3(q.x*.52,q.y*.36-time*.46,q.z*.52)).rgb-.5;
vec3 fast=texture(vol,vec3(q.x*1.24+.4,q.y*.72-time*1.02,q.z*1.24)).rgb-.5;
q.xz+=(slow.xy*.5+fast.xy*.34)*smoothstep(.12,1.,y);
q.x-=gust*y*y*.3;
```

And this is what the gas looks like at each step:

<!-- code: src/real/fire.js -->
```glsl
float heat=g.y;
// Dense soot at the heart is yellow-white. Thin edges cool to red.
vec3 c=mix(vec3(1.7,.19,.012),vec3(3.6,1.02,.13),smoothstep(.02,.36,heat));
c=mix(c,vec3(5.2,2.9,.95),smoothstep(.3,.9,heat));
c*=1.-.5*smoothstep(.55,1.5,p.y);
float base=1.-smoothstep(.0,.15,p.y);
c=mix(c,vec3(.13,.24,.95),base*(1.-smoothstep(.1,.5,heat))*.55);
float k=g.x*dt*8.2;
sum+=through*c*k;through*=exp(-k*.5);
```

- Thin gas is dark red, thick gas is yellow, the heart is almost white.
- At the very bottom, where air streams in, there is a touch of blue.
- The numbers go up to 5.2. This is a very bright thing in a dark night, and the camera curve in [chapter 7](07-the-final-picture.md) knows how to deal with that.
- `exp(-k*.5)` means that the flame hides a little of what is behind it. Flames without that look like glass.

The walk ends where a log is in the way. For this the shader knows the logs as simple capsules. So flames come out *between* the logs and *behind* them, and this is what makes the picture believable.

**One gust for everything.** The wind is one slow number. Flame, smoke, sparks and lamp all use it:

<!-- code: src/real/fire.js -->
```js
gust.value=pow(.5+.5*sin(t*.61+1.3*sin(t*.23)),4)
const f=.5*sin(t*9.1)+.32*sin(t*14.7+1.2)+.28*sin(t*5.3+sin(t*2.1)*2)+.2*sin(t*23.)
light.intensity=15*(1+.13*f+.16*gust.value)
light.position.set(.05*sin(t*6.3)+.1*gust.value,.7+.05*f,.05*cos(t*7.7))
coals.intensity=1.5+.3*sin(t*1.7)
```

The power of 4 makes the gust rare: near zero most of the time, then suddenly there. The light flickers with four sines at once. Their speeds do not fit together, so you never notice a beat. And the effect is small: 13 %, a little more in a gust. A lamp that flickers by half is unpleasant to look at after a minute.

**Sparks** use the `age` formula and two more tricks. Most of their lives are empty, so they come in small bursts and not in an even stream. And each spark is stretched along the direction it is flying in:

<!-- code: src/real/fire.js -->
```glsl
float cycle=time*(.24+.36*seed.x)+seed.y*13.,t=fract(cycle);
// Most cycles are empty, so sparks arrive in small uneven bursts.
float live=step(.5-.3*gust,fract(sin(floor(cycle)*12.99+seed.z*78.2)*437.5));
vec3 p=position+path(t),b=position+path(t+.012);
vec4 A=modelViewMatrix*vec4(p,1.),B=modelViewMatrix*vec4(b,1.);
vec2 dir=normalize(B.xy-A.xy+vec2(1e-5));
float w=.0042+.0042*seed.z;
A.xy+=dir*uv.y*w*3.4+vec2(-dir.y,dir.x)*uv.x*w;
```

The shader asks its own path formula twice: where am I, and where am I a moment later? The difference is the direction. With a list of positions you would have to store that. With a formula you just ask.

## Smoke and steam

<!-- code: example -->
```js
// smoke.js: soft cards that rise, grow, turn and fade
import * as THREE from 'three'

export function makeSmoke({noise, clock, at, count = 24}) {
  const card = new THREE.PlaneGeometry(2, 2), smoke = new THREE.InstancedBufferGeometry()
  smoke.setAttribute('position', card.attributes.position)
  smoke.setIndex(card.index)
  smoke.instanceCount = count
  // Every puff gets its place in the line and two free random numbers.
  const own = Float32Array.from({length: count * 3}, (_, i) => i % 3 ? Math.random() : i / 3 / count)
  smoke.setAttribute('own', new THREE.InstancedBufferAttribute(own, 3))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {time: clock, noise: {value: noise}, at: {value: at}},
    vertexShader: `
      attribute vec3 own;
      uniform float time;
      uniform vec3 at;
      varying vec2 q;
      varying vec3 life;
      void main() {
        float age = fract(own.x + time * .12);         // 0 is new, 1 is gone
        vec3 p = at + vec3(age * age * 1.2 + .2 * sin(own.y * 6. + age * 5.), age * 3.2, .3 * (own.z - .5));
        vec4 view = viewMatrix * vec4(p, 1.);
        float turn = own.y * 6.28 + age * 1.5, size = .15 + .7 * age;
        view.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy * size;
        q = position.xy;
        life = vec3(age, own.yz);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform sampler2D noise;
      varying vec2 q;
      varying vec3 life;
      void main() {
        float n = texture2D(noise, q * .12 + life.yz + life.x * .1).r;
        float shape = 1. - smoothstep(.1, 1., length(q) + (.5 - n) * 1.6);
        float fade = smoothstep(0., .15, life.x) * pow(1. - life.x, 1.5);
        vec3 colour = mix(vec3(.6, .25, .1), vec3(.3, .32, .38), smoothstep(0., .3, life.x));
        gl_FragColor = vec4(colour * (.6 + .7 * n), shape * fade * .3);
        #include <colorspace_fragment>
      }`
  })
  const mesh = new THREE.Mesh(smoke, material)
  mesh.frustumCulled = false
  mesh.renderOrder = -1                                // behind the flame, so draw it first
  return mesh
}
```

![The examples of this chapter together: two flames warm a wall, smoke rises, fireflies glow, and lava lies on the right](images/air-example-fire.jpg)

In this example smoke is drawn before the flame (`renderOrder`), so the bright flame stays on top. The colour goes from warm to cold within the first third of its life. Right above the fire, smoke is lit from below. Higher up it is only grey. This small change of colour connects smoke and fire.

Four rules for every kind of smoke here:

1. **It grows while it rises.** Air mixes in. Smoke that keeps its size looks like balls on a string.
2. **It turns.** Each card turns slowly in its own direction, so the same noise is never recognised.
3. **It leans more and more.** The way to the side grows with `age * age`. Wind needs time to take it along.
4. **It ends thin.** `pow(1. - age, 1.5)` fades early. The last third of the life is hardly visible.

| Where | Cards | Special |
| --- | --- | --- |
| Campfire | 38 | Warm at the foot, leans with the gust |
| Train | 83 | Born where the engine *was* |
| Crater | 5 to 7 for each stack | Lit rim, dense heart, copper belly |
| Vents | 6 to 10 for each | White and thin, fast at first, then slow |
| Hot springs | 9 for each source | Points, soft and pink white |

The steam of the train is the one case where the program does move each puff. A moving train leaves its steam behind, and the steam must stay where the train was when it came out:

<!-- code: src/scenery/sealine.js -->
```js
for(let i=0;i<count;i++){
  const age=(t/duration+i/count)%1,elapsed=age*duration
  const p=at?at(elapsed):line.point(trainDistance(t-elapsed)+35.906)
  const x=p.x-elapsed*5.34+age*1.126*sin(i*12.38+t)
  const z=p.z+elapsed*1.21+age*2.54*sin(i*2.39+t*.74)
  const y=grade+5.92+9.41*(1-Math.exp(-elapsed*.468))+age*(3.05+1.56*sin(i*8.73+t*.55))
```

`line.point(trainDistance(t-elapsed))` asks: where was the engine this many seconds ago? Again there is no memory, only a formula with an earlier time. `1-Math.exp(-elapsed*.468)` is the rise: fast out of the chimney, then slower and slower.

## Lava

![Black crust with bright orange cracks fills a gorge below a castle wall. Dark stone columns stand in it](images/air-chasm.jpg)

Lava is a dark thing with bright cracks. If you begin with orange and add dark spots, you get soup. Begin with black plates:

<!-- code: example -->
```glsl
// Plates of cooled crust on a melt. p is a place on the ground in metres.
vec3 lava(vec2 p, float time) {
  vec2 q = p * .5 + texture2D(noise, p * .03 + time * .002).r * 1.5;
  vec2 home = floor(q);
  float first = 9., second = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 cell = home + vec2(float(i), float(j));
    vec2 seat = .15 + .7 * fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 4375.8);
    float d = length(cell + seat - q);
    if (d < first) { second = first; first = d; } else second = min(second, d);
  }
  float edge = second - first;                         // 0 exactly between two plates
  float fine = texture2D(noise, p * .11).r;
  float heat = 1. - smoothstep(.02, .22, edge + (fine - .5) * .25);
  vec3 crust = vec3(.05, .035, .04) * (.5 + fine);
  vec3 glow = mix(vec3(.7, .05, .005), vec3(2.4, 1., .2), heat * heat);
  return crust + glow * heat * (.8 + .2 * sin(time * .8 + home.x * 2. + home.y));
}
```

The pattern comes from scattered points. Every place on the ground looks for the nearest point and the second nearest. If both are equally far, you are exactly on the border between two plates. That is all, and it also gives the cracks in dry mud, the scales of a dragon and the light at the bottom of a pool. The usual name is **Voronoi** or cell noise.

The castle's version adds three things. Large noise decides where the crust is torn open and where it has been cold for a long time. A thin net of veins lies inside the plates. And the raised plates catch some violet from the sky.

In Dragonfall the plates are read from a picture that is made while the land loads, in two sizes on top of each other. The lava also has to light its shore. The rock close to the melt glows by itself, and the glow fades with the height above it, `exp(-.52*height)`. No lamp is needed for this.

## Things that glow but do not light

Here is a hard truth about real time graphics. A **point light**, a lamp that shines in all directions, has to be worked out for every pixel of every surface it might reach. Two lamps cost almost twice as much as one. And the number of lamps is built into the shader programs: when it changes, all programs have to be made again, and the picture stops for a moment.

So the first question is always: does this thing have to *light* something, or only *look* bright?

| Place | Lights you see | Real point lights |
| --- | --- | --- |
| Lanternwick, a fair with hundreds of lanterns | Lanterns, windows, halos | 1 |
| Hollow Castle, dozens of torches | Flames, windows, lava | 2 |
| Starleaf, a library in the trees | Lamps, fireflies | 2 |
| Dragonfall, a lake of lava | Lava, embers, crystals | 1, very strong |
| Starwatch, a camp | Fire, tent, lanterns | 4 |
| Jade hall | A pearl, rows of lanterns | 4, on phones 1 |

Everything else is one of these five tricks.

### 1. A colour without light

A window at night is a face with `MeshBasicMaterial`. This material ignores all lamps and simply shows its colour. If the colour is bright enough, the glow of the final picture does the rest. In the sleeping village of Starwatch it is even simpler: corners with a red value above 1 shine by themselves.

### 2. A halo card

One soft additive card in front of the lamp. It pretends that the air is lit. The 133 lanterns in the sky over Lanternwick have one each, 5.2 metres wide.

![A violet evening sky with floating lanterns, seen from a market square with bunting and paper lanterns](images/air-skylanterns.jpg)

These lanterns fly in seven groups. All lanterns of a group share the same slow sines, so they drift together like things carried by the same wind. If each one had its own way, they would look like insects.

### 3. A lantern that is drawn round

![A round paper lantern on a red post. It is bright in the middle and darker at the rim, with a flower painted on it](images/air-lantern.jpg)

The paper lanterns of Hanamori are simple shapes, but you believe that there is a flame inside. The shader compares the direction of the paper with the direction to your eye:

<!-- code: src/realms/spring.js -->
```glsl
float flicker=.982+.044*sin(lampTime*3.36+glowPhase)+.019*sin(lampTime*6.2-2.*glowPhase);
float bulb=smoothstep(.0,.982,frontLight)*exp(-6.21*h*h)*flicker;
vec3 dyed=diffuseColor.rgb*vec3(.889,.493,.312);
vec3 lit=mix(dyed,vec3(1.656,.559,.131)+diffuseColor.rgb*.334,bulb);
lit*=mix(.526,1.,smoothstep(.0,.47,frontLight))*(1.-.626*edge);
```

- `frontLight` is 1 where the paper faces you and 0 at the rim. Through the front you see the flame, and near the rim you look through more paper, so it is darker.
- `exp(-6.21*h*h)` keeps the bright spot at the height of the flame.
- `flicker` is about 6 % at most and starts at a different point for each lantern.

The bamboo rings are drawn by the shader as well. They fade out before they get thinner than a pixel, so a row of far lanterns stays calm.

### 4. Light that is baked once

A torch that never moves lights the wall in the same way every day. So work it out once and store it in the corners of the wall. This is called **baking**:

<!-- code: example -->
```js
// warmth.js: let lamps colour a shape once, and never pay for them again
import * as THREE from 'three'

export function bakeWarmth(mesh, lamps) {
  const {position, normal} = mesh.geometry.attributes
  const warmth = new Float32Array(position.count)
  const point = new THREE.Vector3(), up = new THREE.Vector3(), way = new THREE.Vector3()
  mesh.updateWorldMatrix(true, false)
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    up.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld)
    for (const {at, reach, power} of lamps) {
      const far = way.copy(at).sub(point).length()
      if (far >= reach) continue
      const facing = Math.max(0, .2 + .8 * way.dot(up) / far)
      warmth[i] += power * facing * (1 - far / reach) ** 2
    }
  }
  mesh.geometry.setAttribute('warmth', new THREE.BufferAttribute(warmth, 1))
  mesh.material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float warmth;\nvarying float vWarmth;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWarmth = warmth;')
    shader.fragmentShader = 'varying float vWarmth;\n' + shader.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .42, .12) * vWarmth;`)
  }
}
```

Now the number of torches costs nothing. Look at the wall in the example picture above: both warm spots are baked. The mesh needs enough corners, because the light can only change from corner to corner.

The castle does the same for all its masonry, with one more question. Torches in the hall must not light the yard through the wall:

<!-- code: src/realms/castle.js -->
```js
for(const t of near){
  const dx=t.x-x,dy=t.y+.4-y,dz=t.z-z,d=sqrt(dx*dx+dy*dy+dz*dz)
  if(d>=t.R||t.room!==room)continue
  const facing=(dx*N.getX(i)+dy*N.getY(i)+dz*N.getZ(i))/(d+.01)
  sum+=t.power*max(0,.22+.78*facing)*(1-d/t.R)**2
}
```

`.22+.78*facing` lets some light reach faces that look away. In truth it would come from other walls. `(1-d/t.R)**2` ends softly at the reach of the torch and never in a hard circle.

### 5. A patch of light on the ground

Under each hearth lies a flat additive card on the wet slabs, stretched and broken up by noise. You read it as a reflection. On hills a flat card would sink into the slope, so `spill()` in [farlands.js](../src/scenery/farlands.js) builds the patch from the ground function: a small net of corners, each two centimetres above the land.

### And one lamp that travels

Some light must be real, because it has to fall on you. The castle has one such lamp for all its hearths. In each picture it goes to the hearth that is nearest to the camera:

<!-- code: src/realms/castle.js -->
```js
for(const [u,h,v] of hearths){
  const g=(p.x-u)**2+(p.z-v)**2
  if(g<gap){gap=g;candleLight.position.set(u,h+.6,v)}
}
candleLight.intensity=(18+sin(9*t))*(1-T.MathUtils.smoothstep(gap,1,18))
```

`gap` is the distance multiplied by itself, so the lamp is dark at about four metres (`18` is a little more than 4 × 4). When it jumps to another hearth, it is dark, and nobody sees the jump. The fair in Lanternwick does the same with one lamp for all its market stands. It goes to the counter where you stand.

## Embers, petals and bubbles

All of them are the `age` formula with a different path. Here are the three kinds of fire in the lava lake of Dragonfall, in one draw:

<!-- code: src/realms/nest.js -->
```glsl
if(traits.x<.5){
  p.x+=age*7.+1.4*sin(time*1.46+traits.z);
  p.y+=age*(28.+19.*pulse);
  p.z+=sin(age*5.+traits.z);
  heat=vec4(1.,.37,.08,force);
}else if(traits.x<1.5){
  float h=2.+4.*fract(traits.z*.71)+3.*sin(.53*time+traits.z*.022)+7.*pulse;
  p.y+=max(1.,h)*age*(1.-age)*4.;
  p.x+=age*4.*sin(traits.z);p.z+=age*3.*cos(traits.z);
  s.y*=1.+3.6*abs(1.-2.*age);
  heat=vec4(1.6,mix(.95,.3,age),mix(.3,.03,age),1.-age*age);
}else heat=vec4(1.,.23,.02,.33+.05*sin(time+traits.z));
```

- **Kind 0, cinders:** they rise up to 28 metres and are carried to the side. `sin(age*π)` is zero at both ends, so they come and go softly.
- **Kind 1, fountains:** `age*(1.-age)*4.` is the curve of a thrown stone. It is zero at the start, one in the middle and zero at the end. The card is stretched when it is fast and round at the top, where it stands still for a moment.
- **Kind 2, glow:** very large, very faint cards above the fountains.

`pulse` is a number that rises when the elder dragon breathes. Everything in the land knows it: the cracks, the smoke and the fountains.

**Petals** need one thing more than sparks. They tumble. Each petal turns around two axes at once, at speeds that have no common beat (5 and 7), and its colour changes with the turn, as if light fell on one side:

<!-- code: src/realms/spring-air.js -->
```glsl
float phase=fract(start.y+t*.063),a=6.28318*phase+start.z;
vec3 p=vec3(start.x+5.*sin(a),3.027+(1.-phase)*12.,start.z+1.24*cos(a*3.));
if(abs(p.x)<16.1&&p.z>2.&&p.z<24.)p.y-=27.;
vec3 leaf=position*start.w;
leaf.xy=mat2(cos(a*5.),sin(a*5.),-sin(a*5.),cos(a*5.))*leaf.xy;
leaf.yz=mat2(cos(a*7.),sin(a*7.),-sin(a*7.),cos(a*7.))*leaf.yz;
tint=mix(vec3(1.,.32,.517),vec3(1.,.874,.965),.47+.47*sin(a*8.));
```

About 2500 petals fall in the whole valley (1400 on a phone), and none of them exists for the program. The line with `p.y-=27.` puts those that would fall through the roof of the main house under the ground. A test for each picture would be more exact, but this is one line and costs nothing.

**Bubbles** in the Blue Deep grow a little while they rise, as real ones do, since the pressure falls. **Snow** and the dust of the High Road live in a box around the camera, see [chapter 11](11-skies-clouds-and-weather.md#snow-and-rain-that-are-always-where-you-are).

**Books** fly between the trees of Starleaf. There are 69, one draw. The covers are fixed at the spine, and the shader lifts each point by its distance from the spine:

<!-- code: src/realms/wood.js -->
```glsl
float a=time*3.31+instanceMatrix[3].x;
transformed.y+=abs(position.x)*(.3+.292*sin(a));
transformed.z+=.089*abs(position.x)*sin(a);
```

`abs(position.x)` does it. At the spine it is zero, at the edge of the cover it is large, on both sides. One line, and a book has wings. Their way through the forest is worked out by the program, because one of them has to come to you.

## Soft edges

A flat card that touches the ground shows a straight line where it goes in. You have seen this in many games. There are four ways to avoid it, from cheap to exact.

**Fade by height.** The card knows how high it is above the ground. The broad glow over the lava uses `smoothstep(.1,6.,lift)`: nothing at the surface, all of it at six metres. This is enough for most smoke and glow.

**Fade by life.** Smoke that is transparent when it is born has no edge at the chimney.

**Fade near the eye.** A card right before the camera covers everything and shows how flat it is. Almost every shader here has something like `smoothstep(1., 3., distance)` in it.

**Ask how much room there is.** The exact way. First the solid land is drawn, and its depth is kept as a picture. Then the card can compare: how far is the wall behind me, how far am I? If there is little room between, fade.

<!-- code: example -->
```glsl
uniform sampler2D depthMap;   // the depth texture of the finished land
uniform vec2 page;            // size of the picture in pixels
uniform float near, far;      // from the camera

float metres(float z) { return near * far / (far - z * (far - near)); }

// 1 in open air, 0 where the card touches something solid.
float room(float soft) {
  float behind = metres(texture2D(depthMap, gl_FragCoord.xy / page).r);
  float mine = metres(gl_FragCoord.z);
  return clamp((behind - mine) / soft, 0., 1.);
}
```

Multiply the alpha of the card by `room(.5)`, and it fades within half a metre of anything solid. The depth picture must come from a finished drawing that does not contain the cards. You cannot read a picture while you are painting into it.

The spells use exactly this. In [ink.js](../src/adventure/light/ink.js) it looks like so:

<!-- code: src/adventure/light/ink.js -->
```glsl
float gap(){
  if(hasDepth<.5)return 99.;
  float z=texture2D(depthField,gl_FragCoord.xy/page).r;
  return reach.x*reach.y/max(reach.y-z*(reach.y-reach.x),1e-4)-1./gl_FragCoord.w;
}
float room(float soft){return clamp(gap()/soft,0.,1.);}
```

[Chapter 17](17-spells-and-effects.md) shows what else the spells do. The lands themselves mostly get along with the first three ways.

## What it costs

The number of cards is almost never the problem. **The area is.** 2000 fireflies with 5 pixels each are nothing. Ten smoke cards that each fill the screen are ten full pictures on top of each other.

| Rule | How it is done here |
| --- | --- |
| Few draws | All fireflies, all torches, all sparks: one draw each |
| No work in the program | Only the time value changes |
| No huge cards before the eye | Fade below 1 to 4 metres, and a largest size for points |
| Fewer on phones | 46 sparks and not 90, 1400 petals and not 2500, 28 flame steps and not 60 |
| Nothing in the far distance | Fade out at 20 to 90 metres, depending on size |
| Few lamps | One travelling lamp in place of many |

One thing is easy to forget: things that move in the shader confuse the program. It decides what is in view from the place it knows, and that is where the thing was at the beginning. If your sparks vanish when you turn, set `frustumCulled = false`, or make the known sphere larger, as the meadow lights do.

## Try it

Start the explorer with `npm start` and reload after each change.

1. **A windy night.** In [fire.js](../src/real/fire.js), change the `4` at the end of the line with `gust.value=pow(` to `1`. Open <http://localhost:4173/?land=stars> and walk to the camp. The gust now blows most of the time. See how flame, smoke and light all follow.
2. **A cold fire.** In the same file, in `ember`, swap the first and the last part, so that it reads `vec3(pow(t,5.6)*.55,pow(t,2.7)*1.55,pow(t,1.15)*3.4)`. The coals glow blue. The flame stays orange, because it has its own colours. Can you find them?
3. **Fireflies that never rest.** In [starwatch.js](../src/scenery/starwatch.js), in `fireflies`, change `smoothstep(-.54,.9,sin(2.4*t))` to `1.`. Compare the feeling of the meadow. Then set it back.
4. **Hot lava, cold lava.** In [castle.js](../src/realms/castle.js), in `storm`, change `smoothstep(.44,.68,broad` to `smoothstep(.24,.4,broad`. Open `?land=castle` and look over the wall. More of the crust is torn open.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Square edges around a flame | The glow is not zero at the edge of the card | Let it end before the edge: `max(0., 1. - length(at))` |
| Square holes in smoke | Cards write their depth | `depthWrite: false` |
| Sparks jump back | Visible at age 0 or 1 | Fade in and out with `sin(age * 3.14159)` or two `smoothstep` |
| All particles move in the same beat | The same phase for all | A random number for each, and speeds that differ |
| Smoke is invisible | Additive blending with a dark colour | Normal blending |
| Fire is pale by day | Added light on a bright sky | Darker background, or premultiplied blending |
| A straight line where glow meets the ground | A flat card cuts into the land | Fade by height, or `room` |
| Everything vanishes when you turn | The program thinks it is out of view | `frustumCulled = false` |
| A short stop when a torch is lit | One more real lamp: all shaders are made again | Keep the number of lamps fixed, change only the strength |
| The lantern looks like a painted egg | Even brightness | Bright toward the eye, darker at the rim |
| The game slows down inside smoke | Many large cards on top of each other | Fewer cards, and fade near the eye |

**Next:** [13. Buildings and props](13-buildings-and-props.md)
