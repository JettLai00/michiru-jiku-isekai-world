import {STAR,MOON,SUN,FOE,DUST,ECLIPSE,NOVA,EMBER,ROSE,chance,seg,out,soft,over} from './ink.js'
import {THREAD,SILK} from './strokes.js'
import {SPARK,DROP,GLOW,FLARE,ECLIPSED,RING} from './motes.js'
import {COMPASS,SPLAT,POOL} from './washes.js'
import {spray,flash,puffs,line,sweep} from './casts.js'
import {touch} from './touches.js'
const {sin,cos,PI,min,max,pow,hypot}=Math,tau=PI*2
const flung={n:44,pal:NOVA,other:STAR,speed:24,size:.12,life:.95,push:0,lift:1.2,weight:7,drag:4}
const torn={n:22,other:EMBER,speed:13,size:.09,life:.6,push:0,lift:1.1,weight:9},twinkle={n:14,other:NOVA,speed:7,size:.075,life:.55,push:0,lift:1,weight:3}
const riven={n:30,pal:MOON,other:SUN,speed:22,size:.1,life:.8,push:.2,weight:6}
const high=[.32,.8,1.2,1.52],ribbon=[STAR,MOON,DUST,NOVA],skein=[STAR,SUN,ROSE,MOON,STAR],point={x:0,y:0,z:0}

// Star and moon: a burst of comets. They look for other foes close by and
// fall on them, each with a small star where it lands.
function stardust(L,e,t){
  const {S,M,B,W}=L,{o}=e,n=L.small?8:12
  if(!e.aim){
    e.aim=true;let k=0
    for(const f of L.targets){
      const d=hypot(f.x-o.x,f.z-o.z);if(d<.7||d>9||k>=5)continue
      e.goal[k*3]=f.x;e.goal[k*3+1]=f.y+.7;e.goal[k*3+2]=f.z;k++
    }
    e.found=k
  }
  const R=.5+1.6*out(seg(t,0,.26));B.dome(DUST,o.x,o.y,o.z,R,R,1,seg(t,.05,.34),.6,-PI/2,.2);flash(L,DUST,o.x,o.y,o.z,2.7,t/.16,.3);spray(L,e,o,t,twinkle,DUST)
  if(t<.3)L.shock(o,.4+9*t,.009*(1-t/.3))
  const floor=L.floor(o.x,o.z,o.y-.8);W.put(e,0,POOL,DUST,o.x,floor,o.z,4.5,4.5,0,L.ground,1.1*(1-seg(t,.1,.9)),0,1)
  for(let i=0;i<n;i++){
    const j=i+e.seed,a=i*tau/n+.25*chance(j),k=e.found?i%(e.found+1):0,home=k>0,far=home?0:3.2+2.4*chance(j+5)
    const gx=home?e.goal[k*3-3]:o.x+cos(a)*far,gz=home?e.goal[k*3-1]:o.z+sin(a)*far,gy=home?e.goal[k*3-2]:L.floor(gx,gz,o.y-.8)+.12
    const late=.02+.014*i,f=pow(seg(t,late,late+.5),1.25),tail=max(f-.42,soft(seg(t,late+.24,late+.7))),h=2.6+1.9*chance(j+9),sx=cos(a)*1.7,sz=sin(a)*1.7,pal=[STAR,ROSE,DUST,MOON][i&3]
    let x=0,y=0,z=0,ox=0,oy=0,oz=0
    if(tail<1&&f>0){
      S.begin(pal,SILK,1,1,seg(tail,.6,1)*.7,chance(j))
      for(let m=0;m<=13;m++){const v=tail+(max(f,tail)-tail)*m/13,b=4*v*(1-v);ox=x;oy=y;oz=z;x=o.x+(gx-o.x)*v+sx*b;z=o.z+(gz-o.z)*v+sz*b;y=o.y+(gy-o.y)*v+h*b;S.to(x,y,z,.012+.13*m/13)}
      S.end();if(f<1){M.along(DROP,pal,x,y,z,.24,x-ox,y-oy,z-oz,3);M.face(SPARK,pal,x,y,z,.5,1,t*7+i)}
    }
    const g=seg(t,late+.5,late+.86);if(g>0&&g<1){M.face(FLARE,pal,gx,gy+.1,gz,.95*(1-g*g),1-g**3,a,1,1,0,chance(j));M.plane(RING,pal,gx,gy+.05,gz,.2+.9*out(g),0,1,0,1-g,0,g*2)}
  }
}

