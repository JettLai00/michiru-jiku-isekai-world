# 14. Rooms of their own

Some places are too large, too dark or too fast to stand in a land. A vault under a hill, a hall behind palace doors, the roofs of a moving train: each of them is a small world of its own that is built when you go in and thrown away when you leave. This chapter shows how such a room is planned from one list of measures, how it gets light where no sun can reach, how a floor can mirror without drawing the room twice, and how a computer walks through every corner before a player does.

![The Vault of Tides: a long blue stone hall with golden bowls of fire, red banners, blue-green crystals in niches and a shaft of light at the far end](images/made-vault.jpg)

**In short**

- Write all measures of a room into one small file. The stones, the feet, the camera and the test all read it.
- The floor is a function: give it a place, it gives you a height. Outside the room it answers with a deep hole.
- Inside there is no sun. Light is gathered once from all lamps and kept, so a hundred lamps cost almost nothing.
- A mirror floor can be worked out from the measures. The room is not drawn a second time.
- In a train, the train stands still. The world runs past.
- A room is finished when a script has walked, flown and pushed against every wall.

**Files**

| File | What it does |
| --- | --- |
| [vault.js](../src/adventure/vault.js) | The Vault of Tides: its three chambers, lamps, crystals, furniture |
| [vault-craft.js](../src/adventure/vault-craft.js) | The builder for the vault, the gathered light and its surfaces |
| [throne-ground.js](../src/throne-ground.js) | Measures, floor and ceiling of the throne hall |
| [throne.js](../src/scenes/throne.js) | The stones, paintings and the mirror floor of the hall |
| [train-ground.js](../src/train-ground.js) | The list of wagons and the floor on their roofs |
| [train.js](../src/scenes/train.js) | The train, with sea, cliffs and viaduct running past it |
| [door.js](../src/adventure/door.js) | The round stone door that leads into the vault |
| [gate.js](../src/adventure/gate.js) | The teleporter that stands in every land |
| [route.js](../src/route.js) | Decides which floor counts: the land or the room |
| [check-throne.js](../src/scenes/check-throne.js), [check-train.js](../src/scenes/check-train.js), [check-palace.js](../src/scenes/check-palace.js) | The walks a computer takes through these places |

## Why a room of its own

The throne hall is bigger than the palace roofs outside could hold. Films do the same: the hut in the forest is small, and the set for its kitchen stands in another building. It works because you never see both at once.

There are more gains:

- **Each side is lighter to draw.** Inside, no meadow and no far mountains. Outside, no furniture.
- **Each side has its own light and haze.** The vault has a dark blue fog that would be wrong in the valley above it.
- **Coordinates are simple.** A room stands around the point zero. The door is at the front, the most important thing at the back.

