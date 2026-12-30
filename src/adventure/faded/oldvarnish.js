// Old Varnish: a stump somebody once painted with varnish to keep it for ever.
// It got up all the same, and took the empty picture frame along.
import * as T from 'three'
import {Clay,ticks,path,profile,step,mix,bell,hash,add,unit} from './craft.js'
import {dyesFrom} from './paint.js'
import {Leg,stride,sin,cos,PI,min,max,abs,exp} from './rig.js'

const tau=2*PI
// Old wood swells and sinks along its grain.
const grain=(x,y,z)=>{const a=Math.atan2(x,z);return .022*sin(a*7+sin(y*2.1)*1.3)*min(1,(x*x+z*z)*5)+.010*sin(y*6.3+a*3)}
const knot=(x,y,z)=>.014*sin(x*13+y*5)*sin(z*12-y*4+1)
// The bare crown: where each twig stands on the rim, and how it grows.
const twigs=[[.10,.62,.10],[.95,.50,-.22],[1.75,.66,.20],[2.50,.46,-.15],[3.30,.60,.16],[4.05,.52,-.20],[4.80,.64,.22],[5.60,.50,-.10]].map(([a,h,b],i)=>{
  const x=sin(a),z=cos(a),r=.50,l=.20+.10*hash(i+2),p=[[x*r,2.36,z*r*.88],[x*(r+.05),2.36+h*.32,z*(r+.05)*.88],[x*(r+l*.5)+b*z*.6,2.36+h*.66,z*(r+l*.5)*.88-b*x*.6],[x*(r+l)+b*z*.3,2.38+h,z*(r+l)*.88-b*x*.3]]
  return {a,h,b,p,tip:p[3]}
})
const side=(p,s)=>[p[0]*s,p[1],p[2]]
const bones={
  body:[null,[0,1.05,0]],chest:['body',[0,1.52,-.02]],crown:['chest',[0,2.34,0]],nest:['crown',[.02,2.36,-.01]],
  browL:['chest',[.19,2.045,.42]],browR:['chest',[-.19,2.045,.42]],nose:['chest',[0,1.83,.34]],jaw:['chest',[0,1.56,.46]],beard:['jaw',[0,1.36,.58]],
  shroom:['chest',[-.52,2.20,.02]],
  armA:[null,[.68,2.00,0]],armB:[null,[1.13,1.45,-.04]],fist:[null,[1.12,.66,.22]],
  twigA:['chest',[-.62,1.96,0]],twigB:['twigA',[-1.02,1.52,-.04]],twigH:['twigB',[-1.10,1.36,.46]],
  fingA:['twigH',[-1.18,1.37,.53]],fingB:['twigH',[-1.11,1.38,.56]],fingC:['twigH',[-1.03,1.36,.54]],frame:['twigB',[-1.065,1.475,.22]],
  upL:[null,[.40,.88,0]],loL:[null,[.46,.50,.09]],toL:[null,[.48,.14,.03]],upR:[null,[-.40,.88,0]],loR:[null,[-.46,.50,.09]],toR:[null,[-.48,.14,.03]],
  rootA:['body',[.10,.84,.42]],rootB:['body',[-.16,.84,.40]],rootC:['body',[.05,.84,-.42]]
}
twigs.forEach((t,i)=>bones['bud'+i]=['crown',t.tip])

