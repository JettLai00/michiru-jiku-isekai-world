// Dab: a drop of paint that fell out of its pot and kept the lid.
import {spring,Clay,ticks,path,profile,step,mix,bell,hash} from './craft.js'
import {dyesFrom} from './paint.js'
import {stride,sin,cos,PI,min,max,abs} from './rig.js'

const tau=2*PI
export const dab={
  name:'dab',fine:[.79,.52],tall:.92,radius:.42,hue:0x3fb8e8,
  dyes:hue=>dyesFrom(hue,{accent:.43,light:.02}),
  bones:{
    body:[null,[0,.33,0]],crown:['body',[0,.60,0]],lid:['crown',[0,.68,0]],curl:['lid',[-.02,.76,0]],
    armL:['body',[.29,.36,.05]],armR:['body',[-.29,.36,.05]],
    tail:['body',[0,.21,-.27]],tail2:['tail',[0,.23,-.43]],tuft:['tail2',[0,.36,-.51]],
    footL:[null,[.15,.05,.04]],footR:[null,[-.15,.05,.04]]
  },
  face:{eye:[.128,.375,.30],across:[1,0,-.36],up:[0,1,-.02],size:[.066,.092],mouth:[.268,.18,.052,1]},
  build(m,fine){
    const clay=new Clay(.05);clay.floor=.002
    clay.ball('body',[0,.335,0],[.345,.295,.325]).limb('crown',[0,.44,0],[0,.68,-.01],.255,.105,{k:.13})
      .ball('foot*',[.148,.052,.055],[.098,.062,.13],{k:.035,tone:[.55,0,0]})
      .limb('arm*',[.30,.355,.06],[.385,.285,.115],.055,.066,{k:.05,tone:[0,.4,0]})
      .limb('tail',[0,.21,-.24],[0,.215,-.40],.085,.042,{k:.09})
    m.skin(clay,ticks(fine,-.52,.036,-.27,.030,.27,.036,.52),ticks(fine,-.03,.03,.14,.034,.80),ticks(fine,-.50,.036,-.34,.034,.05,.030,.40),{soft:.05,hold:(x,y)=>abs(x)>.04?['foot'+(x>0?'L':'R'),step(.095,.040,y)*step(.04,.08,abs(x))]:null})
    // The lid of the pot: a pressed rim, a groove, a chip out of its edge.
    const dir=[.20,1,.10],at=[.012,.650,.010],chip=q=>1-.30*step(.30,.20,abs(q-2.02))-.13*step(.13,.05,abs(q-2.42))
    m.turned(at,dir,[[.028,0],[.016,.13],[-.006,.215],[-.016,.255],[.0,.279],[.028,.284],[.052,.273],[.058,.252],[.045,.236],[.040,.212],[.052,.196],[.060,.178],[.060,0]],m.count(34,20),{kind:1,bone:'lid',turn:u=>{const w=(u-.5)*tau;return 2.05+w-.68*sin(w)},shape:(q,v)=>v>.15&&v<.72?chip(q):1})
    // The top of the drop, spilled over the lid, with a curl at its tip.
    const blob=new Clay(.05);blob.even=false
    blob.ball('lid',[.02,.722,.005],[.150,.040,.140],{turn:[.1,0,-.2]}).ball('lid',[.135,.700,.085],[.075,.035,.065],{turn:[.1,0,-.2]}).ball('lid',[-.10,.735,.09],[.055,.03,.05]).limb('curl',[0,.735,0],[-.015,.80,-.005],.085,.04,{k:.07})
    m.skin(blob,ticks(fine,-.21,.034,.26),ticks(fine,.60,.027,.88),ticks(fine,-.19,.034,.21),{soft:.03,tone:()=>[0,0,1]})
    m.strand(path([[-.012,.79,-.004],[-.022,.835,-.006],[-.005,.878,-.004],[.035,.895,0],[.062,.875,.004],[.056,.852,.006]],m.count(11)),t=>.050*(1-t)**.75,{sides:m.count(9,6),bone:'curl',tone:[0,0,1],seat:blob,melt:.02})
    // A brush for a tail: the stem, the metal band, the wet tuft.
    m.strand(path([[0,.213,-.36],[0,.22,-.43],[0,.275,-.49],[0,.36,-.515]],m.count(9)),profile([[0,.05],[.3,.034],[1,.030]]),{sides:m.count(9,6),bone:(t)=>t<.35?[['tail',1-t*1.4],['tail2',t*1.4]]:[['tail2',1]],seat:clay,melt:.02})
    m.turned([0,.335,-.508],[0,1,-.12],[[0,.030],[.002,.046],[.018,.049],[.026,.043],[.036,.043],[.044,.050],[.062,.050],[.066,.04]],m.count(14,9),{kind:1,bone:'tuft'})
    m.strand(path([[0,.385,-.515],[0,.44,-.525],[0,.51,-.53],[.012,.585,-.515],[.035,.64,-.475],[.055,.655,-.43]],m.count(15)),profile([[0,.040],[.32,.092],[.62,.058],[.88,.020],[1,0]]),{sides:m.count(12,8),kind:3,bone:'tuft',tone:t=>[.25*(1-t),0,0],flow:t=>t*t*.10,wave:(q,t)=>1+.09*sin(q*5)*step(0,.3,t)*(1-t)})
    for(const [x,z,l] of [[.045,-.575,.085],[-.05,-.545,.055]])m.strand([[x*.8,.445,z*.98],[x,.43,z],[x*1.1,.43-l*.45,z-.004],[x*1.1,.43-l*.8,z-.004],[x*1.1,.43-l,z-.004]],profile([[0,.022],[.25,.016],[.55,.010],[.8,.017],[1,0]]),{sides:7,kind:3,bone:'tuft'})
  },
  marks:`
    if(kind<.5){
      shine=.85;
      // A wet coat runs down from under the lid like a fringe of hair.
      float a=atan(r.x,r.z)*3.6,id=floor(a+.5),f=a-id,coatable=1.-smoothstep(.06,.14,vTone.g),front=1.-smoothstep(1.2,3.2,abs(a));
      float len=(.05+.17*hash1(id+3.7))*(1.-.62*front*step(abs(id),1.5))+.07*step(2.5,abs(id));
      float hang=.515-len*exp(-pow(f/.27,4.));
      float coat=r.y-hang;
      if(r.y<.66&&vTone.b<.5&&r.z>-.33){
        float on=cut(-coat*1.)*coatable;
        c=mix(mix(dye[2],dye[0],smoothstep(.02,.30,r.y+.09*abs(vTurn.x))),dye[0],smoothstep(-.1,-.6,vTurn.z));
        c=mix(c,dye[0]*.72,.55*smoothstep(-.045,0.,coat)*(1.-on));
        c=mix(c,mix(dye[3],dye[3]*.86+dye[4]*.1,smoothstep(.0,.2,coat)),on);
        c+=vec3(.28)*on*(1.-smoothstep(.0,.016,abs(coat-.020)))*smoothstep(.1,.5,exp(-pow(f/.2,2.)));
        c=mix(c,mix(dye[3],dye[1],.12),smoothstep(.2,.3,vTone.r));dull=max(on,smoothstep(.2,.3,vTone.r))*.75;keep=.13*on+.16*(1.-on)*smoothstep(.34,.06,r.y);
      }else{keep=.13;if(r.z<-.33){c=dye[0];keep=.1;}}
    }else if(kind<1.5){
      shine=1.;c=mix(vec3(.60,.64,.72),vec3(.93,.93,.96),smoothstep(.4,.9,vTurn.y));wash=.05;
      if(r.z>-.4){float rust=cloud(r*22.);c=mix(c,vec3(.50,.36,.34),smoothstep(.60,.72,rust)*.6);
        float run=cloud(vec3(atan(r.x,r.z)*3.,1.,2.));c=mix(c,dye[3],cut((.62-run)*.6)*step(vPart.z,.55)*step(.12,vPart.z));keep=.05;}
      else c=mix(c,vec3(.98,.74,.36),.75);
    }else{
      float hair=sin(vPart.y*75.+sin(vPart.z*9.)*1.5)*.5+.5;shine=.35;
      c=mix(dye[0],dye[3],smoothstep(.15,.75,vPart.z+.12*hair));c*=.86+.2*hair;keep=.42;
    }`,
  pace:1.4,
  wire(r){r.swing={x:0,v:0}},
  pose({B,rest,two,swing},s,f){
    const {t,dt,move,wind,strike,hurt,free,alert}=s,glad=step(.5,.72,free),lost=1-step(.25,.5,free),calm=1-move
    // At full speed a hop takes .62 s and covers .87 m.
    s.walk+=dt/.62*(.35+.65*move)*(move>.02);const p=s.walk-Math.floor(s.walk),duty=.30
    const air=p<duty?0:sin(PI*(p-duty)/(1-duty)),land=p<duty?sin(PI*p/duty):0
    let y=.30*air*move,squash=(.17*land-.13*air*(1-air*.4))*move,lean=(.12*air-.05*land)*move
    const breath=sin(t*2.3);squash+=.028*breath*calm*(1-wind);
    // Crouch and shiver, then the leap: up, stretched, and down with a splat.
    const w=wind*(1-step(0,.12,strike)),coil=w*(.24+.012*sin(t*46)*w)
    const up=strike>0&&strike<1?max(0,sin(PI*min(1,strike/.78))):0,splat=step(.70,.80,strike)*(1-step(.82,1,strike))
    squash+=coil-.24*up*(1-step(.35,.7,strike))+.30*splat;y+=.62*up;lean+=-.20*w+.42*up*mix(-.5,1,step(.1,.6,strike))
    squash+=.17*sin(hurt*PI*1.5)*hurt
    // Freed: surprise lifts it on its toes, then it bounces for joy.
    const joy=glad*abs(sin((free-.6)*PI*5))*(1-step(.98,1,free)),gasp=step(.05,.3,free)*(1-step(.42,.6,free));y+=.20*joy;squash+=-.12*gasp+glad*(.13*(1-joy)**3-.09*joy)
    const sy=1-squash,sx=1/Math.sqrt(sy)
    B.body.position.set(0,rest.body.y*sy+y,.02*lean);B.body.scale.set(sx,sy,sx)
    B.body.rotation.set(lean-.30*hurt,.12*sin(t*.7)*calm*(1-wind)*(1-alert*.6),.045*sin(t*1.15)*calm*(1-wind)+.10*sin(free*PI*4)*glad*(1-step(.9,1,free))+.07*sin(p*tau)*move)
    // The top and the lid come after the rest.
    spring(swing,y,dt)
    const late=max(-.12,min(.12,swing.x-y))
    B.crown.position.y=rest.crown.y+late*.15;B.crown.rotation.set(-lean*.35-.03*breath,0,.04*sin(t*1.6+1)*calm)
    B.lid.position.set(rest.lid.x,rest.lid.y+max(-.01,-late*.12)+.03*joy*glad+.03*hurt,0);B.lid.rotation.set(.05*w-.20*hurt+.05*sin(t*1.7),glad*free*2*.6,-.06*breath*calm-.12*alert*lost+.10*glad)
    B.curl.rotation.set(.10*sin(t*2.1)-lean*.6,0,.14*sin(t*1.7+.4)-late*1.6)
    const beat=.16*sin(t*2.6)*calm,cheer=glad*(1.05+.30*sin(t*11)),guard=.55*w+.25*alert*lost
    for(let i=0;i<2;i++){const {k,arm}=two[i];arm.rotation.set(-.6*w-1.0*up,0,k*(cheer+beat*.4+.9*up+.7*hurt+.5*air*move+guard*.3-.12))}
    B.tail.rotation.set(.18*sin(t*1.9)*.6-.45*up+.35*w+late*2.2-.3*air*move,.32*sin(t*1.5)+glad*.7*sin(t*13),0)
    B.tail2.rotation.set(-.25*up+.25*w+late*2,.25*sin(t*1.5-.8)+glad*.5*sin(t*13-.8),0);B.tuft.rotation.set(late*2,.25*sin(t*1.5-1.5),.12*sin(t*1.2))
    const reach=1.4*move*duty*.62/(.35+.65*move),q=stride(p,duty,reach,0)
    for(let i=0;i<2;i++){
      const {k,foot:b,at}=two[i],off=y>.004?1:0,tip=off*step(0,.12,y)
      b.position.set(at.foot.x*(1+.12*max(0,squash)),at.foot.y+y*(1-.05*tip)+.015*tip,at.foot.z+q.z+.05*k*up-.03*tip+.06*lean)
      b.rotation.set(tip*(.55*(1-step(.55,1,p)*move)+.3*up)-.2*joy,0,0)
    }
    f.cross=lost*max(.42+.38*alert,wind,strike>0?1:0);f.shut=max(f.shut,lost*(1-alert)*.22*(1-wind));f.wince=hurt>.12&&free<.05?1:0;f.joy=free>.66?1:0
    f.smile=mix(-1,1,step(.4,.6,free));f.open=max(gasp*.7,glad*.95,strike>0&&strike<1?.75:0,hurt>.12?.5:0,w*.25*step(.5,1,w));f.blush=mix(.30,1,glad)
    if(alert>.3){f.x*=.2;f.y=.1}
  }
}
