# 8. Materials without image files

There is no picture of stone in this repository, no photo of wood, no texture of roof tiles. All surfaces of the lands are computed while the game starts or while it draws. This chapter shows the three tools behind that (one noise picture, small drawings on a canvas, and patterns written as formulas) and contains a library of eight pieces you can copy.

![A castle wall of dark stone blocks at night with torches, stained glass windows and wide floor slabs](images/ground-wall.jpg)

**In short**

- One picture of noise, 512 by 512 pixels, made in code when a land is built, feeds almost every surface: stone, wood, snow, clouds, rust, moss.
- Patterns with edges (blocks, planks, tiles, slabs) are formulas. They are always sharp, never repeat visibly and need no memory.
- Things with an outline (leaves, grass, flowers, a sign) are drawn once on a canvas, like in a small drawing program.
- Patterns are laid by position in the world, in metres. So nothing needs hand-made texture coordinates, and a block has the same size everywhere.
- Each material gives two things: a colour and a height. The height tilts the light, and that is what makes stone look like stone.

**Files**

| File | What it does |
| --- | --- |
| [horizon.js](../src/scenery/horizon.js) | `noiseMap`, the one noise picture. Also painted clouds and far trees |
| [castle.js](../src/realms/castle.js) | `masonry`: stone, slate, wood, metal, cloth and rock in one material. `glazing`: stained glass |
| [village.js](../src/realms/village.js) | `surfacePaint`: plaster, timber, tiles, brick, lit rooms behind windows. `settMap`: cobbles |
| [palace.js](../src/scenes/palace.js) | Lacquer, gold, mother of pearl, white jade and scale roofs under water |
| [porcelain.js](../src/realms/porcelain.js) | The hide of the white elder dragon |
| [frost.js](../src/realms/frost.js) | Ice plates, snow, painted fir branches |
| [spring.js](../src/realms/spring.js) | Clay tiles, lacquered wood, moss and lawn |
| [throne.js](../src/scenes/throne.js) | A painted ceiling, a mural and an inlaid floor, drawn on canvases |
| [grove.js](../src/scenery/grove.js), [meadow.js](../src/scenery/meadow.js), [wood-flora.js](../src/realms/wood-flora.js) | Leaves, bark, grass and flowers |
| [real/light.js](../src/real/light.js) | Fine relief that every surface gets for free |

## Why no pictures?

A photo texture has a size. Come close and it gets blurry, step back and you see it repeat. It has the light of the day on which it was taken. And it has to be loaded: 50 good textures are easily 100 megabytes.

A formula has none of these problems. It also has something better. You can ask it questions. "Make moss, but only where it is damp, and only on the upper side." A photo cannot do that, because it does not know where it hangs.

The price is honest: you have to look at real stone and describe it. That is work, but it is the interesting kind.

## The one noise picture

Noise is a picture of soft, irregular blotches. A computer makes it by placing random numbers on a grid and blending between them. One grid looks like a blurred chessboard. Several grids on top of each other, each finer and weaker than the last, look like clouds, or rock, or rust.

This is the real function. The whole world hangs on these 17 lines:

<!-- code: src/scenery/horizon.js -->
```js
export function noiseMap(){
  const a=new Uint8Array(512*512*4)
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    let k=(i+j*512)*4,amp=126,n=0
    for(let s=16;s>=1;s/=2){
      const u=i/s,v=j/s,mask=512/s-1
      function at(x,y){return table[((x&mask)+251*(y&mask))&65535]}
      n+=amp*mix(mix(at(floor(u),floor(v)),at(floor(u)+1,floor(v)),frac(u)),mix(at(floor(u),floor(v)+1),at(floor(u)+1,floor(v)+1),frac(u)),frac(v))
      amp*=.52
    }
    a[k]=n;a[k+1]=seed()*255;a[k+2]=seed()*255;a[k+3]=255
  }
  let t=new T.DataTexture(a,512,512)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
```

Step by step:

- `for(let s=16;s>=1;s/=2)` runs five times. The blotches are 16, 8, 4, 2 and 1 pixels wide.
- `amp` is the strength. It starts at 126 and is multiplied by 0.52 each time, so each layer counts about half as much as the one before.
- `x&mask` makes the grid begin again at the right border. That is why the picture *tiles*: put two copies next to each other and there is no seam.
- Red holds the soft noise. Green and blue hold a separate random value for each pixel, hard and grainy. One picture, two characters.
- `RepeatWrapping` repeats it without end. `generateMipmaps` stores smaller and smaller copies, so that far surfaces do not sparkle.

The numbers come from a fixed seed, so rock and clouds look the same on every computer.

### What you can do with it

![Six strips made from the same noise: soft grey clouds, wood grain, meadow patches, sky with clouds, thin cracks, stars](images/ground-noise.jpg)

All six strips read the same picture. Only the reading differs:

| Strip | How it is read |
| --- | --- |
| Soft blotches | As it is |
| Wood grain | Stretched: 22 times finer across than along |
| Patches | Through a narrow `smoothstep`, which turns a soft hill into an island with a coast |
| Clouds | Two sizes added, then a wide `smoothstep` |
| Cracks | The thin line where the value is exactly one half: `abs(noise-.5)` |
| Stars | The brightest grains of the green channel |

Remember the second and the fifth. Stretching gives wood, brushed metal, rain marks and cloth. The line at one half gives cracks, veins in marble and seams in ice.

In this repository the picture is made once per land in [world.js](../src/world.js) and handed to every builder as `tex`. In the shaders it appears under many names, such as `grain`, `rockTex`, `seaGrit`, `strata` or `dayNoise`. It is always the same picture.

