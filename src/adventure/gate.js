// The teleporter: the one place where a journey to another land begins. It is the same
// in every land, so that everybody knows it from far away: four horns of pale stone
// round a floating star, and a light that stands high above it.
import * as T from 'three'
import {bench,gold,V} from './kit.js'
import {fuse,crafted} from './road-forest.js'
import {exitGate} from './network.js'
const {sin,cos,min,max,PI,hypot,exp}=Math
const night=0x2b2d63,slate=0x454a86,pale=0xe9e4f7,sky=0x86e6ff,lilac=0xcdb8ff
export const reach=4.4
// Right in front of it the lens hangs behind her, in the middle of the star or in a
// horn. What is nearer to the lens than this is gone, and from the second number on it
// is whole. Between the two it goes grain by grain, so that nothing pops. With her own
// eyes she looks straight at it, so there it stays whole.
export const clear=[1,1.7]
const behind={value:1},head='uniform float behind;\n'
const lens=`float near_=max(1.-behind,smoothstep(${clear.map(n=>n.toFixed(2)).join()},1./gl_FragCoord.w));`
const grain=lens+'if(near_<1.&&near_<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;'
export function seeThrough(root){
  root.traverse(o=>{
    const m=o.material;if(!m||m.isShaderMaterial||m.userData.seeThrough)return
    const before=m.onBeforeCompile,key=m.customProgramCacheKey.call(m)
    m.userData.seeThrough=true
    m.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);shader.uniforms.behind=behind;shader.fragmentShader=head+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+grain)}
    m.customProgramCacheKey=()=>key+' seeThrough';m.needsUpdate=true
  })
  return root
}
// A great foe is never lost behind a gate: whatever stands on the line from the lens to him
// goes grain by grain. goal: his middle in the world, and how much of it is taken away.
export function openView(root,goal,wide=2.6){
  root.traverse(o=>{
    const m=o.material;if(!m||m.isShaderMaterial||m.userData.openView)return
    const before=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);m.userData.openView=true
    m.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);shader.uniforms.openGoal=goal
      shader.vertexShader='varying vec3 vOpen;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvOpen=mvPosition.xyz;')
      shader.fragmentShader='uniform vec4 openGoal;varying vec3 vOpen;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(openGoal.w>.01){vec3 to_=(viewMatrix*vec4(openGoal.xyz,1.)).xyz,at_=vOpen;float on_=dot(at_,to_)/dot(to_,to_),off_=length(at_-to_*on_);
        if(on_<.94&&openGoal.w*.86*(1.-smoothstep(${(wide*.55).toFixed(2)},${wide.toFixed(2)},off_))>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`)}
    m.customProgramCacheKey=()=>key+' openView'+wide;m.needsUpdate=true
  })
  return root
}
export const atGate=h=>hypot(h.x-exitGate.x,h.z-exitGate.z)<reach
function stones(scene,level,x,y,z){
  const a=bench(new T.Group())
  // Three steps of dark stone, deep enough for any slope, with a gold line on each.
  for(const [low,high,r,s,c] of [[-2.2,.26,1.16,1.1,night],[.26,.5,.94,.88,slate],[.5,1.02,.6,.46,night]])a.rod(c,[0,low,0],[0,high,0],r,s,false,8)
  for(const [h,r,w] of [[.26,1.1,.035],[.5,.88,.03],[1.02,.47,.045]])a.hoop(gold,[0,h,0],r,w,[PI/2,0,0])
  for(let i=0;i<8;i++){const b=i*PI/4+PI/8,u=sin(b),v=cos(b);a.gem(i%2?lilac:sky,[u*.97,.40,v*.97],.05,.09,.05,[0,b,0],true);a.gem(gold,[u*.53,.77,v*.53],.07,.17,.04,[0,b,0])}
  a.gem(gold,[0,1.12,0],.3,.17,.3)
  // The horns. Each one bends out and closes again above the star, thin at its tip.
  for(let k=0;k<4;k++){
    const b=k*PI/2+PI/4,u=sin(b),v=cos(b),n=11,big=k%2?1:.86
    const at=t=>{const o=.42+1.02*sin(min(1,t*1.12)*PI)**.8*(1-.22*t);return [u*o*big,.86+3.35*big*t,v*o*big]},thick=t=>.17*(1-t)**.75+.018
    for(let i=0;i<n;i++)a.rod(pale,at(i/n),at((i+1)/n),thick(i/n),thick((i+1)/n),false,7)
    // A gold edge outside, and a clasp where the horn leaves the stone.
    for(let i=1;i<n-1;i++){const p=at(i/n),q=at((i+1)/n),o=t=>1+thick(t)*.8/max(.3,hypot(...[at(t)[0],at(t)[2]]));a.rod(gold,[p[0]*o(i/n),p[1],p[2]*o(i/n)],[q[0]*o((i+1)/n),q[1],q[2]*o((i+1)/n)],.028,.024,false,5)}
    const c=at(.17);a.gem(gold,c,.24,.13,.24,[0,b,0]);const t=at(1);a.gem(sky,[t[0],t[1]+.1,t[2]],.05,.16,.05,null,true)
  }
  // Its ring of stars lies on the ground as it is, also on a slope.
  for(let i=0;i<24;i++){
    const b=i*PI/12,r=2.15,u=sin(b)*r,v=cos(b)*r,h=level(x+u,z+v)-y;if(Math.abs(h)>1.9)continue
    const tilt=level(x+u*1.1,z+v*1.1)-level(x+u*.9,z+v*.9)
    a.gem(i%3?lilac:sky,[u,h+.05,v],i%3?.05:.11,.03,i%3?.12:.3,[-Math.atan2(tilt,r*.2),b,0],true)
  }
  const m=new T.Mesh(fuse(a.finish(),false),crafted());m.name='Teleporter';m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(seeThrough(m));return m
}
const beamCode={
  vertexShader:'varying vec2 q;varying float side;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);side=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
  fragmentShader:`${head}varying vec2 q;varying float side;uniform float time,power;
    // At its very edge both can fall below nothing, and that would be a black dot.
    void main(){float run=.72+.28*sin(q.y*34.-time*2.4+sin(q.x*18.85)*1.5),a=pow(max(side,0.),2.2)*pow(max(1.-q.y,0.),1.8)*smoothstep(0.,.16,q.y)*run*power;
      ${lens}a*=near_;
      gl_FragColor=vec4(mix(vec3(.45,.86,1.),vec3(.74,.62,1.),q.y)*a,1.);
      #include <colorspace_fragment>
    }`}
export function teleporter(world,{reduce=false}={}){
  const {scene,ground,block}=world,{x,z}=exitGate,y=ground(x,z),stone=stones(scene,ground,x,y,z),star=new T.Group(),rings=[]
  block(x,z,1.2,5)
  star.name='Star of the teleporter';star.position.set(x,y+2.35,z);scene.add(star)
  const core=bench(star);core.gem(0x36a9ff,[0,0,0],.3,.8,.3,null,true);core.gem(0x7fdcff,[0,0,0],.22,.6,.22,[0,PI/4,0],true);core.gem(0xffffff,[0,0,0],.1,.95,.1,[0,PI/4,0],true)
  for(let i=0;i<4;i++){const b=i*PI/2;core.gem(i%2?0x9a7dff:0x36a9ff,[sin(b)*.34,0,cos(b)*.34],.3,.1,.1,[0,b+PI/2,0],true)}
  core.finish()
  for(const [r,c] of [[.74,gold],[.9,pale]]){const o=bench(star);o.hoop(c,[0,0,0],r,.03);for(let i=0;i<4;i++){const b=i*PI/2;o.gem(i%2?sky:gold,[sin(b)*r,cos(b)*r,0],.05,.09,.05,[0,0,-b],i%2>0)}rings.push(o.finish())}
  seeThrough(star)
  const u={time:{value:0},power:{value:.3},behind},beam=new T.Mesh(new T.CylinderGeometry(.5,.62,17,20,1,true),new T.ShaderMaterial({...beamCode,uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}))
  beam.name='Light of the teleporter';beam.position.set(x,y+9.6,z);beam.frustumCulled=true;scene.add(beam)
  let time=0,near=0,turn=0,flare=0
  // eyes: she is seen with her own eyes.
  function tick(dt,h,eyes=false){
    behind.value=+!eyes
    const d=hypot(h.x-x,h.z-z),to=d<reach?1:d<12?.35:0
    near+=(to-near)*(1-exp(-dt*3));time+=dt;flare*=exp(-dt*1.6);turn+=dt*(.5+near*1.9+flare*9)
    star.visible=beam.visible=d<170
    if(!star.visible)return
    const move=reduce?0:1;star.position.y=y+2.35+move*.09*sin(time*1.3)+.12*near;star.children[0].rotation.y=move*turn*.7;star.children[0].scale.setScalar(1+.14*near+.4*flare+move*.03*sin(time*2.6))
    // They lie flat and only tip a little, so that they are never seen from the edge.
    rings[0].rotation.set(PI/2-.34+move*.1*sin(time*.7),move*.12*sin(time*.9),move*turn);rings[1].rotation.set(PI/2+.42,move*.14*sin(time*.6),-move*turn*.8)
    u.time.value=move*time%512;u.power.value=.34+.5*near+1.1*flare
  }
  tick(0,{x:1e3,z:1e3});star.visible=beam.visible=true
  return {tick,stone,answer(){flare=1},dispose(){for(const o of [stone,star,beam]){o.removeFromParent();o.traverse(m=>{m.geometry?.dispose()})}beam.material.dispose()}}
}
