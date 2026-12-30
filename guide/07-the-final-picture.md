# 7. The final picture

When the land is drawn, the work is not finished. The picture goes through a "lens": a chain of small steps that add glow, ink lines, soft contact shade, clouds and light shafts, and then develop it like a film. This chapter goes through [lens.js](../src/real/lens.js) step by step, gives the values of every land, and ends with a complete small lens that you can copy.

![The Hollow Castle at dusk: a great rose window, red banners, wet stone, and bowls of fire that glow into the dark air](images/look-castle.jpg)

**In short**

- The land is drawn into a hidden picture that can hold **light brighter than white**, together with its **depth**.
- From these two pictures the lens makes contact shade, glow, ink lines and light shafts.
- Clouds you can fly through and spells are drawn as **pictures of their own** and laid over the land.
- A **film curve** at the end brings all brightness into the range of the screen, softly.
- Each land has its own small grade: exposure, glow, saturation, shade tint, light tint.
- **Performance mode** skips the whole chain, but uses the same film curve, so the land keeps its brightness.

**Files**

| File | What it does |
| --- | --- |
| [src/real/lens.js](../src/real/lens.js) | The whole chain: `lens(world)` returns `draw` |
| [src/real/volume.js](../src/real/volume.js) | A block of 3D noise for clouds and fire, and the grain |
| [src/real/glow.js](../src/real/glow.js) | The place where spells are drawn, and the shock rings |
| [src/real/day.js](../src/real/day.js), [src/scenes/sunreach.js](../src/scenes/sunreach.js) | The two cloud seas that the lens draws |
| `src/scenes/*.js` | `export const look` in each file: the grade of that land |

There is an older lens in [finish.js](../src/cast/finish.js), from the first painted version of the game. The lands you see use `lens.js`.

## The idea: a camera instead of a pen

A normal three.js program draws straight to the screen. The screen knows values from 0 (black) to 1 (white). A flame with the value 6 and a sheet of paper with the value 1 are the same white.

A camera is different. Light of any strength falls into it, spills a little inside the glass, and the film decides how it becomes a picture. The comment at the top of the file says it like this: "The scene is kept in high dynamic range so a flame or the sun can really be brighter than the page, then exposed once."

```mermaid
flowchart LR
  A[Draw the land] --> B[Colour, brighter than white allowed]
  A --> C[Depth]
  C --> D[Contact shade, half size]
  C --> E[Clouds, a third of the size]
  F[Spells, own picture] --> G
  B --> G[Glow, five sizes]
  D --> H[Develop]
  E --> H
  B --> H
  C --> H
  F --> H
  G --> H
  H --> I[Screen]
```

These are the pictures inside, for the view above:

![Six pictures of the castle: the raw colour, the depth in grey, the contact shade as soft pencil lines, the ink lines, the glow on black, and the finished picture](images/look-layers.jpg)

From left to right and from top to bottom: raw colour, depth (near is dark), contact shade, ink lines, glow, finished picture.

## 1. The land, brighter than white

<!-- code: src/real/lens.js -->
```js
  const target=(depth)=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,...depth})
  const frame=target({depthBuffer:true,samples:mobile?2:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
```

- A **render target** is a picture in the memory of the graphics card that you can draw into and read later.
- **`HalfFloatType`** stores each colour as a small decimal number instead of a whole number from 0 to 255. It can hold 0.001 and 60. This is what "HDR" means.
- **`samples:4`** smooths the edges of shapes (on phones 2). A render target has no smoothing by itself, even if the renderer was made with `antialias`.
- **`depthTexture`** keeps the depth: how far away each pixel is. Most steps below need only this. No normals and no second drawing of the land are necessary.

The depth in the texture is not in metres. It is packed so that near things get more precision. This line gives metres back:

<!-- code: src/real/lens.js -->
```glsl
  float range(vec2 p){float z=texture2D(depthField,p).r;return near*far/(far*(1.-z)+near*z);}
```

Each later step is a **pass**: one triangle that covers the whole screen, with a shader that reads one picture and writes another. One triangle is better than two, because two would have a seam in the middle where pixels are worked out twice.

## 2. Contact shade

