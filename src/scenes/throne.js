// The throne hall of the Dragon Palace: a jade floor that shines like still water,
// ten coral pillars, a night sky on the ceiling and an empty shell for a throne.
// The sides are open to the sea. throne-ground.js says where feet can go.
import * as T from 'three'
import {seeThrough} from '../adventure/gate.js'
import {random} from '../route.js'
import {noise} from '../scenery/horizon.js'
import {form,focusMap} from '../scenery/deep.js'
import {throne} from '../throne-ground.js'
import {box,turned,path,curl,turnedAcross,clam,matterOf,finery,warmth,uvs,hangPearls,hangLanterns,RED,DEEP,CORAL,TEAL,GOLD} from './palace.js'

const {sin,cos,PI,abs,min,max,sqrt,sign,hypot,round,exp}=Math,tau=PI*2
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const Y=throne.floor,{half:W,door:FRONT,back:BACK,aisle:A,pillars:ROWS,dais:D,shell:S,pearl:P}=throne
const TOP=Y+11.2,SKY=Y+15.6,SEAT=Y+D.up,WINDOW={y:Y+7.5,r:4.9},POSTS=[20,12,4,-4,-12,-20]
const REEF=[0xe2553f,0xd8433a,0xf08a72,0xf3c7b4,0x9c5aa8,0xf0b24c]

/* Paintings. They are drawn by the code when the hall opens. */

function sheetOf(w,h,mobile,draw,colour=true){
  if(typeof document==='undefined'){const t=new T.DataTexture(new Uint8Array([90,120,140,255]),1,1);t.needsUpdate=true;return t}
  const k=mobile?.5:1,c=document.createElement('canvas');c.width=w*k;c.height=h*k
  const g=c.getContext('2d');g.scale(k,k);g.lineCap=g.lineJoin='round';draw(g,random(5521))
  const t=new T.CanvasTexture(c);t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=mobile?4:8;return t
}
// Lines that run together and wind up into a wave.
function wave(g,x,y,r,dir,{lines=4,tail=2.4,turns=8.6,tilt=0,gap=.17}={}){
  g.save();g.translate(x,y);g.scale(dir,1);g.rotate(tilt)
  for(let k=0;k<lines;k++){
    g.beginPath()
    for(let i=0;i<=90;i++){
      const a=-tail+(turns-k*.9+tail)*i/90,q=r*exp(-.24*a)*(1-gap*k*(a<0?1:exp(-a*.5))),b=a+PI*.9
      i?g.lineTo(cos(b)*q,sin(b)*q):g.moveTo(cos(b)*q,sin(b)*q)
    }
    g.stroke()
  }
  g.restore()
}
// A bank of cloud: round lobes with a gold edge and a curl in each.
function cloud(g,x,y,s,dir,r,fills){
  g.save();g.translate(x,y);g.scale(dir*s,s)
  const lobes=[[-150,24,46],[-92,-6,62],[-20,-34,78],[62,-8,64],[128,20,48],[196,38,30]]
  for(const [i,[u,v,q]] of lobes.entries()){
    const f=g.createLinearGradient(0,v-q,0,v+q);f.addColorStop(0,fills[0]);f.addColorStop(1,fills[1]);g.fillStyle=f
    g.beginPath();g.arc(u,v,q,PI*.96,PI*2.04);g.lineTo(u+q,60);g.lineTo(u-q,60);g.fill()
    g.lineWidth=4.5;g.strokeStyle=fills[2];g.beginPath();g.arc(u,v,q,PI*.9,PI*2.05);g.stroke()
    g.lineWidth=2.6
    for(let k=1;k<4;k++){g.globalAlpha=.75-.17*k;g.beginPath();g.arc(u,v+k*3,q*(1-.17*k),PI*(1.02+.05*k),PI*(1.98-.08*k*(i%2)));g.stroke()}
    g.globalAlpha=1;g.lineWidth=3.4;wave(g,u+q*.1,v+q*.12,q*.36,i%2?1:-1,{lines:1,tail:1.5,turns:7})
  }
  g.restore()
}
function night(g,r,x,y,w,h){
  const f=g.createLinearGradient(x,y,x,y+h);f.addColorStop(0,'#0d1b42');f.addColorStop(.5,'#13285a');f.addColorStop(1,'#0f2350');g.fillStyle=f;g.fillRect(x,y,w,h)
  for(let i=0;i<26;i++){
    const u=x+r()*w,v=y+r()*h,q=60+r()*190,m=g.createRadialGradient(u,v,0,u,v,q);m.addColorStop(0,i%3?'rgba(64,112,190,.17)':'rgba(120,96,190,.15)');m.addColorStop(1,'rgba(40,70,150,0)');g.fillStyle=m;g.fillRect(x,y,w,h)
  }
  for(let i=0;i<w*h/2600;i++){g.fillStyle=i%5?'rgba(214,228,255,'+(.2+.5*r())+')':'rgba(255,220,150,.9)';g.beginPath();g.arc(x+r()*w,y+r()*h,.7+1.5*r()*r(),0,tau);g.fill()}
}
const CLOUD=['#c9cfcd','#5f7f9c','#d9a84a'],DIM=['#48689a','#1d376e','#b98a3c']
const ceiling=mobile=>sheetOf(1024,2560,mobile,(g,r)=>{
  night(g,r,0,0,1024,2048)
  // Eight figures in the stars. They are nobody's real sky.
  const figures=[[[180,300],[300,190],[330,360],[470,420]],[[560,180],[700,260],[840,200],[880,380]],[[210,680],[360,610],[450,760],[330,900]],[[620,560],[760,640],[700,800],[860,880]],[[160,1120],[290,1050],[420,1160],[540,1080]],[[640,1130],[800,1080],[900,1220],[780,1340]],[[230,1420],[380,1500],[320,1660],[480,1720]],[[600,1480],[720,1590],[860,1540],[820,1730]]]
  g.strokeStyle='#e3b458';g.fillStyle='#f3cc78'
  for(const f of figures){g.lineWidth=3.4;g.beginPath();f.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();f.forEach(([x,y],i)=>{g.beginPath();g.arc(x,y,i%2?8:12,0,tau);g.fill()})}
  for(const [x,y,s,d] of [[150,1990,1.25,1],[860,2000,1.3,-1],[500,2030,.8,1]])cloud(g,x,y,s,d,r,CLOUD)
  g.save();g.translate(1024,0);g.rotate(PI);for(const [x,y,s,d] of [[170,-30,1.1,1],[850,-20,1.2,-1]])cloud(g,x,y,s,d,r,CLOUD);g.restore()
  for(const [x,e] of [[-16,1],[1040,-1]])for(const y of [420,980,1540]){g.save();g.translate(x,y);g.rotate(e*PI/2);cloud(g,0,-24,.78,e,r,CLOUD);g.restore()}
  // The panel over the side aisles.
  night(g,r,0,2048,1024,512)
  g.save();g.beginPath();g.rect(0,2048,1024,512);g.clip()
  for(const [x,y,s,d] of [[260,2420,1.2,1],[760,2330,1.35,-1],[520,2560,1.1,1]])cloud(g,x,y,s,d,r,DIM)
  g.strokeStyle='#c4923f';g.lineWidth=16;g.strokeRect(14,2062,996,484);g.lineWidth=4;g.strokeRect(40,2088,944,432)
  g.restore()
})
const mural=mobile=>sheetOf(2048,1120,mobile,(g,r)=>{
  night(g,r,0,0,2048,1120)
  for(const [x,y,s,d] of [[250,330,1.15,1],[1800,330,1.15,-1],[520,170,.8,-1],[1530,170,.8,1]])cloud(g,x,y,s,d,r,DIM)
  for(const [x,y,s,d] of [[330,760,1.6,1],[1720,760,1.6,-1]])cloud(g,x,y,s,d,r,['#7f9fb0','#2c5480','#d0a048'])
  // The sea stands up behind the throne.
  for(const [row,a,b] of [[0,'#4f9b98','#1f5a6c'],[1,'#3b8688','#174a60'],[2,'#2c7078','#123c54']])for(let i=-1;i<13;i++){
    const x=i*180+row*88,y=880+row*92-(abs(x-1024)>500?40:0),d=x<1024?1:-1,f=g.createLinearGradient(0,y-120,0,1120);f.addColorStop(0,a);f.addColorStop(1,b);g.fillStyle=f
    g.beginPath();g.arc(x,y+30,124,PI,tau);g.lineTo(x+124,1120);g.lineTo(x-124,1120);g.fill()
    g.lineWidth=5;g.strokeStyle='#cfe0d2';g.beginPath();g.arc(x,y+30,122,PI,tau);g.stroke()
    g.lineWidth=3;g.strokeStyle='rgba(190,222,208,.62)';for(let k=1;k<5;k++){g.beginPath();g.arc(x,y+30,122-k*19,PI,tau);g.stroke()}
    if((i+row)%3===0){g.lineWidth=5;g.strokeStyle='#dba94c';wave(g,x,y-66,42,d,{lines:2,turns:7})}
  }
})
// What is carved into the floor. Red: lines, green: bands of grey stone, blue: slabs.
const PX=44
const plan=mobile=>sheetOf(28*PX,45.6*PX,mobile,(g,r)=>{
  const w=28*PX,h=45.6*PX,X=x=>(x+14)*PX,Z=z=>(z-BACK)*PX
  g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter'
  for(let i=0;i<9;i++)for(let j=0;j<15;j++){g.fillStyle='rgb(0,0,'+round(40+170*r())+')';g.fillRect(i*w/9,j*h/15,w/9,h/15)}
  g.strokeStyle='rgb(70,0,0)';g.lineWidth=1.6;for(let i=1;i<9;i++){g.beginPath();g.moveTo(i*w/9,0);g.lineTo(i*w/9,h);g.stroke()}for(let j=1;j<15;j++){g.beginPath();g.moveTo(0,j*h/15);g.lineTo(w,j*h/15);g.stroke()}
  for(const s of [-1,1]){
    g.fillStyle='rgb(0,255,0)';g.fillRect(X(s*4.3)-.62*PX,0,1.24*PX,h)
    g.strokeStyle='rgb(255,0,0)';g.lineWidth=3.4;for(const o of [-.62,-.48,.48,.62]){g.beginPath();g.moveTo(X(s*4.3+o),0);g.lineTo(X(s*4.3+o),h);g.stroke()}
    g.lineWidth=2.6;for(let z=-23;z<21.6;z+=1.55){g.save();g.beginPath();g.rect(X(s*4.3)-.46*PX,0,.92*PX,h);g.clip();g.translate(X(s*4.3),Z(z));g.rotate(s*PI/2);wave(g,0,s*-4,.4*PX,s,{lines:4,tail:2.6,gap:.24});g.restore()}
    g.fillStyle='rgb(0,120,0)';g.fillRect(X(s*10)-(s<0?9:0)*PX,0,9*PX,h);g.lineWidth=3;g.beginPath();g.moveTo(X(s*10),0);g.lineTo(X(s*10),h);g.stroke()
  }
  g.strokeStyle='rgb(215,0,0)';g.lineWidth=3.2
  for(const [x,z,q,d,t] of [[-1.7,10.6,1.25,1,.2],[1.9,13.6,1.1,-1,.1],[2.2,-7.2,.9,-1,-.2],[-2,-6.2,1,1,.2],[-.2,17.6,1.1,1,0],[-6.8,4,.7,1,.4],[6.8,4,.7,-1,.4],[-6.8,-12,.7,1,.4],[6.8,-12,.7,-1,.4],[-6.8,12,.7,1,.4],[6.8,12,.7,-1,.4]])wave(g,X(x),Z(z),q*PX,d,{lines:5,tilt:t})
  // The wheel of the tides in the middle.
  const mx=X(0),mz=Z(1.6);g.save();g.globalCompositeOperation='source-over';g.fillStyle='rgb(0,70,150)';g.beginPath();g.arc(mx,mz,3.5*PX,0,tau);g.fill();g.globalCompositeOperation='lighter'
  g.strokeStyle='rgb(255,0,0)';for(const [q,l] of [[3.5,5],[3.3,2.5],[2.5,3.4],[2.36,2],[1.15,3.4],[.3,3]]){g.lineWidth=l;g.beginPath();g.arc(mx,mz,q*PX,0,tau);g.stroke()}
  g.lineWidth=2.8;for(let i=0;i<16;i++){g.save();g.translate(mx,mz);g.rotate(i*tau/16);wave(g,2.9*PX,0,.27*PX,1,{lines:3,tail:2,gap:.22});g.restore()}
  for(let i=0;i<6;i++){g.save();g.translate(mx,mz);g.rotate(i*tau/6);wave(g,1.75*PX,0,.44*PX,1,{lines:4,tail:2.2,gap:.2});g.restore()}
  g.restore()
},false)

