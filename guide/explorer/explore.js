// Walk or fly through the lands of Ardora without the game around them.
// Only the world is here: no characters, no story, no files to download.
import '../../src/realms/install.js'
import * as T from 'three'
import {makeWorld} from '../../src/world.js'
import {scenes} from '../../src/scenes/index.js'
import {regions} from '../../src/regions.js'
import {region,setRegion,cellar,ground,useLandscape} from '../../src/route.js'
import {landscape} from '../../src/adventure/landscape.js'
import {departure} from '../../src/adventure/network.js'
import {magic} from '../../src/adventure/magic.js'
import {faded,kinds} from '../../src/adventure/faded/index.js'
import {steer,stepBody,vertical,leap,land as stand,glide} from '../../src/cast/stride.js'
import {throne,throneCeiling} from '../../src/throne-ground.js'
import {show,plans} from './show.js'
import {buildUp,assemble,creatureStages} from './build-up.js'
import {flightLimit} from '../../src/adventure/vault.js'
import {begin as trainStart} from '../../src/train-ground.js'

const slugs=['aster','sunreach','veil','skysea','deep','rail','vale','stars','castle','nest','village','frost','spring','wood']
// Three rooms of their own and the long road between the lands.
const extra={vault:{under:0,name:'Vault of Tides',at:{x:0,z:19.1,yaw:0,pitch:-.087}},throne:{under:4,name:'The Throne Hall',at:throne.enter},
  train:{under:5,name:'The Luggage Train',at:trainStart},road:{under:1,name:'The High Road'}}
const places=[...slugs,...Object.keys(extra)]
// What can be left out of the picture, to see what each part does.
const layers=[['Full picture'],['Without glow','glow'],['Without toon and ink','cel'],['Without the shared light','light','cel'],['Without surface shaders','surface','light','cel'],
  ['Without haze','fog'],['Without shadows','shadow'],['Without the art layer','art'],['Only shapes','grey']]
const el=id=>document.getElementById(id),canvas=el('view'),asked=new URLSearchParams(location.search)
const spells=['star1','star2','star3','star4','charged','moon','sun']
const hero={x:0,z:72,yaw:0,pitch:-.1,alt:0,vy:0,bob:0},drift={x:0,z:0},keys=new Set(),visited=new Set()
let world,inner,fx,creatures=[],place='aster',time=0,before=0,layer=0,touring=false,hold=false,off=new Set(),film=null,filmTime=0,playing=null

const grey=new T.MeshLambertMaterial({color:0xc9cbd8})
function open(slug,without=[],building=false){
  film=null;off=new Set(without);place=slug;document.body.classList.add('waiting')
  stop();fx?.dispose();fx=null;creatures=[];made=null;world?.dispose()
  const room=extra[slug],id=room?room.under:slugs.indexOf(slug),{fog,sun}=regions[id]
  if(id<0)throw Error('No land called '+slug)
  cellar(false);setRegion(id)
  if(slug==='road')useLandscape(landscape())
  else if(room)cellar(slug)
  // Every land has one art module. Stand in front of it to reach the world it
  // is given, and to leave parts of the look out.
  const art=scenes[id]
  scenes[id]={...art,look:{...art.look,...(off.has('glow')?{glow:0}:{}),...(off.has('cel')?{cel:0}:{})},
    enrich(w){
      inner=w;const move=off.has('art')?null:art.enrich(w)
      // The shared light leaves alone what says that it has a light of its own.
      if(off.has('light'))w.scene.traverse(o=>{for(const m of [o.material].flat())if(m)m.userData.own=true})
      return move
    }}
  try{inner=null;world=makeWorld(canvas,world?.renderer,null,null,null,room&&slug!=='road'?slug:false)}
  finally{scenes[id]=art}
  if(off.has('cel')&&inner)inner.pigments.toonPower.value=0
  if(off.has('surface'))world.scene.traverse(o=>{for(const m of [o.material].flat())if(m?.isMeshLambertMaterial||m?.isMeshStandardMaterial){m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'plain';m.needsUpdate=true}})
  if(off.has('fog'))world.scene.fog.density=0
  if(off.has('shadow'))world.scene.traverse(o=>{if(o.isDirectionalLight)o.castShadow=false})
  if(off.has('grey'))world.scene.overrideMaterial=grey
  fx=magic(world.scene,{ground,glow:inner?.glow,small:!!inner?.mobile})
  stand(hero);Object.assign(hero,{x:0,z:72,yaw:0,pitch:-.1,...(slug==='road'?departure(1,0):room?.at)})
  drift.x=drift.z=0;before=0;touring=false
  el('land').replaceChildren(room?room.name:regions[id].name,Object.assign(document.createElement('small'),{textContent:(places.indexOf(slug)+1)+' of '+places.length}))
  if(building){const {plan}=building,at=plan?.eye??building;film=buildUp(world,inner,{x:at.x??hero.x,z:at.z??hero.z,ground,plan});filmTime=0}
  el('layer').textContent=layers[layer][0];el('stage').hidden=!film;buttons()
}
// The next wild creature comes together a few steps in front of you.
const wild=Object.keys(kinds);let next=0,made=null,madeTime=0
function bring(){
  for(const {c} of creatures.splice(0))c.dispose()
  const s=Math.sin(hero.yaw),c=-Math.cos(hero.yaw),kind=wild[next++%wild.length],x=hero.x+s*4,z=hero.z+c*4
  const one=put(kind,x,z,-hero.yaw);hero.pitch=Math.atan2(ground(x,z)+one.tall*.5-ground(hero.x,hero.z)-hero.alt-1.72,4);one.land?.(region)
  made=assemble(one.root);madeTime=0
}
// A film with words: "aster" is the whole land from an empty scene, "stag" one creature, "sun" one spell.
const words=el('words'),pen=words.getContext('2d')
function stop(){
  if(!playing)return
  playing.end();playing=null;pen.clearRect(0,0,words.width,words.height);document.body.classList.remove('playing')
}
function perform(name){
  layer=0;touring=false
  const it=show(name,{ground,put,lines:LINES,open(slug,plan){open(slug,[],{x:0,z:72,plan});return {world,film,inner,fx}}})
  film=null;filmTime=0;playing=it;el('stage').hidden=true;document.body.classList.add('playing');return it
}
// The same land once more, from the bare ground to the last spark.
function rebuild(){if(place==='aster'){perform('aster');return}
  layer=0;const {x,z,yaw,pitch,alt,air,flying}=hero;open(place,[],hero);Object.assign(hero,{x,z,yaw,pitch,alt,air,flying});buttons()}