export const oldvarnish={
  name:'oldvarnish',fine:[.685,.405],tall:3.1,radius:1.35,hue:0x4fc48a,line:1.7,reach:4.2,
  dyes:hue=>dyesFrom(hue,{accent:-.36,light:-.03,deep:.05}),
  greys:[0x2f3048,0xbdbccb],bones,flood:[0,2.95],
  face:{eye:[.170,1.90,.38],across:[1,0,-.1],size:[.12,.12],mouth:[1.6,9,.1,0]},
  build(m,fine){
    const tiny=fine<.6
    // The stump: a barrel that flares into roots below and breaks off above.
    const c=new Clay(.10);c.even=false;c.warp=grain
    c.stone('body',[0,1.13,0],[.665,.40,.56]).stone('chest',[0,1.78,-.02],[.610,.66,.53],{k:.22}).ball('chest',[.56,2.00,0],[.27,.27,.26],{k:.14}).ball('chest',[-.52,2.00,0],[.23,.22,.22],{k:.14})
    for(let i=0;i<7;i++){const a=(i+.35)/7*tau,x=sin(a),z=cos(a);c.limb('body',[x*.48,1.20,z*.42],[x*(.66+.06*hash(i)),.80,z*(.56+.06*hash(i+4))],.16,.075,{k:.10})}
    // Rolled bark where the hollow healed, then the hollow itself.
    for(let i=0;i<12;i++){const f=j=>{const a=j/12*tau;return [sin(a)*(.405-.03*cos(a)),1.875+cos(a)*.40,.475-.05*abs(sin(a))-.035*cos(a)]};c.limb('chest',f(i),f(i+1),.078,.078,{k:.05,tone:[0,0,.8]})}
    c.ball('chest',[0,1.86,.56],[.355,.355,.40],{cut:true,k:.05}).ball('chest',[0,2.62,0],[.44,.42,.37],{cut:true,k:.05})
    for(let i=0;i<11;i++){const a=(i+.2)/11*tau,h=.12+.24*hash(i*1.7),x=sin(a),z=cos(a);c.limb('crown',[x*.50,2.26,z*.43],[x*(.54+.05*hash(i)),2.40+h,z*(.46+.05*hash(i))],.095,.018,{k:.05,tone:[0,1,0]})}
    m.skin(c,ticks(fine,-.92,.066,.92),ticks(fine,.66,.072,1.40,.060,2.80),ticks(fine,-.76,.072,.10,.058,.72),{soft:.07,kind:5})
    // Two lamps far back in the dark, and a broken branch for a nose.
    m.part(false,()=>{for(const s of [1,-1])m.turned([.170*s,1.90,.232],unit([.10*s,.0,1]),[[0,.150],[.045,.146],[.085,.118],[.110,.070],[.118,0]],m.count(24,16),{kind:1,bone:'chest'})})
    const nose=new Clay(.04);nose.limb('nose',[0,1.865,.20],[0,1.790,.56],.070,.088).ball('nose',[0,1.775,.600],[.104,.092,.080],{k:.05}).limb('nose',[.05,1.80,.50],[.125,1.845,.56],.030,.018,{both:false})
    nose.even=false;m.skin(nose,ticks(fine,-.17,.040,.19),ticks(fine,1.64,.040,1.98),ticks(fine,.14,.050,.72),{soft:.02,kind:5,tone:()=>[0,0,1]})
    // Legs: thick roots that learned to walk.
    const leg=new Clay(.07);leg.floor=.003;leg.sole=.03;leg.warp=(x,y,z)=>knot(abs(x),y,z)
    leg.limb('up*',[.37,1.00,0],[.455,.52,.085],.235,.195).limb('lo*',[.455,.52,.085],[.48,.20,.03],.190,.180).ball('to*',[.485,.130,.05],[.215,.150,.225],{k:.08})
    for(const [x,z,r] of [[.44,.44,.085],[.66,.38,.080],[.80,.10,.075],[.70,-.24,.070],[.40,-.27,.065]])leg.limb('to*',[.48+(x-.48)*.35,.15,.04+(z-.04)*.35],[x,.045,z],.115,r*.62,{k:.05})
    leg.limb('lo*',[.60,.46,.10],[.62,.14,.16],.050,.045,{k:.03}).limb('up*',[.30,.86,.16],[.42,.46,.24],.060,.040,{k:.03})
    m.skin(leg,ticks(fine,-.92,.060,-.18,.09,.18,.060,.92),ticks(fine,-.05,.058,.30,.074,1.20),ticks(fine,-.40,.064,.56),{soft:.045,kind:5,hold:(x,y)=>abs(x)>.05?['to'+(x>0?'L':'R'),step(.24,.10,y)]:null})
    // The great arm: roots grown round each other into a fist.
    const arm=new Clay(.06);arm.even=false;arm.warp=knot
    arm.ball('armA',[.70,2.00,0],[.270,.265,.255]).limb('armA',[.74,1.96,0],[1.13,1.45,-.04],.205,.185).limb('armB',[1.13,1.45,-.04],[1.13,.92,.13],.180,.235)
      .limb('armA',[.60,1.86,.16],[1.05,1.44,.14],.075,.065,{k:.03}).limb('armB',[1.05,1.44,.14],[1.30,1.02,.22],.070,.085,{k:.03}).limb('armB',[1.26,1.40,-.10],[.96,.96,-.02],.065,.090,{k:.03}).limb('armA',[.86,2.10,-.10],[1.27,1.50,-.12],.075,.060,{k:.03})
      .stone('fist',[1.12,.66,.20],[.335,.330,.300],{k:.08})
    ;[[.855,.095],[1.03,.112],[1.215,.112],[1.385,.092]].forEach(([x,r],i)=>arm.limb('fist',[x,.90,.32],[x,.74,.51-.02*abs(i-1.5)],r,r*1.08,{k:.030}).limb('fist',[x,.74,.51-.02*abs(i-1.5)],[x*.97+.03,.47,.43],r*1.02,r*.80,{k:.030}))
    arm.limb('fist',[.80,.80,.12],[.80,.58,.40],.105,.085,{k:.03}).limb('fist',[.80,.58,.40],[1.02,.52,.57],.085,.055,{k:.03})
    m.skin(arm,ticks(fine,.40,.062,1.52),ticks(fine,.28,.056,1.04,.068,2.32),ticks(fine,-.32,.064,.14,.056,.68),{soft:.05,kind:5})
    // The other arm is only a branch.
    const limb=path([[-.50,1.99,0],[-.78,1.86,-.01],[-1.02,1.52,-.04],[-1.05,1.43,.18],[-1.10,1.36,.46]],m.count(15,9)),arms=t=>{const a=step(.50,.62,t),b=step(.90,1,t);return [['twigA',1-a],['twigB',a*(1-b)],['twigH',b]]}
    m.strand(limb,profile([[0,.170],[.25,.115],[.50,.100],[.62,.092],[.90,.066],[1,.080]]),{sides:m.count(10,7),kind:5,bone:arms,wave:(q,t)=>1+.10*sin(q*3+t*9)})
    const twig=(pts,r,bone,n=6,o={})=>m.strand(path(pts,m.count(n,3)),t=>r*(1-t)**.7*(1+.22*bell(t-.45,.08))+.001,{sides:m.count(6,4),kind:6,bone,...o})
    twig([[-1.09,1.375,.42],[-1.18,1.37,.53],[-1.235,1.35,.68],[-1.215,1.27,.80]],.058,'fingA',7);twig([[-1.10,1.375,.42],[-1.11,1.39,.57],[-1.115,1.40,.73],[-1.095,1.33,.87]],.060,'fingB',7);twig([[-1.10,1.370,.42],[-1.03,1.37,.54],[-.965,1.36,.66],[-.955,1.28,.77]],.056,'fingC',7)
    twig([[-1.10,1.36,.42],[-1.01,1.31,.46],[-.955,1.24,.54],[-.985,1.17,.61]],.046,'twigH',6)
    twig([[-.80,1.84,-.02],[-.92,1.93,-.08],[-1.00,2.08,-.10],[-1.12,2.17,-.06]],.045,'twigA',7);twig([[-.95,2.00,-.09],[-.93,2.09,-.04],[-.98,2.18,.0]],.026,'twigA',4);twig([[-1.02,1.52,-.05],[-1.10,1.55,-.18],[-1.13,1.65,-.30]],.044,'twigB',5)
    // The frame it wears like a bracelet: gilded once, chipped at one corner.
    const F=[-1.065,1.275,.22],W=.285,H=.245
    for(const s of [1,-1]){m.block([F[0]+s*W,F[1],F[2]],[.040,H+.040,.034],.014,{kind:4,tone:[1,0,0],bone:'frame'});m.block([F[0],F[1]+s*H,F[2]],[W+.040,.040,.034],.014,{kind:4,tone:[0,1,0],bone:'frame'})
      if(!tiny)m.part(false,()=>{m.block([F[0]+s*(W-.036),F[1],F[2]+.004],[.012,H-.01,.040],.006,{kind:4,tone:[0,0,1],bone:'frame'});m.block([F[0],F[1]+s*(H-.036),F[2]+.004],[W-.01,.012,.040],.006,{kind:4,tone:[0,0,1],bone:'frame'})})
      for(const k of [1,-1])if(s>0||k>0)m.part(!tiny,()=>m.turned([F[0]+s*(W+.004),F[1]+k*(H+.004),F[2]+.018],[0,0,1],[[0,.062],[.024,.058],[.034,.034],[.046,.026],[.052,0]],m.count(9,6),{kind:4,bone:'frame',shape:q=>1+.14*cos(q*4)}))}
    m.leaf(2,2,(u,v)=>[F[0]+W-.045-.15*u*(1-v),F[1]-H+.045+.17*v,F[2]-.01+.05*u*v],{kind:12,thick:()=>.003,bone:'frame',flow:(u,v)=>.05*u})
    // The crown: bare twigs. Leaves and blossoms sleep in their tips.
    m.part(!tiny,()=>twigs.forEach(({a,h,b,p},i)=>{
      const w=.046+.010*hash(i);twig(p,w,'crown',8)
      if(tiny&&i%2)return;const q=p[1],e=p[2],s=i%2?1:-1,x=cos(a)*s,z=-sin(a)*s;twig([[mix(q[0],e[0],.3),mix(q[1],e[1],.3),mix(q[2],e[2],.3)],[e[0]+x*.09,e[1]+.02,e[2]+z*.09],[e[0]+x*.13+sin(a)*.05,e[1]+.17,e[2]+z*.13+cos(a)*.05]],w*.62,'crown',5)
      twig([[mix(e[0],p[3][0],.35),mix(e[1],p[3][1],.35),mix(e[2],p[3][2],.35)],[p[3][0]-x*.07,p[3][1]-.05,p[3][2]-z*.07],[p[3][0]-x*.10,p[3][1]+.07,p[3][2]-z*.10]],w*.45,'crown',4)
    }))
    m.part(false,()=>twigs.forEach(({tip:o,a},i)=>{
      const bone='bud'+i,n=tiny?5:8
      for(let j=0;j<n;j++){const q=j*2.4+i,up=.05+.12*hash(i*7+j),d=unit([sin(q),.35+.5*hash(j+i),cos(q)]),l=.105+.05*hash(j*3+i),base=add(o,[sin(q)*.02,-.13+up*1.5,cos(q)*.02]),x=unit([d[2],0,-d[0]])
        m.leaf(2,tiny?2:3,(u,v)=>add(add(add(base,d,l*v),x,(u-.5)*l*.95*sin(PI*(.10+.86*v))**.8),[0,1,0],-.05*v*v+.022*abs(u-.5)*2),{kind:2,thick:()=>.002,bone,tone:[hash(i+j*5),0,0],flow:(u,v)=>.10*v})}
      if(!tiny||i%2<1){const d=unit([sin(a)*.6,.6,cos(a)+.4]);const e=unit([d[2],0,-d[0]]),g=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]];for(let j=0;j<5;j++){const q=j/5*tau+i;m.leaf(2,2,(u,v)=>{const w=q+(u-.5)*1.15*sin(PI*(.16+.70*v)),l=.012+.092*v*(1-.16*(2*u-1)**2);return add(add(add(o,d,.030+.030*v*v),e,cos(w)*l),g,sin(w)*l)},{kind:11,thick:()=>.002,bone})}m.turned(add(o,d,.045),d,[[0,.022],[.016,.016],[.020,0]],5,{kind:11,tone:[1,0,0],bone})}
    }))
    // A nest somebody still uses, with three eggs.
    m.turned([.02,2.34,-.01],[0,1,0],[[0,.12],[.02,.27],[.12,.335],[.175,.325],[.190,.265],[.160,.215],[.100,.16],[.080,0]],m.count(18,11),{kind:9,bone:'nest',shape:(q,v)=>1+.05*sin(q*5+v*9)})
    m.part(false,()=>{for(let i=0;i<(tiny?6:11);i++){const a=i*2.4,r=.325+.02*hash(i),y=2.42+.10*hash(i+3);m.strand([-.9,-.45,0,.45,.95].map((k,j)=>[.02+sin(a+k)*(r+(j%4?0:.07)),y+(j%4?0:.05*(hash(i*3+j)-.2))+.02*j,-.01+cos(a+k)*(r+(j%4?0:.07))]),t=>.013*(1-.5*t),{sides:4,kind:9,bone:'nest',tone:[hash(i+8),0,0]})}})
    for(const [x,z,k] of [[-.07,.05,0],[.09,.07,1],[.03,-.08,2]])m.part(false,()=>m.turned([x,2.430,z],unit([x*.8,1,z*.8]),[[0,0],[.02,.050],[.06,.070],[.11,.058],[.145,.030],[.158,0]],m.count(9,6),{kind:10,bone:'nest',tone:[k/3,0,0]}))
    // Mushrooms in the damp of the light shoulder.
    for(const [x,y,z,h,r,lx,lz] of [[-.50,2.175,.10,.20,.135,-.10,.12],[-.66,2.130,.06,.14,.095,-.30,.10],[-.54,2.190,-.10,.15,.105,-.12,-.25],[-.66,2.080,.17,.09,.062,-.35,.4]]){
      const d=unit([lx,1,lz]),t=m.count(14,9)
      m.part(false,()=>m.turned([x,y-.03,z],d,[[0,r*.30],[h*.5,r*.24],[h,r*.27]],m.count(7,5),{kind:8,tone:[0,1,0],bone:'shroom'}))
      m.part(!tiny,()=>m.turned(add([x,y-.03,z],d,h),d,[[.012,r*.26],[-.008,r*.92],[.006,r*1.02],[.045*r/.12,r*.94],[.085*r/.12,r*.62],[.105*r/.12,r*.28],[.108*r/.12,0]],t,{kind:8,bone:'shroom'}))
    }
    m.part(false,()=>{
      // Moss: a beard, a moustache under the nose, and two heavy brows.
      const lock=(p,bone,w,flow,o={})=>m.strand(path(p,m.count(6,3)),t=>w*(.62+.75*sin(PI*min(1,t*.9+.10)))*(1-t)**.55,{sides:tiny?5:6,flat:.5,kind:3,up:[1,0,0],bone,flow:t=>flow*t*t,...o})
      const rows=[[6,1.30,.575,.50,.40],[7,1.42,.590,.62,.32],[6,1.52,.585,.56,.22]];let id=0
      rows.forEach(([n,y,z,w,l],row)=>{for(let i=0;i<n;i++){const k=(i-(n-1)/2)/(n/2),x=k*w*.62,L=l*(1.05-.55*abs(k)**1.4)*(.85+.3*hash(id++));const top=y+.10*abs(k)+.02*hash(id)
        lock([[x*.92,top+.09,z-.10-.13*k*k],[x,top,z-.10*k*k],[x*1.03,top-L*.55,z+.035-.10*k*k],[x*.92,top-L,z+.015-.09*k*k]],row<1||row<2&&abs(k)<.5?'beard':'jaw',.090,.09,{tone:[row/3,0,hash(id+9)]})}})
      for(const s of [1,-1]){
        lock([[s*.015,1.700,.625],[s*.10,1.690,.640],[s*.21,1.655,.590],[s*.32,1.700,.545]],'jaw',.070,.03,{up:[0,1,0],tone:[.9,0,.6]});lock([[s*.02,1.670,.620],[s*.09,1.635,.645],[s*.18,1.575,.610],[s*.25,1.590,.580]],'jaw',.062,.03,{up:[0,1,0],tone:[.7,0,.3]})
        const b='brow'+(s>0?'L':'R');lock([[s*.055,2.035,.455],[s*.14,2.070,.475],[s*.25,2.075,.450],[s*.36,2.010,.405]],b,.072,.02,{up:[0,1,0],flat:.8,tone:[.9,0,.5]});lock([[s*.09,2.075,.450],[s*.18,2.110,.470],[s*.28,2.120,.440],[s*.40,2.075,.380]],b,.055,.03,{up:[0,1,0],flat:.7,tone:[.5,0,.2]})
      }
      for(let i=0;i<5;i++){const a=[1.1,2.2,3.4,4.3,5.3][i],x=sin(a)*.60,z=cos(a)*.50;lock([[x*.92,2.24,z*.92],[x*1.06,2.18,z*1.06],[x*1.10,2.05,z*1.10],[x*1.07,1.92-.08*hash(i),z*1.08]],'chest',.060,.05,{up:[z,0,-x],tone:[.6,0,hash(i)]})}
      // Fine roots hang below and never quite reach the ground.
      ;[['rootA',.12,.40,.34],['rootB',-.17,.38,.42],['rootC',.05,-.40,.40],['rootA',.27,.36,.24],['rootC',-.18,-.38,.28],['rootB',-.02,.44,.28]].forEach(([b,x,z,l],i)=>m.strand(path([[x*.9,.98,z*.9],[x,.82,z],[x+.05*(hash(i)-.5),.82-l*.6,z+.03],[x+.12*(hash(i+2)-.5),.84-l,z-.02]],m.count(6,3)),t=>.055*(1-t)**.8,{sides:5,kind:6,bone:b,tone:[.4,0,0]}))
      ;[[1.36,.98,.12,.20,.05,.14],[.90,1.02,-.08,-.18,.02,-.16],[1.20,1.06,-.08,.12,.10,-.20],[1.40,.62,.08,.17,-.06,-.08]].forEach(([x,y,z,a,b,d],i)=>m.strand(path([[x,y,z],[x+a*.5,y+b+.02,z+d*.5],[x+a,y+b*.3-.05,z+d],[x+a*1.1,y-.12,z+d*1.2]],m.count(5,3)),t=>.050*(1-t)**.8,{sides:5,kind:6,bone:i<3?'armB':'fist'}))
    })
    // Varnish ran once, and set as it ran.
    const drip=(p,l,w,bone)=>m.part(!tiny,()=>m.strand([[p[0],p[1]+.05,p[2]],p,[p[0],p[1]-l*.45,p[2]],[p[0],p[1]-l*.78,p[2]],[p[0],p[1]-l*.94,p[2]],[p[0],p[1]-l,p[2]]],profile([[0,w*1.1],[.2,w],[.4,w*.50],[.6,w*.80],[.8,w*.62],[1,0]]),{sides:m.count(8,5),kind:7,bone}))
    ;[[.32,.86,.545,.22,.050],[.02,.84,.590,.15,.040],[-.36,.85,.525,.26,.052],[-.62,.86,.20,.18,.044],[-.58,.85,-.24,.22,.046],[.20,.85,-.560,.24,.050],[-.22,.85,-.555,.17,.042],[.62,.86,-.18,.20,.046]].forEach(([x,y,z,l,w])=>drip([x,y,z],l,w,'body'))
    drip([1.29,1.23,.10],.20,.040,'armB');drip([-.90,1.60,.05],.17,.034,'twigA')
    // Flakes that have let go on one side.
    ;[[1.0,1.55,.62],[-1.05,1.32,.64],[2.2,1.70,.60],[3.0,1.35,.64],[3.9,1.80,.58],[-.75,1.12,.67],[.72,1.18,.68],[4.6,1.45,.64]].forEach(([a,y,r],i)=>{if(tiny&&i>4)return;for(r=.95;r>.3&&c.at(sin(a)*r,y,cos(a)*r*.86)>.004;)r-=.008;const o=[sin(a)*r,y,cos(a)*r*.86],n=unit([sin(a)/r,0,cos(a)/(r*.74)]),x=[n[2],0,-n[0]],w=.055+.03*hash(i),h=.075+.04*hash(i+3)
      m.part(false,()=>m.leaf(2,3,(u,v)=>add(add(add(o,x,(u-.5)*w*2*(1-.75*abs(v-.35)**1.2)),[0,1,0],(v-.5)*h*2+.04*(u-.5)),n,-.010+.060*v*v),{kind:7,thick:()=>.006,bone:'chest',tone:[1,0,0]}))})
  },
  tools:`
  const vec3 amber=vec3(1.02,.52,.13),honey=vec3(1.10,.74,.30);
  `,
  marks:`
    if(kind>4.5&&kind<5.5){
      // Bark: long plates and deep grooves, under a coat of old varnish.
      bool arm=r.x>.86&&r.y<2.2&&vTone.b<.5||r.x<-.80,legs=r.y<.80&&!arm;
      vec3 g=r*vec3(8.,1.9,8.);float n=cloud(g+cloud(r*4.)*1.4),n2=cloud(r*vec3(24.,5.,24.)+3.),groove=1.-smoothstep(.0,.13,abs(n-.5)),fine_=1.-smoothstep(.0,.16,abs(n2-.5));
      vec3 bark=mix(vec3(.40,.25,.19),vec3(.72,.51,.37),n2*.5+.35*n);bark=mix(bark,mix(dye[1],dye[0],.3),.12);bark*=1.-.50*groove-.16*fine_;
      vec3 q=vec3(r.x/.375,(r.y-1.875)/.385,r.z);float hole=length(q.xy),in_=(1.-smoothstep(.86,1.02,hole))*step(.02,r.z)*(1.-step(.5,vTone.b));
      float lip=smoothstep(.35,.75,vTone.b)*(1.-in_),top_=smoothstep(.35,.8,vTone.g);
      // Where the coat still holds. Its edge is thick and catches the light.
      float hold=cloud(r*2.5+vec3(3.1,.4,1.7))*.83+cloud(r*8.5+2.)*.17+(arm?-.03:.05)-(legs?.17*smoothstep(.75,.12,r.y):0.)-.30*top_+.12*lip,edge_=hold-.452;
      if(in_>.5||vTurn.y<-.80&&r.y<.1)edge_=-1.;
      float coat=cut(-edge_*.6),skin_=exp(-abs(edge_-.012)/.010)*coat,shade_=exp(-max(-edge_,0.)/.020)*(1.-coat);
      // Long cracks that come and go, and hair-thin ones between them.
      float worn=cloud(r*3.3+6.),cells=crackle(r*vec3(3.9,2.3,3.9)+(cloud(r*7.)-.5)*.8),wide_=.030*smoothstep(.30,.62,worn),line_=cut((cells-wide_)*.4)*step(.004,wide_);
      float hair=cut((abs(cloud(r*vec3(13.,4.,13.)+1.)-.5)-.010*smoothstep(.50,.70,worn))*.3)*step(.50,worn);line_=max(line_,hair*.6);
      float clear_=smoothstep(.35,.85,tide.x);vec3 gum=mix(amber,honey,clear_),wood_=mix(vec3(.62,.50,.42),vec3(.92,.80,.66),.6*n2+.4*n)*(1.-.50*groove-.15*fine_);
      vec3 lacquer=gum*wood_*mix(1.02,1.12,clear_);
      float pool=smoothstep(.50,.78,cloud(r*vec3(5.,1.8,5.)+8.));lacquer=mix(lacquer,gum*.98,pool*.42);
      lacquer=mix(lacquer,vec3(.20,.08,.06),line_*mix(.85,.40,clear_));
      // Drawn glints, as on an old violin.
      float glint_=smoothstep(.70,.735,cloud(vec3(r.x*8.,r.y*1.5,r.z*8.)+4.))*smoothstep(-.2,.4,vTurn.y+vTurn.z*.4-vTurn.x*.5);lacquer=mix(lacquer,vec3(1.,.93,.76),glint_*.50*(1.-line_));
      // The gaps between the knuckles.
      if(r.x>.70&&r.y<1.02&&r.z>.24&&vTone.b<.5){float k=min(min(abs(r.x-.945),abs(r.x-1.122)),abs(r.x-1.300)),gap=smoothstep(.034,.0,k)*smoothstep(1.0,.90,r.y)*smoothstep(.30,.42,r.z);lacquer*=1.-.72*gap;bark*=1.-.72*gap;line_*=.35;}
      vec3 bare=mix(bark,vec3(.84,.70,.58)*(.75+.3*n2),.40*(1.-groove));bare*=1.-.42*shade_;
      c=mix(bare,lacquer,coat);c=mix(c,mix(gum,vec3(1.),.45),skin_*.60);
      shine=coat*(1.-line_)*.95;keep=coat*(.50+.12*pool)*(1.-line_);wash=.04*pool*coat;lit+=gum*coat*(.02+.09*pool)*(.6+.4*tide.x)*(1.-line_);
      // Fresh wood shows on the broken rim, ring in ring.
      if(top_>.01){float ring=sin(length(r.xz)*120.+n*5.)*.5+.5;c=mix(c,mix(vec3(.93,.76,.54),vec3(.70,.48,.32),ring*.6)*(1.-.3*fine_),top_*.85);shine*=1.-top_;keep*=1.-top_*.6;}
      if(r.y>2.20&&length(r.xz)<.47&&vTurn.y>-.3&&abs(r.x)<.5)c=mix(c,vec3(.34,.22,.18)*(.8+.3*n2),step(dot(vTurn.xz,r.xz),0.)*.7);
      // The dark inside, warmed by the two lamps.
      if(in_>.01){float glow=exp(-dot(vec2(abs(r.x)-.17,r.y-1.90),vec2(abs(r.x)-.17,r.y-1.90))/.030);c=mix(c,vec3(.11,.07,.12)*(.7+.5*n2),in_);lit+=mix(dye[4],vec3(1.,.66,.28),.65)*in_*(.05+.50*glow)*(.25+tide.z);shine*=1.-in_;keep=max(keep,in_*.7);dull=in_;}
      // Moss lies where rain stays.
      float damp=vTurn.y+(cloud(r*6.)-.5)*.9+(cloud(r*26.)-.5)*.45-.16-(r.y<1.3?.45:0.)-(arm&&r.x>0.?.12:0.)-top_*.5;float moss=cut(-(damp-.46)*.5)*(1.-in_)*(vTone.b>.95?0.:1.);
      vec3 green=mix(dye[1],dye[0],smoothstep(.44,.95,damp+.5*(cloud(r*44.)-.5)));green=mix(green,mix(dye[2],dye[0],.4),smoothstep(1.0,1.35,damp+.4*(cloud(r*31.)-.5)));
      c=mix(c*(1.-.35*smoothstep(.32,.46,damp)*(1.-moss)*(1.-in_)),green,moss);shine*=1.-moss;keep=mix(keep,.16,moss);
    }else if(kind<1.5){
      // A lamp behind old glass, with lids of wood that say what it feels.
      float sd=sign(r.x);vec2 e=vec2(abs(r.x)-.170,r.y-1.90)/.128;float d=length(e),joy=step(.5,mood.z),wince=step(.5,mood.w)*(1.-joy);
      float top=mix(1.05,-.80,mood.x)-mood.y*(.50-.50*e.x),low=-1.05+.35*lips.x*step(0.,lips.x);
      lit+=mix(dye[4],vec3(1.,.66,.28),.65)*.28*(.25+tide.z)*step(.5,joy+wince);float open_=cut((d-.96)*.4)*cut((e.y-top)*.4)*cut((low-e.y)*.4);
      if(joy>.5)open_=cut((max(abs(e.y-(.26-.95*e.x*e.x))-.185*(1.2-.5*abs(e.x)),abs(e.x)-.90))*.4);
      if(wince>.5)open_=cut((max(abs(abs(e.y)-.55*(e.x+.72))-.17,abs(e.x)-.82))*.4);
      vec2 g=e-gaze*vec2(sd,1.)*.20;float iris_=length(g);
      vec3 warm=mix(dye[4],vec3(1.,.70,.26),.72),hot=mix(warm,vec3(1.,.97,.86),.80);
      vec3 lamp_=mix(hot,warm,smoothstep(.10,.95,d));if(joy+wince<.5){lamp_=mix(lamp_,warm*vec3(.80,.52,.36),cut((abs(iris_-.50)-.055)*.4)*.85);lamp_=mix(lamp_,vec3(.24,.10,.10),cut((length(g/vec2(.20,.27))-1.)*.1)*.92);lamp_=mix(lamp_,vec3(1.),cut((length(e*vec2(sd,1.)-vec2(-.32,.42))-.17)*.4));}
      vec3 lid=vec3(.30,.19,.16)*(.75+.5*cloud(r*vec3(20.,60.,20.)));lid+=vec3(.25,.14,.06)*exp(-abs(e.y-top)*9.);if(joy+wince>.5)lid=vec3(.11,.07,.12)*(.7+.5*cloud(r*vec3(24.,5.,24.)+3.));
      c=mix(lid,lamp_,open_);lit+=lamp_*open_*(.18+.75*tide.z)*(1.-.35*d);keep=mix(.25,.80,open_);dull=1.;
    }else if(kind<2.5){
      float u=abs(vPart.y-.5)*2.,v=vPart.z;c=mix(mix(dye[1],dye[0],.62),mix(dye[0],dye[2],.30),vTone.r);c=mix(c,dye[3],step(.82,vTone.r)*.6);c=mix(c*.72,c,smoothstep(0.,.5,v));c=mix(c,mix(c,vec3(1.),.45),cut((u-.07)*.2)*.45);
    }else if(kind<3.5){
      // Moss in soft tufts, darker below and lighter where it ends.
      float t=vPart.z,tuft=cloud(r*vec3(34.,17.,34.)),hair=sin(vPart.y*38.+tuft*7.)*.5+.5;
      c=mix(dye[1]*.72,mix(dye[1],dye[0],.72),smoothstep(.0,.65,t+.35*(tuft-.5)+.18*vTone.r));c=mix(c,mix(dye[0],dye[2],.58),smoothstep(.55,1.05,t+.5*(tuft-.5)+.18*vTone.b));c*=.80+.20*hair+.14*tuft;keep=.20;wash=.03;
    }else if(kind<4.5){
      // Gilding, rubbed through to red clay on the edges.
      float worn=cloud(r*31.)*.6+cloud(r*11.)*.4,carve=vTone.b>.5?0.:sin((vTone.r>.5?r.y:r.x)*92.)*.5+.5;
      c=mix(vec3(.72,.46,.16),vec3(1.,.82,.42),smoothstep(-.3,.8,vTurn.y*.6+vTurn.z*.5+.3*carve));c*=.82+.22*carve;c=mix(c,vec3(.52,.20,.16),smoothstep(.60,.68,worn)*.85);shine=.9*(1.-smoothstep(.60,.68,worn));keep=.30;dull=.6;
    }else if(kind<6.5){
      float t=vPart.z,ring=cut((abs(fract(t*4.+vPart.y*.15)-.5)-.04)*.05);c=mix(vec3(.40,.29,.27),vec3(.68,.55,.47),cloud(r*vec3(40.,12.,40.)));c=mix(c,vec3(.80,.66,.55),.35*t);c*=1.-.35*ring;c=mix(c,vec3(.52,.36,.28),vTone.r);
      float bud=smoothstep(.80,.98,t);c=mix(c,dye[1],bud*.5*(1.-vTone.r));keep=.10;
    }else if(kind<7.5){
      float clear_=smoothstep(.35,.85,tide.x);vec3 gum=mix(amber,honey,clear_);float t=vPart.z;
      c=vTone.r>.5?mix(gum*.62,gum*.95,t):mix(gum*.78,gum*1.12,smoothstep(.2,.9,t));shine=1.;keep=.52;lit+=gum*(.10+.12*t)*(1.-.8*vTone.r);dull=1.;
    }else if(kind<8.5){
      if(vTone.g>.5){c=mix(vec3(.96,.90,.80),vec3(.78,.68,.60),smoothstep(.6,.0,vPart.z));}
      else{float t=vPart.z;c=mix(dye[3]*.86,dye[3],smoothstep(.35,.8,t));vec2 k=vec2(vPart.y*5.,t*3.2+.5*mod(floor(vPart.y*5.),2.));vec2 f=fract(k)-.5;float dot_=cut((length(f*vec2(1.,1.1))-.26*(.7+.5*hash1(floor(k.x)+floor(k.y)*7.)))*.1)*step(.30,t);c=mix(c,vec3(1.,.96,.88),dot_*.95);
        if(t<.20)c=mix(vec3(.95,.86,.76),vec3(.70,.56,.50),step(.5,fract(vPart.y*26.)));shine=.55*step(.3,t);keep=.20*step(.2,t);}
    }else if(kind<9.5){
      float s=cloud(vec3(vPart.y*40.,vPart.z*30.,vTone.r*9.)),w=sin(vPart.z*46.+sin(vPart.y*30.)*2.)*.5+.5;c=mix(vec3(.46,.32,.20),vec3(.90,.74,.46),s*.55+.45*w);if(vPart.z>.72&&vTone.r<.001)c*=.62;keep=.12;
    }else if(kind<10.5){float s=cloud(r*62.);c=mix(mix(dye[2],vec3(1.),.35),mix(dye[0],vec3(1.),.35),.35+.3*vTone.r);c=mix(c,dye[1],smoothstep(.70,.76,s)*.7);shine=.6;keep=.30;}
    else if(kind<11.5){if(vTone.r>.5)c=vec3(1.,.80,.30);else{c=mix(mix(dye[3],vec3(1.),.35),mix(dye[3],vec3(1.),.80),smoothstep(.1,.5,vPart.z));c=mix(c,dye[3],.5*exp(-vPart.z*9.));}}
    else{c=vec3(.93,.90,.82)*(.86+.18*cloud(r*vec3(70.,50.,70.)));keep=.05;}`,
  pace:1.5,
  wire(r){
    const V=(x,y,z)=>new T.Vector3(x,y,z),at=n=>V(...r.at[n])
    r.legs=['L','R'].map((q,i)=>({leg:new Leg(r,'body','up'+q,'lo'+q,'to'+q,1),side:i?-1:1,off:i*.5}))
    r.buds=twigs.map((o,i)=>({bone:r.B['bud'+i],k:[.02,.12,.05,.16,.09,.0,.14,.07][i],i}))
    r.arm={joint:at('armA').sub(at('chest')),hang:at('fist').sub(at('chest')),up:at('armB').sub(at('armA')),low:at('fist').sub(at('armB')),pole:V(1,.10,-.45).normalize(),hub:at('chest').sub(at('body'))}
    r.arm.l1=r.arm.up.length();r.arm.l2=r.arm.low.length();r.arm.up.normalize();r.arm.low.normalize()
    r.S=V();r.H=V();r.P=V();r.K=V();r.D=V();r.E=V();r.Q=new T.Quaternion();r.Q2=new T.Quaternion()
    // Things that hang or stand on it, each with its own weight.
    r.loose=[[90,5],[90,5],[70,4],[26,2.2],[26,2.2],[130,6]].map(([k,c])=>({k,c,x:0,v:0}));r.now={after:0,hit:false,foot:0,hurt:0}
  },
  pose({B,rest,legs,buds,arm,loose,now,S,H,P,K,D,E,Q,Q2},s,f){
    const {t,dt,move,wind,strike,hurt,free,alert}=s,glad=step(.5,.72,free),lost=1-step(.25,.5,free),live=strike>0&&strike<1
    // A heavy walk: 1.5 m/s at full speed, two long steps to a round.
    const rate=.62+.53*move,duty=.62,reach=1.5*move*duty/rate;if(move>.004)s.walk+=dt*rate
    const p=s.walk,c0=cos(p*tau),stand=cos((p-.31)*tau),drop=cos((p-.07)*2*tau),breath=sin(t*1.05)
    // The fist goes up slowly, comes down at once, and is hard to pick up again.
    if(live){if(strike>.40)now.after=1}else if(strike>=1)now.after=1;else now.after=wind>.02||free>0?max(0,now.after-dt*4):max(0,now.after-dt/1.15)
    const raise=live?1:strike>=1?0:wind,fall=live?step(.04,.30,strike)*.35+.65*step(.12,.44,strike):strike>=1?1:0,rec=step(0,.80,now.after)
    const lift=step(0,.96,raise),slam=max(fall,live?0:rec),lean=lift*(1-fall),hang=live||strike>=1?0:step(.62,1,wind)
    const hitNow=live&&strike>.42||strike>=1,shock=hitNow&&!now.hit;now.hit=hitNow&&strike>0
    const step_=Math.floor(p*2),thud=move>.25&&step_!==now.foot;now.foot=step_
    const slap=hurt>now.hurt+.15;now.hurt=hurt
    const bow=step(.66,.94,free),gasp=step(.06,.24,free)*(1-step(.44,.62,free)),sway=(1-move)*(1-lift)*(1-slam)
    const shiver=hang*sin(t*39)*.006
    // Body first: it leans back under the weight, then follows the fist down.
    const pitch=-.17*lean+.50*slam+.05*move-.10*hurt-.05*gasp+.13*bow+.012*breath*sway,bend=-.23*lean+.36*slam+.03*move*drop-.12*hurt-.05*gasp+.15*bow-.02*breath
    B.body.position.set(.085*stand*move+.030*sin(t*.42)*sway-.09*lean+.06*slam,rest.body.y-.055*move-.028*drop*move-.03*lean-.255*slam-.05*bow+.008*breath-.02*hurt,-.13*lean+.10*slam-.07*hurt-.05*bow+shiver)
    B.body.rotation.set(pitch,-.27*c0*move-.16*lean+.20*slam+.05*sin(t*.31)*sway,-.060*stand*move-.020*sin(t*.42)*sway+.09*lean-.07*slam+.03*sin(hurt*15)*hurt)
    const scan=(sin(t*.37)*.6+.4*sin(t*.17+2))*sway*(1-alert)*lost
    B.chest.rotation.set(bend,.17*c0*move+.20*scan-.13*lean+.14*slam,.035*stand*move+.05*lean+.02*sin(t*.61)*sway+.05*sin(t*2.3)*glad*(1-bow));B.chest.scale.set(1+.010*breath,1+.006*breath,1+.014*breath)
    // Crown, nest, mushrooms, beard and frame all come late.
    const all=pitch+bend,roll=B.body.rotation.z+B.chest.rotation.z
    for(let i=0;i<6;i++){
      const o=loose[i],want=i===1||i===4?roll:i===3?all+.35*move*sin((p-.1)*tau):all
      if(!dt){o.x=want;o.v=0;continue}
      if(shock)o.v+=i===1?-1.2:i===4?1.6:3.4;if(thud)o.v+=i===1||i===4?(step_%2?.35:-.35):.55;if(slap)o.v-=2
      for(let n=Math.ceil(dt/.02),h=dt/n,j=0;j<n;j++){o.v+=((want-o.x)*o.k-o.v*o.c)*h;o.x+=o.v*h}
    }
    const late=max(-.6,min(.6,loose[0].x-all)),tilt=max(-.6,min(.6,loose[1].x-roll)),swung=max(-.6,min(.6,loose[2].x-all)),hung=max(-.6,min(.6,loose[3].x-all)),slid=max(-.6,min(.6,loose[4].x-roll)),quick=max(-.6,min(.6,loose[5].x-all))
    B.crown.rotation.set(.40*late,0,.45*tilt);B.nest.rotation.set(.35*quick,.02*sin(t*.5),.3*tilt);B.nest.position.y=rest.nest.y+.10*max(0,-quick)+.05*max(0,late)
    B.shroom.rotation.set(.45*quick,0,.4*tilt+.02*sin(t*1.3))
    // The beard hangs straight down, whatever the stump does.
    const mouth=max(live?.8*step(.05,.3,strike)*(1-step(.8,1,strike)):0,.30*lean*hang,.55*gasp,.35*hurt,.22*glad*(1-bow)*(.5+.5*sin(t*5)))
    B.jaw.rotation.set(-.55*all+.6*swung+.30*mouth,0,-.5*roll+.5*tilt);B.jaw.position.y=rest.jaw.y-.10*mouth+.015*glad;B.beard.rotation.set(-.35*all+.8*swung+.04*sin(t*1.05-.8),0,-.3*roll+.05*sin(t*.8)+.5*tilt)
    B.nose.rotation.set(.04*sin(t*1.05-.5),0,0);B.nose.scale.setScalar(1+.05*gasp)
    const frown=lost*max(.35+.35*alert,lean,live||slam>.3?1:0)
    for(let k=1;k>-2;k-=2){const b=k>0?B.browL:B.browR;b.rotation.set(0,0,k*(.34*frown-.30*glad-.32*hurt));b.position.set(rest.browL.x*k,rest.browL.y-.040*frown+.105*glad+.07*gasp+.04*hurt,rest.browL.z)}
    // The great arm: where the shoulder is, then where the fist should be.
    Q.copy(B.body.quaternion);Q2.copy(Q).multiply(B.chest.quaternion)
    P.copy(arm.hub).applyQuaternion(Q).add(B.body.position);S.copy(arm.joint).applyQuaternion(Q2).add(P);S.y+=.004*breath
    H.copy(arm.hang).applyQuaternion(Q2).add(P);E.copy(arm.hang).add(rest.chest).add(B.body.position)
    H.lerp(E,.72);H.z+=-.24*cos((p-.06)*tau)*move+.03*sin(t*.7)*sway-.10*hurt;H.x+=.04*sin(t*.42)*sway+.06*hurt;H.y+=.05*move*(.5+.5*drop)+.012*breath+.02
    if(bow>0){H.x-=.10*bow;H.z-=.12*bow}
    if(lift>0&&(live||wind>0)){
      const way=lift*(1-fall),a=mix(-1.32,1.86,step(0,1,way)),far=mix(1.36,1.16,way)-.22*sin(PI*way)*(live?0:1);D.set(S.x+mix(.26,.02,way)-.20*fall,S.y+sin(a)*far,S.z+cos(a)*far);D.y+=.02*hang*sin(t*2.1);H.lerp(D,live?1:step(0,.18,lift))
    }
    if(slam>0){D.set(.62,.345+.16*sin(PI*step(0,.75,1-rec))*(live?0:1)*rec,1.16);H.lerp(D,live?step(.62,1,fall):strike>=1?1:step(0,.7,rec))}
    H.y=max(.345,H.y)
    // Two bones, with the elbow always out to the side.
    D.subVectors(H,S);let d=D.length();const far=(arm.l1+arm.l2)*.998;if(d>far){D.multiplyScalar(far/d);H.addVectors(S,D);d=far}
    D.multiplyScalar(1/d);K.copy(arm.pole).addScaledVector(D,-arm.pole.dot(D)).normalize()
    const k=(arm.l1*arm.l1-arm.l2*arm.l2+d*d)/(2*d),o=Math.sqrt(max(0,arm.l1*arm.l1-k*k));K.multiplyScalar(o).addScaledVector(D,k).add(S)
    B.armA.position.copy(S);B.armA.quaternion.setFromUnitVectors(arm.up,E.subVectors(K,S).normalize())
    B.armB.position.copy(K);B.armB.quaternion.setFromUnitVectors(arm.low,E.subVectors(H,K).normalize())
    // The knuckles lead on the way down and lie flat on the ground.
    B.fist.position.copy(H);B.fist.quaternion.copy(B.armB.quaternion);Q.identity();B.fist.quaternion.slerp(Q,live?step(.55,1,fall):max(rec,.45*(1-lift)))
    // The branch arm keeps the balance and wears the frame.
    const wave=glad*(1-bow),swing=.20*cos((p-.08)*tau)*move
    B.twigA.rotation.set(-.55*lean+.95*slam+swing+.05*breath*sway-.25*gasp-.10*bow,.10*bow,-.42*lean-.50*slam*(1-rec*.3)+.04*sin(t*.7)-.30*gasp+.25*hurt*sin(hurt*9)-.55*wave)
    B.twigB.rotation.set(-.35*lean-.45*slam-.10*move+.4*swing-.35*wave-.30*bow,-.55*bow-.2*lean,.05*sin(t*.9)-.45*wave+.12*sin(t*6)*wave)
    B.twigH.rotation.set(.12*sin(t*.8)-.3*lean+.3*slam,-.25*bow,.15*sin(t*6-.7)*wave);const grip=.10+.08*sin(t*.9)+.35*slam-.35*lean-.2*glad
    B.fingA.rotation.set(grip+.05*sin(t*1.3),-.12*lean,0);B.fingB.rotation.set(grip*1.1+.05*sin(t*1.3-.5),0,0);B.fingC.rotation.set(grip+.05*sin(t*1.3-1),.12*lean,0)
    const ax=pitch+bend+B.twigA.rotation.x+B.twigB.rotation.x,az=roll+B.twigA.rotation.z+B.twigB.rotation.z;B.frame.rotation.set(max(-1,min(1,-ax*.85))+1.1*hung,.06*sin(t*.6),max(-.8,min(.8,-az*.8))+1.1*slid)
    const kick=.9*swung;B.rootA.rotation.set(-pitch*.7+kick+.05*sin(t*1.4)-.25*move*sin(p*tau),0,.05*sin(t*1.1));B.rootB.rotation.set(-pitch*.7+kick+.05*sin(t*1.2+1)+.25*move*sin(p*tau),0,.05*sin(t*.9+1));B.rootC.rotation.set(-pitch*.7+kick+.05*sin(t*1.3+2),0,.06*sin(t))
    for(let i=0;i<2;i++){const q=legs[i],o=stride(p+q.off,duty,reach,.17*min(1,move*1.6));const roll=o.roll*.38*move;q.leg.set(-q.side*.05*move,o.y+.40*sin(abs(roll)),o.z,roll)}
    // Leaf by leaf the crown wakes up.
    for(let i=0;i<buds.length;i++){const {bone,k}=buds[i],v=step(.50+k,.74+k,free);bone.scale.setScalar(max(.001,v*1.25*(1+.30*sin(min(1,v)*PI))));bone.rotation.set(.10*sin(t*1.5+i),0,.10*sin(t*1.2+i*2)+.5*tilt)}
    f.lamp=.34+.05*sin(t*1.3)+.03*sin(t*9.1)*lost+.60*lean+.45*(live?1:0)+.55*free-.2*hurt
    f.cross=frown;f.shut=max(f.shut,lost*mix(.42+.08*sin(t*.5),.10,max(alert,lean,live?1:0,hurt)));f.wince=hurt>.12&&free<.05||live&&strike>.44&&strike<.6?1:0;f.joy=free>.70?1:0;f.smile=mix(-.3,1,glad);f.blush=0
  }
}