// Moon and sun: light is dragged into a black disc. It hangs there, one cut
// parts it, and its halves slide away.
let qx=0,qy=0,qz=0
function near2(e,a,b,y){qx=e.o.x+e.s.x*a+e.u.x*b;qy=y+e.s.y*a+e.u.y*b;qz=e.o.z+e.s.z*a+e.u.z*b}
function eclipse(L,e,t){
  const {S,M,C,B,W}=L,{o,s,u,d}=e,cut=.3,q=t-cut,grow=over(seg(t,.02,.2)),y=o.y+.75
  L.dim(.55*soft(seg(t,0,.16))*(1-seg(q,.06,.5)))
  if(q<.06)for(let i=0,n=L.small?9:16;i<n;i++){
    const f=seg(t,.007*i,.15+.01*i);if(f<=0||f>=1)continue
    const a=i*2.39996;S.begin(i%3?MOON:SUN,SILK,1,1,0,i*.21)
    for(let j=0;j<=9;j++){const v=max(0,min(1,f*1.5-.5+.5*j/9)),r=4.4*pow(1-v,1.7)+.7,g=a+2.6*v,c=cos(g)*r,h=sin(g)*r;S.to(o.x+s.x*c+u.x*h,y+s.y*c+u.y*h,o.z+s.z*c+u.z*h,.02+.1*j/9*min(1,(1-v)*3))}
    S.end()
  }
  const open=out(seg(q,0,.5)),wear=seg(q,.22,.62),disc=q<0?grow:1+open*1.5
  if(grow>0&&wear<1){
    B.whirl(ECLIPSE,o.x,y,o.z,(3.3+1.4*open)*grow,1.05*grow,e.yaw,.42+.2*open,1,wear,.9,2.4,.3)
    M.face(GLOW,ECLIPSE,o.x,y,o.z,4.6*grow,.8*(1-wear));M.face(ECLIPSED,ECLIPSE,o.x,y,o.z,2.9,1,0,1,disc,wear*.95,.3)
  }
  // The diamond on the ring, just before the cut.
  if(q<.03&&t>.12){const a=.7+2.2*seg(t,.12,cut);near2(e,cos(a)*1.08,sin(a)*1.08,y);M.face(FLARE,NOVA,qx,qy,qz,1.5*seg(t,.12,.26),1,.3,1,1,0,.2)}
  if(q<0){if(t>.05)L.shock(point3(o,y),2.2,-.012*grow);return}
  const l=6.4*out(seg(q,0,.07)),thin=1-soft(seg(q,.08,.42)),slip=-.7*(1-seg(q,0,.05))
  if(thin>0){near2(e,(slip-1)*l*.752,(slip-1)*l*.66,y);const x=qx-d.x*.5,y1=qy,z=qz-d.z*.5;near2(e,l*.752,l*.66,y);line(S,NOVA,x,y1,z,qx-d.x*.5,qy,qz-d.z*.5,.2*thin,1,1,0,true);line(S,ECLIPSE,x,y1,z,qx-d.x*.5,qy,qz-d.z*.5,.5*thin,.8,0,0,true)}
  sweep(L,e,point3(o,y),{r:3.7,turn:-.85,span:2.4,head:out(seg(q,0,.09)),tail:.4*seg(q,.1,.4),pal:ECLIPSE,w:.55,wear:seg(q,.06,.42),seed:.3,lean:.2})
  flash(L,NOVA,o.x-d.x*.5,y,o.z-d.z*.5,3.9,q/.15,.72);spray(L,e,point3(o,y),q,riven);if(q<.36)L.shock(point,.5+15*q,.02*(1-q/.36))
  const n=L.few(18),slow=out(seg(q,0,.7)),away=seg(q,.3,.78)
  for(let i=0;i<n;i++){
    const j=i+e.seed,side=i&1?1:-1,v=(chance(j)*2-1)*2.4,h=side*(.3+2.9*chance(j+4))*slow;near2(e,v*.752-h*.66,v*.66+h*.752-q*q*2.2,y);C.put(i%3?ECLIPSE:MOON,qx,qy,qz,sin(j+q*5),cos(j*2+q*4),sin(j*3),.5*(.5+chance(j+7)),.1,1,away,chance(j),q*8*side)
  }
  const floor=L.floor(o.x,o.z,o.y-.8);W.put(e,0,POOL,MOON,o.x,floor,o.z,6,6,0,L.ground,1.3*(1-seg(q,.05,.7)),0,1)
}
const point3=(o,y)=>{point.x=o.x;point.y=y;point.z=o.z;return point}

