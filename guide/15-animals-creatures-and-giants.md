# 15. Animals, creatures and giants

A pretty land without anything alive in it feels like a museum. This chapter is about everything that breathes, hops, flies and walks in the world of Ardora and is made with code: butterflies, fish, sheep, birds, foxes, slimes, twenty-eight kinds of wild creatures, a dragon, and stone elephants higher than a cathedral. You learn how to give a shape bones, how to make feet stay on the ground, how to show an attack before it comes, and how to draw a hundred birds at the price of one.

![A stone elephant with a small castle on its back walks towards you through a green valley, two much larger ones behind it](images/made-elephant.jpg)

**In short**

- One plain idea for each creature. A snowman in the snow, a crab in the reef. If you need two sentences to explain it, it is too much.
- Squash and stretch, but keep the volume. This one rule makes a ball look alive.
- A foot that stands does not move. Everything about good walking follows from that.
- Life is in the small delays: ears, tails and hats arrive a moment later than the body.
- Small animals are drawn many at a time and move in the shader. Big ones have real bones.
- Every attack shows itself first. The player must be able to read it.

**Files**

| File | What it does |
| --- | --- |
| [critters.js](../src/cast/critters.js) | Butterflies, moths, fish and sheep |
| [plumage.js](../src/cast/plumage.js), [swifts.js](../src/cast/swifts.js) | Birds and bats: shapes, wing beat, flocks |
| [faded/](../src/adventure/faded/index.js) | The wild creatures. `rig.js` gives them bones, `craft.js` their skin, `paint.js` colour and face |
| [faded/simple/](../src/adventure/faded/simple/kit.js) | The family with one plain idea for each land |
| [slime.js](../src/adventure/slime.js) | The blue slimes |
| [wild.js](../src/adventure/wild.js), [fox.js](../src/adventure/faded/fox.js), [hare.js](../src/adventure/faded/hare.js) | Foxes with ribbons and hares with lanterns, who harm nobody |
| [giants.js](../src/scenery/giants.js) | The walking citadels: elephants with towns on their backs |
| [tidewing.js](../src/scenery/tidewing.js) | The great rays that fly over sea and reef |
| [nest-elder.js](../src/realms/nest-elder.js), [nest-drakes.js](../src/realms/nest-drakes.js), [hatch.js](../src/realms/hatch.js) | The ivory dragon, the drakes around it, and the egg that hatches |
| [village-folk.js](../src/realms/village-folk.js), [creature-goblin.js](../src/shared/creature-goblin.js) | The traders of Lanternwick |

**What is not in this chapter.** Michiru, Jiku and the people you talk to are 3D models and not code. So are the Dragon King and the blue sea dragon. They are the subject of [chapter 22](22-characters.md), together with the bosses. How fur, scales and feathers are painted without image files is in [chapter 8](08-materials-without-images.md).

## Start with the idea

![A duck, a sunflower, a mushroom, a crab, a tortoise, a snowman and a kettle stand in a row on a village square, all with cross faces](images/made-parade.jpg)

You know each of them in half a second. That is the whole secret of this family, and the first comment in its file says it:

<!-- code: src/adventure/faded/simple/kit.js -->
```js
// Simple creatures: one plain idea for each land, a snowman in the snow, a crab
// in the sea. They share how they move here, so each of them is only its shape,
// its colours and the way it strikes.
```

Before you write a line, answer three questions:

1. **What is it, in one word?** "Snowman." Not "a frost spirit with a crystal heart".
2. **What does it look like as a black shape?** The bucket and the broom make the snowman. Take them away and you have two balls.
3. **What does its body do when it attacks?** A pumpkin rolls. A penguin slides on its belly. A kettle blows steam. The move comes from the thing itself, so nobody has to explain it.

And one rule for the whole world: **each creature has one home**. If snowmen stood in the desert too, the snow would lose them.

| Land | Wild creatures | Also |
| --- | --- | --- |
| Lake Aster | Faded Drop, Lily Duck, The Hollow Stag | Swifts, butterflies |
| Sunreach | Grumpy Sunflower, Cloud Wolf | Plum-coloured swifts, butterflies |
| The Veil | Lantern Moth, Spotted Mushroom | Pale green night moths |
| Skysea | Wind Streamer, Kite Crow | Swifts, great rays |
| Blue Deep | Reef Crab, Ink Octopus | Three kinds of fish, great rays |
| Cobalt Line | Lost Suitcase, Windback | Gulls, swifts, one great ray along the coast |
| Crown Vale | Hill Tortoise, Sketch Wolf | Sheep, swifts, the walking citadels |
| Starwatch | Fallen Star, Chalk Mole | |
| Hollow Castle | None | Bats |
| Dragonfall | Cairn, Little Flame | The ivory dragon, drakes, the hatchling |
| Lanternwick | Rolling Pumpkin, Bramble Boar | Goblin traders, pigeons, a stork |
| Aurorafall | Snowman, Scarf Penguin | |
| Hanamori | Stone Lantern, Hot Kettle | |
| Starleaf | Flying Book, Ink Toad, Old Varnish | Moths with wings like glass |