The price is a short moment while the new world is made. It is covered with a painted picture, see [Going in and coming out](#going-in-and-coming-out).

## One file with all measures

This is nearly the whole plan of the throne hall:

<!-- code: src/throne-ground.js -->
```js
export const throne={floor:9,half:14,door:21.6,back:-24,aisle:8,pillars:[16,8,0,-8,-16],
  dais:{half:6.4,from:-12.5,up:1.2,stairs:3.2,foot:-10.6},shell:{z:-18},pearl:{y:19.3,z:-6.6,r:1.25},
  enter:{x:0,z:14.6,pitch:.05,yaw:0}}
export function throneFloor(x,z){
  const {floor,half,door,back,dais:d}=throne,a=abs(x)
  if(a>half||z>door||z<back)return -3
  if(z<=d.from&&a<=d.half)return floor+d.up
  if(z<=d.foot&&a<=d.stairs)return floor+d.up*(d.foot-z)/(d.foot-d.from)
  return floor
```

Read it like a floor plan. The floor lies at 9 metres. The hall reaches 14 metres to each side, from the door at z = 21.6 to the back wall at z = -24. Ten pillars stand in two rows, 8 metres from the middle. A platform (`dais`) with stairs begins at z = -10.6.

`throneFloor(x, z)` answers one question: how high is the floor here?

- Outside the walls: `-3`. That is a hole, and the walking code refuses to step into holes. This is the outer wall of the room, for free.
- On the platform: 1.2 metres higher.
- On the stairs: a slope between the two heights. The steps you see are only drawn. For the feet it is a ramp, so the camera glides instead of hopping.
- Everywhere else: the plain floor.

There is a function for the ceiling too, because Michiru can ride through the air. `throneCeiling` allows 7 metres in the middle and 3.4 under the beams at the sides, with a soft passage between them. Her flight sinks gently when she drifts to the side. She never hits a beam.

**Why a separate file?** Because at least four parts need the same numbers: the stones, the feet, the camera and the test. If the platform moves by one metre, you change one number and all four agree. And the file does not import three.js, so a test can read it without a graphics card.

### A small plan of your own

<!-- code: example -->
```js
// room.js: one file with all measures of a small hall, and what follows from them.
export const hall = {half: 5, front: 9, back: -9, floor: 0, wall: 5, dais: {from: -4, up: .9, steps: 3}, pillars: [6, 2, -2]}

// The height of the floor at a place, or null where there is no floor.
export function floorAt(x, z) {
  if (Math.abs(x) > hall.half || z > hall.front || z < hall.back) return null
  const {from, up, steps} = hall.dais
  const climbed = Math.min(steps, Math.max(0, Math.ceil((from - z) / .4)))   // each step is 40 cm deep
  return hall.floor + up * climbed / steps
}

// The ceiling is a round vault. Nobody may fly higher than 30 cm below it.
export const ceilingAt = x => hall.wall + 2.2 * Math.sqrt(Math.max(0, 1 - (x / hall.half) ** 2)) - .3

// Round solids keep her out of the pillars.
export const solids = hall.pillars.flatMap(z => [-3, 3].map(x => ({x, z, r: .55 + .32})))
```

`floorAt` gives 0 near the door, climbs in three steps of 30 centimetres and stays at 0.9 on the platform. Outside it gives `null`. Try it in the console: `floorAt(0, 8)`, `floorAt(0, -4.3)`, `floorAt(6, 0)`.

## The Vault of Tides: three boxes and a lot of stone

The vault has an even shorter plan. Three rectangles, each with its middle, width and depth:

<!-- code: src/adventure/vault.js -->
```js
export const rooms=[[0,18,19,14],[0,1,6,22],[0,-17,24,21]]
export function vaultFloor(x,z){
  return rooms.some(([u,v,w,d])=>Math.abs(x-u)<w/2-.54&&Math.abs(z-v)<d/2-(w===6?0:.54))?9:-3
}
```

An entrance hall, a narrow passage, a great chamber. The change from narrow to wide is the oldest trick of builders of temples. After six metres of width, a chamber of 24 metres feels enormous.

- `-.54` keeps her a little away from the walls.
- For the passage (`w === 6`) the depth is not shortened. So the three rectangles overlap at the doorways and there is no invisible line in between.

![The great chamber of the vault: a low round ceiling full of golden stars, pillars with fire bowls and a large round seal at the back](images/made-vault-ceiling.jpg)

### Two draw calls

All stone, brass, crystal, cloth and paint of the vault is **one** mesh. Flames, dust and beams of light are the second. `yard()` in vault-craft.js collects every part and writes into each corner what it is made of: wall, paving, dressed stone, brass, crystal, cloth, glow, seal, heaven or frieze. One shader reads that number and paints the right surface. This is the same idea as in [chapter 13](13-buildings-and-props.md#one-bench-for-each-building), taken to its end.

It is right for a room, because in a room you see most of it at once anyway. For a town it would be wrong.

### Cut stone, not boxes

Look at the blocks in the picture. Each has a soft edge that catches the light. `stone(w, h, d, b)` makes a box with a bevel, which means its edges are cut off at an angle. The bevel is only about 3 centimetres wide, but without it no light would ever run along an edge.

The arches are made with `sweep()`. You draw the profile of a moulding, a few points, and it is pulled along a curve. One profile gives you the arch, the ledge on the wall and the ring round a column.

## Light without a sun

A room like this has bowls of fire, candles and glowing crystals, close to a hundred sources of light. three.js can do lamps (`PointLight`), but each one is calculated for every pixel. A hundred would stop any phone.

The vault gathers its light **once**, when it is built. Imagine the hall filled with a grid of small cubes, half a metre wide (0.75 on a phone). For every cube the code asks each lamp: how much of your light arrives here, and from which side? The sum is stored in a small three-dimensional picture, a `Data3DTexture`. The comment in the source says it in one sentence:

<!-- code: src/adventure/vault-craft.js -->
```js
// Lamps and crystals are gathered once into two small volumes. Each cell holds
// the mean direction of the light and its strength, so a hundred lights cost
// the shader two texture reads. The hall mirrors in x, so half of it is kept.
export const box={x:12,y:9,z:-27.5,h:9,d:52.5}
```

When a wall is drawn, its shader looks up the cube it lies in and knows the strength and the direction of the light. One lookup is for warm light, one for cool light. That is all, no matter how many lamps there are.

Three details make it look right:

- **Light stops at walls.** A lamp in the next chamber may only shine through the doorway. The code draws a line from the cube to the lamp and tests where it passes the wall:

<!-- code: src/adventure/vault-craft.js -->
```js
// Light passes between chambers only through the doorways.
for(const door of [11,-6.5])if((z-door)*(l.z-door)<0){
  const t=(z-door)/(z-l.z),gx=abs(x+dx*t),gy=y+dy*t
  open*=(1-T.MathUtils.smoothstep(gx,2.2,2.9))*(1-T.MathUtils.smoothstep(gy,14,15))
}
```

- **Warm and cool are apart.** Fire flickers and crystal breathes slowly. With two pictures, each can change its strength by itself.
- **Half is enough.** The hall is the same on the left and on the right. So only one half is stored, and the other half looks it up mirrored.

Moving things, like slimes and Michiru herself, do not read this picture. For them there are a few real lamps, five on a computer and three on a phone.

**If you want this for your own room** and find it too much: start with `AmbientLight` in a dark blue, two or three `PointLight`s in orange, and put a glowing thing where each lamp is. Warm lamps in a cool room is most of the effect.

![The nave of the Hollow Castle: dark pillars and arches, a red carpet, burning bowls and coloured light from stained glass on the floor](images/made-hall.jpg)

The Hollow Castle works with a related trick. Its hall is not a room of its own, you walk in from the bridge. Each wall corner stores how much torchlight it gets, one number, calculated once in `firelight()`.

## The throne hall and its mirror floor

![The throne hall: red pillars with gold bands, rows of lanterns, a shell throne before a round window, all mirrored in a green jade floor](images/made-throne.jpg)

The floor of green jade makes this room. It shows the red pillars, the lanterns, the window and the throne, softly blurred.

The usual way to make a mirror is to draw the whole room again, upside down, into a picture. That doubles the work. This floor does something else:

<!-- code: src/scenes/throne.js -->
```js
// The floor answers with what stands around it. It is worked out from the measures of
// the hall, so nothing has to be drawn twice.
```

The hall is simple: a box, ten round pillars, a window, a throne, a pearl, rows of lanterns. A shader can calculate what a ray meets in such a room. For each pixel of the floor it asks: if I look down here and my look bounces off, where does it end?

1. Which wall, window or ceiling does the ray reach first? For a box this is three divisions.
2. Is there a pillar before that? From above, a pillar is a circle, so this is the same formula as "does a line meet a circle".
3. How close does it pass to the pearl or a lantern? Add a little glow for that.

The result is mixed with the colour of the stone. This line decides how much:

<!-- code: src/scenes/throne.js -->
```js
float f=.14+.72*pow(max(0.,1.-max(0.,-look.y)),2.4),rough=.22+.5*plan.g+.35*plan.r;
```

`look.y` is how steeply you look down. Straight down, the floor mirrors only 14 per cent. Flat across the floor it mirrors up to 86 per cent. Real polished stone behaves like that. Look at a wet street: near your feet you see asphalt, far away you see the sky. `rough` comes from the carved pattern of the floor. Carved lines mirror less sharply than the polished green.

![The jade floor from close above: blurred red stripes of pillars and yellow dots of lanterns lie between carved waves](images/made-throne-floor.jpg)

It is not exact. Coral and railings are missing in the mirror. You hardly notice, because a blurred picture of the big things is enough for the eye.

### A mirror floor for your own room

This example uses the measures from `room.js` above. It knows four walls, a ceiling and six pillars.

<!-- code: example -->
```js
// mirror.js: a floor that shows the room again, worked out from the measures.
import * as T from 'three'
import {hall} from './room.js'

export function mirrorFloor() {
  return new T.ShaderMaterial({
    uniforms: {
      low: {value: new T.Vector3(-hall.half, hall.floor, hall.back)},
      high: {value: new T.Vector3(hall.half, hall.wall, hall.front)},
      posts: {value: hall.pillars.flatMap(z => [new T.Vector2(-3, z), new T.Vector2(3, z)])}
    },
    vertexShader: `varying vec3 at;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        at = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `varying vec3 at;
      uniform vec3 low, high; uniform vec2 posts[${hall.pillars.length * 2}];
      // What does a ray meet that starts at p and flies along d?
      vec3 room(vec3 p, vec3 d) {
        vec3 far = max((low - p) / d, (high - p) / d);        // the way to each pair of walls
        float t = min(far.x, min(far.y, far.z));
        vec3 hit = p + d * t;
        vec3 color = t == far.y ? vec3(.1, .13, .3)           // ceiling
          : mix(vec3(.75, .42, .3), vec3(.98, .84, .62), hit.y / high.y);
        for (int i = 0; i < ${hall.pillars.length * 2}; i++) {   // round pillars: a circle seen from above
          vec2 o = p.xz - posts[i];
          float a = dot(d.xz, d.xz), b = dot(o, d.xz), c = dot(o, o) - .3025, e = b * b - a * c;
          if (e > 0.) {
            float s = (-b - sqrt(e)) / a;
            if (s > 0. && s < t) { t = s; color = vec3(.72, .13, .1); }
          }
        }
        return color;
      }
      void main() {
        vec3 look = normalize(at - cameraPosition);
        vec3 seen = room(at + vec3(0., .001, 0.), reflect(look, vec3(0., 1., 0.)));
        float share = .14 + .72 * pow(1. - abs(look.y), 2.4);  // flat view: much mirror. From above: little
        vec2 tile = abs(fract(at.xz) - .5);
        vec3 stone = vec3(.16, .42, .42) * (step(max(tile.x, tile.y), .485) * .3 + .7);
        gl_FragColor = vec4(mix(stone, seen, share), 1.);
        #include <colorspace_fragment>
      }`
  })
}
```

Put it on a flat plane that covers the floor:

<!-- code: example -->
```js
const floor = new T.Mesh(new T.PlaneGeometry(10, 18).rotateX(-Math.PI / 2), mirrorFloor())
scene.add(floor)
```

![A simple room with red round pillars whose reflections stand upside down in a tiled green floor, made by the example above](images/made-own-mirror.jpg)

The reflection fits the real pillars exactly, because both use the same numbers. Move a pillar in `room.js` and its mirror image moves too. The colours of walls and pillars in the shader must be close to the real ones. That is the part you do by eye.

### More about the hall

- **Paintings by code.** The clouds on the walls, the painted night above the aisles and the carved plan of the floor are drawn with ordinary canvas commands (lines, arcs, fills) when the room is made, and then used as textures.
- **Light with a reason.** The great pearl under the ceiling is the main lamp, cool like moonlight. A computer adds three warm lamps between the lanterns. A phone has only the pearl.
- **A roof only the sun sees.** The sun of the land still shines. A lid that is never drawn, but throws a shadow, keeps it out of the hall. If a room of yours has a strange bright patch on the floor, this is often the cure.
- **Pillars that step aside.** The camera hangs behind Michiru. When a pillar gets between, the part right before the lens turns into fine grain and disappears. The next section shows how.

## The train: let the world move

![On the roofs of a long train on a viaduct over a bright blue sea, with white cliffs to the right](images/made-train.jpg)

A platform that moves is one of the hardest things in a game. Every foot, jump and camera must move with it. So the train does not move. It stands still around the point zero, and the sea, the cliffs, the bridge and the clouds run past it. The first lines of train.js say that everything takes its place from one number, `travel`, the metres the train has gone. It grows by 14 metres each second.

![The train from the side: blue and red wagons on a stone bridge with many arches](images/made-train-side.jpg)

- **The bridge** has 36 arches of 21.6 metres and exists twice, one behind the other. When one has passed, it jumps to the front. Every arch looks alike, so you never see the jump.
- **Sleepers** near the train repeat every 90 centimetres. They only move back and forth by that much.
- **Cliffs** run on a loop of almost two kilometres.
- **A blue ray** flies beside the train. It keeps pace, which makes everything else look faster.

One problem was hard to see coming. Stone surfaces are painted from their place in the world. When a cliff moves through the world, its stone pattern would swim across it like light on water. `anchored()` cures this: it tells the shader where the piece has been carried, and the shader looks at the place on the piece instead.

The floor is a list again. Each wagon has its kind, length, height, half width and the gap behind it:

<!-- code: src/train-ground.js -->
```js
add('coach',12.6,ROOF,1.55,1.5)
add('coach',12.6,ROOF,1.55,1.7)
add('open',13,LOW,1.95,1.7)
add('van',14,ROOF,1.65,2.1)
```

`trainFloor(x, z)` looks for the wagon at that place. Coaches and vans have round roofs, so the height falls away to the sides. Between the wagons it answers with the track, a good five metres below the roofs. On foot, she stops at an edge. In a jump she may cross it. That one difference makes the gaps feel dangerous but fair.

## Doors and the teleporter

![A round stone door set in a flowery hillside: a dark blue seal with golden rings of moons and stars under an ivy arch](images/made-door.jpg)

The door to the vault is `portal()` in door.js. It is worth reading as a study of care:

- The footing goes into the slope. The comment in the source: "Footing and steps. They go well into the slope, so no edge ever floats."
- The arch is made of 15 wedge stones. Each is moved and turned by a few millimetres. "No two stones are quite alike, and none sits quite true."
- Behind the joints lies a dark core. Without it you would see daylight through the cracks.
- Corners are darker under the arch, in the recess and near the soil. That shade is written into the corners once.
- The dial in the seal turns only when you look at it. A door behind you costs nothing.

The same function builds the door inside the vault, seen from the other side, without the ivy.

![The teleporter: four pale curved horns on a dark round foot hold a floating star with golden rings, a beam of light rises above it](images/made-teleporter.jpg)

The teleporter stands at the same place in every land and always looks the same, so that people know it from far away. Four horns, a star, a beam 17 metres high. On a slope its ring of 24 small gems follows the ground, each gem at its own height.

It also shows how to deal with **things between the camera and the player**. If the lens comes closer than one metre to a part, the part is gone. From 1.7 metres on it is whole. In between it goes grain by grain:

<!-- code: src/adventure/gate.js -->
```js
export const clear=[1,1.7]
const behind={value:1},head='uniform float behind;\n'
const lens=`float near_=max(1.-behind,smoothstep(${clear.map(n=>n.toFixed(2)).join()},1./gl_FragCoord.w));`
const grain=lens+'if(near_<1.&&near_<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;'
```

The long line compares a fixed pattern of noise with the distance. Pixels are either there or not, so nothing has to be sorted and nothing is see-through in the technical sense. For a moment it looks like fine sand. This is called **dithering**, and it is the easiest honest way to fade a solid thing.

## Going in and coming out

```mermaid
flowchart LR
  A[She opens the door] --> B[Remember her place outside]
  B --> C[Cover the screen with a picture]
  C --> D[Throw away the old world]
  D --> E[Tell route.js which room counts]
  E --> F[Build the room]
  F --> G[Wait until the first frame is ready]
  G --> H[Uncover]
