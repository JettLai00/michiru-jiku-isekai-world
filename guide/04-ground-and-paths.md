# 4. The ground and its paths

Everything in Ardora stands on something. Before there is a tree, a house or a step, there has to be an answer to one question: how high is the ground here? This chapter shows how a single small function gives that answer to the whole game, how fourteen very different lands come out of it, how paths are laid and painted, and why you never walk through a rock.

![A trodden brown path winds down a green hill past two windmills and a stone arch to a lake with a castle](images/ground-path.jpg)

**In short**

- One function, `ground(x,z)`, gives the height of the land in metres. The mesh, her feet, every tree, every rock, the lamps and the map all ask this one function.
- A second function, `trail(x,z)`, gives the distance to the nearest path. It keeps trees away, paints the earth, bends the grass and guides the walk.
- The shape of a land is a short formula: a slope, a few hills, some waves, and a shore that sinks into the sea.
- The formula is computed once into a grid of numbers. After that, a height costs one look into the grid.
- Solid things are circles. Walking happens in steps of at most 8.5 cm, so nothing can be jumped over by accident.

**Files**

| File | What it does |
| --- | --- |
| [route.js](../src/route.js) | Heights, paths, distances and guided walks. The heart of this chapter |
| [meadow.js](../src/scenery/meadow.js) | The mesh of the grassy lands and the painting on it |
| [terrain-tiles.js](../src/scenery/terrain-tiles.js) | Spends triangles only where the land bends |
| [horizon.js](../src/scenery/horizon.js) | Mountains, far shores and the woods on them |
| [skysea.js](../src/scenery/skysea.js), [daylight.js](../src/scenery/daylight.js) | Islands with tall cliffs, and the chalk coast |
| [castle-data.js](../src/realms/castle-data.js) and its neighbours | The height function of each newer land |
| [throne-ground.js](../src/throne-ground.js), [palace-ground.js](../src/palace-ground.js), [train-ground.js](../src/train-ground.js) | Floors of rooms and buildings |
| [stride.js](../src/cast/stride.js) | Walking, slopes and solid things |
| [landscape.js](../src/adventure/landscape.js), [network.js](../src/adventure/network.js) | The long road that joins all lands |

## One function for everything

A game world is easy to get almost right. The mesh of the hill is drawn from one formula, the player walks on another, the trees were placed by hand. Then you see it: a foot sinks into the grass, a lamp floats a hand above the slope, the path on the map is not where the path is.

The cure is a rule: there is only one place in the program that knows the height.

```mermaid
flowchart TD
  F["formula of the land"] --> G["grid of heights"]
  R["roads"] --> D["grid of distances"]
  G --> H["ground(x,z)"]
  D --> T["trail(x,z)"]
  H --> A["mesh"]
  H --> B["walking"]
  H --> C["trees, rocks, lamps"]
  H --> M["map"]
  T --> A
  T --> C
  T --> M
```

More than 80 source files of the game call `ground`. None of them stores its own idea of the land. When a hill moves, everything that stands on it moves along.

The units are metres. `x` runs to the right, `z` runs towards you, `y` is up. Each land lies in a square of about 270 metres, sea level is 0, and the sea bed lies at -3. Every land begins at the same spot, `x = 0`, `z = 72`, looking towards smaller `z`.

## Chance that repeats itself

A land needs irregular things, but it has to be the same land every time you load it, on every computer. So nothing here uses `Math.random()`. The game has its own dice:

<!-- code: src/route.js -->
```js
export function random(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export const clamp=v=>Math.min(1,Math.max(0,v))
export function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
```

`random(seed)` returns a function. Each call multiplies the last number by a large constant, adds another and keeps the lowest 32 bits. The result looks random, but the same seed always gives the same row of numbers. Start with 720 and you get the forest of Lake Aster, today and next year. If you dislike it, change the seed and you get another forest.

`smooth(a,b,x)` is the second tool you will meet everywhere. It is 0 below `a`, 1 above `b`, and glides from one to the other without a corner. Shader language has the same thing under the name `smoothstep`.

## The shape of a land

Here is the smallest useful land. It has a slope, two hills, some waves and a shore:

<!-- code: example -->
```js
const smooth=(a,b,x)=>{
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const hill=(x,z,centreX,centreZ,width,height)=>
  height*Math.exp(-((x-centreX)**2+(z-centreZ)**2)/(width*width))

// The shape of the land, before anybody has walked on it.
function wild(x,z){
  let y=2+6*smooth(-30,40,z)                              // rises towards you
  y+=hill(x,z,-18,-8,11,7)+hill(x,z,16,6,8,4)             // two hills
  y+=.5*Math.sin(x*.21)*Math.cos(z*.17)+.16*Math.sin(x*.63+z*.41)
  const shore=1-smooth(30,49,Math.hypot(x,z*1.1)+2*Math.sin(Math.atan2(x,z)*5))
  return (y+3)*shore-3                                    // the sea bed lies at -3
}
```

Read it from the bottom up, because the last line is the trick that all lands share. `shore` is 1 inland and 0 out at sea. `(y+3)*shore-3` lets the finished land sink to -3 wherever `shore` falls. The coast is therefore not a separate object. It is the place where this line passes zero.

A `hill` is a bell curve. `width` says how far it spreads, `height` how tall it is. Because it never ends sharply, you can add as many as you like and they melt into each other.

