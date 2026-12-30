import * as T from 'three'
import {group} from './kit.js'
import {toonUniforms} from '../cast/toon.js'

// Give each member of a swarm a slightly different shade of lake blue.
// Dark rim, water, light scattered through the centre, reflected sky.
const blues=[
  [0x092a54,0x2188bd,0x76e5df,0xb4f3ff],
  [0x0a2754,0x207dca,0x71dfef,0xb4eaff],
  [0x122c69,0x3773c5,0x72ccfa,0xc2dcff]
]

// Blend two closed profiles. The skirt spreads on landing, then gathers
// back under the dome on takeoff. Both poses use the same vertex order.
function profile(air,sides=48,rows=39){
  const curve=new T.CatmullRomCurve3([
    [0,0],[.29,0],[air?.43:.58,.011],[air?.49:.724,.022],
    [air?.52:.762,.056],[air?.534:.71,.103],[air?.55:.61,.155],
    [.55,.224],[.519,.361],[.465,.497],[.362,.625],
    [.21,.718],[.095,.746],[0,.754]
  ].map(([r,y])=>new T.Vector3(r,y,0)))
  const points=curve.getPoints(rows),coords=[],indices=[]
  for(const [j,q] of points.entries()){
    for(let k=0;k<sides;k++){
      const a=k*2*Math.PI/sides
      const base=1-T.MathUtils.smoothstep(q.y,.036,.239)
      const wave=.051*Math.cos(5*a+.7)+.029*Math.cos(8*a-1.14)+.017*Math.sin(11*a)
      const r=q.x*(1+base*wave*(air?.19:1))
      coords.push(r*Math.sin(a),q.y+.12*r*base*wave,r*Math.cos(a)*.903)
      if(j===0)continue
      const left=(j-1)*sides+k,right=(j-1)*sides+(k+1)%sides
      if(j>1)indices.push(left,right,left+sides)
      if(j<points.length-1)indices.push(right,right+sides,left+sides)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  g.setIndex(indices);g.computeVertexNormals()
  for(let k=0;k<sides;k++){
    g.attributes.normal.setXYZ(k,0,-1,0)
    g.attributes.normal.setXYZ(coords.length/3-1-k,0,1,0)
  }
  return g
}

// Every slime wears the same skin. Phones get one with a third of the triangles.
const skins=[]
function skin(small){
  const k=small?1:0
  if(!skins[k]){
    const at=small?[28,22]:[48,39],geometry=profile(false,...at),air=profile(true,...at)
    geometry.setAttribute('gathered',air.attributes.position)
    geometry.setAttribute('gatheredNormal',air.attributes.normal)
    // Room for the highest hop and the widest splash.
    geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),1.6)
    skins[k]=geometry
  }
  return skins[k]
}

const vertexShader=`
#include <fog_pars_vertex>
attribute vec3 gathered, gatheredNormal;
varying vec3 local, eye, norm;
uniform float lift, lean;
uniform vec2 slope;
void main(){
  local=mix(position,gathered,lift);
  vec3 p=local;
  p.x+=lean*p.y*p.y;
  // Let the soft skirt follow a sloped trail without tilting the face.
  float foot=1.-smoothstep(.04,.58,p.y);
  p.y+=foot*dot(slope,p.xz);
  vec3 n=mix(normal,gatheredNormal,lift);
  n.xz-=foot*slope*n.y;
  n.y-=2.*lean*p.y*n.x;
  norm=normalMatrix*n;
  vec4 mvPosition=modelViewMatrix*vec4(p,1.);
  eye=-mvPosition.xyz;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`