/* Stones */

function build(world){
  const {mobile}=world,fine=!mobile,r=random(9157),n=(a,b)=>fine?a:b
  const k={fine,stone:form(),wood:form(),gold:form(),shell:form(),reef:form(),silk:form(),sky:form(),wall:form(),pearls:[],lamps:[],pearl(x,y,z,q){k.pearls.push([x,y,z,q,1])}}
  const {stone,wood,gold,shell,reef,silk,sky,wall}=k,solid=(x,z,q,h=Infinity)=>world.block(x,z,q,h),sides=n(28,12)

  // Coral that branches and branches again.
  function coral(x,y,z,size,tone,{lean=vec(0,1,0),depth=size>1.25?n(3,2):2,spread=.75,flat=0}={}){
    const grow=(at,go,l,q,d)=>{
      const end=at.clone().addScaledVector(go,l),mid=at.clone().lerp(end,.5).add(vec((r()-.5)*l*.22,0,(r()-.5)*l*.22))
      reef.tube(fine&&d?[at,mid,end]:[at,end],t=>q*(1-.3*t),d>1?n(6,4):n(4,3),()=>tone)
      if(!d)return
      const count=2+(r()<.45)
      for(let i=0;i<count;i++){
        const a=r()*tau,b=go.clone().multiplyScalar(.9).add(vec(cos(a)*spread,.18+.3*r(),sin(a)*spread*(1-flat))).normalize()
        grow(at.clone().lerp(end,i?.6+.35*r():1),b,l*(.6+.25*r()),q*.72,d-1)
      }
    }
    for(let i=0;i<n(3,2);i++){const a=r()*tau;grow(vec(x,y,z),lean.clone().add(vec(cos(a)*.3,0,sin(a)*.3)).normalize(),size*(.34+.1*r()),size*.075,depth)}
  }
  const mound=(x,y,z,q,h,tone,m=n(10,6))=>reef.sheet(n(4,2),m,(u,v)=>{const a=-v*tau,g=q*cos(u*PI/2)*(1+.14*sin(a*3+x*5));return [x+cos(a)*g,y+h*sin(u*PI/2),z+sin(a)*g,tone]})
  const tuft=(x,y,z,q,tone)=>{for(let i=0;i<n(9,5);i++){const a=i*2.4,e=.35+.5*(i%3)/2;reef.tube([vec(x,y,z),vec(x+cos(a)*q*e,y+q*(1.1-.4*e),z+sin(a)*q*e)],t=>q*.12*(1-.75*t),n(4,3),()=>tone)}}

  // The floor and what stands under the walls.
  stone.sheet(1,1,(u,v)=>[(v*2-1)*W*1.02,Y,FRONT-(FRONT-BACK)*u,1])
  k.floor=form();k.floor.sheet(1,1,(u,v)=>[(v*2-1)*W,Y+.012,FRONT+(BACK-FRONT)*u,1,v,u]);stone.idx.length=0

  // Pillars, each in a bed of its own.
  const R=.86,shaft=h=>R*(h<3?1.03-.012*(h-.5):h<7?1-.015*(h-3):.94-.0165*(h-7))
  function pillar(x,z,i){
    const s=sign(x),turn=s>0?PI:0,base=Y+.5
    const kerb=(q,h0,h1,tone)=>stone.sheet(1,8,(u,v)=>{const a=-(v+.0625)*tau;return [x+cos(a)*q*1.08,Y+(u?h1:h0),z+sin(a)*q*1.08,tone]})
    kerb(1.95,0,.24,.86);kerb(1.72,.1,.24,.7)
    stone.sheet(1,8,(u,v)=>{const a=-(v+.0625)*tau,q=(u?1.72:1.95)*1.08;return [x+cos(a)*q,Y+.24,z+sin(a)*q,1.08]})
    reef.sheet(2,n(20,10),(u,v)=>{const a=-v*tau,q=1.8*(1-u*.55);return [x+cos(a)*q,Y+.1+.2*u+.09*noise(cos(a)*3+x,sin(a)*3+z),z+sin(a)*q,[0x3f5a4a,0x54705a,0x3a4f55][round(u*2)]]})
    turned(stone,x,Y,z,[[.1,1.22,.72],[.5,1.16,.9],[.56,1.05,1]],sides)
    turned(gold,x,base,z,[[0,1.04,GOLD],[.1,1.12,GOLD],[.22,1.12,GOLD],[.27,1.02,0xb07a24],[.42,1.02,0xb07a24],[.47,1.1,GOLD],[.6,1.08,GOLD],[.66,.95,GOLD]],sides)
    turned(wood,x,base,z,[[.5,R*1.03,CORAL],[3,R,CORAL],[7,R*.94,0xc53a2a],[TOP-base,R*.88,RED]],sides)
    turned(gold,x,TOP-1.55,z,[[0,R*.96,GOLD],[.1,R*1.05,GOLD],[.2,R*.98,0xb07a24],[.55,R*.98,0xb07a24],[.62,R*1.08,GOLD],[.8,R*1.16,GOLD],[1.1,R*1.3,GOLD],[1.2,R*1.3,GOLD]],sides)
    // Waves of grey-green stone break against the foot.
    turned(stone,x,base,z,[[.62,1.0,0x9cc8bb],[.9,.99,0xb4d6c9],[1.15,.93,0xd6e8dc]],sides)
    for(let j=0;j<n(6,5);j++){
      const a=j*tau/n(6,5)+i,out=vec(-sin(a),0,cos(a)),c=vec(x+cos(a)*.98,base+.72,z+sin(a)*.98),q=.24+.1*(j%3)
      curl(stone,c,out,q*1.5,.13,n(15,8),n(7,4),j%2?0xe4efe2:0xa9d0c2,1.05)
      if(fine)curl(stone,c.clone().add(vec(-out.x*.3,-.02,-out.z*.3)),out,q,.09,11,5,0xd6e6da,.95)
    }
    // Two gold bands climb it and let go in a curl.
    const band=(y0,y1,a0,sweep,w,m)=>{
      const at=(t,off,o)=>{const a=a0+sweep*t,q=shaft(y0+(y1-y0)*t+off)+o;return [x+cos(a)*q,base+y0+(y1-y0)*t+off,z+sin(a)*q]}
      gold.sheet(m,4,(t,v)=>{const g=w*sin(PI*min(1,max(.04,t*.96+.03)))**.6,c=[-1,-.7,0,.7,1][round(v*4)];return [...at(t,c*g,[-.02,.1,.14,.1,-.02][round(v*4)]),c?GOLD:0xf0c468]})
      const e=at(1,0,.1),a=a0+sweep,go=vec(-sin(a)*sign(sweep),0,cos(a)*sign(sweep));curl(gold,vec(...e),go,w*1.35,w*.52,n(13,7),n(6,4),GOLD,1.1)
    }
    band(.9,4.2,turn+.6+i,s*3.6,.25,n(34,14));band(5.6,8.6,turn+2.4+i*1.7,-s*3,.17,n(28,10))
    // Living coral follows, its arms free of the shaft.
    for(let j=0;j<n(4,3);j++){
      const a=turn+(j-1.5)*1.45+.4*i,climb=1.5+1.1*r(),bend=(r()-.5)*1.4,dark=j%2?0xc93a2f:0xe05a44
      const at=t=>{const b=a+bend*t,q=R*1.02+.06+.16*t;return vec(x+cos(b)*q,base+.75+climb*t,z+sin(b)*q)}
      reef.tube(path(n(7,4),at),t=>.17*(1-.45*t),n(7,4),()=>dark)
      for(let e=1;e<n(5,3);e++){const p=at(e/n(5,3)),b=a+bend*e/5,o=vec(cos(b)*.8+sin(b)*(e%2?.6:-.6),.75,sin(b)*.8-cos(b)*(e%2?.6:-.6)).normalize(),l=.34+.3*r(),q=p.clone().addScaledVector(o,l),f=q.clone().add(vec(o.x*.08,l*.8,o.z*.08));reef.tube(path(n(5,2),t=>p.clone().lerp(q,min(1,t*1.5)).lerp(q.clone().lerp(f,t),t*t)),t=>.115*sqrt(max(.06,1-t**5*.94))*(1-.25*t),n(7,4),()=>dark);if(fine&&e%2)reef.tube([q,q.clone().add(vec(o.z*.22,.26,-o.x*.22))],t=>.075*(1-.3*t),5,()=>dark)}
    }
    // The garden in the bed.
    for(let j=0;j<n(5,2);j++){const a=j*tau/n(5,2)+i*1.3+.5;coral(x+cos(a)*1.45,Y+.22,z+sin(a)*1.4,(.75+.75*r())*(j%2?1:.75),REEF[(j+i)%6])}
    for(let j=0;j<n(9,4);j++){const a=j*2.4+i,q=1.3+.35*r();j%3===2?tuft(x+cos(a)*q,Y+.24,z+sin(a)*q,.22+.16*r(),[0xef7f86,0xf2b45a,0xb98ad0][j%4%3]):mound(x+cos(a)*q,Y+.2,z+sin(a)*q,.16+.16*r(),.13+.13*r(),[0x5f8a5e,0x8a6fa6,0x4f8f8a,0xd79a78][(j+i)%4])}
    const c=turn+(i%2?.7:-.7);clam(k,x+cos(c)*1.6,Y+.26,z+sin(c)*1.5,.34+.1*(i%3),PI/2-c,1.05)
    solid(x,z,.95);for(let j=0;j<8;j++){const a=j*tau/8;solid(x+cos(a)*1.35,z+sin(a)*1.35,.42,.55)}
    // Brackets under the beams.
    for(const [ax,az] of [[1,0],[-1,0],[0,1],[0,-1]])for(let j=0;j<n(3,2);j++){
      const l=.9+.62*j;box(wood,x+ax*l*.62,TOP-.42+j*.34-.3,z+az*l*.62,ax?l*1.25:.4,.3,az?l*1.25:.4,j%2?TEAL:RED,{under:true})
      if(fine)curl(gold,vec(x+ax*l*1.22,TOP-.72+j*.34,z+az*l*1.22),vec(-ax,0,-az),.12,.055,9,5)
    }
  }
  ROWS.forEach((z,i)=>{pillar(-A,z,i);pillar(A,z,i+.5)})

  // Beams. Two run the length of the hall, the others cross it.
  const beam=(x,y,z,l,across,big=1)=>{
    const t=across?0:PI/2
    box(wood,x,y+.42*big,z,l,.84*big,.72*big,RED,{turn:t,under:true});box(wood,x,y+.42*big,z,l*.998,.42*big,.78*big,TEAL,{turn:t})
    for(const v of [.12,.72])box(gold,x,y+v*big,z,l*.999,.07,.84*big,GOLD,{turn:t,under:true})
  }
  const mid=(FRONT+BACK)/2,long=FRONT-BACK
  for(const s of [-1,1]){
    beam(s*A,TOP,mid,long,false,1.25);beam(s*(W-.05),Y+7.9,mid,long,false,.8);beam(s*(W-.05),TOP+.1,mid,long,false,1.1)
    for(const z of [...ROWS,FRONT-.3,BACK+.5])beam(s*(A+W)/2,TOP-.1,z,W-A,true,.85)
    // The painted boards over the openings, then the ceiling of the aisle.
    wall.sheet(1,1,(u,v)=>[s*(W-.02),Y+8.5+(TOP-Y-8.4)*u,BACK+long*v,.95,.02+.28*v,.52+.42*u])
    for(let i=0;i<6;i++){const a=[FRONT,...ROWS,BACK],z0=a[i],z1=a[i+1];sky.sheet(1,1,(u,v)=>[s*(A+(W-A)*u),TOP+.86,z0+(z1-z0)*v,.95,u,.01+.18*v])}
  }
  for(const z of [16,-8])beam(0,TOP,z,A*2,true,1.25)
  // The end bays lie lower, the great panel between them goes up into the night.
  for(const [z0,z1] of [[FRONT,16],[-8,-16],[-16,BACK]])sky.sheet(1,1,(u,v)=>[-A+A*2*u,TOP+1.1,z0+(z1-z0)*v,.95,u,.01+.18*v])
  beam(0,TOP+.1,-16,A*2,true,.8)
  const cx=5.9,z0=14.2,z1=-6.2,rim=TOP+1.05
  sky.sheet(1,1,(u,v)=>[-cx+cx*2*u,SKY,z0+(z1-z0)*v,1.1,u,1-.8*v])
  const inner=[[-cx,z0],[cx,z0],[cx,z1],[-cx,z1],[-cx,z0]],outer=[[-A,16],[A,16],[A,-8],[-A,-8],[-A,16]]
  for(let i=0;i<4;i++){
    // A sloping frame with a gold lip above and below.
    wood.sheet(4,n(12,4),(u,v)=>{const e=round(u*4)/4,p=[0,1].map(j=>(outer[i][j]+(outer[i+1][j]-outer[i][j])*v)*(1-e)+(inner[i][j]+(inner[i+1][j]-inner[i][j])*v)*e);return [p[0],rim+(SKY-.1-rim)*e**.7,p[1],round(u*4)%2?DEEP:TEAL]})
    for(const [q,y,w] of [[inner,SKY-.12,.2],[inner,SKY-1.1,.11],[outer,rim+.12,.17]]){
      const g=q===inner&&w<.2?.35:0,at=p=>vec(p[0]+sign(p[0])*g,y,p[1]+(p[1]>0?g:-g));gold.tube([at(q[i]),at(q[i+1])],()=>w,4,()=>GOLD)
    }
  }

  // The open sides: posts, a pierced screen above, a railing below.
  k.lattice=form()
  for(const s of [-1,1]){
    const x=s*(W-.05)
    for(const z of POSTS){
      // Wide enough that the lens behind her stays out of the post.
      solid(x,z,1.25);turned(stone,x,Y,z,[[0,.86,.8],[.5,.86,.95],[.55,.72,1],[.95,.66,.9]],n(16,8));turned(gold,x,Y,z,[[.95,.62,GOLD],[1.05,.68,GOLD],[1.6,.62,GOLD],[1.7,.52,GOLD]],n(16,8))
      turned(wood,x,Y,z,[[1.6,.5,CORAL],[7.9,.46,RED]],n(16,8))
      box(gold,x-s*.45,Y+7.7,z,.16,.7,.9,GOLD,{under:true})
    }
    const ends=[FRONT,...POSTS,BACK]
    for(let i=1;i<ends.length;i++){
      const a=ends[i-1]-(i>1?.55:0),b=ends[i]+(i<ends.length-1?.55:0),l=a-b;if(l<.6)continue
      k.lattice.sheet(1,1,(u,v)=>[x,Y+6.65+1.25*u,b+l*v,1,v*l,u*1.25]);box(wood,x,Y+6.6,(a+b)/2,l,.16,.2,RED,{turn:PI/2,under:true})
      const m=max(1,round(l/n(1.75,3.4)))
      box(stone,x,Y+.95,(a+b)/2,l,.16,.34,1.06,{turn:PI/2,under:true});box(stone,x,Y+.42,(a+b)/2,l,.62,.16,.84,{turn:PI/2});box(stone,x,Y+.07,(a+b)/2,l,.14,.44,.95,{turn:PI/2})
      for(let j=1;j<m;j++){const z=b+l*j/m;box(stone,x,Y+.6,z,.3,1.2,.3,1);turned(stone,x,Y+1.2,z,n(1,0)?[[0,.1,.8],[.08,.18],[.24,.2,1.1],[.42,.1,1.1],[.48,0,1.1]]:[[0,.12],[.2,.2,1.1],[.45,0,1.1]],n(8,5))}
    }
    for(let z=BACK;z<FRONT+.3;z+=.7)solid(s*(W+.35),z,.45)
    // Coral and shells along the railing.
    for(let j=0;j<n(11,5);j++){const z=-21+j*40/n(11,5)+r()*2;coral(s*(W-.75),Y,z,.8+.8*r(),REEF[(j*5+(s>0?2:0))%6]);mound(s*(W-.6),Y,z+.7,.34,.24,j%2?0x4f8f8a:0x8a6fa6)}
  }

  // The wall behind the throne with its round window.
  const w0=BACK+.02,H=TOP+1.1-Y,around=n(64,32)
  wall.sheet(2,around,(u,v)=>{
    const a=v*tau+PI/4,c=cos(a),q=sin(a),up=TOP+1.1-WINDOW.y,down=WINDOW.y-Y,m=min(W/max(.001,abs(c)),(q>0?up:down)/max(.001,abs(q))),g=WINDOW.r+(m-WINDOW.r)*[0,.3,1][round(u*2)]
    const x=c*g,y=WINDOW.y+q*g;return [x,y,w0,.95,(x+W)/(W*2),(y-Y)/H]
  })
  for(const sx of [-1,1])for(const sy of [0,1]){const top=sy?TOP+1.1:Y,c=[[sx*W,top],[sx*W*.55,top],[sx*W,top+(sy?-3:3)]].map(([x,y])=>wall.add(x,y,w0-.02,.95,(x+W)/(W*2),(y-Y)/H));wall.idx.push(...c)}
  const ring=(q,z,thick,b,tone,m=n(72,32))=>b.tube(path(m,t=>vec(cos(t*tau)*q,WINDOW.y+sin(t*tau)*q,z)),()=>thick,n(7,4),()=>tone,undefined,false)
  stone.sheet(1,n(72,32),(u,v)=>{const a=v*tau,q=WINDOW.r+(u?.95:.05);return [cos(a)*q,WINDOW.y+sin(a)*q,w0+.3,0x5f9a96]})
  stone.sheet(1,n(72,32),(u,v)=>{const a=v*tau;return [cos(a)*WINDOW.r,WINDOW.y+sin(a)*WINDOW.r,w0+.5-1.1*u,0x487f80]})
  ring(WINDOW.r,w0+.36,.16,gold,GOLD);ring(WINDOW.r+.98,w0+.3,.17,gold,GOLD);ring(WINDOW.r+.5,w0+.33,.045,gold,GOLD)
  for(let i=0;i<n(24,12);i++){const a=i*tau/n(24,12),q=WINDOW.r+.5;if(i%6===0)turnedAcross(gold,vec(cos(a)*q,WINDOW.y+sin(a)*q,w0+.3),vec(cos(a)*q,WINDOW.y+sin(a)*q,w0+.55),.42);else if(fine)curl(gold,vec(cos(a)*q,WINDOW.y+sin(a)*q-.2,w0+.36),vec(i%2?1:-1,0,0),.2,.06,10,4)}
  for(let x=-W;x<=W;x+=.7)solid(x,BACK-.1,.45)

  // The way out: two red doors with gold studs, and light under them.
  wood.sheet(1,1,(u,v)=>[-W-.4+(W*2+.8)*v,Y-.1+(TOP+1.6-Y)*u,FRONT,DEEP])
  wall.sheet(1,1,(u,v)=>[W-W*2*v,Y+8.5+(TOP+1.2-Y-8.5)*u,FRONT-.06,.95,v,.62+.36*u]);box(gold,0,Y+8.45,FRONT-.12,W*2,.12,.2,GOLD,{under:true});box(wood,0,Y+8.2,FRONT-.12,W*2,.4,.24,RED,{under:true})
  for(const s of [-1,1]){
    box(wood,s*1.62,Y+3.2,FRONT-.16,3.1,6.4,.24,RED);box(gold,s*3.3,Y+3.35,FRONT-.2,.3,6.7,.5,GOLD);box(gold,s*.08,Y+3.2,FRONT-.3,.09,6.4,.1,0xffe0a0)
    for(let i=0;i<4;i++)for(let j=0;j<n(6,5);j++)turnedAcross(gold,vec(s*(.62+i*.66),Y+.8+j*(5/n(5,4)),FRONT-.26),vec(s*(.62+i*.66),Y+.8+j*(5/n(5,4)),FRONT-.4),.13)
    gold.tube(path(n(16,8),t=>vec(s*.6+cos(t*tau)*.24,Y+2.75+sin(t*tau)*.24,FRONT-.44)),()=>.05,5,()=>GOLD,undefined,false)
    for(let i=0;i<3;i++){const x=s*(5.2+i*3.2);box(wood,x,Y+4.2,FRONT-.1,2.5,7,.16,TEAL);for(const e of [-1,1])box(gold,x+e*1.28,Y+4.2,FRONT-.14,.1,7.1,.22,GOLD);for(const v of [.7,7.7])box(gold,x,Y+v,FRONT-.14,2.6,.1,.22,GOLD);wave3(x,Y+3.4,s)}
  }
  function wave3(x,y,s){for(const [dx,dy,q] of [[0,0,.62],[-.55,1.5,.42],[.45,2.7,.34]])curl(gold,vec(x+s*dx,y+dy-q,FRONT-.24),vec(s,0,0),q,.09,n(18,9),n(5,4),0xc79038,1.35)}
  box(gold,0,Y+6.75,FRONT-.2,7,.4,.5,GOLD,{under:true})
  for(let x=-W;x<=W;x+=.7)solid(x,FRONT+.35,.45)

  // The dais with its stairs.
  const d=D.half,deep=D.from-BACK
  box(stone,0,Y+D.up/2,(D.from+BACK)/2,d*2,D.up,deep,1);box(stone,0,Y+D.up-.08,(D.from+BACK)/2,d*2+.3,.18,deep+.15,1.1,{under:true});box(stone,0,Y+.1,(D.from+BACK)/2,d*2+.3,.2,deep+.15,.95)
  for(let i=0;i<6;i++){const h=D.up*(i+1)/6-.03,run=(D.foot-D.from)/6;box(stone,0,Y+h/2,D.foot-(i+.5)*run,D.stairs*2,h,run,.98+.12*(i%2))}
  for(const s of [-1,1]){
    stone.sheet(1,3,(u,v)=>[s*(D.stairs+[-.05,-.05,.42,.42][round(v*3)]),[Y,Y+.3+D.up*u,Y+.3+D.up*u,Y][round(v*3)],D.foot+.35+(D.from-D.foot-.35)*u,1.05])
    const post=(x,z,y=SEAT,q=1)=>{box(stone,x,y+.42*q,z,.5*q,.84*q,.5*q,1.02);turned(gold,x,y+.84*q,z,[[0,.27*q,GOLD],[.08*q,.3*q,GOLD],[.14*q,.16*q,GOLD],[.3*q,.24*q,GOLD],[.46*q,.17*q,GOLD],[.54*q,.07*q,GOLD],[.72*q,.0,GOLD]],n(12,7))}
    post(s*(D.stairs+.25),D.from+.12);post(s*(D.stairs+.25),D.foot+.35,Y,.85);post(s*(d-.35),D.from-.3);post(s*(d-.35),-17)
    box(stone,s*(D.stairs+d-.1)/2,SEAT+.5,D.from-.2,d-D.stairs-.6,.12,.2,1.08,{under:true})
    for(let j=0;j<n(4,2);j++)box(stone,s*(D.stairs+.9+j*n(.62,1.3)),SEAT+.24,D.from-.2,.14,.5,.14,.95)
    for(let x=D.stairs+.3;x<=d+.2;x+=.6)solid(s*x,D.from-.05,.32,.6)
    for(let z=D.from;z>BACK;z-=.7)solid(s*(d-.1),z,.32,.3)
    solid(s*(D.stairs+.2),D.foot+.2,.3,.9);for(const e of [.35,.7])solid(s*(D.stairs+.35),D.foot-(D.foot-D.from)*e,.24,.4)
    // A little reef on both sides of the throne.
    for(let j=0;j<n(6,3);j++)coral(s*(4.1+1.6*r()),SEAT,-14.6-j*n(1.3,2.6),1+1.1*r(),REEF[(j+(s>0?1:3))%6])
    for(let j=0;j<n(7,3);j++)mound(s*(3.9+1.9*r()),SEAT-.02,-14.3-j*1.15,.36+.3*r(),.26+.2*r(),[0x5f8a5e,0x8a6fa6,0x4f8f8a,0xe39a80][j%4])
    for(let j=0;j<n(5,2);j++)coral(s*(d+.7+.4*r()),Y,D.from-.3-j*n(1.4,2.8),.8+.7*r(),REEF[(j*2+1)%6])
    for(const z of [-15,-17.4,-19.8])solid(s*5,z,.8,.6)
  }

  // The throne: a giant shell, open toward the hall.
  const L=4.15,hz=S.z-1.5,hy=SEAT+1.05,m=n(15,7),around2=n(132,54),flutes=11
  turned(gold,0,SEAT,S.z+.55,[[0,3.3,GOLD],[.14,3.35,GOLD],[.18,3.0,0xb07a24],[.55,2.9,0xb07a24],[.6,3.15,GOLD],[.78,3.2,GOLD],[.86,2.6,GOLD]],n(64,28))
  for(let i=0;i<n(18,9);i++){const a=i*tau/n(18,9);curl(gold,vec(cos(a)*3.02,SEAT+.16,S.z+.55+sin(a)*3.02),vec(-sin(a),0,cos(a)),.17,.06,n(11,6),n(5,3))}
  const flesh=[new T.Color(0xfff0dc),new T.Color(0xfbe3d8),new T.Color(0xf8d0c8),new T.Color(0xfff6ec)],mix=new T.Color()
  for(const upper of [0,1])for(const inside of [0,1])shell.sheet(m,around2,(u,v)=>{
    const c=v*2-1,a=c*1.36*(1-.04*upper),rib=cos(c*PI*flutes),e=1+.045*rib*u**3-.07*c*c
    const q=L*u*e*(upper?1:1.03),bowl=.27*L*sin(min(1,u*.98+.02)*PI*.9)*(1-.45*c*c)+.03*L*rib*u*(1-.4*u)+(inside?0:.09*sin(u*PI))
    let x=sin(a)*q*(upper?1.0:1.12),z=cos(a)*q*(upper?1:.98),y=upper?-bowl:-bowl*.62+.16*L*u**5+.02*L*rib*u**4
    if(upper){const t=1.36,h=-y;y=z*sin(t)-h*cos(t)*-1;z=z*cos(t)-h*sin(t)}
    mix.copy(flesh[0]).lerp(flesh[1],min(1,u*1.6)).lerp(flesh[2],max(0,u-.55)*1.7*(rib<0?1:.35)).lerp(flesh[3],u>.93?.9:0);if(!inside)mix.lerp(new T.Color(0xb98fa6),.45)
    return [x,hy+y,hz+z,mix.getHex()]
  })
  // Its seat: silk, a warm pearl and two small gold dragons that guard it.
  turned(shell,0,hy-.62,S.z+.75,[[0,1.7,0xdff0e6],[.2,1.75,0xe9f5ec],[.32,1.5,0xf6fbf4],[.36,0,0xf6fbf4]],n(36,18))
  k.pearl(0,hy+.42,S.z+.55,.72)
  for(const s of [-1,1]){
    gold.tube(path(n(26,12),t=>vec(s*(1.75-.8*t+.18*sin(t*9)),hy-.2+.32*sin(t*PI)+.2*t,S.z+1.2-.2*cos(t*7)-.3*t)),t=>.1+.13*sin(min(1,t*1.15)*PI)**.7,n(9,5),()=>GOLD)
    turned(gold,s*.98,hy+.0,S.z+.95,[[0,.16,GOLD],[.14,.24,GOLD],[.34,.18,GOLD],[.42,0,GOLD]],n(9,5));curl(gold,vec(s*1.75,hy-.2,S.z+1.35),vec(s,0,0),.2,.09,n(14,7),n(6,4))
    for(const e of [-.09,.09])gold.tube([vec(s*1+e,hy+.34,S.z+.9),vec(s*1.12+e*1.8,hy+.62,S.z+.75)],t=>.05*(1-.8*t),4,()=>GOLD)
  }
  // A crest of gold fire on the rim.
  const crest=vec(0,hy+L*1.0*sin(1.36)-.12,hz+L*cos(1.36)-.12)
  for(const s of [-1,1]){
    gold.tube(path(n(22,10),t=>vec(s*(.1+1.75*t),crest.y-.05-.22*t*t+.1*sin(t*9),crest.z)),t=>.17*(1-.6*t),n(7,4),()=>GOLD)
    for(const [u,q] of [[.32,.36],[.92,.28],[1.45,.21]])curl(gold,vec(s*u,crest.y+.0-.07*u*u,crest.z+.04),vec(s,0,0),q,q*.34,n(16,8),n(7,4),GOLD,1.2)
  }
  gold.tube(path(n(14,7),t=>vec(.16*sin(t*5),crest.y+1.05*t,crest.z)),t=>.26*sin(PI*(.22+.78*t))**.8+.01,n(9,5),()=>GOLD)
  for(const [x,z,q] of [[0,-19.2,1.9],[-1.9,-18.4,1.7],[1.9,-18.4,1.7],[0,S.z+.55,3.28],[-3,-17.6,1.1],[3,-17.6,1.1]])solid(x,z,q)

  // The great pearl, held by silk.
  k.pearl(0,P.y,P.z,P.r)
  const ribbon=(a,b,sag,w,tone,m=n(26,10),twist=.6)=>silk.sheet(m,2,(t,v)=>{const p=a.clone().lerp(b,t),e=v*2-1,g=w*(1-.35*sin(t*PI));return [p.x+e*g*.25*sin(t*PI*2),p.y-sag*4*t*(1-t)+e*g*cos(twist*sin(t*PI*2)),p.z+e*g*.7*sin(t*PI*1.5),tone,.5*sin(t*PI),t]})
  for(const s of [-1,1]){
    ribbon(vec(s*1.15,P.y+.35,P.z),vec(s*(A-.8),TOP-.3,-8),.9,.24,0x5fb5a9);ribbon(vec(s*1.2,P.y-.2,P.z),vec(s*(A-.8),TOP-1.6,-8),.75,.2,0x86cdbf)
    ribbon(vec(s*1.1,P.y+.2,P.z+.3),vec(s*(A-.8),TOP-.4,0),1.3,.2,0x79c3b6)
    ribbon(vec(s*(A-.7),Y+4.4,-16),vec(s*4.1,SEAT+1.9,-17.2),1.1,.26,0xb7ddd2);ribbon(vec(s*(A-.7),Y+3.6,-15.6),vec(s*4.5,SEAT+.8,-15.8),.5,.2,0x8fcfc4)
    // Banners in the openings move with the current.
    ;[[16,5.6],[8,6.4],[0,5.4],[-8,6.2],[-16,5]].forEach(([z,l],i)=>{
      const white=(i+(s>0))%2,w=white?.72:.52,x=s*(W-1.15),zz=z+(i%2?1.4:-1.5)
      silk.sheet(n(22,9),n(4,2),(t,v)=>[x-s*.5*t*t+.09*sin(v*5+t*4),Y+7.9-l*t,zz+(v-.5)*w*2*(1-.25*t)+.7*t*t*(i%2?1:-1),t>.95?GOLD:white?0xe6ece4:0x55b0a2,t,v])
      box(gold,x,Y+7.95,zz,w*2+.3,.1,.1,GOLD,{turn:PI/2,under:true})
    })
  }

  // Strings of lanterns from pillar to pillar.
  const string=(a,b,sag,m,q=1)=>{
    const p=t=>a.clone().lerp(b,t).add(vec(0,-sag*4*t*(1-t),0));gold.tube(path(n(16,8),p),()=>.028,3,()=>0xb08440,undefined,false)
    for(let i=0;i<m;i++){const at=p((i+.75)/(m+.5));k.lamps.push([at.x,at.y-.04,at.z,q*(.92+.12*(i%2))])}
  }
  for(const s of [-1,1]){
    for(let i=1;i<ROWS.length;i++)string(vec(s*(A-.75),Y+9.2,ROWS[i-1]-.3),vec(s*(A-.75),Y+8.1,ROWS[i]+.3),1.15,n(6,5),1.05)
    for(const [x,z] of [[4.6,-8],[2.6,-8],[4.6,-16],[2.4,-16]])k.lamps.push([s*x,TOP-.15-(x<3?.0:.7),z,1.1]);if(fine)for(const z of [12,4,-4,-12])k.lamps.push([s*(W-1),Y+7.6,z,.9])
    k.lamps.push([s*4,Y+6.4,FRONT-.7,1.3])
  }
  return k
}