The waves are what makes it look like land instead of a diagram. Use several, with lengths that do not fit into each other, and let some of them run across the others. The largest is there to be walked over, the smallest only to catch the light.

This is the line of Lake Aster in the game:

<!-- code: src/route.js -->
```js
let y=3.2+31*smooth(-8,88,z)+4*hill(0,77,17,26)+9*hill(58,35,24,36)+9*hill(-74,20,28,35)+22*hill(36,91,21,38)+20*hill(-45,79,26,27)
y+=1.45*sin(x*.1+z*.045)+1.22*cos(z*.14-x*.09)+.68*sin(x*.22+z*.18)+.17*cos(.48*x-.32*z)
```

It rises almost 30 metres from the lake to the place where you start. That is the reason the first view works: you stand high, and the whole land lies below you like a map. Then come five hills, one of them under your feet, and four waves of 1.45, 1.22, 0.68 and 0.17 metres. The largest hills stand at the sides (`36,91` and `-45,79`), so they frame the view and do not block it.

### Fourteen lands, one signature

All lands answer the same call. What happens inside is very different, and it is the best place to learn how a formula becomes a mood.

| Land | The idea | The formula in one line |
| --- | --- | --- |
| Lake Aster | A long meadow that falls to a lake | `3.2+31*smooth(-8,88,z)` plus hills and waves, inside an oval shore |
| Sunreach | Mesas joined by narrow ridges | Land only within 5.6 to 10.5 m of a path, or near a place |
| The Veil | A meadow with dark water between the ways | The shore of Aster, with two bays cut out where no path runs |
| Skysea | Islands in the air | A plateau, minus everything further than 4.1 m from a path and 18 m from a place |
| Blue Deep | A sea floor of soft dunes | `5.6+10*smooth(-17,85,z)`, wide hills, waves of 1.75 m |
| Cobalt Line | A chalk cliff 60 m above the sea | The height stays near 60 m, the edge is a curve |
| Crown Vale | A tilted alpine valley | A plane that leans in two directions, plus three hills |
| Starwatch | A camp on a high plateau | Level 59.8, with a flat camp blended in |
| Hollow Castle | A terrace on a crag | One comparison: 9 inside the walls, -3 outside |
| Dragonfall | The rim of a crater | A ring: high between 43 and 116 m from the centre |
| Lanternwick | A town square under a hill | 5 in the middle, a hill at one side, a shore all around |
| Aurorafall | A snowy bank over a fjord | A parabola for the coast, and a list of levels for the places |
| Hanamori | A garden on the water | Flat at 3.4, with bridges as parabolas |
| Starleaf | A forest floor | Soft waves, sites pressed flat, a round edge |

Let us look at six of them closely.

**Cobalt Line: the edge is the shape.** The level changes only gently. All the drama is in one curved line, the edge of the cliff:

<!-- code: src/route.js -->
```js
const edge=69.67-.00198*x*x+.51*sin(.67*x)+.8*sin(.18*x)
const margin=Math.min(z-edge,120-Math.abs(x)+2*cos(.24*z),128-z+.9*sin(.53*x))
const level=60.25+1.25*cos(.14*x)+1.48*sin(.155*(z-72))+5.7*hill(-64,93,26,16)-7*hill(52,81,24,15)+4.5*hill(78,52,24,16)
return -3+(level+3)*smooth(-12,.22,margin)
```

`edge` is a wide parabola with two waves on it. `margin` is the distance to the nearest border of the land, whichever it is. The last line falls from the full 60 metres to the sea bed while `margin` runs from 0.22 to -12. That is steep enough to be a cliff and wide enough that the mesh can still show it.

![A white chalk cliff with ledges of green turf rises from the sea under a blue sky](images/ground-chalk.jpg)

**Skysea: remove what nobody needs.** This land is a normal sloping plateau. Then almost all of it is taken away:

<!-- code: src/route.js -->
```js
if(region===3){
  const d=trail(x,z)
  const island=locations.reduce((v,p)=>Math.min(v,Math.hypot(x-p.x,z-p.z)),1000)
  const edge=Math.min(smooth(2.4,4.1,d),smooth(13,18,island+sin(x*.43)+cos(z*.55)))
  const plateau=24+20*smooth(-40,72,z)+2*cos(x*.085)+4*hill(0,79,16,15)
  return plateau-edge*(plateau+3)
```

`d` is the distance to the path, `island` the distance to the nearest place. `edge` is 0 close to either of them and 1 far away. Where it is 1, the whole height is subtracted. What remains is a chain of islands with narrow ways between them, and it fits the paths exactly, because it was made from them. The two waves inside the `smooth` keep the islands from being perfect discs.

![Floating islands with striped cliffs, green turf on top and a stone bridge between them, clouds below](images/ground-isles.jpg)

**Hollow Castle: sometimes a formula is one line.** A castle court is flat. So the function says so:

<!-- code: src/realms/castle-data.js -->
```js
height(x,z){
  const u=Math.abs(x)
  return z>=-84&&z<=84&&u<=(z>30?6:62)?9:-3
}
```

Behind `z = 30` the platform is 124 metres wide, in front of it only 12: that is the bridge. All the detail you see there is built on top. If your place is a floor, write a floor.

**Dragonfall: a ring.** Two smooth steps, one inside the other, give a crater:

