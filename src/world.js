import {highroad} from './adventure/highroad.js'
import {vault} from './adventure/vault.js'
import {throneHall} from './scenes/throne.js'
import {trainRoom} from './scenes/train.js'
import {sunlight} from './cast/sunlight.js'
import {pigments} from './cast/toon.js'
import {finishFrame} from './cast/finish.js'
import {lens} from './real/lens.js'
import {preparation} from './cast/prepare.js'
import {glowState} from './real/glow.js'
import {gradeShaders} from './real/lens.js'
import {sceneOf} from './scenes/index.js'
import {pilot,defaultShots} from './cast/drone.js'
import {nearlands} from './scenery/nearlands.js'
import {farlands} from './scenery/farlands.js'
import {heartlands} from './scenery/heartlands.js'
import {turf} from './scenery/turf.js'
import {swifts} from './cast/swifts.js'
import * as T from 'three'
import {frameMeter} from './shared/frame-meter.js'
import {migration} from './scenery/tidewing.js'
import {buildTideRelics} from './scenery/tide-relics.js'
import {buildDeep} from './scenery/deep.js'
import {buildSkysea} from './scenery/skysea.js'
import {daylight} from './scenery/daylight.js'
import {buildSealine} from './scenery/sealine.js'
import {buildPanoramas} from './scenery/panoramas.js'
import {waysides} from './scenery/waysides.js'
import {horizon,noiseMap} from './scenery/horizon.js'
import {buildGrove} from './scenery/grove.js'
import {buildRelics} from './scenery/relics.js'
import {meadow} from './scenery/meadow.js'
import {lake} from './scenery/lake.js'
import {buildNightRelics} from './scenery/night-relics.js'
import {buildSunRelics} from './scenery/sun-relics.js'
import {drift,cloudSea} from './scenery/celestial.js'
import {ground,trail,clearing,sites,home,random,region as localRegion,overland} from './route.js'
import {exitGate} from './adventure/network.js'
import {sight} from './cast/sight.js'
import {regions} from './regions.js'

// Build once per visit. Keep the optional layers out of unrelated regions
// and update them before the water's reflection pass.
export function sceneDetails(world,index){
  const animate=(index<5?nearlands:index<10?farlands:heartlands)(world,index)
  const blades=index<8&&index!==4?turf(world):null
  const birds=[0,1,3,5,6].includes(index)?swifts(world,index):null
  const art=sceneOf(index).enrich(world)
  return (time,camera,hero)=>{
    animate?.(time,camera,hero)
    art?.(time,camera,hero)
    blades?.(camera)
    birds?.(time)
  }
}