> **How often does it repeat?** If you read it with `p*.15`, one copy covers 1/0.15 = 6.7 metres. On a large wall you would see that. So read it at least twice with sizes that do not fit into each other (such as `.15` and `.0061`) and mix the results.

## Position instead of texture coordinates

Normally each corner of a model carries a texture coordinate, called UV, that says which point of the picture belongs there. Somebody has to make them. For thousands of walls built by code this would be a burden, and each box would stretch its picture differently.

So most materials here ask only: where in the world is this point, and which way does it face? The castle does it in two lines:

<!-- code: src/realms/castle.js -->
```glsl
bool level=n.y>.72;
vec2 p=level?wp.xz:vec2(n.x>n.z?wp.z:wp.x,wp.y),dent=vec2(0.);
```

`wp` is the position in the world, in metres. `n` is the direction of the surface. On floors (`level`) the pattern lies on `x` and `z`. On walls it stands on height and either `z` or `x`, whichever the wall runs along. That is all.

The benefits are large:

- A stone block has the same size on every wall, tower and stair.
- Rows run around corners at the same height, like real courses.
- A new box needs nothing. You place it and it is stone.

There is one condition. The object must not move, or the pattern slides over it while it moves. For moving things, use the position inside the object instead.

On round bodies, a hard choice between three directions leaves a visible edge. Then you read the pattern from all three sides and blend by direction. This is called *triplanar*. The dragon's hide does that:

<!-- code: src/realms/porcelain.js -->
```glsl
vec3 osN=normalize(localN);
vec3 blend=pow(abs(osN),vec3(6.));
blend/=max(.0001,dot(blend,vec3(1.)));
// …
vec4 relief=texture2D(hornRelief,p.zy)*blend.x
           +texture2D(hornRelief,p.xz)*blend.y
           +texture2D(hornRelief,p.xy)*blend.z;
```

`pow(…,6.)` keeps the zones of blending narrow. Without it, two patterns would lie over each other everywhere and look muddy. It costs three readings instead of one, so use it only where you need it.

## Colour is half of it, height is the other half

Look at a stone wall. You do not see it by its colour. You see it because each block catches light on one edge and throws a shadow at the other. A flat wall with a stone pattern looks like wallpaper.

So every material also computes a *height*, in metres, and tilts the normal by it. The normal is the direction that a surface claims to face, and the light believes it. The wall stays flat, only the light behaves as if it were not. This is called bump mapping.

To know how steep the height is, the shader compares neighbouring pixels. `dFdx` and `dFdy` give the change from this pixel to the next one. This is the version from Lanternwick:

<!-- code: src/realms/village.js -->
```glsl
const bumpTool=`
vec3 bumped(vec3 n,float h){
  vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,n),q=cross(n,a);float d=dot(a,r);
  float lim=.62*max(length(a),length(b));
  vec3 v=abs(d)*n-sign(d)*(clamp(dFdx(h),-lim,lim)*r+clamp(dFdy(h),-lim,lim)*q);
  return dot(v,v)>0.?normalize(v):n;
}`
```

`a` and `b` are the steps on the surface from one pixel to the next, `h` is the height. The result is `n`, leaning away from the rise. `lim` limits the slope, so a sharp step cannot throw a single black pixel. You will find the same idea in almost every file of this chapter.

And every surface of the lands gets a little relief for free. [real/light.js](../src/real/light.js) adds two sizes of noise, up to 7.5 and 2 centimetres high, to nearly all materials:

<!-- code: src/real/light.js -->
```glsl
float realHeight(vec3 p,vec3 n){
  vec3 w=abs(n);
  vec2 q=w.y>.55?p.xz:w.x>w.z?p.zy:p.xy;
  return texture2D(dayNoise,q*.19).r*.075+texture2D(dayNoise,q*.83+.4).r*.02;
}
```

A material can ask for more or less through `material.userData.bump`: the castle takes 1.25, polished jade 0.35. That is why nothing here looks like plastic, not even a plain coloured box. See [chapter 6](06-painted-surfaces.md) for the full recipe.

## How a pattern gets into three.js

You do not have to write a whole material. three.js lets you change the shader of its own materials before it is used, with `onBeforeCompile`. You replace a marked line with that line plus your own. Light, shadows and fog keep working.

```mermaid
flowchart LR
  A["Lambert material of three.js"] --> B["your colour, after color_fragment"]
  B --> C["your height, after normal_fragment_maps"]
  C --> D["light, shadow, fog"]
```

Here is a small tool that does this for any recipe. All examples below use it:

<!-- code: example -->
```js
const helpers=/* glsl */`
  uniform sampler2D noiseMap;
  varying vec3 vPlace,vFacing;                            // metres and direction in the world
  float cloud(vec2 p){return texture2D(noiseMap,p).r;}    // soft noise, 0 to 1
  float grit(vec2 p){return texture2D(noiseMap,p).g;}     // a random value for each texel
  float dice(vec2 cell){return fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);}
  // Lay the pattern on the side this surface shows us.
  vec2 lay(vec3 p,vec3 n){n=abs(n);return n.y>.7?p.xz:n.x>n.z?p.zy:p.xy;}
  // Tilt the normal as if the surface had this height, in metres.
  vec3 relief(vec3 n,float h,vec3 seen){
    vec3 px=dFdx(-seen),py=dFdy(-seen);
    vec3 a=cross(py,n),b=cross(n,px);float d=dot(px,a);
    return normalize(abs(d)*n-sign(d)*(dFdx(h)*a+dFdy(h)*b));
  }
