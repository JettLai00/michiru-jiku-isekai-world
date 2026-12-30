# 19. The fourteen lands

Each land of Ardora began with one sentence, and everything in it had to serve that sentence. This chapter walks through all fourteen, the three rooms and the long road between them. For each you get the idea, the colours, the trick that makes it special, and the file to open first.

![The first views of the fourteen lands and one room, side by side: every one has its own colour and its own landmark](images/magic-arrivals.jpg)

**In short**

- One idea, one landmark, one pair of colours. If you cannot say a land in one sentence, it is two lands.
- Lands that follow each other should differ. Here a night follows a sunset, and the deep sea follows the high sky.
- Shadows are never grey. Every land has its own shadow colour and its own colour for bright edges. By day the two are nearly opposites, in the lands of night and water they lie closer together.
- Each land has one technical idea that no other land has. The rest is shared.
- The six later lands are built from fewer and larger meshes, so they need far fewer draw calls.

**Files**

| File | What it does |
| --- | --- |
| [regions.js](../src/regions.js) | Names, places and texts of the first eight lands |
| [src/realms/castle-data.js](../src/realms/castle-data.js) and its five neighbours | The same for the six later lands, with ground, light and haze |
| [world.js](../src/world.js) | Light and haze of the first eight, and the order in which a land is built |
| [toon.js](../src/cast/toon.js) | `palettes`: shadow and edge colour of every land |
| [src/scenes/aster.js](../src/scenes/aster.js) and its neighbours | The art layer: the look, the film shots, the finest details |

## How to read this chapter

Every section has a small table with four colours:

- **Haze** is the colour that far things fade into.
- **Sun** is the colour of the main light, in the night lands of the moon.
- **Shadow** tints everything the light does not reach.
- **Edge** is the bright rim on the side toward the light.

The colours are those the world really uses after it is built. A land may start with one value in a table and change it in its own file. [Chapter 5](05-light-and-shadow.md) has the full list with strengths and distances.

**Draw calls and triangles** were counted in the explorer for the first view of the land, on a laptop, without characters. A **draw call** is one order to the graphics card. [Chapter 20](20-fast-on-every-device.md) has the measurements for turning around, flying and phones.

To visit a land, start the explorer and add its short name to the address, for example <http://localhost:4173/?land=veil>. The short name stands under each heading.

## How a palette is chosen

Look at the shadow and edge colours of all lands together. They are the two columns of `palettes` in [toon.js](../src/cast/toon.js):

| Land | Shadow | Edge | Feeling |
| --- | --- | --- | --- |
| Lake Aster | `#8490cb` blue violet | `#ffdc92` pale gold | Morning |
| Sunreach Isles | `#a368ab` plum | `#ffad56` orange | Last hour of the day |
| The Veil | `#6450bc` violet | `#50ffed` turquoise | Glowing night |
| Skysea | `#748ece` sky blue | `#ffe1b0` cream | High air |
| Blue Deep | `#3458bf` deep blue | `#57fff0` turquoise | Under water |
| Cobalt Line | `#568add` clear blue | `#ffedb7` pale yellow | Seaside noon |
| Crown Vale | `#8182af` grey violet | `#ffd177` gold | Mild spring day |
| Starwatch | `#5250a2` night blue | `#8bdcff` ice blue | Starlight |
| The Hollow Castle | `#654193` purple | `#ff9461` ember | Fire in the rain |
| Dragonfall Caldera | `#755098` purple | `#ffb36b` apricot | Heat and dusk |
| Lanternwick | `#834794` berry | `#ffb447` lamp yellow | Evening fair |
| Aurorafall Fjord | `#4659a5` cold blue | `#6beaff` ice | Polar night |
| Hanamori Springs | `#886abe` lilac | `#ffb58d` peach | Blossom |
| The Starleaf Archive | `#6446a8` violet | `#50f7dc` mint | Deep wood |

Two things repeat. By day the shadow is cool and the edge is warm, because the sun is warm and the sky fills the shadows with blue. In lands that glow by themselves it is violet against turquoise. There is no pure grey and no black in the whole table.

One land changes its row later: the art layer of the Veil calms the shadow to `#5a5fae`.

If you make a land of your own, choose these two colours first. Then take the haze from the lower part of the sky. Three colours, and half of the mood is there.

## 1. Lake Aster

`?land=aster`

