# 9. Grass, trees and flowers

A land without plants looks like a model railway before the glue is dry. This chapter shows how everything that grows in Ardora is made: blades, flowers, maples, cherry trees, firs, corals, and a glowing tree 92 metres high. There are thousands of plants in each land, and yet the rules behind them fit on one page.

![Pink cherry blossom hangs over a red wooden bridge with golden caps, a tall inn with lit windows behind](images/ground-cherry.jpg)

**In short**

- A plant is a few flat cards or folded blades. What makes it look soft is not its shape but its *normals*, the directions that the light believes in.
- Every place is chosen by chance from a fixed seed, then checked by rules: not on the path, not on a cliff, not in the water, not inside another plant.
- The colour of a plant always varies: from land to land, from tree to tree, and from the inside of the crown to its rim.
- Wind is one wave that runs across the whole land. Everything that sways reads the same wave.
- Near plants are detailed, far plants have fewer and wider leaves. Nothing ever pops.
- Shadows need the same holes and the same wind as the leaves.

**Files**

| File | What it does |
| --- | --- |
| [meadow.js](../src/scenery/meadow.js) | Grass and flowers as cards, pebbles and boulders |
| [turf.js](../src/scenery/turf.js) | Real curved blades close around you |
| [grove.js](../src/scenery/grove.js) | The maples of the first three lands |
| [wood-flora.js](../src/realms/wood-flora.js) | Giant trees, ferns and mushrooms of the Starleaf forest |
| [village-leaves.js](../src/realms/village-leaves.js) | Street trees, hedges and flower boxes of Lanternwick |
| [spring-air.js](../src/realms/spring-air.js), [spring.js](../src/realms/spring.js) | Cherry trees, cedars and azaleas, and where they stand |
| [frost.js](../src/realms/frost.js) | Firs with snow on their branches |
| [road-forest.js](../src/adventure/road-forest.js), [road-understory.js](../src/adventure/road-understory.js), [highroad.js](../src/adventure/highroad.js) | The woods along the long road: trees, undergrowth, and who stands where |
| [deep.js](../src/scenery/deep.js) | Corals, sea grass and kelp |
| [worldtree.js](../src/scenery/worldtree.js) | The World Tree of the Veil |

## What the eye wants

Look at a tree outside for a moment. You do not see leaves. You see a few large round masses, light above and dark below, with a ragged edge where single leaves stand against the sky. Near the trunk it is dark. Some leaves glow, because the sun shines through them.

That gives us a list, in order of importance:

1. Large round masses that catch light as one body
2. A ragged outline
3. Dark inside, bright outside
4. Small differences in colour
5. Light through the leaves
6. Movement

The number of leaves is not on the list.

## The right place: chance with rules

Pure chance looks wrong. There is a tree on the path, one in the lake, and three in the same spot. So chance only proposes, and rules decide.

<!-- code: example -->
```js
// Where may something grow? One small rule for each reason.
export function places(count,seed,{path=2,apart=4,steep=.6,low=1.2}={}){
  const rand=random(seed),found=[]
  for(let i=0;i<count*60&&found.length<count;i++){
    const x=(rand()-.5)*90,z=(rand()-.5)*90,y=ground(x,z)
    if(y<low)continue                                               // not in the water
    if(trail(x,z)<path)continue                                     // not on the path
    if(Math.hypot(ground(x+.5,z)-y,ground(x,z+.5)-y)*2>steep)continue // not on a cliff
    if(found.some(p=>Math.hypot(p.x-x,p.z-z)<apart))continue        // not inside another one
    found.push({x,y,z,turn:rand()*6.283,scale:.8+rand()*.5,tone:rand()})
  }
  return found
}
```

Try many positions, keep the good ones, stop when there are enough. `count*60` is the number of attempts. If the rules are strict you may get fewer trees than you wanted, and that is right: a land that has no room for a tree should not get one.

The forest of the first lands works in the same way. This is the line that decides:

<!-- code: src/world.js -->
```js
for(let i=0;i<160&&trees.length<38;i++){
  const x=r()*175-87,z=r()*150-54
  if(ground(x,z)<2.3||region===1&&ground(x,z)<8||trail(x,z)<4||clearing(x,z)<6||Math.abs(x)<16&&z>0||trees.some(([u,v])=>Math.hypot(x-u,z-v)<8))continue
  trees.push([x,z,5+r()*9,(region===2?['mint','mint','orchid','mint']:region===1?['rose','amber','rose','red']:['amber','green','red','green'])[i%4]])
}
```

In words: not lower than 2.3 metres. At least 4 metres from the path and 6 from a place. Not in the middle of the first view (`|x| < 16` and in front of you). At least 8 metres from the next tree. At most 38 trees.

The rule about the first view is the one that beginners leave out. Trees frame a picture, or they block it. The long road does the same with more care: [highroad.js](../src/adventure/highroad.js) draws a line from each road to its monument and keeps the trees below it.

### Growing where it makes sense

Rules can also say what a plant likes. This is where a scatter becomes a landscape:

- **In groups.** `noise(x*.32,z*.32)` decides how dense the grass is. Flowers have their own field, so that all daisies stand in one place and all poppies in another.
- **Along the path.** Flowers appear mainly within 8 metres of it, where you can see them.
- **By depth.** In the Blue Deep, branching corals take the bright tops, leaf corals the shoulders, sponges and sea fans the shade:

<!-- code: src/scenery/deep.js -->
```js
// Growth is sorted by depth. Branching corals take the bright tops, leaves
// and domes the shoulders, sponges and fans the shade and the deep.
function grow(p,dir,size,high,depth){
  // Nothing leans over a path or a landing.
  if(room(p.x,p.z)<size*1.15&&p.z>-80)return
  const roll=r(),shallow=smooth(5,15,depth),facing=-.61+r(-.45,.45)
  const name=high?(roll<.44+.14*shallow?'staghorn':roll<.72?'table':roll<.88?'lettuce':'tubes')
    :roll<.27?'fan':roll<.4?'whip':roll<.58?'dome':roll<.76?'lettuce':roll<.965-.06*shallow?'tubes':'barrel'
```

`high` is true for the upper part of a boulder. Each kind has its share of a dice roll. One comment in the source is worth remembering as a design rule: "never an even scatter".

![A coral garden with pink, violet and orange corals around a boulder, sea grass in front, striped fish and light rays](images/ground-reef.jpg)

The corals sit on the surface of the boulder and not only near it. The boulder is a function of direction, so the builder can ask for any point on it, take two neighbours, and compute which way the surface faces. The coral then grows out of that.

### Standing on the ground

A blade on a slope must not float. The maples solve it at the root: the lowest rings of the trunk follow the ground all around, and no root comes closer than 1.5 metres to a path:

<!-- code: src/scenery/grove.js -->
```js
if(bole&&i<5){
  const reach=(5-i)/5
  const lobe=(.5+.5*cos(a*6+sin(3*a+yaw)+reach))**2
  radius+=baseRadius*(.43+2.05*lobe*(.8+.28*sin(2*a)))*reach**2
  radius=Math.min(radius,maxReach)
  q.addScaledVector(axis,cos(a)*radius).addScaledVector(side,sin(a)*radius)
  q.y+=(ground(q.x,q.z)-y)*T.MathUtils.smoothstep(reach,0,.8)
```

`lobe` makes six roots, `reach` lets them fade out within five rings. The line with `ground(q.x,q.z)` moves each corner to the real height below it. This is why the trunks look as if they had grown there. If you use finished models, at least sink them a little, by the lowest ground under their foot.

## Grass

Grass is made in two layers: cards everywhere, real blades around you.

![Tall daisies and lupins in fresh grass, sheep and stone steps with bright flags behind](images/ground-grass.jpg)

### Cards

