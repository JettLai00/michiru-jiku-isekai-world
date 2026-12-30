import {STAR,MOON,SUN,DUST,NOVA,EMBER,ROSE,chance,seg,out,soft,over} from './ink.js'
import {THREAD,BRUSH,SILK} from './strokes.js'
import {SPARK,DROP,GLOW,CRESCENT,FLARE,DISC,RING,SMOKE,SEAL} from './motes.js'
import {TIDE,SUNMARK,CALL,POOL} from './washes.js'
const {sin,cos,PI,min,max,pow,hypot,sqrt}=Math,tau=PI*2

// Every spell keeps the same five beats. Light gathers, it shows where it will
// land, it holds its breath, it strikes, and it cools. Each has a body of its
// own: a bolt, a crescent, a whirl, a crystal, a constellation, a tide, a sun.

// The constellation of the charged cast: across, up and ahead of her chest.
export const figure=[-1.62,.35,.25, -1.2,1.02,0, -.5,.86,.3, .02,1.5,.1, .74,1.12,.25, 1.5,1.5,0, 1.34,.5,.4]
const links=[0,1, 1,2, 2,3, 3,4, 4,5, 5,6, 6,4]
let px=0,py=0,pz=0
// A point near "p", moved across, up and along the line of the cast.
function near(e,p,a,b,c){
  const {s,u,d}=e
  px=p.x+s.x*a+u.x*b+d.x*c;py=p.y+s.y*a+u.y*b+d.y*c;pz=p.z+s.z*a+u.z*b+d.z*c
}
function along(e,k,a=0,b=0){
  near(e,e.o,a,b,0);px+=(e.b.x-e.o.x)*k;py+=(e.b.y-e.o.y)*k;pz+=(e.b.z-e.o.z)*k
}
// Sparks thrown out of a hit, stretched along their flight. Their paths depend
// on age alone.
export function spray(L,e,p,q,o,pal=o.pal){
  const {n,other=pal,speed,size,life,kind=DROP,push=.6,lift=.6,weight=5,from=0,drag=5}=o;if(q<=0||q>=life)return
  const {M}=L,k=q/life,slow=Math.exp(-q*drag),go=(1-slow)/drag,m=L.few(n)
  for(let i=0;i<m;i++){
    const j=i+from+e.seed,a=j*2.39996,w=speed*(.35+1.1*chance(j)),r=.35+.65*chance(j+90),c=push*(.4+chance(j+31)),end=.55+.45*chance(j+63);if(k>=end)continue
    const vx=e.s.x*cos(a)*r+e.u.x*sin(a)*r+e.d.x*c,vy=e.s.y*cos(a)*r+e.u.y*sin(a)*r+e.d.y*c+lift*chance(j+7),vz=e.s.z*cos(a)*r+e.u.z*sin(a)*r+e.d.z*c
    const x=p.x+vx*w*go,y=p.y+vy*w*go-weight*q*q*.5,z=p.z+vz*w*go,g=size*(.5+chance(j+50))*(1-(k/end)**2),tone=i%3?pal:other
    if(kind===DROP){const fx=vx*w*slow,fy=vy*w*slow-weight*q,fz=vz*w*slow;M.along(DROP,tone,x,y,z,g,fx,fy,fz,1.5+min(4.5,hypot(fx,fy,fz)*.42))}
    else M.face(kind,tone,x,y,z,g*(1+.3*sin(q*40+i)),1,chance(j+12)*.5-.25,1)
  }
}
// Light drawn in toward a point before it is let go.
export function gather(L,e,p,k,o){
  if(k<=0||k>=1)return
  const {pal,other=pal,n,r,size,seed=0}=o,m=L.few(n)
  for(let i=0;i<m;i++){
    const j=i+seed+e.seed,f=(k*1.5-.5*chance(j+3));if(f<=0||f>=1)continue
    const a=j*2.39996+f*1.6,b=chance(j+8)*2-1,c=sqrt(1-b*b),R=r*(.6+.6*chance(j+5))*pow(1-f,1.7),x=cos(a)*c,z=sin(a)*c
    L.M.along(DROP,i%3?pal:other,p.x+x*R,p.y+b*R*.8,p.z+z*R,size*sin(PI*f)*(.6+.8*chance(j)),-x+z*.5,-b,-z-x*.5,3)
  }
}
// The instant of a hit. It closes instead of fading, so it never turns grey.
export function flash(L,pal,x,y,z,size,k,spin){
  if(L.reduced||k<0||k>=1)return
  L.M.face(FLARE,pal,x,y,z,size*(.7+.3*out(min(1,k*4)))*(1-k*k),1-k**4,spin,1,1,0,spin*.37);L.M.face(GLOW,pal,x,y,z,size*1.15,.8*(1-k))
}
// Dust and air pushed away from a hit.
export function puffs(L,e,p,q,pal,n,r,size,life=.8,lift=.4){
  if(q<=0||q>=life)return
  const k=q/life,m=L.few(n)
  for(let i=0;i<m;i++){const j=i+e.seed+130,a=i*tau/m+chance(j),R=r*(.55+.7*chance(j+2))*out(min(1,k*1.5));L.M.face(SMOKE,pal,p.x+cos(a)*R,p.y+lift*k*(1+chance(j+4)),p.z+sin(a)*R,size*(.6+.6*chance(j+6))*(.5+.8*out(k)),.75*min(1,q*14),chance(j)*.6,1,1,seg(k,.15,1),chance(j+9))}
}
export function line(S,pal,ax,ay,az,bx,by,bz,w,alpha=1,heat=1,wear=0,both=false){
  S.begin(pal,THREAD,alpha,heat,wear)
  for(let i=0;i<9;i++){const f=i/8;S.to(ax+(bx-ax)*f,ay+(by-ay)*f,az+(bz-az)*f,w*(both?sin(PI*(.03+.94*f)):min(1,(1-f)*6)*pow(f,.7))+.001)}
  S.end()
}
// One sweep of a blade. It lies in a plane that leans toward her, so it shows
// its face to someone who stands behind her. "head" and "tail" run from 0 to 1.
export function sweep(L,e,p,o){
  const {r,turn=0,span=2.6,head=1,tail=0,pal,w,heat=1,wear=0,seed=0,lean=.62,flat=.82,alpha=1}=o;if(head-tail<.02||wear>=1)return
  const {S}=L,c=cos(turn),n=sin(turn),k=cos(lean),l=sin(lean),{s,u,d}=e,steps=L.small?22:36
  const nx=u.x*k+d.x*l,ny=u.y*k+d.y*l,nz=u.z*k+d.z*l,ax=s.x*c+nx*n,ay=s.y*c+ny*n,az=s.z*c+nz*n,bx=nx*c-s.x*n,by=ny*c-s.y*n,bz=nz*c-s.z*n
  S.begin(pal,BRUSH,alpha,heat,wear,seed)
  for(let i=0;i<=steps;i++){
    const f=tail+(head-tail)*i/steps,a=(f-.5)*span,x=sin(a),y=cos(a)*flat,q=i/steps,wide=w*pow(sin(PI*min(1,.04+.93*q)),.6)*(.35+.65*q)*(.55+.45*sin(PI*f)),m=r-wide
    const ox=ax*x+bx*y,oy=ay*x+by*y,oz=az*x+bz*y
    S.to(p.x+ox*m-bx*r*.4,p.y+oy*m-by*r*.4,p.z+oz*m-bz*r*.4,wide+.002,ox,oy,oz)
  }
  S.end()
}
// The same blade lying level, turning round a point.
function scythe(L,x,y,z,r,from,span,w,pal,wear,seed,tilt=0){
  if(wear>=1)return
  const {S}=L,n=L.small?14:24;S.begin(pal,BRUSH,1,.9,wear,seed)
  for(let i=0;i<=n;i++){const f=i/n,a=from+span*f,c=cos(a),s=sin(a),wide=w*pow(sin(PI*(.03+.95*f)),.7)*(.4+.6*f),m=r-wide;S.to(x+c*m,y+tilt*c*m,z+s*m,wide+.002,c,tilt*c+.25,s)}
  S.end()
}

