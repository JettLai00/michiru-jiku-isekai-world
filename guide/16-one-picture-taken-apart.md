# 16. One picture taken apart

The chapters before this one explain the parts. This one puts them back together. It takes a single view of Lake Aster, removes everything that makes it pretty, and adds the parts back one at a time. If you read only one chapter to learn why the game looks the way it does, read this one.

![Lake Aster as the game shows it: a blue-roofed castle across a lake, hazy mountains, clouds, windmills and bright trees in front](images/apart-8-full.jpg)

**In short**

- No single trick does it. Eight quiet steps do, and each needs the ones before it.
- The largest jumps come from haze and from the surface shaders. The most famous effects, glow and outlines, are the smallest steps of all in this view.
- Good shapes come first. If the grey picture does not read, no shader saves it.
- Every step costs something. The table at the end says what.

**Files**

| File | What it does here |
| --- | --- |
| [src/world.js](../src/world.js) | Puts all the parts together, in this order |
| [src/scenery/horizon.js](../src/scenery/horizon.js) | Ground, mountains and sky |
| [src/scenery/citadel.js](../src/scenery/citadel.js) | The castle |
| [src/scenes/aster.js](../src/scenes/aster.js) | The art layer and the look of this land |
| [src/cast/sunlight.js](../src/cast/sunlight.js), [src/real/light.js](../src/real/light.js) | The shared light on every surface |
| [src/real/lens.js](../src/real/lens.js) | The final picture |
| [guide/explorer/explore.js](explorer/explore.js) | Leaves parts out. Press **L** to do this yourself |

## Step 0: only shapes

![The same view in plain grey: castle, bridge, floating islands, hills and mills are only shapes](images/apart-0-shapes.jpg)

Every surface has the same grey. Leaves are still square cards here, because the material that cuts them out is gone, and the sky is missing.

Look at what already works:

- **One hero.** The castle stands alone against the sky, a little left of the middle. Its outline is a triangle with one clear tip. You would know it as a castle from its shadow.
- **Three depths.** Mills, trees and an arch in front. The lake and the castle in the middle. Mountains behind. The eye can walk from one to the next.
- **A frame.** A tree on the right and the floating islands above hold the picture together.
- **Big, medium and small.** One large castle, several medium things, many small ones. A picture with things of only one size looks like a toy box.

[Chapter 18](18-camera-and-composition.md) is about this step. It costs nothing, and nothing later replaces it.

## Step 1: plain colours

![Bright flat colours without shadow or haze: the mountains are as dark and near as the trees](images/apart-1-plain.jpg)

Now each thing has a colour and the usual three.js light: one sun and one light for sky and ground together. This is where many three.js scenes stop. It is clean and it looks like plastic. Three reasons:

- The far mountains are as dark and strong as the trees in front, so the world looks small, like a model on a table.
- The meadow is one smooth green. No real ground is one colour.
- Nothing touches the ground. The mills seem to float.

## Step 2: shadows

![The same colours, now the mills and trees throw shadows on the meadow](images/apart-2-shadow.jpg)

One sun throws one large shadow picture over the whole valley. It is drawn once and kept, because mills and trees stand still. The mills now stand on the grass. See [chapter 5](05-light-and-shadow.md).

This step is small from far away and large when you walk. Shadows tell the feet where the ground is.

## Step 3: haze

![Pale blue haze lies over the castle and turns the mountains into soft layers](images/apart-3-haze.jpg)

This is the first big jump, and it is one line of code:

<!-- code: src/world.js -->
```js
  scene.fog=new T.FogExp2(...area.fog||[[0xb4d7f1,0xff9569,0x322d80,0xc7e2ff,0x095488,0xa4dafa,0xc0dfef,0x4b689b][region],[.00192,.00266,.00192,.00265,.0066,.00115,.00124,.00129][region]])
```

For Lake Aster that is the colour `0xb4d7f1` with a density of `.00192`. Far things take on the colour of the air. The mountains now lie far away, the castle stands in front of them, and the mills stand in front of the castle. Painters have done this for five hundred years and call it aerial perspective.

