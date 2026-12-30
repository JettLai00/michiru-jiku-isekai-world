// Ink Toad: it drank a pot of ink, broke it getting out, and still wears the
// rim. What it swallowed it keeps in its throat, for whoever comes too close.
import {spring,Clay,ticks,path,profile,step,mix,add,unit,cross} from './craft.js'
import {dyesFrom} from './paint.js'
import {Leg,stride,sin,cos,PI,min,max,abs} from './rig.js'

const tau=2*PI
// The pot's rim lies tipped round the body: low at the throat, high behind.
const hub=[0,.435,-.030],axis=unit([0,1,.30]),side=[-1,0,0],fore=cross(axis,side)
const onRim=(q,h,r)=>{const k=r/Math.hypot(cos(q),sin(q)/.88);return add(add(add(hub,axis,h),side,cos(q)*k),fore,sin(q)*k)}
export const inktoad={
  name:'inktoad',fine:[.98,.59],tall:.95,radius:.7,hue:0x3f8fe0,line:.95,
  dyes:hue=>dyesFrom(hue,{accent:.40,light:.03,deep:.04}),
  greys:[0x283052,0xbcc6dc],
  bones:{
    body:[null,[0,.30,-.08]],head:['body',[0,.47,.02]],jaw:['head',[0,.435,.045]],sac:['jaw',[0,.365,.36]],
    cheekL:['head',[.29,.50,.16]],cheekR:['head',[-.29,.50,.16]],lookL:['head',[.235,.69,.19]],lookR:['head',[-.235,.69,.19]],
    rim:['body',[0,.42,-.03]],tag:['rim',[.455,.445,.255]],
    upFL:[null,[.300,.335,.215]],loFL:[null,[.415,.205,.165]],toFL:[null,[.385,.065,.345]],upFR:[null,[-.300,.335,.215]],loFR:[null,[-.415,.205,.165]],toFR:[null,[-.385,.065,.345]],
    upBL:[null,[.385,.340,-.250]],loBL:[null,[.470,.270,.045]],toBL:[null,[.475,.070,-.200]],upBR:[null,[-.385,.340,-.250]],loBR:[null,[-.470,.270,.045]],toBR:[null,[-.475,.070,-.200]]
  },
  face:{eye:[.262,.782,.316],across:[1,0,-.26],up:[0,1,-.08],size:[.082,.086],mouth:[0,9,.05,0]},
  build(m,fine){
    const body=new Clay(.07)
    body.ball('body',[0,.360,-.090],[.500,.305,.420]).ball('head',[0,.545,.180],[.425,.180,.340],{k:.10}).ball('cheek*',[.300,.525,.190],[.150,.085,.190],{k:.07}).ball('look*',[.235,.765,.185],[.130,.130,.130],{k:.055}).ball('head',[0,.640,.430],[.110,.050,.070],{k:.07})
      .slab('body',[0,.405,.500],[.70,.085,.465],{round:.03,k:.022,cut:true})
    m.skin(body,ticks(fine,-.64,.066,-.38,.050,-.10,.075,.10,.052,.38,.066,.64),ticks(fine,-.06,.080,.28,.056,.48,.046,.98),ticks(fine,-.66,.080,-.04,.052,.62),{soft:.045})
    // The lower jaw is a part of its own, so the mouth can really open.
    const jaw=new Clay(.04)
    jaw.ball('jaw',[0,.420,.170],[.405,.110,.335]).ball('jaw',[0,.462,.180],[.415,.050,.340]).slab('jaw',[0,.590,.20],[.70,.105,.70],{round:.02,k:.020,cut:true})
    m.skin(jaw,ticks(fine,-.52,.060,.52),ticks(fine,.23,.050,.43,.034,.56),ticks(fine,-.26,.085,.03,.056,.60),{kind:6,soft:.02})
    const sac=new Clay(.05)
    sac.ball('sac',[0,.330,.410],[.205,.120,.130]).ball('sac',[.085,.335,.405],[.120,.100,.110],{both:true})
    sac.q.forEach(o=>{o.bone='sac'})
    m.skin(sac,ticks(fine,-.31,.044,.31),ticks(fine,.13,.042,.53),ticks(fine,.20,.044,.62),{kind:5,soft:.02})

    // The rim: a rolled lip, a throat, and what is left of the shoulder.
    const rows=[[-.050,.500],[.040,.496],[.078,.512],[.094,.545],[.080,.584],[.048,.600],[.018,.586],[.002,.556],[-.030,.552],[-.062,.580],[-.150,.660],[-.146,.640],[-.050,.545],[-.050,.500]].reverse(),n=m.count(38,24),from=m.p.length/3
    m.turned(hub,axis,rows,n,{kind:1,bone:'rim',shape:q=>1/Math.hypot(cos(q),sin(q)/.88)})
    for(let j=2;j<5;j++)for(let s=0;s<=n;s++){
      // Broken off in shards: long behind, gone where the thighs are.
      const i=from+j*(n+1)+s,q=s%n/n*tau,back=step(.25,.95,-sin(q)),keep=max(.12,back*(.62+.38*abs(((q*3.1)%1)*2-1)))+.10*step(.80,.95,sin(q)),o=onRim(q,-.034,.554)
      for(let e=0;e<3;e++)m.p[i*3+e]=mix(o[e],m.p[i*3+e],keep)
    }
    // Ink that ran over the lip and dried there.
    m.part(false,()=>{for(const [q,l,w] of [[.62,.13,.026],[.90,.07,.018],[2.75,.11,.024],[3.75,.15,.027],[4.25,.09,.020],[5.10,.17,.028],[5.55,.08,.019]])m.strand(path([onRim(q,.080,.515),onRim(q,.102,.548),onRim(q,.080,.592),onRim(q,.045,.607),onRim(q,.045-l*.6,.600),onRim(q,.045-l,.598)],m.count(8,6)),profile([[0,.012],[.25,w*1.5],[.5,w*.8],[.78,w*.62],[.90,w*.95],[1,0]]),{sides:m.count(6,5),flat:.6,up:[-side[0]*sin(q),fore[1]*cos(q),fore[2]*cos(q)],kind:7,bone:'rim'})})
    // The paper label still hangs from its thread.
    {const a=onRim(.42,.055,.605).map((e,i)=>i?e:-e)
      m.part(false,()=>m.strand([a,[a[0]+.012,a[1]-.030,a[2]+.008],[a[0]+.014,a[1]-.060,a[2]+.010]],.005,{sides:4,kind:7,bone:'tag'}))
      const f=unit([a[0],0,a[2]*1.1]),s=unit([f[2],0,-f[0]])
      m.leaf(m.count(4,3),m.count(4,3),(u,v)=>{const x=(u-.5)*2,w=.062*step(-.10,.16,v);return add(add([a[0]+.014,a[1]-.050-.155*v,a[2]+.010],s,x*w),f,.012+.014*x*x+.02*v*v)},{kind:9,thick:()=>.004,bone:'tag'})}

    // Wet blisters on the back, each one a drop that will not dry.
    const g=[0,0,0]
    for(const [x,z,r] of [[.0,-.13,.060],[.155,-.055,.045],[-.170,-.085,.055],[.120,-.235,.052],[-.075,-.265,.046],[.255,-.170,.040],[-.270,-.215,.042],[.030,.030,.036],[-.320,-.040,.034],[.345,-.040,.032]]){
      let y=.95;while(y>.3&&body.at(x,y,z)>0)y-=.004;body.slope(x,y,z,g);const c=add([x,y,z],g,r*.12)
      m.pebble(c,[r,r*.78,r],m.count(7,5),4,{kind:8,bone:'body',seed:x*9})
    }

    // Legs: fat folded thighs, short arms, wide webbed feet.
    const feet=new Clay(.045);feet.floor=.002;feet.sole=.008
    feet.limb('toB*',[.475,.070,-.205],[.475,.046,-.03],.054,.050).limb('toB*',[.465,.036,-.03],[.400,.028,.095],.034,.030,{k:.03}).limb('toB*',[.475,.036,-.03],[.490,.028,.130],.036,.032,{k:.03}).limb('toB*',[.485,.036,-.04],[.578,.028,.070],.034,.030,{k:.03})
      .limb('toF*',[.385,.065,.345],[.385,.040,.390],.050,.046).limb('toF*',[.38,.034,.39],[.305,.026,.462],.032,.028,{k:.028}).limb('toF*',[.385,.034,.39],[.392,.026,.492],.032,.029,{k:.028}).limb('toF*',[.39,.034,.39],[.470,.026,.448],.032,.028,{k:.028})
    const own=max(.80,fine)
    m.skin(feet,ticks(own,-.68,.042,-.20,.40,.20,.042,.68),ticks(own,-.04,.036,.18),ticks(own,-.34,.050,.20,.040,.58),{kind:10,soft:.01})
    for(const [q,s] of [['L',1],['R',-1]]){
      const M=p=>[p[0]*s,p[1],p[2]],limb=(a,b,r,bone,o)=>m.strand(path([a,...(o??[]),b].map(M),m.count(6,4)),profile(r),{sides:m.count(8,6),kind:10,bone:bone+q,up:[0,1,0],seat:body,melt:.05})
      limb([.330,.360,-.300],[.482,.262,.085],[[0,.070],[.15,.118],[.45,.135],[.80,.088],[.94,.055],[1,0]],'upB',[[.430,.345,-.130]])
      limb([.474,.280,.075],[.475,.072,-.215],[[0,0],[.08,.050],[.25,.074],[.60,.060],[1,.046]],'loB')
      limb([.270,.350,.215],[.422,.196,.158],[[0,.060],[.3,.098],[.75,.076],[.93,.050],[1,0]],'upF')
      limb([.420,.222,.150],[.385,.062,.350],[[0,0],[.10,.050],[.35,.064],[.75,.050],[1,.046]],'loF')
    }
  },
  marks:`
    vec3 milk=mix(dye[2],vec3(1.,.97,.90),.45),gum=mix(vec3(.16,.05,.13),dye[1]*.5,.45);
    if(kind<.5||kind>9.5){
      float n=cloud(r*7.),fine_=cloud(r*34.),up_=vTurn.y;bool leg=kind>9.5;
      c=mix(dye[0],mix(dye[1],dye[0],.30),smoothstep(.10,.85,up_+.55*(n-.5)));
      // Rings of old ink on the thighs, blots on the back.
      float blot=cut((.60-cloud(r*vec3(9.,9.,9.)+2.))*.6);c=mix(c,dye[1]*.80,blot*smoothstep(-.1,.3,up_)*.85);
      c=mix(c,mix(dye[2],dye[0],.3),cut(abs(cloud(r*9.+2.)-.565)-.018)*smoothstep(-.1,.3,up_)*.6);
      if(leg){c=mix(c,dye[1]*.75,cut(abs(fract(vPart.z*3.2+.25)-.5)-.15)*step(.001,vPart.z)*step(.12,r.y)*.8);if(r.y<.12)c=mix(mix(dye[0],dye[3],.55),dye[1],.55*smoothstep(.02,.11,r.y));}
      else{
        c=mix(c,mix(milk,dye[0],.42),smoothstep(-.05,-.65,up_));
        float lip=smoothstep(.560,.520,r.y+.02*(fine_-.5))*step(.489,r.y)*step(.05,r.z);c=mix(c,mix(dye[2],dye[0],.25),lip*.85);
        // Two nostrils, high and wide.
        c=mix(c,dye[1]*.35,cut(length((vec2(abs(r.x),r.y)-vec2(.050,.655))/vec2(.016,.010))-1.)*step(.42,r.z));
        // Heavy lids, a shade darker than the skin.
        vec3 q=vec3(abs(r.x),r.yz)-eyeAt;vec2 e=vec2(dot(q,eyeU),dot(q,eyeV))/eyeSize;float bulb=cut(length(e)-1.22)*step(.22,r.z);
        c=mix(c,mix(dye[1],dye[3],.30),bulb);c=mix(c,dye[1]*.6,cut(abs(length(e-vec2(0.,-.1))-1.28)-.07)*step(0.,e.y)*step(.22,r.z));
        // The roof and the back of the mouth.
        if(r.z>.02&&r.y<.4965&&r.y>.318&&(up_<-.55||vTurn.z>.6&&r.z<.075||up_>.6&&r.y<.35)){c=gum;lit+=dye[4]*tide.z*.42*smoothstep(.55,.05,r.z);dull=1.;}
              }
      c*=.93+.12*fine_;shine=.62;keep=.05;if(dull<.5)wash=-.03-.55*max(0.,dot(dye[0],vec3(.30,.56,.14))-.22);
    }else if(kind<1.5){
      // Glazed clay: cream, a painted band, hair cracks, bare where it broke.
      float glaze=cloud(r*13.),crack_=cut(crackle(r*8.5)*.5-.010)*step(.45,cloud(r*4.+3.));
      c=mix(vec3(.97,.94,.87),vec3(.82,.80,.80),glaze*.6);float v=1.-vPart.z;
      c=mix(c,mix(dye[3],dye[1],.15),cut(abs(v-.575)-.045));c=mix(c,vec3(.45,.38,.42),crack_*.55);
      c=mix(c,vec3(.80,.60,.48)*(.85+.25*glaze),step(.770,v)*step(v,.86));if(v<.12||v>.86)c=mix(dye[1]*.5,c,.25);
      shine=.9*step(v,.77);wash=.10;keep=.04;
    }else if(kind<5.5){
      // Thin skin with the ink climbing behind it.
      float full_=clamp(tide.z,0.,1.),level=mix(.19,.49,full_)+.010*sin(r.x*26.+tide.y*3.)+.008*sin(r.x*41.-tide.y*4.3),in_=smoothstep(.012,-.012,r.y-level)*step(.02,full_);
      float swirl=cloud(vec3(r.x*13.+tide.y*.5,r.y*13.-tide.y*.9,r.z*13.)),vein=cut(abs(cloud(r*vec3(17.,10.,17.))-.5)-.018),edge_=pow(clamp(1.-abs(vTurn.z),0.,1.),2.);
      c=mix(milk,mix(dye[2],dye[0],.6),.40+.4*edge_);wash=-.08;c=mix(c,mix(dye[0],dye[3],.4),vein*.35);
      vec3 ink_=mix(mix(dye[1],dye[0],.35),mix(dye[0],dye[4],.6),smoothstep(.25,.8,swirl));c=mix(c,ink_,in_*.92);
      c=mix(c,mix(dye[4],vec3(1.),.6),in_*smoothstep(.022,.0,abs(r.y-level+.010))*.8);
      vec2 b=vec2(r.x*22.,r.y*22.-tide.y*1.1);vec2 id=floor(b);float bub=cut(abs(length(fract(b)-.5)-.10-.18*hash1(id.x*7.+id.y*3.))-.03)*step(.72,hash1(id.x*3.1+id.y*17.));c=mix(c,mix(dye[4],vec3(1.),.5),bub*in_*.8);
      lit+=dye[4]*dye[4]*in_*full_*(.30+.85*smoothstep(.3,.8,swirl))*(1.-.35*edge_);keep=max(.06,in_*full_*.95);shine=1.;
    }else if(kind<6.5){
      if(r.y>.447&&length((r.xz-vec2(0.,.180))/vec2(.415,.340))<.90){
        float d=length((r.xz-vec2(0.,.250))/vec2(.250,.190));c=gum;c=mix(c,mix(vec3(.94,.34,.42),dye[3],.12),cut(d-1.));wash=-.24;c*=1.-.30*smoothstep(.75,1.,d)*cut(d-1.)-.22*spot(vec2(r.x,r.z-.20),vec2(.030,.13));shine=.6;lit+=dye[4]*tide.z*.30;dull=1.;
      }else{float n=cloud(r*9.);c=mix(mix(dye[0],dye[1],.22),mix(dye[0],dye[2],.55),smoothstep(.435,.470,r.y+.02*(n-.5)));c=mix(c,dye[1],.45*smoothstep(.60,.68,cloud(r*15.))*step(r.y,.44));wash=-.10;c*=.95+.08*n;shine=.6;keep=.05;}
    }else if(kind<7.5){c=mix(dye[1]*.55,dye[0],.10+.25*vPart.z);shine=1.;}
    else if(kind<8.5){c=mix(dye[3]*.70,dye[3],smoothstep(.40,.95,vPart.z+.15*cloud(r*30.)));c=mix(c,mix(dye[3],vec3(1.),.8),cut(length(vTurn-normalize(vec3(-.45,.80,.42)))-.30));shine=.5;keep=.12;wash=-.16;lit+=dye[4]*.18*tide.z*(1.-tide.x);}
    else{
      // The label: a star somebody stamped, and a thumb of ink.
      vec2 p=vec2(vPart.y-.5,vPart.z-.56);float a=atan(p.x,-p.y);c=mix(vec3(.96,.90,.77),vec3(.86,.76,.60),cloud(r*30.)*.7);
      c=mix(c,mix(dye[1],dye[3],.4),cut(length(p)*(1.+.40*cos(a*5.))-.205));c=mix(c,vec3(.55,.40,.34),cut(.05-min(min(vPart.y,1.-vPart.y),1.-vPart.z))*.6);wash=.06;
    }`,
  pace:1.6,
  wire(r){
    r.legs=['FL','FR','BL','BR'].map(n=>({leg:new Leg(r,'body','up'+n,'lo'+n,'to'+n,n[0]==='F'?-1:1),front:n[0]==='F',side:n[1]==='L'?1:-1}))
    r.last={strike:0,ago:9};r.lag={x:0,v:0}
  },
  pose({B,rest,legs,two,last,lag},s,f){
    const {t,dt,move,wind,hurt,free,alert}=s,strike=min(s.strike,.999),glad=step(.5,.72,free),lost=1-step(.25,.5,free),live=strike>0
    if(live){last.strike=strike;last.ago=0}else if(last.strike>0){last.ago+=dt;if(last.ago>1.3||free>0||last.strike<.5)last.strike=0}
    const ago=live||last.strike<=0?9:last.ago,w=live?1-step(.04,.24,strike):wind*(ago>1.2?1:0)
    // The throw: the mouth snaps open, the head goes forward and up, the ink
    // leaves at about a third of the strike. Then everything hangs.
    const fling=live?step(.06,.30,strike)*(1-step(.62,1,strike)):0,spent=live?step(.26,.50,strike):1-step(.55,1.25,ago),gape=live?step(.08,.26,strike)*(1-.72*step(.60,1,strike)):.28*(1-step(.25,.9,ago))
    // Short heavy hops: .64 s and a metre each at full speed.
    if(move>.02)s.walk+=dt/.64*(.45+.55*move);const T=.64/(.45+.55*move),p=s.walk-Math.floor(s.walk),duty=.37,go=step(.02,.3,move),air=p<duty?0:sin(PI*(p-duty)/(1-duty)),land=p<duty?sin(PI*min(1,p/duty*1.25)):0,reach=1.6*move*duty*T
    const breath=sin(t*1.7),calm=(1-go)*(1-w)*(1-fling),joy=glad*(1-step(.97,1,free)),bub=joy*abs(sin((free-.56)*PI*4.6))**.85*step(.56,.60,free),gasp=step(.05,.25,free)*(1-step(.40,.56,free))
    let squash=(.085*land-.10*air)*go+.018*breath*calm-.05*w-.10*fling+.09*spent*(live?0:1)+.16*sin(hurt*PI*1.4)*hurt+glad*(.10*(1-bub)**4*joy-.10*bub)-.06*gasp
    const heave=p<duty?step(.35,1,p/duty):1-step(0,.8,(p-duty)/(1-duty)),y=(.23*air+.09*heave)*go+.24*bub,sy=1-squash,sx=1/Math.sqrt(sy),lean=.24*(p<duty?cos(PI*p/duty):-cos(PI*(p-duty)/(1-duty)))*go
    B.body.scale.set(sx,sy,sx);B.body.position.set(0,rest.body.y*sy+y+.050*w+.05*fling-.012*spent,rest.body.z-.10*w+.10*fling-.07*hurt)
    B.body.rotation.set(lean-.25*w+.02*fling+.05*spent*(live?0:1)-.12*hurt+.05*gasp,.05*sin(t*.5)*calm*(1-alert),.03*sin(t*.8)*calm+.012*sin(t*39)*w*wind+.06*sin(hurt*12)*hurt+.08*sin(free*17)*joy)
    spring(lag,y,dt,210,12)
    const late=max(-.10,min(.10,lag.x-y))
    B.head.position.set(0,rest.head.y+.012*breath*calm-.02*spent*(live?0:1),rest.head.z-.03*w+.05*fling)
    B.head.rotation.set(-.16*w-.56*fling-lean*.45+.08*spent*(live?0:1)-.10*glad-.06*gasp+.10*hurt+.02*breath*calm,.16*sin(t*.37)*calm*(1-alert),.04*sin(t*.61)*calm+.10*sin(t*3)*glad+.10*sin(hurt*13)*hurt)
    const grin=glad*(.30+.10*bub),open=max(.62*gape,grin,.30*gasp,.22*hurt)
    B.jaw.rotation.set(open+.02*breath*calm-.02*w,0,0);B.jaw.position.set(0,rest.jaw.y-.012*open,rest.jaw.z)
    // The sac: a slow pulse when calm, a lamp when full, a rag when empty.
    const pulse=.5+.5*sin(t*2.6),croak=calm*lost*(1-hurt)*(1-spent)*max(0,sin(t*.55))**6*(.5+.5*sin(t*9)),full=live?1-step(.10,.40,strike):w,z=mix(mix(.92+.10*pulse*calm+.35*croak+.10*glad*bub,1.95+.05*sin(t*23)*wind,step(0,1,full)),.72,spent)
    B.sac.scale.set(z*(1+.08*spent),z*(1+.30*spent-.12*step(.3,1,full)),z*(1-.28*spent));B.sac.rotation.set(.34*step(.2,1,full)+.22*spent*sin(min(ago,2)*17)*(live?0:1)*(1-step(.3,1.1,ago))-open*.55+late*2,0,.20*spent*sin(min(ago,2)*13)*(live?0:1));B.sac.position.set(0,rest.sac.y-.055*full,rest.sac.z-.05*full)
    const puff=live?1-step(.10,.30,strike):step(.25,.9,wind)*w
    for(let i=0;i<2;i++){
      const {k,cheek,look}=two[i];cheek.scale.set(1+.34*puff,1+.30*puff+.10*glad,1+.14*puff);cheek.position.set(k*(.29+.03*puff),rest.cheekL.y-.01*puff+.035*glad,rest.cheekL.z)
      // Toads swallow with their eyes.
      const gulp=calm*step(.94,1,sin(t*.9+.4))+.5*fling+.6*hurt;look.position.set(k*.235,rest.lookL.y-.035*gulp+.012*gasp+late*.15,rest.lookL.z);look.scale.setScalar(1+.07*gasp+.03*w-.04*gulp)
    }
    B.rim.position.set(0,rest.rim.y+late*.5-.012*w-.10*open,rest.rim.z);B.rim.rotation.set(-lean*.35+.10*w-.06*fling+.34*open+.02*breath*calm,.04*sin(t*.5-.6)*calm,.035*sin(t*.9-.8)*calm+.10*sin(hurt*15-1)*hurt+.06*sin(free*17-1)*joy)
    B.tag.rotation.set(-lean*.6+.12*sin(t*1.9)+late*4-.5*fling+.25*w,0,.10*sin(t*1.4)+.5*sin(ago*15)*(1-step(.1,.8,ago))+.35*sin(t*8)*joy)
    for(let i=0;i<4;i++){
      const q=legs[i],o=stride(q.front?p+.10:p,duty,reach,1),lift=o.y*go,fall=air;let x=0,h=lift*(q.front?.20:.12),v=o.z+(q.front?0:.03*go),r=0
      if(!o.down&&go>0){v+=(q.front?.10:-.20)*lift;r=q.front?-.45*lift*fall:.85*lift}
      if(bub>0){h+=bub*(q.front?.21:.17);v+=(q.front?.03:-.10)*bub;x+=q.side*.05*bub;r+=(q.front?-.2:.6)*bub}
      if(w>0||fling>0){x+=q.side*.02*w;v+=(q.front?.04:0)*w;if(q.front){h+=.045*fling;r+=.25*fling}}
      if(q.front&&spent>0&&!live)x+=q.side*.03*spent
      // A foot turns on its toes, not in the ground.
      if(r>0)h+=sin(r)*(q.front?.17:.35)
      q.leg.set(x,max(0,h),v,h>.002?r:0)
    }
    f.lamp=live?1-step(.16,.44,strike):max(min(w*1.8,step(.02,.85,wind)),.16*(1-spent)*(.7+.3*pulse))
    f.cross=lost*max(.30+.40*alert,.85*w,live?.8:0);f.shut=max(f.shut,lost*mix(mix(.56,.36,alert),.18,max(w,fling))+.22*spent*(live?0:1)*lost);if(free>.05)f.shut=lost*.3*(1-gasp);f.wince=hurt>.15&&free<.05?1:0;f.joy=free>.66?1:0
    f.blush=mix(.0,1,glad);if(alert>.3||w>0){f.x*=.2;f.y=.05+.2*w}
  }
}
