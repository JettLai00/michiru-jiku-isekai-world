# 28. Test and release

How do you know that a world is right when nobody can walk through all of it by hand? This chapter shows how Ardora is checked by small scripts that run without a browser, how pictures are used as tests, and how a new version reaches the players calmly and can be taken back.

![The Dragon Palace in Blue Deep from above: turquoise roofs, white terraces, a round court and a bridge with lanterns](images/build-palace.jpg)

**In short**

- The land is code, so a script can build it, walk every path, push at every wall and fly every camera path. No screen is needed.
- A check is a plain JavaScript file with `assert`. No test framework.
- Good checks ask what a player would notice: am I stuck, am I in the wall, do I fall, does the camera go under the ground?
- What only an eye can judge is judged with pictures from fixed places.
- You can put your own world on ISEKAI ZERO in six steps, or let your AI do it through the ISEKAI ZERO MCP.
- A version goes from draft to preview to live. The one before stays ready.
- Saves have a version number, and a save that cannot be read is never overwritten.

**Files**

| File | What it proves |
| --- | --- |
| [src/scenes/check.js](../src/scenes/check.js) | Art layers stay in their budget, off the paths, and all camera flights are smooth |
| [src/cast/check-scenery.js](../src/cast/check-scenery.js) | The detail layers of all lands have sound geometry on laptop and phone |
| [src/scenes/check-palace.js](../src/scenes/check-palace.js) | Every way in the Dragon Palace is open, every wall holds |
| [src/scenes/check-throne.js](../src/scenes/check-throne.js) | The same for the throne hall, and the camera never leaves the room |
| [src/scenes/check-train.js](../src/scenes/check-train.js) | Every gap between the wagons can be jumped, nobody falls on foot |
| [src/scenes/check-rocks.js](../src/scenes/check-rocks.js) | The rocks of the caldera are solid where you see them, and nothing is walled in |
| [src/adventure/check-light.js](../src/adventure/check-light.js) | Every spell plays to its end and leaves nothing behind |

## The idea: play the game without the picture

three.js can build a scene without a graphics card. Geometry, positions, matrices, rays and curves are only numbers. Only `WebGLRenderer` needs a real canvas. So this works in Node, in a terminal:

```sh
node src/scenes/check-palace.js
```

```text
The Dragon Palace: every way is open, 1064 solids hold, 3094 landings and 102 walks home end well.
```

In 13 seconds the script built the palace, walked its ways, pushed against its walls, flew over it and came down at 3,094 places. A person would need days, and would do it once. The script does it after every change.

![A plan of the palace: thick white lines are walks along the halls, thin lines run from the round court to where a push ended, many circles form the walls](images/build-check-palace.jpg)

This plan was drawn from the same functions the check uses. Each circle is one solid from `block(x,z,r)`. The thick lines are walks that must arrive. The thin ones are pushes from the middle of the round court. They must end at a railing or a wall, or on the sand at the far end of the bridge. The picture shows 60 directions from one place, the check tries 180 directions from three.

Two things make this possible:

1. **The rules of the world are plain functions.** `ground(x,z)` and `stepBody(...)` know nothing about pictures. The game and the check call the very same code. A check with its own copy of the walking rules would only test itself.
2. **Builders take what they need as a parameter.** A check hands in a small imitation of the `world` object with a `block` function that counts.

## Run them

```sh
node src/scenes/check.js
node src/cast/check-scenery.js
node src/scenes/check-palace.js
node src/scenes/check-throne.js
node src/scenes/check-train.js
node src/scenes/check-rocks.js
node src/adventure/check-light.js
```

| Check | Time on the computer used here | Last line |
| --- | --- | --- |
| check | 2 s | 17115 drone frames stay clear of the ground … |
| check-scenery | 3 s | … 168 desktop/mobile landings and 616 mesh batches. |
| check-palace | 13 s | … 3094 landings and 102 walks home end well. |
| check-throne | 13 s | … 153072 views stay under the ceiling … |
| check-train | under 1 s | The train: 10 wagons, every gap can be jumped … |
| check-rocks | 5 s | PASS 999 circles hold 96.8% of the stone, 22975 m2 are open |
| check-light | 2 s | Every spell, reaction and small effect plays through and clears away … |

> The shape of the blue dragon on the palace roof is a model and not part of this repository. [src/scenes/check.js](../src/scenes/check.js) says so when it runs, and counts the budget of Blue Deep without him.