Two rules make it work:

- The haze has the colour of the sky near the horizon. Then the far edge of the world melts into the sky and nobody sees where it ends.
- It is thin enough that the hero landmark keeps its colours. If the castle turns grey, there is too much.

## Step 4: the art layer

![Bushes, stones, a wheat field and small details appear on the meadow](images/apart-4-art.jpg)

Every land has one file of its own for the things that make a place feel used: bushes, stones, a wheat field, fences, reeds along the shore. In this view they are small. When you stand among them, they are most of what you see.

Fields and walls have fixed places. The many small things are placed by rules and by a fixed seed, never by real chance. The same land grows every time. See [chapter 4](04-ground-and-paths.md) and [chapter 9](09-grass-trees-and-flowers.md).

## Step 5: surfaces with shaders of their own

![Paths appear in the meadow, forests cover the hills, and snow lies on the mountains](images/apart-5-surface.jpg)

The second big jump. Nothing was added to the scene. The same ground, hills and mountains now have small programs that decide their colour at every point:

- The meadow gets its path, worn earth, darker hollows and patches of sand.
- The far hill is suddenly covered with forest.
- Snow lies on the mountains, where the slope is gentle enough to hold it.
- The leaves glow a little where the light shines through.

The programs ask the same two questions everywhere. *Where am I in the world?* and *how steep is it here?* The answers, mixed with a small tile of noise, are enough for stone, earth, snow and moss. No picture is loaded. [Chapter 8](08-materials-without-images.md) shows how.

## Step 6: the shared light

![Colours are calmer and closer to each other, leaves are softer, stone has grain](images/apart-6-light.jpg)

Compare the trees with the step before. They were loud and each colour stood alone. Now everything seems to stand in the same air. The shared light is added to the material of every wall, stone and leaf in the land by one function, so a new object can never look as if it came from another game. It adds

- blue light from the open sky on everything that faces up, and a warm bounce below,
- relief and grain from noise, so that flat walls catch the light unevenly,
- the slow shade of clouds that drift over the land,
- soft dark contact around the foot of trunks and walls.

If your scene looks like a collection of things rather than a place, this is the step it needs. [Chapter 6](06-painted-surfaces.md).

## Step 7: toon bands and ink

![The light falls in soft steps and thin contours draw the roofs](images/apart-7-toon.jpg)

The light is gathered into three soft steps, as a painter would do it, shadows get a violet blue instead of grey, and a thin dark line follows the edges of near things. From this far away you hardly see it, and that is on purpose: the lines fade with distance, and the bands give way to plain daylight. Go close and it is a painted world:

![The same meadow from eye height: the steps of light and the fine contours are easy to see](images/apart-close.jpg)

## Step 8: the final picture

![The finished picture, with a soft glow where the clouds are brightest](images/apart-8-full.jpg)

The last step is glow around what is really bright. In daylight it is a breath. At night, in the lantern town or with a spell, the same step carries the picture:

![Lanternwick at dusk with glow](images/land-village.jpg)

The film curve, the grade and the vignette were on in all the pictures above, because without them the brightness of the steps could not be compared. [Chapter 7](07-the-final-picture.md) switches those off too.

## Watch the land being built

The other way round is just as useful: begin with nothing and see things arrive.

https://github.com/user-attachments/assets/2f76e56e-3ae1-46d7-9290-a55668a485e0

This is the finished land, and nothing in it was made for the film. Press **B** in the explorer to watch it live. The other lands build themselves too, without the file names.

[build-up.js](explorer/build-up.js) goes through all meshes and gives every material a few extra lines of shader. One number, the time, runs them all.

**Who made what?** The meshes carry plain names such as `Walking surface` or `Cloudcourt • keep`. A short list says which names belong to which file and when they come: [plan-aster.js](explorer/plan-aster.js). Name your meshes. Here is one reason why. The sizes on the labels are counted from the files when the explorer is built.

