import * as T from 'three'
import {landscapeToon,toonUniforms} from './toon.js'
import {landscape} from '../real/day.js'
import {realDeclarations,realRelief,realLight} from '../real/light.js'

// The broad, static shadow map covers a whole valley. A second frustum only
// spans the pair of travellers. Reuse their rig and buffers without drawing
// the inverted ink hulls, eyes, jewellery, additive fire or alpha effects.
function travellingShadow({renderer,party,sun,mobile}){
  const size=mobile?144:288
  const depth=new T.DepthTexture(size,size,T.UnsignedShortType)
  depth.minFilter=depth.magFilter=T.LinearFilter
  depth.compareFunction=T.LessEqualCompare
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:depth})
  // WebGL validates all active sampler types even when the shader branch
  // is skipped. Allocate the comparison texture before a Performance start.
  renderer.initRenderTarget(target)
  const casters=new T.Scene(),pairs=[]
  const mat=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false})
  // Once more whenever she has put on something else.
  let clothes
  function gather(){
  casters.clear();pairs.length=0;clothes=party.girl.userData.clothes
  party.root.traverse(o=>{
    if(!o.isSkinnedMesh||!o.material.isMeshLambertMaterial)return
    const proxy=new T.SkinnedMesh(o.geometry,mat)
    proxy.bind(o.skeleton,o.bindMatrix)
    proxy.matrixAutoUpdate=false
    proxy.frustumCulled=false
    proxy.morphTargetInfluences=o.morphTargetInfluences
    pairs.push([o,proxy])
    casters.add(proxy)
  })
  }
  if(party)gather()
  const camera=new T.OrthographicCamera(-3,3,3,-3,1,11)
  const center=new T.Vector3(),direction=sun.position.clone().normalize()
  const matrix=new T.Matrix4()
  const power={value:0},texel={value:1/size}
  const uniforms={dayShadowMap:{value:depth},dayTransform:{value:matrix},dayStrength:power,dayTexel:texel}
  let next=-1,lastX=Infinity,lastZ=Infinity,mode=''
  function update(time,hero,scale){
    if(!party)return
    const quality=party.quality()
    if(!party.root.visible||quality==='smooth'||scale<.76){
      next=-1;power.value=0
      return
    }
    // Move the projector continuously with the player, even on frames
    // where only the previous pose is available.
    const focus=party.girl
    const state=focus.visible?'walking':'first'
    const subject=focus.visible?focus:party.cat
    subject.getWorldPosition(center)
    center.y+=focus.visible?.83:.21
    camera.position.copy(direction).multiplyScalar(6).add(center)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(time<next&&state===mode&&Math.hypot(hero.x-lastX,hero.z-lastZ)<.55)return
    mode=state;lastX=hero.x;lastZ=hero.z
    next=time+1/(mobile?18:38)
    if(clothes!==party.girl.userData.clothes)gather()
    party.root.updateMatrixWorld(true)
    for(const [source,proxy] of pairs){
      proxy.visible=source.visible&&(focus.visible||source.name.startsWith('Jiku'))
      if(proxy.visible)proxy.matrix.copy(source.matrixWorld)
    }
    power.value=.55
    const back=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate=false
    try{
      renderer.setRenderTarget(target)
      renderer.render(casters,camera)
    }finally{
      renderer.setRenderTarget(back)
      renderer.shadowMap.needsUpdate=pending
    }
  }
  function ask(){renderer.setRenderTarget(target);renderer.compile(casters,camera);renderer.setRenderTarget(null)}
  return {uniforms,ask,update,dispose(){target.dispose();mat.dispose();casters.clear()}}
}