const prick={n:16,pal:STAR,other:NOVA,speed:15,size:.085,life:.5,push:.9}
const thrown={n:26,pal:STAR,other:DUST,speed:17,size:.09,life:.6,push:.7,weight:7}
const wheel={n:24,pal:STAR,other:SUN,speed:15,size:.085,life:.55,push:.2}
const chips={n:26,pal:STAR,other:DUST,speed:19,size:.1,life:.75,weight:12,push:.3,lift:1}
const starlight={n:44,pal:STAR,other:NOVA,speed:26,size:.11,life:.9,push:.4,weight:3}

// One: a bolt from her hand, and two quick cuts where it lands.
function star1(L,e,t){
  const {S,M}=L,hit=.16,u=pow(seg(t,.02,hit),1.4),q=t-hit
  if(t<.2){M.face(FLARE,STAR,e.o.x,e.o.y,e.o.z,.95*(1-t*5),1,.3,1,1,0,.4);M.plane(RING,STAR,e.o.x,e.o.y,e.o.z,.2+2*t,e.d.x,e.d.y,e.d.z,.6-t*3,0,t*3)}
  const tail=max(0,u-3.4/max(3.4,e.len)),gone=out(seg(q,0,.26)),start=tail+(1-tail)*gone,n=L.small?12:20
  if(u>0&&start<.99){
    // The bolt itself, and two wisps that wind round its wake.
    along(e,start);const x=px,y=py,z=pz;along(e,u);line(S,STAR,x,y,z,px,py,pz,.075*(1-gone),1,1)
    for(let k=0;k<2;k++){S.begin(k?DUST:STAR,SILK,.9*(1-gone),.8,0,k*.4+.1);for(let i=0;i<=n;i++){const f=i/n,v=start+(u-start)*f,a=v*e.len*1.5+k*PI-t*20,r=.2*(1-f)*min(1,f*6);along(e,v,cos(a)*r,sin(a)*r);S.to(px,py,pz,.06*f+.01)}S.end()}
    if(q<=0){along(e,u);M.face(FLARE,STAR,px,py,pz,.8,1,t*8,1,1,0,.2)}
  }
  if(q<=0)return
  for(let k=0;k<2;k++){const on=q-k*.055;if(on>0)sweep(L,e,e.b,{r:3,turn:k?2.45:.7,span:1.5,flat:.55,head:out(seg(on,0,.08)),tail:.5*seg(on,.1,.32),pal:k?DUST:STAR,w:.4,wear:seg(on,.12,.46),seed:k*.37+.1,lean:.3})}
  flash(L,STAR,e.b.x,e.b.y,e.b.z,1.15,q/.1,.2);M.plane(RING,STAR,e.b.x,e.b.y,e.b.z,.4+1.7*out(seg(q,0,.3)),e.d.x,e.d.y,e.d.z,1-seg(q,.05,.3),0,q*3)
  spray(L,e,e.b,q,prick);if(q<.2)L.shock(e.b,.3+7*q,.006*(1-q*5))
}

