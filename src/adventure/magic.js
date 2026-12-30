import * as T from 'three'
import {group,tau,V} from './kit.js'
import {inks,paper,seg,out,over,chance,STAR,MOON,SUN,FOE,DUST,NOVA,EMBER,ROSE} from './light/ink.js'
import {strokes,THREAD,SILK,CURTAIN} from './light/strokes.js'
import {motes,SPARK,DROP,GLOW,CRESCENT,DAYSTAR,STARSIGN,SEAL} from './light/motes.js'
import {petals,crystals} from './light/solids.js'
import {washes,ROUND,LANE,POOL} from './light/washes.js'
import {shells} from './light/shells.js'
import {casts,stars} from './light/casts.js'
import {acts} from './light/acts.js'
import {travel} from './light/touches.js'
const {cos,sin,PI,min,max,hypot}=Math
const signs={star:[STARSIGN,STAR],moon:[CRESCENT,MOON],sun:[DAYSTAR,SUN]},old=['star1','moon','sun'],sky=V(0,1,0)
const span=.63,most=64
// All of her light goes through six lists that are drawn once each, whatever
// is going on. With "glow" they are drawn after the land, on a picture of their own. Effects are plain functions of their own age, so a pause, a slow
// moment or a long frame never breaks them.
export function magic(scene,options={}){
  const {reduced=false,small=false,ground=null,glow=null}=typeof options==='object'&&options?options:{reduced:!!options}
  const layer=group(glow?.scene??scene),colours=inks(),map=paper(),clock={value:0};layer.name='Light'
  const uniforms={pal:colours.uniform,ink:{value:map},clock,...(glow?.uniforms??{depthField:{value:null},reach:{value:new T.Vector2(.1,1000)},page:{value:new T.Vector2(1,1)},hasDepth:{value:0}})}
  const S=strokes(layer,uniforms,small?1100:2200),M=motes(layer,uniforms,small?260:560),P=petals(layer,uniforms,small?48:100),C=crystals(layer,uniforms,small?48:110),B=shells(layer,uniforms,small?12:20,small),W=washes(layer,uniforms,small?20:28,small?14:22)
  const lists=[W,B,P,C,S,M]
  const lamp=small||reduced?null:new T.PointLight(0xffffff,0,20,2);if(lamp)scene.add(lamp)
  const tones=[0x6fd4ff,0xb476ff,0xffb050,0xff4a30,0x8ea0ff].map(c=>new T.Color(c))
  const few=n=>Math.ceil(n*(small?.5:1)*(reduced?.5:1))
  let dark=0
  const L={S,M,P,C,B,W,small,reduced,few,ground,targets:[],hero:null,feet:0,floor:(x,z,y)=>ground?ground(x,z):y,
    // A ring that bends the picture, and a land that steps back.
    shock(at,r,power){if(!glow||reduced||!power)return;let s=glow.shocks[0];for(const o of glow.shocks)if(Math.abs(o.power)<Math.abs(s.power))s=o;if(Math.abs(power)>Math.abs(s.power)){s.at.set(at.x,at.y,at.z);s.r=r;s.power=power}},
    dim(v){if(v>dark)dark=v}}
  const active=[],spare=[],heart=V()
  let count=0,held=0,shown=0
  function start(kind,act,from,to){
    const e=spare.pop()??{o:V(),b:V(),d:V(),s:V(),u:V(),goal:new Float32Array(15)}
    e.o.copy(from);e.b.copy(to);e.d.subVectors(e.b,e.o);e.len=e.d.length()
    if(e.len<.01)e.d.set(L.hero?sin(L.hero.yaw||0):0,0,L.hero?-cos(L.hero.yaw||0):-1);else e.d.divideScalar(e.len)
    turn(e);e.kind=kind;e.act=act;e.age=0;e.hit=null;e.aim=false;e.found=0;e.lift=0;e.ready=false;e.follow=null;e.seed=count++*37&255
    active.push(e);return e
  }
  function turn(e){
    e.s.crossVectors(e.d,sky);if(e.s.lengthSq()<1e-6)e.s.set(1,0,0);e.s.normalize();e.u.crossVectors(e.s,e.d);e.yaw=Math.atan2(e.d.x,e.d.z)
  }
  function cast(kind,from,to,onHit,{yaw}={}){
    if(typeof kind==='number')kind=old[kind]
    const act=casts[kind]??casts.star1,e=start(kind,act,from,to)
    if(e.len<.01&&yaw!==undefined){e.d.set(sin(yaw),0,-cos(yaw));turn(e)}
    e.hit=onHit
    if(kind==='charged'){e.ready=shown>.7;held=shown=0}
  }
  const react=(at,kind)=>{if(acts[kind])start(kind,acts[kind],at,at)}
  const dodge=(from,to)=>{start('dodge',acts.dodge,from,to)}
  function gift(from,follow,hue){const e=start('gift',acts.gift,from,from);e.follow=follow;e.pal=hue===undefined?SUN:colours.pot(hue)}
  function free(at,hue,tall=1.4){const e=start('free',acts.free,at,at);e.tall=tall;e.pal=colours.pot(hue)}
  // Her hand on a thing (light/touches.js). It gives back how long the thread takes.
  const pals={star:STAR,moon:MOON,sun:SUN,dust:DUST,nova:NOVA,ember:EMBER,rose:ROSE}
  function touch(from,to,way,{tone='star',size=1}={}){
    const e=start('touch',acts.touch,from,to);e.way=way;e.big=size*1.2;e.travel=way==='hello'?0:travel(e.len);e.pal=typeof tone==='string'?pals[tone]:colours.pot(tone);return e.travel
  }
  function burst(at,id=2){start('burst',acts.burst,at,at).pal=[STAR,MOON,SUN,FOE][id]??SUN}

  // The last moments of a flight, kept in a ring that is never made anew.
  const path=new Float64Array(most*5);let head=0,length=0
  function trail(dt,t,h,y){
    if(!h.flying||reduced){length=0;return}
    if(length&&hypot(h.x-path[head*5],y-path[head*5+1],h.z-path[head*5+2])>6)length=0
    if(dt>0){head=(head+1)%most;const k=head*5;path[k]=h.x;path[k+1]=y;path[k+2]=h.z;path[k+3]=h.yaw||0;path[k+4]=t;length=min(most,length+1)}
    for(let k=0;k<4;k++){
      const side=k&1?1:-1,thin=k>1,every=small?2:1
      S.begin(thin?NOVA:k?STAR:DUST,thin?THREAD:SILK,.9,.8,0,k*.31)
      // From the oldest moment to the newest, so that the head is at her side.
      let oldest=0;while(oldest+1<length&&t-path[(head-oldest-1+most)%most*5+4]<span)oldest++
      for(let i=oldest-oldest%every;i>=0;i-=every){
        const p=(head-i+most)%most*5,f=(t-path[p+4])/span;if(f>=1||f<0)continue
        const r=side*(thin?.5+.3*f+.12*sin(path[p+4]*11+k):.58+.36*f+.1*cos(path[p+4]*4)),x=path[p]+cos(path[p+3])*r,z=path[p+2]+sin(path[p+3])*r,q=path[p+1]+1.04+.16*sin(path[p+4]*5+(thin?1.4:0))-.5*f
        S.to(x,q,z,(thin?.009:.085)*(1-f)*min(1,f*9+.25)+.001)
        if(!thin&&i%5===3)M.face(SPARK,i%4===3?SUN:STAR,x,q+.05-.4*f,z,.17*(1-f),1)
      }
      S.end()
    }
  }
  // Slowed by a roar: a red sign turns round her feet and sparks sink to the floor.
  function slowed(h,feet,t){
    if(!(h.slow>0))return
    const k=min(1,h.slow*2);M.plane(SEAL,FOE,h.x,feet+.07,h.z,1.15,0,1,0,.95*k,-t*.9);M.plane(GLOW,FOE,h.x,feet+.03,h.z,1.7,0,1,0,.7*k)
    for(let i=0,n=few(22);i<n;i++){const f=(i/22+t*.9)%1,a=i*2.4-t*.8,r=.62+.18*sin(i*3.1);M.along(DROP,i%3?FOE:EMBER,h.x+r*sin(a),feet+1.7*(1-f),h.z+r*cos(a),.075*sin(PI*f)*k,0,-1,0,2.6)}
  }
  function airborne(h,feet,t){
    if(!h.air)return
    M.plane(SEAL,h.flying?STAR:SUN,h.x,feet+.06,h.z,h.flying?.95:.8,0,1,0,h.flying?.95:.75,t*.7);M.plane(GLOW,h.flying?STAR:SUN,h.x,feet+.02,h.z,1.25,0,1,0,.6)
    for(let i=0,n=few(26);i<n;i++){
      const f=(i/26+t*.87)%1,a=i*3.48+f*1.2,r=.3+f*.5,x=h.x+r*sin(a),y=feet-f*1.45,z=h.z+r*cos(a)
      if(i%2)M.along(DROP,i%3?STAR:SUN,x,y,z,.07*(1-f),-sin(a)*.3,1,-cos(a)*.3,3);else M.face(SPARK,i%3?STAR:SUN,x,y,z,.16*(1-f),1)
    }
  }
  function warn(w){
    const k=min(1,max(0,w.age/(w.delay||1))),y=w.ground??L.floor(w.x,w.z,L.feet),show=out(min(1,w.age*9+.15)),late=seg(k,.7,1)
    if(w.shape==='line'){
      const long=w.length||8,wide=w.width||2,yaw=w.yaw||0,dx=sin(yaw),dz=cos(yaw),a=long/2*show
      W.put(w,0,LANE,FOE,w.x+dx*long/2,y,w.z+dz*long/2,long/2*1.04,wide/2*1.12,yaw,ground,show,0,k);W.put(w,1,POOL,FOE,w.x+dx*long/2,y,w.z+dz*long/2,long*.62,wide*1.3,yaw,ground,show*(.16+.34*late),0,1)
      // A low curtain keeps the shape in sight above tall grass.
      for(let s=-1;s<2;s+=2){
        S.begin(FOE,CURTAIN,.75+.25*late,1);for(let i=0;i<=12;i++){const f=long*i/12*show,x=w.x+dx*f+dz*s*wide/2,z=w.z+dz*f-dx*s*wide/2,h=.42+.26*late;S.to(x,(ground?ground(x,z):y)+h,z,h,0,1,0)}S.end()
      }
      if(k>0&&a>0){S.begin(FOE,CURTAIN,1,1);for(let i=0;i<=6;i++){const c=(i/3-1)*wide/2,x=w.x+dx*long*k+dz*c,z=w.z+dz*long*k-dx*c;S.to(x,(ground?ground(x,z):y)+.3,z,.3,0,1,0)}S.end()}
      return
    }
    const r=w.r||2;W.put(w,0,ROUND,FOE,w.x,y,w.z,r*1.12,r*1.12,0,ground,show,0,k);W.put(w,1,POOL,FOE,w.x,y,w.z,r*1.7,r*1.7,0,ground,show*(.16+.34*late),0,1)
    S.begin(FOE,CURTAIN,.75+.25*late,1);const n=small?24:40,h=.42+.28*late
    for(let i=0;i<=n;i++){const a=i*tau/n,x=w.x+sin(a)*r*show,z=w.z+cos(a)*r*show;S.to(x,(ground?ground(x,z):y)+h,z,h,0,1,0)}
    S.end()
  }
  // When each foe was marked, so that a new sign can jump into place.
  const marked=new WeakMap()
  function mark(e,t){
    const sign=signs[e.mark];let m=marked.get(e)
    if(!sign){if(m)m.kind=null;return}
    if(!m)marked.set(e,m={kind:null,at:0})
    if(m.kind!==e.mark){m.kind=e.mark;m.at=t}
    const s=over(seg(t,m.at,m.at+.24)),big=e.size||0,y=e.y+(big?2.7*big:(e.tall||1.5)+.5)+.05*sin(t*2.6),d=Math.hypot(L.hero.x-e.x,L.hero.z-e.z)||1,o=1.6*big/d;
    // On a giant the sign hangs before the chest, on her side.
    const x=e.x+(L.hero.x-e.x)*o,z=e.z+(L.hero.z-e.z)*o,wide=(big?.3*big:.36)*s
    M.face(GLOW,sign[1],x,y,z,wide*1.9,.55+.15*sin(t*3));M.face(sign[0],sign[1],x,y,z,wide,1,e.mark==='sun'?t*.5:e.mark==='star'?.1*sin(t*2):-.45)
  }
  function paint(dt,t,h,feet,targets=[]){
    clock.value=t%512;for(const l of lists)l.reset()
    if(glow)for(const s of glow.shocks)s.power=0
    dark=0
    L.hero=h;L.feet=feet;L.targets=targets
    trail(dt,t,h,feet);airborne(h,feet,t);slowed(h,feet,t)
    // Held attack: the seven stars come out one after another.
    shown+=(held-shown)*min(1,dt*14);if(shown<.01)shown=0
    if(shown){
      const yaw=h.cast>0?h.castYaw:h.yaw||0;heart.set(h.x,feet+1.16,h.z);hold.d.set(sin(yaw),0,-cos(yaw));turn(hold);stars(L,hold,heart,shown*1.12,0,t)
      M.plane(SEAL,STAR,h.x,feet+.08,h.z,1.35,0,1,0,.9*shown,t*.8,shown*1.1)
      for(let i=0,n=few(18);i<n;i++){const f=(i/18+t*.8)%1,a=i*2.4+t*.5,r=1.35-.5*f;M.along(DROP,i%4?STAR:NOVA,h.x+r*sin(a),feet+.1+2.3*f,h.z+r*cos(a),.06*sin(PI*f)*shown,0,1,0,3.4)}
      L.dim(.16*shown)
      if(shown>.97)M.face(GLOW,SUN,h.x+hold.u.x*2.1,feet+2.72,h.z+hold.u.z*2.1,.7+.2*sin(t*9),.8)
    }
    for(const e of targets){
      if(e.rings)for(const w of e.rings)warn(w);else if(e.warning)warn(e.warning)
      if(e.mark||marked.has(e))mark(e,t)
      if(e.kind==='demon'&&e.hp>0){
        const big=e.size||1
        for(let i=0,n=few(44);i<n;i++){const f=(i/n+t*.2)%1,a=i*2.4+t*.7;M.face(SPARK,i%3?FOE:EMBER,e.x+sin(a)*(2.4+chance(i)*1.4)*big,e.y+f*6*big,e.z+cos(a)*2*big,.24*big**.5*sin(f*PI),1)}
      }
    }
    let lit=0,tone=0
    for(let i=0;i<active.length;){
      const e=active[i],{act}=e;e.age+=dt
      if(e.hit&&e.age>=act.hit){const hit=e.hit;e.hit=null;hit()}
      if(e.age>=act.life){
        active.splice(active.indexOf(e),1)
        e.follow=null;spare.push(e);continue
      }
      act.run(L,e,e.age)
      if(lamp&&act.lamp){
        const q=e.age-(act.hit||0),v=act.lamp[1]*(q<0?.25*max(0,1+q/(act.hit||1)):Math.exp(-q*6)*(1-seg(q,.5,.8)))
        if(v>lit){lit=v;tone=act.lamp[0];lamp.position.copy(q<0&&e.kind!=='sun'?e.o:e.b);lamp.position.y+=1}
      }
      i++
    }
    if(lamp){lamp.intensity=lit<.05?0:lit;if(lit)lamp.color.copy(tones[min(tone,4)])}
    let any=false;for(const l of lists){l.flush();any||=l.mesh.visible}
    if(glow){glow.busy=any;glow.dim=dark}
  }
  const hold={d:V(),s:V(),u:V(),yaw:0}
  function dispose(){
    active.length=spare.length=0;for(const l of lists)l.dispose()
    map.dispose();lamp?.removeFromParent();lamp?.dispose();layer.removeFromParent();if(glow)glow.busy=false
  }
  return {paint,cast,burst,react,dodge,gift,free,touch,charge:v=>{held=min(1,max(0,v||0))},dispose}
}