Slimes live in every land except the Hollow Castle. Foxes and hares live in most of them. The list of homes is kept in `backend/lib/creatures.js` (in the game, not in this repository), because all players in a land meet the same creatures.

## Four ways to make something alive

| Way | Used for | Cost | What moves it |
| --- | --- | --- | --- |
| Many copies of one small shape, moved in the shader | Butterflies, fish, birds, sheep | One draw call for the whole flock | A few lines of shader code |
| A soft body, squashed and stretched | Slimes | One mesh each | Scale, and a blend between two shapes |
| A skin over bones | Wild creatures, foxes, elephants | Two draw calls each, one for the elephants | A pose function, each frame |
| Separate parts on joints | Goblin traders | One draw call for each kind of part | Rotation of the joints |

The next sections go through them from small to large.

## A flock in one draw

![White birds in a loose flock on a blue sky, wings at different moments of their beat, made by the example below](images/made-own-flock.jpg)

If each bird were a mesh, sixty birds would be sixty draw calls. An `InstancedMesh` draws one shape many times in a single call. Each copy, called an **instance**, has its own position and rotation. But all copies have the same shape, so how can each wing be at another moment of its beat?

The answer is the vertex shader. It runs for every corner of every bird, and it knows the number of the bird, `gl_InstanceID`. So it can move the wing corners differently for each one.

