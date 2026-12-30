# 6. Painted surfaces

This chapter explains the look of Ardora that is called "living toon" in the source: real shapes and real light, gathered into a few soft steps as a painter would do it, with colour in the shade. You will see how one piece of shader code reaches every surface of a land, what it does line by line, and how to write a smaller one yourself.

| Plain three.js materials | With the materials' own patterns | With the shared light on top |
| --- | --- | --- |
| ![Sunreach with plain materials: smooth orange hills like plastic, dark trees and black grass](images/look-surface-plain.jpg) | ![The same hills with their own patterns: striped cliffs, grass and a brown path](images/look-surface-no-light.jpg) | ![The finished hills: rough grass, soft steps of light on the cliffs, trees that glow against the sun](images/look-surface-full.jpg) |

The shapes and the lights are the same in all three. Only what the surface does with the light is different. [Chapter 8](08-materials-without-images.md) is about the step from the first picture to the second. This chapter is about the step from the second to the third.

**In short**

- One function walks through the finished land and adds the **same light code to every ordinary material**. Nobody who builds a tree or a house has to think about the look.
- **Relief and grain** come from noise in world space. No texture files, no seams.
- The light of the sun is gathered into **three values**: shade, middle, full light. The edges between them are soft and follow the relief.
- **Shade has a colour** of its own in each land, and lit outlines get a fine rim.
- **Leaves let light through.** Against the sun they glow.
- With the **distance** the steps fade into plain daylight, so far hills stay calm.

**Files**

| File | What it does |
| --- | --- |
| [src/cast/sunlight.js](../src/cast/sunlight.js) | Finds all materials and adds the shared light to them |
| [src/real/light.js](../src/real/light.js) | Relief, grain, steps, coloured shade, rim, leaves |
| [src/cast/toon.js](../src/cast/toon.js) | Colours of shade and rim for each land, and the soft step `celBand` |
| [src/scenery/horizon.js](../src/scenery/horizon.js) | `noiseMap`, the one noise picture that everything reads |
| [src/scenes/index.js](../src/scenes/index.js) | The art layers; each has a `look` with `chroma` and `cel` |

## The idea

Three ways to draw a stone:

- **Like a photo.** Light runs smoothly from bright to dark. With simple shapes this looks like plastic.
- **Like a comic.** Two flat colours with a hard edge. It is clean, but a whole world of it gets tiring, and the material is lost. You cannot tell stone from cloth.
- **Like a painter of animation backgrounds.** The painter knows how real light falls, but puts it down in a few strokes: one tone for the light, one for the middle, one for the shade. The edge between them is broken by the roughness of the stone. The shade is not darker grey, it is blue or violet.

Ardora does the third. The rule in the source is short: "Keep the measured light, then gather it into painted steps whose edges follow the relief." So all the normal work of three.js stays: sun, sky, lamps, shadow map. The code only moves the result a little, at the very end.

## How one light reaches every material

three.js builds the shader of a material from named pieces, and gives you the text before it is compiled. The place for that is `material.onBeforeCompile`. You search for a line and put your own code next to it.

A tiny example, which turns everything a surface shows towards blue:

<!-- code: example -->
```js
material.onBeforeCompile = shader => {
  shader.uniforms.tint = { value: new THREE.Color(0x8490cb) }
  shader.fragmentShader = 'uniform vec3 tint;\n' + shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    'outgoingLight *= tint;\n#include <opaque_fragment>'
  )
}
```

`outgoingLight` is the sum of all light that leaves the surface. `#include <opaque_fragment>` is the line where three.js writes this sum into the picture. Code right before it has the last word, and everything is known there: colour, normal, light of the sun, light of the sky.

Ardora uses two places:

```mermaid
flowchart TD
  A[Colour of the surface] --> B[Normal: where the surface looks]
  B --> C[Relief and grain]
  C --> D[three.js adds sun, shadow, sky and lamps]
  D --> E[Shared light: sky fill, cloud shade]
  E --> F[Three steps, coloured shade, rim, leaves, contact]
  F --> G[Haze]
```

- **After `#include <normal_fragment_maps>`** the relief is added. It has to come before the light, because it changes the direction of the surface.
- **Before `#include <opaque_fragment>`** the light is gathered and coloured. The haze is added by three.js after that, so it lies over everything.