// Two: one great crescent that flies on through the foe.
const spot={x:0,y:0,z:0}
function star2(L,e,t){
  const {M}=L,hit=.18,q=t-hit,go=pow(seg(t,.05,hit),1.3),grow=.62+.38*go,on=.55*out(seg(q,0,.4)),wear=seg(q,.1,.5),head=out(seg(t,0,.1)),turn=-.3
  along(e,.1+.9*go);spot.x=px+e.d.x*on*2.4;spot.y=py+e.d.y*on*2.4;spot.z=pz+e.d.z*on*2.4
  sweep(L,e,spot,{r:2.9*grow+on,turn,span:2.9,head,tail:.25*wear,pal:STAR,w:.72*(1-.35*wear),wear,seed:.21})
  // Echoes of the same stroke hang behind it.
  if(t>.05)sweep(L,e,spot,{r:2.2*grow+on*.8,turn:turn+.1,span:2.6,head:out(seg(t,.05,.16)),tail:.3*wear,pal:DUST,w:.34,heat:.35,wear:min(1,wear*1.25+.08),seed:.63,alpha:.8,lean:.48})
  if(t>.08)sweep(L,e,spot,{r:3.4*grow+on*1.3,turn:turn-.06,span:2.3,head:out(seg(t,.08,.2)),pal:STAR,w:.09,heat:.8,wear:min(1,wear*1.3),seed:.4,lean:.7})
  if(q>0){
    flash(L,STAR,e.b.x,e.b.y,e.b.z,1.3,q/.1,.5);spray(L,e,e.b,q,thrown);if(q<.24)L.shock(e.b,.4+9*q,.008*(1-q/.24))
    M.along(GLOW,STAR,e.b.x,e.b.y,e.b.z,2.6,e.s.x,e.s.y,e.s.z,1.6,.3*(1-seg(q,0,.3)))
  }
}

