// Lets a finished land build itself again before your eyes: the ground rises,
// the water comes in, houses go up piece by piece, plants grow, then colour,
// light and glow follow. Nothing of the land is changed for it. Every material
// gets a few extra lines of shader, and one number (the time) runs them all.
//   const film=buildUp(world,inner,{x,z,ground});  film.at(seconds)
import * as T from 'three'

// What goes up when. "from" and "to" are seconds. "wave" is how much of that
// time the work needs to travel from the camera to the far end of the land.
// "grow" says how: rise, flood, pieces or sprout.
export const stages=[
  {name:'Ground',text:'Ground: one function gives every height',from:.3,to:3.1,wave:.55,grow:'rise'},
  {name:'Water',text:'Water: one flat surface with its own shader',from:2.7,to:4,wave:0,grow:'flood'},
  {name:'Buildings',text:'Buildings: simple shapes, put together piece by piece',from:3.7,to:7.2,wave:.8,grow:'pieces'},
  {name:'Plants',text:'Plants: a few shapes, repeated many thousand times',from:6.7,to:9,wave:.6,grow:'sprout'},
  {name:'Life',text:'Small things and animals',from:8.7,to:10,wave:.5,grow:'sprout'},
  {name:'Paint',text:'Paint: colours worked out in the shader, no pictures',from:10,to:12.4},
  {name:'Light',text:'Shadows and the toon look',from:12.4,to:13.8},
  {name:'Air',text:'Glow, mist and sparks',from:13.8,to:15.2}
]
const [GROUND,WATER,BUILDINGS,PLANTS,LIFE]=stages.map((_,i)=>i),AIR=stages.length-1

// The meshes of the lands carry plain names, so a name says what a thing is.
const kinds=[
  [/walking surface|walk$|path$|living stone/i,GROUND],
  [/^palace of|palace of|archive|\bkeep$|cloudcourt • (keep|terraces)|city$|castle/i,BUILDINGS],
  [/water lil|lily pad|lotus|reeds|iris|kelp|eelgrass|staghorn|table (near|far)|lettuce|tubes|barrel|dome near|fan near|whip near/i,PLANTS],
  [/lake|open sea|cloud sea|water\b|melt|lava|singing ice|cataract|runnel|surface of the sea|sea lace/i,WATER],
  [/meadow light|firefl|spark|smoke|steam|mist|spray|wisp|spore|shaft|halo|aureole|glow|lamplight|candle|flame|petals|motes|breath|lights?$|light through|lantern light/i,AIR],
  [/meadow|grass|sod|forest|wood\b|woods|foliage|leaves|leaf|maple|pine|fir\b|firs|spruce|blossom|bough|fern|flower|poppies|daisies|asters|caps|sprays|curtain|heather|wheat|stubble|lichen|roots|hawthorn|scrub|sedge|bluebell|crowns|growth|heartwood|pinks|gardens|gates and pines|stalks/i,PLANTS],
  [/\bkeep\b|terrace|arches|quay|gate|mill|house|palace|roof|pillar|colonnade|viaduct|tower|castle|chapel|causeway|bridge|inn life|screens|gallery|city|works|throne|sanctuary|observator|locomotive|coach|tender|cabin|archive|tent|halt|headquarters|landing|camp|bands|rails|reading room|bell line|portcullis|door|gallows|armillary|weathered marble|orrery|refractor|mossy stone|breakwater|pearl mail|diadem|lower jaw|outstretched sail|eye socket|brooding wyvern/i,BUILDINGS],
  [/walking surface|path|walk$|streets|ground|island|isles|shore|bank|range|mountain|cliff|wall|sand|shelf|headland|stack|chalk|basalt|living stone|pasture|cones|ridge|powder|firn|palace rock|cape/i,GROUND]
]
const kindOf=(o,m)=>{
  const name=o.name||''
  if(/^sky|morning|natural night|dusk!?$|moon$|disc$|eclipse|underside of the sea|ink and stardust|pinpricks|river of stars|meteor|cloud bank|cloud shelf|lowlands|far ranges|ridgelines|violet mist/i.test(name))return -1
  for(const [r,k] of kinds)if(r.test(name))return k===AIR&&!m.transparent&&!o.isPoints?LIFE:k
  if(m.isShaderMaterial&&!m.transparent&&o.isMesh){const b=o.geometry.boundingBox??(o.geometry.computeBoundingBox(),o.geometry.boundingBox);const {x,y}=b.getSize(new T.Vector3());return y>4||x<2.1?-1:WATER}
  if(o.isPoints||o.isSprite||m.transparent&&m.blending!==T.NormalBlending)return AIR
  return LIFE
}