`
export function painted(noise,recipe,options={}){
  const material=new T.MeshLambertMaterial(options)
  material.onBeforeCompile=shader=>{
    shader.uniforms.noiseMap={value:noise}
    shader.vertexShader='varying vec3 vPlace,vFacing;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`#include <project_vertex>
        vPlace=(modelMatrix*vec4(transformed,1.)).xyz;
        vFacing=mat3(modelMatrix)*objectNormal;`)
    shader.fragmentShader=helpers+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float height=0.;vec3 colour=diffuseColor.rgb;
        {${recipe}}
        diffuseColor.rgb=colour;`)
      .replace('#include <normal_fragment_maps>','normal=relief(normal,height,vViewPosition);')
  }
  material.customProgramCacheKey=()=>recipe               // one program for each recipe
  return material
}
```

What it gives you inside a recipe: `vPlace` (where, in metres), `vFacing` (which way), `lay` (the flat coordinates), `cloud`, `grit` and `dice` (three kinds of chance), and two variables to fill, `colour` and `height`.

Two traps are already handled here:

- `customProgramCacheKey` tells three.js that materials with different recipes need different programs. Without it, your second material may silently get the shader of the first.
- Each piece of shader code ends with a line break. Lines such as `#define` must begin on a line of their own.

## Stone

![A half-timbered street at dusk: plaster, timber, tiled roofs, cloth awning and a square of cobbles](images/ground-town.jpg)

Blocks are a grid with every second row moved by half a block. `floor` says which block you are in, `fract` says where in the block. The distance to the nearest edge is the joint.

<!-- code: example -->
```js
export const stoneWall=/* glsl */`
  vec2 q=lay(vPlace,vFacing),size=vec2(.92,.42);          // one block, in metres
  float course=floor(q.y/size.y);
  q.x+=course*.46;                                        // every second course is shifted by half a block
  vec2 cell=floor(q/size),f=fract(q/size);
  vec2 edge=min(f,1.-f)*size;                             // metres to the nearest joint
  float rough=cloud(q*.55),own=dice(cell);
  float block=smoothstep(.006,.034,min(edge.x,edge.y)+(rough-.5)*.035);
  vec3 stone=mix(vec3(.21,.2,.19),vec3(.36,.33,.28),own)*(.55+.9*rough);
  stone*=.88+.24*grit(q*.9);
  colour=mix(vec3(.075,.07,.062),stone,block);
  height=block*(.022+.014*own)+rough*.03;`
```

The order matters, and it is the same for every pattern in this chapter:

1. **Cut** the wall into cells.
2. **Give each cell its own dice.** `own` changes the tone from block to block. This one line does more than any other.
3. **Measure** the distance to the edge, in metres. Not in parts of a cell, otherwise wide blocks get wide joints.
4. **Disturb** that distance with noise. Real corners are broken.
5. **Colour** and **height** from the same values, so that light and paint agree.

The castle does exactly this and then goes on. These are its lines for tone, joint and wear:

<!-- code: src/realms/castle.js -->
```glsl
tile+=.06*(grain-.5);
vec2 id=floor(tile),f=fract(tile)-.5,gap=(.5-abs(f))/size;
float chip=texture2D(rockTex,p*.83+.3).r,tone=texture2D(rockTex,id*.039+.017).r,age=texture2D(rockTex,id*.071+.61).r;
// Corners break away in chips, so no two joints are the same width.
float joint=min(gap.x,gap.y)-.085*max(0.,chip-.44)-.03*smoothstep(.12,.0,max(gap.x,gap.y));
float seam=(1.-smoothstep(.006,.032,joint))*aa,worn=(1.-smoothstep(.02,.115,joint))*aa;
dent=(gap.x<gap.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y)))*worn*.8;
diffuseColor.rgb*=(.5+.5*grain+.95*(tone-.2))*(1.-.7*seam)*(1.+.3*worn*(1.-seam));
diffuseColor.rgb*=mix(vec3(1.),age>.56?vec3(1.22,.98,.86):vec3(.86,.97,1.12),aa*.7);
```

`chip` breaks the corners, and `worn` makes the area beside each joint a little lighter, because edges are touched and rained on. `age` turns some blocks warm and others cool. Then it adds what time does to a wall:

<!-- code: src/realms/castle.js -->
```glsl
// Rain drags soot down the face and leaves pale lime behind.
float run=texture2D(rockTex,vec2(p.x*.23,p.y*.014)).r,lime=texture2D(rockTex,vec2(p.x*.61+.4,p.y*.032)).r;
diffuseColor.rgb*=.68+.62*run;
diffuseColor.rgb+=vec3(.045,.04,.05)*smoothstep(.57,.76,lime);
diffuseColor.rgb*=wp.y>8.9?.7+.3*smoothstep(8.98,11.3,wp.y):1.;
```

`run` is noise read with `.23` across and `.014` down. It is stretched 16 times, and so it becomes streaks of soot that run down. The last line darkens the bottom two metres, where dirt splashes up. None of this is random decoration. Each line answers the question "what happened here?"

### Slabs, cobbles and cracks: cells without a grid

Natural stones have no rows. For them, scatter one point in each cell of a grid and ask for each pixel which point is nearest. The areas that belong to one point are called *Voronoi cells*. They look like cobbles, dry mud, giraffe skin or ice.

