// Moth: a paper lantern that grew wings out of a torn painting.
import {Clay,ticks,path,profile,step,mix,bell,hash,clamp,add} from './craft.js'
import {dyesFrom} from './paint.js'
import {sin,cos,PI,min,max,abs} from './rig.js'

const tau=2*PI,mid=1.60
// How far the paper reaches at each angle: broad curves with torn bites.
const tear=(v,k,n,deep)=>{const x=v*n+k,i=Math.floor(x),f=x-i;return -deep*(hash(i+k)*(1-f)+hash(i+1+k)*f)-deep*.55*abs(((x*2.7)%1)-.5)}
export const moth={
  name:'moth',fine:[.82,.45],tall:2.12,radius:.5,hue:0xf2a03c,line:.92,
  dyes:hue=>dyesFrom(hue,{accent:.46,light:.02,deep:-.07}),
  greys:[0x3a4160,0xb4bdd4],
  bones:{
    body:[null,[0,mid,0]],belly:['body',[0,mid-.02,.01]],tassel:['belly',[0,1.265,.01]],head:['body',[0,1.69,.05]],
    feelL:['head',[.055,1.83,.08]],feelL2:['feelL',[.16,1.96,.09]],feelR:['head',[-.055,1.83,.08]],feelR2:['feelR',[-.16,1.96,.09]],
    wingL:['body',[.075,1.66,-.075]],tipL:['wingL',[.32,1.78,-.10]],lowL:['body',[.07,1.57,-.075]],
    wingR:['body',[-.075,1.66,-.075]],tipR:['wingR',[-.32,1.78,-.10]],lowR:['body',[-.07,1.57,-.075]]
  },
  flood:[1.02,1.1],
  face:{eye:[.083,1.735,.158],across:[1,-.04,-.62],up:[.05,1,-.12],size:[.052,.064],mouth:[1.672,.12,.026,0]},
  build(m,fine){
    const clay=new Clay(.035)
    clay.ball('head',[0,1.735,.055],[.152,.128,.135],{tone:[0,.62,0]}).ball('head',[.085,1.70,.105],[.058,.050,.055],{both:false,tone:[0,1,0]}).ball('head',[-.085,1.70,.105],[.058,.050,.055],{tone:[0,1,0]})
    // A thick fluffy collar, and two paws that hold the lantern.
    for(let i=0;i<11;i++){const q=(i+.5)/11*tau,d=1+.12*sin(i*2.4);clay.ball('body',[sin(q)*.115,1.612-.012*(i%2),cos(q)*.105-.005],[.056*d,.066*d,.056*d],{k:.018,tone:[0,1,0]})}
    clay.ball('body',[0,1.635,-.02],[.115,.075,.11],{tone:[0,1,0]})
    clay.limb('body*',[.075,1.585,.10],[.062,1.515,.172],.030,.036,{k:.02,tone:[.7,0,0]})
    clay.q.forEach(o=>{if(o.bone==='bodyL'||o.bone==='bodyR')o.bone='body'})
    m.skin(clay,ticks(fine,-.21,.0225,.21),ticks(fine,1.46,.0225,1.90),ticks(fine,-.215,.0235,.24),{soft:.02})
    // The lantern: paper bulging between its ribs, a wooden ring at each end.
    const rows=[],ribs=7;for(let i=0;i<=ribs*2;i++){const y=i/(ribs*2),q=(y-.5)*2;rows.push([y*.30,.168*Math.sqrt(max(.10,1-(q*.90)**2))*(i%2?1.035:.965)])}
    const ring=(y,r,h)=>m.turned([0,y,.01],[0,-1,0],[[0,0],[0,r*.86],[h*.2,r],[h*.8,r],[h,r*.86],[h,0]],m.count(18,12),{kind:4,bone:'belly',tone:[1,0,0]})
    m.turned([0,1.60,.01],[0,-1,0],rows,m.count(22,14),{kind:5,bone:'belly'})
    ring(1.313,.082,.030)
    m.strand([[0,1.285,.01],[0,1.268,.01],[0,1.245,.01],[0,1.238,.01],[0,1.18,.01],[0,1.10,.01]],profile([[0,.012],[.2,.024],[.42,.030],[.5,.018],[.72,.040],[1,.004]]),{sides:m.count(9,6),kind:3,bone:'tassel',flow:t=>.05*t*t,tone:[0,0,1]})
    // Wings, each one torn from a sheet: u runs outwards, v round the edge.
    const wing=(s,name,tip,from,a0,a1,R,bend,seed)=>{
      const nu=m.count(8,5),nv=m.count(18,11)
      m.leaf(nu,nv,(u,v)=>{
        const a=mix(a0,a1,v),r=R(v)+tear(v,seed,9,.034),d=u**.9*r,x=cos(a)*d,y=sin(a)*d
        return [s*(from[0]+x),from[1]+y,from[2]-bend*x*x-.035*sin(u*PI)*cos((v-.5)*PI)+.012*sin(v*9+seed)*u]
      },{kind:2,thick:u=>.007*(1-u*.5),bone:(u,v)=>{const x=cos(mix(a0,a1,v))*u*R(v),k=tip?step(.13,.34,x):0;return k?[[name,1-k],[tip,k]]:[[name,1]]},
        flow:u=>.05*u*u,tone:[seed>3?1:0,0,0],ao:u=>mix(.55,1,step(0,.22,u))})
    }
    const top=profile([[0,.40],[.16,.52],[.34,.545],[.55,.47],[.78,.33],[1,.24]]),low=profile([[0,.23],[.3,.335],[.55,.40],[.75,.345],[1,.18]])
    for(const [s,q] of [[1,'L'],[-1,'R']]){
      wing(s,'low'+q,null,[.05,1.585,-.095],-.18,-1.34,low,.12,4.3)
      wing(s,'wing'+q,'tip'+q,[.055,1.655,-.070],1.02,-.28,top,.16,1.7)
      // Feelers like two small ferns.
      const p=path([[.05,1.825,.09],[.085,1.915,.115],[.155,1.985,.11],[.235,2.005,.09],[.275,1.965,.08],[.262,1.925,.085]],m.count(26,16)).map(o=>[o[0]*s,o[1],o[2]])
      m.strand(p,t=>.0075+(.036*sin(PI*min(1,t*1.12)**.8)*(.42+.58*abs(((t*11)%1)*2-1)))*step(.06,.25,t)*(1-step(.9,1,t)),{sides:6,flat:t=>mix(1,.30,step(.05,.2,t)),up:[0,0,1].map((_,i)=>[0,1,0][i]),kind:4,tone:t=>[.5*(1-t),0,.8*t],bone:t=>t<.42?[['feel'+q,1]]:[['feel'+q+'2',1]],flow:t=>.03*t})
    }
  },
  tools:`
  float ringed(vec2 p,float r,float w){return cut(abs(length(p)-r)-w);}
  `,
  marks:`
    if(kind<.5){
      float fluff=sin(r.y*190.+sin(r.x*70.)*2.2+sin(r.z*60.)*2.)*.5+.5;
      c*=.90+.13*fluff;
      if(r.y>1.64&&vTurn.y>.2)c=mix(c,dye[0],.75*cut(abs(r.x)*.8-.052+.15*(1.85-r.y))*smoothstep(1.77,1.79,r.y));
      keep=.05;
    }else if(kind<2.5){
      // Painted paper: washes, brush rings and a white torn edge.
      float u=vPart.y,v=vPart.z,under=step(.5,vTone.r);
      float bristle=cloud(vec3(u*5.,v*60.,under*9.)),jag=(cloud(vec3(u*8.,v*34.,3.))-.5)*.055+(cloud(vec3(u*30.,v*90.,5.))-.5)*.02;
      vec3 a=mix(dye[1],dye[0],smoothstep(.02,.42,u+.10*bristle)),b=mix(dye[0],dye[3],smoothstep(.3,.95,u));
      c=mix(a,b,.55+.3*under);
      vec2 p=(vec2(abs(r.x),r.y)-(under>.5?vec2(.262,1.425):vec2(.405,1.800)))*(under>.5?3.1:2.45);p*=1.+.10*(cloud(r*34.)-.5);
      c=mix(c,dye[2],cut(length(p)-.245-.03*bristle));
      c=mix(c,dye[1],cut(length(p)-.185));c=mix(c,dye[4],cut(length(p)-.125));c=mix(c,dye[1]*.5,cut(length(p)-.062));c=mix(c,vec3(1.),cut(length(p-vec2(.03,-.045))-.028));
      float vein=cut(abs(fract(v*6.+.12*sin(u*7.))-.5)-.035*(1.-u*.6))*(1.-smoothstep(.36,.44,u));c=mix(c,dye[2],vein*.62);
      float sweep=cut(abs(u-.88+.02*sin(v*40.)-.03*bristle)-.018);c=mix(c,dye[1],sweep*.8);
      c*=.90+.18*bristle;
      
      float edge=max(u,max(1.-v*14.,1.-(1.-v)*14.)*step(.12,u));
      float torn=cut(.945-edge+jag);c=mix(c,vec3(.97,.95,.90),torn);
      keep=.20*(1.-torn);wash=.03+.1*torn;
      lit+=dye[4]*.16*tide.z*(1.-u);
    }else if(kind<3.5){
      c=mix(dye[1],dye[3],smoothstep(.45,1.,vPart.z));c*=.82+.22*sin(vPart.y*50.);if(vPart.z<.47)c=dye[0];keep=.2;
    }else if(kind<4.5){
      if(r.y<1.4){c=mix(vec3(.23,.10,.09),dye[1],.35);shine=.6;}else{c=mix(c,dye[1],.3*step(.5,fract(vPart.z*11.)));keep=.16;}
    }else{
      // Light from inside, strongest at the heart, dimmer at every rib.
      float v=vPart.z,rib=cut(abs(fract(v*7.))-.07)+cut(abs(fract(v*7.)-1.)-.07),fibre=cloud(vec3(r.x*60.,r.y*22.,r.z*60.));
      float heart=exp(-pow((v-.52)/.33,2.)),glow=tide.z*(.9+.2*fibre);
      c=mix(vec3(.96,.84,.62),mix(dye[4],vec3(1.,.84,.50),.45),.35+.4*heart);c*=.88+.16*fibre;
      c=mix(c,dye[1],rib*.55);
      // A painted star and its broken thread.
      vec2 s=vec2(atan(r.x,r.z-.01)*.17,r.y-1.415);float an=atan(s.x,s.y),star=length(s)*(1.+.42*cos(an*5.));
      c=mix(c,mix(dye[0],dye[1],.45),cut(star-.056)*.9);
      lit+=mix(dye[4],vec3(1.,.86,.55),.45)*heart*glow*(1.-.75*rib)*(.55+.45*vPart.z)*(1.-.4*cut(star-.056));keep=.30*heart;
    }`,
  pose({B,rest,two},s,f){
    const {t,move,wind,strike,hurt,free,alert}=s,glad=step(.5,.72,free),lost=1-step(.25,.5,free),w=wind*(1-step(0,.12,strike)),live=strike>0&&strike<1
    const dive=live?sin(PI*step(0,1,strike))**.8:0,fall=live?step(.02,.22,strike)*(1-step(.62,.95,strike)):0
    const bob=.05*sin(t*1.9)+.018*sin(t*4.1+1),flap=sin(t*(7.2+3*glad)+.6*sin(t*.9)),after=sin(t*(7.2+3*glad)-.9+.6*sin(t*.9))
    const happy=glad*(1-step(.985,1,free))
    B.body.position.set(.035*sin(t*.83)*(1-w)+.012*w*sin(t*41),rest.body.y+bob*(1-.7*w)-.02*flap*(1-w)+.14*w-.92*dive-.10*hurt+.10*glad+.05*happy*sin(free*30),-.10*w+.06*dive)
    B.body.rotation.set(.10+.30*move-.28*w+1.02*fall-.35*step(.75,.9,strike)*(live?1:0)*(1-step(.9,1,strike))-.45*hurt,happy*sin(free*9)*.5,.07*sin(t*1.1)+.16*sin(hurt*9)*hurt)
    // Wings beat, fold round the body like a cloak, then sweep back.
    const spread=.10+.36*flap*(1-w)*(1-fall)-.05,fold=1.62*w,back=-.95*fall
    for(let i=0;i<2;i++){
      const o=two[i],k=o.k;o.wing.rotation.set(0,-k*(spread+fold+back+.45*hurt),k*(-.10*w+.12*glad+.10*flap*(1-w)-.16*lost*(1-alert)));o.tip.rotation.set(0,-k*(.24*after*(1-w)*(1-fall)+.72*w-.3*fall),0)
      o.low.rotation.set(0,-k*(.06+.26*after*(1-w)*(1-fall)+1.45*w-1.05*fall),k*(-.05-.08*after+.25*fall))
      o.feel.rotation.set(.10*sin(t*1.7)-.6*fall+.25*w,0,k*(-.10+.10*sin(t*1.3+k)-.30*lost*(1-alert)+.20*glad+.12*alert));o.feel2.rotation.set(-.4*fall,0,k*(.16*sin(t*1.7-.8)-.35*lost*(1-alert)+.25*alert+.15*glad))
    }
    B.head.rotation.set(-.10-.20*move+.12*w-.80*fall+.2*hurt+.03*bob,.10*sin(t*.8)*(1-w)*(1-fall),.07*sin(t*.9+1)*(1-alert)+.12*sin(t*3)*glad)
    B.belly.rotation.set(-.10*move+.10*sin(t*1.9-.8)+.30*w-.5*fall,0,.09*sin(t*1.45));B.belly.scale.setScalar(1+.02*sin(t*2.4)+.05*w)
    B.tassel.rotation.set(.18*sin(t*1.9-1.5)-.5*move+.9*fall,0,.16*sin(t*1.45-.9))
    f.lamp=mix(.30+.07*sin(t*3.1)+.05*sin(t*7.7),1.05,max(free,.0))+.55*w+.35*(live?1-strike:0)-.2*hurt
    f.cross=lost*max(.30+.40*alert,wind,live?1:0);f.shut=max(f.shut,lost*(1-alert)*.25*(1-w));f.wince=hurt>.12&&free<.05?1:0;f.joy=free>.66?1:0
    f.smile=mix(-.8,1,step(.4,.6,free));f.open=max(glad*.8,step(.05,.3,free)*(1-step(.42,.6,free))*.6,live?.5:0);f.blush=mix(.35,1,glad)
  }
}