/* What moves outside and in between */

const seaSky=`
  vec3 sea(vec3 d,float t){
    float h=d.y,side=dot(normalize(d.xz+1e-4),normalize(vec2(-.9,-.42)));
    vec3 c=mix(vec3(.003,.045,.12),vec3(.012,.2,.4),smoothstep(-.35,.5,h));
    c=mix(c,vec3(.1,.5,.66),smoothstep(-.2,1.,side)*smoothstep(-.3,.45,h)*.85);
    c+=vec3(.2,.5,.52)*pow(max(0.,dot(d,normalize(vec3(-.72,.52,-.36)))),6.)*.7;
    return c;}`
function water(world,web){
  const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:world.clock,grit:{value:world.tex},web:{value:web}},
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 dir;uniform sampler2D grit,web;uniform float time;${seaSky}
      void main(){
        vec3 d=normalize(dir),c=sea(d,time);
        // The bright underside of the waves, far above.
        float h=max(.05,d.y);vec2 p=(cameraPosition.xz+(70.-cameraPosition.y)*d.xz/h)*.012,u=vec2(time*.004,-time*.006);
        float a=texture2D(web,p+.12*(texture2D(grit,p*.7+u).r-.5)+u).r,top=smoothstep(.12,.5,d.y);
        c+=vec3(.32,.68,.7)*(a*.7+.12)*top;
        // Two rows of reefs, one behind the other, lost in blue.
        float ang=atan(d.x,-d.z);
        for(int i=0;i<2;i++){
          float f=float(i),n=texture2D(grit,vec2(ang*(.12+.05*f)+f*.37,.31+f*.2)).r*.62+texture2D(grit,vec2(ang*.45+f*.2,.7)).r*.22+texture2D(grit,vec2(ang*1.7,.2+f*.3)).r*.05;
          float edge=(n-.42)*(.95-.3*f)-.03+.05*f;
          c=mix(c,mix(vec3(.012,.13,.22),vec3(.02,.24,.36),1.-f)*(.75+.5*n),smoothstep(edge+.012,edge-.012,d.y)*(.62+.2*f));
        }
        // Slow shafts of light.
        float ray=texture2D(grit,vec2(ang*1.4+d.y*.55+time*.002,time*.004)).r;c+=vec3(.07,.2,.23)*smoothstep(.5,.8,ray)*smoothstep(-.2,.35,d.y);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const m=new T.Mesh(new T.SphereGeometry(5,24,16),mat);m.name='Open water around the hall';m.frustumCulled=false;m.renderOrder=100;return m
}
// The one who circles the palace. Only its shape is ever seen.
function serpent(world,calm){
  const b=form(),fine=!world.mobile,N=fine?90:40,L=25,fat=t=>.12+1.05*sin(PI*min(1,max(0,t*.93+.05)))**.75*(1-.35*t)
  const line=path(N,t=>vec(-L*t,0,0))
  b.tube(line,(t,a)=>fat(t)*(1+.06*cos(a*6)),fine?12:7,(t,a)=>.6+.4*cos(a),t=>t)
  for(let i=3;i<N-1;i++){const t=i/N,x=-L*t,h=fat(t);b.idx.push(b.add(x+.18,h*.8,0,.5,t),b.add(x-.3,h*.8,0,.5,t),b.add(x-.42,h*1.55+.1,0,.3,t))}
  // Head: skull, long jaws, horns, a mane and whiskers.
  const part=(p,q,tone=.55,m=fine?7:4)=>b.tube(p.map(e=>vec(...e)),t=>q[min(q.length-1,round(t*(q.length-1)))],m,()=>tone,()=>0)
  part([[-.4,.1,0],[.5,.3,0],[1.3,.25,0],[2.5,.05,0],[3.1,.08,0]],[.75,1,.85,.45,.36],.62,fine?10:6);part([[.6,-.35,0],[1.6,-.62,0],[2.7,-.55,0]],[.5,.32,.12])
  for(const s of [-1,1]){
    part([[.5,.95,s*.4],[-.6,1.6,s*.65],[-1.7,1.75,s*.85],[-2.5,2.3,s*.9]],[.2,.17,.12,.02],.7);part([[-.9,1.65,s*.7],[-1.1,2.3,s*.8]],[.11,.02],.7)
    part([[2.9,.1,s*.3],[3.5,-.4,s*.9],[2.6,-1.5,s*1.4],[.9,-2,s*1.6]],[.09,.07,.05,.01],.7,3)
    for(let i=0;i<(fine?6:3);i++)part([[.1,.5-.3*i*.5,s*.6],[-1.2,.7-.35*i*.6,s*1],[-2.3-.2*(i%2),.9-.5*i*.6,s*1.05]],[.26,.2,.01],.45,4)
    for(const t of [.2,.62])b.tube([vec(-L*t,-.5,s*.6),vec(-L*t-.7,-1.5,s*1.2),vec(-L*t+.1,-2.1,s*1.4),vec(-L*t+.7,-2.3,s*1.4)],e=>.3-.2*e,5,()=>.5,()=>t)
  }
  for(let i=0;i<5;i++){const a=(i-2)*.36;b.idx.push(b.add(-L+.4,.1,0,.5,1),b.add(-L-.9*cos(a),.9*sin(a)-.18,.1,.45,1),b.add(-L-2.6*cos(a),2.6*sin(a),0,.3,1))}
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:world.clock,wake:world.wakeUp},
    vertexShader:`attribute vec3 color;varying vec3 dir;varying float shade,far_;uniform float time;
      void main(){
        // Along a circle behind the round window. Every ring of the body turns with it.
        float s=position.x,R=11.,run=${calm?'11.':'time*1.5'},a=1.1-(run+s)/R,w=${calm?'0.':'time*1.1'}+s*.42;
        vec2 o=vec2(sin(a),cos(a));float f=smoothstep(3.,-14.,s);
        vec3 p=vec3(o.x*(R+position.z*.8+sin(w)*1.1*f),21.8+position.y*.8+sin(w*.8+1.)*1.35*f+sin(run*.05)*1.3,-46.+o.y*(R+position.z*.8+sin(w)*1.1*f));
        shade=color.r;vec4 v=viewMatrix*vec4(p,1.);far_=length(v.xyz);dir=p-cameraPosition;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 dir;varying float shade,far_;uniform float time,wake;${seaSky}
      void main(){vec3 c=vec3(.012,.085,.17)*(.7+.9*shade*shade)+vec3(.05,.2,.22)*wake*shade;c=mix(c,sea(normalize(dir),time),clamp(1.-exp(-far_*.0125),0.,.93));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`})
  const m=new T.Mesh(b.done(),mat);m.name='The long shadow outside';m.frustumCulled=false;return m
}
// Small fish go round the pillars. A few drift through the hall itself.
function shoal(world,calm){
  const b=form(),fine=!world.mobile,count=fine?70:30,r=random(66)
  b.tube([.5,.36,.1,-.2,-.42].map(x=>vec(x,0,0)),(t,a)=>[.02,.12,.19,.11,.03][round(t*4)]*(abs(cos(a))*.45+abs(sin(a))),fine?8:5,(t,a)=>.6+.4*sin(a))
  b.idx.push(b.add(-.38,0,0,.8),b.add(-.68,.2,0,.7),b.add(-.6,0,0,.7),b.add(-.38,0,0,.8),b.add(-.6,0,0,.7),b.add(-.68,-.2,0,.7))
  const g=b.done(),a=new Float32Array(count*4),c=new Float32Array(count*4)
  for(let i=0;i<count;i++){const s=i%2?1:-1,nave=i%7===0,q=nave?4.5+3*r():1.9+1.1*r();a.set([nave?s*2:s*(i%3?13.5+9*r():A+3),Y+1.4+(nave?6:4.6)*r(),nave?-2+8*r():-20+40*r(),q],i*4);c.set([(.35+.4*r())*(r()<.5?-1:1),r()*tau,.6+.7*r(),r()],i*4)}
  g.setAttribute('home',new T.InstancedBufferAttribute(a,4));g.setAttribute('way',new T.InstancedBufferAttribute(c,4))
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:world.clock},
    vertexShader:`attribute vec3 color;attribute vec4 home,way;uniform float time;varying vec3 tone;varying float fog;
      void main(){float t=${calm?'0.':'time'},a=way.y+t*way.x*1.6/home.w*1.4,e=sign(way.x);vec3 p=position*way.z*.4;p.z+=sin(t*9.*way.z+position.x*5.+way.y)*.07*(.5-position.x);
        vec2 go=vec2(-sin(a),cos(a))*e;vec3 at=home.xyz+vec3(cos(a)*home.w,sin(a*2.+way.y)*.35,sin(a)*home.w);
        at+=vec3(go.x*p.x-go.y*p.z,p.y,go.y*p.x+go.x*p.z);vec4 v=viewMatrix*vec4(at,1.);fog=1.-exp(-length(v.xyz)*.02);
        tone=mix(mix(vec3(.5,.72,.8),vec3(.95,.55,.3),step(.8,way.w)),vec3(.9),.25)*(.25+.75*color.r);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 tone;varying float fog;void main(){gl_FragColor=vec4(mix(tone,vec3(.02,.2,.36),fog),1.);
      #include <colorspace_fragment>
      }`})
  const m=new T.InstancedMesh(g,mat,count);for(let i=0;i<count;i++)m.setMatrixAt(i,new T.Matrix4());m.name='Fish of the hall';m.frustumCulled=false;return m
}
function jellies(world,calm){
  const b=form(),fine=!world.mobile,count=fine?12:6,r=random(31)
  b.sheet(fine?7:4,fine?16:9,(u,v)=>{const a=v*tau,q=sin(u*PI*.56);return [cos(a)*q*(1+.05*cos(a*8)*u),cos(u*PI*.56)*.8,sin(a)*q*(1+.05*cos(a*8)*u),1,0]})
  for(let i=0;i<(fine?8:5);i++){const a=i*tau/(fine?8:5);b.sheet(fine?9:5,1,(t,v)=>[cos(a)*.62+(v-.5)*.12*(1-t)*sin(a),.08-2.3*t*(i%2?1:.7),sin(a)*.62-(v-.5)*.12*(1-t)*cos(a),.55*(1-t*.7),t])}
  const g=b.done(),a=new Float32Array(count*4);for(let i=0;i<count;i++){const s=i%2?1:-1;a.set([s*(i%4<2?11.2+.8*r():15.5+8*r()),Y+2.6+4*r(),-18+36*(i+.5)/count,.3+.24*r()],i*4)}
  g.setAttribute('home',new T.InstancedBufferAttribute(a,4))
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:world.clock},
    vertexShader:`attribute vec3 color;attribute vec4 home;uniform float time;varying vec3 n,e;varying float k;
      void main(){float t=${calm?'0.':'time'},b=sin(t*1.7+home.x*3.+home.z);vec3 p=position;p.xz*=1.+.13*b*step(uv.x,.001)*(1.-.5*p.y);p.y*=1.-.1*b*step(uv.x,.001);p.xz+=vec2(sin(t*1.5+uv.x*4.+home.z),cos(t*1.2+uv.x*3.))*uv.x*.28;
        vec3 at=home.xyz+p*home.w+vec3(sin(t*.13+home.z)*.8,sin(t*.4+home.x)*.4+b*.05,cos(t*.11+home.x)*.9);vec4 v=viewMatrix*vec4(at,1.);n=normalMatrix*normal;e=v.xyz;k=color.r*(uv.x>0.?.55:1.);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 n,e;varying float k;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(mix(vec3(.45,.62,1.),vec3(1.,.55,.85),f)*(.1+.85*f*f)*k,1.);
      #include <colorspace_fragment>
      }`})
  const m=new T.InstancedMesh(g,mat,count);for(let i=0;i<count;i++)m.setMatrixAt(i,new T.Matrix4());m.name='Jellyfish of the hall';m.frustumCulled=false;m.renderOrder=4;return m
}
// Slanting light from the sunny side, and bubbles.
function beams(world){
  const b=form(),to=vec(160,-155,110).normalize()
  for(const z of [16,8,0,-8,-16])for(let j=0;j<(world.mobile?2:3);j++){
    const x=-W+.2,w=z+(j-1)*1.7,a=vec(x,Y+6.5,w),l=(6.5)/-to.y*1.0
    b.sheet(1,1,(u,v)=>[a.x+to.x*l*u*(1.05),a.y+to.y*l*u-(v?0:4.4*(1-u)),a.z+to.z*l*u+(v-.5)*(.4+.5*j),1,u,v])
    b.sheet(1,1,(u,v)=>[a.x+to.x*l*u,a.y-2.2*(1-u)+to.y*l*u,a.z+to.z*l*u+(v-.5)*(2.2+j),1,u,v])
  }
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:world.clock,grit:{value:world.tex}},
    vertexShader:`varying vec2 q;varying vec3 o;void main(){q=uv;o=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;varying vec3 o;uniform float time;uniform sampler2D grit;void main(){float a=smoothstep(0.,.4,q.y)*smoothstep(1.,.6,q.y)*smoothstep(0.,.08,q.x)*(1.-q.x)*smoothstep(2.,9.,length(o));
      a*=.55+.9*texture2D(grit,vec2(q.y*.35+o.y*.01,time*.012+q.x*.1)).r;gl_FragColor=vec4(vec3(.42,.86,.9)*a*.14,1.);
      #include <colorspace_fragment>
      }`})
  const m=new T.Mesh(b.done(),mat);m.name='Light through the open side';m.renderOrder=5;return m
}
function bubbles(world,calm){
  const n=world.mobile?90:220,r=random(12),p=new Float32Array(n*3),q=new Float32Array(n)
  for(let i=0;i<n;i++){p.set([(r()*2-1)*(i%3?13:22),r()*12,(r()*2-1)*21],i*3);q[i]=i%4?.02+.03*r():.05+.06*r()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('size',new T.BufferAttribute(q,1))
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:world.clock},
    vertexShader:`attribute float size;uniform float time;varying float k;void main(){vec3 p=position;float t=${calm?'0.':'time'};p.y=${Y.toFixed(1)}+mod(p.y+t*(.12+size*4.),12.);p.x+=sin(t*1.3+position.z*4.)*.12;vec4 v=viewMatrix*vec4(p,1.);k=smoothstep(.6,2.5,-v.z);gl_Position=projectionMatrix*v;gl_PointSize=clamp(size*900./-v.z,1.5,26.);}`,
    fragmentShader:`varying float k;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);if(d>1.)discard;float a=.12+.75*smoothstep(.62,.95,d)+.9*smoothstep(.34,.1,length(p-vec2(-.35,-.35)));gl_FragColor=vec4(.7,.93,1.,a*k*.6*smoothstep(1.,.93,d));
      #include <colorspace_fragment>
      }`})
  const m=new T.Points(g,mat);m.name='Bubbles of the hall';m.frustumCulled=false;m.renderOrder=6;return m
}

