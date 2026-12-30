# 21. Walking, flying and touch

Good movement is something nobody talks about. The player presses a key and is where they wanted to be. This chapter takes the walk, the jump, the flight and the landing apart, and shows how the same movement works with a keyboard and with two thumbs on glass.

![Flying over Skysea: islands with stone bridges below, waterfalls falling from floating rocks, white cloud all around](images/magic-fly.jpg)

**In short**

- There is no physics engine. The land is one function that gives the height at any place, and a list of circles that are in the way.
- A key does not set a speed. It sets a wish, and the speed moves toward the wish within about a tenth of a second.
- Long moves are cut into steps of 8.5 centimetres, so nobody runs through a thin post.
- Obstacles push you aside instead of stopping you. When you walk, the feet even look two paces ahead.
- In flight you go where you look. A calm band around level flight keeps the height.
- Landing is a promise: she comes down at a place where she can stand and walk away, never in water and never on a cliff.
- On a phone the stick appears where the thumb lands, and every finger has one job.

**Files**

| File | What it does |
| --- | --- |
| [stride.js](../src/cast/stride.js) | Walking, collision, jump, flight, landing |
| [mobile.js](../src/adventure/mobile.js) | Stick, buttons for thumbs, landscape |
| [route.js](../src/route.js) | `ground(x, z)`: the height of the land |
| [world.js](../src/world.js) | `block(x, z, r, height)`: puts a circle on the list |
| [explore.js](explorer/explore.js) | A small complete player: keys, mouse, touch, walking, flying |
| `src/main.js` | The same for the game, with guides, dodges and rides (in the game, not in this repository) |

## The land as numbers

![Lake Aster from above as a map: blue water, green and yellow ground, light paths, violet circles for trees and walls, red where it is too steep](images/magic-map.jpg)

This is all the movement code knows about Lake Aster. It never sees a tree, only this map:

- **Blue** is ground at or below 0.18 metres. That is water. You cannot walk there.
- **Red** is steeper than 1.5 metres up for each metre forward, about 56 degrees. You cannot walk there either.
- **Violet circles** are trunks, walls, mills and rocks. A wall is a row of small circles.
- **The white dot** is where you arrive. **The light lines** are the paths.

Everything in this chapter is a question to the function `ground(x, z)` or to that list. No question needs a triangle of the scene, and that is why it is fast and why it can be tested without a browser. [Chapter 4](04-ground-and-paths.md) explains the function.

An entry of the list is written by `block` in [world.js](../src/world.js):

<!-- code: src/world.js -->
```js
    obstacles.push({x,z,r:r+.32,top:base+height,over:base+(over??(r<1.5?7:14)),clear:over!==undefined})
```

| Field | Meaning |
| --- | --- |
| `x`, `z`, `r` | The circle. 32 centimetres are added for her body, so afterwards she can be treated as a single point |
| `top` | The height of its upper side. Above it you can stand on it |
| `over` | From this height on you can fly across it, even if it has no upper side to stand on |

Adding the size of the body to the obstacle and then moving a point is an old and very good trick. A circle against a circle becomes a point against a circle.

## From a key to a step

```mermaid
flowchart LR
  A[Keys or thumb] --> B[steer: direction]
  B --> C[footPace: how fast]
  C --> D[ease: speed follows the wish]
  D --> E[veer: a small turn if blocked]
  E --> F[stepBody: move and collide]
  F --> G[vertical: jump, fly, land]
  G --> H[Camera]
```

### steer: which way is forward?

Forward is where the camera looks, not where north is. Two lines turn the push of the keys by the angle of the view:

<!-- code: src/cast/stride.js -->
```js
export function steer(side,forward,yaw){
  const size=Math.hypot(side,forward),s=Math.sin(yaw),c=Math.cos(yaw)
  if(!size)return {dx:0,dz:0,push:0}
  return {dx:(side*c+forward*s)/size,dz:(side*s-forward*c)/size,push:Math.min(1,size)}
}
```