A check that is content prints one line and ends. One that is not throws an error, and the process ends with a code other than 0. Every tool understands that.

The game has about 70 checks. One small script starts them all at the same time, because they share nothing. Here is a runner you can use:

<!-- code: example -->
```js
import { spawn } from 'node:child_process'

const checks = process.argv.slice(2)

const run = file => new Promise(done => {
  // A check that hangs fails after two minutes.
  const child = spawn(process.execPath, [file], { timeout: 120000 })
  let text = ''
  child.stdout.on('data', data => { text += data })
  child.stderr.on('data', data => { text += data })
  child.on('close', code => done({ file, ok: code === 0, text }))
})

const results = await Promise.all(checks.map(run))
for (const { file, ok, text } of results) {
  console.log((ok ? 'ok    ' : 'FAIL  ') + file)
  if (!ok) console.log(text)
}
process.exit(results.every(result => result.ok) ? 0 : 1)
```

Save it as `run-checks.mjs` and call `node run-checks.mjs src/scenes/check-*.js`. Command Prompt on Windows does not understand the star: write the file names out there.

## The contract

A check needs something to hold on to. For the art layers this is a short contract that everybody who writes one reads first:

| Rule | Checked by |
| --- | --- |
| At most 260,000 triangles in 26 meshes on a laptop, 80,000 in 16 on a phone | `check.js` |
| Every mesh has a name | `check.js` |
| Nothing solid on a path or a landing: `trail(x,z)` must be larger than the radius plus 28 cm | `check.js`, through its own `block` |
| Camera flights last 4 to 16 seconds, stay above the ground and do not jump | `check.js` |
| No number is broken | `check.js`, `check-scenery.js` |
| Randomness comes from `random(seed)`, never from `Math.random()` | by reading |
| No image, mesh or texture files | by reading |
| Canvas textures only if `document` exists | the checks run in Node, so a mistake shows at once |
| Things are seated in the slope, nothing flickers, nothing floats | by looking |

Notice the last column. Write down for each rule how it is checked, even if the answer is "by looking". Then you know what you do not know.

## What each check proves, and how

### Numbers are sound

The most common mistake in code-made geometry is `NaN`, "not a number". One division by zero, and a mesh vanishes, or its bounding sphere breaks and it flickers in and out. You do not get an error message for it. So everything is counted through:

<!-- code: src/cast/check-scenery.js -->
```js
      for(const [id,a] of Object.entries(g.attributes)){
        assert.equal(a.count,vertices,tag+' '+id+' length')
        assert(finite(a.array),tag+' invalid '+id+' in '+o.name)
      }
      if(g.index)assert(g.index.array.every(i=>i<vertices),tag+' bad triangle in '+o.name)
```

Four things: each corner has a colour, a normal and so on. All of them are real numbers. No triangle points to a corner that does not exist. And the message says which land, which device and which mesh. **The message is half of a check.** "Assertion failed" costs you ten minutes, "Crown Vale (mobile) invalid normal in hawthorns" costs you one.

### Nothing stands on the path

The imitation of `world` gets a `block` that complains:

<!-- code: src/cast/check-scenery.js -->
```js
    const world={scene,clock,ground,trail,mobile,party,block(x,z,r){
      assert(trail(x,z)>r+.28,tag+' obstructed trail at '+x+', '+z)
      for(const {x:u,z:v} of locations)assert(Math.hypot(x-u,z-v)>r+.28,tag+' obstructed landing')
    }}
```

No builder had to be changed for this. It calls `block` as always, and this time somebody listens.

### Every camera flight is flown

[check.js](../src/scenes/check.js) starts the real drone for each flight of each land and lets it fly at 30 pictures a second:

<!-- code: src/scenes/check.js -->
```js
      assert(finite([...p,...camera.quaternion]),tag+' camera')
      assert(p.y>=ground(p.x,p.z)+1.2,tag+' camera under ground')
      if(f)assert(p.distanceTo(last)<2.4,tag+' camera jumps '+p.distanceTo(last).toFixed(1)+' m at '+(f/30).toFixed(1)+' s')
```

2.4 metres in a thirtieth of a second are 72 metres a second. A flight never needs that. Something that fast is a wrong number in a point of the path. 17,115 pictures are looked at this way in two seconds, and none of them is drawn.

It does not see everything. That a tree stands between the camera and the castle is found by looking.

### Walks that must arrive

This is the heart of the palace check, shortened:

<!-- code: src/scenes/check-palace.js -->
```js
function walk(name,x,z,stops){
  const h=body(x,z)
  for(const [X,b] of stops){
    const a=X+X0
    for(let n=0;Math.hypot(a-h.x,b-h.z)>.25;n++){
      assert(n<1500,`${name}: stuck on the way to ${X}, ${b} at ${(h.x-X0).toFixed(1)}, ${h.z.toFixed(1)}`)
      const l=Math.hypot(a-h.x,b-h.z);stepBody(h,(a-h.x)/l*.07,(b-h.z)/l*.07,ground,obstacles,.18)
    }
  }
}
```

- `body` is a person reduced to four numbers: place, height above the ground, flying or not.
- Each step is 7 cm. That is a jog of 4.2 metres a second at 60 pictures a second.
- After 1,500 steps, 105 metres, it gives up and says where it is stuck.
- The ways are written down as corner points: over the bridge on the left, in the middle and on the right, through the side arches, around the halls.

### Pushes that must stop

The opposite question: can I get in where I should not? Stand somewhere, walk stubbornly in one direction, and see where you end:

<!-- code: src/scenes/check-palace.js -->
```js
for(const z of [-87.5,-115,-120.3])for(let k=0;k<360;k+=2){
  const a=k*Math.PI/180,h=body(0,z);for(let i=0;i<700;i++)stepBody(h,Math.cos(a)*.07,Math.sin(a)*.07,ground,obstacles,.18)
  assert(ground(h.x,h.z)>=7.6||h.z>-56,'walked off the edge at '+h.x.toFixed(1)+', '+h.z.toFixed(1))
}
```

540 pushes of 49 metres. Whoever ends lower than 7.6 metres has fallen off the stone. The exception `h.z>-56` is the bridge, where that is right.

Players do exactly this. They lean into a corner and slide along until there is a gap. A row of circles has gaps if they are too far apart. A push at an angle finds them.

The throne hall does it at five heights, because somebody who flies may pass over a low wall: 6,360 pushes.

### Landings, and what lies under the feet

From the air you can come down anywhere, also in a roof. So the script lets somebody land at every point of a grid. The throne hall then asks a second question: is there something to be seen where she stands? It sends a ray down at the visible stones. If a circle stops her in the air but no stone is there, she "lands on thin air", and the check fails.

This compares **what you see with what you feel**. Those are two different things in every game: the mesh and the solids. Most strange moments come from a difference between them.

### Rocks are solid where you see them

[check-rocks.js](../src/scenes/check-rocks.js) does this for the caldera with its hundreds of rocks. It cuts the visible stone at heights of 1 and 1.5 metres, between her waist and her shoulders, and measures for each cut how far it lies outside the circles that stop her:

<!-- code: src/scenes/check-rocks.js -->
```js
  assert(all>50000);assert(out/all<.045&&far/all<.03,'stone stands out of its circle: '+(out/all*100).toFixed(1)+'%, far '+(far/all*100).toFixed(1)+'%')
```

A circle can never fit a jagged rock exactly. So the rule is not "zero", it is "less than 4.5 percent". And before it, `all>50000` makes sure that the check has looked at something at all. If the mesh is ever renamed or empty, 0 of 0 would otherwise pass.

Then it fills the land like water, on a grid of 40 cm, from the start. Every place of the story must get wet. Then it goes to the lava from 720 directions and asks whether one can also get away again. Being shut in is worse than being stopped.

### The camera stays in the room

In a hall, the camera follows behind her and must never pass through the ceiling, stand inside a pillar or jump. The throne check places it 153,072 times and turns slowly around at the most difficult places. "The lens never moves more than 0.24 m a frame."

### Jumps

The train check runs to the edge of every wagon in two ways: without a jump, where the edge must hold her back, and with two jumps, which must bring her to the next wagon. If somebody makes a gap wider because it looks better, this check says when it has become too wide.

### Spells clean up

Effects live in lists of fixed length. [check-light.js](../src/adventure/check-light.js) plays each of them, then the worst moment a fight can bring, with a crowd of creatures and one slow frame in nine, on laptop and phone, with and without reduced motion. It asks:

- Does a spell hit exactly once, and on its beat?
- Is a number broken?
- Was a list full, so that something was lost?
- Is everything gone a moment later?

The last one is the question that finds the most, in any game. What was not cleaned up is not seen at first. It is heard after twenty minutes, as a fan.

