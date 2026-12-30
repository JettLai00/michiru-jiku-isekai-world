// Ribbon fox: it found the end of a ribbon once and has worn it ever since.
import {Clay,ticks,path,profile,step,mix,bell,hash} from './craft.js'
import {dyesFrom} from './paint.js'
import {Leg,stride,sin,cos,PI,min,max,abs} from './rig.js'

const tau=2*PI,links=7
const bones={
  body:[null,[0,.255,-.13]],chest:['body',[0,.265,.03]],neck:['chest',[0,.305,.10]],head:['neck',[0,.385,.150]],earL:['head',[.062,.465,.130]],earR:['head',[-.062,.465,.130]],
  upFL:[null,[.045,.215,.085]],loFL:[null,[.047,.115,.092]],toFL:[null,[.047,.022,.085]],upFR:[null,[-.045,.215,.085]],loFR:[null,[-.047,.115,.092]],toFR:[null,[-.047,.022,.085]],
  upBL:[null,[.048,.225,-.135]],loBL:[null,[.052,.115,-.185]],toBL:[null,[.052,.022,-.155]],upBR:[null,[-.048,.225,-.135]],loBR:[null,[-.052,.115,-.185]],toBR:[null,[-.052,.022,-.155]]
}
for(let i=0;i<links;i++)bones['tail'+i]=[i?'tail'+(i-1):'body',[0,.285+.035*sin(i*.5),-.215-i*.115]]
export const ribbonfox={
  name:'ribbonfox',fine:[.87,.48],tall:.62,reach:1.35,radius:.27,hue:0xff8a5c,line:.78,
  dyes:hue=>dyesFrom(hue,{accent:.42,light:.03,deep:-.04}),
  bones,
  face:{eye:[.060,.392,.238],across:[1,.10,-.60],up:[-.10,1,-.10],size:[.027,.033],mouth:[.3405,.262,.0165,0]},
  build(m,fine){
    const clay=new Clay(.045)
    clay.ball('chest',[0,.262,.045],[.070,.084,.088]).limb('body',[0,.262,.02],[0,.268,-.12],.064,.066).ball('body',[0,.264,-.140],[.068,.080,.078]).ball('upF*',[.040,.235,.070],[.030,.062,.044],{both:true}).ball('upB*',[.044,.235,-.140],[.034,.072,.056],{both:true})
      .limb('neck',[0,.285,.085],[0,.345,.125],.056,.050).ball('chest',[0,.275,.112],[.046,.058,.034],{tone:[0,1,0],k:.03}).ball('neck',[0,.318,.142],[.040,.034,.028],{tone:[0,1,0],k:.03})
      .ball('head',[0,.392,.165],[.098,.082,.086]).ball('head',[.066,.366,.170],[.044,.036,.044],{both:true,k:.03,tone:[0,.8,0]}).limb('head',[0,.368,.222],[0,.352,.276],.042,.019,{k:.035,tone:[0,.8,0]}).ball('head',[0,.3645,.292],[.0145,.0110,.0105],{k:.006,tone:[1,0,0]})
    clay.q.forEach(o=>{if(o.bone==='headL'||o.bone==='headR')o.bone='head'})
    m.skin(clay,ticks(fine,-.135,.0172,.135),ticks(fine,.145,.0185,.30,.0165,.50),ticks(fine,-.25,.021,.04,.0165,.33),{soft:.02})
    for(const [q,s] of [['L',1],['R',-1]]){
      m.leaf(m.count(7,5),m.count(8,5),(u,v)=>{const x=(u-.5)*2,w=.047*(1-v)**.62*(1-.0*v)+.0008;return [s*(.058+.040*v)+x*w,.445+.150*v-.012*x*x*(1-v),.140-.030*v-.034*(1-x*x)*(1-v*.6)+.010]},{kind:9,thick:(u,v)=>.009*(1-v*.6)*(.35+.65*sin(PI*u)),bone:'ear'+q,ao:(u,v)=>mix(.62,1,min(1,v*2))})
      const leg=(n,pts,rows)=>{const p=path(pts,m.count(12,8)),k=pts[2][1],a=pts[3][1];m.strand(p.map(o=>[o[0]*s,o[1],o[2]]),profile(rows),{sides:m.count(8,6),kind:10,seat:clay,melt:.02,up:[1,0,0],bone:(t,o)=>{const e=step(k+.022,k-.022,o[1]),b=step(a+.022,a-.010,o[1]);return [['up'+n+q,1-e],['lo'+n+q,e*(1-b)],['to'+n+q,e*b+.0001]]}})
        m.turned([s*pts[4][0],.001,pts[4][2]+.010],[0,1,0],[[0,0],[.001,.017],[.009,.0235],[.020,.0215],[.030,.013],[.034,0]],m.count(10,8),{kind:10,bone:'to'+n+q,shape:qq=>1+.22*max(0,sin(qq))})}
      leg('F',[[.040,.245,.075],[.045,.175,.088],[.047,.115,.092],[.047,.045,.085],[.047,.016,.088]],[[0,.030],[.3,.026],[.55,.0185],[.85,.0155],[1,.017]])
      leg('B',[[.040,.245,-.135],[.050,.180,-.125],[.052,.115,-.185],[.052,.045,-.158],[.052,.016,-.152]],[[0,.040],[.3,.036],[.55,.0185],[.85,.0155],[1,.017]])
    }
    // The tail: a plume, a gold ring, a bow, and two long ribbons.
    const at=z=>{const k=min(links-1.001,max(0,(-.215-z)/.115)),i=Math.floor(k),e=k-i;return i>=links-1?[['tail'+(links-1),1]]:[['tail'+i,1-e],['tail'+(i+1),e]]}
    m.strand(path([[0,.268,-.185],[0,.286,-.23],[0,.302,-.29],[0,.312,-.36]],m.count(9,6)),profile([[0,.022],[.45,.052],[.8,.040],[1,.018]]),{sides:m.count(10,7),kind:0,seat:clay,melt:.015,tone:t=>[0,.7*step(.5,.9,t),0],bone:(t,p)=>at(p[2])})
    m.turned([0,.3105,-.352],[0,.12,-1],[[0,.014],[0,.021],[.004,.0245],[.014,.0245],[.018,.021],[.018,.014]],m.count(12,8),{kind:1,bone:at(-.36)})
    for(const s of [1,-1])m.leaf(m.count(4,3),m.count(7,5),(u,v)=>{const x=(u-.5)*2,o=sin(PI*(.06+.88*v))*.036;return [s*(.006+.082*v),.322+x*o+.028*v,-.372-.022*sin(v*PI)-.010*x*x]},{kind:2,thick:()=>.004,bone:at(-.37),flow:(u,v)=>.04*v})
    m.turned([0,.322,-.366],[0,0,-1],[[0,0],[.002,.012],[.010,.016],[.018,.012],[.021,0]],m.count(8,6),{kind:2,bone:at(-.37)})
    for(const s of [1,-1])m.leaf(m.count(4,3),m.count(26,13),(u,v)=>{const x=(u-.5)*2,z=-.372-(.66-.10*(s<0))*v,w=(.010+.026*step(0,.18,v))*(1+.10*sin(v*9)),fork=v>.985?-.035*(1-abs(x)):0;return [s*(.008+.045*v)+x*w*.62,.318+.035*sin(v*3+s*.5)-.02*v+x*w*.80*s,z-fork]},{kind:2,thick:()=>.0032,bone:(u,v)=>at(-.372-.66*v),flow:(u,v)=>.10*v*v,tone:[s>0?0:1,0,0]})
  },
  marks:`
    if(kind<.5||kind>8.5){
      float n=cloud(r*20.),fur=cloud(r*vec3(190.,190.,60.));bool leg=kind>9.5,ear=kind>8.5&&!leg;
      vec3 cream=vec3(1.,.975,.93),coat=mix(dye[0],dye[2],.10+.16*n);
      coat=mix(coat,mix(dye[0],dye[1],.45),smoothstep(.45,.95,vTurn.y+.2*(n-.5))*step(r.z,.12)*.6);
      c=mix(coat,cream,smoothstep(.35,.65,vTone.g));if(kind<.5)c=mix(c,vec3(.10,.05,.10),cut(length((r-vec3(0.,.3665,.293))/vec3(.0155,.0105,.016))-1.));
      if(!leg&&!ear){
        c=mix(c,cream,smoothstep(-.25,-.65,vTurn.y)*step(r.y,.33)*.9);
        if(r.z>.12&&r.y>.33){ // cheeks and two pale brows
          float cheek=cut(r.y-.366+.30*abs(abs(r.x)-.052)-.012*(n-.5)-.10*(r.z-.2));c=mix(c,cream,cheek*(1.-vTone.r));
          vec2 b=vec2(abs(r.x)-.045,r.y-.448);c=mix(c,cream,cut(length(b/vec2(.014,.009))-1.));
          vec2 p=vec2(r.x,r.y-.456);c=mix(c,dye[3],cut(abs(p.x)*1.5+abs(p.y)*.75-.0125)*step(.15,r.z));}
      }
      if(leg)c=mix(coat,mix(dye[1]*.42,vec3(.16,.08,.12),.4),smoothstep(.115,.075,r.y+.02*(n-.5)));
      if(ear){float in_=(1.-smoothstep(.20,.34,abs(vPart.y-.5)+.12*vPart.z))*step(.3,vTurn.z);c=mix(c,cream,in_*.85);c=mix(c,mix(dye[1]*.42,vec3(.16,.08,.12),.4),smoothstep(.55,.72,vPart.z+.08*(n-.5)));}
      c*=.94+.08*fur;
    }else if(kind<1.5){c=vec3(1.,.78,.34);shine=1.;}
    else{
      float v=vPart.z,e=abs(vPart.y-.5)*2.;c=mix(dye[3],mix(dye[4],dye[2],.4),smoothstep(.25,1.,v));if(vTone.r>.5)c=mix(mix(dye[3],dye[1],.35),dye[3],v);
      c=mix(c,mix(dye[2],vec3(1.),.4),cut(abs(e-.72)-.07));c=mix(c,vec3(1.,.94,.75),cut(length(vec2((fract(v*8.)-.5)*.9,e*.55))-.13)*step(.12,v)*.9);
      lit+=c*.10*v;shine=.25;
    }`,
  pace:1.7,
  wire(r){r.legs=['FL','BR','FR','BL'].map((n,i)=>({leg:new Leg(r,'body','up'+n,'lo'+n,'to'+n,-1),front:n[0]==='F',side:n[1]==='L'?1:-1,off:[0,.03,.5,.53][i]}));r.tail=Array.from({length:links},(_,i)=>r.B['tail'+i]);r.sit=0;r.turn=0},
  pose(rig,s,f){
    const {B,rest,legs,two,tail,u}=rig,{t,dt,move,alert}=s,still=1-step(.02,.2,move)
    const c=t%17,want=still*(1-alert)*step(2.5,3.1,c)*(1-step(13,13.6,c));rig.sit+=(want-rig.sit)*(dt?1-Math.exp(-5*dt):1);const sit=rig.sit,up=1-sit
    const rate=1.5+1.2*move,duty=.48,reach=1.7*move*duty/rate;if(move>.004)s.walk+=dt*rate
    const p=s.walk,beat=sin(p*2*tau),breath=sin(t*2.2)
    B.body.position.set(0,rest.body.y+.012*beat*move-.118*sit+.002*breath,rest.body.z+.035*sit);B.body.rotation.set(-.74*sit+.03*beat*move,.05*sin(p*tau)*move,.03*sin(p*tau)*move)
    B.chest.rotation.set(-.05*sit-.03*beat*move+.012*breath,.04*sin(p*tau)*move,0)
    // Looks here, thinks about it, looks there.
    const glance=still*(1-alert)*(.75*Math.tanh(3*sin(t*.52))*step(-.6,.1,sin(t*.27+1)));rig.turn+=(glance-rig.turn)*(dt?1-Math.exp(-6*dt):1);const look=rig.turn
    B.neck.rotation.set(.38*sit+.05*beat*move-.05*alert,look*.45,0);B.head.rotation.set(.40*sit-.05*beat*move+.03*sin(t*.9)-.04*alert,look*.6,.16*sin(t*.33)*still*(1-alert)+.05*look)
    for(let i=0;i<2;i++){const {k,ear}=two[i],tw=max(0,sin(t*1.4+k*1.7)-.88)*6;ear.rotation.set(-.30*move+.10*alert,k*(.35*tw+.15*look*k),k*(-.10*tw+.10*alert-.14*move))}
    for(let i=0;i<4;i++){
      const q=legs[i]
      const o=stride(p+q.off,duty,reach,.055*min(1,move*1.3));let x=0,y=o.y,z=o.z,r=o.roll*move
      if(q.front)z+=-.030*sit;else{z+=.105*sit;x+=q.side*.022*sit;y+=.002*sit}
      q.leg.set(x,y,z,r,q.front?-1:mix(-1,1.0,sit>.5?1:0))
    }
    // The ribbon follows late, link by link.
    // It may lie on the grass but never under it.
    let bow=B.body.rotation.x,high=B.body.position.y+.03*cos(bow)+.085*sin(bow)
    for(let i=0;i<links;i++){
      const a=t*(2.0+1.6*move)-i*.72,w=.05+.035*i
      const want=(i<2?mix(.16+.10*move,.02,sit):.10*move-.16*still*up)+sin(a)*w*(1.5-.9*sit),low=(.062-high)/.115,next=max(want,Math.asin(max(-.9,min(.9,low)))),r=next-bow
      bow=next;high+=.115*sin(next);tail[i].rotation.set(r,cos(a*.8+.5)*w*(.9*still+.6*move)+(i>0&&i<6?.22*sit:0),.03*sin(a))
    }
    u.stream.value.set(0,.02*move,-.05*move);f.smile=1;f.blush=.8;if(alert>.3)f.shut=0;f.x=still?look*.8:0
    s.free=1
  }
}