<!-- code: example -->
```js
export const cobbles=/* glsl */`
  vec2 q=vPlace.xz/.34,cell=floor(q);
  float first=9.,second=9.;vec2 mine;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){           // look into the nine cells around
    vec2 c=cell+vec2(i,j),seat=c+.5+.36*(vec2(dice(c),dice(c+7.))-.5)*2.;
    float d=length(q-seat);
    if(d<first){second=first;first=d;mine=c;}else second=min(second,d);
  }
  float joint=second-first,worn=cloud(vPlace.xz*.5);      // 0 where two stones meet
  float stone=smoothstep(.05,.2,joint);
  colour=mix(vec3(.05,.045,.035),mix(vec3(.2,.19,.2),vec3(.36,.31,.26),dice(mine))*(.6+.8*worn),stone);
  height=.034*smoothstep(0.,.5,joint)+worn*.012;`
```

The trick is `second-first`. Where the nearest and the second nearest point are equally far away, two stones meet. That is the joint.

The loop looks into nine cells for each pixel. That is fine for one floor. For a whole town it is better to compute it once and keep it. `settMap` in [village.js](../src/realms/village.js) does that: a tiling picture of 1024 pixels (512 on phones), with the dome of the stone in red and its dice in green. Ice plates in [frost.js](../src/realms/frost.js) and the scales of the dragon are made in the same way.

![Close view of the white dragon: rows of pearly scales with grooves between them beside a smooth folded belly](images/ground-hide.jpg)

The file of the dragon is called `porcelain.js`, but there are no plates in it. It holds the hide: a picture of 384 by 384 with 16 cells in each direction. It stores the slope in red and green, the height in blue and the tone in alpha. To tilt the light, the shader compares the height of neighbouring pixels. The stored slope is not used here.

## Wood

Wood is stretched noise plus boards.

<!-- code: example -->
```js
export const planks=/* glsl */`
  vec2 q=lay(vPlace,vFacing);
  float plank=floor(q.y/.18),own=dice(vec2(plank,3.));
  float along=q.x+own*2.4,piece=floor(along/2.4);         // each plank is 2.4 m long
  float tone=dice(vec2(plank,piece));
  vec2 f=vec2(fract(along/2.4)*2.4,fract(q.y/.18)*.18);
  float gap=min(min(f.y,.18-f.y),min(f.x,2.4-f.x));
  float grain=cloud(vec2(q.x*.07+tone*7.,q.y*1.9));       // 27 times longer than wide
  float fibre=cloud(vec2(q.x*.3,q.y*9.)+tone);
  float board=smoothstep(.002,.009,gap);
  colour=mix(vec3(.17,.075,.03),vec3(.43,.235,.105),grain*.7+tone*.35)*(.7+.6*fibre);
  colour*=mix(.16,1.,board);
  height=board*.012+fibre*.006;`
```

`q.x*.07` and `q.y*1.9`: along the board one blotch is 27 times as long as it is wide. That is grain. `tone*7.` moves the reading to another part of the picture for each board, otherwise the grain would run through all of them like a printed film.

For a door the boards should stand upright. You do not need a second recipe. Swap the two coordinates, as the complete page further down does: `lay(…).yx`.

In Lanternwick the beams know more. When the builder makes a box of timber, it writes into each corner how far along the beam it is, how long the beam is and what kind of surface it has:

<!-- code: src/realms/village.js -->
```js
m.onBeforeCompile=s=>{
  s.uniforms.grain={value:tex};s.uniforms.villageTime=clock
  s.vertexShader='attribute vec4 surf;varying vec4 sf;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsf=surf;')
  s.fragmentShader=s.fragmentShader
    .replace('void main() {',surfaceTools+'\nvoid main() {')
    .replace('#include <color_fragment>','#include <color_fragment>\n'+surfacePaint)
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(sf.x>.5)normal=bumped(normal,relief*(1.-smoothstep(24.,70.,length(vViewPosition))));')
```

`surf` is an attribute with four numbers: kind, position along, position across, seed. So the grain follows each beam even if it leans, and there can be an oak peg exactly at each end. One material paints plaster, timber, tiles, brick, fieldstone, cloth and windows. `kind` chooses. For the graphics card, a whole street is then one single object. See [chapter 13](13-buildings-and-props.md).

![Close view of a half-timbered wall: cracked plaster with bricks showing, dark beams, painted shutters, a warm room behind the panes](images/ground-window.jpg)

In this picture you can see how far rules carry. Where plaster has fallen off, there are bricks behind it, because the plaster formula contains a brick formula and shows it where a noise is above a limit.

## Roof tiles

A tile roof has two features: rows that overlap, and a curve across each tile.

<!-- code: example -->
```js
export const roofTiles=/* glsl */`
  vec3 n=normalize(vFacing);
  vec2 q=vec2(vPlace.x,vPlace.z/max(n.y,.2))/vec2(.26,.34);  // metres along the slope, not on the map
  float row=floor(q.y);
  vec2 cell=vec2(floor(q.x),row),f=fract(q);
  float own=dice(cell),across=abs(f.x-.5)*2.;
  float bow=1.-across*across;                             // each tile is a low arch
  float lip=smoothstep(1.,.93,f.y);                       // its lower edge drops to the next row
  colour=mix(vec3(.05,.085,.16),vec3(.11,.17,.27),own)*(.7+.6*cloud(q*.21));
  colour*=(.45+.55*bow)*mix(.35,1.,lip)*mix(.55,1.,smoothstep(0.,.16,f.y));
  height=bow*.045+f.y*.025*lip;`
```

The first line needs a word. If you laid the pattern by `x` and `z` on a slope, the tiles would be too long, because you would measure them on the map and not on the roof. Dividing by the upward part of the normal gives the true length along the slope.

