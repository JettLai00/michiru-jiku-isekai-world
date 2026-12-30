# 18. Camera and composition

You can have the best water and the best trees in the world and still make a dull picture, if the camera stands in the wrong place. This chapter is about where to stand, what to see first, and how a camera follows someone without getting in the way. It is the cheapest chapter of the whole guide: nothing in it costs a single frame.

![Fifteen first views: each shows one large landmark, something close to the camera, and a way that leads into the picture](images/magic-arrivals.jpg)

**In short**

- Every land has one hero: one thing you would name if you had to describe the place in three words.
- A good view has three layers: something near, something in the middle, something far. Haze keeps them apart.
- The first picture of a land is built, not found. The ground is lowered, trees are placed by hand and the camera is tilted for it.
- A film shot is a small piece of data: seconds, lens, a path for the camera and a path for what it looks at.
- The follow camera never turns by itself. It comes in fast, goes out slowly, and moves in when something covers the player.
- On a tall phone the lens opens wider, so that the landmark still fits.

**Files**

| File | What it does |
| --- | --- |
| [drone.js](../src/cast/drone.js) | The film camera: flies shots that are written as data |
| `shots` in [src/scenes/*.js](../src/scenes/castle.js) | The camera flights of each land |
| [orbit.js](../src/cast/orbit.js) | The camera behind the player, with trees, hills and ceilings |
| [sight.js](../src/cast/sight.js) | Finds out whether something covers her |
| [world.js](../src/world.js) | The view from her eyes, and the lens for each screen shape |
| [frost-data.js](../src/realms/frost-data.js), [nest-data.js](../src/realms/nest-data.js) | Two lands whose ground was shaped for the first view |
| [src/scenes/check.js](../src/scenes/check.js) | Flies every shot without a screen and checks it |

## What makes a view

Look at the first view of the Hollow Castle and name what you see, from near to far.

![The Hollow Castle: two banners on poles at the sides, a wet stone bridge with burning braziers, and the keep with its round window under a violet sky](images/look-castle.jpg)

| Part | Here | What it does |
| --- | --- | --- |
| **Frame** | Two banners, left and right | Holds the eye inside the picture |
| **Foreground** | Wet stones, candles | Gives scale. You feel where your feet are |
| **Leading line** | The bridge and two rows of fire | Takes your eye to the door |
| **Hero** | The keep with its round window | The reason to walk on |
| **Light behind the hero** | The moon and the pale sky | Cuts the outline out |
| **Far layer** | Grey towers in the haze | Says that the world goes on |

You can use this table as a checklist for your own scene. If one row is empty, that is usually what is missing.

### One hero

Two landmarks of the same size fight each other, and the eye does not know where to rest. Every land here has exactly one: a castle, a sun behind rings, a glowing tree, a viaduct, a white dragon, a pagoda. All other things are smaller, darker or paler.

A hero needs a **silhouette**, the shape you see if you paint it black. The castle of Lake Aster is a triangle with one tip. The World Tree is a wide flat crown. The viaduct is a long curve. If the outline could belong to anything, more detail does not help.

### Near, middle, far

A flat photograph can feel deep because of three signs. Near things hide far things. Far things are smaller. And far things are paler, because air is not quite clear. The third sign is haze, and it is the one beginners forget. [Chapter 5](05-light-and-shadow.md) shows how to set it.

Put something close to the camera. A branch, a post, a few flowers. Without it a view looks like a model on a table, because your eye has nothing of known size to compare.

### A way in

Look at the fifteen pictures at the top once more and follow the paths. A stone path, a bridge, a river of lanterns, a curve of arches. A line that begins at your feet and ends at the hero is an invitation. It is also useful, because the player knows where to go without an arrow on the screen.

### Light behind the hero

Where is the brightest spot of the picture? It should be next to the hero, not in an empty corner. The castle stands before the moon, the rings of Sunreach stand around the sun, the lamps of the archive burn at the end of the path. A dark shape before a bright one, or a bright shape before a dark one. Never the same brightness for both.

## The first picture of a land

You arrive in each land at the same place, x 0 and z 72, and look toward negative z. That sounds boring. It is a gift, because it means that one picture per land can be composed with full care, like a painting. Everybody sees it.

Three tools shape it.

**1. The angle of the head.** The game tilts the first look a little up or down for each land. The later lands keep the number in their data file under `startPitch`:

| Land | Tilt | Why |
| --- | --- | --- |
| Cobalt Line | −0.32 | You stand high on a cape and look down on the viaduct |
| Lanternwick | −0.16 | A hill above the town |
| Skysea | −0.02 | Level. The horizon is the theme |
| Starwatch | 0.18 | Two thirds of the picture are sky |
| Hollow Castle | 0.21 | The keep should tower over you |

The unit is radians. 0.1 is about 6 degrees. A look upward makes a thing mighty, a look downward makes the land wide.

The explorer starts every land with the same small tilt, so your first picture there differs a little. Move the mouse and you will find the right one.

**2. The ground.** If a hill is in the way, change the hill. In the Aurorafall Fjord the snow in front of the arrival rolls away, so that you see the palace and its reflection:

<!-- code: src/realms/frost-data.js -->
```js
    // The central snow shelf rolls away just beyond the two lamps,
    // preserving a sightline to the mirror of the palace below.
    y-=4.28*ease((70.1-z)/6.31)*ease((9.2-abs(x))/5.1)
```

This lowers the ground by up to 4.28 metres, only in a strip about nine metres to each side, and only beyond the lamps. `ease` makes the edges soft. In the Dragonfall Caldera a shelf was cut into the rock for the same reason:

<!-- code: src/realms/nest-data.js -->
```js
  // A shallow viewing shelf at the trailhead keeps the following camera
  // above the rock while framing the elder's face and the nearby hatchlings.
  if(z>72)h-=(h-raw(x,72))*.69*(1-ramp(5.8,18,hypot(x,z-72)))
```

This one thinks of the camera behind the player, too. That camera stands farther back than the player and would otherwise be inside the hill.

**3. Things placed by hand.** Most trees are scattered by chance. In the first view chance is not good enough. There the banners, the garland of lanterns and the first trees stand exactly where the frame needs them.

![Lanternwick from the hill: lanterns and small flags hang across the top, red trees at both sides, a stone path leads down to the clock tower](images/magic-path.jpg)

Lanternwick uses the full set. The garland closes the picture at the top, the trees close it at the sides, the path starts at your feet, and the clock tower stands at its end in front of the brightest part of the sky.

## The lens

The **field of view**, or fov, says how wide the camera sees, in degrees from the bottom to the top of the picture. A small number is like a telescope: far things look large and close together. A large number shows a lot, and everything looks small and far apart.

| Use | fov | Why |
| --- | --- | --- |
| Walking, seen from her eyes | 58 | Calm, close to what people expect |
| On a ride | 63 and more | Wider, so speed can be felt |
| Film shots | Mostly 46 to 56 | Longer lenses make landmarks large |

### Tall screens

The number counts from bottom to top. On a phone held upright the picture is narrow, so with the same fov you would see only a slice of the land. The lens has to open.

![The fjord on a tall phone screen: the whole palace and both waterfalls still fit, with much ice in front and much sky above](images/magic-tall.jpg)

<!-- code: src/world.js -->
```js
    const walking=58+Math.max(0,1.16-camera.aspect)*21
```

`camera.aspect` is width divided by height. A laptop has about 1.78, so nothing is added. A phone at 0.56 gets 13 degrees more. The lands from the Cobalt Line on, the rooms and the road go further. They ask how much of the *width* must be visible, and calculate the fov from that:

<!-- code: src/world.js -->
```js
    const fov=scenery?Math.min(105,Math.max(hero.ride?.deck?64:58,walking,Math.atan(.56/camera.aspect)*360/Math.PI)):
```

`Math.atan(.56/aspect)*360/Math.PI` is the angle at which a certain width always fits. On that phone it gives about 90 degrees. That is a lot, and straight lines near the edge begin to stretch, but the palace is in the picture. The film camera does the same with softer numbers.

## Film shots as data

Each land has a few camera flights. In the explorer, press **T**. In the game they play behind the title and when a chapter needs them.

Nobody moved a camera by hand for them. A shot is an object with a few points:

<!-- code: src/scenes/castle.js -->
```js
export const shots=[
  // Arrival. Rise from the burning gorge and find the causeway and the keep.
  {seconds:7.5,fov:50,camera:[[25,5.2,91],[19.5,9.5,79],[9.5,15.5,69],[1.2,15.2,57]],look:[[2,8,54],[0,14,24],[0,22,-6],[0,27,-13]]},
```

![The beginning of the shot: the camera is low beside the bridge, over glowing lava](images/magic-shot-1.jpg)

![The middle: the camera has risen along the bridge, and the keep comes into view](images/magic-shot-2.jpg)

![The end: the camera stands above the bridge, and the keep fills the picture under the moon](images/magic-shot-3.jpg)

Read the comment above the points: *rise, and find*. A good shot has a verb. It hides something at the start and shows it at the end. A shot that only turns around a castle has nothing to tell.

| Field | Meaning |
| --- | --- |
| `seconds` | Length. The check allows 4 to 16. Most are 7.5 to 11 |
| `fov` | The lens |
| `camera` | Points in space for the camera, or an offset from the rider |
| `look` | Points the camera looks at. They move, too |
| `rider` | A path for the heroine, if she flies through the shot |

Heights are absolute, not above the ground. `look` as a path of its own is the most useful idea here. The camera moves along one curve while its eye moves along another. That is what a real operator does.

### Two kinds

**A camera on rails.** `camera` is a list of points. This is for places.

**A camera beside a rider.** `rider` is the path, and `camera` says where the camera flies in relation to her:

<!-- code: src/scenes/castle.js -->
```js
  {seconds:9,fov:54,rider:[[0,11.6,78],[-1.2,12.6,58],[1.2,13.6,38],[.4,15.2,20],[0,15.6,6]],camera:{side:3.1,up:1.1,back:3.6,swing:-5.4},look:'rider'},
```

She flies down the bridge. The camera starts 3.1 metres to her right, 1.1 above and 3.6 behind, and `swing` slides it 5.4 metres over to her left during the shot. In the explorer the rider is invisible, because the explorer goes without the characters, but the camera moves the same way.

## How the film camera flies

[drone.js](../src/cast/drone.js) is under a hundred lines. Four of its ideas are worth copying.

**A curve through the points.** The points become a smooth curve that passes through all of them:

<!-- code: src/cast/drone.js -->
```js
const track=points=>points.length>1?new T.CatmullRomCurve3(points.map(V),false,'centripetal'):null
```

The word `centripetal` chooses the kind of curve. The normal kind can make small loops when two points are close together. This one does not.

**A soft start and a soft end.** A camera that starts at full speed feels like a machine.

<!-- code: src/cast/drone.js -->
```js
const ease=t=>t*t*t*(t*(t*6-15)+10)
```

<!-- code: src/cast/drone.js -->
```js
    const shot=reel[index],t=age/shot.seconds,e=ease(t)*.5+t*.5
```

`ease` begins and ends with no speed at all. Used alone it would stand still for too long at both ends, so it is mixed half and half with steady movement.

**Never into a hill.** Before the camera is placed, its height is compared with the ground around it:

<!-- code: src/cast/drone.js -->
```js
    let floor=ground(p.x,p.z)
    for(let r=2;r<=34;r+=4)for(let i=0;i<8;i++){
      const a=i*PI/4+r
      floor=max(floor,ground(p.x+r*cos(a),p.z+r*sin(a))-r*1.15)
    }
    p.y=max(p.y,floor+gap);return p
```

It looks at eight places on each of nine rings, up to 34 metres away. High ground far away counts less, because `r*1.15` is taken off. So a cliff ahead lifts the camera early and gently, not at the last moment. The camera keeps 1.25 metres, the rider 1.1.

**A dip instead of a cut.** The function gives back a number from 0 to 1. It is 0 at the start and end of a shot and 1 after 0.45 seconds. The page uses it to darken the picture, so that two shots are joined by a short breath.

## Write your own shot

Let us make one for Lake Aster: walk down the path, go through a stone arch, and find the castle behind it.

![First moment: a windmill and a stone arch stand on a meadow, only the foot of the castle shows at the top](images/magic-own-1.jpg)

![Second moment: the camera is inside the arch. Two blue banners and the arch frame the castle](images/magic-own-2.jpg)

![Third moment: the arch is behind. The castle stands free over the lake, a tree in the lower left corner](images/magic-own-3.jpg)

![Last moment: the camera has come out over the slope and rests on the castle](images/magic-own-4.jpg)

**Step 1. Say it in one sentence.** "Down the path, through the arch, and there is the castle." It has a beginning, something in the way, and a reward.

**Step 2. Find the places.** Walk there in the explorer. Open the console of the browser and read where you are:

<!-- code: example -->
```js
const at = explorer.world.camera.position
console.log([at.x, at.y, at.z].map(n => +n.toFixed(1)))
```

**Step 3. Write few points.** Three to five are enough. Every extra point is a chance for a wobble. Leave about the same distance between them, or the camera will hurry and then crawl.

<!-- code: example -->
```js
const throughTheArch = {
  seconds: 9, fov: 50,
  camera: [[-6.5, 31.5, 56], [-10.2, 25, 47], [-12, 23.4, 40], [-11, 22.4, 32], [-9, 20.6, 20]],
  look: [[-12, 23.6, 40], [-13, 22.1, 32], [-24, 24, -20], [-40, 26, -90], [-52, 28, -150]]
}
```

The first camera point is 1.7 metres above the ground, at eye height. In the arch it is 2.4 metres up. After it the ground falls away faster than the camera, until it flies 11 metres above the slope and the meadow opens. The first `look` point is the arch. After that the eye runs ahead to the castle, about 250 metres beyond.

**Step 4. Fly it.** Put the object as the first entry of `shots` in [src/scenes/aster.js](../src/scenes/aster.js), reload `?land=aster` and press **T**.

**Step 5. Check the numbers.**

```sh
node src/scenes/check.js
```

The check flies every shot of every land in steps of a thirtieth of a second. The camera must stay at least 1.2 metres above the ground and must not move more than 2.4 metres from one step to the next. This shot stays 1.25 metres above the ground at its lowest, and its highest speed is about 6 metres per second, a fast run. That is calm. If you want speed, fly close to something. Two metres above water, 10 metres per second feel fast. High in the air 50 feel slow.

What went wrong on the first try? After the arch, the camera flew straight past the windmill, and one of its sails filled half the picture. The two last points were moved to the right. You only find such things by looking, and that is the next section.

## Judge a view with pictures

You get used to your own scene within minutes, and then you no longer see it. These tests help.

**Make it small.** Shrink the picture to the size of a thumb, in grey. If you can still tell what it is, the composition works.

![The first view of Lake Aster in 120 coarse grey dots from side to side: castle, moon, floating rock and the dark tree at the right are still clear](images/magic-squint.jpg)

Here you see at once that the dark tree is the strongest shape, and that the castle holds its place only because the sky around it is bright and empty.

Paste this into the console of the explorer. It shows the current picture small, grey and coarse in the corner:

<!-- code: example -->
```js
requestAnimationFrame(() => {              // right after the explorer has drawn its picture
  let picture = document.getElementById('view'), w = picture.width, h = picture.height
  while (w > 120) {                        // half the size again and again, so nothing is lost
    const half = document.createElement('canvas')
    half.width = w = Math.round(w / 2); half.height = h = Math.round(h / 2)
    const pen = half.getContext('2d')
    pen.filter = 'grayscale(1)'
    pen.drawImage(picture, 0, 0, w, h)
    picture = half
  }
  picture.style.cssText = 'position:fixed;left:10px;bottom:10px;width:480px;z-index:9;image-rendering:pixelated'
  document.body.append(picture)
})
```

**Turn it around.** Mirror the picture. Your eye has to read it anew, and what is out of balance jumps at you.

**Take the same picture each time.** The pictures of this guide are taken by a small script that drives a browser. Each has an entry with the land, the place, the direction and the time. After each change the same picture is taken again and laid next to the old one. Without that, you compare a new picture with a memory, and memory is polite.

**Judge on the real screen shapes.** Wide, square and tall. A frame that is perfect on a laptop can cut the tip off the castle on a phone.

**Ask one question at a time.** Is there one hero? Can I see near, middle and far? Where does my eye go first, and is that right? Is the hero lighter or darker than what is behind it?

If you work with an AI that writes the code, give it these pictures. "Make it prettier" leads nowhere. "The tree on the right covers the bridge, and the castle is as dark as the hill behind it" leads to a fix. See [chapter 29](29-making-it-with-ai.md).

## The camera behind her

In the game you can see the heroine from behind. A camera that follows a person has one difficulty after another: trees, hills, ceilings, walls. Start with the simple version:

<!-- code: example -->
```js
// Behind her, on a line that starts above her shoulders.
function follow(camera, body, yaw, pitch, ground, length = 4.7) {
  const height = 1.72, flat = Math.cos(pitch) * length
  const x = body.x - Math.sin(yaw) * flat
  const z = body.z + Math.cos(yaw) * flat
  let y = body.y + height - Math.sin(pitch) * length
  y = Math.max(y, ground(x, z) + 0.4)          // never inside a hill
  camera.position.set(x, y, z)
  camera.rotation.set(pitch, -yaw, 0, 'YXZ')   // looks along the line
}
```

Imagine a stick from a point above her shoulders to the camera. You turn the stick with the mouse, and the camera always looks along it. That works on an open meadow. [orbit.js](../src/cast/orbit.js) adds what the rest of the world needs.

**It never turns by itself.** This is written at the top of the file as a promise:

<!-- code: src/cast/orbit.js -->
```js
// The follow camera. It hangs on a line behind a point just above her
// shoulders, always looks along that line and never turns by itself, so a move
// of the mouse is a move of the picture and nothing else.
```

Cameras that swing behind you on their own feel clever for a minute and make people ill after ten.

**In fast, out slowly.** When a tree comes between, the stick gets shorter at once. When the tree is gone, it grows back gently:

<!-- code: src/cast/orbit.js -->
```js
    // In at once, out slowly: walking past a row of trees must not pump.
    boom=cut||!dt?clear:boom+(clear-boom)*(1-exp(-dt*(clear<boom?15:3.2)))
```

`1-exp(-dt*k)` is the most useful line in this chapter. It moves a value toward its goal, and it does so equally fast at 30 and at 144 frames per second. A large `k` is quick, a small one is lazy. Here going in is almost five times as fast as going out. If both were fast, a walk along a row of trees would pump the picture in and out.

**Hills lift the camera.** Eight points along the stick are compared with the ground. If one is too low, the stick gets shorter first, and from a certain length on, the camera rises. It then looks a little farther down, just enough to keep her in the picture.

**Her chest must be visible.** Six points between the camera and her chest are compared with the ground, so that the edge of a hill never hides her.

**Ceilings.** In the throne hall, 32 points along the stick are compared with the roof.

**Thin things may pass.** Very thin posts do not move the camera. A post that passes the lens for a moment is calmer than a camera that jumps for it.

### Is she covered?

The game keeps a list of circles on the ground (see [chapter 21](21-walking-flying-and-touch.md)), so it knows where a trunk stands. It does not know its branches, or how a rock leans. So [sight.js](../src/cast/sight.js) does the most honest thing: it looks. It draws the short way from the camera toward her into a tiny picture of 24 × 14 dots and counts how many dots are covered.

<!-- code: src/cast/sight.js -->
```js
// Covered, and free again. Between the two it stays as it was.
export const full=(all,middle)=>all>.4||middle>.6,free=(all,middle)=>all<.3&&middle<.45
```

- `all` is the covered share of the whole picture, `middle` the share where she stands.
- More than 40 % of the picture or 60 % of the middle means covered. It counts as free again only below 30 % and 45 %. The gap between the two pairs is called **hysteresis**. Without it the camera would flicker between two states when the value is close to the limit.
- It looks only when the camera hangs closer than 2.2 metres, at most every 0.12 seconds, and seldom while nothing moves. It draws only 72 % of the way, so that she does not cover herself.
- One covered look is not enough. Two in a row are needed, five while she moves, because a tree she runs past is no problem.

When she really is covered, the camera comes out in front of the wall. If there is less than about a metre of room, it looks from her eyes instead.

At 60 pictures per second you have 16 milliseconds for each, and waiting for the graphics card to hand a picture back can cost more than that. So the answer is awaited without stopping the game. It arrives a few frames later, and nobody notices.

## Numbers to start with

| What | Value here | If larger | If smaller |
| --- | --- | --- | --- |
| Eye height | 1.72 m | You feel like a giant | You feel like a child |
| Stick behind the player | 4.7 m | More land, less person | More person, less land |
| fov on foot | 58° | Faster, wider, small landmark | Calm, narrow |
| Camera in / out | 15 / 3.2 | Nervous | Slow, cuts through trees |
| Shot length | 7.5 to 10 s | People look away | They cannot read the place |
| Points in a shot | 3 to 5 | Wobble | A straight line |

## Try it

1. **A telescope.** In [castle.js](../src/scenes/castle.js), first shot, change `fov:50` to `fov:25`, and then to `fov:90`. Reload `?land=castle`, press **T**. The path is the same. At 25 the castle is a wall in front of you, at 90 a toy.
2. **Fill the valley.** In [frost-data.js](../src/realms/frost-data.js) change `y-=4.28*` to `y-=0*`. Open `?land=frost`. The snow now hides the near half of the ice, and with it much of the reflection. That is how much one lowered hill gives to the first picture.
3. **A machine.** In [drone.js](../src/cast/drone.js) change `e=ease(t)*.5+t*.5` to `e=t`. Watch the starts and ends of the shots.
4. **Your own shot.** Write one for the land you like best, with one sentence first. Run the check.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Pretty things everywhere, and the picture is still weak | No hero, or two | Make one thing larger and lighter, the others paler |
| The world looks like a model on a table | No foreground, no haze | One near thing at the edge, more haze |
| The landmark disappears into the hill behind it | Same brightness | Put sky, light or haze behind it |
| The first view is fine on a laptop and empty on a phone | The fov counts from bottom to top | Open the lens on narrow screens |
| The camera pumps near trees | In and out at the same speed | In fast, out slowly |
| The camera shakes at one spot | One limit for both directions | Two limits with a gap |
| The camera feels different on a fast screen | A fixed step per frame | `1-exp(-dt*k)` |
| A film shot feels like a security camera | It only turns | Give it a verb: rise, pass, find |
| The shot is smooth but jerks once | Two points close together, others far apart | Even distances, centripetal curve |

**Next:** [19. The fourteen lands](19-the-fourteen-lands.md)