<!-- code: example -->
```js
// flock.js: many birds, one draw call. The wings beat in the vertex shader.
import * as T from 'three'

// One bird from sixteen triangles. Forward is +z. The attribute says how far out on a wing a corner sits.
function bird() {
  const at = [], wing = []
  const tri = (...corners) => {for (const [x, y, z] of corners) {at.push(x, y, z); wing.push(Math.max(0, Math.abs(x) - .06))}}
  const nose = [0, 0, .5], top = [0, .09, .1], low = [0, -.08, .05], tail = [0, .02, -.45]
  for (const s of [-1, 1]) {
    const side = [s * .06, 0, .08], elbow = [s * .5, 0, .2], back = [s * .45, 0, -.12], tip = [s * 1.05, 0, -.1]
    tri(nose, side, top); tri(nose, low, side); tri(top, side, tail); tri(side, low, tail)
    tri([s * .05, .02, .22], elbow, back); tri([s * .05, .02, .22], back, [s * .05, .02, -.12])
    tri(elbow, tip, back)
    tri([0, .02, -.36], [s * .16, .02, -.68], [0, .02, -.6])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('wing', new T.Float32BufferAttribute(wing, 1))
  g.computeVertexNormals()
  return g
}

export function flock(scene, {count = 40, size = 1, center = [0, 14, 0]} = {}) {
  const clock = {value: 0}
  const material = new T.MeshLambertMaterial({color: 0xf4f1ea, side: T.DoubleSide})
  material.onBeforeCompile = shader => {
    shader.uniforms.clock = clock
    shader.vertexShader = 'attribute float wing; uniform float clock;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      float id = float(gl_InstanceID);
      float glide = smoothstep(-.2, .6, sin(clock * .7 + id * 2.4));          // sometimes the wings rest
      float beat = mix(sin(clock * 9. + id * 1.7 - wing * 1.6), .25, glide);  // the tip comes later
      transformed.y += wing * beat * .75;
      transformed.x -= sign(position.x) * wing * beat * beat * .22;           // a raised wing reaches less far`)
  }
  const birds = new T.InstancedMesh(bird(), material, count), dummy = new T.Object3D()
  birds.instanceMatrix.setUsage(T.DynamicDrawUsage)
  birds.frustumCulled = false        // three.js would only test the first resting shape
  scene.add(birds)

  // The way of bird i at time t: a wide ring, each bird a little beside the next.
  const way = (i, t, out) => {
    const a = t * .22 - i * .045, r = 18 + 3 * Math.sin(i * 2.4) + 2 * Math.sin(a * 3)
    return out.set(center[0] + Math.sin(a) * r, center[1] + 1.6 * Math.sin(i * 1.3) + 1.5 * Math.sin(a * 2 + i), center[2] + Math.cos(a) * r)
  }
  const ahead = new T.Vector3()
  return time => {
    clock.value = time
    for (let i = 0; i < count; i++) {
      way(i, time, dummy.position)
      way(i, time + .1, ahead)
      dummy.up.set(0, 1, 0)
      dummy.lookAt(ahead)            // the head goes first
      dummy.rotateZ(-.35)            // and the bird leans into the bend
      dummy.scale.setScalar(size * (.85 + .3 * Math.abs(Math.sin(i * 7.1))))
      dummy.updateMatrix()
      birds.setMatrixAt(i, dummy.matrix)
    }
    birds.instanceMatrix.needsUpdate = true
  }
}
```

- **`wing`** is written into each corner once: how far out on the wing it sits. The body has 0 and does not move.
- **`- wing * 1.6`** makes the tip later than the shoulder. A wing is not a board, it bends. This little delay is the most important number in the shader.
- **`glide`** lets each bird rest its wings now and then, at its own time. A flock in which all beat together looks like a machine.
- **`beat * beat * .22`** pulls a raised or lowered wing a little inwards. A wing that swings up must reach less far to the side, or it seems to grow.
- **`frustumCulled = false`** is needed because three.js checks only the shape at rest before it decides to skip a mesh.

### The birds of the game

The real birds follow the same plan with one joint more. A bird has a shoulder and a wrist:

<!-- code: src/cast/plumage.js -->
```glsl
// One beat: stiff and wide on the way down, wrist folded on the way up.
vec3 stroke(float ph,float power,float glide){
  float s=sin(ph),up=smoothstep(-.25,.85,cos(ph));
  return vec3(mix(glide,.10+.62*s,power),mix(-glide*1.5,mix(.16,-.95,up),power),mix(.04,.62*up,power));
}
```

The three numbers are the angle of the arm, the angle of the hand, and how far the hand is swept back. On the way down the wing is stiff and wide, because it pushes air. On the way up the wrist folds, because the bird wants as little air as possible. Look at a slow film of a gull and you see exactly this.

`power` says how much the bird works, from gliding to full beat. The swifts change it with a slow wave, so each has its own rhythm of effort and rest. A swift has 284 triangles on a computer and 158 on a phone. Sixteen of them circle over a land in one draw call.

Some flocks do not even move their matrices. The gulls and the bats store other numbers in there, such as the middle of a circle, its radius, a start angle and a speed. The shader calculates the way of each bird from the time. JavaScript then does nothing at all.

### Fish and butterflies

The same method, with other formulas:

- **Fish** bend like a wave that starts behind the head and grows towards the tail. The head hardly moves. If the whole fish swings from side to side, it looks like a toy in a bathtub.
- **Butterflies** beat in short bursts with a glide between them, and the body sinks when the wings rise. The hind wings are half a radian late.

A butterfly has 234 triangles, 70 on a phone. Its patterns, veins, spots and dark rims, are drawn by the shader. So they stay sharp when one lands right before your nose.

### Sheep

![Sheep with thick curly wool graze on a slope in Crown Vale, some with their heads in the grass, a stone elephant in the distance](images/made-sheep.jpg)

The sheep of Crown Vale are one draw call too, and their necks really bend down to the grass. Every corner knows how far it follows the neck: 0 at the shoulder, 1 at the head. The shader turns the corners around the shoulder by that share. A few numbers come from the place where a sheep stands, and from them it gets the colour of its face, its hours for eating and looking up, and whether it is a lamb. Lambs are the same shape with longer legs, a larger head and less wool.

A sheep has three versions: 1387 triangles on a computer, 554 for the six nearest on a phone, and 170 for the others there.

## Slimes: squash and stretch

![Three blue slimes in the grass: one resting, one stretched in the air, one crouched flat and cross before a jump](images/made-slimes.jpg)

The oldest rule of animated film is **squash and stretch**. A soft thing gets flat when it lands and long when it flies. But the amount of it stays the same. If you make it 30 per cent lower, it must become wider.

For a ball that is one line. Height times width times depth has to stay 1. So if the height is `tall`, then width and depth are `1 / Math.sqrt(tall)`. You find this line in slime.js, and in the kit of the simple creatures:

<!-- code: src/adventure/faded/simple/kit.js -->
```js
const sy=1-squash,sx=1/Math.sqrt(sy)
```

Here is a small creature that uses it.

<!-- code: example -->
```js
// hopper.js: a creature that hops. Its volume stays the same when it is squashed.
import * as T from 'three'

const smooth = (a, b, x) => {const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)}