<!-- code: src/realms/nest-data.js -->
```js
function raw(x,z){
  const d=hypot(x,z+17),a=d+.96*sin(.24*x+.16*z)+1.12*cos(.33*z-.24*x)
  const v=sin(x*.13+z*.06)+1.2*cos(z*.15-x*.04)+.59*sin(x*.245-z*.23)
  const south=ramp(-48,64,z)
  const level=6.7+.47*Math.max(0,d-54)+9.2*south+v+.11*cos(.56*x-.47*z)
  return -3+(3+level)*ramp(43,52,a)*(1-ramp(107,116,a))
}
```

`d` is the distance to the centre. `a` is the same distance with some waves added, so the rim is ragged. The last line switches the land on between 43 and 52 metres and off again between 107 and 116. The lake of lava lies in the hole.

![A crater with paths along its rim, hexagonal basalt columns in front and a huge white dragon in a lake of lava](images/ground-caldera.jpg)

**Hanamori: a bridge is a parabola.** A garden bridge is not a separate thing to stand on. It is part of the ground:

<!-- code: src/realms/spring-data.js -->
```js
height(x,z){
  const u=Math.abs(x)
  if(z>44&&z<=82&&u<=3.67)return 3.4+3.14*(1-((z-63)/19)**2)
  if(z>26&&u>8&&u<=26&&Math.abs(z-34)<2.37)return 3.4+1.63*(1-((u-17)/9)**2)
  if(z<=44&&z>=24&&u<=8||u>=26&&u<=35&&z>=24&&z<=40)return 3.4
  if(z<=26&&Math.hypot(x/59,(z+4)/55)<1&&Math.hypot((u-43)/11,(z-32)/11)>1)return 3.4
  return -3
}
```

The main bridge is 38 metres long (`z` from 44 to 82) and 3.67 metres wide to each side. `1-((z-63)/19)**2` is 0 at both ends and 1 in the middle, so the deck rises 3.14 metres. The model of the bridge uses the same numbers. That is why feet touch the planks.

**Aurorafall: a list of levels.** Sometimes a place must have an exact height, because a frozen waterfall or an observatory needs it. Then a loop pulls the land to that height:

<!-- code: src/realms/frost-data.js -->
```js
for(const [u,v,h] of [[-40,68,15],[-91,24,3.8],[-38,103,22],[68,93,16],[52,58,27],[0,72,21]]){
  y+=(h-y)*ease((12-hypot(x-u,z-v))/5.7)
}
```

Each entry is a place and its height. Within about 6 metres the land has exactly this height, within 12 it returns to its own shape.

### Level ground around each place

A shrine on a slope looks as if it were sliding. So every place gets a flat disc. The obvious way is to blend the height towards the height of the centre. The older lands do something smoother:

<!-- code: src/route.js -->
```js
function shaped(x,z){
  const y=land(x,z)
  if(regions[region].height)return y
  for(const p of sites){
    const d=Math.hypot(x-p.x,z-p.z)
    if(d<=4.3)return p.y
    if(d<(region===1||region===3?14:25)){
      const f=1-4.3*(1-smooth(4.3,region===1||region===3?14:25,d))/d
      return land(p.x+(x-p.x)*f,p.z+(z-p.z)*f)
    }
  }
  return y
}
```

It does not change the height. It changes where you look. Within 4.3 metres you get the height of the centre. From there to 25 metres the sampled position is pulled towards the centre, less and less. The hills around the place are squeezed a little and stay whole, and there is no visible ring.

Sunreach and Skysea use 14 metres instead of 25, because their islands are small.

## From formula to grid

The formula of a land may call `trail`, loop over all places and compute thirty sines. That is fine once. It is not fine for every foot, every frame, for every creature. So `setRegion` computes the land once and keeps the numbers:

<!-- code: src/route.js -->
```js
for(let j=0;j<=res;j++)for(let i=0;i<=res;i++)heights[j*(res+1)+i]=altitude((i/res-.5)*size,(j/res-.5)*size)
```

<!-- code: src/route.js -->
```js
// Use the same diagonal as PlaneGeometry for walking and ground contact.
export const size=272,res=408
const heights=new Float32Array((res+1)**2)
```

The grid covers 272 metres with 408 steps, which makes one height for every two thirds of a metre. Reading it looks like this:

<!-- code: src/route.js -->
```js
export function seabed(x,z){
  if(Math.abs(x)>=size/2||Math.abs(z)>=size/2)return -3
  let u=(x/size+.5)*res,v=(z/size+.5)*res
  const i=u|0,j=v|0,s=res+1,k=i+j*s
  u-=i;v-=j
  return heights[k+1]*u+heights[k+s]*v+(u+v<1?heights[k]*(1-u-v): (heights[k+s+1]-heights[k+1]-heights[k+s])*(u+v-1))
}
```

The first line answers -3 outside the grid. Then `u` and `v` are turned into a cell (`i`, `j`) and a position inside that cell. The last line is the important one. Many tutorials mix all four corners here ("bilinear"). This one does not, and for a good reason.

**The graphics card draws triangles.** Each cell of the mesh is two flat triangles with a diagonal between them. If your formula mixes four corners, it describes a slightly curved patch. The two disagree in the middle of the cell by up to a few centimetres on a steep slope. That is enough for a shoe to vanish. `u+v<1` asks which of the two triangles we are in, and then uses only its three corners. It is the same diagonal that three.js uses in `PlaneGeometry`. Feet and picture now agree to the millimetre.

Here is the same idea in a readable form:

<!-- code: example -->
```js
// Reads a grid the same way the graphics card draws it: two flat triangles per cell.
function sample(grid,x,z){
  const u=Math.min(cells-.001,Math.max(0,(x+size/2)/step)),v=Math.min(cells-.001,Math.max(0,(z+size/2)/step))
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*(cells+1)+i
  const p=grid[k],q=grid[k+1],r=grid[k+cells+1],s=grid[k+cells+2]
  return a+b<1?p+(q-p)*a+(r-p)*b:s+(r-s)*(1-a)+(q-s)*(1-b)
}
const heights=new Float32Array((cells+1)**2)
for(let j=0;j<=cells;j++)for(let i=0;i<=cells;i++){
  const x=i*step-size/2,z=j*step-size/2,k=j*(cells+1)+i
  heights[k]=wild(x,z)-.14*(1-smooth(.5,1.5,distance[k])) // the path is trodden 14 cm deep
}
export const trail=(x,z)=>sample(distance,x,z)
export const ground=(x,z)=>sample(heights,x,z)
```

> A smaller grid step gives finer land but costs memory and time. Two thirds of a metre is enough, because everything smaller (pebbles, ruts, tufts) is painted or placed on top. See [chapter 6](06-painted-surfaces.md).

## Roads

A road is a list of points between two places. A *Catmull-Rom curve* is a smooth line that passes through every point you give it, which makes it the friendliest curve for laying out a path by hand.

<!-- code: src/route.js -->
```js
// Paths double as a connected graph for optional guided walks.
function road(i,j,...points){
  const a=locations[i],b=locations[j]
  const curve=new CatmullRomCurve3([[a.x,a.z],...points,[b.x,b.z]].map(([x,z])=>new Vector3(x,0,z)))
  return {i,j,points:curve.getSpacedPoints(Math.ceil(curve.getLength()*2))}
}
```

`i` and `j` are the numbers of the two places. The points between them are written by hand:

<!-- code: src/route.js -->
```js
road(5,0,[.7,67],[.9,63],[-1.4,58],[-8.5,52],[-12,46]),
road(0,1,[-12,34],[-19,27],[-38,26],[-53,17],[-64,10]),
```

`getSpacedPoints(length*2)` cuts the curve into equal pieces, two for each metre. From then on, a road is simply a row of points half a metre apart.

### The distance to the path

Nearly everybody wants to know how far away the path is. Searching through all road points for every blade of grass would be hopeless. So each road point is stamped into a second grid, like a soft round stamp:

<!-- code: src/route.js -->
```js
// Distance field at 25cm resolution. One mask keeps stones, grass, map and paint aligned.
pathField.fill(12)
const stamp=(x,z)=>{
  const u=(x+130)*4,v=(z+130)*4
  for(let j=Math.round(v)-36;j<=v+36;j++)for(let i=Math.round(u)-36;i<=u+36;i++){
    const k=j*stride+i
    pathField[k]=Math.min(pathField[k],Math.sqrt((u-i)**2+(v-j)**2)*.25)
  }
}
for(const {points} of roads)for(const {x,z} of points)stamp(x,z)
```

The grid has a cell for each 25 centimetres and starts at 12, which means "far away". Each road point visits the cells within 9 metres and writes its distance there, if it is smaller than what was there before. When all stamps are done, every cell holds the distance to the nearest path. `trail(x,z)` reads it, this time with a normal bilinear mix, because here smoothness matters more than triangles.

The comment names the benefit: one mask keeps stones, grass, map and paint aligned. Here is who uses it, and how:

| Who | Rule |
| --- | --- |
| Painted earth | Full up to 0.87 m, gone at 1.51 m |
| Grass and flowers | From about 0.9 m |
| Trees | From 4 m |
| Skysea | No land beyond 4.1 m |
| Rocks | Never inside the path. A test measures it |
| The map | Draws the same points |

There is a sister called `clearing(x,z)`, the distance to the nearest place. Trees keep 6 metres away from that.

### A guided walk

Because the roads know which places they join, they form a graph: places are the knots, roads are the strings. In the game you can ask to be led to a place. `planWalk` finds the nearest point of any road, and from there the shortest way over the knots. This is Dijkstra's method, known from every navigation device. Since all points are half a metre apart, the number of points is the length of a road, and no distance has to be computed.

## The mesh

Now we can draw. The simplest mesh is a flat grid whose corners are lifted:

<!-- code: example -->
```js
export function land(){
  const g=new T.PlaneGeometry(size,size,cells,cells).rotateX(-Math.PI/2)
  const at=g.attributes.position,colours=[],c=new T.Color()
  const grass=new T.Color(0x71a54b),dry=new T.Color(0xa5b553),earth=new T.Color(0x9a8160)
  for(let i=0;i<at.count;i++){
    const x=at.getX(i),z=at.getZ(i)
    at.setY(i,ground(x,z))
    c.copy(grass).lerp(dry,.5+.5*Math.sin(x*.19+2*Math.sin(z*.13)))
    c.lerp(earth,1-smooth(.8,1.5,trail(x,z)))
    colours.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
  mesh.receiveShadow=true
  return mesh
}
```

The real function does the same three things and adds one more value for each corner, `verge`:

