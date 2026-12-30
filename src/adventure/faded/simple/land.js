// From the ground: a sunflower for the sunny isles, a mushroom for the night
// forest, a tortoise for the hills that walk, a pumpkin for the autumn village,
// a snowman for the snow.
import {Clay,ticks,path} from '../craft.js'
import {colours,coat,poser,sides,taper,step,sin,cos,PI,abs} from './kit.js'

const feet=(clay,x,z,tone)=>clay.ball('foot*',[x,.05,z+.03],[.080,.050,.105],{k:.03,tone})
const mine=(x,y)=>abs(x)>.03?['foot'+(x>0?'L':'R'),step(.13,.07,y)]:null
export const sunflower={
  name:'sunflower',fine:[.9,.6],tall:1.3,radius:.4,hue:0xffc93a,pace:1.3,
  dyes:colours(0x5fae4a,0x2f6b34,0xffd23c,0xa8693a,0xffe27a),
  bones:{body:[null,[0,.16,0]],top:['body',[0,.64,0]],armL:['body',[.05,.36,0]],armR:['body',[-.05,.36,0]],footL:[null,[.11,.05,.02]],footR:[null,[-.11,.05,.02]]},
  face:{eye:[.098,.89,.172],across:[1,0,-.22],size:[.056,.074],mouth:[.775,.1,.045,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.floor=.002
    clay.ball('body',[0,.17,0],[.155,.135,.145]).limb('body',[0,.20,0],[0,.62,-.02],.062,.050,{k:.09}).ball('top',[0,.86,-.04],[.17,.17,.07],{k:.05});feet(clay,.11,.02,[.4,0,0])
    m.skin(clay,ticks(fine,-.26,.030,.26),ticks(fine,-.02,.030,1.06),ticks(fine,-.22,.030,.20),{soft:.04,hold:mine})
    const disc=new Clay(.03);disc.ball('top',[0,.86,.045],[.255,.255,.135],{tone:[0,0,1]});m.skin(disc,ticks(fine,-.29,.032,.29),ticks(fine,.57,.032,1.15),ticks(fine,-.12,.032,.21),{soft:.03})
    // Two rows of petals, the back ones between those in front.
    for(let i=0;i<24;i++){
      const back=i%2,a=(i+.5)/24*2*PI,x=sin(a),y=cos(a),r=back?.50:.47,z=back?-.03:.03
      m.strand(path([[x*.18,.86+y*.18,z-.01],[x*.32,.86+y*.32,z+.03],[x*r,.86+y*r,z-.01]],m.count(5)),taper([0,.045],[.5,.074],[.85,.045],[1,.004]),{sides:m.count(7,5),flat:.22,up:[y,-x,0],kind:4,bone:'top',tone:[0,1,0],flow:t=>.02*t*t})
    }
    for(const [s,q] of [[1,'L'],[-1,'R']])m.strand(path([[s*.03,.34,0],[s*.16,.40,.03],[s*.30,.44,.05],[s*.40,.36,.06]],m.count(9)),taper([0,.018],[.4,.095],[.75,.065],[1,.004]),{sides:m.count(8,6),flat:.22,up:[0,.35,1],kind:4,bone:'arm'+q})
  },
  marks:coat(`
    if(kind<.5&&vTone.b>.4){vec2 p=vec2(r.x,r.y-.86);float d=length(p);c=mix(c,mix(dye[3]*.6,dye[1]*.4+vec3(.12,.05,.0),.4),smoothstep(.17,.24,d)*.8);}
    if(kind>3.5&&vTone.g>.5)c=mix(vec3(1.,.62,.13),dye[2],smoothstep(.1,.7,vPart.z));`),
  pose:poser({how:'lob',beat:.42,wide:.22})
}
export const mushroom={
  name:'mushroom',fine:[.9,.58],tall:1.05,radius:.45,hue:0xe8554e,line:1.05,pace:1.2,
  dyes:colours(0xe9524d,0x7d2338,0xfff1dc,0xffc08a,0xffe9a8),
  bones:{body:[null,[0,.24,0]],top:['body',[0,.62,0]],armL:['body',[.21,.36,.05]],armR:['body',[-.21,.36,.05]],footL:[null,[.12,.05,.02]],footR:[null,[-.12,.05,.02]]},
  face:{eye:[.100,.345,.212],across:[1,0,-.40],size:[.056,.080],mouth:[.225,.12,.045,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.floor=.002
    clay.ball('body',[0,.27,0],[.255,.235,.235],{tone:[0,1,0]}).limb('body',[0,.36,0],[0,.70,0],.21,.17,{k:.08,tone:[0,1,0]}).ball('arm*',[.255,.31,.06],[.055,.075,.055],{k:.03,tone:[0,1,0]});feet(clay,.12,.02,[0,.3,.7])
    m.skin(clay,ticks(fine,-.34,.032,.34),ticks(fine,-.02,.032,.88),ticks(fine,-.28,.032,.28),{soft:.04,hold:mine})
    m.turned([0,.68,0],[0,1,-.10],[[.04,.12],[-.02,.27],[-.065,.38],[-.055,.43],[0,.447],[.085,.425],[.18,.365],[.27,.27],[.335,.15],[.358,.05],[.36,0]],m.count(30,18),{kind:1,bone:'top'})
  },
  marks:coat(`if(kind>.5&&kind<1.5){
      if(vPart.z<.25){c=mix(dye[2],dye[3],.5+.5*sin(atan(r.x,r.z)*46.));}
      else{vec3 q=normalize(vec3(r.x,(r.y-.62)*1.25,r.z));float d=9.;
        for(int i=0;i<11;i++){float a=float(i)*2.4+.55,y=.96-float(i)*.085,h=sqrt(1.-y*y);d=min(d,distance(q,vec3(sin(a)*h,y,cos(a)*h))-(.13+.06*hash1(float(i))));}
        float on=cut(d*.4);c=mix(c,dye[2],on);lit+=dye[4]*on*.22;}
    }`),
  pose:poser({gait:'hop',how:'slam',beat:.58,high:.22,wide:.3})
}
export const tortoise={
  name:'tortoise',fine:[.9,.55],tall:.95,radius:.55,hue:0x6fae5a,line:1.1,pace:.9,
  dyes:colours(0x6d9a4a,0x35552f,0xe6e2b4,0xc9cf83,0xe2f7a0),
  bones:{body:[null,[0,.30,0]],top:['body',[0,.36,.36]],tail:['body',[0,.24,-.42]],footL:[null,[.25,.06,.24]],footR:[null,[-.25,.06,.24]],backL:[null,[.25,.06,-.24]],backR:[null,[-.25,.06,-.24]]},
  face:{eye:[.105,.455,.655],across:[1,0,-.50],up:[0,1,-.10],size:[.056,.074],mouth:[.335,.6,.045,1]},
  build(m,fine){
    const skin=[0,0,1],clay=new Clay(.04);clay.floor=.002
    clay.ball('body',[0,.44,-.04],[.42,.34,.45]).ball('body',[0,.27,-.03],[.45,.085,.48],{k:.05,tone:[0,1,0]})
      .limb('top',[0,.32,.30],[0,.38,.46],.13,.13,{k:.03,tone:skin}).ball('top',[0,.42,.53],[.195,.175,.175],{k:.05,tone:skin}).limb('tail',[0,.25,-.42],[0,.20,-.58],.06,.015,{k:.03,tone:skin})
      .limb('foot*',[.24,.20,.22],[.26,.075,.25],.10,.10,{k:.03,tone:skin}).limb('back*',[.24,.20,-.24],[.26,.075,-.26],.10,.10,{k:.03,tone:skin})
    m.skin(clay,ticks(fine,-.50,.034,.50),ticks(fine,-.02,.033,.80),ticks(fine,-.62,.036,.74),{soft:.03})
    // Hills grow a little of everything.
    for(const [x,z,h,k] of [[.03,-.05,.20,1],[-.07,.02,.13,-1],[.11,-.12,.12,.6]])m.strand(path([[x,.755,z],[x+.02*k,.76+h*.6,z],[x+.09*k,.76+h,z+.03]],m.count(6)),taper([0,.014],[.5,.042],[1,.003]),{sides:6,flat:.3,up:[0,0,1],kind:4,bone:'body',flow:t=>.05*t*t})
  },
  marks:coat(`if(kind>3.5)c=vec3(.50,.80,.34);
    else if(vTone.b<.4&&vTone.g<.4){float e=crackle(vec3(r.x*4.6,r.y*3.2,r.z*4.6)+vec3(.5,.3,.2));c=mix(dye[0],dye[1],cut((e-.13)*.12)*.85);c=mix(c,vec3(.46,.74,.32),.7*smoothstep(.62,.74,r.y+.1*(cloud(r*9.)-.5)));}`),
  pose:poser({how:'spin',beat:.62,wide:.20,more({B,rest},s,f,o,{p,y}){
    for(const [k,q] of sides){const b=B['back'+q],r=rest['back'+q],a=(p+(k>0?.5:0))*2*PI,g=1-.9*o.tuck;b.position.set(r.x,r.y+Math.max(0,sin(a))*.06*s.move,r.z+cos(a)*.09*s.move);b.scale.set(g,g,g);if(o.tuck)b.position.lerp(B.body.position,o.tuck*.8)}
    const g=1-.97*o.tuck;B.top.scale.set(g,g,g);B.top.position.z=rest.top.z-.12*o.tuck;B.top.position.y-=.05*o.tuck;B.tail.scale.set(g,g,g)
  }})
}
export const pumpkin={
  name:'pumpkin',fine:[.92,.55],tall:.95,radius:.46,hue:0xff8a2a,line:1.05,pace:1.5,
  dyes:colours(0xff8a2b,0xa8431b,0xffcf7a,0x5f9a44,0xffd27a),
  bones:{body:[null,[0,.36,0]],top:['body',[0,.68,0]],footL:[null,[.16,.05,.02]],footR:[null,[-.16,.05,.02]]},
  face:{eye:[.145,.44,.395],across:[1,0,-.34],size:[.078,.100],mouth:[.265,.2,.075,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.floor=.002
    clay.ball('body',[0,.41,0],[.45,.335,.43]);feet(clay,.16,.03,[0,0,1])
    clay.warp=(x,y,z)=>y<.12?0:.045*(1-abs(cos(Math.atan2(x,z)*4)))**1.6*step(.05,.30,Math.hypot(x,z))+.05*step(.20,0,Math.hypot(x,z))*step(.6,.7,y)
    m.skin(clay,ticks(fine,-.49,.030,.49),ticks(fine,-.02,.033,.80),ticks(fine,-.47,.030,.47),{soft:.04,hold:mine})
    m.strand(path([[0,.66,0],[0,.76,-.01],[.03,.86,-.01],[.10,.92,0]],m.count(9)),taper([0,.095],[.25,.055],[.8,.050],[.95,.060],[1,0]),{sides:m.count(8,6),kind:4,bone:'top',tone:[0,0,1],wave:q=>1+.12*sin(q*5)})
    for(const [x,z,k] of [[-.16,.10,-1],[.13,-.14,1]])m.strand(path([[0,.70,0],[x,.78,z],[x*1.9,.755,z*1.9]],m.count(8)),taper([0,.012],[.5,.105],[1,.004]),{sides:m.count(8,6),flat:.18,up:[z,0,-x],kind:4,bone:'top',tone:[0,0,1],flow:t=>.02*t*t})
    m.strand(path([[.02,.70,.06],[.12,.76,.18],[.20,.70,.20],[.17,.64,.24],[.22,.62,.29]],m.count(12,7)),.012,{sides:5,kind:4,bone:'top',tone:[.3,0,.7]})
  },
  marks:coat(`if(kind<.5&&vTone.b<.4){float g=1.-abs(cos(atan(r.x,r.z)*4.));c=mix(c,dye[1],.45*g*g*smoothstep(.1,.35,length(r.xz)));}`),
  pose:poser({gait:'hop',how:'roll',beat:.50,high:.26,wide:.3})
}
export const snowman={
  name:'snowman',fine:[.95,.55],tall:1.45,radius:.45,hue:0xf4faff,line:1.05,pace:1.2,reach:1.7,
  dyes:colours(0xf3f9ff,0x5a3b2c,0xffffff,0xff8b3a,0xaee6ff),
  bones:{body:[null,[0,.30,0]],top:['body',[0,.62,0]],armL:['body',[.24,.52,.02]],armR:['body',[-.24,.52,.02]]},
  face:{eye:[.092,.860,.205],across:[1,0,-.42],size:[.052,.068],mouth:[.715,.12,.050,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.floor=.002;clay.sole=.05
    clay.ball('body',[0,.31,0],[.355,.335,.34]).ball('top',[0,.815,0],[.245,.225,.235],{k:.05})
    m.skin(clay,ticks(fine,-.40,.034,.40),ticks(fine,-.02,.034,1.08),ticks(fine,-.38,.034,.38),{soft:.04})
    m.strand([[0,.80,.20],[0,.80,.27],[0,.79,.36],[0,.785,.44]],taper([0,.048],[.4,.040],[1,.004]),{sides:m.count(9,6),kind:4,bone:'top',tone:[0,0,1]})
    for(const y of [.50,.36,.22])m.pebble([0,y,.335-abs(y-.33)*.35],[.030,.030,.022],7,5,{kind:4,tone:[1,0,0],bone:'body',seed:y})
    // A bucket for a hat, a scarf, twigs for arms, and a broom.
    m.turned([-.03,.985,-.02],[-.16,1,-.05],[[0,0],[0,.19],[.02,.200],[.045,.185],[.05,.165],[.30,.135],[.315,.142],[.33,.13],[.33,0]],m.count(22,13),{kind:1,bone:'top',tone:[0,0,0]})
    m.turned([0,.585,0],[0,1,.04],[[0,.19],[-.01,.245],[.03,.272],[.075,.255],[.09,.19]],m.count(24,14),{kind:2,bone:'body'})
    m.strand(path([[.12,.61,.22],[.17,.52,.305],[.18,.36,.355]],m.count(7)),taper([0,.045],[.93,.056],[1,0]),{sides:m.count(8,6),flat:.35,up:[1,0,0],kind:2,bone:'body',flow:t=>.05*t*t})
    for(const [s,q] of [[1,'L'],[-1,'R']]){
      const arm=(...p)=>path(p.map(v=>[v[0]*s,v[1],v[2]]),m.count(7))
      m.strand(arm([.22,.50,.02],[.36,.55,.05],[.50,.64,.10]),taper([0,.024],[1,.016]),{sides:6,kind:4,bone:'arm'+q,tone:[1,0,0]})
      m.strand(arm([.44,.60,.08],[.52,.60,.13]),.012,{sides:5,kind:4,bone:'arm'+q,tone:[1,0,0]});if(s>0)m.strand(arm([.47,.62,.09],[.48,.70,.10]),.011,{sides:5,kind:4,bone:'arm'+q,tone:[1,0,0]})
    }
    m.strand([[-.50,.20,.12],[-.50,.60,.11],[-.50,1.0,.10]],.018,{sides:6,kind:4,bone:'armR',tone:[.75,0,.25]})
    m.strand(path([[-.50,.98,.10],[-.50,1.06,.10],[-.50,1.20,.10],[-.50,1.36,.10]],m.count(8)),taper([0,.025],[.25,.060],[.94,.115],[1,0]),{sides:m.count(12,8),flat:.6,up:[1,0,0],kind:3,bone:'armR',flow:t=>.02*t*t,wave:(q,t)=>1+.08*sin(q*6)*t})
  },
  marks:coat(`if(kind<.5){c=mix(c,vec3(.72,.86,1.),.5*smoothstep(.2,-.6,vTurn.y));shine=.3;lit+=vec3(.05,.07,.10);}
    else if(kind<1.5){c=mix(vec3(.85,.27,.28),vec3(.98,.93,.86),step(.36,vPart.z)*step(vPart.z,.5));}
    else if(kind<2.5){c=mix(vec3(.16,.55,.62),vec3(.93,.97,.94),step(.5,fract(vPart.y*7.)));}
    else if(kind<3.5){c=mix(vec3(.80,.58,.28),vec3(.95,.80,.46),.5+.5*sin(vPart.y*70.));if(vPart.z<.28)c=vec3(.80,.27,.26);}
    if(kind>.5)keep=.85;`,.85),
  pose:poser({gait:'hop',how:'lob',beat:.62,high:.20})
}
