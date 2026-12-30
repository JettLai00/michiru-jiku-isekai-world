# 5. Light and shadow

This chapter explains the light of Ardora: one sun, one sky, a coloured haze and two shadow maps. It gives you the real values of all fourteen lands, the reasons behind them, and a small program of your own to start from. Light is the cheapest thing you can improve. Good light on simple shapes looks better than plain light on fine shapes.

![A great sword stands in a rock on a hill of golden grass. The low sun shines from behind red trees, and floating islands fade into orange haze](images/look-low-sun.jpg)

**In short**

- Every land has **one sun** that throws shadows and **one sky light** that does not. The sun gives shape, the sky gives colour to everything the sun does not reach.
- The sun stands **in front of you and to the left** when you enter a land. You see lit edges and long shadows that come towards you.
- The **haze has a colour**, and it is the colour of the sky near the horizon. It makes near and far.
- The big **shadow map is drawn once** and kept. A second, tiny one follows the travellers.
- Where trunks and walls meet the ground, a **soft dark ring is baked** into a small picture when the land is built.
- A land is a **palette of six colours**: haze, sun, sky, earth, shade and rim.

**Files**

| File | What it does |
| --- | --- |
| [src/world.js](../src/world.js) | Creates sun, sky light, haze and the big shadow map |
| [src/regions.js](../src/regions.js), `src/realms/*-data.js` | Names and data of the lands; the later six carry their light values here |
| [src/cast/sunlight.js](../src/cast/sunlight.js) | Small moving shadow, baked contact, cloud shade, sky fill |
| [src/real/night.js](../src/real/night.js) | Sky and mountains of the natural night |
| [src/real/light.js](../src/real/light.js) | How each surface answers the light ([chapter 6](06-painted-surfaces.md)) |
| [src/scenes/throne.js](../src/scenes/throne.js), [src/adventure/vault.js](../src/adventure/vault.js) | Light in rooms |

## One sun and one sky

Look at a white wall outside on a clear day. The side in the sun is warm. The side in the shade is not black: it is lit by the whole blue sky, and from below by light that comes back from the ground. Two lights are enough to say all this.

| Only the sun | Only the sky | Both |
| --- | --- | --- |
| ![The hill of Lake Aster lit by the sun alone: the windmill and the arch turn almost black](images/look-only-sun.jpg) | ![The same hill lit by the sky alone: everything is visible, but flat, and nothing throws a shadow](images/look-only-sky.jpg) | ![The same hill with both lights: warm grass, readable white mill, shadows on the path](images/look-both-lights.jpg) |

The first picture is the surprise. We look towards the sun here, so the sides that we see are in shade, and without the sky they are black. **Most of what you see in Ardora is lit by the sky.** The sun draws the edges and the shadows.

In three.js the sun is a `DirectionalLight`: all its rays are parallel, as if it were endlessly far away. The sky is a `HemisphereLight`: a colour from above, a colour from below, and a soft mix for everything in between. It costs almost nothing, because it is one line of arithmetic for each pixel.

This is the part of `makeWorld` that places the sun:

<!-- code: src/world.js -->
```js
  if(region===5)sun.position.set(-58,155,-131)
  else if(region===6)sun.position.set(-145,190,-50)
  else if(sky)sun.position.set(-128,90,-220)
  else sun.position.set(-160,155,-110)
```

`region` is the number of the land, counted from 0 (5 is the Cobalt Line, 6 is Crown Vale). For a `DirectionalLight` only the direction from the position to the middle of the world matters for the light. The distance matters for the shadow map, see below.

Lands added later bring their own colours as data. This is Lanternwick in [village-data.js](../src/realms/village-data.js):

<!-- code: src/realms/village-data.js -->
```js
  startPitch:-.163,fog:[0xffab84,.0061],sun:[0xffbf81,2.38],hemi:[0xffdac2,0x9987b1,1.69],
```

`fog` is colour and density, `sun` is colour and strength, `hemi` is sky colour, earth colour and strength.

### Where the sun stands, and why