In corners, under eaves and where a barrel stands on the ground, there is less light. The step looks at the depth around each pixel and asks: how much of the space in front of this surface is blocked by neighbours?

It works at half size:

1. **Place.** From depth and screen position it works out the point in space.
2. **Direction.** It compares the point with its left, right, upper and lower neighbour and gets the direction of the surface. On each axis it takes the *nearer* neighbour, so an edge in front of a far background does not spoil the result.
3. **Look around.** It takes 11 samples on a spiral around the pixel. The spiral is turned by a different angle in each pixel. This changes stripes into fine noise, and noise is easy to blur.
4. **Count.** A neighbour that stands in front of the surface and is close darkens. The search radius grows from 34 centimetres near the camera to 2.6 metres at 60 metres.
5. **Smooth.** Later, 16 samples around each pixel are averaged, but only those with a similar depth. So the shade never leaks over the edge of a thing.

<!-- code: src/real/lens.js -->
```glsl
    for(int i=0;i<11;i++){
      float f=(float(i)+.6)/11.,a=spin+float(i)*2.4;
      vec2 q=at+vec2(cos(a),sin(a))*f*reach/(lens*-p.z*2.);
      vec3 v=place(q)-p;float d2=dot(v,v);
      dark+=max(0.,dot(v,n)-.012-.0022*-p.z)/(d2+.02)*max(0.,1.-d2/(reach*reach))*reach*.55;
    }
```

`2.4` is the golden angle in radians. Each sample is turned by it against the one before, and this spreads any number of samples evenly over a disc. `dot(v,n)` is how far the neighbour stands out of the surface. The small numbers that are subtracted keep flat walls clean.

When the shade is used it is weaker on bright pixels (a flame has no contact shade) and fades out between 90 and 170 metres. The technical name is SSAO, screen space ambient occlusion.

## 3. Glow

| Without glow | With glow |
| --- | --- |
| ![Bowls of fire in front of the castle: the flames end sharply, like paper](images/look-glow-off.jpg) | ![The same bowls: the light of the flames spills into the air and over the stones](images/look-glow.jpg) |

Bright light spreads inside the eye and inside a lens. A lamp *looks* bright only if it glows, because the screen itself cannot be brighter than white.

**What glows.** The first pass keeps only what is really bright:

<!-- code: src/real/lens.js -->
```glsl
    if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.72,1.5,l)/(1.+l*.12);
```

Below 0.72 nothing glows, from 1.5 on everything does, with a soft ramp between. The division keeps the sun from filling the whole picture.

So you decide in the *materials* what glows. A lantern with the colour value 5 glows. A white wall does not, although both are white on the screen. This is much better than a list of glowing objects.

**How it spreads.** A blur over half the screen would need thousands of samples. Instead the picture is made smaller again and again, and then larger again:

```mermaid
flowchart LR
  A[1/2] --> B[1/4] --> C[1/8] --> D[1/16] --> E[1/32]
  E -->|add| D2[1/16] -->|add| C2[1/8] -->|add| B2[1/4] -->|add| A2[1/2]
```

- On the way **down**, each pixel is a mixture of 13 samples in a pattern of overlapping squares. With fewer samples a small spark would flicker when it moves.
- On the way **up**, 9 samples with the weights 1-2-1, 2-4-2, 1-2-1 (a "tent") are added to the next larger picture. Because of the tent you never see squares.
- The result has a narrow bright core from the large pictures and a wide faint halo from the small ones. This is the way real glow looks.
- Phones use three sizes (1/4 to 1/16) instead of five.

The five pictures are added, so the sum is strong. This is why the `glow` values of the lands are small: 0.05 to 0.1.

**One broken pixel.** If a shader somewhere divides by zero, one pixel gets an endless value. The blur would spread it over the whole screen, and it would turn black or white. One line prevents this:

<!-- code: src/real/lens.js -->
```glsl
    c=c.r+c.g+c.b<1e4?clamp(c,0.,24.):vec3(0.);
```

Use this line in every glow you write.

## 4. Ink

Outlines help the eye to separate things, as in a drawing. Ardora draws them from the depth, so nothing has to be prepared in the models.

