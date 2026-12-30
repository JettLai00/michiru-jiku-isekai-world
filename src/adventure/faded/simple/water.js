// By the water: a duck for the lake, an octopus and a crab for the reef, a
// penguin for the ice.
import {Clay,ticks,path} from '../craft.js'
import {colours,coat,poser,sides,taper,step,mix,sin,cos,PI,min,max,abs} from './kit.js'

const feet=(clay,x,z,y=.045)=>clay.ball('foot*',[x,y,z+.05],[.085,.040,.12],{k:.03,tone:[0,0,1]})
const mine=(x,y)=>abs(x)>.03?['foot'+(x>0?'L':'R'),step(.12,.06,y)]:null
export const duck={
  name:'duck',fine:[.85,.55],tall:.95,radius:.4,hue:0xffd45c,line:1.05,pace:1.4,
  dyes:colours(0xffd24f,0xc97a1c,0xfff2bf,0xff8426,0xffe08a),
  bones:{body:[null,[0,.30,0]],top:['body',[0,.58,.10]],tail:['body',[0,.42,-.30]],armL:['body',[.26,.42,.02]],armR:['body',[-.26,.42,.02]],footL:[null,[.13,.04,.02]],footR:[null,[-.13,.04,.02]]},
  face:{eye:[.092,.745,.285],across:[1,0,-.42],up:[0,1,-.10],size:[.050,.066],mouth:[.5,9,.03,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.floor=.002
    clay.ball('body',[0,.32,-.02],[.29,.265,.36]).limb('tail',[0,.42,-.28],[0,.56,-.44],.10,.025,{k:.10})
      .ball('top',[0,.72,.13],[.195,.185,.185],{k:.06}).limb('body',[0,.45,.06],[0,.62,.11],.15,.12,{k:.08})
      .ball('top',[0,.665,.325],[.088,.026,.095],{k:.018,tone:[0,0,1]}).ball('top',[0,.635,.305],[.070,.020,.070],{k:.012,tone:[.25,0,.75]})
      .ball('arm*',[.285,.40,-.04],[.055,.125,.20],{k:.025,turn:[.25,0,0],tone:[.12,0,0]})
    feet(clay,.13,.03)
    m.skin(clay,ticks(fine,-.40,.030,.40),ticks(fine,-.02,.028,.95),ticks(fine,-.50,.032,.46),{soft:.04,hold:mine})
    // A lily leaf keeps the sun off, with a bite missing.
    m.turned([0,.872,.10],[.10,1,-.12],[[0,0],[.0,.12],[.004,.215],[.016,.222],[.022,.12],[.034,0]],m.count(26,16),{kind:4,bone:'top',turn:u=>1.9+u*(2*PI-.55)})
  },
  marks:coat(`if(kind>3.5){c=mix(vec3(.12,.45,.22),vec3(.34,.68,.28),smoothstep(.35,.6,abs(fract(vPart.y*9.)-.5)));keep=.85;}else c=mix(c,dye[2],smoothstep(.34,.16,r.y)*step(.09,r.y)*.8);`,.84),
  pose:poser({how:'leap',beat:.36,wide:.26})
}
export const octopus={
  name:'octopus',fine:[.85,.52],tall:1.15,radius:.45,hue:0x7a6cf0,line:1.1,pace:1.5,reach:1.6,
  dyes:colours(0x7c6df2,0x232a6b,0xe4ddff,0xff93bd,0xb5a6ff),
  bones:{body:[null,[0,.62,0]],...Object.fromEntries(Array.from({length:8},(_,i)=>{const a=(i+.5)/8*2*PI,x=sin(a),z=cos(a);return [['a'+i,['body',[x*.17,.40,z*.17]]],['b'+i,['a'+i,[x*.40,.20,z*.40]]]]}).flat())},
  face:{eye:[.125,.66,.31],across:[1,0,-.38],size:[.066,.088],mouth:[.545,.2,.045,1]},
  build(m,fine){
    const clay=new Clay(.06);clay.ball('body',[0,.76,-.02],[.335,.345,.32]).ball('body',[0,.52,0],[.27,.17,.26],{k:.09})
    m.skin(clay,ticks(fine,-.40,.036,.40),ticks(fine,.30,.036,1.16),ticks(fine,-.40,.036,.36),{soft:.05})
    for(let i=0;i<8;i++){
      const a=(i+.5)/8*2*PI,x=sin(a),z=cos(a),at=(r,y)=>[x*r,y,z*r]
      m.strand(path([at(.12,.50),at(.24,.36),at(.36,.20),at(.50,.10),at(.62,.13),at(.655,.22),at(.60,.27)],m.count(17,9)),taper([0,.095],[.4,.070],[.8,.040],[1,.012]),{sides:m.count(9,6),up:[x,.4,z],bone:t=>{const q=step(.35,.6,t);return [['a'+i,1-q],['b'+i,q]]},tone:t=>[.75*step(.72,.9,t),0,0],seat:clay,melt:.05})
    }
  },
  marks:coat(`c=mix(c,dye[2],.55*step(.62,cloud(r*7.5+3.))*step(.72,r.y));c=mix(c,dye[2],.5*smoothstep(.0,-.5,vTurn.y)*step(r.y,.45));shine=.5;`),
  pose:poser({gait:'fly',how:'lob',float:.06,more({B},s,f,o){B.body.position.y+=.24*step(0,.2,o.k)*(1-step(.7,1,o.k));for(let i=0;i<8;i++){const a=(i+.5)/8*2*PI,q=s.t*2.4+i*.9,open=.10*sin(q)+.35*o.w-.45*step(.04,.2,o.k)*(1-step(.5,.9,o.k))-.25*s.move*sin(s.t*7);B['a'+i].rotation.set(-cos(a)*open,0,sin(a)*open);const c=.22*sin(q-1)+.4*o.w;B['b'+i].rotation.set(-cos(a)*c,0,sin(a)*c)}}})
}
export const crab={
  name:'crab',fine:[.85,.55],tall:.85,radius:.55,hue:0xff6a47,line:1.1,pace:1.6,
  dyes:colours(0xff6844,0xa02a26,0xffe6cf,0xffa05a,0xffb38a),
  bones:{body:[null,[0,.36,0]],clawL:['body',[.40,.40,.16]],clawR:['body',[-.40,.40,.16]],nipL:['clawL',[.56,.52,.44]],nipR:['clawR',[-.56,.52,.44]],...Object.fromEntries(['L','R'].flatMap((q,j)=>[0,1,2].map(i=>['leg'+q+i,[null,[(j?-1:1)*(.66-.05*i),.02,.12-.22*i]]])))},
  face:{eye:[.135,.425,.325],across:[1,0,-.34],up:[0,1,-.25],size:[.074,.098],mouth:[.275,.2,.05,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.ball('body',[0,.37,0],[.45,.275,.35]).ball('body',[0,.27,.02],[.40,.16,.33],{tone:[0,.8,0]})
      .limb('claw*',[.38,.38,.18],[.56,.46,.32],.065,.075,{k:.03})
      .ball('claw*',[.57,.52,.43],[.15,.115,.165],{k:.03,turn:[-.3,.2,0]})
    m.skin(clay,ticks(fine,-.76,.036,.76),ticks(fine,.12,.033,.70),ticks(fine,-.42,.036,.64),{soft:.03})
    for(const [s,q] of [[1,'L'],[-1,'R']]){
      // Two fingers, one of them moves.
      m.strand(path([[s*.62,.47,.53],[s*.66,.46,.66],[s*.60,.47,.76]],m.count(9)),taper([0,.075],[.5,.055],[1,.008]),{sides:m.count(9,6),bone:'claw'+q,tone:[0,.25,0],seat:clay})
      m.strand(path([[s*.52,.56,.52],[s*.50,.62,.66],[s*.54,.58,.77]],m.count(9)),taper([0,.065],[.5,.048],[1,.008]),{sides:m.count(9,6),bone:'nip'+q,tone:[0,.25,0],seat:clay})
      for(let i=0;i<3;i++){const z=.12-.22*i;m.strand(path([[s*.34,.32,z*.8],[s*.54,.42,z],[s*.64-s*.05*i,.22,z],[s*.68-s*.05*i,.015,z]],m.count(12,7)),taper([0,.055],[.45,.048],[1,.012]),{sides:m.count(8,5),bone:t=>{const k=step(.25,.7,t);return [['body',1-k],['leg'+q+i,k]]},tone:t=>[.5*step(.6,1,t),0,0],seat:clay})}
    }
  },
  marks:coat(`c=mix(c,dye[2],.75*step(.66,cloud(r*9.+1.))*smoothstep(.42,.50,r.y)*step(abs(r.x),.45));shine=.35;`),
  pose:poser({how:'slam',high:.1,more({B,rest},s,f,o,{p,y}){
    const up=o.w+(o.live?1-step(.6,.75,o.k):0)
    for(const [k,q] of sides){
      B['claw'+q].rotation.set(-1.0*up+.08*sin(s.t*2+k),k*.15*sin(s.t*1.3),k*(.25*up+.05*sin(s.t*2.2)));B['nip'+q].rotation.set(-.35*up-.12*max(0,sin(s.t*3.1+k)),0,0)
      for(let i=0;i<3;i++){const b=B['leg'+q+i],r=rest['leg'+q+i],a=(p+i*.33+(k>0?0:.5))*2*PI;b.position.set(r.x,r.y+max(0,sin(a))*.09*s.move+max(0,y-.04)*.9,r.z+cos(a)*.10*s.move)}
    }
  }})
}
export const penguin={
  name:'penguin',fine:[.85,.55],tall:1.05,radius:.4,hue:0x3d5f9e,line:1.05,pace:1.3,
  dyes:colours(0x35538f,0x1a2850,0xf6fbff,0xffa23a,0x9fdcff),
  bones:{body:[null,[0,.48,0]],top:['body',[0,.80,.02]],armL:['body',[.27,.62,0]],armR:['body',[-.27,.62,0]],tail:['body',[0,.20,-.24]],footL:[null,[.13,.04,.04]],footR:[null,[-.13,.04,.04]]},
  face:{eye:[.105,.80,.215],across:[1,0,-.44],up:[0,1,-.12],size:[.052,.068],mouth:[.6,9,.03,1]},
  build(m,fine){
    const clay=new Clay(.06);clay.floor=.002
    clay.ball('body',[0,.40,0],[.30,.355,.27]).ball('top',[0,.79,.02],[.225,.205,.215],{k:.10}).limb('tail',[0,.20,-.20],[0,.12,-.36],.08,.02,{k:.05})
      .ball('top',[0,.725,.255],[.052,.030,.085],{k:.014,tone:[0,0,1]})
      .ball('arm*',[.315,.44,0],[.042,.20,.095],{k:.03,turn:[0,0,.22]})
    feet(clay,.13,.05)
    m.skin(clay,ticks(fine,-.44,.031,.44),ticks(fine,-.02,.030,1.03),ticks(fine,-.40,.032,.38),{soft:.04,hold:mine})
    // A scarf, because it is cold.
    m.turned([0,.605,.01],[0,1,.06],[[0,.20],[-.012,.262],[.03,.292],[.082,.272],[.095,.20]],m.count(24,15),{kind:4,bone:'body'})
    m.strand(path([[.13,.63,.25],[.17,.52,.31],[.16,.38,.315]],m.count(8)),taper([0,.045],[.8,.055],[.94,.052],[1,0]),{sides:m.count(8,6),flat:.4,up:[1,0,0],kind:4,bone:'body',flow:t=>.05*t*t})
  },
  marks:coat(`if(kind>3.5){c=mix(vec3(.90,.28,.30),vec3(.98,.95,.90),step(.5,fract(vPart.y*8.)));keep=.85;}
    else if(vTone.b<.4){float e=length((vec2(abs(r.x),r.y)-vec2(0.,.34))/vec2(.235,.30)),h=min(length((vec2(abs(r.x),r.y)-vec2(.085,.80))/vec2(.115,.125)),length((r.xy-vec2(0.,.72))/vec2(.14,.09)));c=mix(c,dye[2],cut((min(e,h)-1.)*.2)*step(.02,r.z));}`),
  pose:poser({how:'slide',beat:.40,wide:.20,more({B,two},s,f,o){for(const {k,arm,foot} of two){arm.rotation.z+=k*(.9*o.go+.15*s.move*sin(s.t*9));if(o.go){foot.position.y+=.22*o.go;foot.position.z-=.45*o.go;foot.rotation.x+=1.3*o.go}}}})
}