A card is a rectangle with a drawing on it: 47 blades, a tuft of seed heads, or some flowers. The drawing is made by code, see [chapter 8](08-materials-without-images.md#drawings-on-a-canvas). [meadow.js](../src/scenery/meadow.js) divides the land into cells of 16 metres and tries up to 1580 cards in each. All cards of a cell are one mesh. Cells more than 49 metres away are not drawn, and before they vanish their cards have sunk into the ground.

This is the check for each card:

<!-- code: src/scenery/meadow.js -->
```js
const d=trail(x,z),c=clearing(x,z)
const clump=noise(x*.32,z*.32)
if(d<.92+r()*.69||c<2.9+r()*.64||r()>(d<6?1:.44)+clump*.18)continue
const f=noise(x*.13+83,z*.15)*.6+clump*.4
```

`.92+r()*.69` is more than a distance. Because each card draws its own limit between 0.92 and 1.61 metres, the grass thins out towards the path. A fixed limit would give a hedge.

And here is the trick that makes cards disappear into the meadow:

<!-- code: src/scenery/meadow.js -->
```js
norm.push(side*dx*.68,.96,side*dz*.68)
```

This is the normal of a corner. The card stands upright, but its normal points nearly straight up (0.96), with a little to the side. So it receives the same light as the ground on which it stands. If you use the real normal of the card, every tuft becomes a small dark wall.

### Blades

Cards look like cards when you stand in them. So [turf.js](../src/scenery/turf.js) lays real blades around you, within 18 metres (10 on phones). A blade has five points: two at the root, two in the middle, one tip. 17 blades make a tuft, and there are 15 tufts on each square metre.

The turf comes in squares of 8 metres, like the rolls you can buy. When you walk, one new square is laid at a time. How can it be the same when you come back? Each square metre has its own seed, made from its coordinates:

<!-- code: src/scenery/turf.js -->
```js
const rand=random(Math.imul(i,15151921)^Math.imul(j,71439447)^2349)
```

The two large numbers mix `i` and `j` so thoroughly that neighbours have nothing in common. This is the standard way to make an endless world that you never have to store.

Further away each tuft shows fewer blades, and the ones that stay become wider:

<!-- code: src/scenery/turf.js -->
```glsl
float range=length(apart.xz),share=clamp(1.-(range-3.4)/${mobile?'7.':'9.'},${fewest},1.);
float full=smoothstep(0.,.08,share-blade.z);
transformed.xz+=blade.xy*(full*inversesqrt(share)*1.06-1.);
```

`share` is the part that remains, from 1 down to 0.34. `blade.z` is the rank of this blade in its tuft, between 0 and 1. If the rank is higher than the share, the blade folds together. `inversesqrt(share)` widens the others, so that the loss of green hardly shows. You will see this idea again with trees. It is the most useful trick in this chapter.

### A meadow that walks with you

On the long road there is a third way. It needs no squares at all, and it is the one to copy first. There is one fixed patch of grass. It follows you, but its blades do not:

<!-- code: example -->
```js
export function grass(count=170000,reach=13){
  // One blade: five points, narrow at the top.
  const blade=new T.BufferGeometry()
  blade.setAttribute('position',new T.Float32BufferAttribute([-1,0,0, 1,0,0, -.7,.5,0, .7,.5,0, 0,1,0],3))
  blade.setAttribute('normal',new T.Float32BufferAttribute(Array(5).fill([0,1,0]).flat(),3)) // lit like the ground
  blade.setIndex([0,1,2, 1,3,2, 2,3,4])
  const g=new T.InstancedBufferGeometry().copy(blade),rand=random(5),seats=[]
  for(let i=0;i<count;i++)seats.push(rand()*reach*2,rand()*reach*2,rand(),rand())
  g.setAttribute('seat',new T.InstancedBufferAttribute(new Float32Array(seats),4))
  g.instanceCount=count
  // The land itself, as a texture the graphics card can read: height and distance to the path.
  const data=new Float32Array((cells+1)**2*2)
  for(let k=0;k<(cells+1)**2;k++){
    const x=k%(cells+1)*size/cells-size/2,z=Math.floor(k/(cells+1))*size/cells-size/2
    data[k*2]=heights[k];data[k*2+1]=trail(x,z)
  }
  const map=new T.DataTexture(data,cells+1,cells+1,T.RGFormat,T.FloatType);map.needsUpdate=true
  const material=new T.MeshLambertMaterial({side:T.DoubleSide})
  const uniforms={land:{value:map},focus:{value:new T.Vector3()},time:wind}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader='attribute vec4 seat;varying vec3 vTint;uniform sampler2D land;uniform vec3 focus;\n'+gust+shader.vertexShader
      .replace('#include <begin_vertex>',`
        float reach=${reach.toFixed(1)};
        vec2 root=focus.xz+mod(seat.xy-focus.xz,reach*2.)-reach;     // the patch walks with you, the blades do not
        vec2 cell=(root+${(size/2).toFixed(1)})/${(size/cells).toFixed(4)},f=fract(cell);ivec2 i=ivec2(floor(cell));
        vec2 a=texelFetch(land,i,0).rg,b=texelFetch(land,i+ivec2(1,0),0).rg,c=texelFetch(land,i+ivec2(0,1),0).rg,d=texelFetch(land,i+1,0).rg;
        vec2 here=f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);
        float away=distance(root,focus.xz);
        float tall=(.13+.2*seat.z)*smoothstep(1.,2.2,here.y)*smoothstep(.5,1.,here.x)*(1.-smoothstep(reach*.5,reach,away));
        float turn=seat.w*6.283;
        vec3 transformed=vec3(root.x,here.x,root.y);
        transformed.xz+=vec2(cos(turn),sin(turn))*position.x*(.007+away*.0012);       // wider when far away
        transformed.y+=position.y*tall;
        transformed.xz+=vec2(sin(turn),-cos(turn))*position.y*position.y*tall*.45;   // each blade bends its own way
        transformed+=blow(vec3(root.x,0.,root.y),position.y*position.y*.12);
        vTint=mix(vec3(.09,.22,.035),mix(vec3(.19,.4,.07),vec3(.4,.46,.13),seat.z),position.y);`)
    shader.fragmentShader='varying vec3 vTint;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','diffuseColor.rgb=vTint;')
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);')  // no flip on the back side
  }
  const mesh=new T.Mesh(g,material)
  mesh.frustumCulled=false;mesh.receiveShadow=true
  mesh.follow=camera=>uniforms.focus.value.copy(camera.position)
  return mesh
}
```

The heart is this line:

```text
root = focus + mod(seat - focus, reach*2) - reach
```

Each blade has a seat, a fixed random position. `mod` (the remainder of a division) repeats the patch across the whole world like wallpaper, and picks for each blade the copy that is closest to you. When you take a step, all blades stay where they are. Only those that fall out behind you appear again in front. Since the edge of the patch is folded flat, nobody notices.