// A creature of the wild, standing where it is put.
function put(kind,x,z,yaw=0,pose={}){
  const c=faded(kind,{small:!!inner?.mobile});c.root.position.set(x,ground(x,z),z);c.root.rotation.y=yaw;world.scene.add(c.root);creatures.push({c,pose});return c
}
function cast(kind,far=6){
  const s=Math.sin(hero.yaw),c=-Math.cos(hero.yaw),y=ground(hero.x,hero.z)+hero.alt,V=T.Vector3
  const x=hero.x+s*far,z=hero.z+c*far,feet=new V(hero.x+s*3,ground(hero.x+s*3,hero.z+c*3)+.05,hero.z+c*3)
  fx.cast(kind,kind==='moon'?feet:new V(hero.x+s*.6,y+1.2,hero.z+c*.6),kind==='moon'?feet:new V(x,ground(x,z)+(kind==='sun'?0:.9),z),()=>{},{yaw:hero.yaw})
}
const limit=()=>place==='throne'?throneCeiling(hero.x,hero.z):place==='vault'?flightLimit(hero.x,hero.z):place==='road'?48:region===8?6.8:region===4?32:40
const floor=()=>region===3&&!extra[place]?18:.18
function move(dt){
  const k=(...codes)=>codes.some(c=>keys.has(c))?1:0
  hero.yaw+=(k('ArrowRight')-k('ArrowLeft'))*dt*1.4
  const side=k('KeyD')-k('KeyA'),ahead=k('KeyW','ArrowUp')-k('KeyS','ArrowDown'),{dx,dz}=steer(side,ahead,hero.yaw)
  const fast=k('ShiftLeft','ShiftRight'),pace=hero.flying?(fast?20:9):fast?6.6:4.2,ease=1-Math.exp(-dt*(hero.flying?4:13))
  drift.x+=(dx*pace-drift.x)*ease;drift.z+=(dz*pace-drift.z)*ease
  stepBody(hero,drift.x*dt,drift.z*dt,ground,world.obstacles,floor())
  vertical(hero,dt,ground,world.obstacles,k('Space'),k('KeyZ'),limit(),{aim:hero.flying?ahead*pace*glide(hero.pitch,true):0,floor:floor()})
}
// The camera the land was last drawn with, for words that point at things.
const lens=new T.PerspectiveCamera()
function camera(){
  const v=world.view;lens.position.set(...v.cam);lens.lookAt(...v.look);lens.fov=v.fov;lens.aspect=canvas.clientWidth/canvas.clientHeight;lens.near=.1;lens.far=2100;lens.updateProjectionMatrix();lens.updateMatrixWorld()
  return lens
}
// spell: a film can give the light a time of its own.
function draw(t,dt,spell){
  for(const {c,pose} of creatures)c.pose({t,dt,move:0,wind:0,strike:0,hurt:0,free:0,alert:0,...pose})
  fx?.paint(spell?.dt??dt,spell?.t??t,hero,ground(hero.x,hero.z)+hero.alt,[])
  world.begin(performance.now());world.draw(t,hero,visited,dt)
}
function frame(ms){
  requestAnimationFrame(frame)
  if(hold||!world.prepared(hero))return
  const dt=before?Math.min(.1,(ms-before)/1000):0;before=ms;time+=dt
  if(touring&&!world.drone.active()){touring=false;buttons()}
  if(!touring&&!playing)move(dt)
  if(made){madeTime+=Math.min(dt,.05);made.at(madeTime);const on=madeTime<made.seconds+2.5;el('stage').textContent=on?creatureStages[made.stage]?.text??'':'';el('stage').hidden=!on;if(!on)made=null}
  if(film&&!film.done){filmTime+=Math.min(dt,.05);film.at(filmTime);el('stage').textContent=film.done?'':film.stage?.text??'';el('stage').hidden=film.done}
  if(playing){
    filmTime+=Math.min(dt,.05);playing.at(filmTime)
    draw(time,dt,playing.spell?.())
    const k=Math.min(devicePixelRatio,2);if(words.width!==innerWidth*k){words.width=innerWidth*k;words.height=innerHeight*k}
    playing.words(pen,words.width,words.height,camera(),filmTime)
    if(filmTime>=playing.seconds)stop()
  }
  else draw(time,dt)
  document.body.classList.remove('waiting')
}
function buttons(){el('fly').setAttribute('aria-pressed',!!hero.flying);el('tour').setAttribute('aria-pressed',touring)}
function fly(){
  if(hero.flying)hero.landing=!hero.landing
  else{Object.assign(hero,{air:true,fall:false,support:false});leap(hero)}
  buttons()
}
function tour(){touring=!touring&&world.drone.start(world.drone.count);if(!touring)world.drone.stop();buttons()}
function step(by){layer=0;open(places[(places.indexOf(place)+by+places.length)%places.length])}
function peel(){layer=(layer+1)%layers.length;const {x,z,yaw,pitch,alt,air,flying}=hero;open(place,layers[layer].slice(1));Object.assign(hero,{x,z,yaw,pitch,alt,air,flying});buttons()}