The naive way is "if the depth of my neighbour is different, draw a line". On a floor that you see from a low angle the depth always changes, and the whole floor turns black. The trick is to look at **two opposite neighbours together**:

<!-- code: src/real/lens.js -->
```glsl
  float contour(vec2 at,float z,vec4 o){
    vec4 d=vec4(texture2D(depthField,at+o.xy).r,texture2D(depthField,at-o.xy).r,texture2D(depthField,at+o.zw).r,texture2D(depthField,at-o.zw).r)-texture2D(depthField,at).r;
    d*=z/near;vec2 ridge=d.xz+d.yw;
    return smoothstep(.014,.07,max(ridge.x,ridge.y));
  }
```

On a flat surface one neighbour is as much nearer as the other is farther. Their sum is 0, however steep the surface is. This works with the packed depth of the texture, because packed depth is exactly even along a plane. At an edge the sum is large, and there is the line. It lies on the near side, so a tower has an outline and the sky behind it stays clean.

It runs twice, once for straight and once for diagonal neighbours, with the weights 0.72 and 0.28. Then the line is mixed in:

<!-- code: src/real/lens.js -->
```glsl
      float pen=(.03+.56*toonPower*toonPower)*(1.-smoothstep(20.,230.,z))*(1.-.6*smoothstep(.5,1.4,l));
      c=mix(c,mix(c*.24,shadowDye*(.012+.05*min(l,1.)),.5),line*pen);
```

- With `toonPower` 0.76 the pen has a strength of 0.35. The ink is **quiet**. In Ardora you feel it more than you see it. For a comic look you would use 0.8 and more.
- It gets thinner from 20 metres on and is gone at 230, or far forests would be black.
- It is weaker on bright things.
- The ink is not black. It is a darker version of the colour below, mixed with the shade dye of the land.

## 5. Clouds in the air

| Clouds off | Clouds on |
| --- | --- |
| ![A floating island in Skysea with waterfalls. Below it lies the dark blue sea](images/look-clouds-off.jpg) | ![The same island above a sea of soft white clouds that the waterfalls fall into](images/look-clouds.jpg) |

Skysea and Sunreach have clouds with real depth: you can fly into them. For each pixel a ray walks through a block of noise in up to 42 steps and collects light. At full size this would be far too slow. So:

- The clouds are drawn at **a third** of the width and height (one ninth of the pixels), on a struggling device at 1 ÷ 4.5.
- They read the depth of the land first and stop there. Mountains stand in the clouds and not behind them.
- When the small picture is laid over the large one, a soft enlargement would smear cloud over the edges of near rocks. For each pixel the lens looks at the four nearest cloud points and prefers those whose **depth is similar**. That is why the edge of a cliff in front of a cloud stays sharp.

The result has a colour and a cover, and is laid over the land: `c=c*(1.-v.a)+v.rgb`.

[volume.js](../src/real/volume.js) makes the noise: a block of 64 × 64 × 64 points with soft blotches in the first channel, round cells in the second and fine crumbs in the third. It repeats without a seam. The clouds themselves are explained in [chapter 11](11-skies-clouds-and-weather.md).

## 6. Light shafts

When you look towards the sun and trees or clouds stand in between, light falls through the gaps in long beams. Lake Aster, Skysea and Hanamori Springs have this.

<!-- code: src/real/lens.js -->
```glsl
      for(int i=0;i<SHAFTS;i++){
        vec2 q=at+d*(float(i)+j)/float(SHAFTS)*.8;
        float open=step(.99999,texture2D(depthField,q).r);
        if(hasVolume>.5)open*=1.-texture2D(volume,q).a;
        s+=open*(1.-float(i)/float(SHAFTS))*18./float(SHAFTS);
      }
```

From each pixel it walks on the screen towards the sun, 18 steps on a computer and 9 on a phone. At each step it asks whether the sky is open there (depth at the very end). The more open sky lies on the way, the brighter the pixel. The strength falls off with the distance from the sun on the screen. `shaft` in the `look` is the colour, and it is tiny: 0.05, 0.04, 0.026 at Lake Aster. If you see the beams at once, they are too strong.