// Three: twin comets wind round each other and burst into a turning wheel.
function star3(L,e,t){
  const {S,M,B}=L,hit=.22,q=t-hit,u=soft(seg(t,.02,hit)),n=L.small?22:36,start=max(u-.62,out(seg(q,0,.22)))
  if(start<.99)for(let k=0;k<2;k++){
    S.begin(k?SUN:STAR,SILK,1,1,0,k*.4)
    for(let i=0;i<=n;i++){
      const f=start+(u-start)*i/n,a=f*max(1.7,e.len*.26)*tau+k*PI+t*5,r=.62*pow(sin(PI*min(1,f*.9+.05)),.7)*(1-seg(q,0,.06));along(e,f,cos(a)*r,sin(a)*r);S.to(px,py,pz,.02+.12*i/n)
    }
    S.end();if(q<=.02){M.face(FLARE,k?SUN:STAR,px,py,pz,.62,1,t*9+k,1,1,0,k*.3+.1)}
  }
  if(q<=0)return
  const p=e.b,wear=seg(q,.12,.5),r=1.1+1.35*out(seg(q,0,.24))
  // Four curved blades, gold and blue, spin out from the middle.
  for(let k=0;k<4;k++)sweep(L,e,p,{r,turn:k*PI/2+2.6*out(seg(q,0,.4)),span:1.7,head:out(seg(q,.0+k*.012,.12+k*.012)),tail:.3*wear,pal:k&1?SUN:STAR,w:.5,wear,seed:k*.23,lean:.22,flat:1})
  B.whirl(DUST,p.x-e.d.x*.2,p.y,p.z-e.d.z*.2,r*1.15,.15,e.yaw,PI/2,.7,seg(q,.1,.42),.6,1.6,.3)
  flash(L,NOVA,p.x,p.y,p.z,1.4,q/.11,.4);spray(L,e,p,q,wheel);if(q<.26)L.shock(p,.4+9*q,.009*(1-q/.26))
}

// Four: shards lock together into a lance of crystal. It strikes, and the
// ground answers with a crown of crystal.
function star4(L,e,t){
  const {S,M,C,W,B}=L,hit=.34,q=t-hit,join=out(seg(t,0,.17)),go=pow(seg(t,.21,hit),1.7),{d,s,u,b}=e
  if(q<.03){
    // One long spear, and six short fins that lock on behind its shoulder.
    along(e,go);const back=.45*seg(t,.12,.21)*(1-go),x=px+d.x*(.7-back),y=py+d.y*(.7-back),z=pz+d.z*(.7-back),far=(1-join)*1.5,show=min(1,t*12)
    C.put(STAR,x-d.x*.75,y-d.y*.75,z-d.z*.75,d.x,d.y,d.z,2.1*(.2+.8*join),.15,show,0,.3,t*5)
    for(let i=0;i<6;i++){
      const a=i*tau/6+t*5,c=cos(a),h=sin(a),ox=s.x*c+u.x*h,oy=s.y*c+u.y*h,oz=s.z*c+u.z*h,w=.1+far*(.8+.4*chance(i)),o=.35-far*.5
      C.put(i&1?DUST:STAR,x+ox*w-d.x*o,y+oy*w-d.y*o,z+oz*w-d.z*o,ox*.75-d.x,oy*.75-d.y,oz*.75-d.z,.62*(.4+.6*join),.075,show,0,chance(i),a)
    }
    gather(L,e,{x,y,z},seg(t,0,.24),{pal:STAR,other:DUST,n:18,r:2.4,size:.09})
    M.face(FLARE,STAR,x+d.x*1.35,y+d.y*1.35,z+d.z*1.35,.35+.4*join*(1-go),join,.2,1,1,0,.3);L.dim(.16*join)
    if(go>0){along(e,max(0,go-.5));line(S,STAR,px,py,pz,x+d.x*1.5,y+d.y*1.5,z+d.z*1.5,.1,1,1);M.plane(RING,STAR,e.o.x+d.x,e.o.y+d.y,e.o.z+d.z,.3+.7*go,d.x,d.y,d.z,.8-go*.7,0,go)}
  }
  if(q<=0)return
  const floor=L.floor(b.x,b.z,b.y-.9),wear=seg(q,.5,.92),n=L.small?9:15
  for(let i=0;i<n;i++){
    // Two rows: tall ones in the middle, low ones leaning far out.
    const j=i+e.seed,inner=i<n*.4,a=i*2.39996+e.yaw,r=inner?.25+.3*chance(j):.75+.55*chance(j+2),up=over(seg(q,inner?0:.03,(inner?.1:.15)+.03*chance(j)))*(1-.12*wear),lean=inner?.28:.85+.3*chance(j+5),x=b.x+sin(a)*r,z=b.z+cos(a)*r
    C.put(i%4===3?NOVA:i&1?DUST:STAR,x,L.floor(x,z,floor)-.12,z,sin(a)*lean,1,cos(a)*lean,(inner?2.1:1.35)*(.75+.5*chance(j+9))*up,(inner?.24:.17)*(.8+.4*chance(j+4)),1,wear,chance(j),j)
  }
  for(let i=0,m=L.few(14);i<m;i++){
    const j=i+e.seed+40,a=j*2.39996,v=(3+5*chance(j))*(1-Math.exp(-q*3))/3,x=b.x+sin(a)*v,z=b.z+cos(a)*v,y=b.y+(2.4+3.5*chance(j+3))*q-7*q*q;C.put(i&1?STAR:DUST,x,y,z,sin(a+q*6),cos(q*(5+4*chance(j))),cos(a),.42*(.5+chance(j+7)),.07,1,seg(q,.35,.8),chance(j),q*9)
  }
  W.put(e,0,POOL,STAR,b.x,floor,b.z,4.2,4.2,0,L.ground,1.2*(1-seg(q,.1,.8)),0,1);B.wave(DUST,b.x,floor-.05,b.z,.6+2.9*out(seg(q,0,.42)),.95*(1-.5*seg(q,0,.45)),1,seg(q,.1,.46),.7,1,.2)
  flash(L,STAR,b.x,b.y,b.z,3.3,q/.15,.1);spray(L,e,b,q,chips);puffs(L,e,b,q,DUST,7,1.7,.75,.9)
  if(q<.3)L.shock(b,.5+13*q,.014*(1-q/.3));L.dim(.16*(1-seg(q,0,.2)))
}