The division by `size` matters. W and D together give the direction (1, 1), which has a length of 1.41. Without the division everybody would run 41 % faster along the diagonal. `push` keeps how hard the stick was pressed.

Because the angle is read in every frame, you can turn the view while you run, and she runs a curve.

### footPace: three speeds

<!-- code: src/cast/stride.js -->
```js
// She jogs by default. A light touch of the stick walks. Shift, or the stick
// pushed all the way, sprints.
export const footPace=(push,running,thumb)=>!push?0:running?thumb?5.4:6.6:thumb&&push<.7?1.7:4.2
```

| Speed | Metres per second | When |
| --- | --- | --- |
| Walk | 1.7 | Thumb, pushed less than about half way |
| Jog | 4.2 | The normal one |
| Sprint, keyboard | 6.6 | Shift |
| Sprint, thumb | 5.4 | Stick pushed to the edge. A bit slower, because a thumb turns the view more slowly than a mouse |

A real person walks at 1.4. In a game that feels like wading through honey. The jog is three times as fast and still looks like a person.

### Speed follows the wish

If the speed jumps from 0 to 4.2 at once, movement feels like a cursor. If it grows slowly, it feels like a truck. The answer lies between, and it is one line. This is how the explorer does it:

<!-- code: guide/explorer/explore.js -->
```js
  const fast=k('ShiftLeft','ShiftRight'),pace=hero.flying?(fast?20:9):fast?6.6:4.2,ease=1-Math.exp(-dt*(hero.flying?4:13))
  drift.x+=(dx*pace-drift.x)*ease;drift.z+=(dz*pace-drift.z)*ease
```

`drift` is the real speed, `dx*pace` the wish. In each frame the speed covers a share of the distance to the wish. The share is `1-Math.exp(-dt*k)`, where `dt` is the length of the frame.

Why not simply 20 % per frame? Because then a screen with 144 frames per second would react almost five times as fast as one with 30. With the exponential the result is nearly the same everywhere. In the small example below, someone who starts to run is 1.84 metres away after half a second at 30 frames per second, 1.81 at 60 and 1.79 at 144.

The game uses more values, each for a reason:

| Situation | k | After 0.1 s you have | Feels like |
| --- | --- | --- | --- |
| Starting on foot | 13 | 73 % of the speed | One step to get going |
| Stopping on foot | 17 | 18 % left | You stop where you meant to |
| In a jump | 5 | 39 % of a change | You can correct, not turn around |
| Flying, keyboard | 4 | 33 % | Gliding |
| Flying, thumb | 5 | 39 % | A bit more direct |

Stopping is quicker than starting. Overshooting is what makes people angry, for example at the edge of a bridge.

One more thing in that line: `dt` is never larger than 0.1 seconds. If the browser sleeps for a minute, the next step is a small one and not a jump across the land.

### stepBody: many small steps

At 6.6 metres per second and 30 frames per second, one frame is a move of 22 centimetres. A thin post could be jumped over completely. So the move is cut:

<!-- code: src/cast/stride.js -->
```js
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.085))
```

Each short step does three things.

**1. Slide out of circles.** If the new place is inside a circle, it is pushed out along the shortest way:

<!-- code: src/cast/stride.js -->
```js
      const d=Math.hypot(u-o.x,v-o.z)
      if(d>=o.r||d<1e-7)continue
      const push=Math.min(o.r-d,Math.hypot(dx,dz)/steps)/d
      u+=(u-o.x)*push;v+=(v-o.z)*push
```

Walk against a trunk a little off its middle, and you glide around it. Nobody had to program the gliding. It is what remains when the forbidden part of the movement is taken away. The push is never longer than the step itself, so nobody is thrown across the meadow.

**2. Test the place.** Is it water? Is it too steep? Is it still inside something?