## 7. Spells and shock rings

![A pillar of golden light stands in the meadow of Lake Aster, with violet beams around it and a glowing ring on the ground](images/look-spell.jpg)

Magic is drawn into a picture of its own, after the land. [glow.js](../src/real/glow.js) gives the reasons: it can read how far away the ground is and fade softly where it touches something, and it can glow more than a white wall does.

- In the glow, spells are multiplied by 1.9. The land under them keeps its own amount.
- During a great spell the land **steps back**: `c*=1.-dim*(.72+.28*…)`, more at the edges of the picture. A light looks strong if everything else gets darker. This is a trick of the stage, and it is cheaper than any amount of particles.
- **Shock rings** bend the picture. Up to three rings can run at once. Each has a place, a radius and a strength:

<!-- code: src/real/glow.js -->
```glsl
    vec2 d=(at-s.xy)*vec2(wideness,1.);float r=length(d),b=(r-s.z)/(.012+s.z*.2),g=exp(-b*b)*s.w;
    push+=d/max(r,1e-4)*g/vec2(wideness,1.);split+=abs(g);
```

`r` is the distance to the middle of the ring, `s.z` its radius, `g` a soft hill that is highest on the ring. The pixel is then read a little further in or out, so the land bulges as if hot air ran over it. Red and blue are read from slightly different places than green, so the ring gets a thin edge of colour.

With reduced motion in the settings of the device there are no shock rings. The shapes of the spells are in [chapter 17](17-spells-and-effects.md).

## The film curve

Now there is one picture with values from 0 to perhaps 60. The screen can show 0 to 1.

| Cut off at white | Film curve |
| --- | --- |
| ![Lanternwick in the evening: the sun is a white hole and the sky around it is washed out](images/look-film-off.jpg) | ![The same street: the sun is a soft disc, lanterns keep their yellow, colours are deeper](images/look-film.jpg) |

If you cut everything above 1, lamps become white holes and lose their colour. A film does not cut. It gets slower and slower towards white:

<!-- code: src/real/lens.js -->
```glsl
  vec3 film(vec3 x){
    // A long shoulder keeps cloud and flame texture, a short toe keeps night open.
    x*=exposure;return (x*(2.38*x+.045))/(x*(2.27*x+.66)+.115);
  }
```

What goes in and what comes out with an exposure of 0.75:

| Light | 0.05 | 0.1 | 0.18 | 0.3 | 0.5 | 0.75 | 1 | 2 | 4 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| After the curve | 0.04 | 0.10 | 0.20 | 0.35 | 0.52 | 0.65 | 0.73 | 0.87 | 0.96 | 1.00 |
| On the screen, 0 to 255 | 53 | 87 | 124 | 159 | 190 | 210 | 222 | 240 | 250 | 255 |

- White paper (1) becomes 222, not 255. There is room above it for lamps, clouds and the sun.
- Between 2 and 8 there is still a difference. So a cloud in the sun keeps its folds.
- The dark end is short. Nights do not sink into black.

The curve works on red, green and blue one by one. A very bright orange gets paler, as a flame does in a photo. three.js has curves like this built in (`ACESFilmicToneMapping`, `AgXToneMapping`). A curve of your own gives you the last word about the character of the picture.

## The grade

After the curve come five small things:

<!-- code: src/real/lens.js -->
```glsl
    float y=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(y),c,saturation);
    c=c*gain+lift*(1.-c)*(1.-c);
    vec2 f=vAt*2.-1.;c*=1.-.15*smoothstep(.35,2.,dot(f,f));
    c=sRGBTransferOETF(vec4(clamp(c,0.,1.),1.)).rgb;
    float g=grainAt(gl_FragCoord.xy+fract(time*3.1)*117.)-.5;
    gl_FragColor=vec4(c+g*(.012-.008*y),1.);
```