You arrive in a land at `z = 72` and look towards smaller `z`. So "ahead" is minus z and "left" is minus x.

| Land | Position | Height above the horizon | Left of straight ahead | A post of 1 m throws a shadow of |
| --- | --- | --- | --- | --- |
| Most lands | -160, 155, -110 | 39° | 55° | 1.25 m |
| Sunreach Isles | -128, 104, -176 | 26° | 36° | 2.1 m |
| Skysea | -206, 128, -128 | 28° | 58° | 1.9 m |
| Cobalt Line | -58, 155, -131 | 47° | 24° | 0.9 m |
| Crown Vale | -145, 190, -50 | 51° | 71° | 0.8 m |

Three things follow from "ahead and to the left":

1. **Things are lit from behind.** Trees and towers get a bright edge, and leaves glow, because light shines through them. Photographers call this back light.
2. **Shadows run towards you**, across the path. They show the shape of the ground.
3. **You see light and shade on the same object.** With the sun behind you, everything is lit from the front and looks flat.

A low sun tells of evening (Sunreach), a high sun of noon (Crown Vale). Between 25° and 50° is a good range. Below that, hills swallow the paths in shadow. Above it, shadows hide under the things that throw them.

[sunreach.js](../src/scenes/sunreach.js) and [skysea.js](../src/scenery/skysea.js) move the sun again when they build their land, so that it fits the sun you see in the sky. If you paint a sun into your sky, put the light in the same place. People notice when shadows point the wrong way, even if they cannot say what is wrong.

## Haze with a colour

Far mountains are pale and blue because there is air between you and them. In a game this air does three jobs. It separates near from far, it ties all colours of the picture together, and it hides the end of the world.

| Without haze | With haze |
| --- | --- |
| ![Lake Aster without haze: the forest and the castle behind the lake are as dark and sharp as the grass in front](images/look-haze-off.jpg) | ![Lake Aster with haze: the castle and the forest are pale and blue, and the windmill in front stands out](images/look-haze.jpg) |

In the left picture the castle competes with the windmill. In the right one it is clear what is near.

three.js calls it fog. Ardora uses `FogExp2`, which grows slowly at first and then fast:

```text
share of haze = 1 - e^-(density × distance)²
```

A good way to choose the density: decide at which distance half of the colour should be haze. Then

<!-- code: example -->
```js
// Half of the colour is haze at this distance, in metres.
const density = distance => Math.sqrt(Math.LN2) / distance

scene.fog = new THREE.FogExp2(0xb4d7f1, density(434)) // Lake Aster
```

`distance` runs from 82 metres in the forest of the Starleaf Archive to 724 metres at the open sea of the Cobalt Line. A forest needs thick air, because the trees behind trees must become a soft wall. An open view needs thin air.

Two rules matter more than the number:

- **The haze has the colour of the sky at the horizon.** Then far things melt into the sky and there is no visible edge. In Ardora many sky and water shaders read `scene.fog.color` themselves, so both change together.
- **Never use grey.** Orange haze makes an evening, violet haze makes a sad castle, and pale pink haze makes spring. It is the strongest single colour of a land.

## The light of all lands

These are the values that are really used after a land is built. Some lands start from the table in `world.js` and change it in their own files. "Half" is the distance at which half of the colour is haze.