```

The step in the middle is one word. `cellar('throne')` in route.js says that from now on the floor of the throne hall counts:

<!-- code: src/route.js -->
```js
export function ground(x,z){
  if(overland)return overland.ground(x,z)
  if(below)return below==='throne'?throneFloor(x,z):below==='train'?trainFloor(x,z):vaultFloor(x,z)
  if(region===4&&z<=-47){const y=palaceFloor(x,z);if(y!==null)return z>-56?Math.max(y,seabed(x,z)):y}
  return seabed(x,z)
}
```

Every part of the program asks `ground(x, z)`: feet, shadows, creatures, falling leaves. None of them knows about rooms. They ask as always and get another answer. If you take one idea from this chapter, take this one.

In the game this happens in `src/main.js` (in the game, not in this repository). The explorer does the same in a shorter form: look at `open()` in [explore.js](explorer/explore.js).

Two rules make it feel right:

- **Come in facing the best view.** In the throne hall she enters at z = 14.6 and looks straight at the throne.
- **Come out where you expect it.** From the vault she returns to the spot where she stood before. From the throne hall she steps out on the porch and looks over the court, because that is the view worth coming out for.

## Let a script walk through it

A room has many corners, and a player finds the one where you can fall out. So a script goes first. It needs no graphics card. It uses the real floor, the real solids and the real walking code, and checks:

| Check | How |
| --- | --- |
| Every way is open | Walk from the door to the throne, through both aisles, between all pillars |
| Nobody gets out | From many places and five heights, push against the walls in twelve directions |
| Landings are real | Come down from the air everywhere and send a ray down: is there really stone under the feet? |
| The camera stays inside | Try thousands of positions and view directions |
| It is not too heavy | At most 260 000 triangles in 26 meshes, on a phone 80 000 in 20 |

This is what the three scripts said when this chapter was written:

```text
The throne hall: every way is open, 380 solids hold against 6360 pushes, 1870 landings and 530 flights end well, 153072 views stay under the ceiling and the lens never moves more than 0.24 m a frame. 235k triangles, 54k on a phone.
The train: 10 wagons, every gap can be jumped, no edge lets her fall on foot; the last one is 30 m long.
The Dragon Palace: every way is open, 1064 solids hold, 3094 landings and 102 walks home end well.
```

A first version of such a test is short. With the plan from `room.js`:

<!-- code: example -->
```js
import {hall, floorAt, solids} from './room.js'

