// Simple creatures: one plain idea for each land, a snowman in the snow, a crab
// in the sea. They share how they move here, so each of them is only its shape,
// its colours and the way it strikes.
import * as T from 'three'
import {step,mix,profile,spring} from '../craft.js'
import {stride,sin,cos,PI,min,max,abs} from '../rig.js'

// Main, deep, light, accent and glow. They keep their own colours in every land.
export const colours=(...hex)=>()=>hex.map(c=>new T.Color(c))
// The coat they all share. More than half of the colour is left, so that one sees
// from afar what they are. kind 0 skin, 1 polished, 4 dull, 5 shines by itself.
export const coat=(more='',keep=.72)=>`
  // Whatever shines stays dark where the eyes are.
  vec3 at_=vec3(abs(r.x),r.yz)-eyeAt;float calm=smoothstep(.9,1.25,length(vec2(dot(at_,eyeU)/eyeSize.x/1.3,(dot(at_,eyeV)/eyeSize.y-.3)/1.7)));
  keep=${keep.toFixed(2)};dull=.6;c*=.93+.12*cloud(r*8.);
  if(kind>.5&&kind<1.5)shine=.8;
  ${more}
  if(kind>4.5)lit+=c*(.22+.5*tide.z);`
export const taper=(...rows)=>profile(rows)