| Land | Haze | Density | Half | Sun | Strength | Sky | Earth | Strength |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lake Aster | `0xb4d7f1` | 0.00192 | 434 m | `0xffe7ba` | 2.28 | `0xe2f3ff` | `0xcfb2ae` | 1.86 |
| Sunreach Isles | `0xff9569` | 0.00266 | 313 m | `0xffa860` | 2.75 | `0xf2b6c4` | `0x9a6a86` | 1.42 |
| The Veil | `0x283264` | 0.00192 | 434 m | `0x9cefff` | 1.45 | `0x86a2d6` | `0x4c5688` | 1.16 |
| Skysea | `0x9dbfe2` | 0.0019 | 438 m | `0xfff3cb` | 2.3 | `0xe2f3ff` | `0xa6b6e2` | 1.86 |
| Blue Deep | `0x095488` | 0.0066 | 126 m | `0xb5ffff` | 2 | `0x71e0ff` | `0x7476ca` | 1.72 |
| Cobalt Line | `0xa4dafa` | 0.00115 | 724 m | `0xfff0ce` | 2.42 | `0xe2f3ff` | `0xcfb2ae` | 1.86 |
| Crown Vale | `0xc0dfef` | 0.00124 | 671 m | `0xffedbb` | 2.55 | `0xe2f3ff` | `0xcfb2ae` | 1.86 |
| Starwatch | `0x4b689b` | 0.00129 | 645 m | rgb 1.45, 1.92, 2.75 | 0.63 | `0x7799ff` | `0x353151` | 0.95 |
| The Hollow Castle | `0x6b527b` | 0.0047 | 177 m | `0xb9c8ff` | 1.59 | `0xb5c4ff` | `0xb75d74` | 1.24 |
| Dragonfall Caldera | `0xe79088` | 0.0037 | 225 m | `0xffdac0` | 2.05 | `0xc5d9ff` | `0xff855b` | 1.52 |
| Lanternwick | `0xffab84` | 0.0061 | 136 m | `0xffbf81` | 2.38 | `0xffdac2` | `0x9987b1` | 1.69 |
| Aurorafall Fjord | `0x527aaf` | 0.00172 | 484 m | `0xb7dbff` | 1.96 | `0xa6c8ff` | `0x826ac6` | 1.32 |
| Hanamori Springs | `0xfad9dd` | 0.0044 | 189 m | `0xffdfb4` | 2.47 | `0xfff0ea` | `0xada5ce` | 1.76 |
| The Starleaf Archive | `0x2c405f` | 0.0101 | 82 m | `0xa9c6f2` | 1.91 | `0x9db8e2` | `0x5b4c44` | 1.5 |

Notes:

- **Starwatch** uses numbers above 1 for the moon colour. Its strength is only 0.63, so the product is a cold white with much blue: `world.sun.color.setRGB(1.45,1.92,2.75)` in [starwatch.js](../src/scenery/starwatch.js).
- **Sunreach, the Veil, Skysea, Hanamori Springs and the Starleaf Archive** change values from the base table in their own files ([sunreach.js](../src/scenes/sunreach.js), [veil.js](../src/scenes/veil.js), [skysea.js](../src/scenery/skysea.js), [spring.js](../src/realms/spring.js), [wood.js](../src/realms/wood.js)).
- **Dragonfall Caldera** is the only land with a second directional light: a cold one from behind you on the right, colour `0xaccfff`, strength 1.78, without shadow. In the source it is called `rim`. It puts a cool light on the sides that the warm sun leaves dark.
- **The Hollow Castle** lets the sun flash: for a moment lightning adds up to 2.27 to its strength.
- **The High Road** blends haze and dyes from land to land while you travel. Its sun is stronger (3.5 by day) and its sky weaker (1.16), so that shade has a clear shape. Both sink in the night districts ([weather.js](../src/adventure/weather.js)).