// The floor answers with what stands around it. It is worked out from the measures of
// the hall, so nothing has to be drawn twice.
const mirror=`
  uniform float wake;
  ${seaSky}
  vec3 mirror(vec3 p,vec3 d,float blur){
    float sx=sign(d.x),tx=(${(W-.1).toFixed(1)}-p.x*sx)/max(.0005,abs(d.x)),tz=(d.z<0.?${BACK.toFixed(1)}-p.z:${FRONT.toFixed(1)}-p.z)/(abs(d.z)<.0005?(d.z<0.?-.0005:.0005):d.z),ty=${(TOP+1-Y).toFixed(1)}/max(.0005,d.y);
    float t=min(tx,min(tz,ty));vec3 q=p+d*t,c;float s=.03+blur*.09*min(t,14.);
    if(ty<=t)c=vec3(.02,.035,.09);
    else if(tx<=t){
      float h=q.y-${Y.toFixed(1)},post=abs(fract((q.z+4.)/8.)-.5)*8.,open=smoothstep(.9-s,.95+s,h)*(1.-smoothstep(6.6-s*2.,6.7+s*2.,h));
      c=mix(vec3(.07,.05,.05),mix(sea(d,0.),vec3(.3,.46,.42),.45)*(.6+.5*smoothstep(7.,1.5,h)),open);c=mix(vec3(.24,.035,.025),c,smoothstep(.42-s,.5+s,4.-post));
    }else if(d.z>0.)c=vec3(.1,.03,.025);
    else{
      float g=length(q.xy-vec2(0.,${WINDOW.y.toFixed(1)}));c=mix(vec3(.02,.05,.1),vec3(.03,.12,.14),smoothstep(5.,1.,q.y-${Y.toFixed(1)}));
      c=mix(c,vec3(.42,.27,.08),smoothstep(${(WINDOW.r+1.1).toFixed(1)}+s,${(WINDOW.r+1).toFixed(1)}-s,g)*.7);c=mix(c,sea(d,0.)*1.15,smoothstep(${WINDOW.r.toFixed(1)}+s,${(WINDOW.r-.1).toFixed(1)}-s,g));
    }
    // The shell, standing before the window.
    if(d.z<0.){vec3 a=p+d*((${(S.z-.4).toFixed(1)}-p.z)/d.z);vec2 e=(a.xy-vec2(0.,${(SEAT+2.7).toFixed(1)}))/vec2(4.1,2.75);c=mix(c,vec3(.56,.45,.41)*(.86+.14*cos(e.x*17.)*(1.-blur))*(1.1-.35*length(e)),smoothstep(1.+s*.4,.95-s*.4,length(e))*.8);
      a=p+d*((${D.from.toFixed(1)}-p.z)/d.z);if(p.z>${D.from.toFixed(1)})c=mix(c,vec3(.3,.35,.34),smoothstep(${D.half.toFixed(1)}+s,${D.half.toFixed(1)}-s,abs(a.x))*smoothstep(${(SEAT+.05).toFixed(2)}+s*.5,${(SEAT-.05).toFixed(2)}-s*.5,a.y));}
    // Pillars.
    float near=t;
    for(int i=0;i<10;i++){
      vec2 o=vec2(i<5?-${A.toFixed(1)}:${A.toFixed(1)},16.-8.*mod(float(i),5.))-p.xz;if(abs(o.x)>1.&&o.x*d.x<0.)continue;float l=length(d.xz),b=dot(o,d.xz)/l,m=abs(o.x*d.z-o.y*d.x)/l,k=b/l;
      if(b<.3||k>near)continue;
      float h=k*d.y,edge=smoothstep(.98+s,.9-s,m);vec3 red=vec3(.55,.05,.03)*(1.2-.75*m);red=mix(red,vec3(.34,.24,.1),smoothstep(1.3,1.1,h)*smoothstep(.2,.6,h)*.7+smoothstep(9.6,9.8,h)*.8);
      c=mix(c,red,edge);if(edge>.6)near=k;
    }
    // Lights: the pearl and the lanterns along both rows.
    vec3 o=vec3(0.,${P.y.toFixed(1)},${P.z.toFixed(1)})-p;float b=dot(o,d),m=length(o-d*b);c+=vec3(.8,.92,1.)*(smoothstep(1.3+s,1.1-s,m)*1.3+.22*exp(-m*m*.16))*step(0.,b)*(1.+wake);
    for(int i=0;i<2;i++){
      float X=i==0?-${(A-.75).toFixed(2)}:${(A-.75).toFixed(2)},k=(X-p.x)/(abs(d.x)<.001?.001:d.x);if(k<0.||k>near+1.5)continue;
      vec3 a=p+d*k;float z=(a.z-16.)/-8.,f=fract(z);if(z<0.||z>4.)continue;
      float hang=${(Y+8.2).toFixed(1)}+.55*(1.-f)-4.6*f*(1.-f),g=(fract(f*6.5)-.5)*1.23,v=(a.y-hang)*.8;c+=vec3(1.,.55,.2)*(1.1*exp(-(g*g+v*v)*(9.-6.*blur))+.12*exp(-v*v*.8))*(1.+wake);
    }
    return c;}`

