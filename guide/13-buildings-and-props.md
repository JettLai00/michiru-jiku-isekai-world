# 13. Buildings and props

A castle with a hundred towers sounds like months of modelling. In this game it is a few hundred lines of code that stack rings and boxes. This chapter shows how the buildings of the world are made: how to find a shape that reads from far away, how to add the small parts that make it believable, how to keep it cheap to draw, and how to let people walk on it. You also get two small builders of your own, a tower and a timbered house.

![A white castle with blue cone roofs rises in rings from an island, joined to the shore by a long arched bridge](images/made-castle.jpg)

**In short**

- Think in four passes: outline, big forms, edges, small things. Do not start a pass before the one above it works.
- Nearly everything is one of four shapes: a box, a turned profile, a flat shape pushed into depth, or a line with thickness.
- A small helper collects all parts of a building and turns them into one mesh for each material. A whole castle is a few draw calls.
- Repeat one good part many times and let dice change its size, angle, colour and lamp.
- Walls and foundations go deep into the ground, so no edge floats on a slope.
- Feet do not walk on the mesh. They walk on a formula that uses the same numbers as the mesh.

**Files**

| File | What it does |
| --- | --- |
| [citadel.js](../src/scenery/citadel.js) | The blue-roofed castle of Lake Aster, its island and its bridge |
| [castle.js](../src/realms/castle.js) | The Hollow Castle: masonry, stained glass, bridge and hall |
| [village.js](../src/realms/village.js) | Lanternwick: timbered houses, clock tower, windmill, streets |
| [spring.js](../src/realms/spring.js), [spring-data.js](../src/realms/spring-data.js) | The inn of Hanamori with its curved roofs, and the red bridge |
| [frost.js](../src/realms/frost.js) | The ice palace of Aurorafall |
| [wood-archive.js](../src/realms/wood-archive.js), [wood-kit.js](../src/realms/wood-kit.js) | The library in the trees and its small builder |
| [palace.js](../src/scenes/palace.js), [palace-ground.js](../src/palace-ground.js) | The Dragon Palace on the sea bed and the floor you can walk on |
| [sealine.js](../src/scenery/sealine.js), [rail.js](../src/scenes/rail.js) | The viaduct, the train, and the coast around them |
| [relics.js](../src/scenery/relics.js), [sun-relics.js](../src/scenery/sun-relics.js), [night-relics.js](../src/scenery/night-relics.js), [tide-relics.js](../src/scenery/tide-relics.js) | The landmarks along the paths, and the workshop that builds them |
| [nearlands.js](../src/scenery/nearlands.js) | The two windmills of Lake Aster and the fences |
| [kit.js](../src/adventure/kit.js) | `bench()`, the small builder used for signposts and the teleporter |

The surfaces, such as stone courses, tiles and wood grain, are drawn by shaders. That is its own subject, see [chapter 8](08-materials-without-images.md). Here we look at shapes.

## Outline first

Look at the castle with all colour, haze and texture taken away.

![The same castle in plain grey: its stepped outline with one highest tower is still easy to read](images/made-castle-grey.jpg)

It still says "castle". Three things do that work:

- **One highest point.** The main tower ends at 115 metres. The next towers are clearly lower. Your eye has a place to go first.
- **Steps.** The island carries three terraces, each narrower and higher than the last: walls with a radius of 43, 34 and 25 metres at heights of 21, 29 and 39 metres. Seen from the side this makes a triangle.
- **Gaps of sky.** The towers do not stand in one closed block. Thin points with air between them read as "tall and proud".

The Hollow Castle uses the same rule for another mood. Its towers come in pairs, left and right, which gives it the strictness of a cathedral. But the big pairs are not equal. This is the list, with position, radius and height of each tower:

