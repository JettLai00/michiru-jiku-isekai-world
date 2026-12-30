// Things that got up and walked: a suitcase nobody fetched, a kettle, a garden
// lantern, a book that flies.
import {Clay,ticks,path} from '../craft.js'
import {colours,coat,poser,taper,step,sin,cos,PI,abs} from './kit.js'

const feet=(clay,x,z,tone)=>clay.ball('foot*',[x,.052,z+.04],[.080,.052,.115],{k:.03,tone})
const mine=(x,y)=>abs(x)>.03?['foot'+(x>0?'L':'R'),step(.13,.08,y)]:null
export const suitcase={
  name:'suitcase',fine:[.95,.6],tall:.95,radius:.45,hue:0xb8763f,line:1.1,pace:1.5,
  dyes:colours(0xb97840,0x54301f,0xf4dcae,0xe7b64a,0xffe0a0),
  bones:{body:[null,[0,.18,0]],top:['body',[0,.52,-.16]],footL:[null,[.17,.05,.02]],footR:[null,[-.17,.05,.02]]},
  face:{eye:[.130,.37,.205],across:[1,0,-.02],size:[.072,.092],mouth:[.215,.1,.055,1]},
  build(m,fine){
    // The lower half has the face, the lid is the upper one: it snaps.
    const clay=new Clay(.03);clay.floor=.002
    clay.slab('body',[0,.305,0],[.42,.205,.20],{round:.06});feet(clay,.18,.02,[1,0,0])
    m.skin(clay,ticks(fine,-.46,.033,.46),ticks(fine,-.02,.031,.56),ticks(fine,-.25,.033,.27),{soft:.03,hold:mine})
    const lid=new Clay(.03);lid.slab('top',[0,.605,0],[.425,.095,.205],{round:.055})
    m.skin(lid,ticks(fine,-.47,.034,.47),ticks(fine,.47,.030,.74),ticks(fine,-.25,.034,.25),{soft:.03})
    m.strand(path([[-.13,.68,0],[-.12,.78,0],[0,.81,0],[.12,.78,0],[.13,.68,0]],m.count(13,8)),.026,{sides:m.count(8,6),kind:1,bone:'top',tone:[1,0,0]})
    for(const s of [1,-1]){m.block([s*.27,.525,.210],[.036,.040,.016],.008,{kind:1,bone:'top',tone:[0,0,1]});for(const [y,b] of [[.16,'body'],[.665,'top']])for(const z of [1,-1])m.block([s*.385,y,z*.170],[.052,.050,.046],.018,{kind:4,bone:b,tone:[1,0,0]})}
    // Somebody packed in a hurry: a brush looks out.
    m.strand(path([[.34,.505,.02],[.47,.51,.02],[.58,.47,.02]],m.count(7)),taper([0,.04],[.93,.080],[1,0]),{sides:m.count(9,6),flat:.45,up:[0,0,1],kind:3,bone:'body',flow:t=>.02*t*t})
  },
  marks:coat(`if(kind<.5&&vTone.r<.4){
      c*=.95+.08*sin(r.y*150.);
      // Labels from everywhere.
      vec2 p=vec2(r.x+.27,r.y-.61);if(r.z>0.){float s=length(p);c=mix(c,vec3(.93,.94,.90),cut((s-.062)*.5));c=mix(c,vec3(.23,.52,.80),cut((s-.047)*.5));}
      vec2 q=mat2(.97,.26,-.26,.97)*vec2(r.x-.17,r.y-.62);if(r.z>0.){float s=max(abs(q.x)-.085,abs(q.y)-.045);c=mix(c,vec3(.96,.92,.80),cut(s));c=mix(c,vec3(.86,.30,.28),cut(max(abs(q.x)-.085,abs(q.y)-.014)));}
      c=mix(c,dye[1],cut(abs(r.y-.512)-.012));
    }else if(kind>2.5&&kind<3.5){c=mix(vec3(.42,.27,.18),vec3(.78,.60,.40),.5+.5*sin(vPart.y*60.));if(vPart.z<.35)c=dye[3];}`),
  pose:poser({gait:'hop',how:'leap',beat:.46,high:.24,wide:.3,more({B},s,f,o){B.top.rotation.x=-(.07*Math.max(0,sin(s.t*2.7))*(1-o.w)+.12*o.w+.85*(o.live?step(.05,.3,o.k)*(1-step(.62,.72,o.k)):0)+.3*s.hurt)}})
}
export const kettle={
  name:'kettle',fine:[.92,.58],tall:1.05,radius:.45,hue:0xd98a5a,line:1.05,pace:1.2,
  dyes:colours(0xd8834f,0x6b3226,0xffe0be,0x4c7a86,0xffd9b0),
  bones:{body:[null,[0,.32,0]],top:['body',[0,.62,0]],nose:['body',[0,.42,.34]],footL:[null,[.17,.05,.02]],footR:[null,[-.17,.05,.02]]},
  face:{eye:[.170,.455,.335],across:[1,0,-.52],up:[0,1,-.12],size:[.070,.090],mouth:[.255,.2,.055,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.floor=.002
    clay.ball('body',[0,.36,0],[.40,.295,.38]).limb('nose',[0,.38,.32],[0,.44,.47],.085,.060,{k:.05}).limb('nose',[0,.44,.47],[0,.57,.565],.058,.042,{k:.03});feet(clay,.17,.0,[1,0,0])
    m.skin(clay,ticks(fine,-.45,.033,.45),ticks(fine,-.02,.032,.72),ticks(fine,-.43,.034,.66),{soft:.03,hold:mine})
    m.turned([0,.60,0],[0,1,0],[[0,.10],[.0,.20],[.022,.215],[.045,.20],[.075,.13],[.095,.045],[.10,.03],[.12,.045],[.145,.040],[.158,0]],m.count(24,14),{kind:1,bone:'top',tone:[0,0,1]})
    m.strand(path([[.30,.56,0],[.36,.78,0],[.21,.98,0],[0,1.03,0],[-.21,.98,0],[-.36,.78,0],[-.30,.56,0]],m.count(24,14)),taper([0,.022],[.3,.026],[.36,.040],[.64,.040],[.7,.026],[1,.022]),{sides:m.count(8,6),kind:1,bone:'body',tone:t=>t>.34&&t<.66?[1,0,0]:[0,0,1]})
  },
  marks:coat(`if(kind<.5&&vTone.r<.4){shine=.9;c=mix(c,dye[2],.25*smoothstep(.0,.9,vTurn.y));
      // A band of blossoms round the belly, behind the face.
      float a=atan(r.x,r.z),q=a*3.342,id=floor(q+.5),f=q-id;vec2 p=vec2(f*.105,r.y-.33);float an=atan(p.x,p.y),d=length(p)*(1.-.22*abs(cos(an*2.5)));
      float on=step(1.2,abs(a))*step(abs(id),9.5);c=mix(mix(c,vec3(1.,.80,.86),on*smoothstep(.040,.034,d)),vec3(.98,.80,.35),on*smoothstep(.013,.008,length(p)));}`),
  pose:poser({how:'jet',beat:.44,wide:.22,more({B},s,f,o){const boil=Math.max(o.w,o.live?1-o.k:0);B.top.position.y+=.05*boil*abs(sin(s.t*24));B.top.rotation.z+=.10*boil*sin(s.t*31);B.nose.rotation.x=.10*sin(s.t*2)-.35*o.w+.55*(o.live?1-step(.75,1,o.k):0)}})
}
export const lantern={
  name:'lantern',fine:[.95,.6],tall:1.2,radius:.42,hue:0x9aa3a8,line:1.1,pace:1,
  dyes:colours(0x9da6ab,0x4c565e,0xd5dbdb,0xffc766,0xffd98a),
  bones:{body:[null,[0,.12,0]],top:['body',[0,.74,0]]},
  face:{eye:[.098,.578,.200],across:[1,0,-.04],size:[.054,.070],mouth:[.472,.1,.036,1]},
  build(m,fine){
    const clay=new Clay(.025);clay.floor=.002
    clay.slab('body',[0,.075,0],[.27,.075,.25],{round:.035}).slab('body',[0,.24,0],[.145,.15,.135],{round:.04,k:.05}).slab('body',[0,.375,0],[.255,.040,.24],{round:.025}).slab('body',[0,.55,0],[.205,.165,.195],{round:.03})
    m.skin(clay,ticks(fine,-.31,.030,.31),ticks(fine,-.02,.028,.76),ticks(fine,-.29,.030,.29),{soft:.03})
    // A roof with six ridges and a knob.
    const six=q=>{const a=(q%(PI/3)+PI/3)%(PI/3)-PI/6;return .90/cos(a)*(1+.10*(abs(a)/(PI/6))**4)}
    m.turned([0,.70,0],[0,1,0],[[.01,.10],[-.015,.38],[.0,.425],[.045,.42],[.12,.29],[.20,.16],[.245,.095],[.25,.08]],m.count(36,24),{kind:4,bone:'top',shape:six})
    m.turned([0,.94,0],[0,1,0],[[0,.06],[.015,.085],[.05,.105],[.10,.095],[.15,.055],[.20,.012],[.205,0]],m.count(16,10),{kind:4,bone:'top'})
  },
  marks:coat(`float grit=cloud(r*30.);c*=.86+.24*grit;c=mix(c,dye[1],.28*smoothstep(.60,.66,cloud(r*11.+4.)));
    c=mix(c,vec3(.42,.62,.30),.85*smoothstep(.52,.64,cloud(r*6.+2.)+.25*vTurn.y-.12)*step(.5,vTurn.y));
    // Paper windows with the light behind them.
    if(kind<.5&&r.y>.43&&r.y<.68){vec2 p=abs(r.z)>.17?vec2(r.x,r.y-.555):vec2(r.z,r.y-.555);float w=max(abs(p.x)-.165,abs(p.y)-.115),on=cut(w)*step(max(abs(vTurn.y),0.),.5);c=mix(c,mix(dye[3],vec3(1.,.92,.70),smoothstep(.2,.0,length(p))),on);lit+=dye[4]*on*(.18+.35*tide.z)*calm;keep=mix(keep,.95,on);}`),
  pose:poser({gait:'hop',how:'slam',beat:.66,high:.20})
}
export const book={
  name:'book',fine:[.95,.6],tall:1.35,radius:.42,hue:0x8b4fc0,line:1.05,pace:2,reach:1.6,
  dyes:colours(0x7a49b8,0x35205c,0xfdf3dc,0xf2c14e,0xe6c6ff),
  bones:{body:[null,[0,.92,0]],leafL:['body',[.02,.92,-.05]],leafR:['body',[-.02,.92,-.05]],tail:['body',[0,.66,-.03]]},
  face:{eye:[.185,.96,.085],across:[1,0,.24],size:[.074,.096],mouth:[.78,.02,.050,1]},
  build(m,fine){
    // Two halves with a spine between them: the pages are the face.
    const turn=[0,-.24,0],clay=new Clay(.022)
    clay.slab('leaf*',[.200,.92,.03],[.205,.265,.045],{round:.025,turn,tone:[0,1,0]})
    m.skin(clay,ticks(fine,-.46,.031,.46),ticks(fine,.62,.031,1.22),ticks(fine,-.10,.026,.18),{soft:.02})
    const cover=new Clay(.02);cover.slab('leaf*',[.235,.92,-.034],[.250,.310,.026],{round:.022,turn}).limb('body',[0,.63,-.075],[0,1.21,-.075],.045,.045,{k:.03})
    m.skin(cover,ticks(fine,-.52,.033,.52),ticks(fine,.56,.033,1.28),ticks(fine,-.16,.018,.12),{soft:.02,kind:4})
    m.strand(path([[0,.68,-.02],[0,.54,0],[.02,.42,-.01],[-.01,.32,0]],m.count(9)),.032,{sides:6,flat:.2,up:[1,0,0],kind:2,bone:'tail',flow:t=>.09*t*t,tone:[0,0,1]})
  },
  marks:coat(`if(kind<.5){
      // Lines somebody wrote, above and below the face, and the edges of the pages.
      float x=abs(r.x)-.215,l=fract(r.y*24.),row=floor(r.y*24.);
      float ink=step(abs(x),.145-.05*hash1(row+sign(r.x)*3.))*step(abs(l-.5),.14)*max(step(1.09,r.y),step(r.y,.75)*step(.66,r.y)*step(.09,abs(r.x)));
      if(vTurn.z>.6)c=mix(c,vec3(.50,.42,.55),ink*.8);else c*=.88+.12*step(.5,fract(r.z*90.));keep=.9;
    }else if(kind>3.5){vec2 p=vec2(abs(r.x)-.24,r.y-.92);float e=max(abs(p.x)-.225,abs(p.y)-.285);c=mix(c,dye[3],cut(abs(e+.045)-.008)*step(vTurn.z,-.3));
      float an=atan(p.x,p.y),s=length(p)*(1.+.38*cos(an*5.));c=mix(c,dye[3],cut(s-.075)*step(vTurn.z,-.3));}
    else c=vec3(.90,.28,.34);`),
  pose:poser({gait:'fly',how:'leap',float:.02,beat:.4,more({two},s,f,o){const snap=o.live?sin(PI*Math.min(1,o.k*1.2)):0,q=.22*sin(s.t*(4+5*s.move))*(1-o.w);for(const {k,leaf} of two)leaf.rotation.set(0,-k*(q+.55*o.w-.45*snap-.05+.3*s.hurt),0)}})
}