1. **Saturation.** `y` is the grey value of the pixel. Above 1 the colours move away from grey.
2. **Gain** multiplies, so it colours the *bright* parts. `1.025, 1, 0.972` is a touch of warm light.
3. **Lift** is added, but only where the picture is dark: `(1-c)²` is nearly 0 for bright values. It colours the *blacks*. `0.006, 0.002, 0.012` is violet. Blacks with a bit of colour are half of the feeling of an evening.
4. **Vignette.** The corners get up to 15 % darker, so the eye stays in the middle.
5. **sRGB and grain.** All sums so far were made in linear light. Screens expect sRGB, a curve that gives more room to dark tones. The grain comes last and is almost invisible (about 1 %). It has a job: a clear sky has very soft gradients, and with 256 levels you would see bands in it. Grain breaks them up.

Do not change the order. Glow has to be added before the curve, and saturation comes after it. Glow that is added to a developed picture is no longer pressed together by the curve, and its bright middle is cut off at white.

## The look of every land

`export const look` in each file of `src/scenes`. A dot means: not set, the default is used.

| Land | exposure | glow | saturation | chroma | cel | shaft | lift | gain |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lake Aster | 0.75 | 0.075 | 1.07 | 0.94 | 0.84 | 0.05, 0.04, 0.026 | · | 1.025, 1, 0.972 |
| Sunreach Isles | 0.76 | 0.1 | 1.04 | 0.95 | 0.85 | · | 0.006, 0.002, 0.012 | · |
| The Veil | 0.8 | 0.075 | 1 | 0.86 | 0.8 | · | 0.004, 0.006, 0.012 | · |
| Skysea | 0.8 | 0.05 | 1.2 | 0.97 | · | 0.03, 0.024, 0.016 | 0, 0.002, 0.01 | 1.02, 1, 1.01 |
| Blue Deep | 0.76 | 0.09 | 1.03 | 0.9 | 0.78 | · | 0, 0.004, 0.012 | 1.03, 1, 0.98 |
| Cobalt Line | 0.8 | 0.085 | 1.07 | 0.95 | 0.78 | · | · | · |
| Crown Vale | 0.8 | 0.08 | 1.1 | 0.94 | 0.8 | · | -0.004, -0.002, 0.004 | 1.03, 1.005, 0.975 |
| Starwatch | 1.02 | 0.1 | 1.02 | 0.76 | 0.72 | · | 0.003, 0.005, 0.011 | · |
| The Hollow Castle | 0.76 | 0.085 | 1.05 | 0.94 | 0.8 | · | 0.006, 0.003, 0.012 | · |
| Dragonfall Caldera | 0.7 | 0.06 | 1.04 | 0.94 | 0.86 | · | · | · |
| Lanternwick | 0.8 | 0.085 | 1.05 | 0.9 | 0.78 | · | 0.004, 0.002, 0.006 | 1.03, 1, 0.97 |
| Aurorafall Fjord | 0.76 | 0.1 | 1.05 | 0.97 | · | · | · | · |
| Hanamori Springs | 0.75 | 0.1 | 1.05 | 0.94 | 0.8 | 0.05, 0.036, 0.026 | · | · |
| The Starleaf Archive | 0.8 | 0.085 | 1.03 | 0.94 | · | · | 0.004, 0.007, 0.016 | · |
| The High Road | 0.79 | 0.08 | 1.04 | 0.95 | · | · | · | · |
| Vault of Tides | 0.74 | 0.07 | 1.05 | 0.92 | · | · | · | · |
| Throne Hall | as Blue Deep | | | | | | | |
| Luggage Train | as Cobalt Line | | | | | | | |
| *Default* | 0.74 | 0.07 | 1.05 | 0.92 | 0.8 | off | 0, 0, 0 | 1, 1, 1 |

`chroma` and `cel` belong to the surfaces ([chapter 6](06-painted-surfaces.md)). They stand in the same line, because they are chosen together with the rest.

What you can read from the table:

- **Exposure** lies between 0.7 and 0.8 almost everywhere. Only the night of Starwatch opens up to 1.02. If one of your lands needs a very different value, its lights are probably wrong.
- **Glow** is lowest where the land is already bright (Skysea 0.05, the caldera 0.06) and highest where small lights matter or the air is soft (0.1).
- **Skysea** has by far the strongest saturation, 1.2. High air is clear.
- **Starwatch** has the lowest chroma, 0.76. At night the eye sees less colour.
- **Crown Vale** has a lift below 0. Its blacks get deeper, because it has pale stone and much white mist.

