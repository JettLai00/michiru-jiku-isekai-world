// Chalk Mole: it dug through a seam of chalk, liked it, and never washed.
// It wears half a flowerpot and goggles it always forgets to pull down.
import * as T from 'three'
import {Clay,ticks,path,profile,step,mix,bell,hash,add,unit,cross} from './craft.js'
import {dyesFrom} from './paint.js'
import {stride,sin,cos,exp,PI,min,max,abs} from './rig.js'

const tau=2*PI,deep=-1.62,rays=11
const arm=new T.Vector3()
// The hand as a flat fan: where it starts, where its fingers point, its palm.
const palm=[.435,.425,.185],down=unit([.30,-.86,.36]),out=unit([.62,.30,.72]),wide=unit(cross(down,out))
const finger=(a,l,h=0)=>add(add(add(palm,down,cos(a)*l),wide,sin(a)*l),out,h)
export const chalkmole={
  name:'chalkmole',fine:[.85,.49],tall:1.04,radius:.6,hue:0xa986ff,reach:2.3,
  dyes:hue=>dyesFrom(hue,{accent:.45,light:.03,deep:-.03}),
  greys:[0x343a56,0xbcc5d8],
  bones:{
    body:[null,[0,.36,0]],head:['body',[0,.60,.05]],snout:['head',[0,.645,.27]],star:['snout',[0,.640,.462]],
    gog:['head',[0,.690,.080]],pot:['head',[.01,.855,.030]],sprout:['pot',[.025,1.015,.018]],
    armL:['body',[.285,.520,.075]],handL:['armL',[.410,.450,.165]],armR:['body',[-.285,.520,.075]],handR:['armR',[-.410,.450,.165]],
    tail:['body',[0,.205,-.31]],footL:[null,[.165,.060,.040]],footR:[null,[-.165,.060,.040]],
    mound:[null,[0,-.70,0]],clodA:[null,[.16,-.80,.10]],clodB:[null,[-.18,-.80,.02]],clodC:[null,[.03,-.80,-.17]],clodD:[null,[-.05,-.80,.20]]
  },
  face:{eye:[.128,.722,.290],across:[1,0,-.55],up:[0,1,-.20],size:[.034,.038],mouth:[.520,.20,.052,.8]},
  build(m,fine){
    const clay=new Clay(.08)
    clay.ball('body',[0,.385,-.015],[.350,.335,.320]).ball('body',[0,.330,.075],[.300,.250,.275]).ball('body',[.17,.235,.02],[.17,.15,.20],{both:true})
      .ball('head',[0,.690,.080],[.262,.222,.245],{k:.10}).ball('head',[.125,.625,.185],[.110,.092,.105],{both:true,k:.06}).ball('head',[0,.560,.215],[.120,.075,.120],{k:.05}).limb('snout',[0,.648,.270],[0,.640,.435],.092,.046,{k:.07})
    m.skin(clay,ticks(fine,-.41,.046,-.24,.038,.24,.046,.41),ticks(fine,.02,.049,.50,.037,.95),ticks(fine,-.46,.050,.12,.037,.54),{soft:.05})
    // The star: a button of a nose with eleven soft fingers.
    m.turned([0,.640,.435],[0,0,1],[[0,.040],[.016,.050],[.034,.047],[.046,.031],[.052,0]],m.count(14,9),{kind:12,bone:'star'})
    for(let i=0;i<rays;i++){
      const a=(i+.5)/rays*tau,l=.072+.007*(i%2),e=[sin(a),cos(a),0],p=k=>[e[0]*k,.640+e[1]*k,0]
      m.strand(path([[...p(.030).slice(0,2),.452],[...p(.030+l*.45).slice(0,2),.466],[...p(.026+l).slice(0,2),.484]],m.count(4,4)),t=>t>.99?0:.0150*(1+.30*sin(PI*min(1,t*1.1))),{sides:m.count(6,5),kind:12,bone:'star',tone:t=>[t,0,0]})
    }
    // Goggles, pushed up on the brow since this morning.
    const c=[0,.690,.080],tilt=.52,ry=[0,cos(tilt),-sin(tilt)],rz=[0,sin(tilt),cos(tilt)]
    for(const s of [1,-1]){
      const dir=unit(add(rz,[s*.42,0,0])),at=add(add(add(c,rz,.208),[s*.092,0,0]),ry,.012)
      m.turned(at,dir,[[-.030,.066],[.012,.070],[.030,.074],[.042,.071],[.044,.060],[.034,.055]],m.count(18,12),{kind:6,bone:'gog'})
      m.turned(at,dir,[[.032,.056],[.041,.036],[.044,0]],m.count(16,10),{kind:6,bone:'gog',tone:[0,0,1]})
    }
    m.strand(path([add(add(c,rz,.262),[-.036,0,0]),add(add(c,rz,.268),ry,.006),add(add(c,rz,.262),[.036,0,0])],3),.013,{sides:6,kind:6,bone:'gog'})
    const strap=a=>{const h=[sin(a),.42*max(0,cos(a))**1.2-.02,cos(a)];let k=.14;while(k<.5&&clay.at(c[0]+h[0]*k,c[1]+.02+h[1]*k,c[2]+h[2]*k)<.007)k+=.004;return [c[0]+h[0]*k,c[1]+.02+h[1]*k,c[2]+h[2]*k]}
    m.leaf(2,m.count(24,14),(u,v)=>{const a=.50+v*(tau-1.0),x=(u-.5)*2;return add(strap(a),[0,1,0],x*.019)},{kind:6,tone:[1,0,0],thick:()=>.006,bone:(u,v)=>{const k=step(-.2,.75,cos(.50+v*(tau-1.0)));return [['gog',k+.001],['head',1-k]]}})
    // Half a flowerpot. The rim is chipped, the drain hole has a tenant.
    const lean=unit([.10,1,-.10]),foot=[.004,.822,.028],chip=q=>1-.17*step(.24,.10,abs(q-1.15))-.08*step(.16,.06,abs(q-1.50))-.10*step(.12,.04,abs(q-4.1))
    m.turned(foot,lean,[[.030,.120],[.004,.196],[-.004,.212],[.006,.222],[.050,.226],[.058,.216],[.060,.192],[.120,.166],[.166,.146],[.174,.136],[.174,.046],[.150,.040],[.146,0]],m.count(26,16),{kind:1,bone:'pot',shape:(q,v)=>v<.48?chip(q):1})
    const top=add(foot,lean,.150)
    m.strand(path([top,add(top,[.006,.045,.004]),add(top,[.020,.085,.004])],m.count(5,3)),t=>.0085*(1-t*.4),{sides:5,kind:2,bone:'sprout'})
    for(const s of [1,-1])m.leaf(m.count(4,3),m.count(6,4),(u,v)=>{const x=(u-.5)*2,w=(s>0?.032:.026)*sin(PI*min(1,v*.92+.06))**.8,l=(s>0?.105:.080)*v;return [top[0]+.018+s*l,top[1]+.080+.055*sin(v*2.2)*(s>0?1:.8)-.010*x*x,top[2]+.004+x*w]},{kind:2,thick:()=>.0035,bone:'sprout',tone:[s>0?1:0,0,0]})
    // Arms and the two spades they carry.
    const arms=new Clay(.045)
    arms.limb('arm*',[.262,.540,.070],[.405,.455,.160],.090,.072).ball('hand*',add(palm,down,.040),[.080,.085,.066],{both:true,tone:[0,1,0]})
    for(let i=0;i<5;i++){const a=(i-2)*.40+.04;arms.limb('hand*',finger(a,.045),finger(a,.160),.052,.047,{k:.045,tone:[0,1,0]})}
    m.skin(arms,[...ticks(fine,-.76,.0325,-.17),...ticks(fine,.17,.0325,.76)],ticks(fine,.06,.0325,.65),ticks(fine,-.04,.0325,.44),{soft:.03,kind:8})
    for(const [q,s] of [['L',1],['R',-1]])for(let i=0;i<5;i++){
      const a=(i-2)*.40+.04,l=.292-.020*abs(i-2.2),p=[finger(a,.150),finger(a,.215,.012),finger(a*.97,l,.022)]
      m.strand(path(p,m.count(5,3)).map(o=>[o[0]*s,o[1],o[2]]),profile([[0,.036],[.45,.037],[.86,.024],[1,0]]),{sides:m.count(7,5),flat:.62,kind:8,up:[wide[0]*s,wide[1],wide[2]],bone:'hand'+q,tone:t=>[0,1,step(.15,.45,t)]})
    }
    const feet=new Clay(.035);feet.floor=.002
    feet.ball('foot*',[.168,.046,.075],[.086,.046,.125],{both:true,tone:[.5,0,0]}).limb('foot*',[.160,.070,.020],[.140,.185,.010],.076,.085)
    for(const a of [-1,0,1])feet.limb('foot*',[.168+a*.046,.036,.160],[.168+a*.060,.022,.222-.012*abs(a)],.030,.014,{both:true,k:.018,tone:[0,1,1]})
    m.skin(feet,[...ticks(fine,-.285,.033,-.04),...ticks(fine,.04,.033,.285)],ticks(fine,-.03,.033,.29),ticks(fine,-.11,.034,.26),{soft:.03,kind:8})
    m.strand(path([[0,.215,-.27],[0,.200,-.35],[0,.215,-.42],[0,.250,-.465]],m.count(7,5)),profile([[0,.045],[.5,.036],[.85,.022],[1,0]]),{sides:m.count(8,6),kind:8,bone:'tail',seat:clay,melt:.03,tone:[.4,0,0]})
    // Loose earth: under the ground until it is needed.
    m.turned([0,-.70,0],[0,1,0],[[-.10,.400],[.000,.375],[.035,.330],[.085,.250],[.130,.150],[.150,.060],[.152,0]],m.count(20,13),{kind:7,bone:'mound',shape:(q,v)=>1+(.10*sin(q*3+v*4)+.07*sin(q*7+v*9))*(1-v*.6)})
    m.part(false,()=>{for(let i=0;i<5;i++){const a=i*2.4+.4,r=.17+.10*hash(i),k=.035+.022*hash(i+4);m.pebble([sin(a)*r,-.70+.135-.26*(r-.10),cos(a)*r],[k,k*.8,k],m.count(6,5),m.count(4,3),{kind:7,bone:'mound',seed:i,tone:[i%2,0,0]})}
    for(const [i,n,x,z] of [[0,'A',.16,.10],[1,'B',-.18,.02],[2,'C',.03,-.17],[3,'D',-.05,.20]])m.pebble([x,-.80,z],[.052-.006*i,.040,.046],m.count(7,5),m.count(5,4),{kind:7,bone:'clod'+n,seed:i*2+1,tone:[i%2,0,0]})})
  },
  marks:`
    float n1=cloud(r*30.),fine_=cloud(r*vec3(120.,90.,120.));vec3 chalk=vec3(.985,.975,.95),plush=mix(dye[0],dye[1],.30);
    // Velvet is brightest where it turns away.
    float graze=pow(1.-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),2.2);
    if(kind<.5||kind>7.5&&kind<8.5){
      bool limb=kind>.5;float w=cloud(r*vec3(9.,9.,9.));
      c=mix(plush,dye[1],.30*smoothstep(.2,.9,vTurn.y)+.22*(w-.5));
      if(!limb){
        // The face is paler, with a soft edge like a hood.
        float hood=smoothstep(.045,-.045,length((r-vec3(0.,.640,.33))*vec3(.92,1.12,.8))-.175+.05*(w-.5))*step(.1,r.z);
        c=mix(c,mix(dye[0],dye[2],.62),hood);
        // Chalk on the belly, wiped there with both hands.
        vec2 b=vec2(r.x,r.y-.335);float dust=smoothstep(.10,-.08,length(b*vec2(.98,1.05))-.215+.17*(w-.5)+.10*(n1-.5)+.9*max(0.,.20-r.z));
        c=mix(c,mix(dye[2],chalk,.75),dust*(.55+.45*smoothstep(.25,.6,n1+dust*.3)));
        // A curl somebody drew there.
        float l=length(b*vec2(1.,1.06)),a=atan(b.x,b.y),turn_=abs(fract(l*17.-a/6.2832)-.5);
        c=mix(c,mix(dye[1],dye[0],.35),cut((.5-turn_-.085)*.055)*step(l,.118)*step(.012,l)*step(.1,r.z)*step(.30,fine_));
        float print=smoothstep(.60,.80,cloud(r*vec3(15.,13.,15.)+7.)*.8+.3*n1)*smoothstep(.38,.62,cloud(r*62.));c=mix(c,mix(dye[2],chalk,.6),print*.36*smoothstep(.62,.35,r.y));
        wash=.03*dust;keep=.08*(1.-dust);
      }else{
        float pale=smoothstep(.25,.75,vTone.g+.35*(n1-.5)),nail=smoothstep(.45,.75,vTone.b);
        c=mix(c,mix(dye[2],chalk,.80),pale);c*=1.-.10*pale*smoothstep(.55,.75,fine_)*(1.-nail);
        c=mix(c,chalk,nail*.9);c=mix(c,mix(dye[3],chalk,.35),nail*smoothstep(.60,.72,cloud(r*21.+2.))*.8);
        if(r.y<.14)c=mix(c,mix(dye[0],dye[2],.45),smoothstep(.2,.45,vTone.r)*(1.-pale));
        // Dust climbs the arm in a cloud and stops.
        if(r.y>.3)c=mix(c,mix(dye[2],chalk,.6),smoothstep(.55,.40,r.y+.16*(n1-.5))*.65*(1.-pale));
        wash=.05*pale;
      }
      c=mix(c,mix(dye[2],dye[0],.25),graze*.62);c*=.95+.09*fine_;
    }else if(kind<1.5){
      // Fired clay, cracked twice and still good.
      float e=crackle(vec3(r.x,r.y*.8,r.z)*vec3(7.6)+vec3(n1*.35)+2.7),rim=step(r.y,.885);vec3 clay=mix(vec3(.86,.47,.31),vec3(.70,.33,.24),.6*cloud(r*13.));
      c=mix(clay,clay*1.13,rim);c=mix(c,vec3(.94,.86,.76),smoothstep(.60,.74,cloud(r*17.+9.))*.6);
      c=mix(c,vec3(.24,.10,.10),cut((e-.040)*.12)*step(.42,cloud(r*5.+1.)));c*=mix(.45,1.,smoothstep(.035,.055,length(r.xz-vec2(.022,.010)))+step(r.y,.94));keep=.16;
    }else if(kind<2.5){c=mix(vec3(.40,.74,.34),vec3(.68,.88,.40),smoothstep(.2,.9,vPart.z));c*=1.-.22*cut(abs(vPart.y-.5)-.05);keep=.38;}
    else if(kind<6.5){
      if(vTone.b>.5){
        // Dusty glass. When it is happy the glass shows it.
        float s=sign(r.x);vec3 q=r-vec3(s*.108,.800,.262);vec2 g=vec2(q.x*.95,q.y*.90-q.z*.45)/.055;
        float clear=smoothstep(.35,.75,tide.x);c=mix(vec3(.30,.36,.52),mix(dye[1]*.55,dye[4],.45),clear);c=mix(c,c*1.5+.08,smoothstep(.1,-.9,g.y));
        float d=smoothstep(.40,.66,cloud(r*24.)+.30*length(g)-.12);c=mix(c,mix(dye[2],chalk,.7),d*mix(.72,.18,clear));
        c=mix(c,chalk,cut(max(abs(g.x*.75+g.y-.62)-.10,length(g)-.80))*.75);
        c=mix(c,chalk,cut(max(abs(g.y+.02-.40+.75*g.x*g.x)-.13,abs(g.x)-.62))*step(.5,mood.z));shine=1.;keep=.05;
      }else if(vTone.r>.5){c=mix(vec3(.46,.28,.24),vec3(.34,.20,.20),n1);c=mix(c,vec3(.92,.80,.62),cut(abs(abs(vPart.y-.5)-.36)-.03)*step(.4,fract(vPart.z*34.)));}
      else{c=mix(vec3(.98,.76,.36),vec3(.80,.52,.26),smoothstep(.55,.75,n1)*.6);shine=1.;keep=.10;}
    }else if(kind<7.5){
      // Earth stays earth, whatever happened to the colours.
      c=mix(vec3(.47,.31,.22),vec3(.33,.21,.17),smoothstep(.35,.7,cloud(r*15.)));c=mix(c,vec3(.62,.44,.31),smoothstep(.62,.70,fine_)*.8);c=mix(c,vec3(.93,.90,.84),smoothstep(.83,.86,cloud(r*37.+3.)));c*=vTone.r>.5?1.14:1.;keep=1.;
    }else{
      // The one part of it that never quite lost its pink.
      float t=vTone.r;c=mix(vec3(1.,.56,.62),vec3(1.,.74,.74),t);vec2 q=vec2(abs(r.x)-.017,r.y-.643);
      if(r.z>.470&&length(r.xy-vec2(0.,.640))<.05)c=mix(c,vec3(.45,.13,.22),cut(length(q/vec2(.0085,.0125))-1.));keep=.42;shine=.55;
    }`,
  pace:2.2,
  wire(r){r.squat=0;r.lag=0;r.turn=0;r.clods=['A','B','C','D'].map((n,i)=>({b:r.B['clod'+n],home:r.rest['clod'+n],a:i*1.7+.6,k:.75+.12*i}))},
  pose(rig,s,f){
    const {B,rest,two,clods}=rig,{t,dt,wind,strike,hurt,free,alert}=s,glad=step(.5,.68,free),lost=1-step(.25,.5,free),live=strike>0,move=s.move*(live?0:1-step(0,.10,wind))
    // Short legs, quick steps.
    const rate=1.45+1.85*move,duty=.50,reach=2.2*move*duty/rate;if(move>.004)s.walk+=dt*rate
    const p=s.walk,sway=sin((p+.02)*tau)*move,bounce=abs(sin((p-.0)*tau))*move,still=(1-step(.02,.25,s.move))*(live?step(.88,1,strike):1-step(0,.08,wind))
    // Going in: a stretch, a tip forward, and gone. Down there it turns round.
    const w=live?0:wind,up=step(0,.12,w)*(1-step(.12,.25,w)),tip=step(.12,.36,w)*(1-step(.54,.68,w)),sink=step(.22,.54,w)**1.12
    let y=.07*up+.30*bell(w-.23,.085)*step(.09,.19,w),turn=-.20*up+2.72*tip
    y=mix(y,deep,sink)
    // Coming out: fastest at the ground, still at the top, down on both feet.
    const rise=min(1,strike/.45),fall=step(.45,.52,strike)*min(1,max(0,(strike-.45)/.43)),land=step(.84,.93,strike)
    if(live){y=strike<.45?mix(deep,.74,1-(1-rise)**2.1):.74*(1-((strike-.45)/.43)**2);y=strike>.88?0:y;turn=-.16*step(.25,.45,strike)*(1-fall)}
    if(live)rig.squat=land;else rig.squat*=dt?exp(-6.5*dt):0
    const squat=rig.squat,air=live?step(.02,.10,y)+step(.02,.1,-y):step(.10,.18,w),off=min(1,air),burst=live?step(.18,.36,strike)*(1-step(.70,.92,strike)):0
    const breath=sin(t*1.8),hop=glad*(1-step(.80,.90,free))*abs(sin((free-.5)*PI*7)),dance=glad*sin(t*5.2)
    const long=live?.14*(1-step(.30,.55,strike)):.08*up+.12*step(.12,.2,w)*(1-step(.5,.6,w)),press=.17*squat+.035*alert*lost*0+.10*hurt*sin(hurt*PI)
    const sy=1+long-press+.014*breath*still+.05*bounce-.02*move,sx=1/Math.sqrt(sy)
    B.body.scale.set(sx,sy,sx)
    B.body.position.set(.030*sway+.024*dance,rest.body.y*(1-press*.9)+y+.030*bounce+.13*hop,-.05*hurt+.10*step(.08,.22,w)*(1-sink)-.02*up+.02*move)
    B.body.rotation.set(turn+.10*move-.20*hurt+.05*alert*lost*still-.03*glad,.16*cos(p*tau)*move+.05*sin(t*.6)*still,-.13*sway+.03*sin(t*.9)*still-.13*dance+.09*sin(hurt*15)*hurt)
    // It hears and smells more than it sees.
    const want=still*(1-alert)*lost*.55*Math.tanh(2.5*sin(t*.57));rig.turn+=(want-rig.turn)*(dt?1-exp(-5*dt):1);const look=rig.turn,smell=still*step(.1,.6,sin(t*.8))
    B.head.rotation.set(-.10*smell-.12*alert*lost*still-.08*move-.25*burst-.16*up+.20*squat+.14*hurt-.06*glad+.02*breath*still,look+.10*sin(hurt*17)*hurt,.10*sin(t*.43)*still+.10*sway+.16*sin(t*5.2-.7)*glad)
    B.snout.rotation.set(.07*sin(t*9)*smell,.10*sin(t*7.3)*smell+.10*look,0)
    const pulse=.07*sin(t*13)*max(smell,alert*.8)+.03*sin(t*3)+.16*alert*lost+.10*burst-.15*hurt;B.star.scale.set(1+pulse,1+pulse,1);B.star.rotation.z=.10*sin(t*2.2)+.35*sin(t*17)*w*(1-sink)
    // The goggles drop when the colour reaches them; it never sees that coming.
    const drop=step(.50,.60,free)+.12*bell(free-.63,.035);B.gog.position.z=rest.gog.z+.030*drop;B.gog.rotation.x=.42*drop-.03*bounce+.05*squat-.06*burst
    const lag=B.body.position.y-rest.body.y-rig.lag;rig.lag+=lag*(dt?1-exp(-16*dt):1);const late=live||w>.05?max(-.03,min(.05,-lag*.12)):0
    B.pot.position.set(rest.pot.x,rest.pot.y+max(0,late)+.018*hop+.012*bounce,rest.pot.z);B.pot.rotation.set(.04*bounce-.10*hurt,.03*sway,.05*sway-.07*dance*.8+.08*sin(hurt*12)*hurt)
    B.sprout.rotation.set(.12*sin(t*2.3)-.5*max(-1,min(1,late*20)),.2*sin(t*1.1),.14*sin(t*1.7)-.28*sway+.35*dance+.30*lost);B.sprout.scale.setScalar(mix(.82,1.15,glad))
    // Clap: both spades swing round in front of the belly and meet.
    const clap=glad*(.5+.5*cos(t*10.4)),reachUp=max(burst,up*.9,step(.10,.20,w)*(1-step(.55,.66,w))*.95,live?1-step(.80,.92,strike):0),guard=alert*lost*(1-reachUp)*(1-hurt)
    for(let i=0;i<2;i++){
      const {k,arm:a,hand:h,foot:b,at}=two[i],flap=sin(p*tau+(k>0?0:PI))*move
      a.position.set(at.arm.x-k*(.10*glad+.03*guard),at.arm.y-.02*glad,at.arm.z+.14*glad+.06*guard)
      a.rotation.set(-.85*guard-.70*glad+.45*flap-.10*reachUp-.35*squat,k*(-.60*guard-mix(.15,1.14,clap)*glad+.10*hurt),k*(2.25*reachUp-.05*guard+.38*move-.50*glad+.75*hurt+.45*squat+.04*breath*still+.10*sin(t*31)*w*(1-sink)))
      h.rotation.set(-.30*guard-.15*glad+.20*flap,k*(-.35*glad*clap),k*(.18*reachUp+.05*guard+.18*hurt+.06*sin(t*1.8-.8)*still))
      const q=stride(p+(k>0?0:.5),duty,reach,.095*min(1,move*1.6))
      // In the air the feet hang on the body, on the ground they stay put.
      arm.set(at.foot.x,at.foot.y-rest.body.y+.03*off,at.foot.z).applyQuaternion(B.body.quaternion).add(B.body.position)
      const beat=glad*max(0,k*sin(t*5.2))*.035
      b.position.set(mix(at.foot.x*(1+.10*squat),arm.x,off),mix(at.foot.y+q.y+beat+.13*hop,arm.y,off),mix(at.foot.z+q.z,arm.z,off))
      b.rotation.set(mix(q.roll*.30*move-.5*beat*8*.3+.25*hop,turn+.45*burst-.2*sink,off),k*.10,0)
    }
    B.tail.rotation.set(.12*sin(t*1.5)-.3*burst,.25*sin(t*1.9)*still+.5*sin(t*10.4)*glad+.25*sway,0)
    // The earth: swells as it goes in, wanders while it is below, breaks open.
    const heap=live?1-step(.42,.86,strike):step(.28,.46,w),open=live?step(.10,.32,strike):0,run=heap*(live?0:step(.42,.5,w))
    B.mound.position.set(.030*sin(t*9.1)*run,mix(rest.mound.y,.012+.012*sin(t*17)*run,heap)-.05*open,.035*sin(t*7.3)*run);B.mound.rotation.set(.07*sin(t*12.7)*run,.25*sin(t*3.1)*run+wind*.8,.07*sin(t*10.9)*run)
    const spread=mix(.35,1,heap);B.mound.scale.set(spread*(1+.42*open+.05*sin(t*14)*run),mix(.2,1,heap)*(1-.55*open)*(1+.10*sin(t*15+1)*run),spread*(1+.42*open+.05*cos(t*14)*run))
    for(let i=0;i<clods.length;i++){
      const {b,home,a,k}=clods[i],e=live?min(1,max(0,(strike-.10)/(.55+.09*i))):min(1,max(0,(w-.24-.02*i)/.22)),h=e>0&&e<1?sin(PI*e):0,r=.16+(live?.62:.30)*e*k
      b.position.set(e>0&&e<1?sin(a)*r:home.x,e>0&&e<1?mix(-.10,-.14,e)+h*(live?1.05:.42)*k:home.y,e>0&&e<1?cos(a)*r:home.z);b.rotation.set(e*7+i,e*5,0)
    }
    f.cross=lost*max(.50+.30*alert,up,live?1:0);f.shut=max(f.shut,lost*(.34-.20*alert)*(1-up)*(live?0:1));f.wince=hurt>.12&&free<.05?1:0;f.joy=free>.62?1:0
    f.smile=mix(-.8,1,step(.4,.6,free));f.open=max(glad*.80,burst*.95,hurt>.12?.45:0,step(.05,.3,free)*(1-step(.42,.55,free))*.6);f.blush=mix(.30,1,glad);f.x*=.5
    if(alert>.3){f.x*=.2;f.y=.05}
  }
}
