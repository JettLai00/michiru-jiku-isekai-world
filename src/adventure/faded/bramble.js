// Bramble Boar: it slept under a hedge until the hedge grew on it. The flowers
// went grey with the rest of it and wait, shut, for their colour.
import {spring,Clay,ticks,path,profile,step,mix,bell,hash,add,sub,dot,cross,unit} from './craft.js'
import {dyesFrom} from './paint.js'
import {Leg,stride,sin,cos,exp,PI,min,max,abs} from './rig.js'

const tau=2*PI
// Where each flower sits, and how it leans.
const blooms=[['A',[.150,1.045,.090],[.55,-.35]],['B',[-.225,.975,-.050],[.10,.85]],['C',[.265,.905,-.330],[-.35,-.95]],['D',[-.090,1.030,-.400],[-.75,.30]]]
export const bramble={
  name:'bramble',fine:[1,.58],tall:1.25,radius:.75,hue:0x4fc48a,line:.95,
  dyes:hue=>dyesFrom(hue,{accent:.44,light:.05,deep:-.03}),
  greys:[0x2b3150,0xc0c9de],
  bones:{
    body:[null,[0,.50,-.18]],chest:['body',[0,.54,.08]],head:['chest',[0,.62,.24]],nose:['head',[0,.545,.74]],
    earL:['head',[.165,.775,.40]],earR:['head',[-.165,.775,.40]],tail:['body',[0,.64,-.60]],tuft:['tail',[0,.735,-.715]],
    hedge:['body',[0,.76,-.12]],caneA:['hedge',[.02,.92,.08]],caneB:['hedge',[.16,.90,-.20]],caneC:['hedge',[-.14,.90,-.26]],caneD:['hedge',[0,.94,-.34]],caneE:['hedge',[.02,.93,.14]],
    ...Object.fromEntries(blooms.map(([n,p])=>['bloom'+n,['hedge',p]])),
    upFL:[null,[.150,.46,.12]],loFL:[null,[.160,.245,.185]],toFL:[null,[.160,.075,.135]],upFR:[null,[-.150,.46,.12]],loFR:[null,[-.160,.245,.185]],toFR:[null,[-.160,.075,.135]],
    upBL:[null,[.150,.46,-.42]],loBL:[null,[.160,.245,-.485]],toBL:[null,[.160,.075,-.435]],upBR:[null,[-.150,.46,-.42]],loBR:[null,[-.160,.245,-.485]],toBR:[null,[-.160,.075,-.435]]
  },
  face:{eye:[.140,.672,.672],across:[1,0,-.62],up:[-.02,1,-.30],size:[.060,.072],mouth:[.447,.64,.052,1]},
  build(m,fine){
    const body=new Clay(.07)
    body.ball('body',[0,.545,-.20],[.285,.275,.36]).ball('body',[0,.54,-.41],[.245,.245,.225]).ball('chest',[0,.555,.12],[.275,.285,.27]).ball('body',[.155,.44,-.42],[.115,.155,.150],{both:true,k:.06}).ball('chest',[.155,.45,.12],[.105,.150,.125],{both:true,k:.06})
    body.q.forEach(o=>{o.bone=o.bone.replace(/[LR]$/,'')})
    m.skin(body,ticks(fine,-.42,.068,.42),ticks(fine,.14,.064,.62,.110,.95),ticks(fine,-.76,.070,.50),{soft:.06})
    const head=new Clay(.05)
    head.ball('head',[0,.605,.455],[.265,.245,.250]).ball('head',[.155,.525,.515],[.115,.110,.130],{both:true,k:.06}).ball('head',[0,.500,.655],[.158,.105,.135],{k:.07,tone:[0,.75,0]}).limb('head',[0,.60,.60],[0,.560,.745],.120,.085,{k:.06}).ball('head',[0,.425,.655],[.100,.050,.090],{k:.04,tone:[0,1,0]})
      .ball('nose',[0,.555,.805],[.098,.080,.040],{k:.022,tone:[0,0,1]})
    head.q.forEach(o=>{o.bone=o.bone.replace(/[LR]$/,'')})
    m.skin(head,ticks(fine,-.36,.044,.36),ticks(fine,.28,.044,.94),ticks(fine,.08,.070,.50,.041,.92),{soft:.03})
    for(const [q,s] of [['L',1],['R',-1]]){
      // Ears like two folded leaves.
      m.leaf(m.count(4,3),m.count(6,4),(u,v)=>{const x=(u-.5)*2,w=.082*sin(PI*min(1,v*.80+.20))**.8*(1-v*.35);return [s*(.150+.150*v+x*w*.45),.770+.115*v-.075*v*v*v+x*w*-.75*s*s,.415+.015*v+.045*x*x*(1-v)-.02*sin(v*PI)]},{kind:9,thick:(u,v)=>.012*(1-v*.6),bone:'ear'+q,ao:(u,v)=>mix(.55,1,min(1,v*2))})
      // Two small round tusks.
      m.strand(path([[.100,.462,.705],[.140,.462,.742],[.158,.500,.768],[.152,.545,.778]],m.count(6,4)).map(o=>[o[0]*s,o[1],o[2]]),profile([[0,.030],[.55,.027],[.85,.019],[1,0]]),{sides:m.count(7,5),kind:4,bone:'head'})
      const leg=(n,pts)=>{const p=path(pts,m.count(8,6)),toe=.075
        m.strand(p.map(o=>[o[0]*s,o[1],o[2]]),profile([[0,.100],[.35,.082],[.70,.056],[.84,.054],[.89,.066],[1,.072]]),{sides:m.count(8,6),kind:10,floor:.003,seat:body,melt:.06,up:[1,0,0],bone:(t,o)=>{const a=step(.31,.18,o[1]),b=step(toe+.04,toe-.015,o[1]);return b>.99?[['to'+n+q,1]]:[['up'+n+q,1-a],['lo'+n+q,a*(1-b)],['to'+n+q,b]]}})
        m.part(false,()=>m.turned([pts[3][0]*s,.004,pts[3][2]],[0,1,0],[[0,0],[0,.070]],m.count(9,6),{kind:10,bone:'to'+n+q}))}
      leg('F',[[.145,.46,.12],[.160,.245,.170],[.160,.090,.135],[.160,.003,.150]])
      leg('B',[[.145,.46,-.42],[.160,.245,-.465],[.160,.090,-.435],[.160,.003,-.420]])
    }
    // The tail: a whip with a brush at its end.
    m.strand(path([[0,.62,-.58],[0,.665,-.665],[0,.735,-.715],[.012,.800,-.725]],m.count(7,5)),t=>.030*(1-t*.55),{sides:m.count(7,5),kind:10,bone:t=>[['tail',1-step(.4,.8,t)],['tuft',step(.4,.8,t)]],seat:body,melt:.03})
    m.strand(path([[.008,.780,-.722],[.02,.850,-.735],[.025,.925,-.775],[.0,.965,-.835],[-.02,.955,-.870]],m.count(9,6)),profile([[0,.020],[.38,.058],[.75,.030],[1,0]]),{sides:m.count(8,6),kind:6,bone:'tuft',flow:t=>.09*t*t,wave:(q,t)=>1+.12*sin(q*4)*step(0,.3,t)})

    // The hedge: a dark thicket first, then broad leaves laid over it like slates.
    const bush=new Clay(.06)
    bush.ball('hedge',[0,.800,-.060],[.245,.175,.255]).ball('hedge',[0,.795,-.330],[.235,.165,.235]).ball('hedge',[.04,.855,.05],[.150,.130,.140])
    m.part(false,()=>m.skin(bush,ticks(fine,-.28,.075,.28),ticks(fine,.60,.070,1.02),ticks(fine,-.60,.085,.24),{kind:15,soft:.05}))
    const leaf=(b,n,g,l,w,bone,o={})=>{
      const s=unit(cross(g,n)),bend=o.bend??.35,young=o.tone??0
      m.leaf(2,o.long??3,(u,v)=>{const x=(u-.5)*2,h=w*1.04*sin(PI*min(1,(v*.94+.06)**.64));return add(add(add(b,g,l*(v-.22*v*v*bend)),n,l*(o.rise??.42)*(v-bend*1.6*v*v)+.30*h*abs(x)),s,x*h)},{kind:3,thick:(u,v)=>.007*(1-v*.7),bone,tone:[young,0,0],flow:(u,v)=>.045*v*v,ao:(u,v)=>mix(.45,1,step(0,.55,v))})
    }
    const N=m.fine<.8?22:50,out=[0,0,0]
    for(let i=0;i<N;i++){
      // An even spiral over the back; every leaf is pushed out to the thicket's skin.
      const h=mix(1,-.30,(i+.5)/N),a=i*2.39996+.4,r=Math.sqrt(max(0,1-h*h)),d=unit([cos(a)*r*.95,h,sin(a)*r*1.5]),c=[0,.77,-.16+.10*d[2]];let k=.02
      while(k<.6&&bush.at(c[0]+d[0]*k,c[1]+d[1]*k,c[2]+d[2]*k)<-.004)k+=.006
      const b=add(c,d,k);bush.slope(...b,out);const n=[...out],side=b[0]>0?1:-1
      let g=[side*(.45+.5*hash(i)),-.35+.75*(hash(i+40)-.35),-.9+1.9*step(.08,.17,b[2])];g=unit(sub(g,n.map(e=>e*dot(g,n))))
      const l=.185+.060*hash(i+9)
      leaf(b,n,g,l,.070+.018*hash(i+21),'hedge',{tone:hash(i+77)>.62?1:hash(i+77)*.4,rise:.42+.55*max(0,n[1])*hash(i+3)})
    }
    // The crest stands up like a young shoot.
    const tips=m.count(10)-(m.fine<.8?1:0);for(let i=0;i<tips;i++){const e=i/(tips-1),s=i%2?1:-1,z=mix(.17,-.46,e),b=[s*(.035+.05*hash(i)),.925-.35*(z+.12)**2,z],d=unit([s*(.35+.6*hash(i+5)),1,mix(.75,-.7,e)]);leaf(b,unit([-s*.4,.35,mix(-.8,.8,e)]),d,.200+.05*hash(i+2),.074,'hedge',{rise:-.25,bend:.6,tone:i%3?.15:1})}
    // A fringe of leaves over the brow.
    for(const [x,y,z,dx,l] of [[.0,.885,.40,.05,.150],[.085,.870,.375,.45,.140],[-.090,.872,.38,-.5,.145],[.045,.850,.29,.2,.17],[-.045,.850,.30,-.25,.17]])leaf([x,y-.045,z],unit([x*.8,1,.45]),unit([dx,-.12,1]),l,.050,'head',{rise:.50,bend:.75,tone:x===0?1:.1})

    // Canes in loops, with thorns all along.
    const cane=(pts,w,n,bone,open,seed)=>{
      const p=path(pts,m.count(n,9)),k=p.length-1
      m.strand(p,t=>w*(open?(1-t)**.45*(t>.995?0:1):1-.18*sin(t*PI)),{sides:5,kind:11,bone,flow:open?t=>.05*t*t:0,tone:t=>[1-t,0,open?t:0]})
      const all=m.fine<.8?4:7
      for(let i=0;i<all;i++){
        const at=min(k-1,max(1,Math.round((i+.7)/all*k))),d=unit(sub(p[at+1],p[at-1])),a=i*2.4+seed;let u=unit(cross(d,[.2,1,.3]));const e=cross(d,u),o=add(u.map(q=>q*cos(a)),e,sin(a))
        m.turned(add(p[at],o,w*.55),unit(add(o,d,-.45)),[[0,.0150],[.054,0]],4,{kind:12,bone})
      }
      return p
    }
    cane([[.150,.880,.130],[.255,1.040,.110],[.215,1.200,.050],[.060,1.255,-.010],[-.100,1.180,-.020],[-.165,1.020,.020],[-.120,.880,.050]],.0225,18,'caneA',false,.4)
    cane([[.130,.920,-.040],[.290,1.020,-.120],[.375,1.080,-.290],[.310,1.050,-.460],[.190,.930,-.500],[.150,.800,-.440]],.0215,16,'caneB',false,1.7)
    cane([[-.110,.900,-.080],[-.270,1.060,-.160],[-.350,1.150,-.330],[-.270,1.120,-.510],[-.150,.950,-.550],[-.120,.780,-.480]],.0220,17,'caneC',false,2.9)
    cane([[.020,.920,-.280],[.070,1.120,-.330],[.050,1.225,-.480],[-.030,1.190,-.640],[-.085,1.070,-.660],[-.070,1.010,-.590],[-.020,1.030,-.560]],.0205,17,'caneD',true,4.1)
    cane([[-.020,.920,.120],[-.050,1.080,.180],[-.040,1.150,.300],[.030,1.110,.400],[.070,1.020,.400],[.060,.985,.340]],.0190,15,'caneE',true,5.3)
    for(const [p,n,g,b] of [[[.245,1.150,.080],[.7,.7,.2],[.5,.4,-.8],'caneA'],[[-.150,1.110,.000],[-.8,.5,.2],[-.6,.3,-.8],'caneA'],[[.370,1.080,-.300],[.7,.7,0],[.6,.3,-.7],'caneB'],[[-.345,1.150,-.340],[-.7,.7,0],[-.7,.2,-.6],'caneC'],[[.050,1.220,-.490],[.1,1,0],[.6,.3,-.7],'caneD']])leaf(p,unit(n),unit(g),.165,.056,b,{rise:.25,tone:.1,long:m.count(4)})

    // Flowers are made upright and half open; their bones lean, shut and open them.
    for(const [n,c] of blooms){
      for(let i=0;i<5;i++){const a=i/5*tau+c[0]*9,X=[cos(a),0,sin(a)],S=[-sin(a),0,cos(a)]
        m.leaf(2,m.count(3,2),(u,v)=>{const x=(u-.5)*2,h=.062*sin(PI*min(1,v*.72+.10))**.8*(v>.99?.62:1);return add(add(add(c,X,.012+.098*v),S,x*h),[0,1,0],.012+.062*v**1.5-.030*v**4+.018*x*x*(1-v)+.004*(i%2))},{kind:13,thick:(u,v)=>.005*(1-v*.5),bone:'bloom'+n,ao:(u,v)=>mix(.62,1,step(0,.4,v))})
      }
      m.part(false,()=>{m.turned(add(c,[0,.006,0]),[0,1,0],[[0,.020],[.016,.030],[.034,.024],[.042,0]],m.count(9,6),{kind:14,bone:'bloom'+n});m.turned(add(c,[0,-.022,0]),[0,1,0],[[0,.010],[.018,.036],[.034,.030]],m.count(7,5),{kind:15,tone:[0,1,0],bone:'bloom'+n})})
    }
  },
  marks:`
    vec3 hide=mix(vec3(.47,.29,.20),dye[1],.20),cream=mix(vec3(1.,.93,.80),dye[2],.22);
    if(kind<.5||kind>8.5&&kind<10.5){
      float bristle=cloud(vec3(r.x*46.,r.y*46.,r.z*13.)),n=cloud(r*8.);bool ear=kind>8.5&&kind<9.5,leg=kind>9.5,skull=r.z>.30&&!ear&&!leg;
      c=mix(hide,hide*1.32,.30+.5*n);
      if(leg){c=mix(c,hide*.62,smoothstep(.34,.12,r.y));if(r.y<.062){c=mix(vec3(.20,.13,.15),dye[1],.35);shine=.6;}}
      else if(ear){float in_=(1.-smoothstep(.20,.36,abs(vPart.y-.5)))*step(.1,vTurn.z);c=mix(c,mix(cream,vec3(1.,.60,.58),.55),in_*.85);}
      else if(!skull){
        // The long pale dashes that only young boars wear.
        float a=atan(abs(r.x),r.y-.50),wob=.10*(cloud(vec3(r.z*7.,a*2.,1.))-.5);
        for(int i=0;i<3;i++){float at=.98+.42*float(i),dash=cloud(vec3(r.z*8.+float(i)*3.7,float(i)*5.,2.));float w=.105*smoothstep(.30,.52,dash)*smoothstep(-.66,-.50,r.z);c=mix(c,cream*.97,cut(abs(a-at+wob)-w)*step(.012,w));}
        c=mix(c,cream*.92,smoothstep(-.45,-.85,vTurn.y)*.8);
      }else{
        // A pale mask, a dark blaze between the eyes, a rosy snout.
        vec2 e=vec2(abs(r.x),r.y);float mask=smoothstep(.20,.115,length((e-vec2(.150,.610))*vec2(1.,.92))+.05*(n-.5))*smoothstep(.40,.54,r.z+.10*(n-.5));
        c=mix(c,cream*.90,max(mask*.92,vTone.g));
        c=mix(c,hide*.70,cut(e.x-.040-.10*smoothstep(.70,.84,e.y)+.02*(bristle-.5))*smoothstep(.60,.68,e.y)*step(.0,vTurn.y+.5)*.85);
        vec3 rose=mix(vec3(1.,.56,.52),dye[3],.12);c=mix(c,rose,smoothstep(.35,.6,vTone.b));
        c=mix(c,rose*.30,cut(length((vec2(e.x,e.y)-vec2(.036,.560))/vec2(.017,.027))-1.)*step(.80,r.z));shine=.55*smoothstep(.4,.7,vTone.b);
      }
      c*=.88+.20*bristle;keep=.05;wash=-.05;
    }else if(kind<3.5){
      // Broad leaves: a pale rib, slanting veins, light through the edge.
      float u=abs(vPart.y-.5)*2.,v=vPart.z,w=cloud(r*21.);
      c=mix(dye[1],mix(dye[1],dye[0],.80),smoothstep(.0,.8,v+.35*w));c=mix(c,mix(dye[0],dye[2],.35),vTone.r*smoothstep(.1,.7,v));
      float vein=cut(abs(fract(v*4.2-u*.9)-.5)-.055)*(1.-u*.6);c=mix(c,mix(c,dye[2],.55),vein*step(.08,v));c=mix(c,mix(dye[2],dye[0],.25),cut(u-.10*(1.-v*.6)));
      c=mix(c,mix(dye[2],dye[4],.3),smoothstep(.80,1.,max(u,v))*.55);c*=.90+.16*w;shine=.22;keep=.10*vTone.r+.05;wash=-.17+.10*vTone.r;
    }else if(kind<4.5){c=mix(vec3(1.,.95,.84),vec3(.86,.70,.52),smoothstep(.45,.0,vPart.z));shine=.8;wash=.1;}
    else if(kind<6.5){float hair=sin(vPart.y*44.+sin(vPart.z*7.)*2.)*.5+.5;c=mix(hide*.55,cream,smoothstep(.45,.95,vPart.z+.12*hair));c*=.86+.2*hair;}
    else if(kind<11.5){
      float bark=cloud(vec3(vPart.y*9.,vPart.z*26.,1.));c=mix(mix(vec3(.34,.17,.20),dye[1],.45),mix(dye[1],dye[0],.45),smoothstep(.35,.75,bark));c=mix(c,mix(dye[0],dye[2],.4),vTone.b*.8);c=mix(c,c*1.5,cut(abs(vPart.y-.25)-.07)*.4);
      lit+=dye[4]*.22*tide.z*(1.-tide.x);
    }else if(kind<12.5){c=mix(mix(dye[1],vec3(.45,.18,.22),.4),mix(dye[3],vec3(1.,.93,.82),.55),smoothstep(.15,.85,vPart.z));shine=.5;wash=.04;lit+=dye[4]*.30*tide.z*vPart.z*(1.-tide.x);}
    else if(kind<13.5){
      float u=abs(vPart.y-.5)*2.,v=vPart.z,streak=cloud(vec3(vPart.y*16.,v*2.5,r.x*3.));
      c=mix(mix(dye[4],dye[3],.35),dye[3],smoothstep(.05,.45,v));c=mix(c,mix(dye[3],vec3(1.,.97,.95),.62),smoothstep(.35,1.,v)*(.45+.55*streak));c=mix(c,dye[3]*.72,cut(u-.07)*smoothstep(.8,.2,v)*.7);
      wash=.14;lit+=dye[3]*.10*tide.x;
    }else if(kind<14.5){c=mix(vec3(1.,.80,.30),vec3(1.,.94,.62),step(.5,cloud(r*170.)));lit+=c*.18*tide.x;}
    else{
      // Deep in the thicket more leaves are only painted.
      float cell=crackle(r*vec3(13.,15.,9.));c=mix(dye[1]*.55,mix(dye[1],dye[0],.62)*(.8+.3*cloud(r*12.)),smoothstep(.02,.20,cell));c=mix(c,mix(dye[1],dye[0],.6),vTone.g);wash=-.14;
    }`,
  pace:2.4,
  wire(r){
    r.legs=['FL','BR','FR','BL'].map((n,i)=>({leg:new Leg(r,'body','up'+n,'lo'+n,'to'+n,n[0]==='F'?1:-1),front:n[0]==='F',side:n[1]==='L'?1:-1,walk:[0,.03,.5,.53][i],run:[.06,.50,.0,.56][i]}))
    r.canes=['A','B','C','D','E'].map((n,i)=>({bone:r.B['cane'+n],side:[.1,-1,1,.25,-.2][i],k:i*1.7}))
    r.blooms=blooms.map(([n,,lean],i)=>({bone:r.B['bloom'+n],lean,late:[0,.07,.13,.04][i],k:i*2.1}))
    // How long ago the last charge ended, and the spring the hedge hangs on.
    r.last={strike:0,ago:9};r.sway={x:0,v:0}
  },
  pose({B,rest,legs,two,canes,blooms,last,sway,u},s,f){
    const {t,dt,move,wind,hurt,free,alert}=s,strike=min(s.strike,.999),glad=step(.5,.72,free),lost=1-step(.25,.5,free),live=strike>0
    if(live){last.strike=strike;last.ago=0}else if(last.strike>0){last.ago+=dt;if(last.ago>1.1||free>0||last.strike<.6)last.strike=0}
    const ago=live||last.strike<=0?9:last.ago,w=live?1-step(0,.10,strike):wind*(ago>1.1?1:0)
    // The charge: a burst, a flat gallop, then all four feet dig in. The slide
    // ends after the strike and turns into a good shake.
    const run=live?step(0,.18,strike)*(1-step(.72,.90,strike)):0,skid=live?step(.74,.93,strike):1-step(.12,.42,ago),shake=live||ago>1.1?0:step(.24,.36,ago)*(1-step(.68,1.02,ago)),wag=sin(ago*46)*shake
    const go=max(move*(1-skid),run),rate=2.3+2.7*move,duty=mix(.62,.50,move),reach=2.4*move*duty/rate;if(live)s.walk+=dt*5.6;else if(move>.004)s.walk+=dt*rate
    const p=s.walk,beat=sin(p*2*tau+.6),breath=sin(t*2.1),gallop=sin(p*tau),still=(1-go)*(1-w)*(1-skid)*(1-shake)
    // Freed: a gasp, then two happy hops.
    const gasp=step(.05,.25,free)*(1-step(.40,.55,free)),jump=free>.56&&free<1?max(0,sin((free-.56)/.44*2*PI-.35))**.8+max(0,sin((free-.56)/.44*2*PI-PI-.35))**.8:0,hop=min(1,jump)*step(.56,.62,free)*(1-step(.96,1,free))
    const press=.10*w+.07*skid-.05*hop+.04*gasp+.10*hurt,long=run*.17-.05*w-.06*skid
    B.body.scale.set(1+press*.35-run*.07,1-press*.5-run*.13+.012*breath*still,1+long)
    B.body.position.set(0,rest.body.y-.065-.018*move-.030*w-.055*skid+.018*beat*move*(1-run)+run*(.035*gallop-.05)+.17*hop-.02*gasp-.04*hurt,rest.body.z-.11*w+.05*run-.07*skid-.09*hurt)
    B.body.rotation.set(.13*w+run*(.03+.13*gallop)-.15*skid-.10*hop-.16*hurt+.012*beat*move,.035*sin(p*tau)*move+.05*wag,.030*sin(p*tau)*move+.17*wag+.012*sin(w*t*31)*w+.07*sin(hurt*14)*hurt+.09*sin(free*19)*glad*(1-step(.94,1,free)))
    B.chest.rotation.set(.06*w+.05*breath*.3*still-.06*gallop*run,0,-.06*wag);B.chest.scale.setScalar(1+.012*breath*still)
    // Head: low for the charge, thrown up by the slide. When calm it sniffs.
    const c=(t*.13)%1,snuff=still*(1-alert)*lost*step(.42,.52,c)*(1-step(.80,.90,c)),look=still*(1-alert)*(1-snuff)
    B.head.scale.setScalar(1.08);B.head.position.set(0,rest.head.y+.004*w-.02*run,rest.head.z+.05*run-.03*w)
    B.head.rotation.set(.36*w+.20*run-.30*skid+.42*snuff-.03*breath*still+.05*beat*move-.14*glad-.16*gasp+.20*hurt-.05*alert*still,.30*sin(t*.47)*look+.16*sin(t*1.9)*snuff-.24*wag,.05*sin(t*.7)*look+.10*sin(t*7)*w*step(.3,.8,wind)*.5-.20*wag+.13*sin(t*3.4)*glad+.12*sin(hurt*13)*hurt)
    const sniff=max(0,sin(t*1.1))*sin(t*23)*still+snuff*sin(t*25);B.nose.scale.set(1+.035*sniff+.06*w,1-.05*sniff+.06*w,1);B.nose.position.set(0,rest.nose.y+.005*sniff,rest.nose.z)
    for(let i=0;i<2;i++){const {k,ear}=two[i],tw=max(0,sin(t*1.7+k*1.3)-.88)*7*still;ear.rotation.set(-.35*run+.25*skid-.5*tw,-k*(.55*run+.25*w+.4*hurt),k*(-.36*lost*(1-alert)*(1-w)-.30*w-.25*run-.45*hurt+.22*glad+.10*alert+.12*beat*move+.35*wag*k))}
    B.tail.rotation.set(-.35*run+.35*w-.10*skid+.05*breath,.30*sin(t*2.3)*(1-w)+.75*sin(t*17)*glad+.5*wag,.10*sin(t*1.7));B.tuft.rotation.set(-.55*run+.3*skid,.35*sin(t*2.3-.9)*(1-w)+.5*sin(t*17-.9)*glad,.12*sin(t*1.7-.8))
    // The hedge comes after the boar.
    const pull=B.body.position.y-rest.body.y+.065;spring(sway,pull,dt,260,13)
    const late=max(-.08,min(.08,sway.x-pull)),stand=w*step(.05,.65,wind),puff=stand+.5*glad*hop
    B.hedge.position.set(0,rest.hedge.y+late*.25,0+rest.hedge.z);B.hedge.rotation.set(-.05*run+.10*skid,.04*wag,-.10*sin(ago*46-.9)*shake+.03*sin(t*37)*stand);B.hedge.scale.set(1+.05*stand-.04*run,1+.14*stand-.12*run+.03*sin(ago*46)*shake+late*.8,1+.03*stand)
    for(let i=0;i<5;i++){
      const o=canes[i],rattle=sin(t*41+o.k*3)*stand,b=o.bone;
      b.rotation.set(-.34*run+.30*skid+.05*sin(t*1.5+o.k)*still+.10*rattle+.07*sin(p*2*tau-1+o.k)*move,0,o.side*(-.05+.34*stand*.6-.10*run)+.05*sin(t*1.2+o.k)*still+.11*rattle+.34*sin(ago*46-1.4-o.k*.3)*shake)
      b.scale.set(1-.10*stand,1+.36*stand-.42*run-.10*skid+late*2.2+.05*breath*still*.4,1+.10*run)
    }
    for(let i=0;i<4;i++){
      const o=blooms[i],v=step(.34+o.late,.60+o.late,free),open=v*(1+.30*sin(v*PI)),q=mix(.60,1.26,open),h=mix(1.22,.86,open)
      o.bone.scale.set(q,h,q);o.bone.rotation.set(o.lean[0]*mix(.75,1,v)+.05*sin(t*1.6+o.k)+.20*wag-.25*run,0,o.lean[1]*mix(.75,1,v)+.05*sin(t*1.3+o.k))
    }
    for(let i=0;i<4;i++){
      const q=legs[i],o=stride(live?p+q.run:p+q.walk,live?.36:duty,live?.46*run:reach,live?.13*run:.085*min(1,move*1.6));let y=o.y,z=o.z,r=o.roll*(live?1.1*run:.7*move),x=0
      if(q.front&&q.side>0&&w>0&&!live){const a=step(.08,.25,wind)*(1-step(.86,1,wind)),k=(wind*3.2)%1;z+=a*(k<.5?mix(.20,-.15,k/.5):mix(-.15,.20,(k-.5)/.5));const h=a*(k<.5?0:.14*sin(PI*(k-.5)/.5));y+=h;r+=h*4}
      else if(w>0){z+=(q.front?.05:-.07)*w;x+=q.side*.03*w}
      if(skid>0){z=mix(z,q.front?.15:.10,skid);y*=1-skid;r=mix(r,-.18,skid);x+=q.side*.035*skid}
      if(shake>0)x+=q.side*.035*shake
      if(hop>0){y+=.135*hop;z+=(q.front?.05:-.05)*hop;r+=(q.front?-.3:.5)*hop}
      q.leg.set(x,max(0,y),z,y>.002?r:min(0,r)*.0)
    }
    u.stream.value.set(0,.03*stand+.04*glad,-.14*run-.04*move+.10*skid)
    f.lamp=.05+.95*stand+.6*run+.2*skid
    f.cross=lost*max(.40+.40*alert,w,run);f.shut=max(f.shut,lost*(1-alert)*.16*(1-w)*(1-run),snuff*.45,.6*shake);f.wince=(hurt>.15||shake>.5)&&free<.05?1:0;f.joy=free>.68?1:0
    f.smile=mix(-.8,1,step(.4,.6,free));f.open=max(gasp*.55,glad*.85,run*.5,skid*.45,hurt>.15?.5:0);f.blush=mix(.25,1,glad)
    if(alert>.3||w>0){f.x*=.2;f.y=.05+.25*w}
  }
}
