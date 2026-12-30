// Stag: a deer drawn in three strokes, with nothing in its ribs but a loose
// star thread. Its antlers are the strokes that were never finished.
import {Clay,ticks,path,profile,step,mix,bell,hash,add} from './craft.js'
import {dyesFrom} from './paint.js'
import {Leg,stride,sin,cos,PI,min,max,abs} from './rig.js'

const tau=2*PI,flip=(p,s)=>s>0?p:p.map(q=>[-q[0],q[1],q[2]])
export const stag={
  name:'stag',fine:[.85,.54],tall:3.06,radius:1.0,hue:0x8a7bff,line:1.7,nerve:.55,
  dyes:hue=>dyesFrom(hue,{accent:-.18,light:-.02,deep:.03}),
  greys:[0x262c48,0xb7c0d8],
  bones:{
    body:[null,[0,1.46,-.40]],chest:['body',[0,1.50,.20]],neck:['chest',[0,1.62,.46]],neck2:['neck',[0,1.90,.62]],head:['neck2',[0,2.17,.80]],
    earL:['head',[.115,2.25,.74]],earR:['head',[-.115,2.25,.74]],heart:['chest',[0,1.60,-.02]],tail:['body',[0,1.60,-.64]],
    upFL:[null,[.135,1.30,.36]],loFL:[null,[.135,.80,.40]],toFL:[null,[.135,.13,.37]],upFR:[null,[-.135,1.30,.36]],loFR:[null,[-.135,.80,.40]],toFR:[null,[-.135,.13,.37]],
    upBL:[null,[.135,1.34,-.40]],loBL:[null,[.145,.74,-.60]],toBL:[null,[.145,.13,-.50]],upBR:[null,[-.135,1.34,-.40]],loBR:[null,[-.145,.74,-.60]],toBR:[null,[-.145,.13,-.50]]
  },
  face:{eye:[.108,2.165,.955],across:[.52,-.05,-.85],up:[-.05,1,-.12],size:[.064,.070],mouth:[1.989,1.10,.026,0]},
  build(m,fine){
    const body=new Clay(.07)
    body.ball('chest',[0,1.43,.30],[.205,.305,.300],{turn:[.25,0,0]}).limb('chest',[0,1.44,.18],[0,1.50,-.22],.205,.170).ball('body',[0,1.52,-.42],[.180,.225,.245],{turn:[-.2,0,0]}).limb('body',[0,1.49,-.10],[0,1.52,-.36],.165,.180).limb('chest',[0,1.285,.25],[0,1.375,-.40],.088,.070,{k:.06})
      .ball('up*',[.105,1.40,.335],[.095,.235,.150],{both:true,k:.09}).ball('up*',[.105,1.40,-.42],[.100,.250,.185],{both:true,k:.09,turn:[.25,0,0]})
      .limb('neck',[0,1.55,.42],[0,1.86,.61],.185,.120,{k:.12}).limb('neck2',[0,1.86,.61],[0,2.13,.77],.120,.098,{k:.08}).limb('tail',[0,1.62,-.60],[0,1.60,-.72],.07,.045)
    body.q.forEach(o=>{if(o.bone==='upL'||o.bone==='upR')o.bone=o.bone.slice(0,2)+(o.c[2]>0?'F':'B')+o.bone[2]})
    // The hollow: one clean opening through the ribs.
    body.form(0,'chest',[0,1.458,-.035],[.60,.108,.235],{turn:[.10,0,0],k:.05,cut:true})
    m.skin(body,ticks(fine,-.27,.036,.27),ticks(fine,1.08,.036,1.30,.030,1.56,.044,2.24),ticks(fine,-.80,.046,-.30,.036,.22,.044,.96),{soft:.05})
    // The head is fine work: a long soft nose, a high brow.
    const head=new Clay(.05)
    head.ball('head',[0,2.175,.835],[.122,.118,.140]).limb('head',[0,2.145,.90],[0,2.040,1.105],.094,.052,{k:.07}).ball('head',[0,2.036,1.122],[.051,.044,.044],{k:.03,tone:[1,0,0]}).ball('head',[.062,2.115,.88],[.062,.062,.075],{both:true,k:.05}).limb('neck2',[0,2.02,.69],[0,2.12,.78],.102,.098,{k:.06})
      .limb('head',[.050,2.265,.79],[.066,2.325,.775],.040,.030,{both:true,k:.04,tone:[.8,0,0]})
    head.q.forEach(o=>{if(o.bone==='headL'||o.bone==='headR')o.bone='head'})
    m.skin(head,ticks(fine,-.17,.027,.17),ticks(fine,1.80,.027,2.37),ticks(fine,.62,.034,.80,.028,1.23),{soft:.03})
    for(const [q,s] of [['L',1],['R',-1]]){
      m.leaf(m.count(5,4),m.count(9,6),(u,v)=>{const w=.052*sin(PI*min(1,v*.93+.07))**.75*(1-v*.25),x=(u-.5)*2,c=[s*(.095+.215*v),2.235+.055*v-.05*v*v,.755-.05*v];return [c[0]-s*.01*x,c[1]+x*w,c[2]+.030*x*x-.02]},{kind:9,thick:(u,v)=>.010*(1-v*.6),bone:'ear'+q,ao:(u,v)=>mix(.6,1,v)})
      // Legs like single brush strokes, thick at the joints, on dark points.
      const leg=(n,pts,rows)=>{const p=path(pts,m.count(17,11)),knee=pts[2][1],toe=pts[4][1]
        m.strand(p.map(o=>[o[0]*s,o[1],o[2]]),profile(rows),{sides:m.count(9,6),kind:10,floor:.003,seat:body,melt:.05,up:[1,0,0],bone:(t,o)=>{const a=step(knee+.07,knee-.07,o[1]),b=step(toe+.05,toe-.03,o[1]);return b>.99?[['to'+n+q,1]]:[['up'+n+q,1-a],['lo'+n+q,a*(1-b)],['to'+n+q,b]]},tone:t=>[step(.45,.85,t),0,0]})}
      leg('F',[[.115,1.42,.34],[.133,1.10,.37],[.135,.80,.40],[.135,.45,.385],[.135,.145,.365],[.135,.075,.395],[.135,.004,.425]],[[0,.105],[.25,.066],[.42,.046],[.47,.050],[.55,.032],[.82,.027],[.895,.036],[.94,.032],[1,.056]])
      leg('B',[[.110,1.42,-.42],[.140,1.06,-.36],[.145,.74,-.60],[.145,.42,-.545],[.145,.145,-.50],[.145,.075,-.47],[.145,.004,-.44]],[[0,.120],[.20,.096],[.38,.045],[.46,.048],[.55,.032],[.82,.028],[.895,.036],[.94,.032],[1,.056]])
      // The antlers: loaded at the root, dry and curling at the end.
      const stroke=(pts,w,n,o={})=>m.strand(flip(path(pts,m.count(n,8)),s),t=>mix(.85,.40,step(.05,.3,t))*1.5*w*(o.root??.62)*(1-t)**.55*(1+.95*bell(t-.30,.26))*(t>.985?0:1),{sides:m.count(8,6),flat:t=>1/mix(.85,.40,step(.05,.3,t)),up:o.up??[s*.2,.1,1],kind:11,bone:'head',tone:t=>[1-t,0,t]})
      const curl=(c,r,a0,turns,k,z,dz)=>Array.from({length:k+1},(_,i)=>{const t=i/k,a=a0+turns*tau*t,q=r*(1-.72*t);return [c[0]+cos(a)*q,c[1]+sin(a)*q,z+dz*t]})
      stroke([[.060,2.31,.775],[.105,2.42,.735],[.215,2.52,.66],[.365,2.60,.58],[.470,2.71,.53],[.485,2.84,.52],...curl([.395,2.865],.088,.15,1.15,9,.525,.05)],.058,30)
      stroke([[.150,2.475,.70],[.150,2.60,.71],[.110,2.72,.73],[.115,2.84,.74],...curl([.180,2.865],.066,PI*.98,-1.05,7,.745,.03)],.040,20,{root:.8})
      stroke([[.330,2.590,.60],[.300,2.70,.56],[.275,2.80,.50],...curl([.232,2.825],.046,.1,1.0,6,.47,-.03)],.030,15,{root:.8})
      stroke([[.105,2.415,.74],[.125,2.44,.84],[.150,2.50,.92],...curl([.150,2.555],.052,-PI*.5,1.0,6,.935,.02)],.032,14,{root:.8,up:[1,0,0]})
      stroke([[.440,2.68,.545],[.545,2.71,.54],[.625,2.77,.545],...curl([.612,2.825],.048,-.9,1.0,6,.55,.02)],.030,14,{root:.8})
    }
    m.part(false,()=>{
    // The mane: wet ink, one lock over the other, that never comes to rest.
    const lock=(p,bone,w,flow,o={})=>m.strand(path(p,m.count(8,5)),t=>w*(.55+1.1*sin(PI*min(1,t*.85+.12)))*(1-t)**.6,{sides:6,flat:.36,kind:3,bone,flow:t=>flow*t*t,...o})
    for(let i=0;i<13;i++){
      const v=i/12,y=mix(2.27,1.66,v),z=mix(.71,.24,v**1.25),l=mix(.30,.46,sin(PI*v)),s=i%2?1:-1,x=s*.030*(1+v)
      lock([[x*.5,y-.03,z+.03],[x+s*.02,y+.05,z-.07],[x+s*(.05+.03*hash(i)),y+.03,z-.07-l*.45],[x+s*(.075+.05*hash(i+3)),y-.10,z-.05-l*.85],[x+s*.05,y-.10+.08*hash(i+5),z-.07-l*1.15]],v<.35?'head':v<.7?'neck2':'neck',.070+.016*hash(i),.55,{up:[1,0,0]})
    }
    for(let i=0;i<7;i++){
      const v=i/6,s=i%2?1:-1,y=mix(1.735,1.34,v),z=mix(.665,.60,v**2),x=s*(.015+.05*hash(i+9)),l=.20+.16*sin(PI*v)
      lock([[x,y+.06,z-.07],[x*1.3,y-.02,z+.005],[x*1.7,y-l*.55,z+.025],[x*1.5,y-l,z-.03],[x*1.1,y-l*1.25,z+.02]],v<.4?'neck2':v<.75?'neck':'chest',.056,.42,{up:[1,0,0]})
    }
    for(let i=0;i<5;i++){const s=(i-2)/2;lock([[s*.02,1.61,-.66],[s*.05,1.635,-.78],[s*.085,1.53-.03*abs(s),-.88],[s*.11,1.36,-.93],[s*.10,1.20+.09*abs(s),-1.02]],'tail',.044,.5,{up:[1,0,0]})}
    for(const [n,z,y] of [['F',.35,.24],['B',-.53,.25]])for(const [q,s] of [['L',1],['R',-1]])for(const a of [-.5,.5])lock([[s*.14+a*.02,y+.05,z+.01],[s*.14+a*.05,y,z-.035],[s*.14+a*.06,y-.07,z-.050],[s*.14+a*.05,y-.13,z-.075]],'lo'+n+q,.024,.10,{up:[1,0,0]})
    })
    // What is left in the hollow: a small star on an untied thread.
    m.strand(path([[.0,1.60,-.03],[.012,1.572,-.03],[-.010,1.54,-.025],[.004,1.505,-.03]],m.count(7,5)),.0065,{sides:5,kind:12,bone:'heart'})
    m.turned([0,1.450,-.082],[0,0,1],[[0,0],[.018,.018],[.034,.050],[.052,.066],[.070,.050],[.086,.018],[.104,0]],m.count(30,20),{kind:12,bone:'heart',shape:(q)=>1+.36*cos(q*5+PI*.5)})
    m.strand(path([[.0,1.404,-.03],[-.02,1.385,-.02],[.015,1.368,-.03],[.05,1.372,-.05]],m.count(7,5)),t=>.006*(1-t*.6),{sides:5,kind:12,bone:'heart',flow:t=>.08*t})
  },
  marks:`
    if(kind<.5||kind>8.5&&kind<10.5){
      // Pale paper body, dark points, washes of ink that run up from below.
      float w=cloud(r*vec3(9.,4.,9.)),fibre=cloud(r*vec3(52.,20.,52.));bool leg=kind>9.5,ear=kind>8.5&&!leg;
      c=mix(dye[2],dye[0],clamp(.62+.30*w-.34*smoothstep(1.2,1.9,r.y),0.,1.));
      float ink_=max(vTone.r,smoothstep(.30,.75,vTone.r)+(w-.5)*.5);
      if(leg)ink_=smoothstep(.95,.42,r.y+.30*(w-.5))*.96;
      else if(ear)ink_=smoothstep(.55,1.,vPart.z+.3*(w-.5));
      else{
        float under=smoothstep(.15,-.75,vTurn.y)*.55,back=smoothstep(.085,.045,abs(r.x)+.05*(w-.5))*step(.3,vTurn.y)*smoothstep(.55,.40,r.z);
        float crest=smoothstep(-.15,-.5,vTurn.z)*smoothstep(1.55,1.72,r.y)*step(.0,r.z)*(1.-step(2.12,r.y)*.0);ink_=max(ink_,crest*step(r.z,.80));ink_=max(ink_,max(under*step(r.y,1.9)*.8,back*.85));
        // The mask: a dark stripe down the nose, light round the eyes.
        if(r.z>.80&&r.y>1.98){float n=cut(abs(r.x)-.022-.05*smoothstep(2.12,2.27,r.y))*step(.05,vTurn.y);ink_=max(ink_*step(1.10,r.z),n*.85);}
      }
      c=mix(c,mix(dye[1]*.42,dye[1],.3*fibre),clamp(ink_,0.,1.));c*=.93+.11*fibre;
      if(leg&&r.y<.062){c=mix(vec3(.93,.80,.52),dye[4],.25);shine=.7;}
      if(ear)c=mix(c,mix(dye[3],vec3(1.,.75,.8),.4),.55*(1.-smoothstep(.12,.30,abs(vPart.y-.5)))*(1.-ink_));
      // Cracks in the glaze: colour is still alive under it.
      vec3 jag=vec3(cloud(r*17.),cloud(r*17.+5.),cloud(r*17.+9.))-.5;float zone=smoothstep(.50,.72,cloud(r*3.1+4.)+.34*(1.-smoothstep(.16,.52,length((r-vec3(0.,1.458,-.035))*vec3(.5,1.,1.)))))*(ear?0.:1.)*(leg?smoothstep(.85,1.15,r.y):1.)*step(.5,1.-step(.86,r.z)*step(1.98,r.y));
      float gap=crackle(r*vec3(4.6,3.7,4.6)+jag*.24+5.2),line_=cut((gap-.034*zone*zone)*.5)*step(.03,zone),near_=exp(-gap*9.)*zone;
      vec3 hot=mix(dye[4],vec3(1.),.30);
      c=mix(c,hot,line_);lit+=(hot*line_*.8+dye[4]*near_*.10)*tide.z;keep=line_+.35*near_;
      // Light pools on the inside of the hollow.
      if(!leg&&!ear){vec3 q=(r-vec3(0.,1.458,-.035))/vec3(.19,.140,.272);float in_=(1.-smoothstep(.80,1.12,length(q)))*smoothstep(.0,-.35,dot(vTurn,normalize(q*vec3(.35,1.,1.))));
        c=mix(c,mix(dye[1]*.8,dye[4],.55+.45*tide.z),in_);lit+=dye[4]*in_*.55*tide.z;keep=max(keep,in_*.8);}
    }else if(kind<3.5){
      // Ink that thins into colour at the tips.
      float t=vPart.z,hair=sin(vPart.y*44.+sin(t*7.)*2.)*.5+.5;
      c=mix(dye[1]*.22,dye[1]*.8,smoothstep(.1,.55,t+.15*hair));c=mix(c,mix(dye[0],dye[3],hair*.6),smoothstep(.45,.95,t));
      c*=.88+.2*hair;keep=.42*smoothstep(.35,.9,t);shine=.45;lit+=dye[4]*.22*smoothstep(.5,1.,t)*tide.z;
    }else if(kind<11.5){
      // Bristle marks, broken where the brush ran dry.
      float t=vPart.z,q=vPart.y*6.283,hair=cloud(vec3(cos(q)*5.,sin(q)*5.,t*1.7)),dry=smoothstep(.58,.68,hair+.34*(t-.55));
      c=mix(mix(dye[1]*.34,dye[1],smoothstep(0.,.35,t)),dye[0],smoothstep(.25,.7,t));c=mix(c,dye[3],smoothstep(.72,1.,t));
      c=mix(c,mix(dye[2],vec3(1.),.3),dry*.80);c*=.88+.2*hair;keep=.12+.30*smoothstep(.55,1.,t);lit+=dye[4]*.30*smoothstep(.45,1.,t)*tide.z*(1.-dry*.5);
    }else{c=mix(dye[4],vec3(1.,.95,.80),.25+.35*smoothstep(.05,.0,length(r.xy-vec2(0.,1.450))));lit+=c*(.05+.40*tide.z);keep=.85;}`,
  pace:3.4,
  wire(r){r.legs=['FL','BR','FR','BL'].map((n,i)=>({leg:new Leg(r,'body','up'+n,'lo'+n,'to'+n,n[0]==='F'?1:-1),front:n[0]==='F',side:n[1]==='L'?1:-1,walk:[0,.05,.5,.55][i]}))},
  pose({B,rest,legs,two,u},s,f){
    const {t,dt,move,wind,strike,hurt,free,alert}=s,glad=step(.5,.72,free),lost=1-step(.25,.5,free),live=strike>0&&strike<1,run=live?step(0,.12,strike)*(1-step(.80,1,strike)):0,w=wind*(1-step(0,.14,strike))
    // A trot of 3.4 m/s at full speed; the charge itself is a gallop.
    const go=max(move,run),rate=.55+.95*move+1.0*run,duty=mix(.62,.46,go),speed=3.4*move+(live?run*3.2*(1-move):0),reach=min(1.05,speed*duty/rate);if(go>.004)s.walk+=dt*rate
    const p=s.walk,beat=sin(p*2*tau),breath=sin(t*1.35),joy=glad*(1-step(.96,1,free)),prance=joy*abs(sin((free-.6)*PI*5))
    const buck=run*sin(p*tau),paw=w*step(.15,.5,wind)*(1-step(.85,1,wind)*.4)
    B.body.position.set(.012*sin(t*.6)*(1-go),rest.body.y-.03*go+.030*beat*move*(1-run)+.06*buck-.10*w+.07*prance-.05*hurt,rest.body.z-.16*w-.10*hurt+.06*run)
    B.body.rotation.set(.13*w+.05*run+.10*buck-.12*prance-.14*hurt,.05*sin(p*tau)*move,.02*sin(p*tau)*move+.05*sin(hurt*13)*hurt)
    B.chest.rotation.set(-.018*breath*(1-go)+.05*w-.07*buck,0,0);B.chest.scale.set(1+.012*breath,1+.006*breath,1)
    // Antlers down for the charge, up and tossed at the end of it.
    const low=max(w*step(.1,.8,wind),live?1-step(.62,.85,strike):0),toss=live?bell(strike-.78,.10):0
    const look=(1-alert)*(1-go)*(1-w)*lost,scan=sin(t*.43)*.5+.5*sin(t*.19+1)
    B.neck.rotation.set(.72*low-.55*toss+.10*look+.05*breath*(1-go)+.05*beat*move-.14*glad-.05*alert-.25*hurt,.24*scan*look,0)
    B.neck2.rotation.set(.52*low-.30*toss+.05*look-.03*beat*move-.08*glad-.12*hurt,.20*scan*look,.04*sin(t*.5)*(1-low))
    B.head.scale.setScalar(1.13);B.head.rotation.set(-.42*low-.35*toss+.05*look+.04*sin(t*1.35-.8)-.05*beat*move+.05*glad+.20*hurt,.22*scan*look+.12*sin(t*8)*w*(wind>.5?.4:0),.05*sin(t*.61)*(1-low)+.10*sin(t*2.4)*glad+.12*sin(hurt*12)*hurt)
    for(let i=0;i<2;i++){const {k,ear}=two[i],tw=max(0,sin(t*1.3+k*1.9)-.86)*4;ear.rotation.set(0,k*(.45*(low+.5*hurt)+.30*tw-.15*alert),k*(-.30*lost*(1-alert)*(1-w)-.45*low+.16*alert+.15*glad+.10*tw))}
    B.tail.rotation.set(-.30*go-.5*glad+.1*breath,.22*sin(t*1.4)+.5*sin(t*10)*glad,0)
    B.heart.rotation.set(.15*sin(t*1.7)-.25*move,.8*sin(t*.7)+free*tau,.16*sin(t*1.25));B.heart.scale.setScalar(1+.05*sin(t*3)+.28*free*(1-step(.9,1,free)*.3))
    for(let i=0;i<4;i++){
      const q=legs[i]
      const o=stride(p+(run>.4?(q.front?.0:.45)+(q.side>0?0:.10):q.walk),duty,reach,(.20+.14*run)*min(1,go*1.4));let y=o.y,z=o.z,r=o.roll*.9*go,x=-q.side*.035*go
      if(q.front&&q.side>0&&paw>0&&!live){const k=(wind*2.6)%1;z+=paw*(k<.55?mix(.26,-.20,k/.55):mix(-.20,.26,(k-.55)/.45));const h=paw*(k<.55?0:.17*sin(PI*(k-.55)/.45));y+=h;r+=h*2.5}
      if(w>0){z+=(q.front?.10:-.02)*w*(q.front&&q.side>0?0:1);x+=q.side*.05*w}
      if(prance>0&&q.front){y+=(q.side>0?.26:.10)*prance;z+=.10*prance;r+=.5*prance}
      q.leg.set(x,max(0,y),z,r)
    }
    u.stream.value.set(0,.05*go+.05*glad,-.16*go-.10*w)
    f.lamp=.42+.10*sin(t*2.1)+.65*w+.55*run+.75*free-.25*hurt
    f.cross=lost*max(.38+.42*alert,w,live?1:0);f.shut=max(f.shut,lost*(1-alert)*.12*(1-w));f.wince=hurt>.15&&free<.05?1:0;f.joy=free>.72?1:0
    f.smile=mix(-.5,1,step(.4,.6,free));f.blush=mix(0,.6,glad)
  }
}