<!-- code: src/scenery/meadow.js -->
```js
  const x=p.getX(i),z=p.getZ(i),y=ground(x,z)
  p.setY(i,y)
  verge[i]=Math.min(trail(x,z),clearing(x,z)-1.55)
  color.copy(green).lerp(sage,noise(x*.064,z*.064))
  if(tint)color.lerp(tint,region===2?.56:.47)
  color.toArray(colors,i*3)
}
g.setAttribute('verge',new T.BufferAttribute(verge,1))
g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals()
const mat=new T.MeshLambertMaterial({vertexColors:true})
const rock=new T.Color(region===5?0xded0bf:region===7?0x6e7488:region===1?0x875e77:0x9b9388)
mat.onBeforeCompile=s=>{
  s.uniforms.noiseTex={value:tex}
```

`verge` is the distance to the path or to the edge of a place. It travels to the shader as an *attribute*, a number that belongs to each corner and is blended across the triangle.

### Spend triangles where the land bends

A full grid of 408 by 408 cells is 332,928 triangles. Most of them lie on gentle meadow, where four could be one and nobody would see it. [terrain-tiles.js](../src/scenery/terrain-tiles.js) removes them.

![Wire picture of the land: large triangles on smooth meadow, tiny ones on edges and along the yellow paths](images/ground-wire.jpg)

This picture shows what is left in Lake Aster: 56,568 triangles, about a sixth. The yellow lines are the paths.

The method cuts the land into squares of 8 by 8 cells and each square into two large right triangles. A triangle may be halved along its long side, and each half again, down to a single cell. The question at each step is: how wrong is the large triangle?

<!-- code: src/scenery/terrain-tiles.js -->
```js
function miss(a,b,m){
  const y=Math.abs((p[a*3+1]+p[b*3+1])/2-p[m*3+1])
  const tilt=Math.hypot(q[a*3]+q[b*3]-2*q[m*3],q[a*3+2]+q[b*3+2]-2*q[m*3+2])/2
  if(!verge)return Math.max(y/fine,tilt/bend)
  // Hold the painted margin of the trail and the waterline. Open pasture
  // may drift a little further from the field than the ground underfoot.
  const v=verge.array,near=Math.min(v[a],v[b],v[m]),open=Math.min(1,Math.max(0,(near-2)/9))
  const line=near<2.4?Math.abs((v[a]+v[b])/2-v[m])/.11:0
  return Math.max(y/(fine*(1+2*open)),tilt/(bend*(1+open)),line)
}
```

`miss` compares the middle of the long side with the true height there. It allows an error of 14 millimetres (24 on a phone). It also compares the normals, because a bend that is too small to see as shape is still visible in the light. Close to a path it is stricter: there the painted edge of the earth must keep its line. On open pasture it allows up to three times more.

Two details make this safe:

- **No cracks.** Two neighbours share the error at their common side. If one is halved, so is the other. You never look through a gap.
- **No popping.** The triangles are chosen once when the land is built. They do not depend on the distance, so nothing changes while you walk.

The result is split into 4 by 4 tiles. The graphics card skips each tile that is behind you. All tiles share the same corners in memory, only the lists of triangles differ.

> In the explorer you see the full grid. The tiles are used when the game is played with a heroine (`if(party)` in `land`). The shape is the same.

The other lands build their mesh to suit themselves. In the Blue Deep, four squares become one except along the trails. Lanternwick uses uneven lines, `.8` metres apart on the hill and 3 on the level square. All of them ask `ground` or its bare sister `seabed` for the height.

## Painting the path

The earth of the path is not a texture and not a second mesh. It is a colour choice in the shader, made from `verge`. The important lines:

<!-- code: src/scenery/meadow.js -->
```glsl
float border=terrain.w+.59*(loam.r-.5)+.384*(grit-.5)+.2*(grain.r-.5);
float pathMask=1.-smoothstep(.873,1.513,border);
// …
vec3 soil=mix(meadow,dirt,pathMask);
```

`terrain.w` is the distance to the path. If you used it as it is, the path would be a ribbon with a perfect edge. Three layers of noise are added first, each finer than the last (0.59, 0.384 and 0.2 metres). The edge now wanders, frays and has crumbs. The middle of the path stays closed, because no noise is strong enough to reach 0.87 from zero. Then `mix` chooses between meadow and dirt.

The same shader paints rock and sand by rules, not by hand:

<!-- code: src/scenery/meadow.js -->
```glsl
float cliffMask=1.-smoothstep(.229,.646,grade+.132*(loam.r-.5));
soil=mix(soil,rockPigment*(.632+.637*grit),cliffMask*(1.-pathMask));
float shore=1.-smoothstep(.328,1.66,terrain.y+.21*(grit-.5));
soil=mix(soil,vec3(.858,.632,.342),shore);
```

`grade` is the upward part of the normal: 1 on flat ground, 0 on a wall. Where the land is steep, grass cannot hold, so there is rock. Where it lies lower than about 1.6 metres above the water, there is sand. You never have to paint a cliff. You raise a hill, and the cliff appears where it is too steep.

What makes it real at your feet (straw, moss, trodden borders, wet sand) is more of the same: a rule, bent by noise. [Chapter 6](06-painted-surfaces.md) goes through that.

## Cliffs and islands

A height function has one weakness. It has exactly one height for each place, so it can never lean over. A sheer wall becomes a few long, stretched triangles.

Skysea solves this with a second object. The height function gives you the top, the turf you walk on. The wall is its own mesh, a stack of rock beds, made by `crags` in [skysea.js](../src/scenery/skysea.js). To fit the two together, the builder walks outwards from each place until the ground gives way:

<!-- code: src/scenery/skysea.js -->
```js
const count=180,rims=locations.map((p,k)=>{
  let row=Array.from({length:count},(_,i)=>{
    const a=tau*i/count,s=sin(a),c=cos(a)
    let d=6
    while(d<landing[k]-.3&&ground(p.x+d*s,p.z+d*c)-ground(p.x+(d+.4)*s,p.z+(d+.4)*c)<.36)d+=.1
    return d
  })
  row=row.map((d,i)=>min(d,.25*row[(i+count-1)%count]+.5*d+.25*row[(i+1)%count]))
  return {x:p.x,z:p.z,at(a){const f=((a/tau)%1+1)%1*count,i=f|0;return row[i]+(row[(i+1)%count]-row[i])*(f-i)}}
})
```

For 180 directions, `d` grows in steps of 10 centimetres, as long as the next 40 centimetres fall by less than 36. The place where it stops is the rim. One soft average removes the teeth. Turf, cliff and ferns all use this rim, so they meet without a gap.

The wall then follows a simple observation about real rock: hard layers stand out, soft layers fall back.

<!-- code: src/scenery/skysea.js -->
```js
weights.forEach((w,k)=>{
  const dt=w/sum,pick=(before+1+floor_(roll()*(strata.length-1)))%strata.length,colour=strata[pick]
  before=pick
  let push=(roll()-.5)*1.7;if(abs(push-last)<.45)push=last>0?push-.7:push+.7
  last=push
  for(const [f,o] of [[.03,0],[.5,.1],[.94,-.12]])rows.push({t:t+dt*f,push:push+o,k,colour,edge:f<.1})
  t+=dt
})
```

Each bed gets a random thickness, a colour that differs from the one above, and a `push` in or out. The line with `.45` makes sure that neighbours differ clearly, otherwise the wall would look like a smooth tube. Each bed has three rings: one at its top edge, one in its belly, one drawn in below. This profile catches light on top and holds shadow underneath, and that is what you read as stone.

The chalk coast in [daylight.js](../src/scenery/daylight.js) uses buttresses instead: columns that lean against the edge, step back at each ledge and carry turf on top.

## Mountains and far land

Beyond the last metre you can walk, the land goes on. It does not need to be walkable, so it is made differently: as rings.

`massif` in [horizon.js](../src/scenery/horizon.js) builds ranges around you. You give it a function `shape(u,v,t)`. `u` and `v` are the direction, `t` runs from the foot (0) to the summit (1). The function answers with distance, height and a value for ridges. Lake Aster has three ranges at 490, 341 and 217 metres.

A single noise gives round hills. Mountains need sharp crests above wide valleys:

<!-- code: src/scenery/horizon.js -->
```js
const crest=v=>1-abs(2*v-1)
// Spurs run down from a crest. Sharp ridges sit over broad valleys, and every
// finer octave grows only from the one above it.
export function spurs(x,z){
  const A=crest(noise(x,z+3)),B=crest(noise(x*2.1+7,z*2.1)),C=crest(noise(x*4.4,z*4.4+11)),D=crest(noise(x*9.3+5,z*9.3))
  return A*.46+A*B*.3+B*C*.15+C*D*.12
}
```

`crest` folds the noise in the middle: values around one half become 1, both ends become 0. A soft hill turns into a line with two slopes. That is a ridge. `B` is multiplied by `A`, `C` by `B`, and so on, so that small ridges grow only on large ones and the valleys stay calm. The comment in the source says it well.

The rest is done by the surface and by air. The shader looks along each face so that gullies run downhill, puts snow above a line that moves with slope and noise, and lets haze gather at the foot of each range. Three ranges behind each other, each paler than the one before, give more depth than one very detailed range ever could. See [chapter 5](05-light-and-shadow.md).

The rings are cut into six wedges like a cake. Those behind your back are never drawn.

Woods on the far shore are flat cards with one of eight painted trees, standing on banks from `foreshore`. A field called `damp` decides both the colour of the ground and where trees grow. Dark hollows are full of trees, ridges stay open. One cause with two effects: that is what makes a wood look grown and not sprinkled.

## Walking

Her feet are the strictest user of the ground. This is the core, in a simplified form:

<!-- code: example -->
```js
export const solids=[]                                    // {x,z,r}
export function walk(who,dx,dz){
  const far=Math.hypot(dx,dz),parts=Math.ceil(far/.085)
  for(let i=0;i<parts;i++){
    let x=who.x+dx/parts,z=who.z+dz/parts
    for(const s of solids){                               // push out of every circle
      const ox=x-s.x,oz=z-s.z,d=Math.hypot(ox,oz)
      if(d<s.r&&d>0){x=s.x+ox/d*s.r;z=s.z+oz/d*s.r}
    }
    const moved=Math.hypot(x-who.x,z-who.z),climb=Math.abs(ground(x,z)-ground(who.x,who.z))
    if(climb>Math.max(.038,1.5*moved)||ground(x,z)<.18)return  // too steep, or water
    who.x=x;who.z=z
  }
}
```

Three rules do all the work:

1. **Small steps.** A movement is cut into pieces of at most 8.5 centimetres. If the computer stutters and one picture has to cover a whole metre, she still tests every hand's breadth. She cannot tunnel through a wall.
2. **Not too steep.** The next height may differ by at most 1.5 times the distance. That is about 56 degrees. The `.038` lets her cross tiny steps, however short the piece.
3. **Not into the water.** Below 0.18 metres there is no ground to stand on.

The real `stepBody` in [stride.js](../src/cast/stride.js) adds one kindness:

<!-- code: src/cast/stride.js -->
```js
if(!test(u,v)&&!test(u,z))test(x,v)
```

If the diagonal way is blocked, it tries only sideways, then only forwards. So she slides along a wall and does not stick to it. `veer` goes further. It looks 1.7 metres ahead and takes the smallest turn that is free. Railings and river banks lead her along.

## Solid things are circles

There is no physics engine. A tree, a rock, a lamp, a wall is one circle or a row of circles on the ground. Every builder gets a function called `block` and uses it when it places something solid:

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

`r` is the radius of the thing. The game adds 32 centimetres for her own body, so that later she can be treated as a point. `top` lets her jump over low things and land on them. `over` says from which height she can fly across.

Then `stepBody` moves her out of a circle. First it pushes, by the amount she is inside:

<!-- code: src/cast/stride.js -->
```js
for(const o of obstacles){
  if(Math.abs(u-o.x)>=o.r||Math.abs(v-o.z)>=o.r||feet>o.top||open&&feet>o.over)continue
  const d=Math.hypot(u-o.x,v-o.z)
  if(d>=o.r||d<1e-7)continue
  const push=Math.min(o.r-d,Math.hypot(dx,dz)/steps)/d
  u+=(u-o.x)*push;v+=(v-o.z)*push
}
```

And if a step would still bring her deeper in, it is refused. Note the word "deeper". If she should ever stand inside a circle, because a door closed on her, each step that leads out is allowed. She can never be trapped.

Why circles? They need one square root, they have no corners to get caught on, and you slide around them by nature. The price is that a long wall needs many of them, or a stricter floor (the inside of the rooms ends where the floor function answers -3).

The danger is that the circles and the picture drift apart. So a small program, [check-rocks.js](../src/scenes/check-rocks.js), builds the crater without a browser and measures: hardly any stone stands out of its circles, no rock narrows a path, and every place can be reached.

<!-- code: src/scenes/check-rocks.js -->
```js
assert(solid.length>700&&solid.length<1100,'too many circles for a phone, or some are missing: '+solid.length)
for(const o of solid)assert(trail(o.x,o.z)-o.r>1.15,'a rock narrows the path at '+o.x.toFixed(1)+', '+o.z.toFixed(1))
```

If you build with an AI assistant or in a team, write such checks early. They notice in a second what you would notice in a week.

## Rooms and floors

A throne hall has steps and a platform. Those are heights too, so a room has its own small floor function:

<!-- code: src/throne-ground.js -->
```js
export function throneFloor(x,z){
  const {floor,half,door,back,dais:d}=throne,a=abs(x)
  if(a>half||z>door||z<back)return -3
  if(z<=d.from&&a<=d.half)return floor+d.up
  if(z<=d.foot&&a<=d.stairs)return floor+d.up*(d.foot-z)/(d.foot-d.from)
  return floor
}
```

Outside the walls it answers -3, and walking stops by itself. On the platform it is higher by `up`. On the stairs it is a slope from one to the other: a ramp for the feet, with real steps drawn above it.

The numbers (`half`, `door`, `dais`) live in the same file, and the builder of the hall uses them as well. Move the door in one place, and both the wall and the feet know it. `ground` simply asks first where you are:

<!-- code: src/route.js -->
```js
export function ground(x,z){
  if(overland)return overland.ground(x,z)
  if(below)return below==='throne'?throneFloor(x,z):below==='train'?trainFloor(x,z):vaultFloor(x,z)
  if(region===4&&z<=-47){const y=palaceFloor(x,z);if(y!==null)return z>-56?Math.max(y,seabed(x,z)):y}
  return seabed(x,z)
}
```

## The long road

The fourteen lands are separate places. There is also one continuous land that joins them, 784 by 584 metres, with real distances to walk. In the game this road is finished but closed at the moment (`openRoad` in [network.js](../src/adventure/network.js) is `false`), because the lands are visited scene by scene. In the explorer you can walk it: choose `road`.

![Rolling green land with many trees, a dirt road, a golden armillary sphere on a stone base and blue mountains](images/ground-road.jpg)

It begins as a list. Each land is a point on the map with a radius, each connection is a pair with a way to travel:

<!-- code: src/adventure/network.js -->
```js
export const connections=[
  [3,2,'sky'],[3,1,'sky'],[1,0,'sky'],[1,12,'sky'],[12,4,'sea'],[12,0,'walk',4,3],
  [4,5,'sea'],[5,0,'rail'],[0,2,'walk',1,0],[2,8,'walk',4,3],[0,8,'walk',4,0],
  [8,7,'sky'],[7,6,'walk',2,3],[8,6,'walk',2,1],[0,10,'walk',2,0],[10,6,'walk',2,4],
```

The roads are curves with one gentle bend. The heights again come from a grid, 2 metres per cell this time, and there are three decisions for each cell:

<!-- code: src/adventure/landscape.js -->
```js
const d=road[k],land=ease(-13,19,shelf+6*fold)*coast
const grade=5+.95*sin(x*.047+z*.035)+1.45*cos(z*.051)+.6*sin(.089*x-.02*z)
const hills=1+4.5*fold+2*sin(z*.21)+6*cos(.04*x+.057*z)
const wild=-2+land*(grade+2+max(-3,hills)*ease(8,32,d))
height[k]=grade+(wild-grade)*ease(4.6,20,d)
```