## Write your own

Start with one sentence that a player would say: "I can walk through that wall." Turn it around: "Nobody can walk through that wall." Then do it, many times:

<!-- code: example -->
```js
import assert from 'node:assert/strict'

// The world, reduced to a function and a list.
const ground = (x, z) => 0.4 * Math.sin(x * 0.2)
const walls = []
for (let x = -10; x <= 10; x += 0.8) {
  if (Math.abs(x) > 1.4) walls.push({ x, z: 0, r: 0.6 })
}

// One small step. It is refused when it would end inside a wall.
function step(body, dx, dz) {
  const x = body.x + dx
  const z = body.z + dz
  if (walls.some(wall => Math.hypot(x - wall.x, z - wall.z) < wall.r)) return
  if (Math.abs(ground(x, z) - ground(body.x, body.z)) > 0.1) return
  body.x = x
  body.z = z
}

// 1. A walk that must arrive: through the gap in the wall.
const walker = { x: 0, z: 6 }
for (let n = 0; walker.z > -6; n++) {
  assert(n < 500, 'stuck at ' + walker.x.toFixed(1) + ', ' + walker.z.toFixed(1))
  step(walker, 0, -0.07)
}

// 2. Pushes that must stop: at the wall, everywhere beside the gap.
let pushes = 0
for (let x = -9; x <= 9; x += 0.1) {
  if (Math.abs(x) < 1.7) continue
  const body = { x, z: 4 }
  for (let n = 0; n < 200; n++) step(body, 0, -0.07)
  assert(body.z > 0, 'through the wall at ' + x.toFixed(1))
  pushes++
}

// 3. Did the check do anything at all?
assert(pushes > 100, 'too few pushes: ' + pushes)
console.log('The garden wall: the gap is open and ' + pushes + ' pushes stop.')
```

It prints `The garden wall: the gap is open and 147 pushes stop.` Now change `x += 0.8` in the first loop to `x += 1.6`. The circles no longer touch, and it says `through the wall at -9.0`.

For a land of this repository the frame is always the same. Save the file in the top folder, next to `package.json`:

<!-- code: example -->
```js
import assert from 'node:assert/strict'
import * as T from 'three'
import './src/realms/install.js'
import { setRegion, ground, trail, locations, sites } from './src/route.js'
import { scenes } from './src/scenes/index.js'
import { stepBody } from './src/cast/stride.js'

const id = 10
setRegion(id)

// A small imitation of the world object. It only collects.
const solids = []
const world = {
  scene: new T.Scene(), clock: { value: 0 }, sun: new T.DirectionalLight(),
  ground, trail, sites, mobile: false, real: true, party: null,
  look: { ...scenes[id].look },
  block(x, z, r, height = Infinity) {
    solids.push({ x, z, r: r + 0.32, top: ground(x, z) + height, over: Infinity })
  }
}
scenes[id].enrich(world)

// From the start of the land, 21 metres straight ahead.
const start = locations[5]
const body = { x: start.x, z: start.z, alt: 0, flying: false }
for (let n = 0; n < 300; n++) stepBody(body, 0, -0.07, ground, solids, 0.18)
assert(start.z - body.z > 5, 'she does not get away from the start')
console.log('ok, ' + solids.length + ' solids')
```

### Rules for a good check

1. **Use the real code.** Import `ground` and `stepBody`. Never write them again.
2. **Break it on purpose once.** Move a wall, run the check, see it fail. A check that has never failed may be asleep.
3. **Say where.** Land, place, number.
4. **Make sure it looked.** Count and assert that the count is large.
5. **Same result each time.** Seeded randomness, a clock you set yourself. A check that sometimes fails is soon ignored.
6. **When a player finds a mistake, first write the check that shows it,** then mend it. It never comes back unseen.
7. **Do not test how it is built.** "There are 14 meshes" breaks with every improvement. "At most 26" does not.

## Checks beyond the world

The game around the world is checked in the same way. These files are not in this repository, but the ideas carry over:

| What | How it is checked without a browser |
| --- | --- |
| Shaders are all asked for before the first picture | The real three.js runs on an imitation of a graphics card that counts what it must translate |
| Saves survive a lost connection, two devices, a full store | An imitation of the save service that fails, answers late or refuses |
| Buttons and touch | Imitations of touch events, two thumbs at once |
| Every thing you can touch has an answer | A script searches the source for all button texts and compares them with the list of answers |
| All quests can be finished | Each one is played: taken, collected, brought back |
| Other players | A test server on the same computer and a few hundred pretended travellers |