// Star and sun: eight rays of light run out over the ground and crystal stands
// up along them. The long rays pass her by on both sides.
function nova(L,e,t){
  const {M,W,C,B}=L,{o}=e,R=8.6,go=1-pow(1-seg(t,.02,.5),2.6),wear=seg(t,.45,1.05),base=L.floor(o.x,o.z,o.y-.8),n=8
  W.put(e,0,COMPASS,NOVA,o.x,base,o.z,R,R,e.yaw+PI/4,L.ground,1,wear,max(.03,go));W.put(e,1,POOL,SUN,o.x,base,o.z,9,9,0,L.ground,1.3*(1-seg(t,.05,.8)),0,1)
  for(let i=0;i<n;i++){
    const a=e.yaw+PI/4+i*tau/n,main=!(i&1),dx=sin(a),dz=cos(a),blades=main?L.small?4:7:L.small?2:3
    for(let k=0;k<blades;k++){
      const j=i*9+k,at=(k+1.2)/(blades+.4)*(main?R*.9:R*.56),when=.02+.34*pow(at/R,1.5),up=over(seg(t,when,when+.12)),off=seg(t,when+.32,when+.74);if(t<when||off>=1)continue
      const v=(chance(j)-.5)*.5,x=o.x+dx*at+dz*v,z=o.z+dz*at-dx*v,h=(main?1:.75)*(.85+1.35*at/R)*(.75+.5*chance(j+3))*up;C.put(k%3===2?STAR:main?NOVA:SUN,x,L.floor(x,z,base)-.12,z,dx*.45+dz*v,1,dz*.45-dx*v,h,.13+.09*at/R,1,off,chance(j),j)
      if(t<when+.2){const g=(t-when)/.2;M.face(FLARE,NOVA,x,L.floor(x,z,base)+.25,z,.8*(1-g),1-g,j,1,1,0,chance(j))}
    }
  }
  const thin=1-soft(seg(t,.08,.45));if(thin>0)B.pillar(NOVA,o.x,base-.1,o.z,1.1*thin+.1,13,thin*thin,seg(t,.12,.42),1,1,.2)
  B.dome(NOVA,o.x,base-.1,o.z,.8+5.4*out(seg(t,0,.4)),.6+3.4*out(seg(t,0,.4)),1,seg(t,.04,.38),.8,0,.6);B.wave(NOVA,o.x,base-.1,o.z,.7+6.4*go,1.15*(1-.6*go),1,seg(t,.12,.52),.9,1,.4)
  flash(L,NOVA,o.x,o.y+.2,o.z,5.4,t/.2,PI/8);spray(L,e,o,t,flung);if(t<.4)L.shock(o,.6+17*t,.02*(1-t/.4))
}

// She slips aside, and light remembers the way.
function dodge(L,e,t){
  const {S,M}=L,{o,b,s}=e,go=out(seg(t,0,.16)),tail=soft(seg(t,.07,.4))
  if(!e.aim){e.aim=true;const low=min(o.y,b.y);e.lift=low-L.feet<.55?0:-1.1}
  if(tail<.98)for(let k=0;k<7;k++){
    const thin=k>3,h=thin?.25+.42*(k-4)+.15:high[k];S.begin(thin?STAR:ribbon[k],thin?THREAD:SILK,thin?.8:1,.9,seg(t,.2,.5)*.8,k*.27)
    for(let j=0;j<=16;j++){const f=(tail+(1-tail)*j/16)*go,v=(k%4-1.5)*.13+sin(f*6+k*1.9)*.07*(1-f);S.to(o.x+(b.x-o.x)*f+s.x*v,o.y+(b.y-o.y)*f+h+e.lift+.07*sin(f*5+k*2.2),o.z+(b.z-o.z)*f+s.z*v,(thin?.009:.11)*sin(PI*min(1,.05+.9*j/16))+.002)}
    S.end()
  }
  // The air closes where she stood.
  puffs(L,e,point3(o,o.y+e.lift+.1),t,DUST,5,.8,.5,.45,.5)
  for(let i=0;i<14;i++){const f=chance(i+e.seed)*.95,q=seg(t,f*.14,f*.14+.32);if(q>0&&q<1)M.face(SPARK,i%3?STAR:MOON,o.x+(b.x-o.x)*f+s.x*(chance(i)-.5)*q*1.4,o.y+(b.y-o.y)*f+e.lift+.2+1.4*chance(i+20)+.4*q,o.z+(b.z-o.z)*f+s.z*(chance(i)-.5)*q*1.4,.2*sin(PI*q),1)}
}