function forest(region){
  const trees=region===1?[[-6,63,10,'rose'],[9,73,8,'amber']]:region===2?[[8.2,63,11.5,'orchid'],[-9,70,11,'mint']]:[[6.5,64,12,'amber'],[-10,74,13,'green'],[-17,53,8,'green'],[23,39,11,'green'],[-44,20,11,'red'],[32,-14,8,'amber']]
  const r=random(720+region*605)
  for(let i=0;i<160&&trees.length<38;i++){
    const x=r()*175-87,z=r()*150-54
    if(ground(x,z)<2.3||region===1&&ground(x,z)<8||trail(x,z)<4||clearing(x,z)<6||Math.abs(x)<16&&z>0||trees.some(([u,v])=>Math.hypot(x-u,z-v)<8))continue
    trees.push([x,z,5+r()*9,(region===2?['mint','mint','orchid','mint']:region===1?['rose','amber','rose','red']:['amber','green','red','green'])[i%4]])
  }
  // Keep the crown beside the hourglass out of the arrival sightline.
  if(region===1){
    const hourglass=sites[2]
    for(const tree of trees){
      if(Math.hypot(tree[0]-hourglass.x,tree[1]-hourglass.z)<8)tree[2]=Math.min(tree[2],7.1)
    }
  }
  return trees
}
export function makeWorld(canvas,existing,party,audio,game,inside=false){
  const region=overland?0:localRegion
  const area=regions[region],mobile=matchMedia('(pointer: coarse)').matches||canvas.clientWidth<740
  const renderer=existing||new T.WebGLRenderer({canvas,antialias:!(party&&mobile&&party.quality()==='smooth'),alpha:false})
  const meter=frameMeter(renderer)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.08,overland||region>=5?2100:1400)
  const dusk=region===1,night=region===2,sky=region===3,deep=region===4
  const world_real_night=region===7&&!overland&&!inside&&!game?.painted
  scene.fog=new T.FogExp2(...area.fog||[[0xb4d7f1,0xff9569,0x322d80,0xc7e2ff,0x095488,0xa4dafa,0xc0dfef,0x4b689b][region],[.00192,.00266,.00192,.00265,.0066,.00115,.00124,.00129][region]])
  const sun=new T.DirectionalLight(...area.sun||[[0xffe7ba,0xffab65,0x9cefff,0xfff3cb,0xb5ffff,0xfff0ce,0xffedbb,0x9abaff][region],[2.28,2.28,1.45,2.3,2,2.42,2.55,.63][region]])
  if(region===5)sun.position.set(-58,155,-131)
  else if(region===6)sun.position.set(-145,190,-50)
  else if(sky)sun.position.set(-128,90,-220)
  else sun.position.set(-160,155,-110)
  scene.add(sun,area.hemi?new T.HemisphereLight(...area.hemi):region===7?new T.HemisphereLight(0x7799ff,0x353151,world_real_night?.95:.58):deep?new T.HemisphereLight(0x71e0ff,0x7476ca,1.72):new T.HemisphereLight(night?0x9477ff:dusk?0xffc6bc:0xe2f3ff,night?0x6654bd:0xcfb2ae,night?1.22:1.86))
  const obstacles=[],block=(x,z,r,height=Infinity,over)=>{
    const base=ground(x,z)
    // A solid with no height given still ends somewhere. "over" is where she can
    // fly across it. It is no platform, so nobody lands on empty air.
    // Whoever names that height knows there is nothing above it, so the lens need not mind it there.
    obstacles.push({x,z,r:r+.32,top:base+height,over:base+(over??(r<1.5?7:14)),clear:over!==undefined})
  }
  const tex=noiseMap(),clock={value:0}
  const world={touched:[],overland,obstacles,scene,renderer,ground,trail,clock,sites,block,tex,party,sun,mobile,thunder:audio?.thunder,chime:audio?.chime,roar:audio?.roar,prompt:party?.prompt,trees:!overland&&region<3?forest(region):[]}
  // Every place shares one look: natural light and relief, gathered into toon
  // bands with ink. Skysea and Starwatch have a natural sky of their own.
  world.real=!game?.painted
  const open=world.real&&!overland&&!inside&&(region===3||region===7)
  const art=sceneOf(region,overland)
  world.glow=world.real?glowState():null
  if(open&&region===3){scene.fog.color.set(0x9dbfe2);scene.fog.density=.0019}
  world.look={exposure:.74,glow:.07,saturation:1.05,chroma:.92,...(inside==='vault'?null:art.look)}
  world.sun=sun;world.chroma=world.look.chroma;world.night=world_real_night
  let reveal,clearLake,grass,environment,rays,scenery
  if(party)document.getElementById('memory').hidden=true
  game?.mount(world,inside)
  const trace=!overland&&!inside&&!area.build&&party?.starTrace(world,region)
  if(overland)scenery=highroad(world)
  else if(inside)scenery=inside==='throne'?throneHall(world):inside==='train'?trainRoom(world):vault(world)
  else if(area.build)scenery=area.build(world)
  else if(region<3){
    reveal=horizon(scene,tex,clock,party)
    clearLake=dusk?cloudSea(world):lake(world)
    drift(world)
  }else if(region>=5){
    if(region<7)environment=daylight(world)
    scenery=region===5?buildSealine(world):buildPanoramas(world)
    grass=meadow(world)
  }else{
    environment=sky?buildSkysea(world):buildDeep(world)
    rays=migration(scene,deep,sun.position)
  }
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(party?(mobile?1024:2048):3072)
  Object.assign(sun.shadow.camera,{left:-119,right:119,top:119,bottom:-119,near:70,far:444})
  if(overland)Object.assign(sun.shadow.camera,{left:-480,right:480,top:480,bottom:-480,near:140,far:1420})
  if(inside==='throne')Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00018;sun.shadow.normalBias=.052;sun.shadow.radius=2
  if(!overland&&!inside&&region<3){grass=meadow(world);buildGrove(world)}
  const relics=overland||inside||area.build?null:region>=5?waysides(world):[buildRelics,buildSunRelics,buildNightRelics,buildTideRelics,buildTideRelics][region](world)
  world.pigments=pigments(region,party?.style??{value:.76})
  const details=inside?()=>{}:overland?art.enrich(world)??(()=>{}):sceneDetails(world,region)
  if(party)scene.add(party.root)
  if(party?.others)scene.add(...[party.others.root,party.someone.root].filter(Boolean))
  const lighting=(party||world.real)&&sunlight(world,region,overland?[]:obstacles)
  if(world.real)gradeShaders(scene)
  const finish=world.real?lens(world):finishFrame(world)
  const view=party?.line&&sight({renderer,scene,straight:finish.straight,hide:()=>[party.root,party.others?.root,party.someone?.root]})
  const reel=inside||overland&&!art.shots.length?[]:art.shots.length?art.shots:defaultShots(sites,{x:0,z:72},ground)
  const drone=pilot(reel,ground,{mobile})
  // Placed last, when every wall and tree of the land is known.
  party?.someone?.mount(world,region,overland||inside||game?.arena()?null:{sites,home,gate:exitGate,floor:region===3?18:.18,trail,posts:[{x:region===12?2.53:region===5?-3.43:3.45,z:region===5?74:69.4}]})
  let scale=1,frames=0,quality,fast=0,slow=0,width,height,stale=false
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    width=w;height=h
    quality=party?.quality()
    const budget=quality==='smooth'?(mobile?400000:930000):quality==='auto'?(mobile?760000:1900000):2550000
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,2,Math.sqrt(budget/(w*h)))*scale)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    meter.reset();stale=true
  }
  // Safari can change the game frame when its toolbar collapses. Follow
  // the canvas's actual CSS box, including changes without a window event.
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{
    if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize()
  }):null
  resize();addEventListener('resize',resize)
  observer?.observe(canvas)
  const still=party&&matchMedia('(prefers-reduced-motion: reduce)')
  const shaders=preparation({renderer,scene,camera,ask(hero){
    // The blades around her are laid on the first call, in colours of their own.
    camera.position.set(hero.x,ground(hero.x,hero.z)+1.72+(hero.alt||0),hero.z);camera.updateMatrixWorld()
    details(0,camera,hero)
    world.alsoAsk?.();lighting?.ask();view?.ask();finish.ask(camera,quality,scale)
  }})
  // For what arrives after the land has opened: true when its shaders are there.
  world.warm=async()=>{
    const back=renderer.getRenderTarget();finish.ask(camera,quality,scale);renderer.setRenderTarget(back)
    for(let i=0;i<120&&!renderer.info.programs.every(p=>p.isReady());i++)await new Promise(r=>setTimeout(r,33))
  }
  let gate=0
  function draw(time,hero,visited,dt){
    stale=false
    if(quality!==party?.quality()){scale=1;resize()}
    if(quality==='auto'&&!api.pin&&++frames%80===0&&meter.stats.fps>0){
      const {fps,gpu,cpu}=meter.stats
      // A compositor can schedule at 30 Hz with plenty of GPU headroom.
      // Do not spend image quality chasing an external refresh ceiling.
      const pressure=gpu==null?fps<26&&cpu<14:gpu>15.6
      slow=pressure?slow+1:0;fast=(!pressure&&(fps>56||gpu!=null&&gpu<11))?fast+1:0
      const next=slow>=1?Math.max(.67,scale-.13):fast>=4?Math.min(1,scale+.08):scale
      if(Math.abs(next-scale)>.01){scale=next;fast=slow=0;resize()}
    }
    const {x,z,yaw,pitch,bob}=hero
    clock.value=time
    camera.position.set(x,ground(x,z)+1.72+bob+(hero.alt||0),z)
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    const walking=58+Math.max(0,1.16-camera.aspect)*21
    const fov=scenery?Math.min(105,Math.max(hero.ride?.deck?64:58,walking,Math.atan(.56/camera.aspect)*360/Math.PI)):
      hero.ride?Math.min(112,Math.max(63,Math.atan(.73/camera.aspect)*360/Math.PI)):
      rays?Math.min(97,Math.max(walking,Math.atan(.44/camera.aspect)*360/Math.PI)):walking
    if(fov!==camera.fov){camera.fov=fov;camera.updateProjectionMatrix()}
    rays?.(time,camera,hero.ride)
    party?.prompt()
    if(trace)trace(time,hero,visited)
    scenery?.(time,camera,hero.ride,hero,visited)
    game?.before(camera)
    const stage=party?.others?.stage,actor=stage?.actor()??drone.rider(dt)??hero
    party?.update({camera,hero:actor,dt,time,region,obstacles,ground,scale,drone:drone.active()||!!stage?.on,covered:!!view?.blocked()})
    view?.tick(party.line(),dt)
    const aerial=drone.frame(camera)
    canvas.style.opacity=aerial===false?'':(.12+.88*aerial).toFixed(3)
    game?.after(camera,dt)
    stage?.view(camera,clock.value,canvas.clientWidth,canvas.clientHeight,still.matches)
    if(party?.others){
      camera.updateMatrixWorld()
      party.someone.tick(camera,time,still.matches,actor,!!party.portrait?.())
      party.others.update({camera,hero:actor,dt,time,ground,renderer,scene,facing:party.facing,canvas,party,npc:party.someone.tag()})
    }
    // Somebody in 3D fills the picture while they talk.
    const chat=game?.lens?.()||party?.someone?.chat?.()
    if(chat){
      // A scene of the story keeps her and Jiku in the picture.
      party.root.visible=!!chat.keep;party.others.root.visible=false
      camera.position.set(...chat.cam);camera.lookAt(...chat.look);camera.fov=chat.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
    }
    if(api.view){
      // Inspection camera for development captures.
      camera.position.set(...api.view.cam);camera.lookAt(...api.view.look);camera.fov=api.view.fov??50;camera.updateProjectionMatrix()
    }
    details(time,camera,hero)
    world.reflect?.(time,camera)
    environment?.(time,sky?camera.position:camera,visited)
    grass?.(camera);relics?.(time,visited)
    gate=Math.min(1,gate+(visited.size===5?dt*.22:0))
    reveal?.(gate,time)
    meter.simulationDone()
    lighting?.update(time,stage?.on?stage.centre:hero,scale)
    finish.draw(camera,quality,scale)
    shaders.drawn()
    party?.finish(canvas)
    meter.end()
  }
  function dispose(){
    canvas.style.opacity=''
    if(party)scene.remove(party.root)
    if(party?.others)scene.remove(...[party.others.root,party.someone.root].filter(Boolean))
    shaders.dispose()
    lighting?.dispose()
    finish.dispose();view?.dispose()
    observer?.disconnect()
    meter.dispose();removeEventListener('resize',resize)
    const trash=new Set([tex])
    scene.traverse(node=>{
      if(node.isInstancedMesh)trash.add(node)
      if(node.geometry)trash.add(node.geometry)
      if(node.skeleton)trash.add(node.skeleton)
      for(const m of [node.material,node.customDepthMaterial].flat())if(m){
        trash.add(m)
        // Pictures handed over in onBeforeCompile are only listed by the renderer.
        for(const set of [m.uniforms,renderer.properties.get(m).uniforms])if(set)for(const u of Object.values(set))if(u?.value?.isTexture&&!u.value.isRenderTargetTexture&&!u.value.isDepthTexture)trash.add(u.value)
        for(const value of Object.values(m))if(value?.isTexture)trash.add(value)
      }
    })
    for(const item of trash)item.dispose()
    clearLake?.();sun.shadow.dispose();renderer.renderLists.dispose()
    renderer.shadowMap.enabled=false
  }
  const api={get stale(){return stale},view:null,pin:false,prepared:shaders.ready,draw,renderer,dispose,obstacles,drone,scene,stats:meter.stats,begin:meter.begin,reset:meter.reset}
  return api
}