// Seven stars, the lines between them, and light that runs along the lines.
export function stars(L,e,p,shown,spent,time){
  const {S,M}=L
  for(let i=0;i<7;i++){
    const on=over(seg(shown,i/8,i/8+.16)),off=1-seg(spent,.35+i*.07,.55+i*.07),big=i===3;if(on<=0||off<=0)continue
    near(e,p,figure[i*3],figure[i*3+1],figure[i*3+2]);const x=px,y=py,z=pz,beat=1+.12*sin(time*7+i*2)
    M.face(big?FLARE:SPARK,big?NOVA:STAR,x,y,z,(big?.62:.4)*on*off*beat,1,0,1,1,0,.3);M.face(GLOW,big?SUN:STAR,x,y,z,.5*on*off,.55)
    const pop=seg(shown,i/8,i/8+.3);if(pop>0&&pop<1)M.face(RING,big?NOVA:STAR,x,y,z,.12+.5*pop,1-pop,0,1,pop)
  }
  for(let i=0;i<7;i++){
    const a=links[i*2]*3,b=links[i*2+1]*3,k=soft(seg(shown,(i+1)/8,(i+1)/8+.14)),w=out(seg(spent,i*.05,.45+i*.05));if(!k||w>=1)continue
    S.begin(i&1?DUST:STAR,THREAD,.9,.5+.3*sin(time*5+i))
    for(let j=0;j<=4;j++){const f=w+(k-w)*j/4;near(e,p,figure[a]+(figure[b]-figure[a])*f,figure[a+1]+(figure[b+1]-figure[a+1])*f,figure[a+2]+(figure[b+2]-figure[a+2])*f);S.to(px,py,pz,.016)}
    S.end()
  }
}
function charged(L,e,t){
  const {S,M,W,B}=L,hit=.42,q=t-hit,{b,d}=e
  stars(L,e,e.o,e.ready?1:seg(t,0,.24)*1.15,seg(q,-.02,.4),t)
  L.dim(.34*soft(seg(t,.05,.3))*(1-seg(q,.03,.4)))
  gather(L,e,b,seg(t,.08,.4),{pal:STAR,other:NOVA,n:26,r:3.4,size:.11})
  // The circle opens on the foe before the stars fall into it.
  const open=seg(t,.1,.36),wear=seg(q,.3,.75);if(open>0&&wear<1)M.plane(SEAL,STAR,b.x-d.x*.5,b.y-d.y*.5,b.z-d.z*.5,(1.5+.35*open)*(1-.28*seg(t,.33,hit)*(q<0?1:0))+1.2*out(seg(q,0,.3)),d.x,d.y,d.z,.95,t*1.4,open,wear,.2)
  for(let i=0;i<7;i++){
    const go=pow(seg(t,.2+i*.014,hit),1.7),gone=out(seg(q,.0+i*.012,.2+i*.02));if(!go||gone>=1)continue
    const a=figure[i*3],c=figure[i*3+1],f0=figure[i*3+2],pal=i===3?NOVA:STAR,lag=max(gone,go-.7);S.begin(pal,THREAD,1,1)
    for(let j=0;j<=14;j++){
      const f=lag+(go-lag)*j/14,r=1-f,bend=sin(PI*f)*.55;near(e,e.o,a*(r+bend),c*(r+bend),f0*r);S.to(px+(b.x-e.o.x)*f,py+(b.y-e.o.y)*f,pz+(b.z-e.o.z)*f,.006+.075*pow(j/14,1.4)*(j===14?.3:1))
    }
    S.end();if(q<0&&go>.03){near(e,e.o,a*(1-go),c*(1-go),0);M.face(FLARE,pal,px+(b.x-e.o.x)*go,py+(b.y-e.o.y)*go,pz+(b.z-e.o.z)*go,.6,1,i,1,1,0,i*.11)}
  }
  if(q<=0)return
  // A star of seven spears of light, then the shell of its blast.
  const thin=1-out(seg(q,.06,.42)),far=out(seg(q,0,.13));if(thin>0)for(let i=0;i<7;i++){
    const a=i*tau/7+.3,r=(i%2?3.5:4.8)*far,from=r*.9*seg(q,.1,.4);near(e,b,sin(a)*from,cos(a)*from,-.2);const x=px,y=py,z=pz;near(e,b,sin(a)*r,cos(a)*r,-.2);line(S,i%2?STAR:NOVA,px,py,pz,x,y,z,.17*thin,1,1)
  }
  B.dome(STAR,b.x,b.y,b.z,.8+2.6*out(seg(q,0,.32)),.8+2.6*out(seg(q,0,.32)),1,seg(q,.04,.4),.8,-PI/2,.3)
  const floor=L.floor(b.x,b.z,b.y-.9);W.put(e,0,POOL,STAR,b.x,floor,b.z,6,6,0,L.ground,1.4*(1-seg(q,.1,.9)),0,1)
  flash(L,NOVA,b.x,b.y,b.z,4.6,q/.2,PI/8);spray(L,e,b,q,starlight);puffs(L,e,b,q,DUST,7,2.4,.8,.9)
  if(q<.36)L.shock(b,.5+15*q,.022*(1-q/.36))
}