The height comes from the land. The graphics card cannot call your JavaScript, so the grid of heights goes along as a texture, together with the distance to the path. `texelFetch` reads single values without blending, and the line with `f.x+f.y<1.` picks the right triangle, just as in [chapter 4](04-ground-and-paths.md#from-formula-to-grid).

![A meadow of thick grass beside a brown path, with round trees on small hills, all made by the examples of this guide](images/ground-example-grass.jpg)

170,000 blades with three triangles each are half a million triangles. A laptop draws that easily, because it is one single order. For a phone take a third.

## Leaves: one soft body from many cards

Now the important part. Here is the same tree three times:

![Three trees: the first with dark and light patches, the second soft and round, the third coloured by the direction of its normals](images/ground-normals.jpg)

All three have the same cards in the same places. On the left, each card has its own true normal, and three.js turns it round when you see the back. Every card is lit alone. It is a pile of cardboard. In the middle, all normals point away from the centre of the crown. The light sees a round body. On the right the normals are shown as colours: they change softly across the whole crown.

This is the most valuable thing to know about trees in games. The maples do it like this:

<!-- code: src/scenery/grove.js -->
```js
const away=p.clone().sub(heart),depth=T.MathUtils.clamp(away.length()/(h*.36),0,1)
away.normalize()
// Sheltered leaves inside and below the crown see less of the sky.
const open=(.74+.68*depth**1.4)*(.9+.18*away.y)
const round=away.multiplyScalar(.62).addScaledVector(out,.62).add(vec(0,.16,0))
fronds.push({p,side,up,round,size,light:light+.1*out.y+r(-.1,.1),open:open*r(.9,1.1),tile:Math.floor(r(0,4))})
```

- `away` is the direction from the heart of the whole crown.
- `out` is the direction from the middle of this small clump.
- Both count 0.62, plus 0.16 upwards. So you see the large ball and also the small balls on it.
- `open` makes leaves inside the crown darker. `depth` is 0 at the heart and 1 at the rim. The sky is brighter from above, so `away.y` helps a little.

When the corners are written, each normal leans a little further to its corner (`.42`), so that even a single card is slightly curved.

And one more line, in the shader, is needed so that it works from both sides:

<!-- code: src/scenery/grove.js -->
```glsl
`).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
```

three.js turns the normal of a two-sided material round when you look at the back. For a sheet of paper this is right. For a crown it is wrong, since half of all cards show their back. Multiplying by `faceDirection` a second time undoes it.

## A tree, step by step

Here is a complete small tree. It is a trunk, nine boughs and a clump of cards on each:

<!-- code: example -->
```js
export function tree(seed,map,leafMaterial){
  const rand=random(seed),wood=[],at=[],normals=[],uvs=[],colours=[],loose=[],index=[]
  const v=(x,y,z)=>new T.Vector3(x,y,z),up=v(0,1,0),c=new T.Color()
  const limb=(from,to,r0,r1)=>{
    const g=new T.CylinderGeometry(r1,r0,from.distanceTo(to),7,1,true)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,to.clone().sub(from).normalize()))
    wood.push(g.translate(...from.clone().add(to).multiplyScalar(.5)))
  }
  limb(v(0,-.3,0),v(.1,2.6,0),.34,.2);limb(v(.1,2.6,0),v(0,4.6,.1),.2,.09)
  const heart=v(0,4.2,0)                                            // the middle of the whole crown
  for(let b=0;b<9;b++){
    const a=b*2.4,high=2.9+b*.3,reach=1.9-.09*b
    const tip=v(Math.cos(a)*reach,high+.8,Math.sin(a)*reach)
    limb(v(.05,high-.5,0),tip,.09,.03)
    for(let k=0;k<24;k++){                                          // one round clump of cards per bough
      const out=v(rand()-.5,rand()-.5,rand()-.5).normalize()
      const p=tip.clone().addScaledVector(out,.35+.6*Math.cbrt(rand()))
      const side=v(rand()-.5,rand()-.5,rand()-.5).cross(out).normalize(),top=out.clone().cross(side)
      // The light sees one soft ball, not a hundred cards.
      const n=p.clone().sub(heart).normalize().multiplyScalar(.62).addScaledVector(out,.62)
      n.y+=.16;n.normalize()
      const shade=.62+.38*Math.min(1,p.distanceTo(heart)/2.2)       // darker inside the crown
      c.setHSL(.2+rand()*.05,.62,.42).multiplyScalar(shade)
      const first=at.length/3,s=.62+rand()*.25
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const q=p.clone().addScaledVector(side,x*s).addScaledVector(top,y*s)
        at.push(...q);normals.push(...n);uvs.push(x/2+.5,y/2+.5);colours.push(c.r,c.g,c.b);loose.push(.05*q.y/4)
      }
      index.push(first,first+1,first+2,first,first+2,first+3)
    }
  }
  const crown=new T.BufferGeometry()
  for(const [name,list,n] of [['position',at,3],['normal',normals,3],['uv',uvs,2],['color',colours,3],['loose',loose,1]])
    crown.setAttribute(name,new T.Float32BufferAttribute(list,n))
  crown.setIndex(index)
  const leaves=new T.Mesh(crown,leafMaterial)
  leaves.castShadow=leaves.receiveShadow=true
  // The shadow needs the same holes and the same wind.
  leaves.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.4,side:T.DoubleSide})
  leaves.customDepthMaterial.onBeforeCompile=swaying
  const trunk=new T.Mesh(mergeGeometries(wood),new T.MeshLambertMaterial({color:0x5d4230}))
  trunk.castShadow=trunk.receiveShadow=true
  return new T.Group().add(trunk,leaves)
}
```

And how a maple of the game differs:

| Part | Example | Maple in `grove.js` |
| --- | --- | --- |
| Trunk | Two cylinders | One surface of 18 rings, with roots, ridges and moss |
| Boughs | 9 | 8, each with 3 branches of 3 twigs |
| Clumps | 9 with 24 cards | 72 with 7 cards (5 on phones) |
| Order | The golden angle, 2.4 radians | The same |
| Colour | One hue | Four colours from shade to sun, one mood per bough |

`b*2.4` is the golden angle. Plants use it so that no leaf stands exactly above another. It gives you evenly spread boughs for any number of them, and you will find `2.4` or `2.39996` in every plant file of this repository.

![A maple with yellow and orange leaves against a deep blue sky, a red one behind it, a castle by the lake](images/ground-crown.jpg)

In the picture you can see "one mood per bough". Each bough has its own position on the scale from dark red to yellow:

<!-- code: src/scenery/grove.js -->
```js
// One hue per bough: neighbouring boughs turn at different times.
const light=.27+.47*(end.y-y)/h-.1*cos(b-.58)-.07*cos(a-.58)+r(-.09,.09)
```

It depends on height, on the direction towards the sun, and a little on chance. In a real maple, too, whole branches turn at different times.

The boughs get thinner to the end, and rings along them must not twist at a bend. So each ring takes over the direction of the last one and only tilts it. The source calls it "transport the ring basis". You need this for every tube you build along a curve: branches, roots, ropes, tails.

### Every tree is different

| Tree | What makes it that tree |
| --- | --- |
| Maple | Loose clumps, lobed leaves, a gradient from shade to sun |
| Cherry | Flat clouds of blossom on dark, bent boughs. Four pinks, never mixed within one crown |
| Fir | Tiers of branches that hang lower towards the ground, snow drawn on the upper side |
| Giant of Starleaf | A trunk several metres thick with plates of bark. The first leaves far above you |
| Oak, birch, bush of the long road | The same three functions (`limb`, `mass`, `card`) with other numbers |
| World Tree | Seven strands around one trunk, roots like walls |

Look at real trees of one kind and find the one thing that nobody else has. Build that first. Everything else can be shared.

![Deep blue forest with a huge glowing mushroom, a lantern, leaves above and round windows in a giant trunk](images/ground-forest.jpg)

### Cards that look at you

A crown seen from below shows its cards edge-on, as thin lines. The Starleaf forest, where you always look up, avoids that. Its cards always turn towards the camera. All four corners of a card are stored at the same point, and the shader pushes them apart on the screen:

<!-- code: src/realms/wood-flora.js -->
```glsl
vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
mvPosition.xy+=corner*smoothstep(.7,3.4,-mvPosition.z)*(1.+.03*gust);
gl_Position=projectionMatrix*mvPosition;`)}
```

