// Sketch Wolf: a drawing somebody walked away from. The ink stops half way
// down its flank, the guide lines still show, and it hunts in threes.
import {Clay,ticks,path,profile,step,mix,bell,hash,add,unit,cross} from './craft.js'
import {dyesFrom} from './paint.js'
import {Leg,stride,sin,cos,exp,PI,min,max,abs} from './rig.js'

const tau=2*PI,links=6,side=(p,s)=>[p[0]*s,p[1],p[2]]
const stroke=[[0,.665,-.33],[0,.672,-.43],[0,.625,-.56],[0,.585,-.71],[0,.610,-.86],[0,.695,-.98],[0,.800,-1.035]]
const bones={
  body:[null,[0,.62,-.20]],chest:['body',[0,.63,.08]],neck:['chest',[0,.69,.20]],ruff:['neck',[0,.715,.25]],mane:['chest',[0,.66,.17]],head:['neck',[0,.795,.345]],jaw:['head',[0,.795,.455]],tongue:['jaw',[0,.787,.520]],
  earL:['head',[.070,.900,.375]],earR:['head',[-.070,.900,.375]],
  rib0:['neck',[.140,.650,.265]],rib1:['rib0',[.178,.600,.170]],rib2:['rib1',[.200,.560,.055]],
  upFL:[null,[.082,.560,.175]],loFL:[null,[.092,.365,.080]],toFL:[null,[.092,.088,.165]],upFR:[null,[-.082,.560,.175]],loFR:[null,[-.092,.365,.080]],toFR:[null,[-.092,.088,.165]],
  upBL:[null,[.078,.570,-.270]],loBL:[null,[.094,.255,-.415]],toBL:[null,[.094,.080,-.350]],upBR:[null,[-.078,.570,-.270]],loBR:[null,[-.094,.255,-.415]],toBR:[null,[-.094,.080,-.350]]
}
{const p=path(stroke,links);for(let i=0;i<links;i++)bones['tail'+i]=[i?'tail'+(i-1):'body',p[i]]}
export const sketchwolf={
  name:'sketchwolf',fine:[.87,.52],tall:1.06,reach:1.55,radius:.5,hue:0x4f86f0,line:1.05,
  dyes:hue=>dyesFrom(hue,{accent:.40,light:.01,deep:.03}),
  greys:[0x20263e,0xc9d1e2],
  bones,
  face:{eye:[.072,.836,.482],across:[1,.10,-.62],up:[-.06,1,-.16],size:[.037,.041],mouth:[.7,9,.02,.95]},
  build(m,fine){
    const clay=new Clay(.05)
    clay.ball('chest',[0,.605,.125],[.098,.150,.150],{turn:[.25,0,0]}).limb('chest',[0,.640,.08],[0,.668,-.10],.092,.074).limb('body',[0,.668,-.10],[0,.660,-.27],.072,.078).ball('body',[0,.640,-.285],[.078,.092,.105])
      .ball('upF*',[.070,.565,.165],[.044,.115,.070],{both:true,turn:[-.25,0,0]}).ball('upB*',[.066,.560,-.270],[.048,.125,.092],{both:true,turn:[.30,0,0]})
      .limb('neck',[0,.665,.17],[0,.775,.330],.098,.078,{k:.07})
    m.skin(clay,ticks(fine,-.165,.029,.165),ticks(fine,.405,.031,.86),ticks(fine,-.43,.036,.10,.034,.43),{soft:.03})
    // A young head: high brow, wide cheeks, a fine straight nose.
    const head=new Clay(.04)
    head.ball('head',[0,.836,.398],[.116,.100,.112]).ball('head',[.066,.800,.412],[.054,.046,.060],{both:true,k:.04}).limb('head',[0,.816,.480],[0,.804,.585],.055,.037,{k:.045}).ball('head',[0,.826,.495],[.032,.030,.055],{k:.04}).ball('head',[0,.8240,.6160],[.0230,.0175,.0165],{k:.006,tone:[1,0,0]}).limb('neck',[0,.740,.300],[0,.795,.350],.080,.080,{k:.05})
    head.q.forEach(o=>{if(o.bone==='headL'||o.bone==='headR')o.bone='head'})
    m.skin(head,ticks(fine,-.147,.0215,.147),ticks(fine,.655,.034,.74,.0210,.955),ticks(fine,.21,.038,.33,.0215,.655),{soft:.02})
    // The lower jaw hangs on its own bone.
    const jaw=new Clay(.02)
    jaw.limb('jaw',[0,.783,.445],[0,.776,.566],.036,.0255)
    m.skin(jaw,ticks(fine,-.055,.0185,.055),ticks(fine,.735,.0185,.835),ticks(fine,.40,.028,.64),{kind:4})
    m.part(false,()=>{
      m.leaf(m.count(4,3),m.count(8,5),(u,v)=>{const x=(u-.5)*2,w=.0165*(1-.75*v**4);return [x*w,.8045+.004*x*x-.055*max(0,v-.55)**1.5*2,.490+.135*v]},{kind:5,thick:()=>.004,bone:'tongue'})
      for(const s of [1,-1])m.turned([s*.0225,.793,.556],[0,-1,.10],[[0,.0062],[.010,.0046],[.022,0]],5,{kind:6,bone:'head'})
    })
    const brush=(p,bone,w,o={})=>m.strand(path(p,m.count(5,3)),t=>w*(.62+.55*sin(PI*min(1,t*.9+.1)))*(1-t)**.72,{sides:m.count(6,4),flat:.42,kind:3,bone,...o})
    for(const [q,s] of [['L',1],['R',-1]]){
      m.leaf(m.count(6,4),m.count(8,5),(u,v)=>{const x=(u-.5)*2,w=.050*(1-v)**.60*(1+.25*sin(PI*v))+.0008;return [s*(.068+.030*v)+x*w,.885+.185*v-.010*x*x*(1-v),.378-.030*v-.036*(1-x*x)*(1-v*.6)+.012]},{kind:9,thick:(u,v)=>.009*(1-v*.6)*(.35+.65*sin(PI*u)),bone:'ear'+q,ao:(u,v)=>mix(.62,1,min(1,v*2))})
      const leg=(n,pts,rows)=>{const p=path(pts,m.count(13,8)),k=bones['lo'+n+q][1][1],a=bones['to'+n+q][1][1]
        m.strand(p.map(o=>side(o,s)),profile(rows),{sides:m.count(8,6),kind:10,seat:clay,melt:.035,up:[1,0,0],flat:t=>mix(1.35,1.05,min(1,t*2)),bone:(t,o)=>{const e=step(k+.045,k-.045,o[1]),b=step(a+.030,a-.012,o[1]);return [['up'+n+q,1-e],['lo'+n+q,e*(1-b)],['to'+n+q,e*b+.0001]]}})}
      leg('F',[[.074,.600,.170],[.088,.470,.125],[.092,.365,.092],[.092,.220,.128],[.092,.095,.160],[.092,.035,.172]],[[0,.030],[.26,.043],[.45,.034],[.70,.0245],[.86,.0265],[1,.026]])
      leg('B',[[.068,.600,-.275],[.090,.430,-.215],[.095,.335,-.305],[.094,.250,-.402],[.094,.150,-.380],[.094,.035,-.345]],[[0,.034],[.24,.056],[.46,.037],[.62,.0285],[.80,.0235],[1,.026]])
      // Tips at the elbow, the hock and the cheek, each one flick of the brush.
      for(const [b,p,d,w] of [['loF'+q,[.092,.395,.080],[.010,-.030,-.120],.026],['loF'+q,[.094,.340,.082],[.006,-.050,-.080],.021],['loB'+q,[.094,.290,-.395],[.004,.012,-.085],.020],['upB'+q,[.098,.500,-.330],[.012,-.050,-.120],.030],['upB'+q,[.098,.420,-.285],[.010,-.060,-.085],.024],
        ['head',[.090,.815,.375],[.070,-.012,-.085],.030],['head',[.084,.778,.385],[.062,-.052,-.070],.028]]){
        const e=add(p,d),c=[mix(p[0],e[0],.5)+.006,mix(p[1],e[1],.5)+.012,mix(p[2],e[2],.5)];brush([p,c,e].map(o=>side(o,s)),b,w,{up:[0,1,.2]})}
    }
    // Paws a size too big: it has not finished growing either.
    const paws=new Clay(.018);paws.floor=.002
    for(const [n,x,z] of [['F',.092,.178],['B',.094,-.338]]){
      paws.ball('to'+n+'*',[x,.030,z],[.040,.036,.052]).limb('to'+n+'*',[x,.045,z-.004],[x,.085,z-.014],.029,.024)
      for(const a of [-1,0,1])paws.ball('to'+n+'*',[x+a*.024,.017,z+.046-.008*abs(a)],[.0165,.021,.026],{k:.012})
    }
    m.skin(paws,[...ticks(fine,-.150,.0165,-.038),...ticks(fine,.038,.0165,.150)],ticks(fine,-.014,.0165,.12),[...ticks(fine,-.410,.021,-.250),...ticks(fine,.105,.021,.265)],{kind:10,soft:.02})
    // The ruff: two rings of locks, the lower one longer, and a bib.
    const d=unit([0,.60,.80]),up=[0,.80,-.60]
    const ring=(bone,c,r,n,long,w,turn,lift)=>{for(let i=0;i<n;i++){
      const a=(i+turn)/n*tau,e=[sin(a),up[1]*cos(a),up[2]*cos(a)],k=1+.35*(hash(i*3+n)-.5)-.10*cos(a),l=long*k*(1+.20*max(0,-cos(a)))
      const p=add(c,e,r*.72),o=add(add(c,e,r+.018+lift*.55),d,-l*.36),t=add(add(add(c,e,r+lift+.030*hash(i)),d,-l),[0,-1,0],.050*l/long*abs(sin(a)))
      brush([p,add(add(c,e,r*1.02),d,-l*.10),o,t],bone,w*(.85+.3*hash(i+n*2)),{up:cross(e,d),seat:clay,melt:.02})
    }}
    ring('mane',[0,.660,.215],.090,m.count(12,9),.205,.062,.5,.088)
    ring('ruff',[0,.748,.318],.076,m.count(11,8),.112,.052,0,.066)
    // A strip of torn paper, wound once and tied at the side.
    const at=v=>{const a=v*tau+1.9,r=.146-.034*max(0,cos(a))+.008*sin(a*2+1)+.010*bell(v-.02,.06);return [add(add([0,.690,.242],[sin(a),up[1]*cos(a),up[2]*cos(a)],r),d,.012*sin(a+.6)),a]}
    m.leaf(m.count(3,2),m.count(26,15),(u,v)=>{const [p,a]=at(v),x=(u-.5)*2,w=.030+.004*sin(v*31)+.003*sin(v*67);return add(add(p,d,x*w),[sin(a),up[1]*cos(a),up[2]*cos(a)],-.010*x)},{kind:2,thick:()=>.0035,bone:'neck'})
    for(const [k,l] of [[0,1],[1,.62]]){
      const line=path(k?[[.140,.645,.268],[.172,.590,.242],[.188,.510,.205],[.182,.445,.155]]:[[.140,.650,.265],[.180,.605,.185],[.196,.570,.065],[.222,.525,-.060],[.226,.540,-.150]],24)
      m.leaf(m.count(4,3),m.count(k?9:14,k?6:8),(u,v)=>{const i=min(23,Math.floor(v*24)),p=line[i].map((a,e)=>mix(a,line[i+1][e],v*24-i)),x=(u-.5)*2,w=.026*(.62+.5*step(0,.25,v))+.004*sin(v*29+k);return [p[0]+.006*x,p[1]+x*w,p[2]-(v>.99?.030*abs(sin(u*7.5)):0)]},{kind:2,thick:()=>.003,tone:[1,0,0],bone:(u,v)=>{const q=v*l*2.4;return q<1?[['rib0',1-q*.6],['rib1',q*.6+.001]]:q<1.6?[['rib1',.9-(q-1)],['rib2',.1+(q-1)]]:[['rib2',1]]},flow:(u,v)=>.05*v*v})
    }
    m.turned([.136,.652,.262],unit([1,.1,.25]),[[-.012,0],[-.008,.020],[.006,.026],[.018,.018],[.022,0]],m.count(9,6),{kind:2,bone:'neck',shape:q=>1+.12*sin(q*3)})
    // The tail is one stroke: pressed, dragged, and lifted off the paper.
    const p=path(stroke,m.count(30,17)),who=t=>{const k=min(links-1,max(0,t*links-.5)),i=min(links-2,Math.floor(k)),e=step(0,1,k-i);return [['tail'+i,1-e],['tail'+(i+1),e]]}
    m.strand(p,profile([[0,.030],[.10,.034],[.34,.066],[.60,.050],[.82,.020],[1,0]]),{sides:m.count(11,7),flat:.82,kind:11,up:[1,0,0],seat:clay,melt:.02,bone:who,wave:(q,t)=>1+.10*sin(q*5+t*4)*step(.15,.4,t)})
    // Hairs that left the brush on their own.
    m.part(false,()=>{for(const [a,b,x,y] of [[.30,.62,.045,-.085],[.36,.74,-.050,-.070],[.46,.86,.040,.075],[.52,.93,-.030,-.055],[.24,.50,.0,.085],[.66,1,.022,.045]]){
      const g=t=>{const k=t*(p.length-1),i=min(p.length-2,Math.floor(k));return p[i].map((o,e)=>mix(o,p[i+1][e],k-i))},c=g(a),e=g(b)
      m.strand(path([c,add(g(mix(a,b,.5)),[x*.75,y*.85,0]),add(e,[x,y,0])],m.count(7,4)),t=>.022*(1-t)**.8,{sides:5,flat:.6,kind:11,up:[1,0,0],tone:[1,0,0],bone:t=>who(mix(a,b,t))})}})
  },
  tools:`
// The coat as it was drawn: ink on the back, colour on the side, bare paper
// where the drawing was left. ink comes back for the locks that grow on it.
vec3 drawn(vec3 r,vec3 n,out float bare){
  float streak=cloud(vec3(r.x*16.,r.y*52.,r.z*4.)),w=cloud(r*vec3(11.,7.,9.)),fibre=cloud(r*vec3(70.,26.,70.)),done=smoothstep(.25,.95,tide.x);
  float on=smoothstep(-.035,.035,r.z+.075+.30*(streak-.5)+.10*(w-.5)+done*.75+.12*smoothstep(.62,.72,r.y));
  vec3 paper=mix(vec3(1.,.975,.93),dye[2],.30),ink=mix(dye[1]*.40,dye[1]*.72,fibre*.6);
  vec3 coat=mix(dye[0],mix(dye[0],dye[2],.45),smoothstep(.62,.46,r.y+.10*(w-.5)));
  coat=mix(coat,ink,smoothstep(.35,.60,n.y+.55*(streak-.5)+.3*(w-.5)));
  coat=mix(coat,paper,smoothstep(-.35,-.65,n.y+.25*(w-.5)));
  bare=1.-on;return mix(paper,coat,on)*(.94+.09*fibre);
}
float pencil(float d,float w,float n){return cut(abs(d)-w*(.35+1.1*n))*step(.22,n);}
`,
  marks:`
    if(kind<.5||kind>8.5&&kind<10.5){
      bool leg=kind>9.5,ear=kind>8.5&&!leg;float bare,n1=cloud(r*31.),w=cloud(r*vec3(14.,9.,14.));c=drawn(r,vTurn,bare);
      vec3 ink_=mix(dye[1]*.34,dye[1]*.62,.5*n1),paper=mix(vec3(1.,.975,.93),dye[2],.30),lead=mix(dye[1]*.75,dye[0],.25);
      if(kind<.5&&r.z<.33){
        // Guide lines nobody rubbed out: two rounds, an axis, some shading.
        float sidely=smoothstep(.30,.55,abs(vTurn.x));
        for(int i=0;i<2;i++){
          vec2 q=i==0?vec2(r.z-.135,r.y-.590):vec2(r.z+.270,r.y-.595);float a=atan(q.y,q.x),l=length(q*vec2(1.,.92));
          float m_=max(pencil(l-(i==0?.098:.090)-.004*sin(a*2.+1.),.0016,n1),pencil(l-(i==0?.104:.097)-.006*sin(a+2.),.0012,1.-n1));
          c=mix(c,mix(lead,dye[2],i==0?.75*(1.-bare):0.),m_*sidely*.85);
        }
        float hatch=abs(fract((r.z*.8+r.y+.006*n1)*46.)-.5)-.36;
        float zone=smoothstep(.05,-.30,vTurn.y+.35*(w-.5))*bare+smoothstep(-.20,-.34,r.z)*bare*step(w,.56)*.8;
        c=mix(c,lead,cut(-hatch*.022)*step(.35,zone)*step(.3,n1)*.8);
      }
      if(kind<.5&&r.z>.33&&r.y>.70){
        // The mask: a dark cap that runs down the nose, and a flick behind each eye.
        float x=abs(r.x),y=r.y,j=.010*(n1-.5)+.012*(w-.5);c=mix(c,paper,.92);
        float cap=cut(.890-.42*(clamp(x,.030,.080)-.030)+.75*max(0.,x-.080)-y+j),stripe=cut(x-.0125-.28*max(0.,y-.838)+j*.5)*smoothstep(-.2,.0,vTurn.y)*cut(r.z-.578+.5*x+j);
        float flick=cut(abs(y-.812-.32*(x-.080)+.28*max(0.,.44-r.z))-.55*max(0.,x-.086)+j*.4);
        float side_=smoothstep(.375,.345,r.z+.02*n1);c=mix(c,mix(dye[0],ink_,.15),side_*(1.-cap));
        c=mix(c,ink_,max(cap,max(stripe,flick)));
        vec2 b=vec2(x-.048,y-.9060);c=mix(c,paper,cut(length(b/vec2(.0135,.0085))-1.));
        c=mix(c,vec3(.72,.30,.36)*.6,smoothstep(-.55,-.8,vTurn.y)*smoothstep(.48,.50,r.z)*step(r.y,.80));
        float snub=cut(length((r-vec3(0.,.8240,.6215))/vec3(.0250,.0185,.0200))-1.);c=mix(c,vec3(.055,.045,.075),snub);shine=.8*snub;
      }
      if(leg){
        // Dipped in the pot up to the knee; the hind pair was only begun.
        float hind=step(r.z,-.10),done=smoothstep(.25,.95,tide.x),dip=r.y+.09*(cloud(vec3(r.x*60.,r.y*7.,r.z*60.))-.5);
        c=mix(c,mix(dye[0],paper,.35*hind*(1.-done)),smoothstep(.50,.40,r.y)*(1.-hind*(1.-done))*.8);
        c=mix(c,ink_,smoothstep(.016,-.016,dip-mix(.255,.120+.10*done,hind)));
        c=mix(c,lead,hind*(1.-done)*cut(-(abs(fract((r.y+r.z*.6)*42.)-.5)-.37)*.024)*step(.5,n1)*step(.15,r.y)*step(r.y,.42)*.75);
        float toe=abs(abs(abs(r.x)-.093)-.0125);c=mix(c,mix(dye[4],paper,.35),cut(toe-.0012)*step(r.y,.030)*step(.0,r.z<0.?r.z+.312:r.z-.204)*.8);
      }
      if(ear){float e=abs(vPart.y-.5)*2.,in_=step(.25,vTurn.z)*cut(e-.62+.35*vPart.z);c=mix(dye[0],ink_,smoothstep(.30,.62,vPart.z+.35*(n1-.5)));c=mix(c,mix(paper,dye[3],.30),in_);c=mix(c,lead,in_*cut(abs(fract(vPart.z*7.+vPart.y*3.)-.5)-.09)*.7*step(.3,n1));}
      if(!leg&&!ear&&r.z<.33)keep=.10*(1.-bare);
    }else if(kind<2.5){
      // Ruled paper with a torn edge.
      float e=min(vPart.y,1.-vPart.y),n=cloud(r*70.),tear=cut(e-.10-.12*(n-.4));vec3 paper=vec3(1.,.965,.88);
      c=mix(paper,mix(dye[0],paper,.35),cut(abs(fract(vPart.z*(vTone.r>.5?13.:26.))-.5)-.075));
      c=mix(c,mix(dye[3],vec3(.95,.35,.40),.4),cut(abs(vPart.y-.74)-.045));c=mix(c,vec3(1.),tear);c*=.95+.08*n;keep=.34;wash=.12;
    }else if(kind<3.5){
      // Wet at the point, dry where the lock leaves the coat.
      float bare,t=vPart.z,hair=sin(vPart.y*38.+t*5.)*.5+.5;c=drawn(r,vTurn,bare);bool face_=r.z>.31&&r.y>.74;
      vec3 paper=mix(vec3(1.,.975,.93),dye[2],.30);if(face_)c=paper;else if(r.z>.0&&r.y>.50)c=mix(mix(dye[0],dye[2],.35),paper,smoothstep(.02,-.10,r.y-.70+.4*max(0.,.26-r.z)));
      c=mix(c,dye[0],smoothstep(.10,.45,t)*.5);c*=.86+.18*step(.12,hair);c=mix(c,mix(dye[1]*.30,dye[1]*.55,hair*.5),smoothstep(.50,.62,t+.24*(hair-.5)));shine=.25;keep=.05;
    }else if(kind<4.5){
      c=mix(vec3(1.,.975,.93),dye[2],.30);c=mix(c,vec3(.36,.13,.20),smoothstep(.45,.65,vTurn.y));
    }else if(kind<5.5){c=mix(vec3(1.,.50,.55),vec3(.92,.34,.44),smoothstep(.10,.0,abs(vPart.y-.5)));}
    else if(kind<6.5)c=vec3(1.,.99,.95);
    else{
      float t=vPart.z,q=vPart.y*6.283,hair=cloud(vec3(cos(q)*6.,sin(q)*6.,t*2.2+vTone.r*4.)),dry=smoothstep(.56,.66,hair+.42*(t-.60));if(vTone.r>.5){t=mix(.45,1.,t);dry=0.;}
      c=mix(mix(dye[1]*.30,dye[1]*.60,hair*.7),mix(dye[0],dye[1],.25),smoothstep(.40,.92,t+.2*(hair-.5)));c=mix(c,dye[3],smoothstep(.80,1.,t)*.8);
      c=mix(c,mix(dye[2],vec3(1.),.45),dry*.85);c*=.90+.18*hair;keep=.16*smoothstep(.5,1.,t);shine=.3*(1.-dry);
    }`,
  pace:4.2,
  wire(r){
    // Moment of landing in a trot and in a run, as shares of one round.
    r.legs=[['FL',0,-.42],['BR',-.02,-.12],['FR',-.5,-.54],['BL',-.52,0]].map(([n,trot,run])=>({leg:new Leg(r,'body','up'+n,'lo'+n,'to'+n,-1),front:n[0]==='F',side:n[1]==='L'?1:-1,trot,run}))
    r.tail=Array.from({length:links},(_,i)=>r.B['tail'+i]);r.fold=0;r.turn=0
  },
  pose(rig,s,f){
    const {B,rest,legs,two,tail,u}=rig,{t,dt,move,wind,strike,hurt,free,alert}=s,glad=step(.5,.70,free),lost=1-step(.25,.5,free),live=strike>0&&strike<1
    const w=wind*(1-step(0,.12,strike)),still=(1-step(.02,.25,move))*(1-w)*(live?step(.85,1,strike):1),run=step(.55,.95,move)
    // Trot below half speed, then a run with all four feet off the ground.
    const rate=1.15+1.55*move,duty=mix(mix(.60,.44,min(1,move*2)),.30,run),reach=4.2*move*duty/rate;if(move>.004)s.walk+=dt*rate
    const p=s.walk,bob=sin((p*2+.10)*tau)*move*(1-run),swing=cos((p-.20)*tau)*run,coil=cos((p-.92)*tau)*run
    // The landing stays in the legs a moment longer than the blow lasts.
    const ground=step(.66,.86,strike);if(live||strike>=1)rig.fold=ground;else rig.fold*=dt?exp(-6.5*dt):0
    const fold=rig.fold,fly=live?step(0,.16,strike)*(1-ground):0,nose=live?mix(-.42,.30,step(.12,.72,strike)):0
    const breath=sin(t*1.9),hop=glad*(1-step(.76,.84,free))*abs(sin((free-.55)*PI*8)),bow=step(.78,.92,free),pant=bow*sin(t*15)
    const shiver=w*step(.45,.9,wind)*sin(t*34)
    B.body.position.set(.014*shiver,rest.body.y-.035*move+.018*bob+.030*coil*-1+.004*breath*still-.015*w-.135*fold+.02*fly+.16*hop+.010*bow-.05*hurt-.012*alert*still*lost,rest.body.z-.085*w-.07*bow-.09*hurt+.03*fly-.02*fold)
    B.body.rotation.set(.47*w+.50*bow+nose*fly+.10*fold-.11*swing+.02*bob-.12*hurt-.14*hop,.05*sin(p*tau)*move*(1-run)+.05*shiver+.12*sin(t*9)*glad*(1-bow*.4),.03*sin(p*tau)*move*(1-run)+.06*sin(hurt*14)*hurt)
    B.chest.rotation.set(.13*coil-.10*w-.14*bow-.10*fly+.16*fold+.012*breath*still,0,0);B.chest.scale.set(1+.012*breath,1+.006*breath,1)
    // Looks about, nose low, as if following a line.
    const calm=still*(1-alert)*lost,sniff=calm*step(.2,.8,sin(t*.47+1)),want=calm*.60*Math.tanh(3*sin(t*.61));rig.turn+=(want-rig.turn)*(dt?1-exp(-5*dt):1);const look=rig.turn
    B.neck.rotation.set(.34*sniff-.24*w-.22*bow+.10*swing-.04*bob+.10*move-.10*alert*lost*(1-w)-nose*.45*fly+.10*fold-.24*hurt,look*.45+.22*sin(hurt*9)*hurt,0)
    B.head.rotation.set(.16*sniff-.16*w-.18*bow+.06*swing-.05*move-.05*fly+.02*sin(t*1.9-.7)*still+.03*sin(t*7)*sniff+.24*hurt,look*.55,.13*sin(t*.37)*calm+.20*sin(t*2.2)*glad*bow+.16*sin(hurt*13)*hurt)
    const flat=max(w,fly*.9,hurt*.9,glad*.35*(1-bow*.5)),perk=alert*(1-flat)*(1-glad)
    for(let i=0;i<2;i++){const {k,ear}=two[i],tw=max(0,sin(t*1.3+k*1.9)-.88)*5*still;ear.rotation.set(-1.05*flat-.22*move*(1-perk)-.10*(1-perk)*lost+.10*perk,k*(.55*flat+.35*tw-.12*perk),k*(-.38*flat-.16*(1-perk)-.10*tw+.03*perk));ear.scale.y=1+.06*perk}
    const bristle=max(alert*lost*.85,w)*(1-fly)+.25*hurt,ruf=1+.20*bristle+.010*breath
    B.ruff.scale.set(ruf,ruf,1);B.mane.scale.set(1+.15*bristle,1+.15*bristle,1);B.ruff.rotation.x=.05*bob-.06*swing;B.mane.rotation.x=.06*swing
    const open=max(live?.62*step(0,.12,strike)*(1-step(.70,.80,strike)):0,.10*w+.05*w*sin(t*31),glad*.40+.05*pant,hurt*.22)
    B.jaw.rotation.x=open;const lick=glad;B.tongue.scale.set(mix(.5,1,lick),1,mix(.30,1.12,lick));B.tongue.rotation.x=.12*pant*lick+.10*lick
    for(let i=0;i<4;i++){
      const q=legs[i],o=stride(p+mix(q.trot,q.run,run),duty,reach,(q.front?.115:.095)*min(1,move*1.6)*(1+.25*run));let x=-q.side*.020*move,y=o.y,z=o.z,r=o.roll*min(1,move*1.5)
      if(q.front){z+=.150*w+.155*bow-.02*hurt;x+=q.side*(.035*w+.045*bow);z=mix(z,.345-.04*q.side,fly);y=mix(y,.235+.03*q.side,fly);r=mix(r,-.55,fly);z=mix(z,.115+.03*q.side,fold);y=mix(y,0,fold)}
      else{z+=-.020*w;x+=q.side*.018*w;z=mix(z,-.300-.05*q.side,fly);y=mix(y,.115,fly);r=mix(r,1.15,fly);z=mix(z,.170-.03*q.side,fold);y=mix(y,0,fold);r=mix(r,0,fold)}
      if(hop>0){y+=.15*hop;r+=.4*hop}
      q.leg.set(x,max(0,y),z,r)
    }
    // The stroke of the tail follows late, joint by joint.
    const wag=glad*sin(t*13),cock=.20*w-.02*bow-.05*move+.02*alert
    for(let i=0;i<links;i++){
      const a=t*(1.7+3.2*move)-i*.75,k=.035+.018*i
      tail[i].rotation.set((i<1?.55*w+.30*bow+.30*alert*lost*(1-w)+.28*move:i<4?cock:-.05*w)-B.body.rotation.x*(i<1?.8:0)+sin(a)*k*(1-.4*w)+(fly?.16*fly*sin(strike*5-i*.6):0)-.10*coil*(i>0?.6:0)-.22*hurt*(i<2?1:0),cos(a*.62+.5)*k*(1.6*still+.5)+wag*(i<1?.45:.17)+.10*w*sin(t*5-i*.7),.02*sin(a))
    }
    const gust=min(1,move+fly);B.rib0.rotation.set(.05*sin(t*2.1)+.10*gust*sin(t*11)+.30*gust+.30*w-(B.body.rotation.x+B.neck.rotation.x)*.7,-.10*gust+.05*sin(t*1.3),.10*sin(t*1.7));B.rib1.rotation.set(.10*sin(t*2.1-.9)+.16*gust*sin(t*11-1)+.22*gust,.10*sin(t*1.6),0);B.rib2.rotation.set(.13*sin(t*2.1-1.8)+.22*gust*sin(t*11-2)+.10*gust,.12*sin(t*1.6-1),0)
    u.stream.value.set(0,.04*gust,-.10*gust)
    f.cross=lost*max(.40+.40*alert,w,live?1:0);f.shut=max(f.shut,lost*(1-alert)*.14*(1-w));f.wince=hurt>.15&&free<.05?1:0;f.joy=free>.66?1:0;f.blush=mix(.12,.85,glad)
    if(alert>.3){f.x*=.15;f.y=.05}else f.x=look*.7
  }
}