export const sides=[[1,'L'],[-1,'R']]
function mien(s,f,live,w){
  const {hurt,alert,wind}=s
  f.cross=max(.42+.38*alert,wind,live?1:0);f.shut=max(f.shut,(1-alert)*.22*(1-wind));f.wince=hurt>.12?1:0
  f.smile=-1;f.open=max(live?.7:0,hurt>.12?.5:0,w*.25*step(.5,1,w));f.lamp=.45+.12*sin(s.t*3.1)+.6*max(w,live?1:0)
  if(alert>.3){f.x*=.2;f.y=.1}
}
// What the body does in an attack, by name.
const attacks={
  // A jump at her, and down with a splat.
  leap(o,w,k,s){const up=sin(PI*min(1,k/.78)),splat=step(.70,.80,k)*(1-step(.82,1,k));o.squash=w*(.24+.012*sin(s.t*46)*w)-.22*up*(1-step(.35,.7,k))+.28*splat;o.y=.5*up;o.lean=-.20*w+.40*up*mix(-.5,1,step(.1,.6,k))},
  // Up on the spot, and the ground shakes round it.
  slam(o,w,k,s){const up=sin(PI*min(1,k/.75)),hit=step(.66,.76,k)*(1-step(.8,1,k));o.squash=.16*w-.16*up+.30*hit;o.y=.10*w+.55*up;o.lean=-.12*w+.02*w*sin(s.t*40)},
  // Straight on.
  charge(o,w,k,s){const go=step(0,.12,k)*(1-step(.8,1,k));o.lean=-.24*w+.36*go;o.squash=.12*w-.06*go;o.z=-.10*w+.03*w*sin(s.t*38)},
  // Back, and with a swing something flies.
  lob(o,w,k){const go=step(.04,.2,k)*(1-step(.45,.9,k));o.lean=-.34*w+.42*go;o.squash=.10*w-.08*go},
  // It swells and lets it all out in front of it.
  jet(o,w,k,s){const go=k>0?1-step(.75,1,k):0;o.squash=-.10*w+.07*go;o.lean=-.16*w+.30*go;o.x=(.012*w+.02*go)*sin(s.t*52)},
  // Head over heels.
  roll(o,w,k,s){o.squash=.18*w;o.lean=-.22*w+4*PI*k;o.y=.20*step(0,.1,k)*(1-step(.9,1,k));o.z=.02*w*sin(s.t*40);o.tuck=step(0,.1,k)*(1-step(.92,1,k))},
  // Everything inside, and round and round.
  spin(o,w,k,s){o.tuck=max(step(.1,.7,w),step(0,.05,k)*(1-step(.9,1,k)));o.turn=8*PI*k*k*(3-2*k)+.10*w*sin(s.t*36);o.squash=.05*w},
  // The same with arms and legs out.
  whirl(o,w,k,s){attacks.spin(o,w,k,s);o.tuck=0;o.y=.12*sin(PI*k);o.squash=.14*w-.08*sin(PI*k)},
  // Down on the belly.
  slide(o,w,k){const go=step(0,.22,k)*(1-step(.8,1,k));o.lean=-.22*w+1.42*go;o.y=-.10*go+.25*sin(PI*min(1,k/.3))*(k<.3?1:0);o.squash=.14*w;o.go=go}
}
const act={}
function strikes(s,how){
  const {wind,strike}=s,live=strike>0&&strike<1,w=wind*(1-step(0,.12,strike)),k=live?strike:0
  Object.assign(act,{x:0,y:0,z:0,lean:0,turn:0,squash:0,tuck:0,go:0,w,k,live});attacks[how](act,w,k,s);return act
}
// All of them have a body, and some have feet (footL, footR on the ground), arms,
// a top that comes after the rest, and a tail.
//   gait   'hop' both feet at once, 'walk' one after the other, 'fly' neither
export function poser({gait='walk',how='leap',high=.24,beat=.44,wide=.3,float=0,more}={}){
  return (rig,s,f)=>{
    const {B,rest,two}=rig,{t,dt,move,hurt,alert}=s,o=strikes(s,how),{w,k,live}=o,calm=(1-move)*(1-w)*(live?0:1)
    s.walk+=dt/beat*(.4+.6*move)*(move>.02||gait==='fly');const p=s.walk-Math.floor(s.walk),breath=sin(t*2.3)
    let y=o.y,lean=o.lean,squash=o.squash+.026*breath*calm+.16*sin(hurt*PI*1.5)*hurt,roll=.035*sin(t*1.15)*calm
    const duty=gait==='hop'?.30:.56
    if(gait==='hop'){const air=p<duty?0:sin(PI*(p-duty)/(1-duty)),land=p<duty?sin(PI*p/duty):0;y+=high*air*move;squash+=(.17*land-.12*air*(1-air*.4))*move;lean+=(.12*air-.05*land)*move}
    else if(gait==='walk'){y+=.035*abs(sin(p*2*PI))*move;roll+=.11*sin(p*2*PI)*move;lean+=.07*move}
    else{y+=float+(.05*sin(t*1.9)+.016*sin(t*4.1+1))*(1-.7*w);lean+=.22*move;roll+=.05*sin(t*1.1)*(1-w);if(how==='leap'&&live)y-=(rest.body.y*.62+float)*sin(PI*step(0,1,k))**.8}
    const sy=1-squash,sx=1/Math.sqrt(sy)
    B.body.position.set(o.x,(gait==='fly'?rest.body.y:rest.body.y*sy)+y,o.z);B.body.scale.set(sx,sy,sx)
    B.body.rotation.set(lean-.30*hurt,o.turn+.10*sin(t*.7)*calm*(1-alert*.6),roll)
    // The top, the ears, the hat: they come a little later.
    const late=rig.late??={x:y,v:0};spring(late,y,dt)
    const lag=max(-.12,min(.12,late.x-y))
    if(B.top){B.top.position.y=rest.top.y-lag*.12+.02*hurt;B.top.rotation.set(-min(.5,max(-.5,lean))*.25-.03*breath+.1*w,0,.05*sin(t*1.6+1)*calm-roll*.6)}
    if(B.tail)B.tail.rotation.set(.16*sin(t*1.9)+lag*2.2-.3*w,.30*sin(t*(1.6+5*w)),0)
    for(let i=0;i<2;i++){
      const {k:side,arm,foot,at}=two[i]
      if(arm)arm.rotation.set(-.5*w+.25*sin(p*2*PI+(side>0?0:PI))*move*(gait==='walk'),0,side*(.10+.09*breath*calm+.45*w+.8*(live&&how==='leap'?sin(PI*k):0)+.6*hurt))
      if(foot){
        const lift=max(0,y-(gait==='walk'?.035*abs(sin(p*2*PI))*move:0)),off=lift>.004?1:0,tip=off*step(0,.12,lift),q=stride(gait==='hop'?p:p+(side>0?0:.5),duty,gait==='hop'?wide*1.3*move:wide*move,gait==='hop'?0:.07*move)
        foot.position.set(at.foot.x+o.x,at.foot.y+lift*(1-.05*tip)+q.y,at.foot.z+q.z*(1-tip*.8)-.03*tip);foot.rotation.set(q.roll*.5+tip*.45,0,0)
        const s_=1-.9*o.tuck;foot.scale.set(s_,s_,s_);if(o.tuck)foot.position.lerp(B.body.position,o.tuck*.8)
      }
    }
    mien(s,f,live,w);more?.(rig,s,f,o,{p,y,lag,breath,calm,move})
  }
}
export {T,step,mix,sin,cos,PI,min,max,abs}