`mvPosition` is the position as the camera sees it. Adding `corner` there moves it across the picture, never in depth. The normals stay those of the round mass, so the light does not turn with the camera. `smoothstep(.7,3.4,…)` shrinks cards right in front of your eyes.

The maples use another cure. They measure how edge-on a card is, and let it get thinner instead of showing it as a line. Look for `slant` in [grove.js](../src/scenery/grove.js).

## Colour

A plant with one colour is plastic. These layers are put on top of each other, each of them small:

| Layer | Range | Example |
| --- | --- | --- |
| By land | A whole palette | `palette` in turf.js, `pigments` in grove.js |
| By plant | About 15 to 20 % brightness up or down, a small shift of hue | `offsetHSL(±.02, 0, 0)` in village-leaves.js |
| By place in the plant | Dark at the root and inside, light at the tip | `.42` at the root to `1.05` at the tip in road-understory.js |
| By area | Slow noise: some spots still green, some already dry | `warm` in meadow.js |

The third is the strongest. Dark roots fake the shadow that blades throw on each other. Without it, a meadow looks as if it were floating.

Keep one rule for your colours: neighbours are related. The cherry trees of Hanamori drift between four pinks from tree to tree, "never inside one crown", as the source says.

## Wind

Wind is not each plant wobbling for itself. It is one wave that runs across the land, and you see it run.

<!-- code: example -->
```js
export const wind={value:0}                                         // seconds, shared by all plants
const gust=/* glsl */`
  uniform float time;
  vec3 blow(vec3 at,float loose){
    float wave=sin(time*1.6-at.x*.38-at.z*.23)*.6+sin(time*2.7-at.x*.9+at.z*.5)*.25;
    return vec3(.8,-.12*abs(wave),.5)*wave*loose;
  }
`
const swaying=shader=>{
  shader.uniforms.time=wind
  shader.vertexShader='attribute float loose;\n'+gust+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed+=blow((modelMatrix*vec4(position,1.)).xyz,loose);`)
}
```

`time*1.6 - at.x*.38 - at.z*.23` is a wave that travels. Because the position is part of it, a blade further on does the same thing a moment later. The second sine is faster and weaker. It breaks the rhythm.

`loose` says how far a point may move: 0 at the root, more at the tip. For grass it grows with the square of the height, because a blade bends and does not tip over. When a blade leans, it also gets a little lower (`-.12*abs(wave)`).

The grass, the flowers and the maples of the game use the same numbers, so that a gust goes through all of them together:

<!-- code: src/scenery/turf.js -->
```glsl
float wind=.14*sin(windTime*1.57-root.x*.38-root.z*.23)
           +.063*sin(windTime*2.61+root.z*1.41);