<!-- code: src/realms/castle.js -->
```js
tower(0,-57,10.8,104,30)
  // …
  tower(s*12,-59,5.4,s===1?76:63,30)
  tower(s*23,-47,9,s===1?89:69)
  tower(s*35,-58,7,s===1?68:78)
  tower(s*47,-41,8,s===1?72:51)
  tower(s*58,-31,6.8,s===1?55:62)
  tower(s*60,-8,4.4,41)
  tower(s*10.9,-16.6,5.6,58)
  tower(s*25,-16,5.1,49)
```

`s` is `-1` for the left side and `1` for the right side. Look at the line with `s*23`: the tower 23 metres to the right is 89 metres high, its partner on the left only 69. The plan is symmetrical, the outline is not. That small difference stops a building from looking like a stamp.

![The Hollow Castle at night: many dark pointed towers of different height around a round stained glass window, torches along the bridge](images/made-hollow.jpg)

**How to test your outline:** give everything one grey material (`scene.overrideMaterial` does it in one line) and shrink the window to the size of a stamp. If you cannot tell what it is, change the sizes of the big parts. Details will not save it.

## The four shapes

Almost every part in this chapter comes from one of these.

| Shape | In three.js | Good for |
| --- | --- | --- |
| Box | `BoxGeometry` | Walls, beams, steps, frames, planks |
| Turned profile | `LatheGeometry` | Towers, columns, roofs, lamps, bells, knobs |
| Pushed out flat shape | `ExtrudeGeometry` | Gables, arches, banners, ornaments, plaques |
| Line with thickness | `TubeGeometry`, `CylinderGeometry` | Rails, ropes, gutters, vines, horns |

A **turned profile** is the most useful one for castles. You write down an outline as pairs of radius and height, and the code turns it round the middle like clay on a potter's wheel. The castle of Lake Aster has its own turning function, nine lines long:

<!-- code: src/scenery/citadel.js -->
```js
// Each row specifies the radius and level at the end of the previous course.
function turn(x,z,n,profile,top) {
  let A
  for (const [r,y,col,v] of profile) {
    const B=ring(x,z,r,y,n,v)
    if(A) join(A,B,col)
    A=B
  }
  if(top) lid(A,top)
}
```

- Each row of `profile` is one ring: radius `r`, height `y`, colour `col`, brightness `v`.
- `ring()` puts `n` points on a circle. `join()` closes the wall between the last ring and the new one.
- `n` is the number of sides. A big tower has 16 or 12, a small one 8. A tower with eight flat sides looks cut from stone. With 64 it would look like a plastic pipe, and cost eight times as much.

A cone roof is then only a list. `spire()` in the same file starts at the wall, steps out to 1.28 times the radius for the eave, adds a brass ring, and then narrows to 0.76, 0.47 and 0.22 of the radius on the way up. Those numbers fall faster at first than later, so the roof is slightly hollow. A straight cone looks like a party hat. A hollow one looks like a fairy tale.

![Close view of the castle: blue roofs with gold seams and brass eaves above rows of tall pointed windows](images/made-castle-close.jpg)

## Build a tower yourself

This is a complete small module. Put it next to your scene and call `scene.add(tower())`.