<!-- code: src/cast/stride.js -->
```js
      if(Math.abs(h-y)>Math.max(.038,1.5*Math.hypot(a-x,b-z))&&(!hero.flying||h>feet-.35))return false
```

`h` is the ground there, `y` the ground here. More than 1.5 metres up or down per metre is refused. The 3.8 centimetres allow small steps and edges of paving, which would otherwise count as a cliff for a very short step.

**3. If it fails, try one axis alone:**

<!-- code: src/cast/stride.js -->
```js
    if(!test(u,v)&&!test(u,z))test(x,v)
```

First both, then only x, then only z. So you slide along the edge of the water instead of sticking to it.

A detail with a large effect: the test for circles refuses a place only if it brings you *closer* to the middle. Whoever got inside something by accident can always walk out. Without that rule, one mistake anywhere in the game leaves a player stuck for good.

### veer: feet that look ahead

Sliding is good for trunks. A railing is a row of circles, though, and you would rattle along it like a stick along a fence. So on foot the game looks 1.7 metres ahead, about two paces. If that way is blocked, it tries small turns:

<!-- code: src/cast/stride.js -->
```js
const turns=[.17,.35,.52,.7,.87,1.05,1.22,1.4,1.57,1.75]
```

These are 10 to 100 degrees in steps of ten, to both sides. The smallest free one wins, and the pace drops a little with the angle, to no less than 45 %. If both sides are about equally far, she stops, because then you are walking straight at a wall, and that is probably what you want.

You feel this as kindness. Bridges have no corners that catch you, and nobody notices why. The explorer leaves this part out. Walk along a railing there and compare.

## The jump, the flight, the landing

### One key

Space does everything, one press after the other:

<!-- code: src/cast/stride.js -->
```js
  if(h.flying)h.landing=!h.landing
  else if(!h.air||h.support)Object.assign(h,{air:true,vy:7.9,fall:false,support:false,hopped:false})
  else if(!h.fall){h.flying=h.rising=true;h.landing=false;h.vy=Math.max(6.8,h.vy)}
```

On the ground it jumps. In the jump it starts to fly. In flight it asks for a landing, and once more calls the landing off. The first line of `if` that fits wins.

(The explorer uses Space for the jump and to rise, F to fly and to land.)

**The jump.** It starts at 7.9 metres per second upward, and gravity takes away 18 per second. That gives a height of `7.9² / (2 × 18)` = 1.7 metres and 0.9 seconds in the air. Real gravity is 9.8. With it you would float like on the moon, since people in games jump much higher than in life. Strong gravity makes a jump feel crisp.

### You fly where you look

<!-- code: src/cast/stride.js -->
```js
export function glide(pitch,firstPerson,thumb=false){
  const [low,high]=firstPerson?[-.2,.14]:thumb?[restPitch-.11,restPitch+.11]:[-.42,.06],k=thumb?1.35:1
  return pitch>high?Math.min(1,(pitch-high)*1.5*k):pitch<low?Math.max(-1,(pitch-low)*1.7*k):0
}
```

Look up and go forward, and you climb. Look down, and you sink. Between `low` and `high` is a calm band in which you keep your height. Without it you could not look at the land below without falling toward it.

The band depends on the camera. From behind her, you naturally look a little down, so the band lies lower, from −0.42 to 0.06. A thumb has a narrow band around a resting angle of −0.17, and the view returns to that angle by itself.

You can also rise and sink directly with keys or buttons. Good controls offer both: the elegant way and the obvious way.

### vertical: up and down

All vertical movement goes through one function. In flight, each situation gives a target speed, and the real speed follows it as it does on foot, with `k` = 7:

| Situation | Target, metres per second |
| --- | --- |
| Rise is held | 8 |
| Sink is held | −8, slower near the ground |
| Landing | −10, slower near the ground |
| Nothing held | What `glide` says |
| Less than 0.9 m above rising ground | Up, stronger the closer it is |

The soft touch comes from this line:

<!-- code: src/cast/stride.js -->
```js
    if(target<0)target=Math.max(target,settling&&!descend?-.95-room*1.55:-1.2-room*2.6)
```

`room` is the free height below her feet. With 5 metres of room a landing may fall at 8.7 metres per second. With half a metre it is 1.7. At the ground it is just under 1. She slows down exactly as much as needed, from any height, with no plan and no animation curve.

The last row of the table keeps you out of hills. When the ground comes up in front of you, you are lifted over it. In a peaceful game a crash is never interesting.

### Never into the water

You may fly over a lake or over the clouds of Skysea. What happens when you let go there?

When she crosses the edge, the last safe place is remembered in `returnTo`. Over the gap she can sink until her toes are 1.1 metres above the surface, and no farther. If she asks for a landing, she is carried back to the shore first and set down there.

### steady: a place to stand

Suppose you land on the side of a mountain. The feet are on the ground, everything is correct, and you are stuck on a ledge the size of a table. So before a landing the game asks whether a place is any good:

1. Eight points in a ring of 60 centimetres. None may be more than 45 centimetres higher or lower.
2. No obstacle there.
3. A **flood fill**: starting here, spread over squares of 80 centimetres to every neighbour that a step could reach. As soon as 20 squares are found, about 13 square metres, the place is good.

If it is not good, `refuge` searches in growing rings, up to 70 metres away, for the nearest place that is. Places higher up count as farther away, since she would have to climb. Then she glides there. The player only sees a pretty curve toward a meadow.

If three such tries fail, the place below has to do. A rule that can wait forever is a bug.

## Looking around

### Mouse

A mouse sends small steps, for example "4 to the right". The view turns by that number times a factor. Three details make it good:

- **Catch the pointer.** With `canvas.requestPointerLock()` the arrow disappears, and the mouse can move forever without hitting the edge of the screen. The browser only allows it after a click, and Esc always gives the mouse back. Where it is not allowed, let people drag.
- **Smooth a little, not much.** The game spreads each step over a few frames with `k` = 38 for a mouse and 26 for a thumb. That hides the steps. Much less and the view swims behind the hand.
- **Trim nonsense.** Some browsers now and then report one enormous step. The game ignores or shortens such steps.

The look up and down has limits: 1.29 and −1.32 radians, about 75 degrees. At 90 degrees, left and right would lose their meaning.

This is the whole look of the explorer:

<!-- code: guide/explorer/explore.js -->
```js
const look=(dx,dy,f)=>{hero.yaw+=dx*f;hero.pitch=Math.min(1.29,Math.max(-1.32,hero.pitch-dy*f))}
```

### Keys

Three rules that cost nothing:

- Read `event.code`, not `event.key`. `code` is the place of the key on the keyboard. So the four keys for walking lie in the same shape on a French keyboard, where the letters are different.
- Keep pressed keys in a set and ask the set in each frame. Do not move inside the key event. Events come at the speed of the keyboard, not of the picture.
- Empty the set when the window loses focus:

<!-- code: guide/explorer/explore.js -->
```js
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear())
```

Without the second half, somebody who switches windows while running comes back to a heroine who is still running, somewhere in a corner.

The arrow keys left and right turn the view at 1.4 radians per second. With them the whole land can be walked with one hand and without a mouse.

## Two thumbs

A phone has no keys, no mouse and two thumbs that cover part of the picture. [mobile.js](../src/adventure/mobile.js) gives each finger one job.

| Finger | Job |
| --- | --- |
| Left thumb | Walk and steer |
| Right thumb | Look |
| A tap by either | Buttons |

### The stick comes to the thumb

A stick painted at a fixed place forces you to look at it. Here it appears where the thumb lands, anywhere in the left half:

<!-- code: src/adventure/mobile.js -->
```js
    if(e.button!==0||!['touch','pen'].includes(e.pointerType)||e.clientX>=innerWidth/2)return false
    if(owner!==null)return true
    reset()
    takeOver()
    owner=e.pointerId
    cx=e.clientX;cy=e.clientY
```