**Plants grow** out of the ground below them. The heights of the land lie in a small texture. A corner starts at that height and moves to its real place:

<!-- code: guide/explorer/build-up.js -->
```glsl
  if(filmBase.y>.5)low=texture2D(filmGround,clamp(fw.xz/filmSize+.5,0.,1.)).r;
  if(filmTurn.w<1.5&&p<1.)fw.y=mix(low,fw.y,filmTurn.w<.5?1.-pow(1.-p,3.):filmBack(p));
```

`p` runs from 0 to 1. It starts later for things that are further from the camera, so the work travels away from you like a wave.

**Buildings come piece by piece,** although a castle is only a few meshes. The program looks which corners hang together. Every closed piece is one box, one roof, one window frame. Each gets a turn, from the lowest to the highest, and grows out of its own foot:

<!-- code: guide/explorer/build-up.js -->
```glsl
  float p=clamp((filmT-filmTurn.x-filmTurn.y*filmPart.w)/filmTurn.z,0.,1.);
  if(p<1.){transformed=mix(filmPart.xyz,transformed,filmBack(p));transformed.y+=(1.-p)*(1.-p)*filmBase.y;}
```

`filmBack` goes a little too far and comes back. That small overshoot makes the pieces feel as if they snap into place.

**The white look** needs no second material. The direction of a surface can be worked out from two neighbouring pixels, and that is enough for a simple light:

<!-- code: guide/explorer/build-up.js -->
```glsl
  vec3 n=normalize(cross(dFdx(vFilm),dFdy(vFilm)));if(dot(n,cameraPosition-vFilm)<0.)n=-n;
```

You can use the same idea in a game: a bridge that builds itself when a quest is done, or a town that comes back to life.

## What each step costs

The figures are what the renderer counted for this view in the explorer. The game itself draws fewer triangles, because it uses a lighter ground there: see [chapter 4](04-ground-and-paths.md).

| Step | Draw calls | Triangles | Work for the graphics card |
| --- | --- | --- | --- |
| 1 Plain | 125 | 1,054,714 | The base |
| 2 Shadows | 125 | 1,022,572 | One extra drawing when the land opens, then a few lookups for each pixel |
| 3 Haze | 125 | 1,022,572 | Next to nothing |
| 4 Art layer | 137 | 1,189,180 | 12 draw calls, about 167,000 triangles |
| 5 to 7 Surfaces, light, toon | 137 | 1,189,180 | Longer programs for each pixel, nothing for the processor |
| 8 Final picture | 137 | 1,189,180 | Several passes over the screen, most of them at half size or smaller |

Step 1 has more triangles than step 2 for a simple reason: distant trees change to a lighter form only after the shadow picture has been drawn, and in step 1 it never is.

The numbers barely move. Most of the beauty is not in more things but in what each pixel is asked. That is also why the game can turn itself down on a slow device: it draws fewer pixels, and the look stays.

## Do this with your own scene

Go through the same steps with your own picture, and stop at the first one that fails:

1. Make everything grey. Can you name the hero of the picture in one second?
2. Is there something near, something in the middle and something far?
3. Do things stand on the ground?
4. Is the far end of the world the colour of the sky?
5. Is any large surface one flat colour?
6. Do all things share the same light?
7. Is the shadow a colour, or only darker?
8. Only now: does it glow in the right places?

Most scenes that "need better graphics" fail at step 1, 4 or 5. Glow and outlines do not help there.

## Try it

- Open `?land=veil` in the explorer and press **L** several times. At night glow and shared light change much more than in Lake Aster. Which step matters most there?
- In [src/world.js](../src/world.js) change the haze of Lake Aster from `.00192` to `.0005` and then to `.006`. Watch how large the world feels.
- Walk to a stone wall and press **L** until it says "Without the shared light". Walk back twenty metres and do it again.

**Next:** [17. Spells and effects](17-spells-and-effects.md)