```

<!-- code: src/scenery/grove.js -->
```glsl
float gust=groveTime*1.57-position.x*.38-position.z*.23;
float pulse=.691+.31*sin(.71*groveTime-position.x*.105-position.z*.081);
float tremor=sin(gust*2.37+position.z)*.032+sin(gust*3.1+position.x*2.5)*.014;
transformed.x+=sway.x*pulse*(.133*sin(gust)+.047*sin(gust*1.43+position.y*.7));
```

`pulse` in the second one is a slow swell. The wind gets stronger and weaker over several seconds.

Under water, nothing swings back and forth in the same way. There is a current. All sea grass and kelp leans in one direction, and only trembles around that:

<!-- code: src/scenery/deep.js -->
```js
const drift=(amount)=>`{
  vec2 to=normalize((vec4(.82,0.,.57,0.)*instanceMatrix).xz);
  float g=seaTime*1.1+instanceMatrix[3].x*.31+instanceMatrix[3].z*.23,f=uv.x*uv.x;
  transformed.xz+=to*f*${amount}*(.7+.55*sin(g)+.2*sin(g*2.3+position.x*5.));
  transformed.y-=f*${amount}*.22*(1.+sin(g));}`
```

`vec4(.82,0.,.57,0.)` is the current. Multiplying it by `instanceMatrix` turns it into the space of each plant, so all of them lean the same way even though each is turned differently.

## Far away: fewer leaves, but wider

A tree in the distance is ten pixels high. It does not need 500 cards. The usual way is two or three models and a switch between them. You see that switch, always.

The maples have only one model. The list of leaves is shuffled when the tree is built. So the first 60 percent of the list are a complete, thinner crown, and the first 32 percent as well. Then the shader does this:

<!-- code: src/scenery/grove.js -->
```glsl
// Fold the spare tufts of a distant crown and widen the others.
float apart=distance(cameraPosition,stand.xyz)-stand.w;
float share=clamp(1.-(apart-${mobile?'7.':'13.'})/${mobile?'40.':'72.'},${mobile?'.26':'.32'},1.);
transformed+=tuft.xyz*(smoothstep(0.,.07,share-tuft.w)*pow(share,-.43)-1.);
```

- `apart` is the distance to the edge of the crown.
- `share` falls slowly from 1 at 13 metres to 0.32 at about 62 metres.
- `tuft.w` is the rank of this card. If it lies above the share, `smoothstep` folds the card to a point.
- `pow(share,-.43)` makes the others larger. At a share of 0.32 they are 1.6 times as wide.

The change runs so slowly that you cannot see it. And because folded cards still cost time, the list that is sent to the graphics card is shortened in 24 steps, after the shader has already folded that part.

The woods along the long road use the same idea with three models of each tree that share their ranks:

| Model | From | Leaves | Purpose |
| --- | --- | --- | --- |
| near | 0 m | All | You stand beside it |
| middle | about 59 m | 45 % | Same crown, same seats |
| far | about 135 m | 18 % | Outline only |
| shade | | 20 %, each wider | Only for the shadow |

At 59 metres the near model has already folded so many leaves that the middle one shows the same picture. That is why the change is invisible.

## Shadows with holes

If a leaf card throws a shadow, you want the shadow of leaves and not of a rectangle. For simple materials, three.js does that for you: it takes over the picture and `alphaTest`. It does not take over what you have changed in the shader. So if your wind moves the leaves, the shadow stands still.

The solution is a material of your own for the shadow, `customDepthMaterial`, with the same change. In the tree above these are two lines:

```text
leaves.customDepthMaterial = new MeshDepthMaterial({ map, alphaTest, … })
leaves.customDepthMaterial.onBeforeCompile = swaying
```

The maples use one for the wood and one for the leaves, because three.js puts the picture into the material just before drawing. If both shared one material, it would change back and forth all the time.

Most lands here compute the shadow of all still things only once, at the beginning. In that single moment every tree must be complete, with all its leaves, even those far away. In the code this appears as `whole` or as "the first pass keeps everything". If you save shadows that way and forget this, distant trees will have no shadow when you reach them. See [chapter 5](05-light-and-shadow.md).

## Light through leaves

Hold a leaf against the sun and it glows. That is why the edge of a wood is so beautiful in the evening. The full computation is expensive, but one line is enough. It asks: are you looking towards the sun?

<!-- code: src/realms/spring-air.js -->
```glsl
// Petals are thin. Against the sun they hold the light inside them.
float through=pow(max(dot(ray/away,${SUN}),0.),3.);
lit+=vec3(.42,.27,.24)*through*(.4+.6*vShelter);
```

`${SUN}` is replaced by the direction of the sun when the text of the shader is put together. `dot(ray, SUN)` is 1 if your line of sight points exactly at the sun. The third power makes the area small. `vShelter` is low inside the crown, where no sun arrives. The colour is a warm pink here. For green leaves take a yellow green, because light that has gone through a leaf has lost its blue.

All materials with `alphaTest` get a version of this for free. It is called `rBack` in [real/light.js](../src/real/light.js).

The cherry trees also show how blossom gets its painted look. The light falls in three steps, shade, sun and crest, with soft borders between them, and the shade is violet and not grey:

<!-- code: src/realms/spring-air.js -->
```glsl
float patchy=texture2D(mottle,vAtWorld.xz*.031+vAtWorld.y*.043).r-.5;
float key=dot(normalize(vLobe),${SUN})+patchy*.55,soft=.07+fwidth(key);
float sunny=smoothstep(.06-soft,.06+soft,key),crest=smoothstep(.56-soft,.56+soft,key);
vec3 self_=diffuseColor.rgb;
vec3 lit=mix(vec3(.74,.62,.83),vec3(1.,.93,.95),sunny);lit=mix(lit,vec3(1.2,1.1,1.02),crest);
lit*=mix(vec3(.58,.38,.52),vec3(1.),smoothstep(.1,.9,vShelter));
```

`patchy` moves the border by noise. Otherwise you would see a clean line across the whole crown.

## Drawing thousands at once

Each separate object costs an order from the processor to the graphics card. A few hundred orders per picture are fine, some thousands are not. So plants are always collected. There are two ways:

| Way | How | Good for |
| --- | --- | --- |
| Merge | Write all corners of many plants into one mesh | A few large, different plants: maples in groups of up to four |
| Instancing | One plant, and a list of positions and colours | Many copies: corals, firs, road trees, blades |

With instancing (`InstancedMesh`) each copy has a matrix of 16 numbers and a colour. To leave out what lies behind you, sort the list on the processor and send only the front part. The reef does this for all kinds with one loop: too far, away with it. Outside the view, away with it. Near goes into the list of the fine model, far into the list of the simple one. And it sorts again only when you have really moved or turned:

<!-- code: src/scenery/deep.js -->
```js
if(lens===angle&&(x-last.x)**2+(y-last.y)**2+(z-last.z)**2<6&&ahead.dot(aim)>.993)return
```

The road does the same in cells of 48 metres, so that it only has to look at cells and not at each of thousands of trees.

## The World Tree

Across the water in the Veil stands a tree as high as a cathedral. It is far away and cannot be reached on foot. But it carries the whole picture, so it was made with all the methods of this chapter, only larger.

![A gigantic tree with turquoise and violet foliage and roots like walls stands on dark stone columns under northern lights](images/ground-worldtree.jpg)

**1. A line.** The trunk follows a curve through eight points. It leans, comes back and leans again:

<!-- code: src/scenery/worldtree.js -->
```js
const spine=curve([v(-4,0,-2),v(0,14,0),v(5,26,1),v(3,35,-1),v(-5,48,0),v(-3,64,1),v(6,74,-3),v(-1,92,1)])
const skin=[],note=(q,n,t,r)=>{if(q.y>14&&q.y<50&&r>1.6&&Math.abs(n.y)<.55)skin.push([q,n.clone(),r])}
bough(spine,13.5,.6,76,60,3.8,{knots:.03,floor:top,keep:note})
```

`13.5` is the radius at the foot, `.6` at the top, in metres. `3.8` is the twist from bottom to top. `loft` lays rings along the line, with ribs made of four sines.

**2. Strands.** One tube looks like a pipe. Seven thinner strands wind around it, as if several trees had grown together:

<!-- code: src/scenery/worldtree.js -->
```js
for(let i=0;i<7;i++){
  const p=[]
  for(let j=0;j<=12;j++){
    const t=j/12
    p.push(spine.getPoint(.024+t*.86).add(ray(i*tau/7+5*t+.2*sin(i*4+t*7),11.6*(1-t)+1.4)))
  }
  bough(curve(p),rand(3,5.6),.7,46,18,3.1,{floor:top,keep:note})
}
```

`5*t` winds them, `11.6*(1-t)+1.4` lets them come closer to the trunk towards the top.

**3. Roots like walls.** Fifteen roots leave the trunk high up, at 18 to 24 metres. `tall:1.15` stretches them upwards near the trunk, so they are planks and not pipes. Then they come to rest on the basalt columns, because their points ask for the height of the rock: `rest` in the source. Each root forks. Seven more roots stand free in the water like stilts.

**4. Limbs, placed by hand.** Everything so far was chance with rules. The fourteen main limbs are not:

<!-- code: src/scenery/worldtree.js -->
```js
// Primary limbs are composed from the approach. Uneven arches leave clear
// windows of sky between the lower vault and the high flowering branches.
const limbs=[
  [.32,-77,61,  3], [.39, 78,60,  8], [.45,-49,64,-39],
  [.49, 48,67,-43], [.53, 34,71, 35], [.54,-36,72, 29],
  [.57,-55,83, -6], [.64, 49,83,  7], [.69, -9,82,-39],
  [.70, 17,86,-19], [.76,-27,95,  6], [.78, -5,82, 23],
  [.83, 27,94,  3], [.87,  1,98, -8]
]
```

Each row says where on the trunk the limb begins (a share between 0 and 1) and where its tip lies. The comment gives the reason: they are composed from the direction from which you see the tree, with windows of sky between them. When something is the main figure of a picture, do not leave it to chance.

**5. Branches and clouds of leaves.** Each limb carries four boughs, each bough three twigs, each twig a `cluster`: 39 bent sprays of feathery leaves (25 on phones) in the golden angle. Low clusters are turquoise, high ones violet.

**6. Bark.** A noise of its own, `barkField`, 256 by 256. Red holds long plates with furrows, green the moss, blue round spots of lichen, which glow a little. It is laid by position along the trunk, so plates run along every root.

**7. Life.** Curtains of glowing threads hang from the branches, mushrooms sit on the bark, and small lights rise. The leaves are not lit by the moon at all. They have their own colours, because they are meant to glow. And if somebody plays the harp in this land, a ring of light runs through the crown at 26 metres per second:

<!-- code: src/scenery/worldtree.js -->
```glsl
float wave=length(spot-vec3(0.,20.,0.))-(treeTime-treePluck)*26.;
outgoingLight*=1.+1.5*exp(-wave*wave*.008);
```

`wave` is 0 exactly where the ring is at this moment. `exp(-wave*wave*…)` is a soft bump around it. You can use this for anything that spreads: a shock wave, a scent, a spell.

The order is the lesson. First the large line, then the strands, then the roots, then the outline of the crown, then leaves. If the bare trunk does not look good, leaves will not save it.

## The whole meadow

Put the examples of this chapter into `grow.js`. Its first three lines are:

<!-- code: example -->
```js
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random,ground,trail,heights,cells,size} from './land.js'
```

`land.js` has to give these away, so add `export {heights,cells,size}` at its end. One small piece is still missing. The leaf material of chapter 8 already changes its shader, and the wind has to be added without losing that:

<!-- code: example -->
```js
// Keep what the leaf material already does, then add the wind.
export function sway(material){
  const before=material.onBeforeCompile
  material.onBeforeCompile=(shader,renderer)=>{before.call(material,shader,renderer);swaying(shader)}
  material.customProgramCacheKey=()=>'leaves in the wind'
  return material
}
```

Now take the page of [chapter 4](04-ground-and-paths.md#build-your-own-island), add two more lines of imports, and replace everything from `const me` on:

<!-- code: example -->
```js
import {leafCard,leafMaterial} from './paint.js'
import {places,tree,sway,grass,wind} from './grow.js'
```

<!-- code: example -->
```js
renderer.shadowMap.enabled=true
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.04
Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,far:120})