`lip` is the lower edge of each tile, where it ends above the next row. There is a dark line under it. With that shadow the eye believes in thickness.

![A curved roof of the inn in Hanamori with rows of blue clay tiles, moss in places, above lit paper windows](images/ground-roof.jpg)

The roofs of Hanamori use the coordinates of the roof itself, because those roofs are curved. Each tile is 62 by 47 centimetres. `cover` is the round tile over the joint:

<!-- code: src/realms/spring.js -->
```glsl
float u=vCraft.x/.62,x=abs(fract(u)-.5)*2.,row=vCraft.y/.47,s=fract(row),cover=1.-smoothstep(.43,.46,x);
float aa=1.-smoothstep(.16,.55,fwidth(u)),ab=1.-smoothstep(.16,.6,fwidth(row));
// …
c*=1.-.62*aa*(1.-smoothstep(.0,.15,abs(x-.5)));
c*=1.-.55*ab*(1.-smoothstep(.0,.13,s));
```

Note `fwidth`. It says how much a value changes from one pixel to the next. When a tile gets as small as a pixel, `aa` goes to 0 and the pattern fades into its average colour. Without this, far roofs would flicker while you walk. Do it for every pattern with hard edges.

## Cloth, metal, gold, pearl

Some smaller recipes, each in one or two lines:

| Material | What makes it | Where |
| --- | --- | --- |
| Cloth | Broad folds: a sine, bent by noise. A fine weave: two fast sines crossed, faded out at a distance | `masonry`, kind 5 |
| Rusty iron | Two noises added, and where they are high, brown instead of grey and no shine | `masonry`, kind 4 |
| Bronze | The same, but green in the pits. The shader recognises bronze by its colour | `masonry`, kind 4 |
| Lacquer | Nearly even colour, a little grain, very low relief (0.3) | `finery` |
| Gold | Its own light, more at the edges where you look along the surface | `finery`, `gilt` |
| Mother of pearl | Three cosines, shifted by a third, over the viewing angle: a small rainbow | `finery`, `nacre` |
| White jade | Two noises for green clouds, and a vein where their mix is one half | `buildPalace`, `jade` |

Gold is worth a closer look, because everybody tries it first with a yellow colour and is disappointed. Metal has no colour of its own to speak of. It mirrors. A real mirror is expensive, but the eye accepts a hint: bright at the edges, dark in front.

<!-- code: src/scenes/palace.js -->
```glsl
const sheen=(tone,k)=>`{float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);totalEmissiveRadiance+=${tone}*f*${k};}`
```

`dot(normal, view)` is 1 where you look straight at the surface and 0 at its rim. Turned round and squared, it gives a line of light along every edge. Pearl does the same with a colour that changes with the angle.

## Windows with somebody at home

A window at dusk is the cheapest way to make a place feel lived in. The simplest one is a warm rectangle. It looks like a sticker. Two things make it a room: bars in front, and depth behind.

