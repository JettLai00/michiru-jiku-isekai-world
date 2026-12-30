# 17. Spells and effects

A spell is only light that nobody can touch. Still it should feel as if it had weight, and it must tell the player what is happening. This chapter shows how seven spells, their warnings and their small sparks are made from six draw calls, and why most of the work is timing.

![A great spell strikes the castle court: a pillar of light, a dome of fire and a bright ring on the ground, while the castle behind is dark](images/magic-sun-5.jpg)

**In short**

- A good effect has five beats: gather, throw, hit, bloom, fade. The beats matter more than the drawing.
- Each spell has a body of its own: a bolt, a crescent, a wheel, a crystal, a constellation, a tide, a sun. You can tell them apart as black shapes.
- Everything is worked out from one number, the age of the effect. A pause or a slow frame can never break it.
- All light goes through six lists. Each list is one draw call, whether it holds one spark or five hundred.
- Light is eaten away along a glowing edge. It is never faded as one flat sheet.
- A warning on the ground is made with more care than the attack, because fairness depends on it.

**Files**

| File | What it does |
| --- | --- |
| [magic.js](../src/adventure/magic.js) | Starts effects, runs them, draws warnings, the lamp, the trail of a flight |
| [light/ink.js](../src/adventure/light/ink.js) | The colour pots, the noise picture, shared shader tools, the instanced list |
| [light/casts.js](../src/adventure/light/casts.js) | The seven spells |
| [light/strokes.js](../src/adventure/light/strokes.js) | Everything long and thin: beams, blades, trails, low curtains |
| [light/motes.js](../src/adventure/light/motes.js) | Small pictures: sparks, drops, glows, signs, rings, smoke |
| [light/solids.js](../src/adventure/light/solids.js) | Crystals and petals of fire |
| [light/shells.js](../src/adventure/light/shells.js) | Hollow bodies: dome, wave, pillar, whirl |
| [light/washes.js](../src/adventure/light/washes.js) | Light painted on the real ground |
| [light/acts.js](../src/adventure/light/acts.js) | What two signs do together, the dodge, gifts |
| [light/touches.js](../src/adventure/light/touches.js) | The answer of a thing the player touches |
| [glow.js](../src/real/glow.js) | The state the spells share with the final picture |
| [lens.js](../src/real/lens.js) | Lays the light over the finished land |
| [check-light.js](../src/adventure/check-light.js) | Plays every effect without a screen and looks for mistakes |