<!-- code: example -->
```js
// tower.js: a round tower with a cone roof and windows, in one mesh.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Every corner carries its own colour, so all parts can share one material.
function dye(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  g.computeVertexNormals()                       // flat faces, clear edges
  const c = new T.Color(hex), n = g.attributes.position.count
  const colors = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return g
}

export function tower({radius = 2, height = 9, sides = 12} = {}) {
  const parts = []
  // A lathe turns an outline round the middle, like a potter: [radius, height].
  const turn = (outline, hex) => parts.push(dye(new T.LatheGeometry(
    outline.map(([r, y]) => new T.Vector2(r, y)), sides), hex))

  turn([[radius * 1.3, -1], [radius * 1.15, .5], [radius, 1.2]], 0x9c94a6)  // foot, goes into the ground
  turn([[radius, 1.2], [radius * .94, height]], 0xe9e2d6)                   // shaft, a little narrower above
  turn([[radius * .94, height], [radius * 1.2, height + .5],
        [radius * 1.2, height + 1.3], [0, height + 1.3]], 0xd9cfc0)         // the wide part below the roof
  turn([[radius * 1.36, height + 1.2], [radius * 1.36, height + 1.4]], 0xe0a94a)  // brass eave
  turn([[radius * 1.34, height + 1.4], [radius * .8, height + 3.1],
        [radius * .4, height + 5.1], [0, height + 7.6]], 0x2f55b8)          // roof, slightly hollow

  // Windows climb the wall. Each one is a frame with a dark pane in front of it.
  for (let i = 0; i < 6; i++) {
    const side = (i * 5 + .5) * Math.PI * 2 / sides   // the middle of a side, never an edge
    const y = 2.6 + i * (height - 4) / 5
    const wall = radius * Math.cos(Math.PI / sides) * (1 - .06 * (y - 1.2) / (height - 1.2))
    const at = new T.Matrix4().makeRotationY(side).multiply(new T.Matrix4().makeTranslation(0, y, wall))
    const frame = dye(new T.BoxGeometry(.62, 1.14, .16), 0xb9ac98).applyMatrix4(at)
    const pane = dye(new T.BoxGeometry(.4, .9, .24), 0x232a4a).applyMatrix4(at)
    parts.push(frame, pane)
  }
  const mesh = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
```

![Three round towers of different size with blue cone roofs and small windows on a green lawn, made by the example above](images/made-own-tower.jpg)

What to notice:

- **`dye`** writes the colour into the corners. All parts then share one material, and `mergeGeometries` can make one mesh of them. The picture shows three towers: that is three draw calls, plus one each for the shadow.
- **The foot starts at -1.** One metre of the tower is under the ground. On a slope you never see daylight below it.
- **The wide part below the roof** gives the roof something to sit on. Without it a tower looks like a pencil.
- **Windows sit on the middle of a side**, at `radius * cos(π / sides)`. That is where the flat side really is. Place them at the full radius and they float in front of the wall.

**Change it:** try `sides: 6` and `sides: 24`. Make the last number of the roof smaller for a friendly tower, larger for a proud one.

## One bench for each building

A detailed house has several hundred parts. If each were its own mesh, the graphics card would get several hundred orders for one house. Such an order is called a **draw call**, and the number of them matters more than the number of triangles. So every builder in this game works like a bench: parts are laid down on it, and at the end everything of one material leaves as one mesh.

`bench()` in kit.js is the shortest version. It has two boxes to sort into: painted parts and parts that shine by themselves.

<!-- code: src/adventure/kit.js -->
```js
const node=group(parent,x,y,z),parts=[[],[]],color=new T.Color()
function put(g,c,p,r,light){
  if(r)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)))
  g.translate(...p)
  if(g.index){const src=g;g=g.toNonIndexed();src.dispose()}
  const cols=new Float32Array(g.attributes.position.count*3)
  color.set(c)
  for(let j=0;j<cols.length;j+=3)color.toArray(cols,j)
  g.setAttribute('color',new T.BufferAttribute(cols,3))
  g.deleteAttribute('uv')
  parts[+!!light].push(g)
}
const box=(c,p,w,h,d,r,lit=false)=>put(new T.BoxGeometry(w,h,d),c,p,r,lit)
const gem=(c,p,w,h,d,r,lit=false)=>put(new T.OctahedronGeometry(1).scale(w,h,d),c,p,r,lit)
const orb=(c,p,w,h=w,d=w,r,lit=false)=>put(new T.SphereGeometry(1,14,10).scale(w,h,d),c,p,r,lit)
```

`put` turns the part, moves it, writes one colour into all its corners, removes the texture coordinates (nobody needs them here) and drops it in one of the two lists. `finish()` merges each list. A signpost, a teleporter and many small props come from it.

The larger builders follow the same idea with other sorting:

| Builder | Where | Sorts by |
| --- | --- | --- |
| `bench` | `src/adventure/kit.js` | Painted or shining |
| `workshop` | `src/scenery/relics.js` | A name you choose: `solid`, `stone`, `light` and so on |
| `mason` | `src/realms/village.js` | Nothing. One material draws all kinds of surface |
| `workshop` | `src/realms/castle.js` | Stone and lit surfaces apart, glass apart |
| `batch` | `src/realms/wood-kit.js` | One batch for each material, you make several |
| `form` | `src/scenes/palace.js` | Jade, wood, gold, tiles, shell, rock |

`mason` goes furthest. The comment above it explains the trick: every corner carries four numbers, the kind of surface, the position along and across the part in metres, and a random seed. One shader reads the kind and draws plaster, timber, tile, rubble, brick or glass. So a whole quarter of the town with all its houses is one mesh. Grain and brick rows follow the real part, because they are measured along the part and not along the world.

**Why not one mesh for the whole town?** three.js skips a mesh when it is completely outside the picture. If the town were one mesh, all of it would be drawn even when you look at one corner. Lanternwick has four quarters. When you look away, whole quarters leave the frame.

## Big forms, then edges, then small things

![A three-storey timbered house with red shutters, flower boxes, a small tiled hood over the door and a stone foot](images/made-house.jpg)

The houses of Lanternwick are made by one function, `raise()`. Read it in this order and you have a recipe for any building.

**1. Big forms.** A stone foot, then one plaster box for each floor. Every floor is 3.12 metres high, and at the front and back it leans out 20 centimetres further than the one below. This leaning is the most important number of the whole house. It makes the shape old, and it throws a line of shadow under each floor.

**2. Edges.** Beams at every corner, a thick beam between the floors, posts and rails between the windows. Edges are where light and shadow meet, so the eye goes there. A box without a beam at its corner looks like cardboard.

**3. The roof.** It reaches 66 centimetres past the gable and hangs over the walls at the sides. The slope has a small curve, and the ridge sags in the middle:

<!-- code: src/realms/village.js -->
```js
const sag=p=>.17*(1-(2*p-1)**2)*(.6+.7*shade)+.05*sin(p*9+x)*(1-(2*p-1)**2)
const slope=(s,lift=0)=>(p,q)=>[s*q*W,ridge-drop*(q+.028*sin(q*PI))-sag(p)*(1-q*.75)+lift,(p*2-1)*RL]
```

`p` runs from one end of the ridge to the other. In the middle the ridge is about 20 centimetres lower (a little more or less for each house). You would not notice it if I did not tell you. You would notice if it were missing.

**4. Small things that tell a story.** Shutters, some a little open. Flower boxes under some windows. Joist ends below each floor. Copper gutters on brackets. Half round tiles along the ridge, each over the next. Ivy on some corners. A tiled hood above the door.

**5. Light behind the windows.** Not every window is lit:

<!-- code: src/realms/village.js -->
```js
const lit=r()<.17?.12:.62+.62*r(),d=.13
```

17 of 100 windows are nearly dark, the others get a random brightness between 0.62 and 1.24. A row of equal bright windows looks like an office. A few dark ones say: here somebody is already asleep.

### Repeat with small differences

All houses come from the same function. They look different because dice decide:

| What changes | How |
| --- | --- |
| Number of floors | 1, 2 or 3, chosen by the plan of the street |
| Roof colour | Five kinds, handed out from a fixed mixed list so that neighbours differ |
| Bracing | Crosses, chevrons or a single strut, one of three for each wall |
| Shutters | One of four stands open, at a random angle |
| Wood | Two browns, each a little lighter or darker for each house |
| Sag of the roof | A little more or less |

The dice are **seeded**. That means they start from a fixed number and always give the same row of results. The town looks the same on every visit and on every device. `Math.random()` would build another town each time, and a bug you saw yesterday would be gone today.

<!-- code: src/realms/wood-kit.js -->
```js
export function dice(seed){
  return (a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
```

This is the whole dice, and it is worth copying. Call `const r = dice(7)`, then `r()` gives a number from 0 to 1 and `r(2, 5)` one from 2 to 5.

## Build a house yourself