The fourth one is worth copying. **The source itself can be read by a check.** The checker of this guide does the same: it compares each quoted line with the file it comes from.

## Pictures as tests

Numbers do not know whether something is beautiful. For that, a small script drives a browser, opens a land, puts the camera at a fixed place, waits until all shaders are ready and saves the picture. All pictures in this guide were made like this. Each is a line of data:

```json
{"build-palace":{"land":"deep","cam":[88,62,-66],"look":[44,8,-108],"fov":50,"off":["fog"]}}
```

What makes such a picture useful:

- **The clock is set, not read.** The script draws at second 20, always. Clouds, waves and birds are at the same place each time, so two pictures can be compared.
- **The resolution is held.** `world.pin=true` switches the adaptive size off.
- **It draws some frames before the picture,** here 50, so that grass is laid and everything has settled.
- **It collects errors of the page.** A shader that does not compile often shows as a missing thing, not as a crash. The script prints `PAGE ERRORS` first.
- **It prints draw calls and triangles** next to the name. A look at the picture and one at the costs belong together.

The picture before a change and the one after, side by side, from the same place: that is the best review of a visual change there is. Do it for the phone too. And look at the picture in full size. In a small one everything looks good.

What pictures do not show: how it feels to walk, whether it stutters, whether a thumb reaches the button. For that you must play, best on a real phone. The figures for phones in this guide come from an imitation on a computer, not from a phone in a hand.

## The build

For the explorer:

```sh
node guide/explorer/serve.mjs --build
```

writes one page and one script into `guide/explorer/dist`. You can put this folder on any web server, or open its page directly.

The build of the game does more, and three of its steps are good habits:

- **It stops when something is missing or mistyped.** A wrong word in a setting must not become a wrong version that goes out.
- **It can build only a part of the game.** One number says how many chapters of the story the version tells. The films, voices and models of later ones are left out of the package.
- **It keeps the licences** of three.js, fonts and all other foreign work in the package.

**Test the built game, not only the source.** Making code small can break it in rare cases, and files can be missing in the package. Some checks therefore open the finished package and look at each file.

## Put your world on ISEKAI ZERO