// Which corners hang together. Every closed piece of a merged building gets its
// own turn, from the lowest to the highest, and a home it grows out of.
const pieces=(geometry,groupOf)=>{
  if(geometry.attributes.filmPart&&!groupOf)return
  const p=geometry.attributes.position,n=p.count,up=new Int32Array(n).map((_,i)=>i),index=geometry.index
  const top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},join=(a,b)=>{a=top(a);b=top(b);if(a!==b)up[b]=a}
  const seen=new Map();geometry.computeBoundingBox();const size=geometry.boundingBox.getSize(new T.Vector3()),q=Math.max(size.x,size.y,size.z)/60000||1
  for(let i=0;i<n;i++){const k=Math.round(p.getX(i)/q)+','+Math.round(p.getY(i)/q)+','+Math.round(p.getZ(i)/q),was=seen.get(k);if(was===undefined)seen.set(k,i);else join(was,i)}
  const corners=index?index.count:n,at=i=>index?index.getX(i):i
  for(let i=0;i+2<corners;i+=3){join(at(i),at(i+1));join(at(i),at(i+2))}
  const boxes=new Map()
  for(let i=0;i<n;i++){const t=top(i),b=boxes.get(t)??boxes.set(t,{x:0,y:Infinity,z:0,n:0}).get(t);b.x+=p.getX(i);b.z+=p.getZ(i);b.y=Math.min(b.y,p.getY(i));b.n++}
  const low=geometry.boundingBox.min.y,high=size.y||1,data=new Float32Array(n*4)
  for(let i=0;i<n;i++){const t=top(i),b=boxes.get(t);data.set([b.x/b.n,b.y,b.z/b.n,Math.min(1,(b.y-low)/high*.86+(t*.618%1)*.14)],i*4)}
  // A plan can put the pieces into groups, one after the other.
  if(groupOf)for(let i=0;i<n;i++){const [k,of]=groupOf(i);data[i*4+3]=(k+data[i*4+3]*.8)/of}
  geometry.setAttribute('filmPart',new T.BufferAttribute(data,4))
}

const varying='varying vec3 vFilm;varying float vFilmIn;\n'
const vertexHead=varying+`uniform float filmT,filmReach,filmSize;uniform vec2 filmEye,filmBase;uniform vec4 filmTurn;uniform sampler2D filmGround;
float filmBack(float p){float q=p-1.;return 1.+q*q*(2.2*q+1.2);}
`
// Plants and hills grow out of the ground below them.
const grow=`{
  vec4 fw=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    fw=instanceMatrix*fw;
  #endif
  fw=modelMatrix*fw;
  float away=min(1.,length(fw.xz-filmEye)/filmReach);
  float p=clamp((filmT-filmTurn.x-filmTurn.y*sqrt(away))/filmTurn.z,0.,1.);
  float low=filmBase.x;
  if(filmBase.y>.5)low=texture2D(filmGround,clamp(fw.xz/filmSize+.5,0.,1.)).r;
  if(filmTurn.w<1.5&&p<1.)fw.y=mix(low,fw.y,filmTurn.w<.5?1.-pow(1.-p,3.):filmBack(p));
  if(filmTurn.w>1.5)p=vFilmIn;
  vFilm=fw.xyz;vFilmIn=p;
  mvPosition=viewMatrix*fw;gl_Position=projectionMatrix*mvPosition;
}
`
// Pieces of a building come one after the other, from the bottom to the top.
const piece=`#include <begin_vertex>
{
  float p=clamp((filmT-filmTurn.x-filmTurn.y*filmPart.w)/filmTurn.z,0.,1.);
  if(p<1.){transformed=mix(filmPart.xyz,transformed,filmBack(p));transformed.y+=(1.-p)*(1.-p)*filmBase.y;}
  vFilmIn=p;
}
`
const clay=`
  gl_FragColor.rgb=mix(filmClay(),gl_FragColor.rgb,filmWash());
`
const fragmentHead=varying+`uniform float filmPaint,filmReach;uniform vec2 filmEye;uniform vec3 filmMist;uniform float filmFog,filmNear;
float filmWash(){
  if(filmPaint>=1.)return 1.;
  float d=min(1.,length(vFilm.xz-filmEye)/filmReach);
  return smoothstep(sqrt(d),sqrt(d)+.12,filmPaint*1.12);
}
vec3 filmClay(){
  vec3 n=normalize(cross(dFdx(vFilm),dFdy(vFilm)));if(dot(n,cameraPosition-vFilm)<0.)n=-n;
  float l=.36+.26*max(0.,n.y)+.62*max(0.,dot(n,normalize(vec3(-.72,.5,.48))))+filmNear*max(0.,dot(n,normalize(cameraPosition-vFilm)));
  float a=length(cameraPosition-vFilm)*filmFog;
  return mix(vec3(.42,.5,.95)*l*l*1.25,filmMist,1.-exp(-a*a));
}
`