el('back').onclick=()=>step(-1);el('on').onclick=()=>step(1);el('fly').onclick=fly;el('tour').onclick=tour;el('layer').onclick=peel;el('build').onclick=rebuild;el('wild').onclick=bring
for(const b of document.querySelectorAll('button'))b.addEventListener('click',()=>b.blur())
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
  if(playing)return stop()
  keys.add(e.code);if(e.repeat)return
  if(e.code==='Space'&&!hero.air)leap(hero)
  if(e.code==='KeyF')fly()
  if(e.code==='KeyT')tour()
  if(e.code==='KeyL')peel()
  if(e.code==='KeyB')rebuild()
  if(e.code==='KeyC')bring()
  if(e.code==='KeyH')document.body.classList.toggle('clean')
  if(e.code==='BracketLeft')step(-1)
  if(e.code==='BracketRight')step(1)
  const n=Number(e.key);if(n>=1&&n<=spells.length)cast(spells[n-1])
})
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear())
const look=(dx,dy,f)=>{hero.yaw+=dx*f;hero.pitch=Math.min(1.29,Math.max(-1.32,hero.pitch-dy*f))}
// The mouse is caught by a click. Where that is not allowed, dragging turns the view.
// On a phone the left half walks and the right half looks.
const fingers=new Map()
canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'){Promise.resolve(canvas.requestPointerLock?.()).catch(()=>{})}
  canvas.setPointerCapture?.(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,walks:e.pointerType!=='mouse'&&e.clientX<innerWidth/2})
})
canvas.addEventListener('pointermove',e=>{
  if(document.pointerLockElement===canvas){look(e.movementX,e.movementY,.0022);return}
  const f=fingers.get(e.pointerId);if(!f)return
  if(f.walks){
    for(const c of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft'])keys.delete(c)
    const x=e.clientX-f.x0,y=e.clientY-f.y0;if(x>18)keys.add('KeyD');if(x<-18)keys.add('KeyA');if(y>18)keys.add('KeyS');if(y<-18)keys.add('KeyW');if(Math.hypot(x,y)>70)keys.add('ShiftLeft')
  }else look(e.clientX-f.x,e.clientY-f.y,.0042)
  f.x=e.clientX;f.y=e.clientY
})
const lift=e=>{if(fingers.get(e.pointerId)?.walks)for(const c of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft'])keys.delete(c);fingers.delete(e.pointerId)}
canvas.addEventListener('pointerup',lift);canvas.addEventListener('pointercancel',lift)

// For pictures and for trying things in the console of the browser.
window.explorer={perform,camera,places,layers,hero,open,put,cast,draw,ground,get world(){return world},get inner(){return inner},get fx(){return fx},get film(){return film},set hold(v){hold=v}}
open(places.includes(asked.get('land'))?asked.get('land'):'aster',asked.get('off')?.split(',')??[])
if(plans[asked.get('film')])perform(asked.get('film'))
requestAnimationFrame(frame)