The game of this guide is an app on [ISEKAI ZERO](https://www.isekaizero.ai). An app there is a small website with an address of its own, such as `your-world.isekaizero.app`. It can let players sign in and keep their progress, and inside the phone app of ISEKAI ZERO it can have the whole screen. A world made with this guide fits as it is, because it is only a page and a script.

> **Apps are experimental and in closed alpha** (30 December 2026). You have to [apply](https://www.isekaizero.ai/apps/alpha) and be approved before you can make one. Rules, limits and calls can still change, an app can be taken offline, and the data it keeps can be lost. The official pages at the end of this part are always right, even where this page has grown old.

### From this repository to a live app

**1. Build your world into a folder.** For the land of [chapter 3](03-make-your-first-land.md):

```sh
node guide/examples/serve.mjs --build my-app/frontend
```

The folder now holds `index.html` and `main.bundle.js`, with three.js already inside. Put the licences next to them:

```sh
cp LICENSE my-app/frontend/LICENSE.txt
cp node_modules/three/LICENSE my-app/frontend/THREE-LICENSE.txt
```

On Windows, in Command Prompt:

```bat
copy LICENSE my-app\frontend\LICENSE.txt
copy node_modules\three\LICENSE my-app\frontend\THREE-LICENSE.txt
```

**2. Add the button that every app needs.** It opens the player's own ISEKAI ZERO menu. Without it the app cannot go live. Put this into `my-app/frontend/index.html`, before `</body>`:

<!-- code: example -->
```html
<button id="account" hidden
  style="position: fixed; top: max(16px, env(safe-area-inset-top)); right: max(16px, env(safe-area-inset-right))">ISEKAI ZERO</button>
<script>
  // window.isekai is there by itself on ISEKAI ZERO, and missing on your own computer.
  if (window.isekai) {
    const account = document.getElementById('account')
    account.hidden = false
    account.onclick = () => isekai.player.menu()
  }
</script>
```

The `env(...)` parts keep the button clear of the camera of a phone. A new build writes `index.html` again, without your button. So after the first time, upload only `main.bundle.js`.

**3. Create the app.** On ISEKAI ZERO open the **Create** tab and choose **Apps**. Pick a name, a subdomain and **Blank**.

**4. Upload.** On a computer, right click in the **Frontend** section, choose **Upload files** and take the files that lie in `my-app/frontend`, not the folder around them. A blank app already has an `index.html`. When you are asked, replace it with yours.

**5. Look at it.** Press **Preview**. Only you can see it.

**6. Go live.** Run the **App check**, read what it says, then press **Go live**. The check is an automatic read of your code, not an approval. If it finds something that could harm a visitor, mend it first. After any change to a file the check has to run again.

### Or let your AI do it: the ISEKAI ZERO MCP

You do not have to press all these buttons yourself. ISEKAI ZERO has an **MCP server**: a door through which an AI tool can work on your account. The AI then writes the game, puts it into your app and gives you a link to look at it. The game of this guide is built and put online that way.

**Connect it once.** In Claude Code:

```sh
claude mcp add --transport http isekai-zero https://mcp.isekaizero.ai/api/mcp
```

Then type `/mcp` in Claude Code and sign in. There is no key to copy.

| Tool | Where to put the address `https://mcp.isekaizero.ai/api/mcp` |
| --- | --- |
| Claude on the web and on the desktop | Settings, Connectors, Add custom connector |
| ChatGPT | Settings, Connectors, Create, with developer mode on |
| Others, such as Cursor | The [MCP page of your account](https://www.isekaizero.ai/account/mcp) tells how |

When you sign in, you see what the AI may do. To build games it must be allowed to read your apps and to create and change them.

**What it can do there**

- create an app, write and change its files, and upload a finished build from your computer
- switch on the server, the database and the storage, and look for faults in the logs
- make pictures, music, voices and videos for the game. These cost Mana or Arcane from your balance, so let it tell you the price first
- run the App check, and give you a preview link

To upload a build from your computer, the AI needs to reach your files, as Claude Code does.

**What you can say to it.** Open this repository in Claude Code and try:

1. *"Read chapter 3 and chapter 28 of the guide. Build a land of my own with me: a harbour at night, with a lighthouse and fog."*
2. *"Show me pictures of it from three places. What looks weak?"*
3. *"Create an app for it on ISEKAI ZERO, add the menu button, upload the build and give me the preview link."*
4. *"Run the App check and tell me in simple words what it found."*
5. When you have looked at it and like it: *"Make it live."*

Every file the AI changes goes into a draft. Players see nothing of it until you say that it should go live, so keep that word for yourself. Only the settings of the app, such as its name, change at once. [Chapter 29](29-making-it-with-ai.md) tells how to work with an AI so that the result is good.

ISEKAI ZERO also has an assistant of its own in the app editor, for those who do not use an AI tool.

### What is different there

| On ISEKAI ZERO | What it means for your world |
| --- | --- |
| Libraries load only from your own files or from `cdnjs.cloudflare.com`. Fonts also load from Google Fonts | Build three.js into your script as above. The small examples of this guide that load it from `jsdelivr` or `unpkg` stay black there |
| A page reaches its own files and its own server code, no other server | No outside counters, no outside databases. Player saves work at once. Server and database are off in a blank app, and you switch them on when you need them |
| Pictures, sound and video from other sites do not load | Put them into the app. The lands of this guide need none |
| Links open only to a short list of sites | A link to GitHub, for example, is blocked |
| In the settings of your app you choose how players leave it in the phone app: **Top bar**, which is there from the start, or **Full screen** | With Full screen, put a button into your menu that calls `isekai.app.exit()`. Without it the app cannot go live |
| In the same settings you choose the **screen direction** | A world like this one is best **Sideways**. The phone app then turns the screen by itself |
| Up to 30 versions are kept, drafts included | A new one pushes out the oldest, but never the live one |

Two rules are easy to forget.

- **Build a land of your own.** The licence lets you use the code, but ISEKAI ZERO does not allow copies of existing games, and a new name does not change that. So learn from the 14 lands, take their water, grass and light, and build another place with your own name and heroes. The explorer is for looking and learning, not for uploading.
- **Know your code.** You answer for everything in your app, also for what an AI or somebody else wrote. The build makes the script small and hard to read, so keep the readable source. ISEKAI ZERO may ask for it.

### The official pages

| Page | What for |
| --- | --- |
| [Apply for Apps](https://www.isekaizero.ai/apps/alpha) | The way in, as long as it is a closed alpha |
| [Connect your AI](https://www.isekaizero.ai/account/mcp) | The address of the MCP server and the steps for each tool. You have to be signed in |
| [Guide and SDK reference](https://www.isekaizero.ai/apps/sdk) | Every step, every call, every limit |
| [Apps Content Policy](https://docs.isekaizero.ai/books/creators-guides/page/apps-content-policy) | What an app may and may not do. Read it before you start |

[Chapter 27](27-saves-friends-and-ai-people.md) shows how this game uses saves, rooms and AI people there.

## Going live

The part above gets a first version online. This part is about every version after it. The steps are the same on most hosts:

```mermaid
flowchart LR
  A[Change on a branch] --> B[Checks and pictures]
  B --> C[Join the main code]
  C --> D[Build and check the build]
  D --> E[Upload as a draft]
  E --> F[Security check of the platform]
  F --> G[Preview: try what changed]
  G --> H[A person says yes]
  H --> I[Live]
  I --> J[Try it live, read the logs]
```

| Word | Meaning |
| --- | --- |
| Draft | A complete version that only you can see. Uploading never changes what players see |
| Preview | A private link that opens the draft. Its test saves are apart from those of real players |
| Staging | A second address for longer tests, with the same test saves as the preview |
| Live | What everybody gets |

### The checklist

**Before**

- [ ] The change is in the main code, and the build was made from exactly that code
- [ ] All checks pass on the build
- [ ] Pictures of every place that changed, laptop and phone
- [ ] A few short lines for the players about what is new, with the coming version number
- [ ] An old save was opened with the new version
- [ ] If the server changed: does the page that is live now still work with the new server?

**The draft**

- [ ] Upload only files that changed, and compare the rest by checksum. This finds a file you forgot
- [ ] Write a note at the version: what is in it
- [ ] Let the platform check it, and read every concern word for word
- [ ] Open the preview. Try what changed. Then try one thing that did not: start, walk, travel, save, reload

**Live**

- [ ] A person decides. Not a script and not an AI, and not because it was allowed last time
- [ ] Open the live address yourself, with a fresh visit and with an old save
- [ ] Read the logs of the first minutes
- [ ] Write down which version is live and what it holds

### How to go back

Sooner or later a version goes out that should not have. Then you do not want to repair, you want to go back, now.

- On ISEKAI ZERO earlier versions are kept, and any of them can be made live again. The platform keeps the newest 30. A new one pushes out the oldest, so look which one that is.
- Going back is only easy when the older version can still read the newest saves and talk to the newest server. So **add, do not change**: a new field in a save is fine, a renamed one is not. A table on the server gets a new column, the old one stays for a while.
- Something that may have to be closed quickly gets a switch of its own. The shop of the game has one: one word closes it, and everything else goes on.
- Small versions go back easily. A version with one change also tells you at once what was wrong.

## Saves that survive updates

A save is a promise. The player's journey must open in every later version. The rules from `src/diary.js` (in the game, not in this repository), written as a small example:

<!-- code: example -->
```js
const KEY = 'garden.journey.v1'

const fresh = () => ({ version: 1, region: 0, items: [], settings: {} })

// Turns what was stored into something the game can use.
export function decode(raw) {
  if (raw === null) return fresh()
  const good = raw.version === 1 && Number.isInteger(raw.region) &&
    Array.isArray(raw.items) && raw.settings && typeof raw.settings === 'object'
  // Never go on with an empty journey here. The next save would destroy the old one.
  if (!good) throw new Error('This journey cannot be read')
  // Fields that came later get a value. Fields we do not know are kept.
  return { ...fresh(), ...raw }
}

export async function save(store, state, lastSeen) {
  // Only write if nobody else has written since we last looked.
  const accepted = await store.set(KEY, state, { ifSame: lastSeen })
  if (!accepted) throw new Error('Another device has a newer journey')
  return state
}
```

1. **A number for the form.** `version` is in the data. A version in the name of the key as well (`.v1`) lets you begin anew without deleting anything: the old journey stays where it is.
2. **Unreadable is not empty.** The worst mistake is to take a save you cannot read for a new player. Then the next automatic save writes "nothing" over a hundred hours. Stop and say so.
3. **New fields have a default, unknown fields are kept.** The second half matters when you go back to an older version: it must not throw away what the newer one wrote.
4. **Two devices.** Write only if the stored save is still the one you know. If not, ask the player. [Chapter 27](27-saves-friends-and-ai-people.md) has the whole story.
5. **Places change too.** Where somebody stood last month there may be a rock today. When a journey opens, the game looks whether she stands inside a solid or on a steep face, and if so puts her at the nearest good place.

## Tell the players

Somebody has your game open in a tab since yesterday. They still play yesterday's version. A page does not notice by itself that there is a new one.

The game solves this with a tiny file:

1. The list of news is a normal source file: version number and one to five short lines, the newest first. The build also writes it as `news.json` next to the page.
2. The open page asks for this file about every four minutes, and when somebody comes back to the tab. A little chance in the waiting time keeps a thousand pages from asking in the same second. While the tab is hidden it does not ask.
3. If there is a higher number than its own, Jiku brings a letter, at a calm moment, never in a fight. It says what is new.
4. **Refresh now** saves first and then loads the page anew. **Later** is always allowed.

<!-- code: example -->
```js
const MY_VERSION = 12

async function lookForNews(tell) {
  if (document.hidden) return
  try {
    // no-cache: ask whether it changed, load it only if it did.
    const answer = await fetch('./news.json', { cache: 'no-cache' })
    if (!answer.ok) return
    const list = await answer.json()
    const newer = list.filter(entry => entry.version > MY_VERSION)
    if (newer.length) tell(newer)
  } catch {
    // No connection. It asks again later.
  }
}

function plan(tell) {
  const wait = 240000 * (0.85 + Math.random() * 0.3)
  setTimeout(async () => {
    await lookForNews(tell)
    plan(tell)
  }, wait)
}
```

Write the lines for players, not for programmers. "Hold Z to fly down" is news. "Refactored the input layer" is not. A check in the game holds them to it: at most five lines, at most 110 letters each, with a full stop or an exclamation mark at the end.

## Lessons

- **Merge first, then build.** A build from a branch that is not joined yet will be missing something of the main code.
- **A check that fails by chance is a mistake too.** In one fight with random moves, one run in about forty fails. It is known and written down, but it still costs time at every release.
- **Write down the state.** Which version is live, what is finished but not live, what was never tried on a real phone. In three weeks you will not remember, and an AI that helps you starts each day without a memory.
- **Say what you did not test.** "Not tried on a phone" is a useful sentence. "Should work" is not.
- **Do not build doors for testing into the real game.** A word in the address that opens a later chapter is found by players. Test with your own server, a preview, or the console of a local build.

## Try it

1. **Make a camera flight wrong.** In [src/scenes/aster.js](../src/scenes/aster.js) change the last flight from `seconds:9` to `seconds:3`. Run `node src/scenes/check.js`. It says `Lake Aster shot 3 length`. Now restore it, change the point `[19,34,38]` to `[19,34,-900]` and run it again.
2. **Widen a gap.** In [src/train-ground.js](../src/train-ground.js) change the last number of the first `add('coach',12.6,ROOF,1.55,1.5)` to `9` and run `node src/scenes/check-train.js`. It says `no way from wagon 0 with two jumps`.
3. **Move a wall.** In [src/palace-ground.js](../src/palace-ground.js) change `upper:{half:23.6` to `upper:{half:25.6` and run `node src/scenes/check-palace.js`. The first number in the message says how high above the floor she lands. The two after "above" are metres to the side of the middle and metres along the palace. On the plan above, -128 is in the middle of the great hall on the right.
4. **Move a pillar.** In [src/throne-ground.js](../src/throne-ground.js) change the `-8` in `pillars` to `-12` and run `node src/scenes/check-throne.js`. It still passes. Stone, solids and check use the same measures, so nothing is torn apart. That is the goal.

Put each number back afterwards.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| `document is not defined` in a check | A builder paints a canvas texture | Guard it: `typeof document==='undefined'` returns `null` |
| All checks pass, the game is broken | They test the source, the mistake is in the build or in the picture | Check the build, and look at pictures |
| A check passes although the wall is gone | It looked at nothing: wrong name, empty list | Count, and assert that the count is large |
| It fails today and passes tomorrow | `Math.random()` or the real clock | A seed, and a clock you set |
| Players report something that is long mended | Their page is still open since last week | Tell them about new versions |
| After an update some players begin from nothing | An unreadable save was treated as empty | Stop at a save you cannot read |
| Going back makes it worse | The older version does not understand the new saves | Add fields, never rename. Try it before you need it |

**Next:** [29. Making a game like this with AI](29-making-it-with-ai.md)