// The extra lines go around the ones a material has already.
function dress(m,o,u,{turn,base,builds,air}){
  const hook=m.onBeforeCompile,key=m.customProgramCacheKey.call(m),shader=m.isShaderMaterial
  m.onBeforeCompile=function(s,r){
    hook.call(this,s,r)
    Object.assign(s.uniforms,u,{filmTurn:{value:turn},filmBase:{value:base}})
    const spot='#include <project_vertex>',first='#include <begin_vertex>',solid=!shader&&!o.isSprite&&!o.isPoints&&s.vertexShader.includes(spot)
    if(solid){
      // A shape that is bent by a shader of its own comes as a whole.
      if(builds&&!s.vertexShader.includes(first))turn.w=1
      s.vertexShader=(builds?'attribute vec4 filmPart;\n':'')+vertexHead+(builds&&s.vertexShader.includes(first)?s.vertexShader.replace(first,piece):s.vertexShader).replace(spot,spot+'\n'+grow)
    }
    const main=/void\s+main\s*\(\s*(void)?\s*\)/
    s.fragmentShader=(solid?fragmentHead:'')+'uniform float filmAir,filmSky;\n'+s.fragmentShader.replace(main,'void filmMain()')+'\nvoid main(){\n'+(solid?'if(vFilmIn<=.001)discard;\n':'')+'filmMain();\n'+
      (air?'gl_FragColor*=filmAir;\n':solid?clay:'gl_FragColor.rgb=mix(vec3(.02,.026,.1)*(.7+.6*min(1.,dot(gl_FragColor.rgb,vec3(.3,.59,.11)))),gl_FragColor.rgb,filmSky);\n')+'}'
  }
  m.customProgramCacheKey=()=>key+'|film'+[builds,air,shader,!!o.isSprite,!!o.isPoints]
  m.needsUpdate=true
}