// The tide. Moonlight falls on her and closes into a pearl. The pearl holds
// its breath, then the sea it held runs out over the ground.
function moon(L,e,t){
  const {S,M,B,W}=L,hit=.45,q=t-hit,h=L.hero
  if(t<hit&&h&&hypot(h.x-e.o.x,h.z-e.o.z)<4){e.o.x=h.x;e.o.z=h.z;e.o.y=L.feet+1.16}
  const x=e.o.x,z=e.o.z,base=e.o.y-1.16,flat=base-L.floor(x,z,base)>1.4,ground=flat?null:L.ground,rise=out(seg(t,0,.26)),go=1-pow(1-seg(q,0,.62),2.4)
  L.dim(.3*rise*(1-seg(q,.1,.7)))
  // Before: a circle at her feet, a shaft of moonlight, light drawn in.
  const lit=rise*(1-seg(q,.0,.35));if(lit>0){B.pillar(MOON,x,base-.1,z,1.15-.35*seg(t,.2,hit),8,.85*lit,0,.35,.5,.3);M.plane(SEAL,MOON,x,base+.09,z,2*over(seg(t,0,.3)),0,1,0,lit,-t*1.1,seg(t,0,.24)*1.1,0,.6)}
  heart.x=x;heart.y=base+1.1;heart.z=z;gather(L,e,heart,seg(t,0,.44),{pal:MOON,other:ROSE,n:30,r:3.2,size:.1})
  const sign=over(seg(t,.03,.24))*(1-soft(seg(q,.1,.45)));if(sign>0)M.face(CRESCENT,MOON,x,base+2.85+.2*rise+.5*seg(q,0,.45),z,.46*sign,1,-.5+.25*rise,1,1,0,.4)
  // The pearl draws tight before it opens, and stays as her shield.
  const R=q<0?2.35-.75*soft(seg(t,.16,.42)):1.6+.72*over(seg(q,0,.22)),worn=seg(q,.62,1.15);if(t>.06)B.dome(MOON,x,base-.12,z,R,R*1.06,seg(t,.06,.22),worn,q>0?1-seg(q,0,.4):.4,0,.15)
  if(q<=0){W.put(e,0,TIDE,MOON,x,base,z,6.8,6.8,0,ground,.8*rise,0,.24);return}
  W.put(e,0,TIDE,MOON,x,base,z,6.8,6.8,0,ground,1,seg(q,.55,1.15),.24+.74*go)
  const r=1.3+4.7*go,wear=seg(q,.3,.8),tall=1.5*(1-.55*go);
  B.wave(MOON,x,base-.12,z,r,tall,1,wear,1-wear,1,.1);B.wave(ROSE,x,base-.12,z,max(.8,r-1.05-.3*go),tall*.62,.8,min(1,wear*1.15),.5,.7,.6,.5)
  // Three crescents cut loose and wheel outward on the water.
  for(let k=0;k<3;k++){const v=seg(q,.02+k*.03,.5+k*.03);scythe(L,x,base+.85-.25*v,z,1.5+4.1*out(v),k*tau/3-2.4*out(v),1.55,.42,k===1?ROSE:MOON,seg(v,.45,1),k*.3+.05,.05)}
  flash(L,MOON,x,base+1.2,z,2.6,q/.13,PI/8);if(q<.4)L.shock(heart,.8+15*q,.015*(1-q/.4))
  const drops=L.few(44)
  for(let i=0;i<drops;i++){
    const j=i+e.seed,a=j*2.39996,f=seg(q,.02+.26*chance(j),.55+.55*chance(j+5));if(f<=0||f>=1)continue
    const v=1.6+4.6*out(min(1,go+.08))*(.62+.45*chance(j+2)),X=x+sin(a)*v,Z=z+cos(a)*v,Y=(flat?base:L.floor(X,Z,base))+.35+(2.1+1.6*chance(j+3))*f*1.7-4*f*f
    if(i%3)M.along(DROP,i%4?MOON:DUST,X,Y,Z,.085*(1-f*.5),sin(a)*.8,1.7-3.6*f,cos(a)*.8,2.6);else M.face(SPARK,i%2?ROSE:MOON,X,Y+.5*f,Z,.24*sin(PI*f),1)
  }
}
const heart={x:0,y:0,z:0}