const picture=leafCard(),leaves=sway(leafMaterial(picture))
const kinds=[77,154,231].map(seed=>tree(seed,picture,leaves))  // three trees, planted many times
for(const [i,p] of places(26,9).entries()){
  const kind=kinds[i%3],one=kind.clone()
  one.children[1].customDepthMaterial=kind.children[1].customDepthMaterial  // clone() leaves this out
  one.position.set(p.x,p.y,p.z)
  one.rotation.y=p.turn
  one.scale.setScalar(p.scale)
  scene.add(one)
}
const blades=grass()
scene.add(blades)

camera.position.set(1.5,ground(1.5,33)+3,33)
camera.lookAt(-1,5.4,14)
renderer.setAnimationLoop(time=>{
  wind.value=time/1000
  blades.follow(camera)
  renderer.render(scene,camera)
})
```

Note the comment beside `clone()`. three.js does not copy `customDepthMaterial` when you clone an object. Without that line the trees would throw the shadow of still leaves.

## Try it

1. In [grove.js](../src/scenery/grove.js), change `.62).addScaledVector(out,.62)` to `.0).addScaledVector(out,.0)`, and a few lines below `corner,.42/size` to `corner,0`. All leaves now have nearly the same normal, straight up. The crowns turn flat, although the leaves have hardly moved.
2. In [meadow.js](../src/scenery/meadow.js), change `.96` in `norm.push(side*dx*.68,.96,side*dz*.68)` to `.1`. The meadow gets dark and hard.
3. In [world.js](../src/world.js), change `random(720+region*605)` to another number and reload. Try several numbers. Look for the most beautiful forest and keep it. A seed is a design decision like any other.
4. In [turf.js](../src/scenery/turf.js), change `.34` in `fewest` to `1`. All blades are kept. Can you see a difference? If not, you have just learned what level of detail is for.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Trees look like piles of cards | Each card has its own normal | Let normals point away from the centre of the crown |
| Half of the leaves are dark, and it changes when you walk around | The normal is turned round on the back of a card | Undo it for leaves |
| Dark grass that does not fit the ground | Normals of upright cards | Point them up |
| The meadow ends in a line at the path | A fixed distance | Give each plant its own limit |
| Trees change suddenly in the distance | Two models without a transition | Fold and widen leaves before you switch |
| Leaves swing, their shadow does not | The shadow uses another shader | `customDepthMaterial` with the same wind |
| Everything sways like jelly | One wave with one speed, and roots move too | Two or three sines, and nothing at the root |
| Trees float on slopes | The foot stands at the height of the centre | Follow the ground, or sink the foot to the lowest point |
| The picture gets slow with 500 trees | 500 separate objects | Merge or instance them |
| The first view is full of trunks | Chance knows nothing about pictures | Keep a corridor free, place the main tree by hand |

**Next:** [10. Water](10-water.md)