How to grade a land of your own, in this order: exposure until a white wall in the sun is bright but not white. Then lift, one hue, very little. Then gain in the opposite hue. Saturation last. Glow only if there is something that should glow. Stop when you think "a little more would be nice".

## Performance mode and phones

| Full lens | Performance mode |
| --- | --- |
| ![An inn with red gates and lanterns, drawn with the full lens: soft glow and a deeper grade](images/look-full.jpg) | ![The same inn in Performance mode: the glow and the soft shade are gone, but light and colours are nearly the same](images/look-performance.jpg) |

A weak device cannot afford all this. Many games simply switch the effects off, and the picture suddenly gets brighter and cheaper. Here the **film curve goes into the materials** instead. three.js has a place for a curve of your own, and `lens.js` fills it:

<!-- code: src/real/lens.js -->
```js
  const plain=on=>{renderer.toneMapping=on?T.CustomToneMapping:T.NoToneMapping;renderer.toneMappingExposure=look.exposure??1}
```

With `CustomToneMapping` each material develops its own colour as it is drawn, straight to the screen. No extra pictures are needed. Hand-written shaders for sky and water do not have that step, so `gradeShaders` adds it to them. As the comment says, "the picture changes in cost, not colour".

What is left out on which device:

| | Computer | Phone, High detail | Phone, usual | Device that struggles | Performance mode |
| --- | --- | --- | --- | --- | --- |
| Smooth edges | 4 samples | 2 | 2 | as before | those of the canvas, not on phones |
| Contact shade | yes | yes | no | no | no |
| Glow | 5 sizes | 3 sizes | 3 sizes | as before | no |
| Ink, grade, vignette, grain | yes | yes | yes | yes | no |
| Clouds with depth | 1/3 size | 1/3 | 1/4.5 | 1/4.5 | no; a simple flat cloud deck is shown instead |
| Light shafts | 18 steps | 9 | 9 | as before | no |
| Spells | full size | full | 60 % | 60 % | drawn straight onto the picture |

"Struggles" means that the automatic control has lowered the resolution below 80 %. A phone below 70 % draws straight to the screen, like Performance mode. The control itself is explained in [chapter 20](20-fast-on-every-device.md).

One more safety: some devices cannot draw into half-float pictures. After setting up the pictures the lens asks the graphics card (`checkFramebufferStatus`), and if the answer is no, it uses the plain way for good.

## A lens of your own

A complete small lens: a bright picture with depth, glow in five sizes, ink from depth, the film curve, saturation and vignette. It has everything that you need for the first big step and leaves out what is special to Ardora. It works with every three.js scene.

| Without the lens | With the lens |
| --- | --- |
| ![The small valley with painted light, drawn straight to the screen: the lamps are flat white discs](images/look-example-paint.jpg) | ![The same valley through the lens: the lamps glow, fine lines run around columns and trees, and the colours are deeper](images/look-example-lens.jpg) |

`little-lens.js`:

<!-- code: example -->
```js
import * as THREE from 'three'

const vertexShader = `
varying vec2 at;
void main() { at = position.xy * .5 + .5; gl_Position = vec4(position, 1.); }
`
// Keeps what is brighter than the page and makes it half as large.
const downShader = `
varying vec2 at;
uniform sampler2D source;
uniform vec2 pixel;
uniform float first;
vec3 tap(vec2 d) {
  vec3 c = texture2D(source, at + d * pixel).rgb;
  c = c.r + c.g + c.b < 1e4 ? clamp(c, 0., 24.) : vec3(0.);   // a broken pixel must not spread
  if (first > .5) {
    float bright = max(c.r, max(c.g, c.b));
    c *= smoothstep(.72, 1.5, bright) / (1. + bright * .12);
  }
  return c;
}
void main() {
  vec3 c = tap(vec2(-1., -1.)) + tap(vec2(1., -1.)) + tap(vec2(-1., 1.)) + tap(vec2(1., 1.));
  gl_FragColor = vec4(c * .25, 1.);
}
`
// Lays the small picture softly over the next larger one.
const upShader = `
varying vec2 at;
uniform sampler2D source;
uniform vec2 pixel;
void main() {
  vec3 c = vec3(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    float weight = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.);
    c += texture2D(source, at + vec2(x, y) * pixel).rgb * weight;
  }
  gl_FragColor = vec4(c / 16., 1.);
}
`
const developShader = `
varying vec2 at;
uniform sampler2D source, depth, bloom;
uniform vec2 pixel;
uniform vec3 inkColour;
uniform float near, far, exposure, glow, ink, saturation;
float metres(float z) { return near * far / (far * (1. - z) + near * z); }
vec3 film(vec3 x) {
  x *= exposure;
  return (x * (2.38 * x + .045)) / (x * (2.27 * x + .66) + .115);
}
float line(float here) {
  float left = texture2D(depth, at - vec2(pixel.x, 0.)).r, right = texture2D(depth, at + vec2(pixel.x, 0.)).r;
  float down = texture2D(depth, at - vec2(0., pixel.y)).r, up = texture2D(depth, at + vec2(0., pixel.y)).r;
  // Opposite neighbours cancel on a flat wall, however steep it stands.
  float fold = max(left + right - 2. * here, down + up - 2. * here);
  return smoothstep(.014, .07, fold * metres(here) / near);
}
void main() {
  float z = texture2D(depth, at).r;
  vec3 c = texture2D(source, at).rgb;
  c = mix(c, c * .24 + inkColour * .02, line(z) * ink * (1. - smoothstep(20., 230., metres(z))));
  c += texture2D(bloom, at).rgb * glow;
  c = film(c);
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, saturation);
  vec2 edge = at * 2. - 1.;
  c *= 1. - .15 * smoothstep(.35, 2., dot(edge, edge));
  gl_FragColor = sRGBTransferOETF(vec4(clamp(c, 0., 1.), 1.));
}
`
export function littleLens(renderer, { exposure = 0.75, glow = 0.12, ink = 0.6, saturation = 1.05 } = {}) {
  const make = (fragmentShader, uniforms, more) => new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more
  })
  const target = more => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...more })
  // The picture of the land: brighter than white is allowed, and the depth is kept.
  const frame = target({ depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) })
  const levels = Array.from({ length: 5 }, () => target())
  const down = make(downShader, { source: { value: null }, pixel: { value: new THREE.Vector2() }, first: { value: 0 } })
  const up = make(upShader, { source: { value: null }, pixel: { value: new THREE.Vector2() } },
    { blending: THREE.AdditiveBlending, transparent: true })
  const develop = make(developShader, {
    source: { value: frame.texture }, depth: { value: frame.depthTexture }, bloom: { value: levels[0].texture },
    pixel: { value: new THREE.Vector2() }, inkColour: { value: new THREE.Color(0x8490cb) },
    near: { value: 0.1 }, far: { value: 1000 },
    exposure: { value: exposure }, glow: { value: glow }, ink: { value: ink }, saturation: { value: saturation }
  })
  // One triangle that is larger than the screen.
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const page = new THREE.Mesh(geometry, develop)
  page.frustumCulled = false
  const eye = new THREE.Camera()

  function pass(material, to) {
    page.material = material
    renderer.setRenderTarget(to)
    renderer.render(page, eye)
  }
  function draw(scene, camera) {
    const { width, height } = renderer.domElement
    if (frame.width !== width || frame.height !== height) {
      frame.setSize(width, height)
      levels.forEach((level, i) => level.setSize(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))))
    }
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)

    levels.forEach((level, i) => {
      const from = i ? levels[i - 1] : frame
      down.uniforms.first.value = i ? 0 : 1
      down.uniforms.source.value = from.texture
      down.uniforms.pixel.value.set(1 / from.width, 1 / from.height)
      pass(down, level)
    })
    renderer.autoClear = false
    for (let i = levels.length - 1; i > 0; i--) {
      up.uniforms.source.value = levels[i].texture
      up.uniforms.pixel.value.set(1 / levels[i].width, 1 / levels[i].height)
      pass(up, levels[i - 1])
    }
    renderer.autoClear = true

    develop.uniforms.near.value = camera.near
    develop.uniforms.far.value = camera.far
    develop.uniforms.pixel.value.set(1 / width, 1 / height)
    pass(develop, null)
  }
  return { draw, uniforms: develop.uniforms }
}
```