const fragmentShader=`
#include <fog_pars_fragment>
${toonUniforms}
varying vec3 local,eye,norm;
uniform vec3 ink, water, core, sky;
uniform float blink, phase, lean, temper, hurt;

float dab(float d){
  float w=max(.001,.61*fwidth(d));
  return 1.-smoothstep(-w,w,d);
}
float oval(vec2 p,vec2 size){return dab(length(p/size)-1.);}
float spot(vec2 p,vec2 size){
  vec2 q=p/size;
  return exp(-dot(q,q));
}
vec3 expression(vec3 c){
  // Two small, tilted oval eyes and a few pink hatch marks between them.
  // Place the ink on the gel so it wraps at grazing angles and deforms with it.
  float tilt=.115+.065*sin(phase*.54)+.45*lean;
  vec2 face=local.xy-vec2(0.,.516);
  face=mat2(1.,tilt,-tilt,1.)*face;
  vec2 e=vec2(abs(face.x)-.165,face.y);
  e.x-=.19*face.y*sign(face.x);
  float squint=blink;
  e.y+=squint*.022*pow(min(1.,abs(e.x)*22.),2.);
  float eyeMask=oval(e,vec2(.042,.066-.054*squint));
  // A cross slime lowers its lids toward the middle.
  eyeMask*=1.-temper*(1.-dab(e.y-.016-.62*e.x));
  vec3 dark=vec3(.002,.005,.04);
  vec3 pupil=dark+vec3(.004,.012,.04)*(1.-smoothstep(-.066,.003,e.y));
  pupil+=vec3(.053,.107,.17)*spot(e-vec2(-.012,.031),vec2(.014,.009))*(1.-squint);
  c=mix(c,pupil,eyeMask);
  face.y+=.045;
  float hatch=abs(abs(face.x-.82*face.y)-.061);
  float marks=min(hatch,abs(face.x-.82*face.y));
  c=mix(c,vec3(1.,.50,.59),(.61-.4*temper)*dab(max(marks-.007,abs(face.y)-.014)));
  return c;
}

// A bead refracts a cool shadow at its lower edge and a soft pin of light.
vec3 bead(vec3 c,vec2 p){
  float radius=length(p);
  float rim=dab(radius-1.)*smoothstep(.04,.86,-p.y);
  c=mix(c,ink,.86*rim);
  c=mix(c,sky,.48*spot(p+vec2(.05,.19),vec2(.71,.56)));
  c=mix(c,vec3(1.),.85*spot(p-vec2(-.18,.018),vec2(.31,.25)));
  return c;
}

void main(){
  vec3 n=normalize(norm),v=normalize(eye);
  float facing=max(0.,dot(n,v));
  float soft=mix(.105,.02,toonPower);
  float h=local.y;
  float key=dot(n,normalize(vec3(-.48,.73,.48)));
  float bright=celBand(key,.59,soft);
  float skirt=1.-smoothstep(.13,.218,h);
  // Opaque layers mimic clear blue gel without screen reads or sorting
  // artifacts when two slimes cross. The lower belly gathers bounced light.
  vec3 c=mix(water,sky,.155*bright+.27*smoothstep(.06,.93,key));
  float lens=spot(vec2(local.x,h-.263),vec2(.385,.241));
  c=mix(c,core,.94*lens);
  c=mix(c,ink,.32*(1.-celBand(key,-.16,soft))+.16*skirt);
  float rim=1.-celBand(facing,.451,soft*.62);
  c=mix(c,sky,rim*(.32+.38*max(0.,n.y)));
  float border=abs(facing-.494);
  c=mix(c,ink,.56*(1.-celBand(border,.022,.016))*smoothstep(.15,.75,n.y));
  c=mix(c,ink,.42*skirt*(1.-smoothstep(.44,.75,n.y)));
  c=mix(c,sky,.61*skirt*smoothstep(.63,.97,n.y));
  vec2 r=n.xy-v.xy*facing;
  vec2 q=mat2(.85,-.53,.53,.85)*(r-vec2(-.373,.668));
  float shine=.39*spot(q,vec2(.30,.164))+.64*spot(q,vec2(.12,.056));
  shine+=.66*oval(q,vec2(.068,.029));
  shine+=.88*spot(r-vec2(-.123,.707),vec2(.066,.043));
  shine+=.72*spot(r-vec2(.429,.53),vec2(.104,.047));
  shine+=skirt*1.1*spot(r-vec2(-.09,.68),vec2(.26,.114));
  c=mix(c,vec3(1.),min(1.,shine));
  vec2 drop=vec2(abs(local.x)-.35,h-.308-.02*sin(phase*.73+local.x));
  vec3 painted=bead(c,drop/vec2(.052,.061));
  painted=expression(painted);
  c=mix(c,painted,smoothstep(.09,.24,local.z));
  float lineWidth=(.155+.094*toonPower)*(1.-.51*skirt);
  c=mix(c,ink,1.-celBand(facing,lineWidth,.018));
  c=mix(c,sky*1.15,.62*hurt*(1.-.5*facing));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

export function slime(scene,i,style={value:.76},small=false){
  const kind=i%3,palette=blues[kind],root=group(scene)
  const uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog),toonPower:style,
    blink:{value:0},phase:{value:0},lean:{value:0},lift:{value:0},temper:{value:0},hurt:{value:0},
    slope:{value:new T.Vector2()}}
  for(const [index,key] of ['ink','water','core','sky'].entries()){
    uniforms[key]={value:new T.Color(palette[index])}
  }
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,fog:true})
  const gel=new T.Mesh(skin(small),material)
  root.add(gel)
  function animate(time,hop,reduce,gx=0,gz=0){
    const phase=time*3.42+i*4.32
    const beat=reduce?0:Math.sin(phase*2)
    const lift=hop*hop*(reduce?.045:.312)
    const stretch=reduce?1:1+.082*beat+.052*hop-.081*(1-hop)**4
    const width=1/Math.sqrt(stretch)
    gel.position.y=lift+.021
    gel.scale.set(width,stretch,width)
    uniforms.lean.value=reduce?0:.075*Math.sin(phase+.13)+.045*(kind-1)
    uniforms.lift.value=.64*T.MathUtils.smoothstep(lift,.014,.292)
    const a=root.rotation.y,c=Math.cos(a),s=Math.sin(a)
    uniforms.slope.value.set(c*gx-s*gz,s*gx+c*gz).clampLength(0,.32)
      .multiplyScalar(width/stretch*(1-T.MathUtils.smoothstep(lift,.015,.265)))
    uniforms.phase.value=reduce?0:phase
    const blink=(time+i*.683)%(3.06+.236*kind)
    uniforms.blink.value=reduce?0:1-T.MathUtils.smoothstep(Math.abs(blink-2.54),.018,.099)
    return lift
  }
  return {root,gel,uniforms,animate}
}

// The same slime as one of the wild creatures of foes.js. It hops along, turns
// to watch, crouches before it jumps at somebody, and bursts into dew when it
// is beaten. Later the drops gather again.
export function jelly({slot=0,style,small=false,reduce=false}={}){
  const holder=new T.Group(),{root,gel,uniforms,animate}=slime(holder,slot,style,small)
  root.removeFromParent()
  const {smoothstep,lerp}=T.MathUtils
  return {root,tall:.78,radius:.7,pace:2.6,
    pose({t,hop=0,wind,strike,hurt,free,alert,grow=1,gx=0,gz=0}){
      animate(t,hop,reduce,gx,gz)
      const still=reduce?0:1
      // Down and trembling before the jump, long in the air, flat as it lands.
      const flat=.34*wind*(1-strike)+.03*still*Math.sin(t*47)*wind*(1-strike)-.26*Math.sin(Math.PI*Math.min(1,strike*1.2))+.36*smoothstep(strike,.78,.95)*(1-smoothstep(strike,.95,1))
      const shake=still*.13*Math.sin(hurt*17)*hurt
      // Beaten: a last stretch, then a splash that runs out flat.
      const burst=smoothstep(free,.05,.34),gone=smoothstep(free,.3,.62),born=1-(1-grow)**3
      const y=(1-flat-shake)*lerp(1,.06,burst)*(.08+.92*born),x=(1/Math.sqrt(Math.max(.3,1-flat-shake)))*lerp(1,1.55,burst)*(1-gone)*lerp(1.5,1,born)*smoothstep(grow,0,.2)
      gel.scale.x*=Math.max(.001,x);gel.scale.z*=Math.max(.001,x);gel.scale.y*=Math.max(.001,y)
      gel.position.y*=1-burst
      uniforms.temper.value=Math.max(alert>0?.75:0,wind)*(1-free);uniforms.hurt.value=hurt
      if(hurt>.25)uniforms.blink.value=1
    },
    dispose(){gel.material.dispose()}}
}