The effects follow the guidance of the MIT licensed [threejs-aaa-vfx-builder](https://github.com/majidmanzarpour/threejs-game-skills) skill by Majid Manzarpour: five beats of timing, a different body for each spell, soft contact by depth, and one shared pass for shockwaves. The code was written for Ardora. `THIRD-PARTY-NOTICES.md` holds the full note.

## The five beats

Think of someone throwing a snowball. The arm goes back, the arm goes forward, the ball bursts, snow flies, snow settles. Take away the first part and you only see a white spot appear. An effect without a beginning looks like a mistake on the screen.

| Beat | What the eye learns | What to draw |
| --- | --- | --- |
| Gather | Something is coming, and from where | Light drawn inward, a sign, the land gets darker |
| Throw | Where it goes | One clear shape moving fast, slow at first |
| Hit | Now | The brightest moment. Very short |
| Bloom | How strong it was | Shapes running outward, fast and then slower |
| Fade | It is over | Pieces burn away, embers rise, the ground cools |

The source says the same thing in its own words:

<!-- code: src/adventure/light/casts.js -->
```js
// Every spell keeps the same five beats. Light gathers, it shows where it will
// land, it holds its breath, it strikes, and it cools. Each has a body of its
// own: a bolt, a crescent, a whirl, a crystal, a constellation, a tide, a sun.
```

Notice the extra word there: it **holds its breath**. Before the greatest spell strikes, everything draws together into one small point, and only then does it fall. That short moment makes the hit feel much stronger and costs nothing.

### One spell in slow motion

https://github.com/user-attachments/assets/f622450a-fb85-4f59-b4c4-8530bbba8cbd

This is the sun spell with its parts one by one. To play it live, open <http://localhost:4173/?film=sun>. The explosion can stand still in the air because the whole spell is worked out from its age, and the film simply holds that number: [show-sun.js](explorer/show-sun.js).

### One spell in six pictures

This is the sun spell, cast in front of the Hollow Castle. The time below each picture is the age of the effect.

![0.35 seconds: a small sun forms in the air, and a circle begins to write itself on the ground](images/magic-sun-1.jpg)

**0.35 s, gather.** A small sun is born between 0.04 and 0.6 seconds. Threads of daylight are wound into it. The circle on the ground starts at 0.1 and is complete at 0.85. The land is already getting darker.

![0.8 seconds: the sun has its full size and the circle on the ground is complete](images/magic-sun-2.jpg)

**0.8 s, the promise.** Both shapes are finished. You know what will fall and where.

![1.04 seconds: the sun has drawn itself into one sharp bright point](images/magic-sun-3.jpg)

**1.04 s, the breath.** From 0.84 to 1.04 the sun shrinks to a fifth of its size. It falls between 1.05 and 1.15.

![1.17 seconds: a wide pillar of light stands on the ground and the spot below it is almost white](images/magic-sun-4.jpg)

**1.17 s, the hit.** It struck at 1.15. This is the brightest picture and it lasts for a few frames only.

![1.4 seconds: a dome of fire tears open, a bright ring runs outward, sparks fly](images/magic-sun-5.jpg)

**1.4 s, bloom.** Within half a second after the hit the blast reaches its full size. The dome is already being eaten away.

![2.1 seconds: glowing cracks in the dark stone, a few embers in the air](images/magic-sun-6.jpg)

**2.1 s, fade.** The ground remembers. Cracks glow, cool down, and are gone 2.2 seconds after the hit.

### The real times

All spells are listed at the end of [casts.js](../src/adventure/light/casts.js). `hit` is the second at which the spell strikes, `life` is when it is gone, `lamp` is the colour and strength of its light on the land.

<!-- code: src/adventure/light/casts.js -->
```js
export const casts={
  star1:{hit:.16,life:.72,run:star1,lamp:[STAR,16]},star2:{hit:.18,life:.8,run:star2,lamp:[STAR,22]},
  star3:{hit:.22,life:.82,run:star3,lamp:[STAR,22]},star4:{hit:.34,life:1.28,run:star4,lamp:[STAR,34]},
  charged:{hit:.42,life:1.35,run:charged,lamp:[STAR,46]},moon:{hit:.45,life:1.65,run:moon,lamp:[MOON,36]},
  sun:{hit:1.15,life:3.38,run:sun,lamp:[SUN,110]}
}
```

| Spell | Key in the explorer | Before the hit | After the hit | Land gets darker by | Bend of the picture |
| --- | --- | --- | --- | --- | --- |
| First star stroke | 1 | 0.16 s | 0.56 s | 0 | .006 |
| Second | 2 | 0.18 s | 0.62 s | 0 | .008 |
| Third | 3 | 0.22 s | 0.60 s | 0 | .009 |
| Fourth | 4 | 0.34 s | 0.94 s | 16 % | .014 |
| Charged stroke | 5 | 0.42 s | 0.93 s | 34 % | .022 |
| Moon | 6 | 0.45 s | 1.20 s | 30 % | .015 |
| Sun | 7 | 1.15 s | 2.23 s | 62 % | .034 |

Three rules hide in this table.

1. **What you do often is short.** The first stroke strikes after 0.16 seconds. If you had to wait longer for a stroke you make a hundred times, the game would feel slow.
2. **Strong means late.** The bigger the spell, the longer the wait. The player pays for power with time.
3. **After is longer than before.** The land needs time to come back, and the player needs time to enjoy it.

The game calls the damage at exactly `hit`, not when the key is pressed. What you see and what counts are the same moment.

## Effects are functions of their age

Many effect systems move particles a little each frame and remember where they are. Ardora does not. Every effect gets one number, its age in seconds, and draws itself from that number alone.

<!-- code: src/adventure/light/ink.js -->
```js
export const seg=(t,a,b)=>t<=a?0:t>=b?1:(t-a)/(b-a)
export const out=t=>1-(1-t)*(1-t)*(1-t)
export const fall=t=>t*t*t
export const soft=t=>t*t*(3-2*t)
export const over=t=>{const u=t-1;return 1+2.4*u*u*u+1.4*u*u}
```

`seg(t, a, b)` is the most used line of the whole system. It says how far we are between the moments `a` and `b`, from 0 to 1. `seg(t,.04,.6)` is the birth of the small sun. The other four give that stretch a character:

| Function | Movement | Used for |
| --- | --- | --- |
| `out` | Fast, then slower and slower | Everything that is thrown out by a blow |
| `fall` | Slow, then faster and faster | Falling, being pulled. No spell needs it at the moment |
| `soft` | Slow at both ends | Dimming, breathing |
| `over` | Goes a bit too far and comes back | Signs that pop in, crystals that jump up |

Now you can read the first lines of the sun spell:

<!-- code: src/adventure/light/casts.js -->
```js
  const born=out(seg(t,.04,.6)),shut=soft(seg(t,.84,1.04)),drop=pow(seg(t,1.05,hit),1.5),gone=q>0
  L.dim(.62*soft(seg(t,.05,.7))*(1-seg(q,.0,.5)))
```

`q` is the time since the hit. `born`, `shut` and `drop` are three beats, each one number from 0 to 1. The second line darkens the land by up to 62 % and gives the light back within half a second after the hit.

Why this is worth it:

- **A pause just works.** The age stops, the picture stops.
- **Slow frames do no harm.** If one frame takes a fifth of a second, the next picture is simply the right one for that age.
- **You can look at any moment.** The six pictures above were taken by asking for the ages 0.35, 0.8 and so on.
- **You can test it without a screen.** See [below](#test-it-without-a-screen).

Even the sparks work this way. A spark that is slowed by air has a formula for its place, so nobody needs to remember its last one:

<!-- code: src/adventure/light/casts.js -->
```js
  const {M}=L,k=q/life,slow=Math.exp(-q*drag),go=(1-slow)/drag,m=L.few(n)
  for(let i=0;i<m;i++){
    const j=i+from+e.seed,a=j*2.39996,w=speed*(.35+1.1*chance(j)),r=.35+.65*chance(j+90),c=push*(.4+chance(j+31)),end=.55+.45*chance(j+63);if(k>=end)continue
```

- `slow` is what is left of the speed after `q` seconds in the air. `go` is the way travelled so far.
- `2.39996` is the golden angle in radians. Turn by it each time and points spread evenly around a circle, however many there are.
- `chance(j)` is a table of 512 fixed random numbers. The same spark gets the same number in each frame, so it does not jump about.

## A body for each spell

If every spell is a round glow in another colour, the player learns nothing. Cover the picture in your mind until only the outline is left. Could you still name the spell?

![First stroke: a thin bolt and two crossed cuts](images/magic-star1.jpg)

![Second stroke: one wide crescent of light](images/magic-star2.jpg)

![Third stroke: four curved blades in blue and gold turn like a wheel](images/magic-star3.jpg)

![Fourth stroke: tall blue crystals burst out of the ground over a ring of mist](images/magic-star4.jpg)

![Charged stroke: long beams run from the corners of the picture into a round sign](images/magic-charged.jpg)

![Moon spell: a violet dome over a pool of light that spreads over the stone](images/magic-moon.jpg)

| Spell | Body | Direction | Made of |
| --- | --- | --- | --- |
| First stroke | A bolt, two quick cuts | Forward | Strokes |
| Second | One great crescent with two echoes | Across | Strokes |
| Third | Twin comets that become a wheel | Turning | Strokes, whirl |
| Fourth | A lance, then a crown of crystal | Up from the ground | Crystals, wave |
| Charged | A constellation of seven stars, a seal, seven spears | From all sides to one point | Strokes, signs |
| Moon | A pearl that opens into a tide | Outward along the ground | Dome, waves, wash |
| Sun | A small sun, a pillar, a burning court | Down from the sky | All but the crystals |

The direction is part of the body. Across, up, inward, outward, down: the four quick strokes follow each other in a row, and because each moves in another direction, the row feels like a dance and not like one stroke four times.

## Six lists, six draw calls

A **draw call** is one order from your program to the graphics card: draw this shape with this material. A few hundred per frame are fine. Five hundred sparks as five hundred meshes are not.

**Instancing** is the way out. You send one small shape once, and a list of numbers for each copy. The card draws all copies in one call.

```mermaid
flowchart LR
  A[Effects, by age] --> B[Strokes]
  A --> C[Motes]
  A --> D[Petals]
  A --> E[Crystals]
  A --> F[Shells]
  A --> G[Washes]
  B & C & D & E & F & G --> H[Picture of light]
  H --> I[Final picture]
```

| List | Room on a laptop | Room on a phone | Drawn as |
| --- | --- | --- | --- |
| Washes | 28 | 20 | Nets of 22 × 22 cells on the ground, 14 × 14 on phones |
| Shells | 20 | 12 | One net, bent four ways |
| Petals | 100 | 48 | Tongues of fire |
| Crystals | 110 | 48 | Solid shards |
| Strokes | 2200 points | 1100 points | One long strip |
| Motes | 560 | 260 | Flat pictures |

They are drawn in this order, from the ground up. A list with nothing in it is not drawn at all.

This is the core of the instanced lists:

<!-- code: src/adventure/light/ink.js -->
```js
export function crowd(layer,geometry,names,limit,material,order,name){
  const step=16,data=new Float32Array(limit*step),buffer=new T.InstancedInterleavedBuffer(data,step),send=sheet(buffer,step)
  for(const [i,key] of names.entries())geometry.setAttribute(key,new T.InterleavedBufferAttribute(buffer,4,i*4))
  geometry.instanceCount=0
```

Each copy has sixteen numbers: four groups of four, for example place and turn, size, colour, progress. They lie side by side in one array. That is what "interleaved" means. One array means one upload.

And only the part in use travels to the card:

<!-- code: src/adventure/light/ink.js -->
```js
  return n=>{
    range.count=n*width;buffer.updateRanges.length=0;buffer.updateRanges.push(range);buffer.needsUpdate=true
  }
```

Each frame goes like this: set all counters to zero, let every living effect write its numbers, send what was written. Nothing is created and nothing is thrown away.

### One strip for all beams and blades

Instances share one shape. A trail has another shape in every frame, so [strokes.js](../src/adventure/light/strokes.js) uses a **ribbon** instead: a row of points, each drawn twice, once on the left and once on the right, with triangles between them.

You would expect one mesh for each ribbon. There is a small trick to avoid it: all ribbons are one long strip. Between two of them the strip has a width of zero, so the join cannot be seen.

<!-- code: src/adventure/light/strokes.js -->
```js
      // A point without width on each side keeps neighbours apart.
      data.copyWithin(first*size,a*size,(a+1)*size);data.copyWithin(n*size,b*size,(b+1)*size);n++
```

A ribbon can lie in two ways. A beam turns its flat side to the camera, whatever happens. A blade lies in a plane of its own, because a cut has a direction. This one line in the shader decides:

<!-- code: src/adventure/light/strokes.js -->
```glsl
      vec3 side=way.w>1.5?way.xyz:normalize(cross(way.xyz,eye)+vec3(1e-5));
      float w=band.z>0.?max(band.z,far*.0011):0.;
```

`way` is the direction of the ribbon, `eye` the direction to the camera. Their cross product stands at a right angle to both, and that is the side of a beam. The second line gives far ribbons a smallest width, so thin beams do not break into dots in the distance.

### One net, four bodies

Dome, wave, pillar and whirl are the same net of 64 × 14 cells (40 × 9 on phones). The vertex shader bends it. A dome sends the rows up along an arc, a pillar straight up, a wave up and over, a whirl flat outward. One geometry, one material, one draw call. Look for `vec3 body(vec2 q)` in [shells.js](../src/adventure/light/shells.js).

## Colour: a dark back and a hot core

Take a picture of a real flame and look closely. It is not orange. It is white in the middle, yellow around that, orange at the edge, and it ends in dark red. A glow in one single colour looks like plastic.

So every light here is a **pot** with four colours:

<!-- code: src/adventure/light/ink.js -->
```js
// Every light has four stops: a deep backing, a saturated body, a bright inner
// colour and a core hotter than white paper. The backing is only ever a breath
// behind the light. It keeps a shape readable on a sunny meadow.
```

| Pot | Backing | Body | Inside | Core | Core strength |
| --- | --- | --- | --- | --- | --- |
| Star | `#021838` | `#0066ff` | `#1fb8ff` | `#b8f0ff` | 2.7 |
| Moon | `#16043c` | `#5e12f5` | `#a84dff` | `#f0ccff` | 2.5 |
| Sun | `#300a00` | `#f54a00` | `#ff9a12` | `#ffe9a6` | 2.9 |
| Danger | `#2a0006` | `#f50014` | `#ff3a1c` | `#ffc89a` | 2.0 |

The core is multiplied by 2 to 2.9, so it is brighter than white. A normal picture cannot hold that. The picture of light can, because it is kept in **HDR**, which means numbers may go above 1. The final picture turns that extra brightness into glow. [Chapter 7](07-the-final-picture.md) explains how.

One function in the shader walks through the pot:

<!-- code: src/adventure/light/ink.js -->
```glsl
vec3 ramp(float t){t=clamp(t,0.,1.);return t<.34?mix(c0,c1,smoothstep(0.,.34,t)):t<.7?mix(c1,c2,(t-.34)/.36):mix(c2,c3,(t-.7)/.3);}
```

Give it 0 and you get the dark backing, give it 1 and you get the hot core. A shape only has to say how hot it is at each spot.

### Why the backing matters

Most tutorials draw magic with **additive blending**: the light is added to what lies behind it. On a night sky that is lovely. On a sunny meadow it fails, because the meadow is already bright, and bright plus bright is white.

![A crown of blue crystals in a sunny meadow under stone elephants. It stays blue and clear although the grass is bright](images/magic-day.jpg)

Ardora uses both ways at once. Each spot has a `light`, which is added, and a `cover`, which hides a part of what lies behind. The name for this is **premultiplied alpha**, and in three.js it is one setting on the material. The end of every light shader is the same:

<!-- code: src/adventure/light/ink.js -->
```glsl
export const lay=`light*=hasDepth<.5?.58:1.;if(max(light.r,max(light.g,light.b))+cover<.003)discard;
  gl_FragColor=vec4(clamp(light,0.,16.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=clamp(cover,0.,1.);`
```

- If `cover` is 0 you have pure added light. If it is 1 you have a solid thing. Both can live in one draw call.
- Spots with nearly no light are thrown away.
- The clamp at 16 stops one broken pixel from flooding the glow.
- `hasDepth<.5` is Performance mode. It draws the spells straight onto the picture, without HDR, so it gets less light.

## Edges that touch the world softly

Where a flat glow cuts through a wall or the ground, you see a hard straight line. It gives the trick away at once.

The cure is to ask how far away the thing behind the light is. The finished land has a **depth picture**, which holds the distance of every pixel. The spell reads it:

<!-- code: src/adventure/light/ink.js -->
```glsl
float gap(){
  if(hasDepth<.5)return 99.;
  float z=texture2D(depthField,gl_FragCoord.xy/page).r;
  return reach.x*reach.y/max(reach.y-z*(reach.y-reach.x),1e-4)-1./gl_FragCoord.w;
}
float room(float soft){return clamp(gap()/soft,0.,1.);}
float shy(float a,float b){return smoothstep(a,b,1./gl_FragCoord.w);}
```

- `gap()` is the free space behind the light in metres. The long formula turns the stored depth back into metres. Below zero something hides the light.
- `room(.5)` is 1 in open air and falls to 0 over the last half metre before a wall. Multiply the light with it and the line is gone.
- `shy` does the same toward the camera. A large glow that passes the lens fades instead of filling the whole picture.

The dome uses the same number the other way round. Where the gap is close to zero, it draws a bright line. So a shield shows a thin glowing foot exactly where it stands on the ground.

To read the depth, the spells cannot be drawn into the same picture as the land. They have a scene of their own ([glow.js](../src/real/glow.js)), and [lens.js](../src/real/lens.js) draws it into a picture of its own after the land.

## Burn, do not fade

The cheapest way to end an effect is to lower its opacity. The result is a grey ghost that hangs in the air. Real light does not do that. A piece of paper in a fire does not become transparent, it is eaten away, and its edge glows.

<!-- code: src/adventure/light/ink.js -->
```glsl
// Light is eaten away along a glowing edge, never faded as one flat sheet.
vec2 burn(float n,float w){
  if(w<=0.)return vec2(1.,0.);
  float e=w*1.24-.12;return vec2(smoothstep(e,e+.16,n),smoothstep(e,e+.05,n)*(1.-smoothstep(e+.05,e+.2,n)));
}
```

`n` is a value from a noise picture, `w` is how far the wear has come. Where the noise is lower than `w`, the light is gone. The first result says what is left. The second is a thin band just at the edge, and the shaders make it glow. This technique is often called **dissolve** or **erosion**.

All noise comes from one picture of 256 × 256 pixels that is calculated once at the start. Its four channels hold four different things:

| Channel | Holds | Used for |
| --- | --- | --- |
| Red | Folded clouds | Burning, smoke |
| Green | Long hairs | Everything that streams: blades, beams, flames |
| Blue | Fine grain | Small breaks |
| Alpha | A net of bright seams | Light in water, cracks, glass |

## Light on the ground

A spell that does not touch the ground looks like a sticker on the screen. Four things tie it to the land.

**1. The wash.** A wash is a small net that is laid over the real slope. It asks the [ground function](04-ground-and-paths.md) for the height of each of its corners, once, when it appears:

<!-- code: src/adventure/light/washes.js -->
```js
      const u=at[k]*long,v=at[k+1]*wide,px=x+q*u+c*v,pz=z+c*u-q*v
      place[k]=px;place[k+1]=(ground?ground(px,pz):y)+.05;place[k+2]=pz
```

Five centimetres above the ground are not enough, because grass is taller. More height would make it float. So the vertex shader moves the net a little toward the camera along the line of sight. It stays at the same place in the picture but lies in front of short grass:

<!-- code: src/adventure/light/washes.js -->
```glsl
      // Slide along the line of sight: same place on the picture, but in front
      // of short grass and of the coarser ground below.
      q.xyz*=1.-min(.5,(A.x<1.5?.42:.36)/length(q.xyz));
```

**2. The lamp.** One real point light lights the walls and trees around a hit. There is only one, and the strongest effect gets it. It is never added or removed during play, only its strength changes. The reason is a trap of three.js: the number of lights is part of every shader, so a new light means that all materials of the land are built again, and the game stops for a moment.

<!-- code: src/adventure/magic.js -->
```js
        const q=e.age-(act.hit||0),v=act.lamp[1]*(q<0?.25*max(0,1+q/(act.hit||1)):Math.exp(-q*6)*(1-seg(q,.5,.8)))
        if(v>lit){lit=v;tone=act.lamp[0];lamp.position.copy(q<0&&e.kind!=='sun'?e.o:e.b);lamp.position.y+=1}
```

Before the hit it grows to a quarter of its strength. At the hit it jumps to full, and then it loses most of it within a third of a second. Phones and players with reduced motion get no lamp.

**3. The shockwave.** For a moment the air itself seems to bend. [glow.js](../src/real/glow.js) holds at most three rings, each a place, a radius and a strength. The final picture is then read from slightly moved positions near the ring:

<!-- code: src/real/glow.js -->
```glsl
    vec2 d=(at-s.xy)*vec2(wideness,1.);float r=length(d),b=(r-s.z)/(.012+s.z*.2),g=exp(-b*b)*s.w;
    push+=d/max(r,1e-4)*g/vec2(wideness,1.);split+=abs(g);
```

`r-s.z` is the distance to the ring, `g` is a soft bump around it, and `push` moves the picture outward by that bump. The three colours are moved by slightly different amounts, which gives a fine rainbow edge. The strongest ring in the game moves the picture by 3.4 % of its height. More would make people feel sick. The test allows nothing above 5 %.

All rings share one pass of the final picture. They cost the same whether there is one or three.

**4. The land steps back.** The brightest colour a screen can show is white. If the land is already bright, the only way to make the spell brighter is to make everything else darker:

<!-- code: src/real/lens.js -->
```glsl
      vec2 e=vAt*2.-1.;c*=1.-dim*(.72+.28*smoothstep(.2,1.6,dot(e,e)));
      vec4 m=texture2D(magic,vAt);if(!(m.r+m.g+m.b<1e4))m=vec4(0.);
      c=c*(1.-min(m.a,1.))+m.rgb;
```

The first line darkens the land, a bit more at the edges than in the middle, so the eye goes to the spell. The third lays the light over it. Compare the castle in the first and the fifth picture of the sun spell: its colours are the same, only the light is not. The first three quick strokes do not dim at all, the fourth only a little. A picture that gets darker twice in a second would be tiring.

## Warnings that are fair

An attack the player cannot see coming is not hard, it is unfair. Every strong attack draws its shape on the ground first.

![Two red shapes on the stones of a market place: a circle that is one third full, and a long lane that is almost full](images/magic-warnings.jpg)

What makes it fair:

| Rule | How it is done |
| --- | --- |
| The shape is the truth | The rim is drawn where the attack ends. The soft glow outside is clearly weaker |
| You can see the time | The shape fills from the middle or from the foe. When the fill reaches the rim, it strikes |
| You can see the direction | In a lane, arrows of light run away from the foe |
| You can see it in tall grass | A curtain of light stands on the rim. Its bright upper line is about 0.9 m high and climbs to 1.5 m as the time runs out |
| It is never left out | When all places for washes are taken, a danger takes the place of a mere glow |
| It is always the same red | No spell of the player uses the danger pot |
| It appears at once | The full shape stands after about a tenth of a second |

The filling is one division:

<!-- code: src/adventure/magic.js -->
```js
    const k=min(1,max(0,w.age/(w.delay||1))),y=w.ground??L.floor(w.x,w.z,L.feet),show=out(min(1,w.age*9+.15)),late=seg(k,.7,1)
```

`k` is how full the shape is. `late` starts when 70 % of the time is over and makes the whole mark brighter, so you notice it from the corner of your eye.

And this is how a danger always finds a place:

<!-- code: src/adventure/light/washes.js -->
```js
      // A danger is never left out: it takes the place of a mere glow.
      if(s<0&&kind<=LANE)for(let i=0;i<limit;i++)if(first[i*4]===POOL){s=i;used[i]=0;break}
```

How long a warning should last is a question of fights, not of drawing. [Chapter 23](23-quests-fights-and-bosses.md) covers it.

## Less for phones, less for tired eyes

Two switches run through the whole system, and both are read when the effects are set up.

<!-- code: src/adventure/magic.js -->
```js
  const few=n=>Math.ceil(n*(small?.5:1)*(reduced?.5:1))
```

| | Laptop | Phone | Reduced motion |
| --- | --- | --- | --- |
| Sparks and embers | All | Half | Half (a quarter on a phone) |
| Lamp on the land | Yes | No | No |
| Shockwaves | Yes | Yes, if the full picture is on | No |
| White flash at the hit | Yes | Yes | No |
| Trail in flight | Yes | Coarser | No |
| Warnings | Full | Full, fewer points | **Full** |

"Reduced motion" is a setting of the operating system. People who get dizzy or have migraine turn it on. A web page can read it with `matchMedia('(prefers-reduced-motion: reduce)')`. Look at the last row: a warning is never made weaker. Comfort must not make the game harder.

## Nothing new during a fight

JavaScript cleans up memory on its own, and sometimes that takes long enough to drop a frame. In a fight you notice. So the big things are made once and used again:

<!-- code: src/adventure/magic.js -->
```js
    const e=spare.pop()??{o:V(),b:V(),d:V(),s:V(),u:V(),goal:new Float32Array(15)}
```

An effect that ends goes into the list `spare`. The next one takes it out again. This is called **pooling**. The trail of a flight is a ring of 64 places in one fixed array, where the newest place overwrites the oldest.

To be honest, the code is not perfect here. Small option objects such as `{pal:SUN,n:40,r:5.5}` are still created while a spell runs. They are few and small. What must never be made anew are the arrays with thousands of numbers, the shapes and the materials.

## Build it yourself: a slash and a ring

This example has all the parts in small: timing, a colour pot, light and cover, a ribbon, burning, a ring on the ground and a lamp. It needs only three.js.

![Four moments of the example: a blue arc sweeps past a post, a ring opens on the ground, it grows, and the arc is eaten away](images/magic-example.jpg)

The page is the one from [chapter 10](10-water.md#build-a-small-lake-yourself), with `slash.js` as the script. Put both files in one folder and start a small web server there.

<!-- code: example -->
```html
<!doctype html>
<body>
<script type="importmap">
{"imports": {"three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js"}}
</script>
<script type="module" src="slash.js"></script>
```

All of the following blocks go into `slash.js`, one after the other. First the timing:

<!-- code: example -->
```js
import * as T from 'three'

// ---- 1. Timing. Every beat is a stretch of the effect's own age. ----
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)))  // 0 before a, 1 after b
const out = t => 1 - (1 - t) ** 3                                     // fast start, soft end
const HIT = .14, LIFE = .9
```

Then the paint. `light` and `cover` are what you know from above. The noise is made in the shader here, so that you need no picture.

<!-- code: example -->
```js
// ---- 2. Paint. All light here shares four colours and one way of blending. ----
const shared = {
  c0: {value: new T.Color(0x021838)}, c1: {value: new T.Color(0x0066ff)},
  c2: {value: new T.Color(0x1fb8ff)}, c3: {value: new T.Color(0xb8f0ff).multiplyScalar(2.7)}
}
const tools = `
  varying vec2 at;
  uniform vec3 c0, c1, c2, c3;
  uniform float head, tail, wear, grow, fade;
  float bell(float x, float w){ x /= w; return exp(-x*x); }
  // Dark backing, body, bright inside, hot core.
  vec3 ramp(float t){
    return t < .34 ? mix(c0, c1, t/.34) : t < .7 ? mix(c1, c2, (t-.34)/.36) : mix(c2, c3, (t-.7)/.3);
  }
  float dice(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23)))*43758.5); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(dice(i), dice(i+vec2(1,0)), f.x), mix(dice(i+vec2(0,1)), dice(i+vec2(1,1)), f.x), f.y);
  }`
function paint(body) {
  const uniforms = {...shared}
  for (const name of ['head', 'tail', 'wear', 'grow', 'fade']) uniforms[name] = {value: 0}
  return new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: T.DoubleSide,
    // "light" is added, "cover" hides what lies behind. Both in one draw.
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 at; void main(){ at = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: tools + `void main(){
      vec3 light = vec3(0.); float cover = 0.;
      ${body}
      gl_FragColor = vec4(light, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.a = clamp(cover, 0., 1.);
    }`
  })
}
```

The blade is a flat strip that is bent into an arc. Two points for each step, one inside and one outside. The width is a sine, so both ends are thin.

<!-- code: example -->
```js
// ---- 3. The slash: a ribbon bent into an arc, thin at both ends. ----
function slash({radius = 1.9, width = 1, span = 3, steps = 48} = {}) {
  const position = [], uv = [], index = []
  for (let i = 0; i <= steps; i++) {
    const f = i / steps, a = (f - .5) * span
    const w = width * Math.sin(Math.PI * (.04 + .92 * f)) ** .6 * (.35 + .65 * f)
    for (const side of [0, 1]) {                       // 0 is the inner edge, 1 the outer
      const r = radius - w * (1 - side)
      position.push(Math.sin(a) * r, Math.cos(a) * r * .8 - radius * .55, 0)
      uv.push(f, side)
    }
    if (i < steps) { const k = i * 2; index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  return new T.Mesh(g, paint(`
    float x = at.y/.8, inside = smoothstep(1.02, .98, x);    // across the blade, room for a halo outside
    float hair = noise(vec2(at.x*4., x*16.));                // long hairs along it
    float f = clamp((at.x-tail)/max(head-tail, .001), 0., 1.);
    float shown = smoothstep(head+.001, head-.05, at.x)*step(tail, at.x);
    float n = min(x, 1.)*.6+hair*.5, e = wear*1.3-.1;        // what is weak burns first
    float left = smoothstep(e, e+.16, n), rim = left*(1.-smoothstep(e+.05, e+.25, n))*step(.01, wear);
    float body = min(x, 1.)*inside*(.35+.95*hair)*smoothstep(0., .5, f);
    float edge = bell(x-.95, .05)*smoothstep(0., .35, f), halo = exp(-max(0., x-1.)*16.)*(1.-inside)*f;
    light = (ramp(.18+.3*hair+.25*x*x)*body*1.7+c3*edge+c2*rim*body+c2*halo*.6*(1.-wear))*left*shown;
    cover = (body*.7+edge*.5)*left*shown;`))
}
```

The ring is one flat square on the ground. The shader draws the circle.

<!-- code: example -->
```js
// ---- 4. The ground ring: a sharp front with light streaming behind it. ----
function ring(size = 3.2) {
  const g = new T.PlaneGeometry(size * 2, size * 2).rotateX(-Math.PI / 2)
  return new T.Mesh(g, paint(`
    vec2 p = at*2.-1.; float r = length(p), turn = atan(p.y, p.x);
    float hair = noise(vec2(r*5.-grow*6., turn*9.));
    float x = r/max(grow, .01);
    float front = bell(r-grow, .018), back = pow(clamp((x-.45)/.55, 0., 1.), 4.)*step(x, 1.);
    light = (c3*front*.7+ramp(.26+.3*hair)*back*hair*1.6)*(1.-fade)*smoothstep(1., .92, r);
    cover = (back*.35*hair+front*.3)*(1.-fade)*smoothstep(1., .92, r);`))
}
```

Now the five beats. This is the part to play with.

<!-- code: example -->
```js
// ---- 5. One effect: everything is worked out from its age. ----
export function strike(scene, at, ground = at.y) {
  const blade = slash(), wave = ring(), lamp = new T.PointLight(0x6fd4ff, 0, 9)
  blade.position.copy(at); blade.rotation.set(-.5, 0, .35)
  wave.position.set(at.x, ground + .04, at.z)              // 4 cm above the ground
  lamp.position.set(at.x, at.y, at.z + 1)                  // before the post, so it lights the side we see
  scene.add(blade, wave, lamp)
  return {
    pose(age) {
      const q = age - HIT, b = blade.material.uniforms, w = wave.material.uniforms
      blade.visible = age > 0 && age < LIFE; wave.visible = q > 0 && age < LIFE
      b.head.value = out(seg(age, .03, HIT))               // throw
      b.tail.value = .45 * seg(q, .05, .35)                // the tail follows
      b.wear.value = seg(q, .08, .5)                       // fade: eaten away, not made grey
      w.grow.value = .15 + .8 * out(seg(q, 0, .5))         // bloom
      w.fade.value = seg(q, .1, .6)
      lamp.intensity = q < 0 ? 0 : 10 * Math.exp(-q * 6) * (1 - seg(q, .5, .7))
    }
  }
}
```

At last a small stage, so that you can see it. Click to strike.

<!-- code: example -->
```js
// ---- 6. A small stage. Click to strike. ----
const renderer = new T.WebGLRenderer({antialias: true})
renderer.toneMapping = T.ACESFilmicToneMapping
document.body.style.margin = 0; document.body.append(renderer.domElement)
const scene = new T.Scene(), camera = new T.PerspectiveCamera(45, 1, .1, 100)
scene.background = new T.Color(0x39456f)
scene.add(new T.HemisphereLight(0xb4c4ff, 0x6a5870, 3))
const floor = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: 0x7d9070, roughness: .9}))
const post = new T.Mesh(new T.CylinderGeometry(.22, .28, 1.9, 12).translate(0, .95, -.5), new T.MeshStandardMaterial({color: 0x9a7350}))
scene.add(floor, post)
camera.position.set(0, 2.6, 6.6); camera.lookAt(0, .95, 0)
const effect = strike(scene, new T.Vector3(0, 1.15, 0), 0)
let started = 0
addEventListener('pointerdown', () => started = performance.now())
export function draw(age) {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
  effect.pose(age); renderer.render(scene, camera)
}
renderer.setAnimationLoop(now => draw((now - started) / 1000))
```

Three things to try at once: set `HIT` to `.4` and feel how slow the stroke becomes. Set `cover` to `0.` in both shaders and make the floor `0xd8e8c0`: the slash almost disappears. Replace `b.wear.value = …` with a fade of the whole blade, and see the grey ghost.

## Test it without a screen

Because effects are functions of their age, a program can play all of them in a second. Run it:

```sh
node src/adventure/check-light.js
```

It answers with one line. The end of it changes when the effects change:

```text
Every spell, reaction and small effect plays through and clears away. Fullest lists: crystals 100%, phone crystals 100%, phone shells 100%
```

It plays every effect in four versions: laptop, phone, reduced motion, and phone with reduced motion in Performance mode. It checks that

- no number is broken (one `NaN` makes a whole draw call vanish),
- each spell strikes exactly once and on its beat,
- one spell alone never fills a list,
- no danger mark is left out, even in a very crowded fight,
- the land never gets darker than 80 %, and no ring bends the picture by more than 5 %,
- nothing stays behind when the effect is over.

"Crystals 100 %" in the answer means that the list was full in that crowded fight. A full list drops a few more crystals. That is a choice, not a mistake: nobody misses the 111th crystal.

## Change it for your game

- **Another colour.** Change a row of `stops` in [ink.js](../src/adventure/light/ink.js). Keep the order dark, strong, bright, almost white.
- **Another rhythm.** Change `hit` and `life` in the table `casts`, and the numbers in `seg(…)` inside the spell. They belong together.
- **A new spell.** Write a function `(L, e, t)`, where `L` holds the lists, `e` the effect with its start `e.o`, its goal `e.b` and its directions, and `t` the age. Add it to `casts`. Begin with grey shapes and right times. Add colour when the timing feels good.
- **A smaller system.** For a first game you need two of the six lists: strokes and motes. They carry most of the look.

## Try it

Start the explorer with `npm start` and reload the page after each change. Keys 1 to 7 cast the spells.

1. **Take away the breath.** In [casts.js](../src/adventure/light/casts.js), in `sun`, change `shut=soft(seg(t,.84,1.04))` to `shut=0`. Open <http://localhost:4173/?land=castle> and press 7. The sun falls at full size, and the hit feels weaker although it is the same.
2. **Take away the darkness.** In the same function change `L.dim(.62*` to `L.dim(0*`. Cast it in `?land=aster`. By day the spell now fights with the sky.
3. **See the cut line.** In [ink.js](../src/adventure/light/ink.js) change `float room(float soft){return clamp(gap()/soft,0.,1.);}` so that it returns `1.`. Cast 7 close to a wall and look for hard edges where glows meet stone.
4. **A green star.** In `stops`, first row, change `0x0066ff` to `0x00a040` and `0x1fb8ff` to `0x60ff90`. Press 1 to 5. All five strokes change, because they share one pot. A few thin parts stay blue, because they use another pot, `DUST`.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| The effect appears out of nowhere | No gather beat | Give it at least 0.1 seconds of light drawn inward |
| It is pretty but has no force | Everything moves at one speed | Slow before the hit, `out` after it, and a short pause between |
| White mush in daylight | Only added light | Add a dark backing and some cover |
| A grey ghost at the end | Opacity goes down as a whole | Burn it away along a noise picture |
| A straight line where light meets a wall | No depth check | Fade over the last half metre in front of the surface |
| The ring on the ground flickers or sinks in | It lies exactly on the ground | Lift it 5 cm and slide it toward the camera |
| The game stops for a moment at the first spell | A new light or a new material was added | Create both at the start. Only change numbers later |
| Trails draw lines across the picture | Two ribbons are joined | Points with a width of zero between them |
| Players say they were hit outside the red shape | The mark and the damage use different numbers | One radius for both |
| Large glows make the game slow, small ones do not | The same pixels are painted many times (overdraw) | Fewer large sheets, a smaller picture for the light, throw away empty spots |

**Next:** [18. Camera and composition](18-camera-and-composition.md)
