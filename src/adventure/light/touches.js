import {STAR,MOON,SUN,NOVA,EMBER,ROSE,DUST,chance,seg,out,soft,over} from './ink.js'
import {THREAD,SILK} from './strokes.js'
import {SPARK,DROP,GLOW,STARSIGN,RING,CRESCENT} from './motes.js'
import {COMPASS,POOL} from './washes.js'
import {flash,puffs} from './casts.js'

// She touches something: a thread of starlight runs from her hand to it, and the
// thing answers in its own way. Every way is a plain function of the time since the
// thread arrived. r: how big the thing is, in metres.
const {sin,cos,PI,min,max,sqrt}=Math,tau=PI*2,wave=(t,a,b,c,d)=>soft(seg(t,a,b))*(1-soft(seg(t,c,d)))
export const travel=len=>min(.26,max(.08,.07+len*.026))
const answers={
  // Struck metal: rings run out through the air, and gold falls from it.
  ring(L,e,q,r,{x,y,z}){
    const {M}=L
    for(let k=0;k<4;k++){const f=seg(q,k*.16,k*.16+.95);if(f>0&&f<1)M.face(RING,k%2?NOVA:e.pal,x,y,z,(.35+2.3*out(f))*r,(1-f)*(k?.75:1),0,1,.12)}
    for(let i=0,n=L.few(22);i<n;i++){const j=i+e.seed,late=.5*chance(j),f=seg(q,late,late+1.1);if(f<=0||f>=1)continue;const a=j*2.4,R=r*(.25+.6*chance(j+3))*(1+f*.6);M.face(SPARK,i%3?e.pal:NOVA,x+cos(a)*R,y-r*.2-1.5*f*f*r,z+sin(a)*R,.3*sin(PI*f),1)}
  },
  // Strings and tones: fine lines tremble upward, a light at the head of each.
  notes(L,e,q,r,{x,y,z}){
    const {S,M}=L,n=L.small?5:7
    for(let k=0;k<n;k++){
      const late=k*.075,f=seg(q,late,late+1.5);if(f<=0||f>=1)continue
      const side=(k-(n-1)/2)/n*2.3*r,head=out(f)*(1.5+.5*chance(k+e.seed))*r,tail=max(0,head-1.1*r*(1-f*.5)),v=.13*r*(1-f)
      let px=0,py=0,pz=0;S.begin(k%3?e.pal:NOVA,k%2?THREAD:SILK,1-f*f,1,seg(f,.6,1),k*.21)
      for(let j=0;j<=14;j++){const h=tail+(head-tail)*j/14,w=side+sin(h*7-q*13+k)*v;px=x+e.s.x*w;py=y-r*.55+h;pz=z+e.s.z*w;S.to(px,py,pz,(k%2?.022:.075)*sin(PI*min(1,.06+.9*j/14))+.002)}
      S.end();M.face(k%2?SPARK:STARSIGN,k%3?e.pal:NOVA,px,py,pz,(k%2?.42:.26)*(1-f*f),1,sin(q*3+k)*.3)
    }
  },
  // Leaves of light turn over and wind up around it.
  pages(L,e,q,r,{x,y,z}){
    const {P,M}=L,n=L.small?8:14
    for(let i=0;i<n;i++){
      const j=i+e.seed,late=i*.045,f=seg(q,late,late+1.55);if(f<=0||f>=1)continue
      const a=i*2.4+f*4.2,R=r*(.2+1.05*out(f)),X=x+cos(a)*R,Y=y-.25*r+2*f*r*(.7+.5*chance(j)),Z=z+sin(a)*R,big=.5*sin(PI*min(1,f*1.25+.02))
      P.put(i%3?NOVA:e.pal,X,Y,Z,a+PI/2+sin(q*5+i),big*1.25,big*.55,.9+.5*sin(q*6+i*2),.5*sin(q*7+i),.85,seg(f,.72,1),chance(j),0,.5)
      if(i%3===0)M.face(SPARK,e.pal,X,Y+.15,Z,.2*(1-f),1)
    }
  },
  // Petals let go and drift.
  petals(L,e,q,r,{x,y,z}){
    const {P,M}=L,n=L.small?10:18
    for(let i=0;i<n;i++){
      const j=i+e.seed,f=seg(q,.35*chance(j),1.75);if(f<=0||f>=1)continue
      const a=j*2.4+f*1.5,R=r*(.3+1.3*out(f)*chance(j+2)),b=.38*(.7+.6*chance(j+5))*sin(PI*min(1,f*1.5+.05))
      P.put(i%3?ROSE:i%2?e.pal:NOVA,x+cos(a)*R,y+r*(.4+.7*chance(j+7))*out(min(1,f*2.2))-1.1*r*f*f,z+sin(a)*R,a+q*2,b,b*.62,1+.6*sin(q*4+i),.5,.9,seg(f,.75,1),chance(j),0,.72)
    }
    for(let i=0;i<6;i++){const f=seg(q,i*.06,i*.06+.9);if(f>0&&f<1)M.face(SPARK,i%2?e.pal:NOVA,x+cos(i*1.05)*r*f,y+r*.9*f,z+sin(i*1.05)*r*f,.24*(1-f),1)}
  },
  // Fire takes: tongues leap up and embers climb.
  flame(L,e,q,r,{x,y,z}){
    const {P,M,B}=L,v=wave(q,0,.18,.45,1.25)
    if(v>.02)for(let i=0;i<7;i++){const a=i*tau/7+q*1.6,h=r*(1+.35*sin(q*17+i*3))*v*(i%2?1:1.4);P.put(i%3?e.pal:NOVA,x+cos(a)*r*.2,y-r*.4,z+sin(a)*r*.2,a,h,h*.4,.08,.35,.9,seg(q,.7,1.25),chance(i+3),1,.35)}
    B.dome(e.pal,x,y,z,r*(.35+.75*out(seg(q,0,.4))),r*(.35+.75*out(seg(q,0,.4))),.5,seg(q,.06,.6),.5,-PI/2,.3)
    for(let i=0,n=L.few(26);i<n;i++){const j=i+e.seed,late=.6*chance(j),f=seg(q,late,late+.9);if(f<=0||f>=1)continue;const a=j*2.4+f*3,R=r*(.12+.5*chance(j+1))*(1+f);M.along(DROP,i%3?e.pal:SUN,x+cos(a)*R,y-r*.3+2.1*r*f,z+sin(a)*R,.14*sin(PI*f),-sin(a)*.4,1,cos(a)*.4,2.2)}
  },
  // Water: a crown of drops, and rings on its surface.
  splash(L,e,q,r,{x,y,z}){
    const {M}=L
    for(let k=0;k<3;k++){const f=seg(q,k*.2,k*.2+1);if(f>0&&f<1)M.plane(RING,k?DUST:e.pal,x,y+.03,z,r*(.2+1.35*out(f)),0,1,0,1-f,0,.12)}
    for(let i=0,n=L.few(30);i<n;i++){
      const j=i+e.seed,late=i%3*.05,p=q-late,life=.72+.3*chance(j);if(p<=0||p>=life)continue
      const a=j*2.4,go=r*(.5+.9*chance(j+1)),up=(2.5+2*chance(j+4))*sqrt(r),X=x+cos(a)*go*p*1.3,Y=y+up*p-5.2*p*p,Z=z+sin(a)*go*p*1.3;if(Y<y-.6)continue
      M.along(DROP,i%4?e.pal:STAR,X,Y,Z,.15*(1-p/life)+.02,cos(a)*go,up-10.4*p,sin(a)*go,2)
    }
    M.face(GLOW,e.pal,x,y+.1,z,r*1.3,.6*(1-seg(q,0,.7)))
  },
  // The sky comes near: stars open one by one, and a line ties them together.
  stars(L,e,q,r,{x,y,z}){
    const {S,M}=L,n=7,shut=1-soft(seg(q,1.35,1.95)),at=i=>{const a=i*2.05+e.seed*.7,w=r*(.55+.75*chance(e.seed+i*3))*(i?1:.15);return [cos(a)*w*1.25,sin(a)*w*.9+r*.55]}
    if(shut<=0)return
    const head=q/.13;S.begin(e.pal,THREAD,.9*shut,1)
    for(let i=0;i<n-1&&i<head;i++){const a=at(i),b=at(i+1),f=min(1,head-i);for(let j=i?1:0;j<=6;j++){const k=j/6*f,u=a[0]+(b[0]-a[0])*k,v=a[1]+(b[1]-a[1])*k;S.to(x+e.s.x*u,y+v,z+e.s.z*u,.026)}}
    S.end()
    for(let i=0;i<n;i++){const p=q-i*.13;if(p<=0)continue;const [u,v]=at(i),s=over(min(1,p/.22))*shut;M.face(STARSIGN,i%3?e.pal:NOVA,x+e.s.x*u,y+v,z+e.s.z*u,.34*s*(1+.12*sin(q*7+i)),1,.12*sin(q*2+i));M.face(GLOW,e.pal,x+e.s.x*u,y+v,z+e.s.z*u,.62*s,.8)}
  },
  // Cold: spears of light grow out of it and let go of their frost.
  frost(L,e,q,r,{x,y,z}){
    const {C,M,B}=L,n=L.small?8:13,grow=over(min(1,q/.3)),wear=seg(q,.75,1.45)
    if(wear<1)for(let i=0;i<n;i++){const j=i+e.seed,a=i*2.4,b=-.35+1.3*i/n,c=cos(b),l=r*(.42+.5*chance(j))*grow;C.put(i%3?e.pal:DUST,x+cos(a)*c*r*.3,y+sin(b)*r*.3,z+sin(a)*c*r*.3,cos(a)*c,sin(b),sin(a)*c,l,l*.15,.8,wear,chance(j),j)}
    B.dome(e.pal,x,y,z,r*(.3+1.2*out(seg(q,0,.5))),r*(.3+1.2*out(seg(q,0,.5))),.5,seg(q,.05,.55),.4,-PI/2,.3)
    for(let i=0,k=L.few(20);i<k;i++){const j=i+e.seed,f=seg(q,.2+.4*chance(j),1.9);if(f>0&&f<1)M.face(SPARK,i%2?e.pal:DUST,x+cos(j*2.4)*r*(.4+f),y+r*(.6*chance(j+2)-.5*f),z+sin(j*2.4)*r*(.4+f),.25*sin(PI*f)*(1+.5*sin(q*19+i)),1)}
  },
  // Things that turn: hoops of light wheel around it and settle.
  wheel(L,e,q,r,{x,y,z}){
    const {S,M}=L,v=wave(q,0,.25,1,1.7);if(v<=.01)return
    const run=6.5*out(min(1,q/1.7))
    for(let k=0;k<3;k++){
      const tilt=[.35,1.15,-.8][k],yaw=k*1.1+run*.25,R=r*(1.02+.13*k)*(.6+.4*out(min(1,q*3))),from=run*(k%2?-1:1)+k*2,p=[]
      S.begin(k===1?NOVA:e.pal,k===1?THREAD:SILK,v,1,1-v,k*.3)
      for(let j=0;j<=30;j++){const a=from+j/30*4.4,c=cos(a)*R,d=sin(a)*R,h=d*cos(tilt),g=d*sin(tilt);p[0]=x+c*cos(yaw)+g*sin(yaw);p[1]=y+h;p[2]=z-c*sin(yaw)+g*cos(yaw);S.to(...p,(k===1?.022:.09)*sin(PI*min(1,.04+.93*j/30))+.002)}
      S.end();M.face(k===2?CRESCENT:STARSIGN,k===1?NOVA:e.pal,...p,.3*v,1,q*2)
    }
  },
  // Earth and wood: a slow wave goes out over the ground, leaves and dust with it.
  earth(L,e,q,r,{x,y,z}){
    const {M,P}=L,floor=L.floor(x,z,y-.6)
    for(let k=0;k<3;k++){const f=seg(q,k*.3,k*.3+1.25);if(f>0&&f<1)M.plane(RING,k%2?NOVA:e.pal,x,floor+.12,z,r*(.4+3.1*out(f)),0,1,0,.9*(1-f),0,.2)}
    puffs(L,e,{x,y:floor+.25,z},q,e.pal,8,r*1.6,.7*sqrt(r),1.2,.5)
    for(let i=0,n=L.small?6:12;i<n;i++){const j=i+e.seed,f=seg(q,.3*chance(j),1.8);if(f<=0||f>=1)continue;const a=j*2.4+f*2.2,R=r*(.6+1.3*f),b=.32*sin(PI*min(1,f*1.3));P.put(i%2?e.pal:NOVA,x+cos(a)*R,floor+.3+1.7*r*out(f)*(.4+.7*chance(j+1)),z+sin(a)*R,a+q*3,b,b*.6,1,.5,.85,seg(f,.7,1),chance(j),0,.7)}
  },
  // A way opens: light stands up out of the ground and runs together.
  gate(L,e,q,r,{x,y,z}){
    const {M,B,S}=L,floor=L.floor(x,z,y-1),v=wave(q,0,.3,.8,1.7);if(v<=.01)return
    B.pillar(e.pal,x,floor-.1,z,r*(.5+.35*v),r*4.2,.75*v,1-v,.4,.55,.3)
    for(let k=0;k<4;k++){S.begin(k%2?NOVA:e.pal,k%2?THREAD:SILK,v,.9,0,k*.27);for(let j=0;j<=26;j++){const f=j/26*min(1,q*1.7),a=k*PI/2+f*5+q*3.2,R=r*(1.15-.75*f);S.to(x+cos(a)*R,floor+.1+2.9*r*f,z+sin(a)*R,(k%2?.022:.09)*sin(PI*min(1,.05+.9*j/26))*v+.001)}S.end()}
    for(let i=0,n=L.few(24);i<n;i++){const j=i+e.seed,f=(q*.9+chance(j))%1,a=j*2.4+q;M.along(DROP,i%3?e.pal:STAR,x+cos(a)*r*(1.1-.5*f),floor+3*r*f,z+sin(a)*r*(1.1-.5*f),.12*sin(PI*f)*v,0,1,0,3)}
  },
  // Only a small friendly sign.
  hello(L,e,q,r,{x,y,z}){
    const {M}=L;for(let i=0;i<5;i++){const f=seg(q,i*.07,i*.07+.75);if(f>0&&f<1){const a=-PI/2+(i-2)*.55;M.face(i%2?SPARK:STARSIGN,i%2?NOVA:e.pal,x+e.s.x*-sin(a+PI/2)*.5*out(f),y+.18+.42*out(f)*cos(a+PI/2),z+e.s.z*-sin(a+PI/2)*.5*out(f),(i%2?.22:.15)*sin(PI*f),1,f)}}
  }
}
export const ways=Object.keys(answers)
// Under some of them a mark is written on the ground.
const gentle={pages:1,petals:1,hello:1,splash:1}
const marked={ring:1,wheel:1,gate:1,stars:1}
export function touch(L,e,t){
  const {S,M,W}=L,{o,b,s}=e,go=e.travel,way=e.way
  if(way!=='hello'){
    // The thread.
    const head=soft(seg(t,0,go)),tail=soft(seg(t,go*.7,go+.32))
    if(t<.2)M.face(GLOW,e.pal,o.x,o.y,o.z,.55*(1-t/.2),1)
    if(tail<.98&&head>0)for(let k=0;k<3;k++){
      let x=0,y=0,z=0;S.begin(k===1?NOVA:e.pal,k?THREAD:SILK,1,1,0,k*.3)
      for(let j=0;j<=18;j++){const f=tail+(head-tail)*j/18,c=sin(PI*f),a=f*9+k*2.1+e.seed,w=(.07+.05*k)*c;x=o.x+(b.x-o.x)*f+s.x*cos(a)*w;y=o.y+(b.y-o.y)*f+c*(.12+e.len*.07)+sin(a)*w;z=o.z+(b.z-o.z)*f+s.z*cos(a)*w;S.to(x,y,z,(k?.02:.085)*(.15+.85*j/18))}
      S.end();if(!k&&head<1){M.face(STARSIGN,NOVA,x,y,z,.26,1,t*6);M.face(GLOW,e.pal,x,y,z,.7,1)}
    }
  }
  const q=t-go;if(q<=0)return
  if(way!=='hello'){flash(L,e.pal,b.x,b.y,b.z,.8+.8*e.big,q/.2,.35);if(q<1.3)M.face(GLOW,e.pal,b.x,b.y,b.z,1.5*e.big*(.7+.3*out(q/1.3)),.75*(1-q/1.3))}
  if(marked[way]&&!L.reduced){const floor=L.floor(b.x,b.z,b.y-1),v=wave(q,0,.3,.9,1.7),R=1.25*e.big+.4;if(v>0&&b.y-floor<9){W.put(e,0,COMPASS,e.pal,b.x,floor,b.z,R,R,q*.35,L.ground,.6*v,0,out(min(1,q*2)));W.put(e,1,POOL,e.pal,b.x,floor,b.z,R*1.8,R*1.8,0,L.ground,.5*v,0,1)}}
  // The air itself bends for a moment where something heavy or sounding was struck.
  if(q<.32&&!gentle[way])L.shock(b,.25+6.5*q,.0065*(1-q/.32))
  answers[way](L,e,q,e.big,b)
}