// plan: a list of steps of your own instead of the stages, see plan-aster.js.
export function buildUp(world,inner,{x,z,ground,reach=330,plan=null}){
  const list=plan?.steps??stages,last=Object.fromEntries(['Paint','Light','Air'].map(n=>[n,list.find(s=>s.name===n)])),seconds=(plan?.seconds??last.Air.to+.4)
  const {scene}=world,N=256,size=520,heights=new Float32Array(N*N)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)heights[j*N+i]=ground(((i+.5)/N-.5)*size,((j+.5)/N-.5)*size)
  const map=new T.DataTexture(heights,N,N,T.RedFormat,T.FloatType);map.needsUpdate=true
  const toon=inner?.pigments?.toonPower,was={toon:toon?.value,shadow:inner?.sun?.shadow.intensity??1}
  const u={filmT:{value:0},filmReach:{value:reach},filmSize:{value:size},filmEye:{value:new T.Vector2(x,z)},filmGround:{value:map},
    filmPaint:{value:0},filmMist:{value:new T.Color(.045,.06,.2)},filmFog:{value:(scene.fog?.density??0)*(plan?.fog??1)},filmNear:{value:0},filmAir:{value:0},filmSky:{value:0}}
  const taken=new Map(),waters=[],later=[],box=new T.Box3(),used=new Set(Object.values(last))
  scene.updateMatrixWorld(true)

  // A plan names its meshes, or the group they hang in.
  const stepOf=o=>{
    const own=list.find(s=>s.match?.some(n=>o.name.startsWith(n)));if(own)return own
    for(let p=o;p;p=p.parent){const s=p.name&&list.find(s=>s.groups?.includes(p.name));if(s)return s}
    return list.find(s=>s.rest)
  }
  function plant(m,o,kind){
    const stage=kind===AIR?last.Air:kind<0?null:plan?stepOf(o):stages[kind];if(stage)used.add(stage)
    const {from,to,wave=0,grow}=stage?.grow?stage:list.find(s=>s.rest)??stages[LIFE],long=to-from
    if(o.isInstancedMesh){o.computeBoundingBox();box.copy(o.boundingBox).applyMatrix4(o.matrixWorld)}
    else if(o.geometry){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)}
    else box.min.set(0,0,0),box.max.set(0,0,0)
    // Things far outside the walking ground stand on their own foot.
    const near=grow==='sprout'&&Math.max(Math.abs(box.min.x),Math.abs(box.max.x),Math.abs(box.min.z),Math.abs(box.max.z))<size/2
    const builds=grow==='pieces'&&o.geometry&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.geometry.attributes.position.count<200000
    if(builds)pieces(o.geometry)
    const low=grow==='rise'?Math.min(-1,Math.max(-40,box.min.y)):box.min.y
    const turn=new T.Vector4(from,long*wave,long*(1-wave),grow==='rise'?0:builds?2:1)
    const base=new T.Vector2(low,near?1:builds?Math.min(14,(box.max.y-box.min.y)*.25):0)
    const shader=m.isShaderMaterial,air=kind===AIR||m.transparent&&!shader||o.isPoints||o.isSprite
    dress(m,o,u,{turn,base,builds,air})
    if(grow==='flood'&&kind>=0&&!air)waters.push([o,o.position.y,stage])
    else if(shader&&kind>=0&&!air)later.push([o,from])
  }
  // Two things can share one material but not one turn. The second gets a copy.
  const copyOf=m=>{const c=m.clone();c.onBeforeCompile=m.filmHook??m.onBeforeCompile;c.customProgramCacheKey=m.filmKey??m.customProgramCacheKey;c.userData=m.userData;if(m.uniforms)c.uniforms=m.uniforms;return c}
  scene.traverse(o=>{
    if(!o.material||Array.isArray(o.material)||o.userData.film)return
    const m=o.material,kind=kindOf(o,m)
    if(!taken.has(m)){m.filmHook=m.onBeforeCompile;m.filmKey=m.customProgramCacheKey;taken.set(m,true);plant(m,o,kind)}
    else{const c=copyOf(m);o.material=c;plant(c,o,kind)}
  })
  // The blades around your feet are laid later, but their material is known.
  scene.traverse(o=>{if(o.userData.blades)plant(o.userData.blades,o,PLANTS)})

  const ease=p=>p<=0?0:p>=1?1:p*p*(3-2*p),share=(s,t)=>ease((t-s.from)/(s.to-s.from))
  function at(t){
    u.filmT.value=t
    u.filmPaint.value=share(last.Paint,t);u.filmSky.value=share({from:last.Paint.from,to:last.Paint.to-.6},t)
    u.filmAir.value=share(last.Air,t)
    for(const [o,y,s] of waters){const wet=share(s,t);o.position.y=y-(1-wet)*5;o.visible=wet>0}
    for(const [o,from] of later)o.visible=t>from
    const lit=share(last.Light,t)
    if(inner?.sun)inner.sun.shadow.intensity=was.shadow*lit
    if(toon)toon.value=was.toon*lit
    film.stage=list.reduce((n,s)=>t>=s.from&&(plan||used.has(s))?s:n,null)
    film.done=t>=seconds
  }
  const film={at,stage:null,done:false,seconds,plan}
  at(0);return film
}

// The same for one creature: its pieces come together, then paint, then ink.
export const creatureStages=[{text:'Pieces: soft lumps and extras, each tied to a bone',from:.2},{text:'Paint: colour for every corner, light in the shader',from:3},{text:'Ink: the same shape once more, a little bigger and dark',from:4.3},{text:'Life: a function moves the bones',from:5.2}]
// parts: [[kinds of surface],...] in the order in which they are put on. from and to: when that happens.
export function assemble(root,{parts=null,from=.2,to=2.9,paint=[3,4.2],ink=4.3}={}){
  const u={filmT:{value:0},filmReach:{value:1.6},filmSize:{value:1},filmEye:{value:new T.Vector2()},filmGround:{value:null},filmPaint:{value:0},filmMist:{value:new T.Color(.045,.06,.2)},filmFog:{value:0},filmNear:{value:.16},filmAir:{value:1},filmSky:{value:1}}
  const lines=[],piece=parts?Math.min(.7,(to-from)/parts.length*.5):.6
  root.updateMatrixWorld(true);u.filmEye.value.set(root.position.x,root.position.z)
  root.traverse(o=>{
    o.userData.film=true;if(!o.material)return
    if(o.renderOrder){lines.push(o);return}
    const kind=o.geometry.attributes.part
    pieces(o.geometry,parts&&(i=>[Math.max(0,parts.findIndex(p=>p.includes(Math.round(kind.getX(i))))),parts.length]))
    dress(o.material,o,u,{turn:new T.Vector4(from,to-from-piece,piece,2),base:new T.Vector2(0,.25),builds:true,air:false})
  })
  return {seconds:ink+.9,at(t){
    u.filmT.value=t;u.filmPaint.value=Math.min(1,Math.max(0,(t-paint[0])/(paint[1]-paint[0])))
    for(const l of lines)l.visible=t>ink
    this.stage=creatureStages.reduce((n,s,i)=>t>=s.from?i:n,-1)
  }}
}