<!-- code: example -->
```js
// house.js: a timbered house from boxes and one roof, merged into one mesh.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The bench collects parts. Nothing is drawn until finish().
function bench() {
  const parts = []
  function add(geometry, hex, x, y, z, turn = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    g.rotateZ(turn).translate(x, y, z)
    g.computeVertexNormals()
    const p = g.attributes.position, c = new T.Color(hex), colors = []
    for (let i = 0; i < p.count; i++) {
      const shade = .72 + .28 * Math.min(1, Math.max(0, p.getY(i)) / 2.5)   // darker near the ground
      colors.push(c.r * shade, c.g * shade, c.b * shade)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    parts.push(g)
  }
  return {
    add,
    box: (hex, w, h, d, x, y, z, turn) => add(new T.BoxGeometry(w, h, d), hex, x, y, z, turn),
    finish() {
      const mesh = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({vertexColors: true}))
      mesh.castShadow = mesh.receiveShadow = true
      return mesh
    }
  }
}

const wood = 0x5a3326, plaster = 0xf0dcb4, stone = 0x8d8378
export function house({floors = 2, roof = 0xb4522e, door = 0x9c2f2c, random = Math.random} = {}) {
  const b = bench(), H = 2.8, W = 6, D = 7
  b.box(stone, W + .3, 1.7, D + .3, 0, -.25, 0)                   // the footing reaches 1.1 m into the ground
  for (let f = 0; f < floors; f++) {
    const y = .6 + f * H, w = W + f * .4, d = D + f * .4, front = d / 2   // every floor leans out 20 cm
    b.box(plaster, w, H, d, 0, y + H / 2, 0)
    b.box(wood, w + .24, .26, d + .24, 0, y + .1, 0)              // the beam that carries the floor
    for (const s of [-1, 1]) for (const z of [-front, front]) b.box(wood, .3, H, .3, s * w / 2, y + H / 2, z)
    for (const x of [-1.9, 0, 1.9]) {
      if (f === 0 && x === 0) {b.box(door, 1.1, 2, .2, 0, y + 1, front); continue}
      const lit = random() > .25
      b.box(wood, 1.3, 1.35, .16, x, y + 1.6, front)
      b.box(lit ? 0xffd27a : 0x39405c, 1.05, 1.1, .24, x, y + 1.6, front)
      b.box(wood, .07, 1.1, .3, x, y + 1.6, front)
      if (f) b.box(wood, .14, 1.25, .1, x + .02, y + .55, front + .02, x < 0 ? .9 : -.9)  // a slanted brace
    }
  }
  const top = .6 + floors * H, half = W / 2 + floors * .2 + .35, rise = 3.6
  const gable = new T.Shape([[-half + .4, 0], [half - .4, 0], [0, rise - .35]].map(p => new T.Vector2(...p)))
  const long = D + floors * .4
  b.add(new T.ExtrudeGeometry(gable, {depth: long, bevelEnabled: false}), plaster, 0, top, -long / 2)
  const slope = Math.atan2(rise, half), length = Math.hypot(rise, half) + .5
  for (const s of [-1, 1]) {                                      // two thick boards make the roof
    b.box(roof, length, .24, long + 1.1, s * (half / 2 + .12), top + rise / 2 - .12, 0, -s * slope)
    b.box(wood, length, .3, .16, s * (half / 2 + .12), top + rise / 2 - .3, long / 2 + .46, -s * slope)
  }
  b.box(0x8a4a3a, .9, 2.6, .9, 1.5, top + rise * .75, -1.6)       // chimney
  return b.finish()
}
```

![Three timbered houses with two and three floors in a row, some windows lit and some dark, made by the example above](images/made-own-house.jpg)

The example has the first three passes and a little of the fourth. Things to try:

- Set the lean of the floors from `.4` to `0` and look again. The house becomes a block of flats.
- `shade` in the bench makes everything darker near the ground. This is a cheap stand-in for the soft shadow where a wall meets the earth. Remove it and the house stands less firmly.
- Give `random` a seeded dice, then change the seed until you like the row. That is not cheating. The game does the same.