export function throneHall(world){
  const {scene,mobile}=world,calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,web=focusMap(),k=build(world)
  world.web=web;world.wakeUp={value:0}
  // Under a roof the open water gives less light from above.
  for(const l of scene.children)if(l.isHemisphereLight){l.intensity=.62;l.color.set(0xa8dcee);l.groundColor.set(0x6a6f8c)}
  const lit=[];for(const s of [-1,1])for(const z of [12,4,-4,-12])lit.push([s*(A-.7),Y+7.2,z,9])
  const warm=warmth([...lit,[0,Y+3,FRONT-1,12]]),matter=matterOf(world,web),{lacquer,gilt}=finery((key,...o)=>matter('hall '+key,...o),warm)
  const give=(b,mat,name,shadow=true)=>{const m=new T.Mesh(b.done?b.done():b,mat);m.name=name;m.castShadow=m.receiveShadow=shadow;scene.add(m);return m}
  const nacre=matter('hall nacre',`{vec3 h=seaP-vec3(0.,${(SEAT+1.5).toFixed(1)},${(S.z+.55).toFixed(1)});totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.26,.2,.17)+vec3(.6,.5,.36)*exp(-dot(h,h)/7.)*(1.+wake));}`,{caustic:.6,head:'uniform float wake;\n',relief:'{float f=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=.05*(1.+cos(6.28*(f*1.2+vec3(0.,.33,.67))))*f;}'})
  nacre.userData.bump=.12;gilt.userData.bump=.2;lacquer.userData.bump=.2
  const pearl=`{vec3 h=seaP-vec3(0.,${P.y.toFixed(1)},${P.z.toFixed(1)});totalEmissiveRadiance+=diffuseColor.rgb*vec3(.72,.9,1.)*(.55*exp(-dot(h,h)/90.));}`

  const jade=matter('hall jade',`{
    vec3 plan=texture2D(map,own).rgb;float a=texture2D(seaGrit,seaP.xz*.06).r,b=texture2D(seaGrit,seaP.xz*.21+.3).r,c=texture2D(seaGrit,seaP.xz*.9).r;
    vec3 green=mix(vec3(.045,.16,.115),vec3(.17,.36,.26),smoothstep(.2,.8,a*.55+b*.25+plan.b*.3));
    green=mix(green,vec3(.36,.5,.39),.35*smoothstep(.55,.75,b*.6+a*.4));
    vec3 grey=mix(vec3(.2,.27,.25),vec3(.36,.42,.38),b);green=mix(green,grey,min(1.,plan.g*.85));
    diffuseColor.rgb=mix(green,vec3(.6,.68,.57),plan.r*.55)*(.92+.16*c);
    vec3 look=normalize(seaP-cameraPosition),d=reflect(look,vec3(0.,1.,0.));
    d.xz+=(vec2(b,texture2D(seaGrit,seaP.zx*.33+.1).r)-.5)*.035+(vec2(c)-.5)*.005;d.y=max(.004,d.y);d=normalize(d);
    float f=.14+.72*pow(max(0.,1.-max(0.,-look.y)),2.4),rough=.22+.5*plan.g+.35*plan.r;
    totalEmissiveRadiance+=mirror(vec3(seaP.x,${Y.toFixed(1)},seaP.z),d,rough)*f*(1.-.4*rough);
    diffuseColor.rgb*=1.-.45*f;${pearl}}`,{caustic:1.5,head:uvs.head+mirror+"\n",vary:uvs.vary})
  jade.map=plan(mobile);jade.userData.bump=.06
  const stone=matter('hall stone',`{
    vec3 g=normalize(cross(dFdx(seaP),dFdy(seaP)));vec2 s=abs(g.y)>.6?seaP.xz:vec2(seaP.x+seaP.z,seaP.y);float a=texture2D(seaGrit,s*.07).r,b=texture2D(seaGrit,s*.31+.4).r;
    vec3 marble=mix(vec3(.5,.6,.58),vec3(.8,.82,.78),smoothstep(.25,.75,a*.6+b*.4));marble*=1.-.16*(1.-smoothstep(0.,.05,abs(a*.55+b*.45-.5)));
    diffuseColor.rgb=vColor.rgb*marble;totalEmissiveRadiance+=diffuseColor.rgb*vec3(.09,.13,.14);${pearl}${warm.replace('WARM','.35')}}`,{caustic:.9})
  stone.userData.bump=.3
  const reef=matter('hall reef',`{float c=texture2D(seaGrit,(seaP.xz+seaP.y)*.8).r;diffuseColor.rgb*=.72+.6*c;totalEmissiveRadiance+=diffuseColor.rgb*vec3(.2,.17,.18);${warm.replace('WARM','.3')}}`,
    {caustic:1,relief:'{float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5);totalEmissiveRadiance+=diffuseColor.rgb*f*.55;}'})
  const paint=(key,map,glow)=>{const m=matter('hall '+key,`totalEmissiveRadiance+=diffuseColor.rgb*${glow};${pearl}`,{caustic:.35});m.map=map;m.userData.bump=.1;return m}
  const silk=matter('hall silk',`{float w=texture2D(seaGrit,own*vec2(.5,1.3)).r;diffuseColor.rgb*=.85+.3*w;totalEmissiveRadiance+=diffuseColor.rgb*vec3(.3,.36,.36);}`,{caustic:.8,...uvs,
    sway:calm?'':'{float g=seaTime*.8+position.z*.7+position.y*.45;transformed.x+=sin(g)*uv.x*.5;transformed.z+=cos(g*.83+1.)*uv.x*.62;transformed.y+=sin(g*1.3)*uv.x*.05;}'})
  silk.userData.bump=.08;reef.userData.bump=.6
  const lattice=matter('hall lattice',`{vec2 q=own*vec2(2.,2.);float px=max(fwidth(q.x),fwidth(q.y));vec2 d=abs(fract(vec2(q.x+q.y,q.x-q.y)*.8)-.5),o=abs(fract(q*.8)-.5);
    if(px<.6&&max(max(d.x,d.y)-.36,max(o.x,o.y)-.42)<0.)discard;diffuseColor.rgb*=vec3(.3,.1,.08);}`,{caustic:.3,...uvs})

  give(k.floor,jade,'Floor of green jade').castShadow=false
  give(k.stone,stone,'Stone of the hall');give(k.wood,lacquer,'Red pillars and beams');give(k.gold,gilt,'Gold of the hall');give(k.shell,nacre,'The shell throne');give(k.reef,reef,'Coral of the hall')
  give(k.sky,paint('heaven',ceiling(mobile),'vec3(.5,.52,.6)'),'Painted night');give(k.wall,paint('mural',mural(mobile),'vec3(.3,.34,.38)'),'Painted walls')
  give(k.silk,silk,'Silk on the current',false).frustumCulled=false;give(k.lattice,lattice,'Pierced screens',false)
  // A pillar or a banner right before the lens is not there.
  for(const n of ['Red pillars and beams','Gold of the hall','Silk on the current','Coral of the hall'])seeThrough(scene.getObjectByName(n))
  // A roof that only the sun sees.
  const lid=new T.Mesh(new T.BoxGeometry(W*2+.6,.3,FRONT-BACK+.6),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));lid.position.set(0,TOP+1.6,(FRONT+BACK)/2);lid.castShadow=true;lid.name='Roof for the sun';scene.add(lid)
  hangPearls(world,matter,k.pearls,0,'totalEmissiveRadiance+=vec3(.62,.66,.68)*(.72+.28*normalize(normal).y);')
  hangLanterns(world,matter,k.lamps,0,[[0,P.y,P.z,6.2,[.34,.42,.44]],[0,P.y,P.z,2.6,[.4,.42,.42]],[0,SEAT+1.5,S.z+1,3.4,[.2,.17,.13]]])
  scene.add(water(world,web),serpent(world,calm),shoal(world,calm),jellies(world,calm),beams(world),bubbles(world,calm))
  // They reach the travellers. The stones have light of their own.
  const moon=new T.PointLight(0xdff2ff,70,30,1.6);moon.position.set(0,P.y,P.z);scene.add(moon)
  if(!mobile)for(const [x,z] of [[-5.5,8],[5.5,8],[0,-13.4]]){const l=new T.PointLight(0xffb870,z<0?8:26,15,1.6);l.position.set(x,Y+(z<0?4:6.6),z);scene.add(l)}
  for(const m of [jade,nacre]){const own=m.onBeforeCompile;m.onBeforeCompile=s=>{s.uniforms.wake=world.wakeUp;own(s)}}
  // The pearl on the throne wakes the light for a while.
  let woken=-99,power=moon.intensity
  world.wake=()=>{woken=world.clock.value}
  return time=>{const t=time-woken,v=t<0||t>9?0:Math.min(1,t*1.4)*Math.min(1,(9-t)/5);if(v===world.wakeUp.value)return;world.wakeUp.value=v;moon.intensity=power*(1+(calm?.3:.9)*v)}
}