// Bake soft occlusion around trunks, rocks and building footings once.
// Green stores the ground height of the nearest darkening feature
// so a bridge or roof sharing its footprint still receives skylight.
function footings(world,obstacles){
  const n=world.mobile?384:640,px=n/224
  const data=new Uint8Array(2*n*n)
  for(const {x,z,r} of obstacles){
    const radius=Math.max(.08,r-.28),extent=radius*1.52+.41
    const y=world.ground(x,z)
    const u=(112+x)*px-.5,v=(112+z)*px-.5
    const strength=Math.min(1,.3+radius*.73)
    for(let i=Math.max(0,Math.ceil(v-extent*px));i<=Math.min(n-1,v+extent*px);i++){
      for(let j=Math.max(0,Math.ceil(u-extent*px));j<=Math.min(n-1,u+extent*px);j++){
        const distance=Math.sqrt((i-v)**2+(j-u)**2)/px
        if(distance>extent)continue
        const f=1-T.MathUtils.smoothstep(distance,radius*.48,extent)
        const index=2*(i*n+j)
        const a=255*strength*f
        if(a<=data[index])continue
        data[index]=a
        data[index+1]=T.MathUtils.clamp(Math.round((y+32)*2),0,255)
      }
    }
  }
  const map=new T.DataTexture(data,n,n,T.RGFormat)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

const declarations=`
${toonUniforms}
uniform sampler2D dayNoise,dayFoot;
uniform float dayTime,dayCloud,dayStrength,dayTexel,dayBounce;
uniform vec3 daySky;
uniform mat4 dayTransform;
uniform highp sampler2DShadow dayShadowMap;
`
const lighting=`
{
  vec3 dPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 dNormal=(vec4(normal,0.)*viewMatrix).xyz;
  vec3 dEye=normalize(vViewPosition);
  float dFacing=clamp(dot(normal,dEye),0.,1.);
  float dUp=dNormal.y*.5+.5;
  float dCloud=1.;
  if(dayCloud>0.){
    vec2 driftUv=(dPos.xz+vec2(1.03,.71)*dPos.y+vec2(.52,-.24)*dayTime)*.00081;
    float skyField=texture2D(dayNoise,driftUv).r;
    dCloud-=dayCloud*smoothstep(.46,.78,skyField);
  }
  // Resolve the local penumbra only where the six-metre frustum intersects
  // a receiver. Depth comparison keeps a wall above a traveller clean.
  float dShade=1.;
  if(dayStrength>0. && dot(vViewPosition,vViewPosition)<196.){
    vec3 q=(dayTransform*vec4(dPos,1.)).xyz*.5+.5;
    q.z-=.0045;
    if(all(greaterThan(q,vec3(0.))) && all(lessThan(q,vec3(1.)))){
      vec3 delta=vec3(.78*dayTexel,.33*dayTexel,0.);
      float cover=.25*(texture(dayShadowMap,q+delta)+texture(dayShadowMap,q-delta)
        +texture(dayShadowMap,q+vec3(-delta.y,delta.x,0.))+texture(dayShadowMap,q+vec3(delta.y,-delta.x,0.)));
      dShade-=dayStrength*(1.-cover);
    }
  }
  float dEnergy=dot(reflectedLight.directDiffuse,vec3(.3,.58,.12));
  float dLuma=dot(diffuseColor.rgb,vec3(.3,.58,.12));
  float dLit=clamp(dEnergy/(.021+dLuma),0.,1.);
  vec3 dSky=daySky*dayBounce;
  vec2 dFoot=texture2D(dayFoot,clamp(dPos.xz/224.+.5,0.,1.)).rg;
  float dContact=dFoot.r*(1.-smoothstep(.2,2.3,abs(dPos.y-(dFoot.g*127.5-32.))));
  dContact*=1.-smoothstep(107.,112.,max(abs(dPos.x),abs(dPos.z)));
  // Warm reflected light under overhangs and a cool sheen on sky-facing
  // facets. Keep luminous windows and magic outside the shadow term.
  vec3 dFill=mix(vec3(.89,.76,.72),vec3(.86,.96,1.075),dUp);
  outgoingLight+=reflectedLight.indirectDiffuse*(dFill-1.);
  outgoingLight+=reflectedLight.directDiffuse*(dCloud-1.);
  float dEdge=1.-dFacing;
  outgoingLight+=dSky*(.007+.048*dEdge*dEdge*dEdge)*dUp*(.25+dLuma);
  #if NUM_DIR_LIGHTS > 0
    vec3 dHalf=normalize(dEye+directionalLights[0].direction);
    float dGloss=max(0.,dot(dHalf,normal));
    float dSpark=dGloss*dGloss;dSpark*=dSpark;dSpark*=dSpark;
    dSpark*=dSpark;
    float dGrain=texture2D(dayNoise,(dPos.xz+dPos.y*vec2(.63,-.74))*.149).r;
    float dWeather=(dGrain-.48)*(1.-smoothstep(16.,89.,length(vViewPosition)));
    outgoingLight+=(outgoingLight-totalEmissiveRadiance)*dWeather*.22;
    outgoingLight+=directionalLights[0].color*dLit*dCloud*(.029+.036*dWeather)*dSpark*(.55+dSpark*dSpark);
    ${landscapeToon}
  #endif
  outgoingLight=mix(totalEmissiveRadiance,outgoingLight,dShade*(1.-.43*dContact));
}
`

export function sunlight(world,region,obstacles){
  const {scene,clock,tex}=world
  const shadow=travellingShadow(world),ao=footings(world,obstacles)
  const cloudy=[0,1,3,5,6,10,11,12].includes(region)
  const sky=scene.fog.color.clone()
  const uniforms={...world.pigments,...shadow.uniforms,dayTime:clock,dayFoot:{value:ao},dayNoise:{value:tex},daySky:{value:sky},
    dayCloud:{value:cloudy?.31:0},dayBounce:{value:cloudy?1:.5}}
  const seen=new Set(),restore=[]
  scene.traverse(o=>{
    // Apply the landscape light to masonry and props. The two
    // skinned travellers already have their own cel and outline programs.
    if(!o.isMesh||o.isSkinnedMesh)return
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m||seen.has(m)||m.transparent||m.userData.own||world.real&&m.userData.real===false||!(m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshStandardMaterial))continue
      seen.add(m)
      const original=m.onBeforeCompile,program=m.customProgramCacheKey,key=program.call(m)
      m.customProgramCacheKey=()=>key+(world.real?'-ardora-natural'+[region,!!world.overland,m.userData.land||0,m.userData.bump??1]:'-ardora-sunlight')
      m.onBeforeCompile=function(s,r){
        original.call(this,s,r)
        const hook='#include <opaque_fragment>'
        if(!s.fragmentShader.includes(hook))return
        Object.assign(s.uniforms,uniforms)
        if(world.real){
          const leaf=m.alphaTest>0,bump=m.userData.bump??1
          const land=region===3&&!world.overland&&m.userData.land?landscape.replace('landPath',m.userData.land===3?'1.':'.0'):''
          s.fragmentShader=declarations+realDeclarations+s.fragmentShader
            .replace('#include <normal_fragment_maps>',m=>m+(leaf?'\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.25,.65,.1))),diffuseColor.rgb,'+(world.night?'.55)*.62;':'.8)*.86;'):'\n'+land+realRelief.replaceAll('realBump',bump.toFixed(2)).replaceAll('realChroma',(world.chroma??.74).toFixed(2))))
            .replace(hook,lighting.replace(landscapeToon,realLight.replace('realBack',world.night?'.1':'.34').replace('realUnder',world.night?'.5':'1.05').replace('realOver',world.night?'1.06':'1.6').replace('realBlue',world.night?'0.':'1.').replace('realCel',(world.look?.cel??.8).toFixed(2)))+'\n'+hook)
          return
        }
        s.fragmentShader=declarations+s.fragmentShader.replace(hook,lighting+'\n'+hook)
      }
      m.needsUpdate=true
      restore.push(()=>{m.onBeforeCompile=original;m.customProgramCacheKey=program})
    }
  })
  return {ask:shadow.ask,update:shadow.update,dispose(){shadow.dispose();ao.dispose();for(const undo of restore)undo()}}
}