- `grade` is a calm surface that follows the road. It never varies by more than about 3 metres.
- `wild` is the free land with real hills. `land` lets it sink into the sea away from all gates.
- The last line chooses. Within 4.6 metres of a road the ground is calm, beyond 20 metres it is wild.

So you get wild hills and still a road on which a cart could drive. The road cuts through a hill by itself, and crosses the sea as a causeway.

Each cell also remembers its nearest land, the second nearest, and how close the two are. Turf, soil, trees and light are mixed from these. You walk out of autumn into snow and never cross a line.

Everything else that this chapter taught comes back: the same triangle rule for reading the grid, a map of distances to the ways, circles for solid things. The sizes differ, the ideas do not.

## Build your own island

Here is the whole island of this chapter in one page. Everything except the page goes into a file called `land.js`, with `import * as T from 'three'` as its first line. The order matters: dice, shape, path, sample, mesh, walk. The dice and the path are still missing:

<!-- code: example -->
```js
export function random(seed){
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
}
```

<!-- code: example -->
```js
const size=100,cells=200,step=size/cells                  // one value every 50 cm
const curve=new T.CatmullRomCurve3([[2,40],[-4,24],[6,10],[-2,-6],[8,-24]]
  .map(([x,z])=>new T.Vector3(x,0,z)))
const stones=curve.getSpacedPoints(Math.ceil(curve.getLength()*2))

// For each grid point: how far is it to the path?
const distance=new Float32Array((cells+1)**2).fill(12)
for(const p of stones)for(let j=-24;j<=24;j++)for(let i=-24;i<=24;i++){
  const u=Math.round((p.x+size/2)/step)+i,v=Math.round((p.z+size/2)/step)+j
  if(u<0||v<0||u>cells||v>cells)continue
  const k=v*(cells+1)+u
  distance[k]=Math.min(distance[k],Math.hypot(u*step-size/2-p.x,v*step-size/2-p.z))
}
```

And the page itself:

<!-- code: example -->
```js
import * as T from 'three'
import {land,ground,walk} from './land.js'

const renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(innerWidth,innerHeight)
renderer.toneMapping=T.ACESFilmicToneMapping
document.body.append(renderer.domElement)

const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,innerWidth/innerHeight,.1,400)
scene.background=new T.Color(0xa9cdea)
scene.add(new T.HemisphereLight(0xc4ddff,0x6c6a4c,1.7))
const sun=new T.DirectionalLight(0xffe3b8,3.6)
sun.position.set(-26,30,14)
scene.add(sun,land())
const sea=new T.Mesh(new T.PlaneGeometry(400,400).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x3b8fae}))
scene.add(sea)

const me={x:-3.4,z:26,yaw:-.45},keys={}
addEventListener('keydown',e=>keys[e.key]=true)
addEventListener('keyup',e=>keys[e.key]=false)
renderer.setAnimationLoop(()=>{
  me.yaw+=((keys.ArrowLeft||0)-(keys.ArrowRight||0))*.03
  const go=((keys.ArrowUp||0)-(keys.ArrowDown||0))*.09
  if(go)walk(me,-Math.sin(me.yaw)*go,-Math.cos(me.yaw)*go)
  camera.position.set(me.x,ground(me.x,me.z)+1.6,me.z)
  camera.rotation.set(0,me.yaw,0)
  renderer.render(scene,camera)
})
```

You walk with the arrow keys. In [chapter 9](09-grass-trees-and-flowers.md) this island gets its grass and trees:

![A small green island in a blue sea with a winding brown path and round trees with shadows](images/ground-example-island.jpg)

## Try it

1. In [route.js](../src/route.js), find `let y=3.2+31*smooth(-8,88,z)` and change `31` to `12`. Reload Lake Aster. You start low, and the great view is gone. Height at the start is worth more than any detail.
2. In the same file, set the roads of Lake Aster (the last block in `setRegion`) to bend differently: change `[-8.5,52]` to `[8,50]`. The earth, the grass and the stones along the path all move with it.
3. In [castle-data.js](../src/realms/castle-data.js), change `9` to `9+Math.sin(z*.2)`. Her feet follow, but the floor of the castle does not, because its builder expects a level court. Now you know what "one function for everything" protects you from.
4. In [meadow.js](../src/scenery/meadow.js), change the `.59` in the line with `float border` to `0`, and the two other factors as well. The path gets a clean edge and at once looks like plastic.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| Feet sink into slopes, things float by a few centimetres | The height is mixed from four corners, the mesh has two triangles | Use the three corners of the triangle you are in |
| Trees change place on every visit | `Math.random()` | Your own dice with a fixed seed |
| The hills look like an egg box | One or two waves with the same length | Four or more waves, crossing each other, each smaller than the last |
| A sharp ring around a flat place | The height jumps from "flat" to "free" | Blend over a wide zone, or pull the sampled position as `shaped` does |
| The path looks like a ribbon | The edge follows the distance exactly | Add noise to the distance before you compare it |
| She runs through a thin wall when the game stutters | One large step | Cut the movement into pieces smaller than the thinnest thing |
| She sticks to walls | A blocked step is dropped completely | Try the two directions separately |
| Fine lines flicker on a cliff | A few triangles are stretched over the whole wall | Build the wall as its own mesh, or paint it by world position ([chapter 8](08-materials-without-images.md)) |
| Cracks with sky between terrain tiles | Neighbours have different triangles along the shared edge | Decide by an error that both sides share, or hang a hem below the edge |

**Next:** [5. Light and shadow](05-light-and-shadow.md)