This is how `sunlight` finds the materials. It runs once, when the land is complete:

<!-- code: src/cast/sunlight.js -->
```js
  scene.traverse(o=>{
    // Apply the landscape light to masonry and props. The two
    // skinned travellers already have their own cel and outline programs.
    if(!o.isMesh||o.isSkinnedMesh)return
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      // …
      seen.add(m)
      const original=m.onBeforeCompile,program=m.customProgramCacheKey,key=program.call(m)
      // …
      m.onBeforeCompile=function(s,r){
        original.call(this,s,r)
        const hook='#include <opaque_fragment>'
        if(!s.fragmentShader.includes(hook))return
        Object.assign(s.uniforms,uniforms)
```

- `traverse` visits every object of the scene. `seen` makes sure a shared material is changed only once.
- `original.call(this,s,r)` runs the material's own changes first. A roof can paint its tiles in its own `onBeforeCompile`, and the shared light comes on top. This is why the two can be written by different people.
- `Object.assign(s.uniforms,uniforms)` gives all materials the **same** uniform objects (values that are handed to a shader). Change the colour of the shade once, and the whole land changes in the same frame.

It takes `MeshLambertMaterial`, `MeshPhongMaterial` and `MeshStandardMaterial`. It leaves out see-through materials, skinned figures and the ones that ask for it (see [below](#what-a-material-can-ask-for)). Most of Ardora is Lambert: it only knows matt surfaces, it is cheap, and matt is what a painting is.

### Why `customProgramCacheKey` is needed

Compiling a shader is slow, so three.js keeps finished ones and uses them again. To find out whether two materials may share a shader, it compares their settings **and the text of `onBeforeCompile`**. Here lies a trap. In Ardora the new function has the same text for every material, although it does different things, because its `original` is different. Without a hint three.js would give the roof the shader of the wall.

`customProgramCacheKey` is that hint. Whatever it returns becomes part of the comparison:

<!-- code: src/cast/sunlight.js -->
```js
      m.customProgramCacheKey=()=>key+(world.real?'-ardora-natural'+[region,!!world.overland,m.userData.land||0,m.userData.bump??1]:'-ardora-sunlight')
```

The key starts with the material's own key, then come the things that are written into the shader text as fixed numbers: the land and the strength of the relief. The rule is simple: **everything that changes the text must be in the key. Everything that is a uniform must not.**

## Relief and grain without a texture

| Without | With |
| --- | --- |
| ![A column in Sunreach with smooth sides, like painted plastic](images/look-relief-off.jpg) | ![The same column with relief: worn, rough stone, chipped golden bands and grain on the ground](images/look-relief.jpg) |

(For pairs like this one, the left picture was taken with a copy of the source in which only that part is taken out.)

The shape of the column is the same. Two things were added for each pixel: a small bend of the normal, and a small change of the colour. Both come from one picture of noise.

### World-space noise

Noise is a picture of soft random blotches. `noiseMap` in [horizon.js](../src/scenery/horizon.js) makes one of 512 × 512 points when a land is built. It can be repeated without a seam. Its red channel holds five layers of blotches, from 16 points wide down to 1.

Usually a texture is laid over an object with its own coordinates (UV). Then every object has to be prepared, and a long wall has other blotches than a small one. Here the **place in the world** is the coordinate. Two walls that touch have the same pattern across the joint, and nothing has to be prepared.

<!-- code: src/real/light.js -->
```glsl
float realHeight(vec3 p,vec3 n){
  vec3 w=abs(n);
  vec2 q=w.y>.55?p.xz:w.x>w.z?p.zy:p.xy;
  return texture2D(dayNoise,q*.19).r*.075+texture2D(dayNoise,q*.83+.4).r*.02;
}
```

- `p` is the place, `n` the direction of the surface. A floor reads the noise from above, a wall from its side. Without this choice the pattern would be pulled into long streaks on walls.
- The first read has a tile of 5.3 metres with bumps of about 16 centimetres, 7.5 centimetres high. The second has a tile of 1.2 metres with small dents, 2 centimetres high.

A moving object would swim through this pattern. That is why things that move carry it along or paint their own (`anchored` in [train.js](../src/scenes/train.js) does it by moving the camera position in the shader).

### Bending the normal

The surface stays flat. Only the direction that the light uses is bent. For that you need to know how the height changes to the right and upwards. The graphics card can tell: `dFdx(v)` is the difference of a value between this pixel and its neighbour to the right, `dFdy(v)` the one above.

<!-- code: src/real/light.js -->
```glsl
  float rD=length(vViewPosition),rFade=1.-smoothstep(30.,150.,rD);
  vec3 rX=dFdx(-vViewPosition),rY=dFdy(-vViewPosition);
  vec3 r1=cross(rY,normal),r2=cross(normal,rX);float rDet=dot(rX,r1);
  vec3 rGX=(vec4(rX,0.)*viewMatrix).xyz,rGY=(vec4(rY,0.)*viewMatrix).xyz;
  float rH=realHeight(rPos,rN),rHX=(realHeight(rPos+rGX,rN)-rH)*rFade,rHY=(realHeight(rPos+rGY,rN)-rH)*rFade;
  normal=normalize(abs(rDet)*normal-sign(rDet)*(rHX*r1+rHY*r2)*realBump);
```

In words:

1. `rD` is the distance to the camera. The relief is whole up to 30 metres and gone at 150. Further away one pixel would cover several bumps, and the surface would sparkle.
2. `rX` and `rY` are the steps along the surface from this pixel to its neighbours, seen from the camera.
3. `rGX` and `rGY` are the same steps in the world.
4. The height is read three times: here, one step to the right, one step up. The differences are the slope.
5. The normal is tilted against the slope. `r1` and `r2` are the two directions along the surface in which it can tilt. `realBump` is the strength.

This is the same idea as the bump map of three.js, but without a texture for each material.

### Stain and grain

<!-- code: src/real/light.js -->
```glsl
  float rL=dot(diffuseColor.rgb,vec3(.25,.65,.1));
  diffuseColor.rgb=mix(vec3(rL),diffuseColor.rgb,realChroma)*(.62+.42*rA+.36*rB);
  // Grain and scuffs appear when the eye comes close.
  float rNear=1.-smoothstep(4.,16.,rD);
```

- `rL` is the grey value of the colour. `realChroma` says how much colour stays: 1 is all, 0 is grey. In most lands it is about 0.94. A little grey in the paint makes colours of different makers fit together.
- `rA` is noise with a tile of 27 metres, `rB` one of 1.2 metres. The factor `.62+.42*rA+.36*rB` is near 1 on average. It makes no wall and no meadow evenly coloured.
- Grain appears between 16 and 4 metres. It has two sizes, one of them stretched like brush hair. So a wall gets richer when you walk up to it, where other games get blurry.

## Three soft steps

| Smooth light | Gathered light |
| --- | --- |
| ![The stone elephants of Crown Vale with smooth light: grey, even stone](images/look-steps-off.jpg) | ![The same elephants with steps: the trunk has a clear bright side and a clear shaded side](images/look-steps.jpg) |

Look at the trunk and the head of the elephant in the middle. In the right picture the lit side is one tone and the shade is one tone, and the edge between them runs along the wrinkles. The effect is mild here. On a clean ball it is plain to see, look at the [example](#your-own-painted-light) at the end.

### The simple version

How much sun a surface gets depends on how directly it looks at the sun. The dot product `dot(normal, sun)` gives 1 if it looks straight at it, 0 if the light only grazes it, and less than 0 if it looks away. A hard comic step would be:

<!-- code: example -->
```glsl
float facing = dot(normal, sun);
float light = facing > .66 ? 1. : facing > .16 ? .6 : .1;
```

It works, and it looks cheap. The edges are jagged, they flicker at a distance, and the shadow map and the lamps are gone, because we replaced the light instead of changing it.

### A soft edge that never flickers

<!-- code: src/cast/toon.js -->
```glsl
float celBand(float t,float center,float softness){
  float bandWidth=max(softness,min(.21,.72*fwidth(t)));
  return smoothstep(center-bandWidth,center+bandWidth,t);
}
```

`smoothstep(a, b, t)` rises softly from 0 to 1 between `a` and `b`. The width of that ramp is usually `softness`. `fwidth(t)` is how much `t` changes from one pixel to the next. If a small column is far away, the whole step would fall between two pixels and flicker. Then the ramp becomes wider, up to 0.21. So the edge is as sharp as the painter wants, but never sharper than the screen can show.

### Gather, do not replace

<!-- code: src/real/light.js -->
```glsl
  float cN=dot(normal,rSun),cSpread=mix(.24,.045,toonPower);
  float cFar=1.-.6*smoothstep(60.,260.,length(vViewPosition)),cAmt=toonPower*cFar*realCel;
  float cSun=celBand(cN+dWeather*.12,.16,cSpread),cTop=celBand(cN+dWeather*.08,.66,cSpread*.85);
  float cScale=clamp((.09+.5*cSun+.4*cTop)/max(.14,cN),.42,1.7);
  outgoingLight+=reflectedLight.directDiffuse*dCloud*cAmt*(cScale-1.);
```

Line by line:

1. `cN` is how directly the surface looks at the sun. It uses the bent normal, so the edges of the steps run along bumps and cracks. `cSpread` is the softness of the edges. `toonPower` is 0.76 everywhere in Ardora, which gives 0.09.
2. `cAmt` is how strongly the steps are used: `toonPower` × `cel` of the land × distance. With `cel` = 0.8 this is 0.61. So the result is six parts painting and four parts real light. This mixture is the reason why it looks soft and alive.
3. `cSun` switches on at 0.16: from shade to middle. `cTop` switches on at 0.66: from middle to full light. `dWeather` is noise, it breaks the edges a little more.
4. The wanted brightness is `.09+.5*cSun+.4*cTop`: 0.09 in the shade, 0.59 in the middle, 0.99 in full light. It is **divided by the smooth value** that is already in the light. The result is a factor.
5. The light of the sun is multiplied by this factor (adding `light × (factor − 1)` is the same as multiplying).

Step 4 is the trick of the whole look. `directDiffuse` already knows the shadow map: in a shadow it is 0, and 0 times any factor stays 0. It also knows the lamps. Because we only bend it, a shadow stays a shadow.

This is what it does to the light of a turning surface:

| Looks at the sun (`cN`) | 0.1 | 0.2 | 0.3 | 0.4 | 0.5 | 0.6 | 0.75 | 0.9 | 1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Smooth light | 0.10 | 0.20 | 0.30 | 0.40 | 0.50 | 0.60 | 0.75 | 0.90 | 1.00 |
| Full steps | 0.09 | 0.34 | 0.51 | 0.59 | 0.59 | 0.60 | 0.99 | 0.99 | 0.99 |
| As used, 61 % | 0.10 | 0.29 | 0.43 | 0.52 | 0.55 | 0.60 | 0.90 | 0.95 | 0.99 |

You can see two flat stretches in the second row: around 0.59 and around 0.99. The third row is what reaches the picture: the stretches are still there, but they breathe.

## Shade has a colour

A painter mixes shade from blue and violet, because outside the shade is lit by the sky. The code finds out how much shade there is, and multiplies with a tint:

<!-- code: src/real/light.js -->
```glsl
  float cShade=1.-cSun*smoothstep(.016,.2,dLit*dCloud);
  outgoingLight=totalEmissiveRadiance+max(outgoingLight-totalEmissiveRadiance,vec3(0.))*mix(vec3(1.),mix(vec3(.8),vec3(1.16),shadowDye),cAmt*cShade);
```

- `cSun` is 1 on the sunny side. `dLit` says how much sun really arrived, with the shadow map counted in. Only if both are high there is no shade. So the back of a stone and the shadow it throws get the same colour.
- `mix(vec3(.8),vec3(1.16),shadowDye)` turns the dye into a gentle factor. A channel with nothing in the dye is multiplied by 0.8, a full channel by 1.16. Blue dye takes red and green away and leaves blue, or even lifts it.
- `totalEmissiveRadiance` is light that the surface makes itself, such as a lit window. It is taken out before and put back after, so windows are never dyed.

### The dyes of all lands

They stand in `palettes` in [toon.js](../src/cast/toon.js). The last column shows what the shade is multiplied with in that land (red / green / blue, near the camera). The numbers are close to 1, and that is right: you should feel the colour, not see a filter.

| Land | Shade | Rim | Shade is multiplied by |
| --- | --- | --- | --- |
| Lake Aster | `0x8490cb` | `0xffdc92` | 0.93 / 0.94 / 1.01 |
| Sunreach Isles | `0xa368ab` | `0xffad56` | 0.96 / 0.90 / 0.97 |
| The Veil | `0x5a5fae` | `0x50ffed` | 0.90 / 0.90 / 0.97 |
| Skysea | `0x748ece` | `0xffe1b0` | 0.92 / 0.94 / 1.01 |
| Blue Deep | `0x3458bf` | `0x57fff0` | 0.89 / 0.90 / 0.99 |
| Cobalt Line | `0x568add` | `0xffedb7` | 0.90 / 0.94 / 1.04 |
| Crown Vale | `0x8182af` | `0xffd177` | 0.93 / 0.93 / 0.97 |
| Starwatch | `0x5250a2` | `0x8bdcff` | 0.91 / 0.91 / 0.96 |
| The Hollow Castle | `0x654193` | `0xff9461` | 0.91 / 0.89 / 0.94 |
| Dragonfall Caldera | `0x755098` | `0xffb36b` | 0.91 / 0.89 / 0.94 |
| Lanternwick | `0x834794` | `0xffb447` | 0.93 / 0.89 / 0.94 |
| Aurorafall Fjord | `0x4659a5` | `0x6beaff` | 0.89 / 0.90 / 0.96 |
| Hanamori Springs | `0x886abe` | `0xffb58d` | 0.93 / 0.91 / 0.99 |
| The Starleaf Archive | `0x6446a8` | `0x50f7dc` | 0.91 / 0.89 / 0.96 |

In the Veil the table in `toon.js` says `0x6450bc` for the shade. [veil.js](../src/scenes/veil.js) changes it to the calmer value above, with the reason in a comment: "Colour belongs to the aurora and to whatever is growing, so the hills no longer read as painted blue."

The rows of `palettes` have two more numbers, for diffusion and contrast. They belong to an older version of the final picture and are not used by the present one.

## The rim

Where you look along a surface instead of onto it, at the edge of a column or a stone, the sun catches it. A fine bright line there lifts the thing off its background.

<!-- code: src/real/light.js -->
```glsl
    float cRim=(1.-celBand(dFacing,.2,cSpread*.6))*celBand(cN,-.1,.2);
    outgoingLight+=rimDye*rCol*cRim*cAmt*dCloud*(.012+.07*dLuma)*(.4+.6*dUp);
```

- `dFacing` is 1 if the surface looks at you and 0 at its edge. Below 0.2 the rim begins.
- `celBand(cN,-.1,.2)` allows it only on the side of the sun. A rim all around looks like a neon tube.
- `.012+.07*dLuma` makes it weak, and weaker on dark paint. `.4+.6*dUp` gives edges that look up more of it.

## Leaves that let light through

| Leaves like paper | Leaves that let light through |
| --- | --- |
| ![A tree against the light with dark, dull leaves in its lower half](images/look-leaves-off.jpg) | ![The same tree: yellow-green light comes through its leaves](images/look-leaves.jpg) |

Hold a leaf against the sun: it is brighter than from the front, and yellow-green. Every material with `alphaTest` counts as leaf (`alphaTest` cuts the shape of leaves out of a square, see [chapter 9](09-grass-trees-and-flowers.md)):

<!-- code: src/real/light.js -->
```glsl
  #ifdef USE_ALPHATEST
    // Thin leaves pass sunlight through toward the viewer.
    float rBack=pow(max(dot(-dEye,rSun),0.),3.)*.85+.16*(1.-rNL);
    outgoingLight+=diffuseColor.rgb*rCol*rBack*dCloud*vec3(.52,.6,.2)*realBack;
```

- `dot(-dEye,rSun)` is 1 if you look straight towards the sun. The third power makes it a soft spot around the sun.
- `.16*(1.-rNL)` is a little glow for all leaves that turn away from the light.
- `vec3(.52,.6,.2)` is the filter of the leaf: red and green pass, blue stays inside. That is why light through leaves is yellow-green, and why red autumn trees glow like fire.
- `realBack` is 0.34 by day and 0.1 in the night of Starwatch.

Leaves get no relief. They are drawn from both sides, thin and small, so bumps would only make noise. Instead their colour is calmed a little: 80 % colour and 86 % brightness by day.

## Distance

Close by you want paint and detail. Far away you want calm. Every part has its own distance:

| Part | Full until | Gone at |
| --- | --- | --- |
| Grain and scuffs | 4 m | 16 m |
| Broken edges and stains of `dWeather` | 16 m | 89 m |
| Relief | 30 m | 150 m |
| Steps, coloured shade, rim | 60 m | 260 m, where 40 % stay |

They all fade slowly, one after the other. So you never see a border in the meadow where the look changes, which is the most common flaw of such effects.

## What a material can ask for

You set these on `material.userData` before the land is finished:

| Setting | Meaning | Used for |
| --- | --- | --- |
| `bump` | Strength of the relief. Default 1 | 0 for flowers and crystal, 0.1 to 0.35 for metal, lacquer and jade, 1.5 to 2.6 for rock and cliffs |
| `real=false` | No shared light at all | Glowing embers and the canvas tent of Starwatch, which bring their own detail |
| `own=true` | The material has a complete look of its own | The goblin traders of Lanternwick |
| `land` | Marks the ground of Skysea, which is painted from its vertex colours | Only Skysea |

And two settings for a whole land, in the `look` of its file in `src/scenes`:

- `chroma`: how much colour the surfaces keep (0 to 1)
- `cel`: how strong the steps are (default 0.8)

Values of all lands stand in [chapter 7](07-the-final-picture.md#the-look-of-every-land).

A new material in Ardora is therefore short:

<!-- code: example -->
```js
const bronze = new THREE.MeshLambertMaterial({ vertexColors: true })
bronze.userData.bump = 0.3 // nearly smooth
```

The rest happens by itself.

## Your own painted light

Here is a small version of all this for your own game: relief, stain, three steps, coloured shade and rim in about 70 lines. It goes with the small land from [chapter 5](05-light-and-shadow.md#a-small-land-of-your-own).

| Before | After |
| --- | --- |
| ![The small valley with plain materials: smooth columns and balls](images/look-example-light.jpg) | ![The same valley with painted light: rough columns, and balls with two clear tones](images/look-example-paint.jpg) |

`paint.js`:

<!-- code: example -->
```js
// Gives every Lambert material in the scene the same painted light.
const tools = `
uniform vec3 shadowDye, rimDye;
uniform float cel;
float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec2 o = vec2(0., 1.);
  return mix(
    mix(mix(hash(i + o.xxx), hash(i + o.yxx), f.x), mix(hash(i + o.xyx), hash(i + o.yyx), f.x), f.y),
    mix(mix(hash(i + o.xxy), hash(i + o.yxy), f.x), mix(hash(i + o.xyy), hash(i + o.yyy), f.x), f.y), f.z);
}
float bump(vec3 p) { return noise(p * 2.2) * .05 + noise(p * 9.) * .012; }
// A step with a soft edge that is never thinner than a pixel.
float band(float value, float edge, float soft) {
  float w = max(soft, fwidth(value) * .7);
  return smoothstep(edge - w, edge + w, value);
}
`
// Before the light is counted: tilt the normal and stain the colour.
const relief = `
vec3 world = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
{
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  float h = bump(world), hx = bump(world + dFdx(world)) - h, hy = bump(world + dFdy(world)) - h;
  vec3 a = cross(dy, normal), b = cross(normal, dx);
  float d = dot(dx, a);
  normal = normalize(abs(d) * normal - sign(d) * (hx * a + hy * b));
  diffuseColor.rgb *= .72 + .3 * noise(world * .5) + .26 * noise(world * 5.);
}
`
// After the light is counted: gather it into steps, dye the shade, draw a rim.
const paintedLight = `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sun = directionalLights[0].direction;
  float facing = dot(normal, sun);
  float lit = band(facing, .16, .09), bright = band(facing, .66, .08);
  // The step we want, divided by the smooth value that is already there.
  float gather = clamp((.09 + .5 * lit + .4 * bright) / max(.14, facing), .42, 1.7);
  outgoingLight += reflectedLight.directDiffuse * cel * (gather - 1.);
  // Did the sun really arrive here? The shadow map has already answered.
  float energy = dot(reflectedLight.directDiffuse, vec3(.33)) / (.02 + dot(diffuseColor.rgb, vec3(.33)));
  float shade = 1. - lit * smoothstep(.02, .2, energy);
  outgoingLight *= mix(vec3(1.), mix(vec3(.8), vec3(1.16), shadowDye), cel * shade);
  float edge = 1. - band(dot(normal, normalize(vViewPosition)), .2, .05);
  outgoingLight += rimDye * directionalLights[0].color * edge * band(facing, -.1, .2) * cel * .05;
}
#endif
`
export function paint(scene, { shadow, rim, cel = 0.8 }) {
  const uniforms = { shadowDye: { value: shadow }, rimDye: { value: rim }, cel: { value: cel } }
  const done = new Set()
  scene.traverse(object => {
    const material = object.material
    if (!material?.isMeshLambertMaterial || done.has(material)) return
    done.add(material)
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms)
      shader.fragmentShader = tools + shader.fragmentShader
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + relief)
        .replace('#include <opaque_fragment>', paintedLight + '\n#include <opaque_fragment>')
    }
    material.customProgramCacheKey = () => 'painted'
    material.needsUpdate = true
  })
  return uniforms
}
```

In `main.js` add the `import` lines at the top, and the call before the picture is drawn:

<!-- code: example -->
```js
import * as THREE from 'three'
import { littleLand } from './little-land.js'
import { paint } from './paint.js'

const { renderer, scene, camera } = littleLand(document.querySelector('canvas'))
paint(scene, { shadow: new THREE.Color(0x8490cb), rim: new THREE.Color(0xffdc92) })
renderer.setSize(innerWidth, innerHeight)
camera.aspect = innerWidth / innerHeight
camera.updateProjectionMatrix()
renderer.render(scene, camera)
```

What is different from the real one, and why:

- The noise is worked out in the shader instead of read from a picture. This needs no setup, but it costs more. For a big land use a noise texture as Ardora does.
- The noise is three-dimensional, so there is no choice between floor and wall.
- There is no cloud shade, no sky fill, no fading with distance and no light through leaves. Add them one by one from the pieces above. The fading is the first one you will want.
- `paint` has a simple cache key, because no material here has changes of its own. If yours have, copy the way of `sunlight.js`: call the old function first and build the key from the old key.
- `paint` returns the uniforms. `uniforms.cel.value = 0` switches the steps off while the land is running, which is a good way to compare.

The colours of the dyes are written like colours on the web, and `THREE.Color` turns them into linear light by itself. All sums with light have to be made in linear light.

## Try it

1. **Feel the steps.** In [aster.js](../src/scenes/aster.js) change `cel:.84` in the `look` line to `1.6`, then to `0`. Walk to a windmill and to a big rock with each. The difference is small on grass and large on stone.
2. **Dye the shade.** In [toon.js](../src/cast/toon.js) change the first colour of the Lake Aster row from `0x8490cb` to `0xff4040`. The shade gets a little warmer, not red, because the dye only moves between 0.8 and 1.16. Now change `vec3(1.16)` in [light.js](../src/real/light.js) to `vec3(3.)`, and you see exactly where the code finds shade. Put both back.
3. **Make the stone rougher.** In [light.js](../src/real/light.js) change `*.075` in `realHeight` to `*.2`. The world turns to rock. With `*0.` only the fine dents stay, and stone starts to look like plastic.
4. **Look at one part alone.** Put `outgoingLight=vec3(cSun*.5+cTop*.5);` at the very end of `realLight`, just before the closing backtick. The land is now drawn with nothing but its three steps.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| One material suddenly has the pattern of another | Both share a compiled shader | Return a different `customProgramCacheKey` for each different shader text |
| A change in `onBeforeCompile` does nothing | The shader was compiled before | Set `material.needsUpdate = true`, and do it before the first picture |
| Nothing happens and there is no error | The text to replace was not found, for example after an update of three.js | Check with `includes` and complain in the console |
| Shadows vanish or shine | The light was replaced by steps | Multiply the existing light by a factor |
| Edges of the steps flicker far away | The step is smaller than a pixel | Widen it with `fwidth`, fade it with distance |
| Far ground sparkles | Relief smaller than a pixel | Fade the relief, 30 to 150 metres is a good start |
| Long streaks on walls | The noise is read from above everywhere | Choose the plane by the normal, or use three-dimensional noise |
| The pattern slides over a moving thing | It is fixed to the world | Use the place in the object instead |
| Everything looks dirty | Too much stain, or a grey shade | Keep the average of the stain near 1 and give the shade a colour |

**Next:** [7. The final picture](07-the-final-picture.md)