## Roofs that sweep up

![Corner of the inn in Hanamori: two dark blue tiled roofs with upturned corners above red posts and glowing paper windows](images/made-inn-roof.jpg)

A curved roof looks hard. It is one line that lifts the corners. In the inn, `u` runs from -1 to 1 along the edge of the roof and `v` from 0 at the edge to 1 at the ridge:

<!-- code: src/realms/spring.js -->
```js
const curve=tip*Math.pow(abs(u),4)*(1-.75*v)
return [x+dx*side,y+curve+h*v*(.31+.69*v)+lift,z+dz*side]
```

- `pow(abs(u), 4)` stays near zero along most of the edge and rises only close to the corners. With a power of 2 the whole edge would hang like a rope. With 4 the middle is calm and the corners fly.
- `(1 - .75 * v)` lets the lift fade on the way up to the ridge.
- `tip` is the height of the corner: a tenth of the half width, never more than 1.16 metres.
- `h * v * (.31 + .69 * v)` is the slope itself. It starts flat and gets steep. That is the soft belly of the roof.

The Dragon Palace uses the power 5 and lifts its corners by 1.3 metres unless a roof asks for something else, and the corners also reach outwards a little. Underwater, things may dance more.

![Roofs of the Dragon Palace on the sea bed: turquoise fish scale tiles, white ridges and gold curls on every corner](images/made-palace.jpg)

Under every edge there is more to see than tiles: a gold line, red boards, rafters. When you stand on the ground you look at a roof from below. Many hand-made roofs forget that side.

![The inn of Hanamori: five storeys with curved blue roofs and lit paper windows, behind cherry trees in bloom](images/made-inn.jpg)

The inn itself is five floors, written as a table of width, depth and height. Each floor is smaller than the one below, and each gets the same `roof()`:

<!-- code: src/realms/spring.js -->
```js
const floors=[[15,9,3.4,5.56,10,6],[12,7.62,8.96,5.04,8,6],[9,6.22,14,4.87,6,4],[6.6,4.67,18.87,4.72,6,4],[3.47,3.43,23.59,4.13,4,4]]
```

(The first two numbers are half the width and half the depth, then where the floor begins, how high it is, and how many window bays it has on each side.)

## Seat it in the ground

Nothing looks more wrong than a house with a gap under one corner. There are four ways out, and the world uses all of them.

1. **Go deep.** The stone foot of each village house reaches about three metres below the ground. The door of the Vault of Tides stands on a hillside, so its foot is a block 90 centimetres high with nearly all of it below the grass, and it reaches back into the hill. Hidden stone costs nothing worth counting.
2. **Make a level place.** Landmarks stand on a round patch with a radius of 4.3 metres where the land is flat. `shaped()` in [route.js](../src/route.js) blends from there back to the natural slope over 14 or 25 metres, so you do not see that somebody used a spade.
3. **Follow the slope with each part.** Fence posts in [nearlands.js](../src/scenery/nearlands.js) get their own length. A stair or wall is cut in short pieces, each at its own height.
4. **Bend the finished prop.** `settle()` in the mason takes every corner that was just laid down and lifts it by the height of the ground below it. The barrels and other props of Lanternwick are built as if on a level floor and then follow the hill.

<!-- code: src/realms/village.js -->
```js
const settle=(from,lift)=>{for(let i=from*3;i<p.length;i+=3)p[i+1]+=lift(p[i],p[i+2])}
```

![A stone arch with ivy and blue banners on a grassy hill, seated firmly on a level patch, with a windmill and the castle behind it](images/made-relic.jpg)

The landmarks along the paths, called relics in the source, are the best place to study small detail. They are seen from two metres away. `arch` in relics.js stacks its pillars from single courses of stone, each a little different in width, and adds slim corner shafts, bronze strips, ivy and banners. Open it when you want to see how far four shapes can go.

## Walls you cannot walk through

There is no physics engine in this game. A solid thing is a circle on the map with a height. `block()` in [world.js](../src/world.js) writes it down:

<!-- code: src/world.js -->
```js
const obstacles=[],block=(x,z,r,height=Infinity,over)=>{
  const base=ground(x,z)
  // A solid with no height given still ends somewhere. "over" is where she can
  // fly across it. It is no platform, so nobody lands on empty air.
  // Whoever names that height knows there is nothing above it, so the lens need not mind it there.
  obstacles.push({x,z,r:r+.32,top:base+height,over:base+(over??(r<1.5?7:14)),clear:over!==undefined})
}
```

- `r + .32`: her body has a radius of 32 centimetres. It is added here once, so the test later only compares one distance.
- `top` is where the solid ends. A flier above it passes freely.

A house is not round. So it gets one large circle in the middle and four smaller ones in the corners:

<!-- code: src/realms/village.js -->
```js
// Real heights let a flier cross the roofs and keep the lens behind her.
const top=levels*3.12+3.95
block(x,z,4.05,top)
for(const sx of [-1,1])for(const sz of [-1,1])block(x+sx*2.46*cos(a)+sz*2.3*sin(a),z-sx*2.46*sin(a)+sz*2.3*cos(a),1.47,top)
```

A long wall is a row of circles. `wall()` in castle.js puts one every 54 centimetres:

<!-- code: src/realms/castle.js -->
```js
function wall(x,z,u,v,r=.54){
  const count=Math.ceil(Math.hypot(u-x,v-z)/r)
  for(let i=0;i<=count;i++)block(x+(u-x)*i/count,z+(v-z)*i/count,r)
}
```

Circles have a pleasant side effect. You slide along them. In a world of boxes you get caught on corners.

## Bridges you can walk on

![The red bridge of Hanamori arches over turquoise water, with lanterns on its posts and cherry trees around](images/made-bridge.jpg)

The bridge has 90 planks and 42 posts. When Michiru walks over it, the game does not test a single one of them. The height of the walkway is one line in `spring-data.js`:

<!-- code: src/realms/spring-data.js -->
```js
height(x,z){
  const u=Math.abs(x)
  if(z>44&&z<=82&&u<=3.67)return 3.4+3.14*(1-((z-63)/19)**2)
  if(z>26&&u>8&&u<=26&&Math.abs(z-34)<2.37)return 3.4+1.63*(1-((u-17)/9)**2)
  if(z<=44&&z>=24&&u<=8||u>=26&&u<=35&&z>=24&&z<=40)return 3.4
  if(z<=26&&Math.hypot(x/59,(z+4)/55)<1&&Math.hypot((u-43)/11,(z-32)/11)>1)return 3.4
  return -3
```

The second line says: between z = 44 and z = 82, and not further than 3.67 metres from the middle, the ground is a parabola. It starts at 3.4 metres, rises 3.14 metres and comes down again. `bridge()` in spring.js puts the planks on exactly the same curve:

<!-- code: src/realms/spring.js -->
```js
const half=side?9:19,w=side?2.2:3.47,amplitude=side?1.63:3.14
const pt=(d,u,h)=>[side?(17+d)*side:u,3.4+amplitude*(1-d*d/(half*half))+h,side?34+u:63+d]
```

Same half length (19), same start (3.4), same rise (3.14). If you change one, change both.

This has three gains. It is fast, one formula instead of thousands of triangles. It is smooth, so the camera does not tremble over each plank. And everything else can ask the same question: where does a petal land, where does a shadow lie, how high does the camera float.

The Dragon Palace does the same with more parts. All its measures stand in one object in `palace-ground.js`, and the mesh and the floor both read them. That is the better way when a building grows: **write a measure once**. [Chapter 14](14-rooms-of-their-own.md) uses it for whole rooms.

## Windmills and trains: parts that move

![A windmill in Lanternwick with four slatted sails, a red cap and timbered houses beside it](images/made-mill.jpg)

Whatever turns must be its own mesh, so that it can have its own rotation. Everything else stays merged. So a windmill has two parts: what stands and what turns. The mill in Lanternwick has a brake you can use, and the sails do not stop at once. Their speed moves towards the wanted speed a little each frame, so they swing out like something heavy.

