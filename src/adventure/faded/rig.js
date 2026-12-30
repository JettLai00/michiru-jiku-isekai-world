// Turns a creature written down as bones, clay and a pose into something that
// lives in the scene: two draw calls, shared geometry, nothing made per frame.
import * as T from 'three'
import {Model,clamp,step} from './craft.js'
import {dress} from './paint.js'

const {sin,cos,exp,min,max,PI,sqrt,abs}=Math
const cache=new Map()
let born=0

function geometryOf(spec,small){
  const key=spec.name+(small?'-small':''),fine=spec.fine[small?1:0],kept=cache.get(key)
  if(kept){kept.users++;return kept}
  const model=new Model(Object.keys(spec.bones),fine)
  spec.build(model,fine)
  const made={...model.finish(),users:1};cache.set(key,made)
  return made
}

// Bones of a leg hang on the root, so a planted foot stays where it is put.
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),pole=new T.Vector3(),knee=new T.Vector3()
export class Leg{
  constructor(rig,hip,up,low,foot,bend){
    const at=n=>new T.Vector3(...rig.at[n])
    this.hipBone=rig.B[hip];this.up=rig.B[up];this.low=rig.B[low];this.foot=rig.B[foot];this.bend=bend
    this.joint=at(up).sub(at(hip));this.home=at(foot);this.restUp=at(low).sub(at(up));this.restLow=at(foot).sub(at(low))
    this.l1=this.restUp.length();this.l2=this.restLow.length();this.restUp.normalize();this.restLow.normalize()
  }
  // x,y,z: how far the foot is from where it stands at rest. roll: toe down.
  set(x,y,z,roll=0,bend=this.bend){
    const h=this.hipBone
    a.copy(this.joint).multiply(h.scale).applyQuaternion(h.quaternion).add(h.position)
    b.set(this.home.x+x,this.home.y+y,this.home.z+z)
    c.subVectors(b,a);let d=c.length();const far=(this.l1+this.l2)*.9985
    if(d>far){c.multiplyScalar(far/d);b.addVectors(a,c);d=far}
    c.multiplyScalar(1/d);pole.set(0,0,bend).addScaledVector(c,-c.z*bend).normalize()
    const k=(this.l1*this.l1-this.l2*this.l2+d*d)/(2*d),o=sqrt(max(0,this.l1*this.l1-k*k))
    knee.copy(a).addScaledVector(c,k).addScaledVector(pole,o)
    this.up.position.copy(a);this.up.quaternion.setFromUnitVectors(this.restUp,c.subVectors(knee,a).normalize())
    this.low.position.copy(knee);this.low.quaternion.setFromUnitVectors(this.restLow,c.subVectors(b,knee).normalize())
    this.foot.position.copy(b);this.foot.rotation.set(roll,0,0)
  }
}
// One step: where a foot is at a moment of its round. duty is the share spent
// on the ground, reach the way the body covers meanwhile.
export const foot={z:0,y:0,roll:0,down:true}
export function stride(phase,duty,reach,lift){
  const p=phase-Math.floor(phase)
  if(p<duty){foot.z=reach*(.5-p/duty);foot.y=0;foot.roll=0;foot.down=true}
  else{const q=(p-duty)/(1-duty),e=q*q*(3-2*q);foot.z=reach*(e-.5);foot.y=lift*sin(PI*q)**1.3;foot.roll=lift?.9*sin(2*PI*q)*(q<.5?1:.45):0;foot.down=false}
  return foot
}