// Colour set free swims through the air and into her.
function gift(L,e,t){
  const {S,M}=L,{o,b,s}=e;if(e.follow){const p=typeof e.follow==='function'?e.follow():e.follow;if(p)b.set(p.x,p.y,p.z)}
  const n=L.small?4:6
  for(let k=0;k<n;k++){
    const pal=k<5?skein[k]:e.pal,late=k*.035,head=soft(seg(t,late,.76+late)),back=max(0,soft(seg(t,late,1+late*.6)-.24)*1.02);if(head<=0||back>=.999)continue
    const a=k*tau/n,r=1.1+.35*(k%3),lift=1.5+.6*(k%3);let x=0,y=0,z=0,ox=0,oy=0,oz=0;S.begin(pal,SILK,1,1,0,k*.19)
    for(let j=0;j<=26;j++){
      const f=back+(max(head,back)-back)*j/26,m=1-f,c=sin(PI*f),g=a+f*7;ox=x;oy=y;oz=z;x=o.x*m+b.x*f+(s.x*cos(g)+e.d.x*sin(g)*.5)*r*c;z=o.z*m+b.z*f+(s.z*cos(g)+e.d.z*sin(g)*.5)*r*c;y=o.y*m+b.y*f+lift*c+.5*sin(g)*c;S.to(x,y,z,.012+.085*j/26)
    }
    S.end();if(head<1){M.face(SPARK,pal,x,y,z,.4,1,t*4+k);M.face(GLOW,pal,x,y,z,.45,.8)}
    for(let j=0;j<3;j++){const f=head-.07-.09*j,q=(t*2.2+j*.3+k*.17)%1;if(f>0&&head<1)M.face(SPARK,pal,x-(x-ox)*j*3+.2*sin(j+k),y-.35*q-.1*j,z-(z-oz)*j*3,.13*(1-q),1)}
  }
  const q=seg(t,.74,1.22);if(q>0&&q<1){M.face(GLOW,e.pal,b.x,b.y,b.z,1.5,.6*sin(PI*pow(q,.6)));for(let i=0;i<10;i++){const a=i*tau/10+.3,r=.35+.75*q;M.face(SPARK,skein[i%4],b.x+s.x*cos(a)*r,b.y-.6+1.5*q*(.5+chance(i)),b.z+s.z*cos(a)*r,.22*sin(PI*q),1)}}
}