`owner` is the most important word here. Every finger has a number, the `pointerId`. The stick remembers which finger began, and from then on it listens to that finger only. The thumb may slide into the right half, another finger may tap a button, and nothing gets mixed up.

### Four zones and a gap

<!-- code: src/adventure/mobile.js -->
```js
const deadZone=.12,walkLimit=.65,runStart=.8
```

- Up to 12 % of the radius nothing happens. A resting thumb trembles.
- From there to about half way she walks. After that she jogs.
- At 80 % she starts to run. She stops running only when the thumb comes back below 65 %:

<!-- code: src/adventure/mobile.js -->
```js
    stick.running=canRun&&fraction>=(stick.running?walkLimit:runStart)
```

One limit to begin and another to end: this is **hysteresis**, and you know it from [chapter 18](18-camera-and-composition.md#is-she-covered). With one single limit she would switch between running and jogging all the time, because no thumb holds still at 80 %.

### Buttons under a moving thumb

Browsers send a `click` only for the first finger. While the left thumb steers, a tap by the right one gives no click at all. Many web games have this bug: you cannot press anything while you walk. The cure is to react to `pointerdown` and `pointerup` of each finger, and to accept a tap if the finger moved less than 24 pixels.

A button that is held to aim or to rise can also turn the view. If the thumb slides more than a few pixels (7 for a skill, 9 for rising and sinking), the movement counts as looking around. You never have to lift the thumb to look.

### Flying with one thumb

In the air, the left thumb works like a rudder. Sideways turns the view, and only about a third of it is used to slide. The turn grows with the square of the push, so small corrections are fine and large ones are quick. When no thumb looks around, the view levels out by itself after a third of a second. One thumb is enough to fly across the land.

### Hold the phone sideways

A wide land needs a wide picture. On a phone held upright, the game shows a friendly page that asks to turn it. It also tries `screen.orientation.lock('landscape')`. Many browsers refuse, so the page stays the way that always works. Everything is let go at that moment, or she would keep running behind it.

## Comfort is part of the controls

Many people get dizzy from some kinds of movement on a screen, and you may not be one of them. So test with others. These things help, and none of them makes the game worse for anybody else.

| Setting or rule | What it does here |
| --- | --- |
| Look speed | A slider from 40 to 200 %. Hands and mice are different |
| Reduced motion (from the operating system) | No bobbing of the head, no trails, no bending of the picture. Wind and water stand still, and the follow camera has no delay |
| No turning by itself | The view turns only when you turn it. There are three exceptions: the view levels out by itself when you play with a thumb, a guide you have switched on, and a short look down while you land |
| Small head bob | 1.9 centimetres. You notice when it is missing, but not when it is there |
| No sudden change of the lens | The field of view on foot is fixed |
| Everything with keys | Walking, turning, jumping and flying need no mouse |
| Nothing punishes a fall | You are put back on the shore |

The bob follows the way, not the time: a sine of the metres walked. Stop, and it fades at once. A bob that follows the clock makes a standing person nod.

## Build it yourself

This is the core of the chapter in about 80 lines: hills, 60 trees, a figure that walks between them. Use the page from [chapter 10](10-water.md#build-a-small-lake-yourself) with `walk.js` as the script.

![The example: a violet capsule stands on a green hill among simple cone trees](images/magic-walk.jpg)

All blocks go into one file, one after the other. First the land. The circles already contain room for the body.

<!-- code: example -->
```js
import * as T from 'three'

// ---- The land: one function for the height, one list of circles. ----
export const ground = (x, z) => 1.6 * Math.sin(x * .13) * Math.cos(z * .11) + .5 * Math.sin(x * .31 + z * .23)
export const circles = []
let seed = 7
const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
while (circles.length < 60) {
  const x = random() * 60 - 30, z = random() * 60 - 30
  if (Math.hypot(x, z) > 4) circles.push({x, z, r: .45 + .35})     // the trunk and room for her body
}
```

The direction, as you know it:

<!-- code: example -->
```js
// ---- Which way do the keys lead, seen from the camera? ----
export function steer(side, ahead, yaw) {
  const size = Math.hypot(side, ahead)
  if (!size) return {dx: 0, dz: 0}
  const s = Math.sin(yaw), c = Math.cos(yaw)
  return {dx: (side * c + ahead * s) / size, dz: (side * s - ahead * c) / size}
}
```

One move in short steps. This is `stepBody` without flight, edges and second tries:

<!-- code: example -->
```js
// ---- One move, cut into short steps so nothing is ever jumped over. ----
export function step(body, dx, dz) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .1))
  for (let i = 0; i < steps; i++) {
    let x = body.x + dx / steps, z = body.z + dz / steps
    for (const o of circles) {                       // inside a circle? out along the shortest way
      const ox = x - o.x, oz = z - o.z, d = Math.hypot(ox, oz)
      if (d < o.r && d > 1e-6) { x = o.x + ox / d * o.r; z = o.z + oz / d * o.r }
    }
    // Too steep? Then this short step is not made.
    const rise = Math.abs(ground(x, z) - ground(body.x, body.z)), run = Math.hypot(x - body.x, z - body.z)
    if (rise > Math.max(.04, run * 1.5)) return
    body.x = x; body.z = z
  }
}
```

One frame. The wish becomes speed, speed becomes a place, and the feet follow the ground:

<!-- code: example -->
```js
// ---- One frame: the wish becomes speed, speed becomes a place. ----
export function walk(body, wish, dt) {
  const pace = body.runs ? 6.6 : 4.2
  const sharp = wish.dx || wish.dz ? 13 : 17          // a step to get going, a shorter one to stop
  const k = 1 - Math.exp(-dt * sharp)                 // the same feel at 30 and at 144 frames a second
  body.vx += (wish.dx * pace - body.vx) * k
  body.vz += (wish.dz * pace - body.vz) * k
  step(body, body.vx * dt, body.vz * dt)
  body.y = ground(body.x, body.z)                     // the feet follow the ground
}
```

And a stage to see it:

<!-- code: example -->
```js
// ---- A small stage. W A S D, Shift runs, drag to look. ----
if (typeof document !== 'undefined') {
  const renderer = new T.WebGLRenderer({antialias: true}), scene = new T.Scene()
  document.body.style.margin = 0; document.body.append(renderer.domElement)
  scene.background = new T.Color(0xbfe0f5); scene.fog = new T.Fog(0xbfe0f5, 20, 60)
  scene.add(new T.HemisphereLight(0xffffff, 0x7a8f60, 2.2), new T.DirectionalLight(0xfff0d0, 2))
  const land = new T.PlaneGeometry(80, 80, 160, 160).rotateX(-Math.PI / 2), p = land.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)))
  land.computeVertexNormals()
  scene.add(new T.Mesh(land, new T.MeshLambertMaterial({color: 0x86b35e})))
  const trunk = new T.MeshLambertMaterial({color: 0x8a5a3c}), crown = new T.MeshLambertMaterial({color: 0x3f8a52})
  for (const o of circles) {
    const wood = new T.Mesh(new T.CylinderGeometry(.35, .45, 2, 10), trunk), leaf = new T.Mesh(new T.ConeGeometry(1.4, 3, 10), crown)
    wood.position.set(o.x, ground(o.x, o.z) + .9, o.z); leaf.position.set(o.x, ground(o.x, o.z) + 3.1, o.z)
    scene.add(wood, leaf)
  }
  const doll = new T.Mesh(new T.CapsuleGeometry(.32, .9, 6, 16).translate(0, .77, 0), new T.MeshLambertMaterial({color: 0xb050c8}))
  scene.add(doll)
  const camera = new T.PerspectiveCamera(58, 1, .1, 100), keys = new Set()
  const body = {x: 0, y: 0, z: 0, vx: 0, vz: 0, runs: false}
  let yaw = 0, pitch = -.25, before = 0
  addEventListener('keydown', e => keys.add(e.code)); addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('blur', () => keys.clear())        // or she runs on for ever after Alt and Tab
  addEventListener('pointermove', e => { if (e.buttons) { yaw += e.movementX * .0026; pitch = Math.min(.3, Math.max(-1.1, pitch - e.movementY * .0026)) } })
  const down = code => keys.has(code) ? 1 : 0
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.1, (now - before) / 1000); before = now   // never more than a tenth of a second
    body.runs = !!down('ShiftLeft')
    walk(body, steer(down('KeyD') - down('KeyA'), down('KeyW') - down('KeyS'), yaw), dt)
    doll.position.set(body.x, body.y, body.z)
    const flat = Math.cos(pitch) * 5
    camera.position.set(body.x - Math.sin(yaw) * flat, body.y + 1.7 - Math.sin(pitch) * 5, body.z + Math.cos(yaw) * flat)
    camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + .4)
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  })
}
```

Because the four functions do not know anything about the page, you can test them with Node.js. Let a figure run in 24 directions for eight seconds, at 30, 60 and 144 frames per second, and check in every frame that it is outside all circles. In this example the deepest it ever gets into a trunk is zero.

Good next steps: add `veer`, then a jump with `vy` and gravity, then water with a lowest height.

## Numbers to start with

| What | Value | If you change it |
| --- | --- | --- |
| Jog / sprint | 4.2 / 6.6 m/s | Lands feel smaller when it is faster |
| Start / stop | k 13 / 17 | Below 8 it feels like ice |
| Jump | 7.9 m/s up, gravity 18 | Keep `v² / 2g` for the height |
| Step for collision | 8.5 cm | Must be smaller than your thinnest obstacle |
| Steepest slope | 1.5 | 1 is 45 degrees and feels strict |
| Room for the body | 32 cm | Too much and doors close |
| Flight | 8, 14 fast | The explorer uses 9 and 20 |
| Look | 0.0014 to 0.0026 per pixel, 0.0042 for a finger | Offer a slider |

## Try it

1. **Ice.** In [explore.js](explorer/explore.js) change `(hero.flying?4:13)` to `(hero.flying?4:2)`. Reload, walk, let go.
2. **The moon.** In [stride.js](../src/cast/stride.js) change `h.vy-=18*dt` to `h.vy-=4*dt`. Press Space.
3. **A mountain goat.** In `stepBody`, change `1.5*Math.hypot(a-x,b-z)` to `9*Math.hypot(a-x,b-z)`. Now you can walk up cliffs. Look for places where the art was never meant to be seen from.
4. **Fall like a stone.** In `vertical`, change `-.95-room*1.55` to `-10`. Fly up with F and Space, then press F to land. Notice how much the soft end did.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Diagonal running is faster | The direction was not divided by its length | Normalise it |
| Movement feels different on another screen | A fixed share per frame | `1-Math.exp(-dt*k)` |
| You run through thin things when the game is slow | One large step per frame | Many short steps |
| You stick to walls | A blocked move is thrown away as a whole | Push out of the circle, or try one axis alone |
| You get stuck inside something | Every place inside is refused | Refuse only what goes deeper |
| The feet hang in the air or sink in | The mesh of the ground and the height function differ | Use one function for both, or a finer mesh |
| She keeps running after a change of window | The key was let go somewhere else | Empty the keys on `blur` |
| A button does nothing while walking on a phone | No click for the second finger | Use pointer events and remember the owner |
| The stick jumps when a second finger comes | Both fingers feed the same stick | Listen to one `pointerId` only |
| The page scrolls or zooms while playing | The browser reacts to the touch as well | `touch-action: none` on the canvas |

**Next:** [22. Characters](22-characters.md)