export function creature(spec,{hue=spec.hue,small=false,style={value:.76}}={}){
  const kept=geometryOf(spec,small),root=new T.Group(),B={},at={},names=Object.keys(spec.bones),look=dress(spec,hue??spec.hue,style,small)
  root.name=spec.name
  for(const n of names){
    const [up,p]=spec.bones[n];at[n]=p;const q=up?at[up]:[0,0,0]
    B[n]=new T.Bone();B[n].name=n;B[n].position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);(up?B[up]:root).add(B[n])
  }
  root.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(names.map(n=>B[n])),reach=new T.Sphere(new T.Vector3(0,spec.tall*.55,0),max(spec.tall*1.25,spec.reach??0)),still=new T.Matrix4()
  const body=new T.SkinnedMesh(kept.body,look.body),line=new T.SkinnedMesh(kept.line,look.ink)
  for(const m of [body,line]){m.bind(skeleton,still);m.boundingSphere=reach;root.add(m)}
  line.renderOrder=1
  const rig={B,at,u:look.u,rest:{}},seed=born++*1.618%7
  for(const n of names)rig.rest[n]=B[n].position.clone()
  // Left and right halves under one name, so a pose can walk through both.
  rig.two=[1,-1].map(k=>{const o={k,at:{}};for(const n of names)if(n.at(-1)===(k>0?'L':'R')){o[n.slice(0,-1)]=B[n];o.at[n.slice(0,-1)]=rig.rest[n]}else if(/[LR]\d$/.test(n)&&n.at(-2)===(k>0?'L':'R'))o[n.slice(0,-2)+n.at(-1)]=B[n];return o})
  spec.wire?.(rig)
  // What the face shows this frame: every pose starts from the same calm one.
  const mien={shut:0,cross:0,joy:0,wince:0,smile:0,open:0,blush:.35,lamp:0,x:0,y:0}
  const s={t:0,dt:0,move:0,wind:0,strike:0,hurt:0,free:0,alert:0,seed,walk:seed,calm:0,mien,wet:0}
  let gone=false,wake=0,last=0
  // fall: 0 to 1, beaten, it tips over with its eyes shut and lies still. ash: 0 to 1, it
  // goes as light, from the feet to the head. (foes.js turns the whole body over.)
  function pose({t=0,dt=0,move=0,wind=0,strike=0,hurt=0,free=0,alert=0,cast=0,home=0,tight=0,fall=0,ash=0}={}){
    if(fall>0){t=last;move=wind=strike=alert=0;hurt=max(0,1-fall*1.3)}else last=t
    s.cast=cast;s.home=home;s.tight=tight
    s.t=t+seed;s.dt=dt=min(.1,max(0,dt));s.wind=clamp(wind);s.strike=clamp(strike);s.hurt=clamp(hurt);s.free=clamp(free);s.alert=clamp(alert)
    // Speed and attention ease in, so a sudden change never snaps a limb.
    const k=dt?1-exp(-9*dt):1;s.move+=(clamp(move)-s.move)*k;wake+=(s.alert-wake)*(dt?1-exp(-6*dt):1);s.alert=wake
    const q=(s.t*.93)%4.3,blink=max(1-abs(q-.12)/.09,(1-abs(q-2.52)/.08),0)
    mien.shut=s.wind>.02||s.strike>0||s.free>.04&&s.free<.75?0:blink;mien.cross=mien.joy=mien.wince=mien.smile=mien.open=mien.lamp=0;mien.blush=.35;mien.x=.55*sin(s.t*.41)*sin(s.t*.23+1);mien.y=.2*sin(s.t*.37)
    spec.pose(rig,s,mien)
    if(fall>0){mien.cross=mien.joy=0;mien.open=.3*hurt;mien.smile=-.5;mien.lamp*=1-fall;mien.wince=fall<.5?1:0;mien.shut=1}
    const u=look.u;u.ash.value=ash
    u.mood.value.set(mien.joy>.5||mien.wince>.5?0:clamp(mien.shut),mien.cross,mien.joy,mien.wince)
    u.lips.value.set(mien.smile,mien.open,mien.blush,s.alert);u.tide.value.set(s.free,s.t%628.3,mien.lamp,s.hurt);u.gaze.value.set(mien.x,mien.y)
  }
  pose()
  return {root,tall:spec.tall,radius:spec.radius,pace:spec.pace??1,triangles:kept.triangles,pose,land:look.land,
    dispose(){
      if(gone)return;gone=true;root.removeFromParent();look.dispose();skeleton.dispose()
      // The numbers stay for the next of its kind, the graphics card is freed.
      if(!--kept.users){kept.body.dispose();kept.line.dispose()}
    }}
}
export {sin,cos,exp,min,max,PI,abs,step,clamp}