// The grey one gets its colour back: colour runs out through the grass, winds
// up around it, and opens like a flower of light.
function free(L,e,t){
  const {S,M,W,P,B}=L,{o,tall,pal}=e,w=max(.55,tall*.46),y=o.y,floor=L.floor(o.x,o.z,y)
  W.put(e,0,SPLAT,pal,o.x,floor,o.z,w*4,w*4,0,L.ground,1,seg(t,.95,1.65),out(seg(t,0,.55)));W.put(e,1,POOL,pal,o.x,floor,o.z,w*6,w*6,0,L.ground,1.1*sin(PI*seg(t,0,1.4)),0,1)
  const beam=sin(PI*pow(seg(t,.1,1.15),.7));B.pillar(pal,o.x,floor-.1,o.z,w*(.75+.4*seg(t,.4,1.1)),tall*4.2+2,.85*beam,seg(t,.75,1.15),.45,.7,.3)
  for(let k=0;k<3;k++){
    const head=soft(seg(t,.02+k*.05,.5+k*.05)),tail=soft(seg(t,.3+k*.05,.9));if(tail>=.98||head<=0)continue
    S.begin(k===2?NOVA:k?ROSE:pal,k===2?THREAD:SILK,1,.8,0,k*.3)
    for(let j=0;j<=34;j++){const f=(tail+(1-tail)*j/34)*head,a=f*tau*1.9+k*tau/3+t*2.4,r=w*(1.35-.5*f+.2*sin(PI*f));S.to(o.x+cos(a)*r,y+.12+tall*1.35*f,o.z+sin(a)*r,(k===2?.014:.04+.07*tall/2)*min(1,(1-j/34)*7+.05)*(.2+.8*j/34))}
    S.end()
  }
  const q=t-.46;if(q<=0)return
  const up=out(seg(q,0,.26)),wear=seg(q,.35,1)
  for(let i=0;i<11;i++){const a=i*tau/11;P.put(i%3?pal:i%2?ROSE:NOVA,o.x+sin(a)*w*.35,floor+.02,o.z+cos(a)*w*.35,a,tall*(i%2?.95:1.3)*up,w*.62,.05+.45*up,.4+.7*up+.4*wear,.9,wear,chance(i+5),0,.78)}
  B.dome(pal,o.x,floor+tall*.5,o.z,w+2.2*out(seg(q,0,.4)),w+1.8*out(seg(q,0,.4)),.9,seg(q,.04,.45),.5,-PI/2,.4);flash(L,NOVA,o.x,y+tall*.55,o.z,1.2+tall*.8,q/.16,.4);if(q<.3)L.shock(point3(o,y+tall*.5),.3+7*q,.007*(1-q/.3))
  const n=L.few(34)
  for(let i=0;i<n;i++){
    const j=i+e.seed,f=seg(q,0,.6+.55*chance(j));if(f>=1)continue
    const a=j*2.39996+f,r=w*(.8+2.6*chance(j+2))*out(f),x=o.x+cos(a)*r,z=o.z+sin(a)*r,h=y+tall*.4+(1+2.6*chance(j+6))*out(f)*1.2,c=i%5<2?pal:skein[i%5];M.face(i%4?SPARK:GLOW,c,x,h,z,(i%4?.26:.16)*(1-f)*(1+.3*sin(q*13+i)),1)
  }
}

// The small sparkle. The red one is the blow of a foe: three claws of dark
// fire, dust and embers.
function burst(L,e,t){
  const {M,W}=L,{o,pal}=e,red=pal===FOE
  flash(L,red?EMBER:pal,o.x,o.y+(red?.3:0),o.z,red?2.1:1.15,t/(red?.16:.13),chance(e.seed)*3);spray(L,e,o,t,red?torn:twinkle,pal)
  M[red?'plane':'face'](RING,pal,o.x,o.y+(red?.08:0),o.z,...red?[.4+2*out(seg(t,0,.34)),0,1,0]:[.25+.9*out(seg(t,0,.3))],1-seg(t,.05,.34),0,...red?[t*3]:[1,t*3])
  if(!red)return
  const floor=L.floor(o.x,o.z,o.y-.3);W.put(e,0,POOL,FOE,o.x,floor,o.z,2.8,2.8,0,L.ground,1.1*(1-seg(t,.05,.5)),0,1)
  for(let k=0;k<3;k++){const on=t-k*.03;if(on>0){point.x=o.x+e.s.x*(k-1)*.42;point.y=o.y+.75;point.z=o.z+e.s.z*(k-1)*.42;sweep(L,e,point,{r:1.35,turn:1.2+chance(e.seed)*.3,span:1.9,head:out(seg(on,0,.1)),tail:.5*seg(on,.08,.3),pal:FOE,w:.17,heat:.6,wear:seg(on,.1,.4),seed:k*.3,lean:.15})}}
  puffs(L,e,o,t,EMBER,6,1.3,.6,.6);if(t<.22)L.shock(o,.3+8*t,.006*(1-t/.22))
}

export const acts={
  stardust:{life:1.25,run:stardust,lamp:[DUST,34]},eclipse:{life:1.12,run:eclipse,lamp:[MOON,50]},nova:{life:1.2,run:nova,lamp:[SUN,70]},
  dodge:{life:.52,run:dodge},gift:{life:1.24,run:gift},free:{life:1.7,run:free,lamp:[SUN,14]},burst:{life:.62,run:burst},
  touch:{life:2.6,run:touch}
}