**The idea:** a bright morning on the road to a castle across the water.

![Lake Aster: a white castle with blue roofs across the lake, windmills and red trees on green hills in front](images/land-aster.jpg)

![At the shore: a golden ring gate stands on the path, behind it the castle, the bridge and a floating rock](images/magic-aster.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#b4d7f1` | `#ffe7ba` | `#8490cb` | `#ffdc92` | 145 | 1.26 million |

**What makes it special.** This is the land everybody sees first, so it has to say "it is good to be here". It uses all the classic tools at once: three clear depths, one hero, a frame of leaves, a path. The castle stands across the lake, so you cannot reach it at once, and that makes you look at it again and again.

The technical heart is the lake. It is a flat sheet that knows how deep it is at every spot, and [chapter 10](10-water.md) builds it step by step. The castle is one group of a few large meshes made from turned and stretched profiles. Around your feet, the art layer adds what tells you that people live here: a worn kerb along the path with gaps in it, wheat sown in rows, reeds, a ferry landing.

**Files:** [lake.js](../src/scenery/lake.js), [citadel.js](../src/scenery/citadel.js), [grove.js](../src/scenery/grove.js), [meadow.js](../src/scenery/meadow.js), [scenes/aster.js](../src/scenes/aster.js)

**Look first at** the comments with dashes in `scenes/aster.js`. They read like a list of what a real place needs. Then see [chapter 16](16-one-picture-taken-apart.md), which takes this view apart.

## 2. Sunreach Isles

`?land=sunreach`

**The idea:** the last hour of the day, on islands above the clouds.

![Sunreach: a giant ring in front of the low sun, layered red rock and red trees above a sea of clouds](images/land-sunreach.jpg)

![At eye level: a wing of golden feathers in dry grass, behind it the double ring around the setting sun](images/magic-sunreach.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#ff9569` | `#ffa860` | `#a368ab` | `#ffad56` | 153 | 1.17 million |

**What makes it special.** You look straight into the light. The visible sun stands low behind the landmark, so grass and rock have glowing edges and the near side of everything is in plum shadow. The rock is drawn in layers of different red, like real sandstone, and those lines help the eye to read how the cliffs turn.

The clouds between the islands are not painted. They are a **volume**: for each pixel the shader walks through the air in small steps and asks how much cloud is there.

<!-- code: src/scenes/sunreach.js -->
```glsl
        for(int i=0;i<${steps};i++){
          float f=(float(i)+jitter)/float(${steps}),t=t0+span_*f*(.4+.6*f);
          float dt=span_*(.4+1.2*f)/float(${steps});
          vec3 p=eye+rd*t;
          float coarse=smoothstep(110.,360.,t),d=cloudAt(p,coarse);
```

There are 42 steps on a laptop and 24 on a phone. Near steps are short, far steps are long. `jitter` moves the start by a random bit for each pixel, so the steps do not show as rings. The clouds are drawn into a smaller picture and laid over the land afterwards. [Chapter 11](11-skies-clouds-and-weather.md) explains the method.

**Files:** [scenes/sunreach.js](../src/scenes/sunreach.js), [sun-relics.js](../src/scenery/sun-relics.js)

**Look first at** `cloudVolume` in `scenes/sunreach.js`. Fly into the clouds with F.

## 3. The Veil

`?land=veil`

**The idea:** a night in which the plants give the light.

![The Veil: a gigantic tree with turquoise and violet leaves glows over a dark lake, with northern lights and a large moon](images/land-veil.jpg)

![At eye level: glowing violet and blue mushrooms with hanging drops beside a path, turquoise trees and an aurora behind](images/magic-veil.jpg)

| Haze | Moon | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#283264` | `#9cefff` | `#5a5fae` | `#50ffed` | 141 | 1.45 million |

**What makes it special.** The hero is alive. The World Tree on the far shore has bark with ridges and veins, and light runs in those veins. There is a moon harp in this land. When its string is plucked, a wave of light runs out along every root and branch of the tree. That needs no animation at all, only the time of the note:

<!-- code: src/scenery/worldtree.js -->
```glsl
      float bWave=length(bPos-vec3(0.,20.,0.))-(treeTime-treePluck)*26.;
```

`length(…)` is how far a spot of the bark is from the heart of the tree. The second part is how far the light has come, at 26 metres per second. Where both are equal, the bark glows. One subtraction makes a tree answer.

The hardest thing about a night land is that it must be dark and readable at the same time. The answer here is that dark things always stand in front of something lighter: trees before the lake, mountains before the aurora.

**Files:** [worldtree.js](../src/scenery/worldtree.js), [night-relics.js](../src/scenery/night-relics.js), [scenes/veil.js](../src/scenes/veil.js)

**Look first at** `pluck` in `worldtree.js`, and then at who sets it in `night-relics.js`.

## 4. Skysea

`?land=skysea`

**The idea:** an ocean of air, and giant rays that swim through it.

![Skysea: floating islands with ruins and waterfalls above white clouds, a blue ray glides past on the left](images/land-skysea.jpg)

![At eye level: a small boat with a striped sail stands moored in flowers, behind it an island with an arch and falling water](images/magic-skysea.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#9dbfe2` | `#fff3cb` | `#748ece` | `#ffe1b0` | 98 | 0.96 million |

**What makes it special.** Everything is borrowed from the sea and put into the sky: rays, moored boats, a tide of clouds. The land under your feet is a chain of islands with bridges. Falling off is not possible. You can fly, and a landing always brings you back to stone.

The rays are called tidewings. Each is one smooth body made of cross sections, from the middle to the tip of the wing. The shader bends it, so a wingbeat costs the processor almost nothing. The large ones beat slowly, the small ones faster:

<!-- code: src/scenery/tidewing.js -->
```js
      stroke.value=3.02+i*2.45+t*(.77+.73*(1-r/43))
```

`r` is the size. That small bracket is why the big one looks big. Heavy animals move slowly, and if you forget that, a giant looks like a toy.

**Files:** [skysea.js](../src/scenery/skysea.js), [tidewing.js](../src/scenery/tidewing.js), [scenes/skysea.js](../src/scenes/skysea.js)

**Look first at** `sections` at the top of `tidewing.js`. Twelve rows of numbers are the whole body.

## 5. Blue Deep

`?land=deep`

**The idea:** the floor of a warm sea, with a palace at the edge of sight.

![Blue Deep: rays of light fall through blue water on pale sand, with coral, red fish and sea grass](images/land-deep.jpg)

![At eye level: singing stones in blue and violet on rippled sand, behind them a palace with curved roofs and warm lamps](images/magic-deep.jpg)

| Haze | Light from above | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#095488` | `#b5ffff` | `#3458bf` | `#57fff0` | 119 | 0.89 million |

**What makes it special.** There is no water here. There is only what water does to light:

- A strong blue haze, by which half of all colour is gone after about 126 metres.
- A bright ceiling. If you look up from under water, you see the sky only inside a round window above you. Outside it the surface mirrors the deep. This is real, it is called **Snell's window**, and the shader has it.
- A moving net of bright lines on the sand. Such lines are called **caustics**. Waves work like lenses and gather the sun. The net is calculated once as a picture and then laid down in several moving layers.
- Fish in schools. Each fish is one copy of a small shape, and the shader steers it.

The palace on its rock is far enough away to be a promise. Its lamps are the only warm colour in the whole land, and that is why you see them.

**Files:** [deep.js](../src/scenery/deep.js), [tide-relics.js](../src/scenery/tide-relics.js), [palace.js](../src/scenes/palace.js), [scenes/deep.js](../src/scenes/deep.js)

**Look first at** `focusMap` in `deep.js`: twenty lines that make the net of light. [Chapter 10](10-water.md) explains it.

## 6. Cobalt Line

`?land=rail`

**The idea:** a railway across the open sea, on the brightest day of summer.

![Cobalt Line: a long stone viaduct swings in a curve through turquoise water, with sailing boats and white cliffs](images/land-rail.jpg)

![Close to the water: three arches of the viaduct with wet, dark feet, foam around them and white cliffs behind](images/magic-rail.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#a4dafa` | `#fff0ce` | `#568add` | `#ffedb7` | 90 | 1.07 million |

**What makes it special.** It is almost empty: sea, sky, chalk and one line. The haze is the thinnest of all lands, so you can see for more than half a kilometre. The viaduct is drawn as one great curve that leads the eye out, comes back and disappears. A straight bridge would be a border. A curved one is a journey.

The track is one closed curve, and everything on it asks one function where the train is:

<!-- code: src/scenery/sealine.js -->
```js
// The drone reel may call the train to the bridge it is filming. The sound,
// the steam and the carriages all read the same distance, so they agree.
```

This is a pattern worth stealing. If sound, smoke and wheels each count their own time, they drift apart. If all of them ask for one distance, they cannot.

**Files:** [sealine.js](../src/scenery/sealine.js), [daylight.js](../src/scenery/daylight.js), [scenes/rail.js](../src/scenes/rail.js)

**Look first at** `trainDistance` and `railway` in `sealine.js`.

## 7. Crown Vale

`?land=vale`

**The idea:** stone elephants as large as hills carry the last castles of an old kingdom.

![Crown Vale: a herd of enormous stone elephants with castles on their backs walks through the mist of a green valley](images/land-vale.jpg)

![At eye level: a small gate with bells stands on the path, and behind it an elephant of stone fills half the sky](images/magic-vale.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#c0dfef` | `#ffedbb` | `#8182af` | `#ffd177` | 94 | 1.36 million |

**What makes it special.** Size. How do you show that something is 200 metres tall? With small things of known size next to it: a bell gate, trees, windows. With haze between its legs. And with slowness.

Every giant is one mesh, although its legs, ears and trunk move:

<!-- code: src/scenery/giants.js -->
```js
// One buffer per giant. Every corner knows which joints carry it, so the
// whole animal is a single draw. `far` lists every second corner of each
// loft: the same silhouette for a quarter of the triangles.
```

From far away only the list `far` is drawn. It uses the same points and leaves half of them out in each direction. So there is no second model, almost no extra memory, and the outline stays the same.

**Files:** [giants.js](../src/scenery/giants.js), [scenes/vale.js](../src/scenes/vale.js)

**Look first at** `herd` in `giants.js`. Six rows with place, size and direction are the whole composition. Move one and see how much the picture depends on it. [Chapter 15](15-animals-creatures-and-giants.md) builds a giant.

## 8. Starwatch

`?land=stars`

**The idea:** one warm fire under a very large sky.

![Starwatch: a lit tent with a campfire on a dark hill, mountains with snow, and the Milky Way above](images/land-stars.jpg)

![At eye level: the fire in front of the tent, a string of lanterns, a camp table and white flowers in the dark](images/magic-stars.jpg)

| Haze | Moon | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#4b689b` | Cold blue white | `#5250a2` | `#8bdcff` | 103 | 1.21 million |

**What makes it special.** Contrast of temperature. The land is blue and quiet, and one spot is orange. Your feet go there on their own.

The stars are real points on a sphere, not a picture. That brings an old problem: a star smaller than a pixel appears and disappears while you turn. The solution stands in the source:

<!-- code: src/scenery/starwatch.js -->
```js
  // One point per star. The faintest never shrink below a pixel, they dim
  // instead, so they stay in the sky and do not crawl on a small screen.
```

Remember this for all tiny things, such as wires, grass in the distance and sparks. Do not let them get thinner than a pixel. Make them fainter.

**Files:** [starwatch.js](../src/scenery/starwatch.js), [scenes/stars.js](../src/scenes/stars.js)

**Look first at** the point shader for the stars in `starwatch.js`, then at the fire in [chapter 12](12-fire-lanterns-and-floating-things.md).

## 9. The Hollow Castle

`?land=castle`

**The idea:** a black keep in the rain, and somebody has lit the fires.

![The Hollow Castle: a dark keep with many towers and a round stained glass window, a bridge with burning braziers over glowing lava](images/land-castle.jpg)

![Inside: a red carpet leads between pillars and fire bowls to an empty throne, with coloured windows on both sides](images/magic-castle.jpg)

| Haze | Moon | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#6b527b` | `#b9c8ff` | `#654193` | `#ff9461` | 47 | 0.41 million |

**What makes it special.** A gloomy place without any grey. The stone is violet, the fire is orange, the glass has all colours, and wet stones mirror them.

From here on the lands are built in another way. Instead of many materials there is one, which knows what each corner is made of:

<!-- code: src/realms/castle.js -->
```js
// The masonry shader draws each material by kind: 1 ashlar, 2 roof slate,
// 3 bark, 4 forged metal, 5 cloth, 6 raw rock and 7 carving. Others are plain.
```

(Ashlar is stone cut into neat blocks.) A tower, its roof and its iron door can now be one mesh and one draw call. This is why the castle needs a third of the draw calls of Lake Aster.

The light of the fires on the walls is also cheap. `firelight` runs once when the land is built. It goes through all corners of the mesh, asks how far the next flames are, and stores the warmth in the corner. No lamp has to be calculated later.

**Files:** [castle.js](../src/realms/castle.js), [castle-data.js](../src/realms/castle-data.js), [scenes/castle.js](../src/scenes/castle.js)

**Look first at** `firelight` in `castle.js`. It is short and you can use it anywhere. [Chapter 13](13-buildings-and-props.md) explains the material by kind.

## 10. Dragonfall Caldera

`?land=nest`

**The idea:** a volcano full of dragon nests, and the oldest dragon looks at you.

![Dragonfall Caldera: an enormous white dragon with spread wings rises before you, with a dark sun and red rock behind](images/land-nest.jpg)

![Close: the head of the white dragon with golden horns, turquoise eyes and fine scales](images/magic-nest.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#e79088` | `#ffdac0` | `#755098` | `#ffb36b` | 46 | 0.78 million |

**What makes it special.** The hero is not a building but a face. The white elder stands in the middle of the crater. Her head is 54 metres above the ground and her wings reach 75 metres to each side. She is white in a land of red and violet, so nothing else can win.

She is code, too: rings along curves for the body, thin sheets for the wings, and a hide that is calculated once.

<!-- code: src/realms/porcelain.js -->
```js
// Periodic cellular relief. Bake the hide once, including tangent derivatives,
// so a distant scale converges to the average colour instead of flickering.
```

In plain words: the pattern of scales is stored as a picture together with its slopes. The graphics card can shrink a picture cleanly. So from far away the scales melt into a soft white, where a formula would flicker.

**Files:** [nest.js](../src/realms/nest.js), [nest-elder.js](../src/realms/nest-elder.js), [porcelain.js](../src/realms/porcelain.js), [nest-drakes.js](../src/realms/nest-drakes.js), [hatch.js](../src/realms/hatch.js)

**Look first at** `hide` in `porcelain.js`. Then walk up to a nest.

## 11. Lanternwick

`?land=village`

**The idea:** the whole village stays up for the first lantern flight.

![Lanternwick from above: timber houses with red roofs around a square with a fountain, a clock tower, and lanterns rising into a pink sky](images/land-village.jpg)

![In the square: a fountain with a star, lanterns and flags overhead, the clock tower and lit windows](images/magic-village.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#ffab84` | `#ffbf81` | `#834794` | `#ffb447` | 58 | 0.78 million |

**What makes it special.** Warmth. The haze is orange and close, so the town feels wrapped up. Almost every light is yellow and small, and there are hundreds.

Like the castle, the town has one material. Here is how it knows where a beam ends and a tile begins:

<!-- code: src/realms/village.js -->
```js
// Every wall, beam and tile in town shares one material. A corner carries
// [surface, along, across, seed] in metres, so grain and courses follow the
// real part instead of the world, and the whole street is a few draws.
```

Read the second line twice. Many procedural materials take their pattern from the place in the world. Then a slanted beam has straight grain running through it like a cut from a photograph. If the pattern is measured along the part itself, the grain follows the beam.

Eleven traders walk and stand in the square. They share one body, drawn as instances, with a simpler costume from a few steps away. Their faces are the one small painting in all the lands. It is packed as text in [trader-face.js](../src/realms/trader-face.js).

**Files:** [village.js](../src/realms/village.js), [village-folk.js](../src/realms/village-folk.js), [village-leaves.js](../src/realms/village-leaves.js), [scenes/village.js](../src/scenes/village.js)

**Look first at** `surface` in `village.js`: twelve words from which a town is built.

## 12. Aurorafall Fjord

`?land=frost`

**The idea:** water so still that you see the palace twice.

![Aurorafall Fjord: a blue palace of ice and stone at the end of a frozen fjord, mirrored in black ice under green northern lights](images/land-frost.jpg)

![Near the ice: cracks and snow on the dark surface, lanterns lead across it to the stairs of the palace](images/magic-frost.jpg)

| Haze | Moon | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#527aaf` | `#b7dbff` | `#4659a5` | `#6beaff` | 35 | 0.46 million |

**What makes it special.** The mirror. A true reflection means that the land is drawn a second time, upside down. That can cost as much as the land itself. Here it is made cheap in three ways: only the far shore with the palace is drawn into it, the mirror picture is small (768 pixels, 448 on phones), and while you stand still it is drawn again only about six times per second. The ice breaks the image anyway, so nobody misses the fine details.

Over the mirror lie cracks, buried fractures and tongues of snow. The buried ones slide against the surface when you move your head:

<!-- code: src/realms/frost.js -->
```glsl
      // Buried layers slide against the surface as the eye moves.
      vec2 sink=v.xz/max(v.y,.16);
```

This is **parallax**. The same crack picture is read a second time, shifted by the direction of the view. The ice gets a thickness of half a metre, and it is still one flat sheet.

The land also has the fewest colours of all: blue, turquoise, and small orange lamps. It is the easiest one to learn from.

**Files:** [frost.js](../src/realms/frost.js), [frost-data.js](../src/realms/frost-data.js), [winter.js](../src/realms/winter.js), [scenes/frost.js](../src/scenes/frost.js)

**Look first at** `inlet` in `frost.js`.

## 13. Hanamori Springs

`?land=spring`

**The idea:** an old inn between cherry trees, with warm light behind paper.

![Hanamori Springs: a red bridge leads to a tall wooden inn with many roofs between pink cherry trees, with round lanterns at both sides](images/land-spring.jpg)

![Closer: the upper floors of the inn with blue tiles, glowing paper windows and snowy mountains behind](images/magic-spring.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#fad9dd` | `#ffdfb4` | `#886abe` | `#ffb58d` | 79 | 0.58 million |

**What makes it special.** Softness. The haze is pink and pale, and there is hardly a dark spot in the picture. Red wood and dark blue tiles give it bones. Without them it would melt.

The windows are the finest detail. They are flat, but you see a room:

<!-- code: src/realms/spring.js -->
```js
// Paper screens with a room behind them. A lamp, a guest or a branch stands at
// its own depth, so it slides behind the lattice as you walk by.
```

The shader takes the direction in which you look and shifts the lamp by it, more for things that stand deeper. In some windows somebody is home. You see only a shadow. That is enough to believe in the whole house.

**Files:** [spring.js](../src/realms/spring.js), [spring-air.js](../src/realms/spring-air.js), [scenes/spring.js](../src/scenes/spring.js)

**Look first at** `screens` in `spring.js`. Then walk along the front of the inn and watch the lamps move.

## 14. The Starleaf Archive

`?land=wood`

**The idea:** a library that grew in the trees.

![The Starleaf Archive: a wooden library with many lit windows stands between huge trunks, with blue mist, lanterns and flying pages](images/land-wood.jpg)

![At eye level: two tall shelves full of books stand open in the forest under a wooden balcony with lamps](images/magic-wood.jpg)

| Haze | Moon | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#2c405f` | `#a9c6f2` | `#6446a8` | `#50f7dc` | 31 | 0.58 million |

**What makes it special.** It is the darkest land and feels the safest, because the rule is so simple. The comment above the light says it:

<!-- code: src/realms/wood.js -->
```js
  // Slate moonlight and warm earth bounce, so lamplight is the only gold.
```

If only one thing in a picture is gold, everybody looks there.

There are dozens of lanterns, and hardly any of them is a real lamp for three.js. They never move, so their warmth is worked out once:

<!-- code: src/realms/wood-flora.js -->
```js
// Lanterns never move, so their warmth is baked once: per corner on wood and
// leaves, and into one small map for everything that grows near the floor.
```

The second half is the clever part. Grass and ferns are instances. All copies share the same corners, so nothing can be stored there. They look up their light in a small map of the ground, by their place.

The windows look into furnished rooms with shelves and a lamp, by the same trick as in Hanamori.

**Files:** [wood.js](../src/realms/wood.js), [wood-archive.js](../src/realms/wood-archive.js), [wood-flora.js](../src/realms/wood-flora.js), [scenes/wood.js](../src/scenes/wood.js)

**Look first at** `bake` and `poolMap` in `wood-flora.js`.

## The three rooms

Rooms are places with a ceiling. They load alone, so they can spend everything on a small space. [Chapter 14](14-rooms-of-their-own.md) builds one.

### The Vault of Tides

`?land=vault`

**The idea:** a treasure hall below the ground that remembers the sky.

![The Vault of Tides: a long vaulted passage with torches and banners, turquoise crystals in niches, a star circle in the floor](images/room-vault.jpg)

![At the end of the hall: a great round door with the phases of the moon glows blue under a ceiling full of golden stars](images/magic-vault.jpg)

| Haze | Shadow side | Warm side | Draw calls | Triangles |
| --- | --- | --- | --- | --- |
| `#16244e` | Blue violet stone | Torches, gold | 13 | 0.30 million |

**What makes it special.** The comment at the top of its workshop says it all:

<!-- code: src/adventure/vault-craft.js -->
```js
// The mason's yard for the vault. Every solid part of the hall is cut here and
// merged into one mesh with one shader, and everything that only shines (dust,
// flames, light shafts) into a second. Two draw calls for the whole place.
```

The other eleven are the passes of the final picture. So this is the limit of what merging can do, and it is a good place to study it.

**Files:** [vault.js](../src/adventure/vault.js), [vault-craft.js](../src/adventure/vault-craft.js)

### The Throne Hall

`?land=throne`

**The idea:** a palace under the sea with a floor like still water.

![The Throne Hall: red pillars with golden bands stand on a shining jade floor, at the end a throne in a giant shell](images/room-throne.jpg)

![Before the throne: white steps lead up to an open shell with a pearl, behind it a round window into the sea](images/magic-throne.jpg)

| Haze | Walls | Accent | Draw calls | Triangles |
| --- | --- | --- | --- | --- |
| `#095488` | Red coral, dark blue | Gold, jade | 31 | 0.24 million |

**What makes it special.** The floor mirrors the hall, but nothing is drawn twice, and there is no mirror picture:

<!-- code: src/scenes/throne.js -->
```js
// The floor answers with what stands around it. It is worked out from the measures of
// the hall, so nothing has to be drawn twice.
```

The shader knows how wide, long and high the hall is and where the pillars stand. For each spot of the floor it follows the reflected ray to the next wall and works out what colour is there. This works in any room that is a simple box, and it costs a few lines of arithmetic.

**Files:** [throne.js](../src/scenes/throne.js), [throne-ground.js](../src/throne-ground.js)

### The Luggage Train

`?land=train`

**The idea:** running on the roofs of a train at full speed.

![On the roof of the train: brown roof panels lead forward, with bright sea on both sides and white cliffs at the right](images/room-train.jpg)

![From above: the train crosses the endless viaduct through a blue and turquoise sea](images/magic-train.jpg)

| Haze | Sun | Shadow | Edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- | --- |
| `#a4dafa` | `#fff0ce` | `#568add` | `#ffedb7` | 68 | 0.38 million |

**What makes it special.** The train does not move:

<!-- code: src/scenes/train.js -->
```js
// The luggage train of the Cobalt Line, to run on. The train stands still and the world runs
// past it: the viaduct and its lamps, the sea, chalk cliffs, islands and gulls. Everything
// that moves takes its place from one number, the metres the train has gone (travel).
```

If the train moved at 14 metres per second, every step on its roof would have to be added to that movement, and small errors would shake the picture. Since the world moves instead, walking works as on any other ground. The arches repeat every 21.6 metres, so a few of them, moved again and again, make a bridge without an end.

**Files:** [train.js](../src/scenes/train.js), [train-ground.js](../src/train-ground.js), [sealine.js](../src/scenery/sealine.js)

## The High Road

`?land=road`

**The idea:** you could walk to all of these places.

![The High Road: a paved path leads between golden autumn trees, past a hand cart, toward the horizon](images/room-road.jpg)

![A dark district of the road: a lonely tower with lit windows in a red dusk, bare trees and a coloured gate](images/magic-road.jpg)

| Haze | Sun | Shadow and edge | Draw calls | Triangles |
| --- | --- | --- | --- | --- |
| Blended, `#f0b98c` near Sunreach | `#ffe7bb` | Blended from the lands | 110 | 1.20 million |

**What makes it special.** One continuous land of 784 by 584 metres joins all fourteen, with a gate for each. The colours of the lands blend while you walk. For every place the road knows how much of each district is there, and haze, shadow and edge are mixed by these shares:

<!-- code: src/adventure/highroad.js -->
```js
    for(const [to,from] of [[scene.fog.color,moods],[shadowDye.value,cool],[rimDye.value,warm]]){
      to.setRGB(0,0,0);for(let i=0;i<share.length;i++)to.r+=from[i].r*share[i],to.g+=from[i].g*share[i],to.b+=from[i].b*share[i]
    }
```

You walk from summer into red dusk in a minute, and at no point can you say where it changed.

A sun shadow for such a large land would be blurred. So the shadow covers only the surroundings and follows you in strides of 38 metres. Between two strides nothing has to be drawn again.

To be honest about it: the road is finished and tested, but it is switched off in the game (`openRoad` in [network.js](../src/adventure/network.js)). For now the lands are visited one by one. In the explorer you can walk it.

**Files:** [highroad.js](../src/adventure/highroad.js), [landscape.js](../src/adventure/landscape.js), [network.js](../src/adventure/network.js), [road-forest.js](../src/adventure/road-forest.js), [scenes/road.js](../src/scenes/road.js)

**Look first at** `moods` in `highroad.js` and the loop above.

## Which land should I study?

| You want to learn | Land | Then read |
| --- | --- | --- |
| Composition | Lake Aster, The Hollow Castle | [18](18-camera-and-composition.md) |
| Water | Lake Aster, Cobalt Line | [10](10-water.md) |
| Ice and mirrors | Aurorafall Fjord | [10](10-water.md) |
| Clouds | Sunreach Isles | [11](11-skies-clouds-and-weather.md) |
| Night that is still readable | The Veil, Starwatch, The Starleaf Archive | [5](05-light-and-shadow.md) |
| Many lights without lamps | The Hollow Castle, The Starleaf Archive | [12](12-fire-lanterns-and-floating-things.md) |
| Few draw calls | Vault of Tides, Aurorafall Fjord | [20](20-fast-on-every-device.md) |
| Buildings | Lanternwick, Hanamori Springs | [13](13-buildings-and-props.md) |
| Giants and movement | Crown Vale, Skysea, Dragonfall Caldera | [15](15-animals-creatures-and-giants.md) |

## Plan a land of your own

Fill in this card before you write code. If a line stays empty, think about it first.

```text
Idea in one sentence:
Landmark (its outline as a shape):
Where is the light, and what is dark before it?
Haze:            Shadow:            Edge:
What stands close to the camera in the first view?
What leads from there to the landmark?
The one new technical idea:
What moves slowly? What moves fast?
The one warm (or cold) spot:
```

Here is the card for the fjord: *Water so still that you see the palace twice. A tall narrow palace between two walls. The aurora behind it, dark ice before it. Blue haze, blue shadow, icy edge. Fir trees and a lamp. A row of lanterns across the ice. A mirror in which only the far shore is drawn. The aurora slowly, powder snow fast. Small orange lamps.*

[Chapter 3](03-make-your-first-land.md) takes you from an empty file to such a land.

## Try it

1. **Swap the moods.** In [toon.js](../src/cast/toon.js) exchange the first two colours of the first and the ninth row of `palettes`. Open `?land=aster` and `?land=castle`. The morning turns uneasy, although not one shape has changed.
2. **More air.** In [frost-data.js](../src/realms/frost-data.js) change the second number of `fog` from `.00172` to `.006`. The palace becomes a ghost. Then try `0`: it comes close and turns into a model.
3. **A second gold.** In [wood.js](../src/realms/wood.js) change the light of the moon from `0xa9c6f2` to `0xffd080`. The lamps lose their magic, because now everything is gold.
4. **Move a giant.** In [giants.js](../src/scenery/giants.js) change the first row of `herd` from `-18,-304` to `-218,-304`. The hero leaves the middle, and the first view falls apart.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| The land is a collection of nice things | No sentence behind it | Write the sentence. Take out what does not serve it |
| Two lands feel the same | Same haze, same shadow colour | Give each its own pair, far apart on the colour wheel |
| Night is just a dark day | Everything got darker evenly | Few strong lights, dark shapes before lighter ones |
| A giant looks like a toy | It moves too fast, there is nothing small next to it | Slow it down, put a tree, a window or a bird beside it |
| The mood is there but the picture is mud | Haze and shadow have the same colour | Haze from the sky, shadow from the other side of the wheel |
| Every new land costs more time than the last | Each has its own materials | One material by kind, shared tools, one new idea per land |

**Next:** [20. Fast on every device](20-fast-on-every-device.md)