// The sun. The land grows dim, a small sun is gathered over the foe, it draws
// itself into a point, and for a breath nothing happens. Then it comes down.
function sun(L,e,t){
  const {S,M,P,B,W}=L,hit=1.15,q=t-hit,hx=sin(e.yaw),hz=cos(e.yaw),{b}=e
  const y=L.floor(b.x,b.z,b.y-.8),cx=b.x+hx*3.2,cy=y+7.6,cz=b.z+hz*3.2;let ax=cx-b.x,ay=cy-y,az=cz-b.z;const l=hypot(ax,ay,az)||1;ax/=l;ay/=l;az/=l
  const born=out(seg(t,.04,.6)),shut=soft(seg(t,.84,1.04)),drop=pow(seg(t,1.05,hit),1.5),gone=q>0
  L.dim(.62*soft(seg(t,.05,.7))*(1-seg(q,.0,.5)))
  if(!gone){
    const size=(2.7*born+.12*sin(t*9)*born)*(1-.8*shut),x=cx-ax*l*drop,yy=cy-ay*l*drop,z=cz-az*l*drop
    heart.x=x;heart.y=yy;heart.z=z
    M.face(GLOW,SUN,x,yy,z,6.5*born*(1-.4*shut),.9);M.face(DISC,SUN,x,yy,z,max(.01,size*1.9),1,0,1,born,0,.3)
    if(shut>.3)M.face(FLARE,NOVA,x,yy,z,3.1*shut*(1-.2*sin(t*70)),1,.2,1,1,0,.35)
    // Long threads of daylight are wound into it.
    const rays=L.small?10:18;for(let i=0;i<rays;i++){
      const f=seg(t,.08+.5*chance(i+4),.5+.5*chance(i+4));if(f<=0||f>=1)continue
      const a=i*2.39996,tip=chance(i+9)*1.4-.7,n=L.small?8:12;S.begin(i%3?SUN:NOVA,SILK,sin(PI*min(1,f*1.1)),1,0,i*.17)
      for(let j=0;j<=n;j++){const v=min(1,max(0,f*1.6-.6*(1-j/n))),r=9*pow(1-v,1.6)+.3,g=a+2.1*v*v;S.to(x+cos(g)*r*hz-hx*tip*r*.4,yy+sin(g)*r*.8,z-cos(g)*r*hx-hz*tip*r*.4,.02+.11*j/n*(1-v*.5))}
      S.end()
    }
    gather(L,e,heart,seg(t,.1,1),{pal:SUN,other:NOVA,n:40,r:5.5,size:.16});if(drop>0)line(S,NOVA,cx,cy,cz,x,yy,z,.34,1,1)
    // Where it will fall.
    W.put(e,1,CALL,SUN,b.x,y,b.z,5,5,0,L.ground,min(1,t*6),0,seg(t,.1,.85));B.pillar(SUN,b.x,y-.1,b.z,1.1-.7*shut,9,.4*born*(1-shut),0,.1,.9,.6)
    return
  }
  const cool=seg(q,.3,1.9),blow=out(seg(q,0,.5)),x=b.x,z=b.z
  heart.x=x;heart.y=y+1;heart.z=z
  W.put(e,0,SUNMARK,SUN,x,y,z,9.4,9.4,e.yaw,L.ground,1,seg(q,1.5,2.2),max(.05,blow),cool);W.put(e,2,POOL,SUN,x,y,z,13,13,0,L.ground,1.7*(1-seg(q,.05,1.1)),0,1)
  // The pillar it leaves in the air, a wall of fire, and the shell of the blast.
  const thin=1-soft(seg(q,.12,.62));if(thin>0){B.pillar(SUN,x,y-.2,z,2.3*(.5+.5*thin),26,1.15*thin,seg(q,.2,.65),1,1.1,.2);B.pillar(NOVA,x,y-.2,z,.85*thin+.05,30,.8*thin,0,.8,1.6,.7);line(S,NOVA,x,y+24*(1-.6*seg(q,.2,.6)),z,x,y,z,.26*thin,1,.8)}
  B.dome(SUN,x,y-.1,z,1+8*blow,.8+5.6*blow,1,seg(q,.03,.42),1,0,.4);B.wave(SUN,x,y-.15,z,1.2+7.5*blow,2.5*(1-.62*blow),1,seg(q,.16,.68),.6,1.1,.3);B.wave(NOVA,x,y-.15,z,.7+4.9*blow,2.1*(1-.4*blow),.8,seg(q,.12,.55),.4,.7,.8,1)
  const n=L.small?14:26,up=out(seg(q,0,.16)),wear=seg(q,.35,1.05)
  for(let i=0;i<n;i++){
    const j=i+e.seed,a=i*2.39996,ring=sqrt((i+.6)/n),far=ring*(1+3.4*out(seg(q,0,.5))),X=x+sin(a)*far,Z=z+cos(a)*far,big=1.25-ring*.7;P.put(i%3?SUN:EMBER,X,L.floor(X,Z,y)-.1,Z,a,4.6*big*(.7+.6*chance(j))*up*(1-.45*seg(q,.25,1.05)),1.05*big,.12+.35*ring,.3+.4*chance(j+2),1,min(1,wear*(.8+.5*chance(j+6))),chance(j+3),1,.8)
  }
  flash(L,NOVA,x,y+1.3,z,8.5,q/.24,PI/8);if(!L.reduced)M.face(GLOW,SUN,x,y+2,z,11,.9*(1-seg(q,0,.5)))
  spray(L,e,heart,q,blast);puffs(L,e,heart,q,EMBER,14,5.4,2.1,1.5,1.4);if(q<.6)L.shock(heart,1+17*q,.034*pow(1-q/.6,1.3))
  const embers=L.few(60)
  for(let i=0;i<embers;i++){
    const j=i+e.seed,f=seg(q,.05+.35*chance(j),.9+1.2*chance(j+8));if(f<=0||f>=1)continue
    const a=j*2.39996+f*.8,r=(.6+6.5*chance(j+1))*out(min(1,f*2+.2)),X=x+sin(a)*r+.35*sin(q*2.6+i),Z=z+cos(a)*r;M.face(i%5?SPARK:GLOW,i%3?SUN:EMBER,X,L.floor(X,Z,y)+.3+4.6*out(f)*(.35+chance(j+2)),Z,.17*(1-f)*(1+.4*sin(q*17+i*3)),1)
  }
}
const blast={n:60,pal:SUN,other:NOVA,speed:30,size:.17,life:1.1,push:0,lift:1.1,weight:9,drag:3.4}

export const casts={
  star1:{hit:.16,life:.72,run:star1,lamp:[STAR,16]},star2:{hit:.18,life:.8,run:star2,lamp:[STAR,22]},
  star3:{hit:.22,life:.82,run:star3,lamp:[STAR,22]},star4:{hit:.34,life:1.28,run:star4,lamp:[STAR,34]},
  charged:{hit:.42,life:1.35,run:charged,lamp:[STAR,46]},moon:{hit:.45,life:1.65,run:moon,lamp:[MOON,36]},
  sun:{hit:1.15,life:3.38,run:sun,lamp:[SUN,110]}
}
