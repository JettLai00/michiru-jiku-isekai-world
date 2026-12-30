// Plays every spell, reaction and small effect without a screen. No number may
// be broken, no list may overflow, and nothing may stay behind.
import assert from 'node:assert/strict'
import * as T from 'three'
import {glowState,placeShocks,SHOCKS} from '../real/glow.js'
import {magic} from './magic.js'
import {casts} from './light/casts.js'
import {acts} from './light/acts.js'
import {ways} from './light/touches.js'
import {touches} from '../touch/list.js'

let lost=0
const V=(...p)=>new T.Vector3(...p),ground=(x,z)=>.2*Math.sin(x*.4)+.1*Math.cos(z*.7),most={}
function stage(small,reduced,own=true){
  const scene=new T.Scene(),glow=own?glowState():null,fx=magic(scene,{small,reduced,ground,glow}),layer=(glow?.scene??scene).getObjectByName('Light')
  const hero={x:0,z:0,yaw:0,alt:0,castYaw:0};let t=0
  const lists=()=>layer.children.filter(o=>o.isMesh).map(o=>{
    const g=o.geometry,strip=o.name.endsWith('strokes'),wash=o.name.endsWith('washes'),data=g.attributes.spot?.data?.array??g.attributes.position.array
    const mark=o.userData;lost=Math.max(lost,mark.lost);assert(!mark.hidden,'a danger mark found no place')
    const used=strip?g.drawRange.count/6*32:wash?0:g.instanceCount*16
    return {name:o.name,on:o.visible,data,used,full:strip||wash?used/data.length:g.instanceCount*16/data.length}
  })
  const step=(dt,targets=[],h=hero)=>{
    fx.paint(dt,t+=dt,h,ground(h.x,h.z)+h.alt,targets)
    for(const l of lists()){
      for(let i=0;i<l.used;i++)assert(Number.isFinite(l.data[i]),`${l.name} holds a broken number`)
      const key=(small?'phone ':'')+l.name;most[key]=Math.max(most[key]??0,l.full)
    }
    if(glow){
      assert(glow.dim>=0&&glow.dim<.8,'the land never goes black')
      for(const s of glow.shocks)assert(Number.isFinite(s.r)&&Math.abs(s.power)<.05&&!(reduced&&s.power),'a ring bends the picture gently, and never with reduced motion')
    }
  }
  return {scene,glow,fx,hero,lists,step}
}
for(const [small,reduced,own] of [[false,false,true],[true,false,true],[false,true,true],[true,true,false]]){
  lost=0
  const s=stage(small,reduced,own),{fx,step,lists,glow}=s,from=V(0,1.2,-.4)
  for(let i=0;i<4;i++)step(1/60)
  const quiet=what=>{step(1/60);for(const l of lists())assert(!l.on,what+' left '+l.name+' behind');if(glow)assert(!glow.busy&&!glow.dim&&glow.shocks.every(r=>!r.power),what+' left the picture bent or dark')}
  for(const [kind,act] of Object.entries(casts))for(const to of [V(0,.9,-6),V(3,4,-14),from.clone()]){
    let hits=0,when=0,age=0;fx.cast(kind,kind==='moon'?V(0,.1,0):from,kind==='moon'?V(0,.1,0):to,()=>{hits++;when=age},{yaw:.4})
    for(;age<act.life+.05;){age+=1/60;step(1/60)}
    assert.equal(hits,1,kind+' strikes once');assert(when>=act.hit-1e-6&&when<act.hit+.03,kind+' strikes on its beat');quiet(kind)
  }
  assert(!lost,'one spell alone fills a list')
  const foes=[{x:2,z:-4,y:0,hp:1},{x:-3,z:-5,y:0,hp:1}]
  for(const kind of ['stardust','eclipse','nova']){fx.react(V(0,1,-5),kind);for(let i=0;i<80;i++)step(1/60,foes);quiet(kind)}
  fx.dodge(V(0,.9,0),V(2.8,.9,0));fx.gift(V(1,1,-4),()=>V(0,1,0),.4);fx.free(V(0,0,-4),0x3f8fe0,1.4);for(let k=0;k<4;k++)fx.burst(V(k,1,-3),k)
  for(let i=0;i<110;i++)step(1/60);quiet('a small effect');assert(!lost,'small effects alone fill a list')
  // Every thing she can touch, near and far, and the biggest answer of each kind while a fight goes on.
  for(const t of Object.values(touches)){const far=fx.touch(from,V(2,3,-7),t.way,t);assert(far>=0&&far<.4,'the thread is quick');for(let i=0;i<165;i++)step(1/60);quiet('a touch: '+t.way)}
  for(const way of ways){fx.touch(from,from.clone(),way,{size:4});for(let i=0;i<165;i++)step(1/60);quiet('a touch at her own hand: '+way)}
  assert(!lost,'a touch alone fills a list')
  // The busiest moment a fight can bring, with signs, warnings and a slow frame.
  const crowd=[{x:1,z:-5,y:0,hp:9,mark:'star',tall:1.4,warning:{age:.4,delay:1,x:0,z:-3,r:2.4}},{x:-2,z:-5,y:0,hp:9,mark:'moon',warning:{age:.4,delay:1,x:0,z:-3,shape:'line',length:12,width:2.6,yaw:1}},{x:2,z:-7,y:0,hp:9,mark:'sun',size:2,kind:'demon'}]
  fx.cast('sun',from,V(0,.1,-7),()=>{});for(let i=0;i<66;i++)step(1/60,crowd)
  fx.cast('moon',V(0,.1,0),V(0,.1,0),()=>{});fx.react(V(0,1,-5),'nova');fx.react(V(1,1,-5),'stardust');fx.cast('star4',from,V(0,.9,-6),()=>{});fx.charge(1);fx.touch(from,V(0,2,-4),'notes',{size:1.5});fx.touch(from,V(0,2,-4),'splash',{size:1.5})
  for(let i=0;i<60;i++)step(i%9?1/60:.1,crowd)
  fx.charge(0);for(let i=0;i<240;i++)step(1/60);quiet('a great fight')
  // The review's worst case: Sunfall on a marked pack, some set free, the rest strike.
  const pack=[0,1,2,3,4].map(k=>({x:k-2,z:-6,y:0,hp:9,mark:'sun',warning:{age:0,delay:1.1,x:k-2,z:-3,r:2}}))
  fx.cast('sun',from,V(0,.1,-6),()=>{});for(let i=0;i<72;i++)step(1/60)
  for(let k=0;k<3;k++){fx.react(V(k,1,-6),'nova');fx.free(V(k,0,-6),0x3f8fe0,1.4)}
  for(let i=0;i<4;i++)step(1/60)
  for(let i=0;i<66;i++){for(const p of pack)p.warning.age+=1/60;step(1/60,pack)}
  for(let i=0;i<200;i++)step(1/60);quiet('a crowded fight')
  // Flight leaves a trail and no trace of it after she lands.
  const h={...s.hero,air:true,flying:true,alt:6};for(let i=0;i<90;i++){h.z-=.2;h.yaw+=.02;step(1/60,[],h)}
  for(let i=0;i<4;i++)step(1/60);quiet('flight')
  fx.dispose();assert.equal((glow?.scene??s.scene).children.length,0);assert.equal(s.scene.children.length,0,'the lamp goes with it')
}
{
  // A ring stands where its place stands on the picture, and never behind her.
  const list=Array.from({length:SHOCKS},()=>({at:V(),r:0,power:0})),out=list.map(()=>new T.Vector4()),eye=new T.PerspectiveCamera(60,2,.1,100);eye.updateMatrixWorld()
  assert.equal(placeShocks(list,eye,out),0);Object.assign(list[0],{r:1,power:.02});list[0].at.set(0,0,-5);list[1].power=.02;list[1].at.set(0,0,5)
  assert.equal(placeShocks(list,eye,out),1);assert(Math.abs(out[0].x-.5)<1e-6&&Math.abs(out[0].y-.5)<1e-6&&out[0].z>.1&&out[1].w===0)
  list[0].power=-.02;assert.equal(placeShocks(list,eye,out),1);assert(out[0].w<0,'a ring can pull inward')
}
assert(Object.keys(acts).length===8)
console.log('Every spell, reaction and small effect plays through and clears away. Fullest lists: '+Object.entries(most).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k.replace('Light • ','')+' '+Math.round(v*100)+'%').join(', '))