The strength of a light in three.js is divided by π inside the material. A sun of 2.28 on a white wall that faces it adds about 0.73, and the sky adds more on top. The sum may be brighter than the screen can show. That is fine, because the final picture is exposed like a film. See [chapter 7](07-the-final-picture.md#the-film-curve).

## Choosing a palette for a land

![A chart with one row for each of the fourteen lands and six colours in each row: haze, sun, sky, earth, shade and rim](images/look-palettes.jpg)

Read the rows of this chart. Every land has a warm side and a cool side, and the two are never equally strong.

1. **Start with the haze.** Ask what time it is and what the air is like. Take the colour of the sky a little above the horizon.
2. **Choose the sun from the same family, but lighter.** Day suns are cream, not white: `0xffe7ba`, `0xfff0ce`. Yellow that you can name as "yellow" is already too much.
3. **Choose the sky light.** It fills the shade. Outside by day it is a very pale blue. For evening it takes the pink of the clouds.
4. **Choose the earth light.** It reaches the undersides. It should look like the ground: warm beige over a meadow, orange over lava (`0xff855b` in the caldera), cool lilac over a sea of clouds (`0xa6b6e2` in Skysea).
5. **Give the shade a colour.** Blue or violet, darker than the haze. Shade that is only darker looks dirty. How it is used stands in [chapter 6](06-painted-surfaces.md#shade-has-a-colour).
6. **Give the rim a colour that is far away from the shade.** Warm rim on cool shade (Lake Aster, the castle), or glowing cyan on blue (the Veil, Blue Deep, the fjord).
7. **Then add one small opposite.** Lanternwick is all orange and brown, and its fountain is blue. The forest is blue, and its lamps are gold. In [wood.js](../src/realms/wood.js) a comment says it: "Slate moonlight and warm earth bounce, so lamplight is the only gold."

A useful test: make the picture very small, like a postage stamp. You should still know which land it is.

## The big shadow map: drawn once

A shadow map is a picture taken from the place of the sun. It stores only distances. When a point of the land is drawn, the shader asks: is something nearer to the sun than I am? Then I am in shadow.

| Without shadows | With shadows |
| --- | --- |
| ![A lantern on a snow hill without shadows: it seems to float on the white surface](images/look-shadow-off.jpg) | ![The same lantern with its shadow: long blue shapes lie over the snow and show its slope](images/look-shadow.jpg) |

Usually this picture is drawn again for every frame, and that means drawing the whole land twice. In Ardora hills, trees and houses do not move. So the map is drawn **once**, for the first frame, and kept:

<!-- code: src/world.js -->
```js
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(party?(mobile?1024:2048):3072)
  Object.assign(sun.shadow.camera,{left:-119,right:119,top:119,bottom:-119,near:70,far:444})
```

- `autoUpdate=false` stops the drawing in every frame. `needsUpdate=true` asks for it one time.
- `party` is the pair of travellers. In the game the map has 2048 × 2048 points on a computer and 1024 × 1024 on a phone. Without travellers, as in the explorer and in the pictures of this guide, it has 3072 × 3072.
- The camera of the sun covers a square of 238 metres, the whole valley. One point of the 2048 map is about 12 centimetres wide, on a phone 23 centimetres.
- `near` and `far` are measured from the sun. The sun stands about 249 metres away, so 70 to 444 holds the valley with some room. A tighter range gives finer depth steps.

Two small numbers keep the shadow from going wrong:

<!-- code: src/world.js -->
```js
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.052;sun.shadow.radius=2
```

One point of the map stands for a patch of ground, and the patch is tilted. Half of it lies a little behind the stored distance, and the surface shades itself in stripes. `bias` moves the comparison a little towards the sun. `normalBias` moves the tested point 5 centimetres out of the surface, along its normal (the direction in which the surface looks). Too much of both, and the shadow lets go of the foot of the wall. `radius` is the softness: five samples are spread over two points of the map, turned differently for each pixel.

Because the map is drawn once, swinging leaves have a still shadow. Hardly anybody notices.

| Place | Width of the map | Remark |
| --- | --- | --- |
| Lands, vault, train | 238 m | Drawn once |
| Throne hall | 68 m | The hall is small, so its shadows are finer |
| High Road | 300 m, on phones 210 m | Too long for one map. It follows you and is drawn again after each 38 metres |

The road needs one more trick. When a shadow map moves, its points land in slightly different places and all edges shiver. `shine` in [highroad.js](../src/adventure/highroad.js) therefore moves it only in whole points:

<!-- code: src/adventure/highroad.js -->
```js
    const step=reach*2/sun.shadow.mapSize.x,u=Math.round(light.x/step)*step,v=Math.round(light.y/step)*step
```

## The small shadow that walks with you

A map that is drawn once cannot hold somebody who walks. So there is a second map, only for Michiru and Jiku. It is made in `travellingShadow` in [sunlight.js](../src/cast/sunlight.js), and it is as small as a stamp:

| Value | Computer | Phone |
| --- | --- | --- |
| Size | 288 × 288 | 144 × 144 |
| Area | 6 × 6 m around her | the same |
| Width of one point | 2 cm | 4 cm |
| Drawn at most | 38 times a second | 18 times a second |

How it works:

1. A camera stands 6 metres from her, on the side of the sun, and moves along with her in every frame.
2. A second, empty scene holds copies of the skinned parts. A copy shares the geometry and the skeleton with the original, so it costs no memory and is always in the same pose. Ink outlines, eyes and sparks are left out.
3. Between two drawings the old picture is used, unless she has moved more than 55 centimetres.
4. Every surface nearer than 14 metres to the camera looks into the map with four samples and gets up to 55 % darker.

<!-- code: src/cast/sunlight.js -->
```glsl
  if(dayStrength>0. && dot(vViewPosition,vViewPosition)<196.){
    vec3 q=(dayTransform*vec4(dPos,1.)).xyz*.5+.5;
    q.z-=.0045;
```

`196` is 14 × 14. Comparing squares saves a square root. `dayTransform` turns a place in the world into a place on the small map.

This shadow is switched off in Performance mode and when a struggling device has lowered its resolution below 76 %. You do not see it in the explorer, because the characters are not part of this repository.

If your game has one hero, copy this idea. A sharp shadow under the feet does more for "she stands on the ground" than a better shadow anywhere else.

## Baked contact: the dark ring at the foot

Where a trunk meets the grass, little light gets in. A shadow map does not show this, and a trunk without it looks as if it were placed on the ground instead of growing from it.

`footings` in [sunlight.js](../src/cast/sunlight.js) paints these places once, into a small picture of the land from above. It uses the same list of circles that keeps you from walking through things (the obstacles).

![A plan of Lanternwick from above on pale paper: soft dark discs stand where houses, the fountain, trees and stalls touch the ground](images/look-footings.jpg)

This is that picture for Lanternwick. You can see the houses around the square, the round fountain in the middle and the row of posts along the path.

The heart of it, slightly shortened:

<!-- code: src/cast/sunlight.js -->
```js
    const radius=Math.max(.08,r-.28),extent=radius*1.52+.41
    // …
    const strength=Math.min(1,.3+radius*.73)
    // …
        const f=1-T.MathUtils.smoothstep(distance,radius*.48,extent)
        const index=2*(i*n+j)
        const a=255*strength*f
        if(a<=data[index])continue
        data[index]=a
        data[index+1]=T.MathUtils.clamp(Math.round((y+32)*2),0,255)
```

- `extent` is how far the ring reaches: one and a half times the radius plus 41 centimetres.
- `strength` is lower for thin things. A post makes a weak ring, a house a strong one.
- `smoothstep` is a soft ramp from 0 to 1. Here it runs from half the radius to the end of the ring.
- If two rings meet, the darker one stays. They are not added, because that would make black blots.
- The second number stores the **height** of the ground there. This is what keeps a bridge clean when a pillar stands below it.

The picture has 640 × 640 points for 224 metres (384 × 384 on phones), so one point is 35 centimetres wide. That is enough, because the ring is soft. In the shader the ring fades out between 0.2 and 2.3 metres of height difference, and takes away at most 43 % of the light. It costs one texture read, however many trees there are.

It is a quiet effect. You notice it when it is missing. A second, finer kind of contact shade is made from the finished picture, see [chapter 7](07-the-final-picture.md#2-contact-shade).

## Clouds that pass over the ground

Stand on a hill on a windy day and watch the light. Large soft patches move over the land. In Ardora this is one texture read and a ramp:

<!-- code: src/cast/sunlight.js -->
```glsl
    vec2 driftUv=(dPos.xz+vec2(1.03,.71)*dPos.y+vec2(.52,-.24)*dayTime)*.00081;
    float skyField=texture2D(dayNoise,driftUv).r;
    dCloud-=dayCloud*smoothstep(.46,.78,skyField);
```

- `dPos` is the place in the world. The noise lies over the land like a sheet of 1235 metres (1 ÷ 0.00081) and drifts by 0.57 metres a second.
- `vec2(1.03,.71)*dPos.y` leans the sheet with the direction of the sun, so a tower is shaded in the right place.
- `dayCloud` is 0.31: a cloud takes at most 31 % of the sunlight. It does not touch the light of the sky.

Only lands with an open day sky have it: numbers 0, 1, 3, 5, 6, 10, 11 and 12 in the list. In all others it is 0.

## Light from the sky and back from the ground

The plain `HemisphereLight` is too even. The shared light bends it in two steps. First, faces that look down get a warmer light and faces that look up a cooler one. `dUp` is 0 for a face that looks down and 1 for one that looks up:

<!-- code: src/cast/sunlight.js -->
```glsl
  vec3 dFill=mix(vec3(.89,.76,.72),vec3(.86,.96,1.075),dUp);
  outgoingLight+=reflectedLight.indirectDiffuse*(dFill-1.);
```

Then [light.js](../src/real/light.js) opens the sky further for faces that look up. Together the light of the sky is multiplied like this (red, green, blue):

| | Face looks up | Face looks down |
| --- | --- | --- |
| By day | 1.24, 1.53, 1.93 | 0.94, 0.81, 0.77 |
| Starwatch, night | 0.92, 1.02, 1.14 | 0.39, 0.26, 0.22 |

So a flat roof in the shade gets a clear blue, and the underside of a bridge stays warm and darker. This is a cheap stand-in for real bounced light, and it works because the eye knows this pattern from outside.

## Night

There are two kinds of night in Ardora.

**A coloured night** is only a palette. The Veil, the castle, the fjord and the forest are dark lands, but their sun is still strong (1.45 to 1.96). It is only blue. The haze is dark and full of colour, and small glowing things bring the bright spots. This is the way to choose if people have to walk and fight there.

**The natural night** of Starwatch is really dark:

![A tent with a campfire on a mountain at night. The Milky Way stands over snowy peaks, and the fire colours the grass around it orange](images/look-night.jpg)

- The moon has a strength of 0.63 and the sky light 0.95.
- `world.night` is true, and with it the surfaces change: leaves keep only 62 % of their brightness and 55 % of their colour, and undersides get half of the sky light. Eyes see less colour in the dark, so the picture shows less.
- The camera opens up. The exposure is 1.02 instead of about 0.76, and the colour share of all surfaces (`chroma`) is 0.76 instead of about 0.94.
- Warm light comes from a few small point lights: the fire, the lamp in the tent, two lanterns. They look strong because everything else is dark and blue.

[night.js](../src/real/night.js) holds the sky with the band of the Milky Way and the material of the distant mountains. Those mountains are far outside of the shadow map, so their shader works out moonlight, snow and cold air by itself. [Chapter 11](11-skies-clouds-and-weather.md) is about skies.

The mistake most people make is a night that is simply black. A dark blue sky light, a cold edge from the moon and two or three warm lamps are enough.

## Rooms

Indoors there is no sky. Three rooms are worlds of their own:

| Room | Sun | Sky light | Haze | What really lights it |
| --- | --- | --- | --- | --- |
| Vault of Tides | 0.42, from high above | 1.86 | `0x16244e`, 0.0215 (half at 39 m) | Lamps baked into the stone |
| Throne Hall | 2, kept out by a roof | 0.62 | `0x095488`, 0.0066 | Light worked out in each material, and a pearl |
| Luggage Train | as outside, 2.42 | 1.86 | `0xa4dafa`, 0.00115 | It is an open roof, so it is day |

![The throne hall under the sea: red pillars, golden lanterns and a green jade floor that mirrors a great round window](images/room-throne.jpg)

In the throne hall the sun would shine through the roof, because nobody modelled a thick roof. So there is a lid that only the sun can see:

<!-- code: example -->
```js
// Invisible for the camera, but it throws a shadow.
const lid = new THREE.Mesh(
  new THREE.BoxGeometry(30, 0.3, 40),
  new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
)
lid.position.y = 12
lid.castShadow = true
scene.add(lid)
```

`colorWrite: false` means the lid draws no colour, `depthWrite: false` means it hides nothing. In the shadow map it is there.

Rooms with many lamps do not use many lights. In three.js the **number** of lights is written into every shader. Forty lamps would mean forty sums for each pixel. In the vault each corner of the masonry works out once what it gets from all lamps, and stores the result (`bake` in [vault-craft.js](../src/adventure/vault-craft.js)). A few real point lights remain for the things that move. [Chapter 14](14-rooms-of-their-own.md) goes through the rooms.

For the same reason a lamp is never added, removed or hidden while you play. Its strength goes to 0 instead. If the number of lights changes, three.js has to build all shaders again, and the picture stands still for a moment.

## A small land of your own

This is a complete example with a sun, a sky, haze and a shadow map that is drawn once. The next two chapters go on with it: [chapter 6](06-painted-surfaces.md#your-own-painted-light) paints its surfaces and [chapter 7](07-the-final-picture.md#a-lens-of-your-own) puts a lens in front of it.

![A simple valley with three columns, round trees, two lamps and pale cone mountains. Every column throws a shadow over the grass](images/look-example-light.jpg)

Make a folder with these three files. `index.html`:

<!-- code: example -->
```html
<!doctype html>
<meta charset="utf-8">
<style>body { margin: 0 } canvas { display: block }</style>
<canvas></canvas>
<script type="importmap">
  { "imports": { "three": "https://unpkg.com/three@0.187.0/build/three.module.js" } }
</script>
<script type="module" src="main.js"></script>
```

`little-land.js`:

<!-- code: example -->
```js
import * as THREE from 'three'

// A small valley: enough things to see what light does.
export function littleLand(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 400)
  camera.position.set(7, 3.4, 13)
  camera.lookAt(-1, 2, -4)

  // 1. The sun: warm, strong, half high, from the left side.
  const sun = new THREE.DirectionalLight(0xffe0a8, 2.6)
  sun.position.set(-54, 42, 8)

  // 2. The sky: a blue lamp from above and a warm one from below, both without shadow.
  const sky = new THREE.HemisphereLight(0xdcecff, 0xc9a9a0, 1.7)
  scene.add(sun, sky)

  // 3. The haze: the colour of the sky just above the horizon.
  scene.fog = new THREE.FogExp2(0x9ccbee, 0.0085)
  scene.background = new THREE.Color(0x9ccbee)

  // 4. One shadow picture, drawn once, because nothing here moves.
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 140 })
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.05

  function add(geometry, color, x, y, z) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color }))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }

  // The ground, with a few soft folds.
  const ground = new THREE.PlaneGeometry(400, 400, 160, 160).rotateX(-Math.PI / 2)
  const p = ground.attributes.position
  const fold = (x, z) => 0.35 * Math.sin(x * 0.21) + 0.3 * Math.cos(z * 0.24 + x * 0.1)
  for (let i = 0; i < p.count; i++) p.setY(i, fold(p.getX(i), p.getZ(i)))
  ground.computeVertexNormals()
  add(ground, 0x7f9a4e, 0, 0, 0).castShadow = false

  // Columns, trees, boulders and hills that stand in the haze.
  for (const [x, z] of [[-4, 0], [-1, -4], [3, -7]]) {
    add(new THREE.CylinderGeometry(0.55, 0.65, 5, 32), 0xe9dcc6, x, 2.5, z)
    add(new THREE.CylinderGeometry(0.95, 0.8, 0.4, 32), 0xe9dcc6, x, 5.1, z)
    add(new THREE.CylinderGeometry(0.9, 1.05, 0.5, 32), 0x3f63b5, x, 0.35, z)
  }
  for (const [x, z, r, c] of [[-9, -5, 2.2, 0xd8542c], [7.5, -12, 2.6, 0xe8a13a], [-14, -18, 3, 0x5f9e3a]]) {
    add(new THREE.CylinderGeometry(0.22, 0.4, 4, 12), 0x5a3a2a, x, 2, z)
    add(new THREE.SphereGeometry(r, 48, 32), c, x, 4 + r * 0.6, z)
  }
  add(new THREE.SphereGeometry(1.1, 48, 32), 0x8d8a92, 1.2, 0.6, 3.5)
  for (let i = 0; i < 9; i++) {
    const far = 60 + i * 24
    add(new THREE.ConeGeometry(22 + i * 3, 20 + i * 5, 7), 0x5e7f6a, -90 + ((i * 67) % 180), 6, -far)
  }

  // Two lamps, brighter than white. Chapter 7 makes them glow.
  for (const [x, z] of [[-2.6, 3.2], [4.6, -1.5]]) {
    add(new THREE.CylinderGeometry(0.06, 0.09, 1.9, 8), 0x2a2438, x, 0.95, z)
    const lamp = add(new THREE.SphereGeometry(0.24, 24, 16), 0xffffff, x, 2.05, z)
    lamp.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.4, 1.3) })
    lamp.castShadow = false
  }
  return { renderer, scene, camera, sun, sky }
}
```

`main.js`:

<!-- code: example -->
```js
import { littleLand } from './little-land.js'

const { renderer, scene, camera } = littleLand(document.querySelector('canvas'))
renderer.setSize(innerWidth, innerHeight)
camera.aspect = innerWidth / innerHeight
camera.updateProjectionMatrix()
renderer.render(scene, camera)
```

A page with modules needs a small web server. In the folder, run `npx serve` and open the address it prints.

Read it with these questions in mind:

- The sun has a warm colour and the sky a cool one. What happens if you swap them?
- The haze and the background are the same colour. Change only one of them, and the mountains get an ugly edge.
- `sun.shadow.camera` covers 60 metres with 2048 points, so one point is 3 centimetres. Set `left`, `right`, `top` and `bottom` to 300 and look at the shadow of the lamp.

## Try it

Start the explorer (`node guide/explorer/serve.mjs`) and reload the page after each change.

1. **Turn day into evening.** In [village-data.js](../src/realms/village-data.js) set `fog:[0x5a4a8c,.0061]` and `sun:[0x9fb4ff,1.4]`. Open the explorer with `?land=village` at the end of the address. The far houses and hills stand in violet dusk at once. The trees near you stay warm, because the light from the sky (`hemi`) is still pink. The sky keeps its evening colours, because it is painted by a shader of its own ([chapter 11](11-skies-clouds-and-weather.md)).
2. **Move the sun behind you.** In [world.js](../src/world.js) change the last `sun.position.set` to `(160,155,110)`. Now the windmill is lit from the front. The bright edges are gone, the leaves no longer glow, and the shadows run away from you. Put it back.
3. **See the haze work.** In the first list of densities in `world.js`, change `.00192` for Lake Aster to `.008`. The castle disappears, but the sky behind it stays clear, because the sky has no haze. So haze and sky have to be chosen together. Then try `.0005`.
4. **Peel the picture.** Press `L` in the explorer until it says "Without haze", then once more for "Without shadows". Do it in three different lands and watch what each one loses.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Everything looks flat | The sun is behind the camera, or the sky light is too strong | Put the sun ahead and to one side. Lower the sky first, not the sun |
| Shade is black | No sky light | Add a `HemisphereLight` with a strength of about two thirds of the sun |
| Shade is grey and dirty | Sky and earth light are grey | Give them colours, cool above and warm below |
| A hard line where the land meets the sky | Haze and horizon have different colours | Read both from one colour |
| Fine stripes on lit surfaces | The surface shades itself | `normalBias` 0.03 to 0.06, then a little negative `bias` |
| Shadows start a little away from the wall | Too much bias | Lower it, make the shadow camera smaller |
| Shadows are coarse | The shadow camera covers too much | Fit its box to what you can see. This helps more than a bigger map |
| Shadow edges shiver while you move | The shadow camera moves by parts of a point | Round its position to whole points |
| The picture stops when a lamp is switched on | The number of lights changed | Keep the lamp and set its strength to 0 |
| Objects seem to float | No contact shade | Bake dark rings, or use the contact shade of the lens |

**Next:** [6. Painted surfaces](06-painted-surfaces.md)