`main.js` for all three examples together (with `index.html` and `little-land.js` from [chapter 5](05-light-and-shadow.md#a-small-land-of-your-own) and `paint.js` from [chapter 6](06-painted-surfaces.md#your-own-painted-light)):

<!-- code: example -->
```js
import * as THREE from 'three'
import { littleLand } from './little-land.js'
import { paint } from './paint.js'
import { littleLens } from './little-lens.js'

const { renderer, scene, camera } = littleLand(document.querySelector('canvas'))
paint(scene, { shadow: new THREE.Color(0x8490cb), rim: new THREE.Color(0xffdc92) })
const lens = littleLens(renderer)

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()
renderer.setAnimationLoop(() => lens.draw(scene, camera))
```

Things to know when you use it in your own project:

- **Nothing else may do tone mapping.** Leave `renderer.toneMapping` at its default, `NoToneMapping`. three.js skips it while it draws into a render target, but a shader that draws to the screen and holds `#include <tonemapping_fragment>` would get a second curve.
- **Make lamps brighter than white.** `new THREE.Color(9, 4.4, 1.3)` is allowed and is the only thing a lamp needs to glow.
- **Your own shader materials** must write linear colour. End them with `#include <colorspace_fragment>`. In a render target this does nothing, on the screen it turns linear into sRGB. The same material then works in both ways.
- **See-through things** should not write depth. Set `depthWrite: false` yourself, because `transparent: true` does not do it. Then they have no ink of their own, and that is usually what you want.
- `lens.uniforms.glow.value` and the others can be changed while the program runs. Build yourself a few sliders for the first evening.

Good next steps, in the order of what they give: lift and gain (two lines), grain (one line), contact shade (one more pass), light shafts.

## Try it

1. **Change one land.** In [aster.js](../src/scenes/aster.js) set `exposure:1.2`, then `.45`. Then put it back and set `lift:[.03,.0,.05]`. The shadows turn violet.
2. **See the ink.** In [lens.js](../src/real/lens.js) change `(.03+.56*toonPower*toonPower)` to `1.`. Trees and towers get the line of a comic, but the grass turns into scribble. This is why the ink is so quiet.
3. **Look into the lens.** Write one line at the very end of `main` in `develop`, after the last `gl_FragColor`: `gl_FragColor=vec4(vec3(blurShade(vAt)),1.);` shows the contact shade. `gl_FragColor=vec4(texture2D(bloom,vAt).rgb,1.);` shows the glow. The pictures in the overview were made this way.
4. **Too much of a good thing.** In [castle.js](../src/scenes/castle.js) change `glow:.085` to `.4`. A pale veil lies around every flame, and the stones near it lose their detail. Then try `.02`. Somewhere between is the place where you do not think of an effect, only of fire.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| The whole picture is too dark or too pale | sRGB is applied twice or not at all | Linear until the last line, then exactly once |
| Everything glows, also walls | The threshold is too low, or the lights are too strong | Start the glow at about 0.7 and lower the lights |
| Nothing glows | The target has normal 8-bit colour, so nothing is brighter than 1 | `type: THREE.HalfFloatType` |
| Black or white squares flash over the screen | One pixel is not a number, and the glow spreads it | Clean the colour in the first glow pass |
| Jagged edges since the lens is there | The render target has no smoothing | `samples: 4` |
| Floors are black with ink | Depth is compared with one neighbour | Compare opposite pairs |
| "Feedback loop" in the console | A pass reads the picture it writes to, or its depth | Use a second target, and let go of the depth before the next frame |
| Dark halos around near things | Contact shade is blurred across edges | Weigh the samples by their difference in depth |
| Bands in a clear sky | 256 levels are too few for a soft gradient | Add about 1 % grain at the end |
| Performance mode looks like another game | The film curve is gone | Put the same curve into the materials |

**Next:** [8. Materials without images](08-materials-without-images.md)
