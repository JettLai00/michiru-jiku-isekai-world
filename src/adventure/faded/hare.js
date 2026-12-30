// Lantern hare: lights the way home for anyone who walks slowly enough.
import {Clay,ticks,path,profile,step,mix,bell,hash} from './craft.js'
import {dyesFrom} from './paint.js'
import {stride,sin,cos,PI,min,max,abs} from './rig.js'

const tau=2*PI
export const lanternhare={
  name:'lanternhare',fine:[1,.68],tall:.52,radius:.2,hue:0xf6b64a,line:.72,
  dyes:hue=>dyesFrom(hue,{accent:-.10,light:.0,deep:-.06}),
  bones:{
    body:[null,[0,.115,-.05]],chest:['body',[0,.135,.04]],head:['chest',[0,.205,.085]],
    earL:['head',[.032,.285,.070]],earL2:['earL',[.050,.375,.055]],earR:['head',[-.032,.285,.070]],earR2:['earR',[-.050,.375,.055]],
    tail:['body',[0,.150,-.150]],lamp:['tail',[0,.205,-.205]],
    armL:['chest',[.045,.085,.075]],armR:['chest',[-.045,.085,.075]],footL:[null,[.062,.022,-.035]],footR:[null,[-.062,.022,-.035]]
  },
  face:{eye:[.056,.218,.150],across:[1,0,-.78],up:[0,1,-.10],size:[.0235,.030],mouth:[.183,.165,.0125,0]},
  build(m,fine){
    const clay=new Clay(.03);clay.floor=.002;clay.sole=.005
    clay.ball('body',[0,.112,-.050],[.092,.096,.108]).ball('body',[.056,.082,-.052],[.050,.066,.076],{both:true,k:.025}).ball('chest',[0,.128,.040],[.068,.080,.066]).ball('chest',[0,.142,.088],[.046,.046,.036],{tone:[0,1,0],k:.02})
      .ball('head',[0,.215,.092],[.080,.070,.076]).ball('head',[.030,.190,.140],[.028,.021,.026],{both:true,k:.026,tone:[0,1,0]}).ball('head',[.052,.196,.098],[.036,.036,.040],{both:true,k:.03}).ball('head',[0,.205,.164],[.0095,.0075,.008],{k:.006,tone:[1,0,0]})
      .ball('foot*',[.062,.021,-.015],[.028,.021,.068],{k:.02,tone:[0,1,0]}).limb('arm*',[.040,.092,.078],[.040,.020,.100],.024,.019,{k:.02}).ball('arm*',[.040,.016,.108],[.021,.016,.028],{k:.014,tone:[0,1,0]})
    clay.q.forEach(o=>{for(const n of ['body','head'])if(o.bone===n+'L'||o.bone===n+'R')o.bone=n})
    m.skin(clay,ticks(fine,-.125,.0145,.125),ticks(fine,-.018,.0155,.17,.0135,.31),ticks(fine,-.18,.017,.03,.0135,.20),{soft:.012,hold:(x,y,z)=>z<.062&&abs(x)>.02?['foot'+(x>0?'L':'R'),step(.050,.020,y)]:null})
    for(const [q,s] of [['L',1],['R',-1]])m.leaf(m.count(5,4),m.count(11,7),(u,v)=>{
      const w=.030*sin(PI*min(1,.10+v*.90))**.62*(1-.12*v),x=(u-.5)*2,y=.262+.205*v;return [s*(.030+.034*v+.010*v*v)+x*w,y-.02*v*v,.072-.030*v-.012*sin(v*PI)-.014*(1-x*x)+.004]
    },{kind:9,thick:(u,v)=>.0075*(1-v*.5)*(.4+.6*sin(PI*u)),bone:(u,v)=>{const k=step(.30,.62,v);return [['ear'+q,1-k],['ear'+q+'2',k]]},tone:[0,0,0],ao:(u,v)=>mix(.6,1,min(1,v*2))})
    // The tail: a bent twig, and a paper lantern that hangs from its tip.
    m.strand(path([[0,.135,-.125],[0,.175,-.175],[0,.235,-.200],[0,.268,-.225],[0,.262,-.252]],m.count(10,6)),t=>.0085*(1-t*.45),{sides:6,kind:4,tone:[1,0,0],bone:'tail',seat:clay,melt:.01})
    const rows=[],ribs=5;for(let i=0;i<=ribs*2;i++){const y=i/(ribs*2),q=(y-.5)*2;rows.push([y*.096,.053*Math.sqrt(max(.14,1-(q*.90)**2))*(i%2?1.035:.95)])}
    m.turned([0,.244,-.250],[0,-1,0],rows,m.count(16,10),{kind:5,bone:'lamp'})
    for(const [y,h] of [[.250,.010],[.150,.009]])m.turned([0,y,-.250],[0,-1,0],[[0,0],[0,.020],[h*.3,.024],[h*.7,.024],[h,.020],[h,0]],m.count(10,7),{kind:4,tone:[1,0,0],bone:'lamp'})
    m.strand([[0,.264,-.250],[0,.256,-.250],[0,.246,-.250]],.0035,{sides:4,kind:4,tone:[1,0,0],bone:'lamp'})
    m.strand([[0,.144,-.250],[0,.134,-.250],[0,.118,-.250],[0,.098,-.250]],profile([[0,.004],[.3,.009],[.75,.010],[1,.001]]),{sides:6,kind:3,bone:'lamp',flow:t=>.03*t})
  },
  marks:`
    if(kind<.5||kind>8.5){
      float fur=cloud(r*vec3(260.,90.,120.)),n=cloud(r*22.);
      vec3 coat=mix(dye[2],dye[0],.34+.16*n);bool ear=kind>8.5;
      if(!ear){
        coat=mix(coat,mix(dye[0],dye[1],.25),smoothstep(.35,.95,vTurn.y+.25*(n-.5))*smoothstep(.13,.03,r.z)*.75);
        coat=mix(coat,vec3(1.,.985,.95),smoothstep(-.1,-.65,vTurn.y)*.8);
        // A star on the brow, as if somebody touched it with a wet brush.
        vec2 p=vec2(r.x,r.y-.262);float a=atan(p.x,p.y);coat=mix(coat,dye[3],cut(length(p)*(1.+.40*cos(a*5.))-.0135)*step(.1,r.z));
      }
      c=mix(coat,mix(vec3(1.,.985,.95),dye[2],.25),vTone.g);c=mix(c,dye[1]*.45,vTone.r);if(!ear)c=mix(c,vec3(.36,.14,.16),cut(length((r.xy-vec2(0.,.2065))/vec2(.0085,.0062))-1.)*step(.12,r.z));
      if(ear){float in_=(1.-smoothstep(.22,.34,abs(vPart.y-.5)))*step(.3,vTurn.z)*smoothstep(.02,.1,vPart.z);c=mix(c,mix(dye[3],vec3(1.,.72,.70),.55),in_*.8);c=mix(c,dye[1],smoothstep(.70,.86,vPart.z+.10*(n-.5)));}
      c*=.94+.08*fur;
    }else if(kind<3.5){c=dye[3];}
    else if(kind<4.5){c=mix(vec3(.30,.15,.10),dye[1],.3);shine=.4;}
    else{
      float v=vPart.z,rib=cut(abs(fract(v*5.)-.0)-.09)+cut(abs(fract(v*5.)-1.)-.09),heart=exp(-pow((v-.52)/.36,2.));
      c=mix(vec3(1.,.80,.46),dye[4],.45)*(.86+.14*cloud(r*170.));c=mix(c,dye[1],rib*.45);
      lit+=mix(dye[4],vec3(1.,.62,.25),.5)*heart*tide.z*(1.-.7*rib)*.62;
    }`,
  pace:2,
  wire(r){r.up=0},
  pose(rig,s,f){
    const {B,rest,two}=rig,{t,dt,move,alert}=s,still=1-step(.02,.2,move)
    // Now and then, or when something stirs, it stands up to listen.
    const c=t%11,want=still*max(alert,step(3.2,3.8,c)*(1-step(7.4,8,c)));rig.up+=(want-rig.up)*(dt?1-Math.exp(-7*dt):1);const up=rig.up,low=1-up
    // Two metres a second in hops of three quarters of a metre.
    const rate=1.3+1.37*move;if(move>.02)s.walk+=dt*rate;const p=s.walk-Math.floor(s.walk),duty=.34,air=p<duty?0:sin(PI*(p-duty)/(1-duty)),dip=p<duty?sin(PI*p/duty):0,q=stride(p,duty,2*move*duty/rate,0),lean=p<duty?-.18*(1-2*p/duty):.30*cos(PI*(p-duty)/(1-duty))
    const y=.13*air*move-.018*dip*move,breath=sin(t*3.1),sniff=max(0,sin(t*.7))*sin(t*19)
    B.body.position.set(0,rest.body.y+y+.012*up+.20*max(0,-lean)*move,rest.body.z-.004*up);B.body.rotation.set(-lean*move-.62*up,0,.02*sin(t*.8)*still);B.body.scale.set(1+.04*dip*move,1-.09*dip*move+.02*breath*still,1+.03*air*move)
    B.chest.rotation.set(-.32*up+.25*lean*move+.02*breath,.05*sin(t*.5)*still,0)
    const turn=still*(.55*sin(t*.63)*(1-alert)*step(-.2,.5,sin(t*.31)))
    B.head.rotation.set(.86*up+.55*lean*move+.03*sniff*still-.05,turn,.10*sin(t*.47)*still);B.head.position.set(0,rest.head.y+.004*sniff*still,rest.head.z)
    // Ears turn on their own, one after the other.
    for(let i=0;i<2;i++){
      const o=two[i],k=o.k,at=o.at.foot
      const hear=sin(t*.9+k*1.3)*(.4+.6*up),flick=max(0,sin(t*1.7+k*2)-.93)*10
      o.ear.rotation.set(-.16*still-.95*move*(.6+.4*air)+.10*up+.12*flick-.25*low*still*(.5+.5*k*sin(t*.4)),k*(.75*hear*still),k*(-.06-.16*low*still+.05*sin(t*1.1)));o.ear2.rotation.set(-.35*move*(1-air)+.22*move*air-.35*low*still*(.5-.5*k*sin(t*.4))+.05*sin(t*2+k),0,k*(-.20*low*still*(.5-.5*k*sin(t*.4))))
      o.arm.rotation.set(up*(1.05+.10*sin(t*2+k))+move*(air*.9*cos(PI*p)-.2),0,-k*.12*up)
      const g=o.foot;g.position.set(at.x,at.y+(y>0?y*.92:0),at.z+q.z+.012*up);g.rotation.set(move*air*(1.0-1.6*p),0,0)
    }
    B.tail.rotation.set(.16*sin(t*1.6)*still+.35*lean*move+.52*up-.25*move*air,.14*sin(t*1.1),0);B.lamp.rotation.set(-B.tail.rotation.x-B.body.rotation.x+.20*sin(t*2.1-.8)*(still+.6),0,.16*sin(t*1.7));B.lamp.position.set(0,rest.lamp.y,rest.lamp.z)
    f.lamp=.75+.12*sin(t*2.3)+.05*sin(t*6.1)+.25*alert;f.smile=.8;f.blush=.9;if(alert>.3)f.shut=0
    s.free=1
  }
}