// Walks in a straight line and says where it ends.
function walk(x, z, dx, dz) {
  for (let i = 0; i < 2000; i++) {
    const u = x + dx * .05, v = z + dz * .05
    const floor = floorAt(u, v), here = floorAt(x, z)
    if (floor === null || Math.abs(floor - here) > .35) break
    if (solids.some(s => Math.hypot(s.x - u, s.z - v) < s.r)) break
    x = u; z = v
  }
  return {x, z}
}

const end = walk(0, 8, 0, -1)
if (end.z > hall.back + .1) throw new Error('the way to the back is blocked at ' + end.z)
for (let i = 0; i < 24; i++) {
  // From the middle of the hall she can leave in every direction.
  const a = i * Math.PI / 12, p = walk(0, 4, Math.sin(a), Math.cos(a))
  if (Math.hypot(p.x, p.z - 4) < 1) throw new Error('something stands in the way in direction ' + i)
}
console.log('every way is open')
```

Save it as `test.js` and tell Node once that the folder uses `import`: `npm pkg set type=module`. Then run `node test.js` after each change of the plan. It takes less than a second, and it never gets bored.

## Try it

1. In [throne-ground.js](../src/throne-ground.js) change `up:1.2` in `dais` to `up:2`. Open the throne room in the explorer and walk to the throne. The feet and the stones rise together.
2. In [throne.js](../src/scenes/throne.js) change `.14+.72*` in the line that begins with `float f=` to `.9+.0*`. Now the floor is a perfect mirror and looks like glass. Then try `.05+.2*`.
3. In [vault.js](../src/adventure/vault.js) change the fog from `.0215` to `.06`. The far seal sinks into blue.
4. In [train.js](../src/scenes/train.js) set `SPEED=14` to `40`. Hold on to your hat.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| The room feels flat and grey | One even light everywhere | Little base light, a few warm lamps, dark corners between them |
| The camera shows the outside through a wall | The lens is allowed further than the stones reach | Give the camera a ceiling and walls of its own, a little inside the real ones |
| She trembles on the stairs | The feet follow every drawn step | Use a ramp for the feet and draw steps on top |
| You fall through a doorway | Two floor rectangles touch but do not overlap | Let them overlap by half a metre |
| The mirror slides against the pillars | Shader and stones use different numbers | Take both from the measures file |
| Sunlight on the floor of a closed hall | The sun does not know that there is a roof | Add an invisible lid that throws a shadow |
| Patterns swim over moving scenery | The surface is painted from the place in the world | Paint from the place on the part |
| After leaving, the door takes her back in at once | The door opens by touch and she still stands in it | Open it with a button, as here, or put her one step in front of it |

**Next:** [15. Animals, creatures and giants](15-animals-creatures-and-giants.md)