The train works the same way: carriages are merged, wheels and rods are apart. The viaduct below it shows another useful idea. `cross(d)` in sealine.js is a small coordinate system that travels along the track:

<!-- code: src/scenery/sealine.js -->
```js
function cross(d){
  const {p}=line.frame(d)
  return (y,z,l=1)=>{const q=p(0,y,z,l);q.push(d,z);return q}
}
```

You give it the distance along the line, and get a function that turns "height and side" into a place in the world. An arch is then built once, as if the line were straight, and it follows every bend by itself. The spans are about 21.6 metres long, and 12 of them share one mesh, so far parts of the viaduct can be skipped.

The same trick helps with every long thing: a wall on a hill, a road with a kerb, a garden fence.

## Many buildings, one method

| Building | What gives it its character | Look at |
| --- | --- | --- |
| Castle of Lake Aster | White walls, hollow blue roofs, three terraces, sky between the towers | `turret`, `spire`, `rampart` |
| Hollow Castle | Dark stone, buttresses that step back, glass set deep in the wall | `tower`, `buttress`, `casement` |
| Lanternwick | Leaning floors, sagging ridges, warm windows | `raise` |
| Inn of Hanamori | Five roofs with flying corners, paper windows with light behind them | `roof`, `wall` |
| Ice palace | Straight, cold and very high; windows glow warm against blue | `tower` in `panorama` |
| Library in the trees | Rooms that hang from trunks, a stair of 107 steps round a tree | `tower`, `bridge` |
| Dragon Palace | Fish scale roofs, white jade, gold curls | `roof`, `hall`, `curl` |

![The ice palace of Aurorafall: tall blue towers with rows of lit windows and a golden round window under green northern lights](images/made-ice.jpg)

![The library in the wood: round tower rooms hang between giant trees, with lamps along a stone path](images/made-library.jpg)

### Phones

The same functions build a lighter version for phones. They do not use other models, they only count lower:

- fewer sides for each turned shape and fewer points along each curve,
- no backs. The castle of Lake Aster leaves out windows on sides that nobody can see from the valley,
- no hidden feet: a small block without a visible bottom gets no bottom,
- fewer repeats, for example 84 battlement stones on the lowest wall instead of 112.

The outline stays the same. That is the rule: save on what is small, never on what makes the shape.

## Try it

1. In [castle.js](../src/realms/castle.js) find the line `tower(0,-57,10.8,104,30)` and change `104` to `70`. Reload the explorer and open the Hollow Castle. The building loses its leader. Put it back.
2. In [spring.js](../src/realms/spring.js) change `Math.pow(abs(u),4)` in `roof` to `Math.pow(abs(u),2)`. Look at the inn in Hanamori: all edges hang now.
3. In [village.js](../src/realms/village.js) change `.17` in `const lit=r()<.17` to `.8`. Lanternwick goes to bed.
4. Build your own tower with the example. Then make a gate from two towers and one box between them.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| It looks like cardboard | Edges have no thickness, windows lie flat in the wall | Add beams, frames and sills that stand out 5 to 15 centimetres |
| It looks like a toy | All parts have the same size | Use one large, some medium and many small parts |
| It looks like a copy | Every repeat is equal | Let seeded dice change size, angle, tint and lamp a little |
| Two surfaces flicker | They lie in exactly the same place, and the card cannot decide which is in front | Move one of them 1 or 2 centimetres out, or let the parts reach into each other |
| A corner floats on the slope | The building ends at ground level | Start it one metre lower |
| Many draw calls | Each part is its own mesh | Merge by material, keep only moving parts apart |
| You see through a wall from inside | A face is only drawn from its front | Give the wall thickness, or use `side: DoubleSide` for thin things |
| She walks in the air beside the bridge | Mesh and floor formula use different numbers | Put the measures in one place and read them twice |

**Next:** [14. Rooms of their own](14-rooms-of-their-own.md)
