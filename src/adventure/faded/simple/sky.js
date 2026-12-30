// Out of the air and the fire: a cloud with the ears of a wolf, a streamer that
// swims in the wind, a star that fell down, a flame that got out.
import {Clay,ticks,path} from '../craft.js'
import {colours,coat,poser,taper,step,sin,cos,PI,abs} from './kit.js'

export const cloudwolf={
  name:'cloudwolf',fine:[.85,.52],tall:1.15,radius:.5,hue:0xdfeaff,line:1.05,pace:2,
  dyes:colours(0xe6eeff,0x5d78c4,0xffffff,0xffb3c2,0xffe6b0),
  bones:{body:[null,[0,.50,0]],top:['body',[0,.66,.18]],earL:['top',[.16,.86,.14]],earR:['top',[-.16,.86,.14]],tail:['body',[0,.54,-.36]],pawL:['body',[.17,.30,.20]],pawR:['body',[-.17,.30,.20]],hindL:['body',[.17,.30,-.18]],hindR:['body',[-.17,.30,-.18]]},
  face:{eye:[.120,.70,.435],across:[1,0,-.40],size:[.064,.080],mouth:[.545,.4,.040,1]},
  build(m,fine){
    const clay=new Clay(.05),puff=(bone,c,r,o)=>clay.ball(bone,c,r,{k:.035,...o})
    puff('body',[0,.48,-.02],[.27,.22,.33]);puff('body*',[.20,.46,.02],.17);puff('body*',[.17,.50,-.22],.17);puff('body',[0,.62,-.16],.19);puff('body',[0,.52,-.32],.16)
    clay.q.forEach(o=>{if(/^body[LR]$/.test(o.bone))o.bone='body'})
    puff('top',[0,.69,.22],[.25,.215,.21]);puff('top*',[.20,.62,.24],.105);puff('top',[0,.88,.13],.11);clay.q.forEach(o=>{if(/^top[LR]$/.test(o.bone))o.bone='top'})
    puff('top',[0,.595,.43],[.085,.062,.075],{tone:[0,1,0]})
    clay.limb('ear*',[.165,.84,.14],[.225,1.06,.11],.085,.018,{k:.03})
    for(const [n,z] of [['paw*',.20],['hind*',-.18]])puff(n,[.16,.27,z],[.085,.095,.095])
    puff('tail',[0,.60,-.46],.13);puff('tail',[0,.72,-.57],.14);puff('tail',[0,.85,-.60],.085)
    m.skin(clay,ticks(fine,-.42,.035,.42),ticks(fine,.12,.035,1.12),ticks(fine,-.76,.038,.58),{soft:.04})
    m.pebble([0,.635,.500],[.046,.032,.030],9,6,{kind:1,tone:[1,0,0],bone:'top'})
  },
  marks:coat(`if(kind>.5)c=vec3(.16,.20,.42);else{c=mix(c,vec3(.50,.70,1.),.75*smoothstep(.70,.18,r.y+.06*sin(r.z*17.)+.03*sin(r.x*21.)));}vec2 e=vec2(abs(r.x)-.185-(r.y-.9)*.25,r.y-.93);c=mix(c,dye[3],cut((length(e/vec2(.036,.085))-1.)*.05)*step(.1,r.z)*step(.3,vTurn.z));lit+=vec3(.04,.05,.07);`,.8),
  pose:poser({gait:'fly',how:'charge',beat:.5,more({two},s,f,o,{p}){for(const {k,ear,paw,hind} of two){const a=sin(p*2*PI+(k>0?0:PI));ear.rotation.set(-.35*s.move-.5*o.w+.08*sin(s.t*2.1+k),0,-k*.12*o.w);paw.rotation.x=.5*a*s.move-.5*(o.live?1:0);hind.rotation.x=-.5*a*s.move+.5*(o.live?1:0)}}})
}
export const streamer={
  name:'streamer',fine:[1,.62],tall:1.35,radius:.45,hue:0xff5a4f,line:1.05,pace:2.2,reach:1.8,
  dyes:colours(0xf2544b,0x8f1f33,0xfff4e6,0xffc24a,0xffd9a0),
  bones:{body:[null,[0,.92,.20]],mid:['body',[0,.92,-.10]],tail:['mid',[0,.92,-.42]],finL:['body',[.17,.86,.16]],finR:['body',[-.17,.86,.16]]},
  face:{eye:[.140,.985,.375],across:[.62,0,-.78],up:[-.2,1,.1],size:[.084,.094],mouth:[.5,9,.03,1]},
  build(m,fine){
    const line=path([[0,.92,.52],[0,.925,.30],[0,.925,.05],[0,.92,-.22],[0,.92,-.48],[0,.92,-.66]],m.count(24,14))
    m.strand(line,taper([0,.095],[.20,.205],[.45,.200],[.8,.110],[.97,.075],[1,0]),{sides:m.count(20,12),up:[0,1,0],bone:(t,p)=>{const a=step(.05,-.22,p[2]),b=step(-.30,-.58,p[2]);return [['body',1-a],['mid',a*(1-b)],['tail',a*b]]},flow:t=>.03*t*t})
    // A hoop holds the mouth open for the wind.
    m.turned([0,.92,.50],[0,0,1],[[0,.07],[-.01,.100],[.02,.118],[.045,.106],[.048,.082],[.02,.068],[-.05,.02],[-.05,0]],m.count(22,13),{kind:4,bone:'body',tone:[0,0,1]})
    for(const s of [1,-1])m.strand(path([[0,.92+s*.02,-.60],[0,.92+s*.12,-.80],[0,.92+s*.27,-1.0]],m.count(9)),taper([0,.07],[.5,.10],[1,.02]),{sides:m.count(8,6),flat:.2,up:[0,1,s*.6],kind:2,bone:'tail',flow:t=>.10*t*t+.03,tone:[0,1,0]})
    m.strand(path([[0,1.10,.16],[0,1.20,0],[0,1.24,-.20]],m.count(8)),taper([0,.03],[.5,.09],[1,.01]),{sides:m.count(8,6),flat:.2,up:[0,1,.6],kind:2,bone:'body',flow:t=>.05*t*t,tone:[0,1,0]})
    for(const [s,q] of [[1,'L'],[-1,'R']])m.strand(path([[s*.16,.86,.16],[s*.30,.78,.06],[s*.42,.74,-.08]],m.count(8)),taper([0,.03],[.55,.085],[1,.012]),{sides:m.count(8,6),flat:.2,up:[0,.4,1],kind:2,bone:'fin'+q,flow:t=>.05*t*t,tone:[0,1,0]})
  },
  marks:coat(`if(kind<.5){
      // Rows of round scales behind a white cheek.
      float a=atan(r.x,r.y-.92)/6.2832*14.,z=(.14-r.z)*9.,row=floor(z),f=fract(z),b=fract(a+.5*mod(row,2.))-.5;
      if(z>0.){float d=length(vec2(b,f*.75));float d2=length(vec2(abs(b)-.5,(f+1.)*.75));float on=min(abs(d-.52),abs(d2-.52));c=mix(mix(dye[0],dye[3],.35*mod(row,2.)),dye[2],cut((on-.07)*.06));}
      else c=dye[2];
      c=mix(c,dye[0],cut((abs(z+.45)-.22)*.05));
    }else if(kind>3.5){if(vPart.z>.72)c=dye[1]*.6;}else if(kind<2.5){c=mix(dye[0],dye[3],smoothstep(.2,.9,vPart.z));c=mix(c,dye[2],.6*step(.62,fract(vPart.z*5.)));}`),
  pose:poser({gait:'fly',how:'leap',float:.28,beat:.5,more({B,two},s){const q=s.t*(3.2+3*s.move);B.mid.rotation.set(0,.20*sin(q-.7),0);B.tail.rotation.set(.06*sin(q*.7),.38*sin(q-1.6),0);for(const {k,fin} of two)fin.rotation.set(0,0,k*(.25*sin(q)+.1))}})
}
export const star={
  name:'star',fine:[.9,.55],tall:1.05,radius:.45,hue:0xffd955,line:1.1,pace:1.5,
  dyes:colours(0xffd64a,0xb8741f,0xfff3bd,0xff9f5a,0xffe58a),
  bones:{body:[null,[0,.46,0]],top:['body',[0,.70,0]],armL:['body',[.20,.54,0]],armR:['body',[-.20,.54,0]],footL:[null,[.20,.08,0]],footR:[null,[-.20,.08,0]]},
  face:{eye:[.110,.54,.178],across:[1,0,-.26],size:[.062,.084],mouth:[.405,.1,.050,1]},
  build(m,fine){
    const clay=new Clay(.07);clay.floor=.002;const tip=(bone,a,l,o)=>clay.limb(bone,[sin(a)*.10,.48+cos(a)*.10,0],[sin(a)*l,.48+cos(a)*l,0],.165,.080,{k:.085,...o})
    clay.ball('body',[0,.48,0],[.25,.25,.185]);tip('top',0,.50);tip('arm*',2*PI/5,.47);tip('foot*',4*PI/5*.985,.50)
    m.skin(clay,ticks(fine,-.56,.032,.56),ticks(fine,-.02,.032,1.08),ticks(fine,-.24,.032,.24),{soft:.07})
  },
  marks:coat(`float d=length(vec2(r.x,r.y-.48));c=mix(c,dye[2],.4*smoothstep(.25,.52,d));lit+=c*(.10+.25*tide.z)*calm;shine=.5;`,.85),
  pose:poser({gait:'hop',how:'whirl',beat:.52,high:.30,wide:.25})
}
export const flame={
  name:'flame',fine:[.9,.55],tall:1.1,radius:.4,hue:0xff7a2e,line:.9,pace:1.6,
  dyes:colours(0xff6a2a,0x5b2320,0xfff0b0,0xffc23e,0xffd27a),
  bones:{body:[null,[0,.28,0]],top:['body',[0,.58,0]],tail:['top',[0,.80,-.02]],armL:['body',[.24,.36,.03]],armR:['body',[-.24,.36,.03]],footL:[null,[.13,.05,.02]],footR:[null,[-.13,.05,.02]]},
  face:{eye:[.115,.37,.262],across:[1,0,-.40],size:[.064,.086],mouth:[.235,.15,.050,1]},
  build(m,fine){
    const clay=new Clay(.06);clay.floor=.002
    clay.ball('body',[0,.33,0],[.30,.27,.275]).limb('top',[0,.46,0],[.01,.78,-.03],.215,.075,{k:.10}).limb('tail',[.01,.76,-.03],[-.03,1.02,-.05],.075,.012,{k:.05})
      .limb('arm*',[.24,.34,.02],[.36,.52,.02],.085,.014,{k:.06}).ball('foot*',[.13,.045,.04],[.085,.048,.10],{k:.02,tone:[1,0,0]})
    clay.even=false
    m.skin(clay,ticks(fine,-.42,.032,.42),ticks(fine,-.02,.032,1.08),ticks(fine,-.34,.032,.34),{soft:.05,hold:(x,y)=>abs(x)>.03?['foot'+(x>0?'L':'R'),step(.11,.07,y)]:null,flow:p=>.14*step(.5,1.05,p[1])})
    for(const [x,z,h] of [[.14,-.10,.26],[-.15,-.08,.22],[.02,-.20,.30]])m.strand(path([[x*.6,.40,z*.6],[x*1.35,.62+h*.4,z*1.2],[x*1.1,.62+h,z*1.3]],m.count(8)),taper([0,.09],[.45,.065],[1,.004]),{sides:m.count(8,6),bone:'top',seat:clay,melt:.05,flow:t=>.14*t*t})
  },
  marks:coat(`if(vTone.r<.4){
      // The heart is bright and the tongues are red, as in a candle.
      float h=(r.y-.05)/.95+.10*(cloud(vec3(r.x*7.,r.y*5.-tide.y*1.6,r.z*7.))-.5);
      c=mix(dye[2],dye[3],smoothstep(.06,.34,h));c=mix(c,dye[0],smoothstep(.36,.66,h));c=mix(c,vec3(.93,.25,.18),smoothstep(.72,1.,h));
      lit+=c*(.26+.3*tide.z)*calm;
    }else{c=mix(vec3(.17,.12,.15),vec3(1.,.42,.12),.8*smoothstep(.58,.72,cloud(r*24.)));}`,.92),
  pose:poser({gait:'hop',how:'jet',beat:.44,high:.22,wide:.24})
}