export function hopper(hex = 0x6fc3e8) {
  const root = new T.Group(), body = new T.Group(), skin = new T.MeshLambertMaterial({color: hex})
  // The body stands on its own origin. So it is squashed towards the ground, not towards its middle.
  const ball = new T.Mesh(new T.SphereGeometry(.5, 24, 16).translate(0, .46, 0), skin)
  ball.castShadow = true
  const dark = new T.MeshBasicMaterial({color: 0x1b1b30})
  const eyes = [-1, 1].map(s => {
    const eye = new T.Mesh(new T.SphereGeometry(.065, 12, 8).scale(1, 1.5, .5), dark)
    eye.position.set(s * .17, .58, .465)
    return eye
  })
  const ears = [-1, 1].map(s => {
    const ear = new T.Mesh(new T.ConeGeometry(.12, .42, 10).translate(0, .2, 0), skin)
    ear.position.set(s * .22, .86, 0)
    return ear
  })
  body.add(ball, ...eyes, ...ears); root.add(body)

  let ear = 0, speed = 0
  // move: 0 stands, 1 hops. A hop takes .62 s and a third of it is on the ground.
  return {root, tick(time, dt, move = 1) {
    const p = (time / .62) % 1, ground = .32
    const air = p < ground ? 0 : (p - ground) / (1 - ground)
    const height = 4 * air * (1 - air) * .5 * move                       // a parabola, like every thrown thing
    const crouch = p < ground ? Math.sin(Math.PI * p / ground) : 0       // lands, sinks in, pushes off
    const stretch = p < ground ? 0 : 1 - smooth(0, .45, Math.min(air, 1 - air))
    const breath = .02 * Math.sin(time * 2.6)
    const tall = 1 + move * (.16 * stretch - .3 * crouch) + breath
    const wide = 1 / Math.sqrt(tall)                                     // the same amount of creature
    body.position.y = height
    body.scale.set(wide, tall, wide)
    // The ears hang on a spring and come a moment later than the body.
    speed += ((-height * 1.6 + crouch * .5 * move - ear) * 160 - speed * 14) * dt
    ear += speed * dt
    ears.forEach((e, i) => e.rotation.set(ear * .5, 0, (i ? -1 : 1) * (.18 - ear)))
    const blink = time % 3.4 < .12 ? .1 : 1
    for (const e of eyes) e.scale.y = blink
  }}
}
```

![Five colourful round creatures with pointed ears at five moments of a hop: squashed on the ground, stretched at take-off, round at the top, falling](images/made-own-hopper.jpg)

The picture shows five moments of one hop, from left to right:

1. **On the ground.** Low and wide. It has landed and is about to push off.
2. **Take-off.** Long and thin. Speed makes it stretch.
3. **Rising.** Rounder again. It loses speed, so it loses stretch.
4. **Near the top.** Round. For a moment it hardly moves.
5. **Falling.** Long again, ready for the ground.

Notice the ears. They hang on a **spring**: they want to be where the body tells them, but they come late and swing over. Two lines of code, and the thing has weight.

**Change it:** set the crouch from `.3` to `.1` for a hard rubber ball, to `.5` for a pudding. Set the spring from `160` to `40` for long lazy ears.

The slime of the game adds two things. Its skirt spreads on the ground and gathers under it in the air. For that it has two shapes with the same corners, one for each state, and the shader blends between them. And its body looks clear, like blue jelly, but it is drawn solid. Rim, core and shine are painted in. That way two slimes can stand in front of each other without any trouble with sorting.

## Wild creatures: bones, skin and a pose

A creature like the snowman is one object with a few entries. This is its body:

<!-- code: src/adventure/faded/simple/land.js -->
```js
export const snowman={
  name:'snowman',fine:[.95,.55],tall:1.45,radius:.45,hue:0xf4faff,line:1.05,pace:1.2,reach:1.7,
  dyes:colours(0xf3f9ff,0x5a3b2c,0xffffff,0xff8b3a,0xaee6ff),
  bones:{body:[null,[0,.30,0]],top:['body',[0,.62,0]],armL:['body',[.24,.52,.02]],armR:['body',[-.24,.52,.02]]},
  face:{eye:[.092,.860,.205],across:[1,0,-.42],size:[.052,.068],mouth:[.715,.12,.050,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.floor=.002;clay.sole=.05
    clay.ball('body',[0,.31,0],[.355,.335,.34]).ball('top',[0,.815,0],[.245,.225,.235],{k:.05})
    m.skin(clay,ticks(fine,-.40,.034,.40),ticks(fine,-.02,.034,1.08),ticks(fine,-.38,.034,.38),{soft:.04})
```

Let us go through it.

**Bones.** `bones` is a list of names. Each has a parent and a place in metres. The snowman has four: `body`, `top` (the head) and two arms. When `body` leans, the head and arms lean with it.

**Clay.** `clay.ball('body', …)` puts a lump of clay at a place and says which bone owns it. A second ball is the head. The builder then melts the lumps together. The joint between them is not a hard line but a soft neck. The comment at the top of craft.js explains the method. The space is filled with a function that gives the distance to the nearest surface (a **signed distance field**), and a net of triangles is laid where that distance is zero. This line melts two shapes:

<!-- code: src/adventure/faded/craft.js -->
```js
else{const h=max(k-abs(d-e),0)/k;d=min(d,e)-h*h*k*.25}
```

`d` and `e` are the distances to two shapes. If one is much closer, the smaller number wins. If both are about equal, a little is taken away, and the surface swells to a smooth joint. `k` is how wide this joint is, in metres. This is a common trick, known as a smooth union.

**Weights.** Each corner of the skin belongs to the bones near it. At the neck a corner belongs half to the body and half to the head, so the neck bends softly. All of this happens by itself. You never paint weights by hand.

One line in craft.js is easy to miss and worth a lot:

<!-- code: src/adventure/faded/craft.js -->
```js
// A sole belongs to its foot alone, or it would slide along with the body.
```

If the sole belonged a little to the body, every breath would push it into the ground.

**Extras.** Hats, scarves, leaves, sticks and horns are not clay. They are turned profiles and strands, tied to a bone.

**Face.** Eyes, brows and mouth are drawn by the shader at the place given in `face`. So a creature can blink, look around, frown and laugh without extra geometry.

The finished shape is built once for each kind and then shared. Building one took between 1 and 75 milliseconds on the computer this chapter was written on. Ten snowmen have one shape and ten skeletons.

| Creature | Triangles on a computer | On a phone |
| --- | --- | --- |
| Wind Streamer | 3 796 | 1 708 |
| Spotted Mushroom | 6 634 | 2 964 |
| Snowman | 11 998 | 4 848 |
| Bramble Boar | 13 872 | 6 348 |
| Hollow Stag | 19 906 | 10 246 |
| Old Varnish | 22 006 | 9 260 |

The numbers include the drawn ink line around each creature. The phone version comes from the same recipe with a coarser net.

https://github.com/user-attachments/assets/8948adab-d5cb-48a0-a522-e7e413b482bd

Here is the Hollow Stag, from its first bone to its first step. Everything that makes it a stag stands in one file, [stag.js](../src/adventure/faded/stag.js). A few helpers that all creatures share do the rest. To play it live, open <http://localhost:4173/?film=stag>. Press **C** in the explorer to see the other creatures come together.

![The Hollow Stag stands on a path at Lake Aster: a pale deer with a dark mane and great curling antlers like strokes of ink](images/made-stag.jpg)

The stag shows how far the method goes: a body with a real opening through its ribs, legs like strokes of a brush, and a mane of single locks.

### One pose function for a whole family

All simple creatures share `poser()`. It asks for three words: how it goes (`hop`, `walk` or `fly`), how it attacks, and how high it hops. Everything else follows. A new creature is then only a shape and one line like this one, from the sunflower:

<!-- code: src/adventure/faded/simple/land.js -->
```js
pose:poser({how:'lob',beat:.42,wide:.22})
```

The function gets a few numbers each frame, most of them between 0 and 1: how fast it moves, how far it is in winding up, how far in the strike, how much it was hurt, whether it noticed you. It never asks "which animation is playing?". It mixes. So a creature can walk, breathe, flinch and look at you at the same time.

Changes are always smoothed:

<!-- code: src/adventure/faded/rig.js -->
```js
// Speed and attention ease in, so a sudden change never snaps a limb.
const k=dt?1-exp(-9*dt):1;s.move+=(clamp(move)-s.move)*k;wake+=(s.alert-wake)*(dt?1-exp(-6*dt):1);s.alert=wake
```

`1 - exp(-9 * dt)` is a small formula you will find everywhere in this game. It says: go a fixed share of the remaining way, whatever the frame rate is. With `9` it takes about a quarter of a second to arrive. Attention uses `6` and is slower. Bodies are quicker than minds.

## Feet that stay where they are

Nothing destroys the feeling of weight like feet that slide. The cure is to turn the thinking around. Do not swing the legs and hope that the feet fit. Decide where the feet are, then bend the legs to reach them.

A step has two parts. While the foot **stands**, it moves backwards under the body at exactly the speed the body moves forwards. Seen from the ground it rests. While it **swings**, it is lifted and carried to the front.

<!-- code: src/adventure/faded/rig.js -->
```js
// One step: where a foot is at a moment of its round. duty is the share spent
// on the ground, reach the way the body covers meanwhile.
export const foot={z:0,y:0,roll:0,down:true}
export function stride(phase,duty,reach,lift){
  const p=phase-Math.floor(phase)
  if(p<duty){foot.z=reach*(.5-p/duty);foot.y=0;foot.roll=0;foot.down=true}
  else{const q=(p-duty)/(1-duty),e=q*q*(3-2*q);foot.z=reach*(e-.5);foot.y=lift*sin(PI*q)**1.3;foot.roll=lift?.9*sin(2*PI*q)*(q<.5?1:.45):0;foot.down=false}
  return foot
}
```

- `phase` counts steps. The part after the point says where in the step we are.
- `duty` is the share of time on the ground. Walking animals have 0.6 or more. In a run it is under 0.5, and then there are moments with no foot on the ground at all.
- `reach` is how far the body moves while the foot stands. This number must be right: **speed × time on the ground**. If it is wrong, the feet slide.

Then the leg. Hip and foot are known, and upper and lower leg have fixed lengths. That is a triangle with three known sides, so the knee can only be in one place (or its mirror image, that is why knees have a direction). This is called **inverse kinematics**. In rig.js it is the class `Leg`. Here is the same idea in a small animal:

<!-- code: example -->
```js
// walker.js: four legs with planted feet.
import * as T from 'three'

// Where a foot is at one moment of its step. duty is the share of time it stands.
function stride(phase, duty, reach, lift) {
  const p = phase - Math.floor(phase)
  if (p < duty) return {z: reach * (.5 - p / duty), y: 0}        // on the ground it slides back under the body
  const u = (p - duty) / (1 - duty)                               // in the air it swings to the front
  return {z: reach * (u - .5), y: lift * Math.sin(Math.PI * u)}
}

export function walker(hex = 0xd98a4a) {
  const root = new T.Group(), skin = new T.MeshLambertMaterial({color: hex})
  const part = (geometry, parent) => {const m = new T.Mesh(geometry, skin); m.castShadow = true; parent.add(m); return m}
  const body = part(new T.CapsuleGeometry(.28, .6, 6, 14).rotateX(Math.PI / 2), root)
  const head = part(new T.SphereGeometry(.24, 18, 12).scale(1, 1, 1.15), body)
  head.position.set(0, .26, .62)
  const HIP = .62, UPPER = .36, LOWER = .36
  const legs = [[-1, 1, 0], [1, -1, 0], [1, 1, .5], [-1, -1, .5]].map(([side, front, phase]) => {
    const thigh = new T.Group(), shin = new T.Group()
    part(new T.CapsuleGeometry(.075, UPPER, 4, 8).translate(0, -UPPER / 2, 0), thigh)
    part(new T.CapsuleGeometry(.06, LOWER, 4, 8).translate(0, -LOWER / 2, 0), shin)
    thigh.position.set(side * .18, HIP, front * .32); shin.position.y = -UPPER
    thigh.add(shin); root.add(thigh)
    return {thigh, shin, phase, front}
  })
  let walked = 0
  return {root, tick(time, dt, speed = 1.2) {
    walked += dt * speed
    const reach = .5, duty = .6, step = walked * duty / reach      // this keeps the standing foot still on the ground
    const bob = .02 * Math.cos(step * Math.PI * 4)
    body.position.y = HIP + .06 + bob
    head.rotation.set(.06 * Math.sin(step * Math.PI * 4), .3 * Math.sin(time * .5), 0)
    for (const {thigh, shin, phase, front} of legs) {
      const foot = stride(step + phase, duty, reach, .14)
      const down = HIP - .06 - foot.y, far = Math.min(UPPER + LOWER - .001, Math.hypot(foot.z, down))
      // Two sides and the distance give the angles of the triangle (law of cosines).
      const knee = Math.acos((UPPER ** 2 + LOWER ** 2 - far ** 2) / (2 * UPPER * LOWER))
      const hip = Math.acos((UPPER ** 2 + far ** 2 - LOWER ** 2) / (2 * UPPER * far))
      const bend = front > 0 ? -1 : 1                              // elbows point back, knees point forward
      thigh.rotation.x = -Math.atan2(foot.z, down) - bend * hip
      shin.rotation.x = bend * (Math.PI - knee)
    }
  }}
}
```

![Three simple four-legged animals at three moments of a walk, knees and elbows bending in opposite directions](images/made-own-walker.jpg)

Measured over four seconds of walking, the standing feet of this example move against the ground by less than a millionth of a millimetre in each frame. It is the line with `step = walked * duty / reach` that does it.

- The legs start in pairs across: left front with right back. That is a trot. For a slow walk give the four legs, in the order of the list, the phases 0, 0.75, 0.5 and 0.25 and raise `duty` to 0.7.
- The body goes up and down twice for each step, because two pairs of legs push.
- Elbows point back and knees point forward. If you get that wrong, it looks like a table.

In the game the bones of a leg hang on the root of the creature and not on its body. The comment says why: "so a planted foot stays where it is put." The body can lean, breathe and shake, and the feet do not care.

## Breathing, looking, blinking

A creature that stands still is never quite still. These are the numbers from rig.js and kit.js:

| What | How |
| --- | --- |
| Breath | The body gets 2.6 per cent taller and lower in a slow wave, only when calm |
| Blink | Two short blinks in a round of about four and a half seconds, not evenly spread |
| Gaze | The eyes wander slowly. When it notices you, they stop wandering |
| Sway | A lean of 2 degrees from side to side, with another rhythm than the breath |
| Late parts | Hat, ears and tail follow on a spring |

Use waves with lengths that do not fit together, for example `sin(t * 1.15)` and `sin(t * 1.87 + 1)` and `sin(t * .41) * sin(t * .29)`. Then the pattern does not repeat for a long time. And start each creature at another moment, or a group will breathe together like a choir.

**Looking at the player** is one of the cheapest ways to make something feel alive. The hatchling in hatch.js turns its body towards you slowly and its head at once:

<!-- code: src/realms/hatch.js -->
```js
const gap=bearing-young.rotation.y
const turn=atan2(sin(gap),cos(gap))
young.rotation.y+=turn*(1-Math.exp(-3.8*delta))
look.value=clamp(turn,-.541,.541)+.192*cos(time*1.6)
tilt.value=clamp(-height-.14,-.44,.137)
```

The second line is worth learning. `atan2(sin(gap), cos(gap))` turns any angle into the short way round. Without it, an animal sometimes spins almost a full circle to look a little to the left. And `clamp` limits the head to 31 degrees, because necks have limits.

![An orange fox with a ribbon on its tail and a small pale hare look at you from the grass between flowers](images/made-friends.jpg)

The foxes and hares do more with very little. They keep to themselves. If you stand still for two and a half seconds, one that is near comes closer and stays where you can see it. If you run at them, they hop away. And they never sit between you and the camera. All of it is in [wild.js](../src/adventure/wild.js), in fewer than sixty lines.

## Show the attack before it comes

![The same snowman three times: standing calmly, leaning back low with its broom swung aside, and thrown forward with open mouth](images/made-telegraph.jpg)

In a fight the player needs time to read, decide and move. So every attack has two parts, and in code they are two numbers from 0 to 1:

- **`wind`**: the wind-up. The body goes the other way first. The snowman leans back and gets lower. A boar lowers its head. A sign on the ground shows where it will hit. In film this is called anticipation, in games a **telegraph**.
- **`strike`**: the strike itself. Short and strong, with an overshoot, then a rest.

This is the throw of the snowman, complete:

<!-- code: src/adventure/faded/simple/kit.js -->
```js
// Back, and with a swing something flies.
lob(o,w,k){const go=step(.04,.2,k)*(1-step(.45,.9,k));o.lean=-.34*w+.42*go;o.squash=.10*w-.08*go},
```

`w` is the wind-up, `k` the strike. It leans back by 0.34 (about 20 degrees), then forward by 0.42. `go` rises quickly between 0.04 and 0.2 of the strike and falls slowly until 0.9. Fast in, slow out. That is what a throw feels like.

| Move | Body | Used by |
| --- | --- | --- |
| `leap` | Crouches, trembles, jumps, lands flat | Duck, suitcase, streamer, book |
| `slam` | Goes up on the spot, comes down hard | Mushroom, crab, stone lantern |
| `charge` | Leans back, then runs straight | Cloud wolf |
| `lob` | Leans back, throws | Sunflower, octopus, snowman |
| `jet` | Swells, then lets it out | Flame, kettle |
| `roll` | Turns head over heels, twice | Pumpkin |
| `spin`, `whirl` | Turns round four times, feet in or out | Tortoise, star |
| `slide` | Drops on the belly | Penguin |

How long is a good wind-up? In the game it lies between 0.75 seconds for the quick Sketch Wolf and 1.7 seconds for the Chalk Mole, which comes up from below the ground. Heavy hits warn longer. A player who is hit should think "I saw it", not "what was that?".

Two more habits help. Trembling in the last part of the wind-up (a fast small sine wave) says "now". And while a creature winds up or strikes, it does not blink. A blink in that moment looks like sleep.

## Giants

![A great ray seen from below, dark blue with bright lines, glides through beams of light under water](images/made-tidewing.jpg)

What makes something look huge? Not its size in metres. The eye judges by other signs:

- **Slowness.** The trunk of the great elephant needs almost 20 seconds for one swing. The smallest calf uses the same slow rhythm.
- **Small known things on it.** Windows, doors and trees on its back tell you how big the back is.
- **Haze.** Its feet stand in mist and its head is paler than the hill before you.
- **Detail that goes on.** Cracks, moss, layers in the stone. A smooth giant looks like a small toy.

### The walking citadels

There are six elephants. They were drawn with a back 150 metres above the ground. The smallest stands in the valley at a third of that size, the largest far behind at 1.6 times.

Each animal is one mesh, legs, ears, trunk and all. The comment in giants.js says how that works:

<!-- code: src/scenery/giants.js -->
```js
// One buffer per giant. Every corner knows which joints carry it, so the
// whole animal is a single draw. `far` lists every second corner of each
// loft: the same silhouette for a quarter of the triangles.
const ROOT=22,BODY=0,HEAD=1,EAR=2,TAIL=4,TRUNK=5,LINKS=16
```

Every corner has two bone numbers and a share between them. There are 23 bones: body, head, two ears, tail, the trunk with 17, and one for the ground. This last one never moves. The legs are blended between it and the body:

<!-- code: src/scenery/giants.js -->
```js
// Feet stay planted. Weight shifts are taken up above the knee.
k.joint=(x,y)=>[ROOT,BODY,soft(24,91,y)]
```

Below 24 metres (at the size they were drawn) a leg belongs to the ground, above 91 metres to the body, and in between it is mixed. So the body can sway by almost a metre while the feet stand like rocks. No knees needed. They are called walking citadels, but in the valley they stand and shift their weight. For animals of that size it is enough.

**The trunk** is a chain of links with a fixed length. Each link gets an angle from slow waves, and the next one begins where it ends. Because the lengths are fixed, the trunk keeps its length when it curls. Many tentacles in games stretch like rubber, since their points are moved instead of their angles.

**Two levels of detail in one mesh.** The list of triangles has two parts: a coarse one with every second corner, and the full one. Far away only the first part is drawn, near by the second. The corners exist only once. For the elephant with the finest skin this is 25 000 triangles far away and 86 000 near, without its castle.

### The great rays

A tidewing is one flat disc whose wings bend. The code walks from the shoulder to the tip in six small pieces, and turns a little more with each. Again angles instead of points, so the wing keeps its length:

<!-- code: src/scenery/tidewing.js -->
```js
// Integrate tangent rotations from the shoulder to the tip. This bends the
// fin around its root without stretching its span as the wing rises and falls.
```

The largest measures 86 metres from tip to tip and beats its wings about once in eight seconds. Small ones beat faster. That is true for real animals too, and your eye knows it.

### The ivory dragon

![The ivory dragon sits in glowing lava with raised wings, pale scales, golden horns and bright blue eyes](images/made-elder.jpg)

The dragon of Dragonfall is made from tubes, panels and spines along one curve. Thirty rows of belly plates lie on that curve, and each row has eleven scales on both sides. Every scale is laid directly on the round body, so it follows each bend. Each wing is an arm and seven long fingers with thin skin between them, and the edge of the skin is a little torn.

It moves very little: a breath, a slow turn of the head, a blink. When it answers you, all of that grows for a few seconds. `answer` goes from 0 to 1, and head, jaw and wings each take their share. One number for a whole feeling is easy to steer.

Around it fly 27 smaller drakes, nine of each colour, in three draw calls. They use the wing trick of the birds above. Two numbers in each corner say how much it belongs to a wing or to the tail.

## A crowd of traders

![A small goblin trader with goggles, red scarf, purple coat and a glowing blue bottle stands on a street in Lanternwick](images/made-trader.jpg)

Eleven goblins sell and stroll in Lanternwick. One goblin has a head, an arm with a potion, two boots, a belt with scarf, trousers and a coat. That is seven parts. Eleven goblins with seven parts would be 77 draw calls. So it is turned round: all heads are one draw call, all left boots another, and so on. That makes seven calls for those near you, on a laptop seven more for their ink lines, seven for a simpler version of those further away and one for the shadows under them, no matter how large the crowd is.

<!-- code: src/realms/village-folk.js -->
```js
// Eleven traders share one body. Each joint is a single instanced draw, with a
// simpler costume for anyone more than a few steps away.
```

- The coat gets its own part because it has its own colour. Five colours, handed out in turn.
- The simpler version begins at 11 metres, on a phone at 7.
- Those behind the camera are left out.
- Those near you turn their heads to you and wave.
- All blink at the same time. The comment in the source says: "Nobody has ever looked at two of them for that."

Their faces are the one thing here that is not code. They are a small painting, packed into `trader-face.js`.

## How to add a creature

1. Write the idea in one word. Draw it as a black shape on paper.
2. Copy the entry of the snowman in [land.js](../src/adventure/faded/simple/land.js) and give it a new name.
3. Two or three lumps of clay for the body. Look at it. Do not add anything before this shape is funny or pretty.
4. Place the eyes in `face`. Large, low and wide apart looks young. Small and close together looks mean.
5. Choose `gait` and `how` for the pose.
6. One or two extras: a hat, a leaf, a broom. Then stop.
7. Add it to the list in [simple/index.js](../src/adventure/faded/simple/index.js).
8. Look at it from the distance of a real fight, about eight metres. Then at the size of a stamp.

## Try it

1. In [kit.js](../src/adventure/faded/simple/kit.js) find `lob(o,w,k)` and change `-.34*w` to `-.9*w`. Every thrower now leans back like a pitcher.
2. In [plumage.js](../src/cast/plumage.js) change `mix(.16,-.95,up)` in `stroke` to `.16`. The wrist no longer folds. The birds turn into planks. Put it back and feel the difference.
3. In [giants.js](../src/scenery/giants.js) multiply the time in `animateGiant` by 6: `const t=time*6+id*8.311`. The giants become toys. Nothing else has changed but the speed.
4. Take the hopper example and give it a hat: a cone on a second spring.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Feet slide on the ground | Step length and speed do not fit | `reach = speed × time on the ground` |
| It looks like a balloon | Squash without getting wider | Scale width and depth by `1 / Math.sqrt(height)` |
| It pumps around its middle | The origin is in the centre of the body | Put the origin at the feet |
| Everything moves in step | All start at the same time | Add a different number to the time of each one |
| A whole flock disappears at the edge of the screen | three.js tests the shape at rest | `frustumCulled = false`, or a larger bounding sphere |
| Lighting on wings is wrong while they beat | Corners were moved, but not their normals | Turn the normal by the same angle in the shader |
| The attack feels unfair | The wind-up is too short or too small | At least 0.75 seconds, and move the whole body |
| The giant looks small | It moves too fast | Slow it down until it is almost boring, then add small known things |
| Nobody knows what it is | Too many ideas in one creature | Remove parts until it breaks, then put the last one back |

**Next:** [16. One picture taken apart](16-one-picture-taken-apart.md)