<!-- code: example -->
```js
export function glowingWindow(noise,width=1.2,height=1.6){
  const material=new T.ShaderMaterial({
    uniforms:{noiseMap:{value:noise},size:{value:new T.Vector2(width,height)}},
    vertexShader:/* glsl */`
      varying vec3 vAt,vRay;
      void main(){
        vAt=position;
        vRay=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;  // from your eye, in window space
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:/* glsl */`
      uniform sampler2D noiseMap;uniform vec2 size;
      varying vec3 vAt,vRay;
      void main(){
        // A box behind the glass: wider and higher than the window, 2 m deep.
        vec3 room=vec3(size*.5+.35,2.);
        vec3 far=(sign(vRay)*room-vec3(vAt.xy,0.))/vRay;
        far.z=-room.z/vRay.z;
        float t=min(min(abs(far.x),abs(far.y)),far.z);    // the wall this ray meets first
        vec3 hit=vec3(vAt.xy,0.)+vRay*t;
        float deep=-hit.z/room.z;
        vec3 wall=t==far.z?vec3(.95,.5,.2):hit.y<0.&&t==abs(far.y)?vec3(.3,.13,.05):vec3(.75,.36,.14);
        float lamp=1./(.35+dot(hit-vec3(.2,.45,-1.2),hit-vec3(.2,.45,-1.2)));
        vec3 light=wall*lamp*2.6*(.8+.4*texture2D(noiseMap,hit.xy*.2).r);
        light*=1.-.35*deep;
        // Frame and glazing bars, painted in metres.
        vec2 edge=size*.5-abs(vAt.xy),bar=abs(vec2(vAt.x,mod(vAt.y+.27,.54)-.27));
        float wood=max(1.-smoothstep(.06,.066,min(edge.x,edge.y)),1.-smoothstep(.018,.023,min(bar.x,bar.y)));
        gl_FragColor=vec4(mix(light,vec3(.05,.025,.014),wood),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  return new T.Mesh(new T.PlaneGeometry(width,height),material)
}
```

There is no room. The window is one flat rectangle. For each pixel, the shader follows your line of sight through the glass until it meets a wall of an imaginary box: left or right, floor or ceiling, or the back. Then it paints that spot, with light from an imaginary lamp. When you walk past, the inside moves behind the frame just as a real one would. This is called *interior mapping*.

In Lanternwick the back wall also has shelves, jars, a dresser and framed pictures, and each pane is slightly tilted so that the view breaks between them. Look for `kind==6.` in [village.js](../src/realms/village.js).

The palace in the deep has no rooms behind its windows. There, a crossed lattice in front of a warm glow is enough, because you see it from further away. Choose the effort by the distance.

## Drawings on a canvas

Formulas are good at patterns. They are bad at a maple leaf. For everything with an outline, the browser already has a drawing tool: the canvas. You draw once, then use the result as a texture.

![Drawings made by code: a row of clouds, grey fir trees, grass, flowers, snowy branches, bark, leaves, coral fans and ferns](images/ground-canvases.jpg)

These are the actual drawings of five lands. All of them are made by code when a land is built. Here is the complete list for the public files:

| Drawing | Size | File and function |
| --- | --- | --- |
| Clouds around the horizon | 2048 × 256 | [horizon.js](../src/scenery/horizon.js) `cumulus` |
| Eight trees for far woods | 1024 × 256 | [horizon.js](../src/scenery/horizon.js) `timberline` |
| Cloud banks of the coast | 1024 × 768 | [daylight.js](../src/scenery/daylight.js) |
| Four tufts of maple leaves, bark | 1024 × 1024, 512 × 512 | [grove.js](../src/scenery/grove.js) `paints` |
| Three grasses, seed heads, four flowers | 1024 × 512 | [meadow.js](../src/scenery/meadow.js) `atlas` |
| Leaf spray for shrubs | 256 × 256 | [scenes/aster.js](../src/scenes/aster.js) |
| Leaves, needles, petals of the long road | 1024 × 1024 | [road-forest.js](../src/adventure/road-forest.js) `sprays` |
| Leaf sprays, sedge, bluebells, fern | 1024, 768 and 256 square | [wood-flora.js](../src/realms/wood-flora.js) |
| A fir and eight snowy branches | 128 × 256, 1024 × 512 | [frost.js](../src/realms/frost.js) |
| Coral fans | 1024 × 1024 | [deep.js](../src/scenery/deep.js) |
| Markings of the great ray | 2048 × 2048 | [tidewing.js](../src/scenery/tidewing.js) |
| A star chart | 1024 × 700 | [starwatch.js](../src/scenery/starwatch.js) |
| Glowing feather leaf of the World Tree | 256 × 256 | [worldtree.js](../src/scenery/worldtree.js) |
| The sign of Daisy Cape | 768 × 208 | [scenes/rail.js](../src/scenes/rail.js) |
| Ceiling, mural and floor of the throne hall | 1024 × 2560, 2048 × 1120, 1232 × 2006 | [throne.js](../src/scenes/throne.js) `sheetOf` |
| The soft round shadow under small things | 128 × 128 | [shade.js](../src/cast/shade.js) |

A few pictures need more care than a canvas gives. They are written pixel by pixel into an array and handed over as a `DataTexture`: the noise itself, the cobbles of Lanternwick, the ice plates, the hide of the dragon, and the leaves of [village-leaves.js](../src/realms/village-leaves.js) and [spring-air.js](../src/realms/spring-air.js).

The sign is a good first exercise, because it is so short. It is a rectangle, a frame, two lines of text, and then 46 chips of rust:

<!-- code: src/scenes/rail.js -->
```js
c.fillStyle='#f3ead6';c.textAlign='center';c.textBaseline='middle';c.font='700 88px Georgia,serif'
c.fillText('DAISY CAPE',384,90,680);c.font='italic 34px Georgia,serif';c.fillText('Cobalt Line · trains on the tide',384,158,640)
for(let i=0;i<46;i++){
  // Chips cluster at the rim, each with a rusty heart.
  const a=r(),edge=r()<.75,px=edge?(r()<.5?r()*26:742+r()*26):r()*768,py=edge?a*208:r()*208,s=2+r()*r()*13
  for(const [q,f] of [['#e8e0cc',1],['#6b3a22',.72],['#3b2219',.4]]){c.fillStyle=q;c.beginPath();c.ellipse(px,py,s*f,s*f*(.6+.5*a),a*3,0,7);c.fill()}
}
map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
```

Three quarters of the chips sit at the rim, where enamel breaks first. Each chip is drawn three times: pale ground, brown ring, dark heart.

The moons are not in the list. They are drawn by shaders, in the sky itself or on a square of their own: a circle with light from one side and noise for the seas. And there is one exception to the rule of this chapter: the faces of the traders in Lanternwick. They are a small painting, not code, packed as text into [trader-face.js](../src/realms/trader-face.js).

### A leaf card

<!-- code: example -->
```js
export function leafCard(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256
  const c=canvas.getContext('2d'),rand=random(12)
  for(let i=0;i<70;i++){
    const angle=i*2.4,far=10+92*Math.sqrt(i/70)           // 2.4 radians: leaves never line up
    c.save()
    c.translate(128+far*Math.cos(angle),128+far*Math.sin(angle))
    c.rotate(angle+(rand()-.5)*1.4)
    const light=62+rand()*30
    c.fillStyle=`hsl(${84+rand()*22} 46% ${light}%)`
    c.beginPath();c.moveTo(-17,0)
    c.quadraticCurveTo(0,-14,20,0);c.quadraticCurveTo(0,14,-17,0);c.fill()
    c.strokeStyle='#ffffff55';c.lineWidth=1.4
    c.beginPath();c.moveTo(-15,0);c.lineTo(17,0);c.stroke()
    c.restore()
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace                     // these numbers are colours for the eye
  return texture
}
export function leafMaterial(map){
  const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.4,alphaToCoverage:true})
  material.onBeforeCompile=shader=>{
    // Clear texels are black. Divide them out, or every leaf gets a dark rim.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb/=max(diffuseColor.a,.1);')
      // three.js turns the normal round on the back of a card. A crown must not flicker like that.
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);')
  }
  return material
}
```

Two details carry over to every drawing:

**The golden angle.** `i*2.4` turns by 2.4 radians for each leaf. This is how sunflowers place their seeds. No two leaves ever line up, and the disc fills evenly without any chance.

**Draw in grey if you want many colours.** Most leaf drawings of the game are grey, as you see above. The colour comes from the corners of the mesh, multiplied with the picture. So one drawing serves a red maple, a yellow one and a green one. The source calls them "neutral pigments".

## Edges: alphaTest and its problems

A leaf card is a rectangle, most of it clear. `alphaTest: .4` throws away every pixel whose opacity is below 0.4. This is much better than real transparency for plants. The graphics card does not have to sort anything, and leaves cast proper shadows. But you will meet three problems.

**Dark rims.** Clear pixels of a canvas are black. When the picture is made smaller, black mixes into the edges of the leaves. The cure is one division in the shader:

<!-- code: src/scenery/grove.js -->
```glsl
if(diffuseColor.a<mix(.4,.26,smoothstep(5.,46.,footprint))+.75*(1.-smoothstep(.08,.3,slant)))discard;
diffuseColor.rgb/=diffuseColor.a;
```

The maples mark their picture as *premultiplied* (colour already multiplied by opacity, `premultiplyAlpha = true`). Dividing by the opacity gives the clean leaf colour back, however much clear space was mixed in. Our `leafMaterial` uses the same division on a normal picture. That makes the very edge of a leaf a little too bright, which hardly shows. Another cure is to fill the clear pixels with leaf colour before drawing. The cherry trees do it that way.

**Jagged edges.** A pixel is in or out, nothing between. `alphaToCoverage: true` helps when antialiasing is on: the card then covers one, two, three or four of the four samples of a pixel. You get soft edges without sorting.

**Trees that get thin at a distance.** The smaller copies of a picture are averages. A thin leaf next to clear space becomes half clear and falls below the limit. Whole crowns vanish. The cherry trees make their small copies by hand and correct each one until just as many pixels pass as in the large picture:

<!-- code: src/realms/spring-air.js -->
```js
const covered=(d,g,s)=>{let c=0;for(let i=3;i<d.length;i+=4)if(d[i]*s>cutoff)c++;return c/(g*g)}
const goal=[0,1,2,3].map(()=>covered(src,size,1))[0]
while(true){
  let s=1
  if(size<res&&size>8){let a=.4,b=5;for(let i=0;i<9;i++){s=(a+b)/2;covered(src,size,s)>goal?b=s:a=s}}
  const out=new Uint8Array(size*size*4)
```

`covered` counts how much of the picture passes. Then a search in nine halvings finds the factor `s` that brings the count back to `goal`. If you see bald trees in the distance, this is why, and this is the repair.

## Two surfaces in the same place

Put a carpet exactly on a floor and both flicker against each other in stripes. The computer cannot decide which is in front. This is *z-fighting*. In order of preference:

1. **Do not have two surfaces.** Paint the carpet into the floor. The earth of the paths, puddles, wet sand and moss are all painted into the ground here.
2. **Leave a gap.** One to three centimetres are enough up close. Far away it has to be more, because depth becomes less exact with distance.
3. **Tell the graphics card.** `polygonOffset` moves a surface towards the eye in the depth test only. The soft shadows under small things use it:

<!-- code: src/cast/shade.js -->
```js
const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,color:0x231736,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
```

Also keep the nearest distance of the camera as large as you can. It is 0.08 metres here. Each halving costs half of the depth precision in the distance.

## Two kinds of colour numbers

This is the reason for many washed-out pictures. A screen does not show 128 as half as bright as 255. It shows about a fifth. Colours for the eye (`#a5b553`, a canvas, a photo) are stored that way, and it is called sRGB. Light, however, must be computed with true amounts, which is called linear.

| What you have | What to do |
| --- | --- |
| A canvas with final colours: a sign, flowers | `texture.colorSpace = SRGBColorSpace` |
| A canvas with data: height, masks, grey values to multiply with | `NoColorSpace`, which is the default |
| Noise | Data. Leave it |
| `new Color(0xa5b553)` or `'#a5b553'` | Nothing. three.js converts it |
| `vec3(.5,.3,.1)` in a shader | It is linear. It will look much brighter than the same numbers in a paint program |
| Your own `ShaderMaterial` | End with `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` |

The last row is easy to forget. Your own material then looks dark and heavy beside the others.

The helper of the throne hall makes the choice explicit, so nobody can overlook it:

<!-- code: src/scenes/throne.js -->
```js
function sheetOf(w,h,mobile,draw,colour=true){
  if(typeof document==='undefined'){const t=new T.DataTexture(new Uint8Array([90,120,140,255]),1,1);t.needsUpdate=true;return t}
  const k=mobile?.5:1,c=document.createElement('canvas');c.width=w*k;c.height=h*k
  const g=c.getContext('2d');g.scale(k,k);g.lineCap=g.lineJoin='round';draw(g,random(5521))
  const t=new T.CanvasTexture(c);t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=mobile?4:8;return t
}
```

The fifth parameter says whether this sheet is colour or data. The first line is for the tests, which run without a browser. There, a single pixel is enough.

## The library on one page

Put the examples of this chapter into `paint.js`, in the order in which they appear, with these two lines at the top: `import * as T from 'three'` and `import {random} from './land.js'` (the dice of [chapter 4](04-ground-and-paths.md)). You also need the noise:

<!-- code: example -->
```js
export function noiseTexture(size=256){
  const rand=random(483),data=new Uint8Array(size*size*4)
  const ease=t=>t*t*(3-2*t)
  // Five grids of random numbers, each twice as fine and half as strong.
  const layers=[32,16,8,4,2].map((cell,i)=>{
    const n=size/cell
    return {cell,n,weight:.5**i,grid:Float32Array.from({length:n*n},rand)}
  })
  const total=layers.reduce((sum,l)=>sum+l.weight,0)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let sum=0
    for(const {cell,n,weight,grid} of layers){
      const i=Math.floor(x/cell),j=Math.floor(y/cell),a=ease(x/cell-i),b=ease(y/cell-j)
      const at=(u,v)=>grid[(v%n)*n+u%n]                   // % n makes it tile
      sum+=weight*((at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b)
    }
    data.set([sum/total*255,rand()*255,rand()*255,255],(y*size+x)*4)
  }
  const texture=new T.DataTexture(data,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
```

It is the function of the game in a longer spelling. The largest blotches are 32 pixels wide here, because the picture is smaller.

And this is a house:

<!-- code: example -->
```js
import * as T from 'three'
import {noiseTexture,painted,stoneWall,planks,roofTiles,cobbles,glowingWindow} from './paint.js'

const renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(innerWidth,innerHeight)
renderer.toneMapping=T.ACESFilmicToneMapping
document.body.append(renderer.domElement)

const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.1,200)
scene.background=new T.Color(0xa9cdea)
scene.add(new T.HemisphereLight(0xc4ddff,0x6c6a4c,1.7))
const sun=new T.DirectionalLight(0xffe3b8,3.6)
sun.position.set(16,20,26)
scene.add(sun)

const noise=noiseTexture()                                // one picture for everything
const box=(w,h,d,recipe,x,y,z)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),painted(noise,recipe))
  mesh.position.set(x,y,z)
  scene.add(mesh)
}
box(40,.2,40,cobbles,0,-.1,0)
box(6,3.2,3,stoneWall,0,1.6,0)
box(6,.3,2.2,planks,0,.15,2.5)
box(1.1,2.1,.12,planks.replace('lay(vPlace,vFacing)','lay(vPlace,vFacing).yx'),-1.9,1.35,1.52) // the door: planks upright
for(const side of [1,-1]){
  const roof=new T.Mesh(new T.PlaneGeometry(7,2.9),painted(noise,roofTiles))
  roof.rotation.x=-Math.PI/2+.62*side
  roof.position.set(0,3.75,1.05*side)
  scene.add(roof)
}
for(const x of [.1,1.9]){
  const pane=glowingWindow(noise)
  pane.position.set(x,1.75,1.52)
  scene.add(pane)
}
renderer.setAnimationLoop(time=>{
  const a=.3+.3*Math.sin(time*.0003)                      // walk slowly past the house
  camera.position.set(9*Math.sin(a),2.3,9*Math.cos(a))
  camera.lookAt(.4,1.75,0)
  renderer.render(scene,camera)
})
```

![A small stone house with a blue tiled roof, a plank door, a wooden deck and two lit windows on a cobbled square](images/ground-house.jpg)

Eight boxes and planes, one noise picture, five recipes. There is no shadow and no colour grading in this page yet. Those come in chapters [5](05-light-and-shadow.md) and [7](07-the-final-picture.md).

## Try it

1. In [castle.js](../src/realms/castle.js), find `vec2(.625,1.38)` in `masonry`. It says how many blocks fit into a metre. Change it to `vec2(.3,.7)`. The castle is now built by giants, and it looks smaller. The size of stones tells the eye how large a building is.
2. In the same function, change `.7*seam` to `0.` and `material.userData.bump=1.25` to `0`. You see how much of a wall is joint and relief.
3. In [horizon.js](../src/scenery/horizon.js), change `random(483)` to another number. Most rock, clouds and moss in all lands change, and every place still looks right. That is the sign of good rules.
4. In [scenes/rail.js](../src/scenes/rail.js), change the text of the sign and raise `46` to `300`. Open the land `rail` and look for the board near the start.

## Common mistakes

| What you see | Why | What to do |
| --- | --- | --- |
| It looks like wallpaper | Only colour, no height | Compute a height from the same values and tilt the normal |
| Every wall looks new and dead | All cells have the same tone | Give each cell its own dice, then add age: streaks, chips, damp |
| You see the noise repeat | One reading, one size | Mix two sizes that do not fit into each other |
| Far roofs and walls flicker | The pattern is finer than a pixel | Fade it out with `fwidth` |
| A thin line where wall meets floor pattern | The coordinates jump, and the graphics card picks a tiny copy of the picture there | Choose the side by the normal of the flat face, not of a smooth one, or blend from three sides |
| The pattern slides over a moving thing | World position | Use the position inside the object |
| Leaves have dark rims | Black clear pixels are mixed in | Divide by the opacity, or fill clear pixels with leaf colour |
| Trees get bald at a distance | Small copies fall below `alphaTest` | Keep the coverage, or lower the limit with distance |
| A second material looks like the first | Same program in the cache | Set `customProgramCacheKey` |
| "invalid character #" in the shader error | Your snippet has no line break at its end | End each snippet with a new line |
| Colours are pale or too dark | sRGB and linear are mixed up | Mark colour drawings as sRGB, leave data alone |

**Next:** [9. Grass, trees and flowers](09-grass-trees-and-flowers.md)
