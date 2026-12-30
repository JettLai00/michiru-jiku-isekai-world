// Cairn: river stones somebody balanced long ago. They grew moss, then legs.
import {Clay,ticks,path,profile,step,mix,bell,hash,add} from './craft.js'
import {dyesFrom} from './paint.js'
import {Leg,stride,sin,cos,PI,min,max,abs} from './rig.js'

const tau=2*PI
// River stones are never quite even.
const worn=(x,y,z)=>.010*sin(x*7.3+y*5.1+1)*sin(z*6.7+y*3.3)+.005*sin(x*15+z*11)*sin(y*17+2)
export const cairn={
  name:'cairn',fine:[.60,.345],tall:1.72,radius:.95,hue:0x6fce7a,line:1.25,
  dyes:hue=>dyesFrom(hue,{accent:-.36,light:-.05,deep:.07}),
  greys:[0x3a4158,0xb3bccb],
  bones:{
    body:[null,[0,.66,0]],mid:['body',[.03,.92,-.03]],top:['mid',[-.03,1.12,-.02]],shrine:['top',[0,1.27,-.02]],
    neck:['body',[0,.62,.56]],head:['neck',[0,.66,.78]],tail:['body',[0,.52,-.66]],
    legFL:[null,[.42,.50,.42]],lowFL:[null,[.50,.28,.47]],footFL:[null,[.50,.11,.47]],legFR:[null,[-.42,.50,.42]],lowFR:[null,[-.50,.28,.47]],footFR:[null,[-.50,.11,.47]],
    legBL:[null,[.42,.50,-.42]],lowBL:[null,[.50,.28,-.45]],footBL:[null,[.50,.11,-.45]],legBR:[null,[-.42,.50,-.42]],lowBR:[null,[-.50,.28,-.45]],footBR:[null,[-.50,.11,-.45]],
    budA:['mid',[.40,1.042,.26]],budB:['top',[-.27,1.160,.16]],budC:['body',[-.46,.818,-.22]],budD:['head',[.13,.943,.90]]
  },
  flood:[0,1.6],
  face:{eye:[.150,.765,1.150],across:[1,0,-.45],up:[0,1,-.10],size:[.070,.074],mouth:[.605,1.1,.075,0]},
  build(m,fine){
    const tiny=fine<.5
    // The big stones: a wide shell, a smaller one, a third, each a bit askew.
    const shell=new Clay(.022);shell.even=false;shell.warp=worn
    shell.stone('body',[0,.665,0],[.62,.215,.74],{turn:[.03,.1,.02]}).stone('body',[0,.50,0],[.50,.13,.60],{tone:[.45,0,0]})
      .stone('mid',[.035,.940,-.035],[.445,.145,.50],{turn:[-.06,.5,.05]}).stone('top',[-.035,1.145,-.02],[.29,.105,.32],{turn:[.05,-.3,-.07]})
      .stone('body',[.52,.72,.34],[.13,.10,.15]).stone('body',[-.50,.735,.40],[.15,.095,.13]).stone('body',[-.56,.715,-.12],[.105,.09,.15]).stone('body',[.565,.72,-.18],[.105,.10,.16]).stone('body',[.30,.755,-.58],[.16,.09,.13]).stone('body',[-.28,.75,-.60],[.14,.10,.12])
      .stone('mid',[.30,1.045,.20],[.10,.065,.09]).stone('mid',[-.27,1.045,-.26],[.10,.07,.10])
      .limb('body',[0,.60,.50],[0,.62,.64],.21,.165,{k:.05,tone:[.35,0,0]}).limb('tail',[0,.52,-.62],[0,.44,-.86],.10,.03,{k:.03})
    m.skin(shell,ticks(fine,-.78,.066,.78),ticks(fine,.28,.05,.62,.043,1.32),ticks(fine,-.98,.066,.94),{soft:.012,kind:5})
    // The face is one smooth stone, with a muzzle and mossy brows.
    const head=new Clay(.05);head.warp=(x,y,z)=>.35*worn(abs(x),y,z)
    head.stone('head',[0,.735,.93],[.300,.190,.265],{turn:[.10,0,0]}).ball('head',[0,.640,1.150],[.185,.098,.165],{k:.09}).ball('head',[0,.575,1.02],[.185,.080,.190],{k:.05}).limb('neck',[0,.62,.60],[0,.655,.82],.15,.15,{k:.03,tone:[.35,0,0]})
      .limb('head',[.085,.868,1.150],[.225,.850,1.110],.030,.040,{both:true,k:.016,tone:[0,0,1]}).limb('head',[.225,.850,1.110],[.300,.790,1.050],.038,.014,{both:true,k:.03,tone:[0,0,1]}).stone('head',[0,.905,.90],[.225,.050,.185],{k:.05,tone:[0,0,1]})
    m.skin(head,ticks(fine,-.38,.040,-.0,.040,.38),ticks(fine,.42,.040,1.08),ticks(fine,.50,.055,.85,.040,1.40),{soft:.03})
    // Legs: a round stone resting on a flat one.
    const a=m.count(16,8),b=m.count(9,5)
    for(const [n,z] of [['F',.44],['B',-.44]])for(const [q,k] of [['L',1],['R',-1]]){
      m.pebble([k*.44,.500,z],[.165,.165,.185],a,b,{bone:'leg'+n+q,seed:k+z,tone:[.15,0,0]});m.pebble([k*.495,.300,z+.03],[.170,.125,.185],a,b,{bone:'low'+n+q,seed:k*2+z,tone:[.3,0,0],ao:p=>mix(.55,1,step(.20,.30,p[1]))})
      m.pebble([k*.505,.095,z+.055],[.205,.115,.235],a,b,{bone:'foot'+n+q,seed:k*3-z,floor:.003,ao:p=>mix(.72,1,step(.21,.14,p[1]))})
    }
    // A tiny shrine nobody has swept for a while.
    m.part(true,()=>{m.block([0,1.252,-.02],[.158,.034,.145],.012,{kind:6,tone:[.2,0,0],bone:'shrine'});m.block([0,1.375,-.02],[.100,.110,.088],.010,{kind:6,tone:[0,1,0],bone:'shrine'})})
    m.part(!tiny,()=>{for(const x of [-.112,.112])for(const z of [-.112,.072])m.block([x,1.375,z],[.014,.110,.014],.005,{kind:6,tone:[0,0,1],bone:'shrine'})})
    // Its roof: two sheets that sweep up at the eaves, and a ridge pole.
    m.part(!tiny,()=>{
    for(const s of [1,-1])m.leaf(m.count(6,4),m.count(8,5),(u,v)=>{const z=(v-.5)*2;return [s*(.002+.225*u),1.572-.150*u**.72+.030*u*u*u+.022*z*z*(.4+u),-.02+z*(.170+.03*u)]},{kind:6,thick:()=>.013,tone:[1,0,0],bone:'shrine',ao:u=>1-.25*u})
    m.strand(path([[0,1.628,-.235],[0,1.592,-.16],[0,1.580,-.02],[0,1.592,.12],[0,1.628,.195]],m.count(8,5)),profile([[0,.013],[.5,.021],[1,.013]]),{sides:6,kind:6,tone:[0,0,1],bone:'shrine'})
    for(const z of [-.14,.10])m.strand([[.07,1.650,z],[.005,1.578,z],[-.07,1.650,z]].map((p,i)=>i===1?[0,1.586,z]:p),.011,{sides:5,kind:6,tone:[0,0,1],bone:'shrine'})
    })
    // A straw rope round the stone beneath it, with folded paper.
    const around=(r,y)=>q=>[-.035+sin(q)*r*.29,y+.010*sin(q*3)-.02*cos(q),-.02+cos(q)*r*.325]
    const line=around(1.035,1.145),n=m.count(30,18);m.part(!tiny,()=>m.strand(Array.from({length:n+1},(_,i)=>line(i/n*tau)),.021,{sides:6,kind:4,bone:'top',up:[0,1,0],wave:(q,t)=>1+.13*sin(q*2+t*150)}))
    for(const q of [-.62,.02,.66]){const p=line(q),o=[sin(q),0,cos(q)],e=[cos(q),0,-sin(q)];m.leaf(2,5,(u,v)=>{const z=[0,.55,-.35,.55,-.2,.5][Math.round(v*5)]*.030;return add(add([p[0],p[1]-.012-.125*v,p[2]],o,.030+.035*v),e,(u-.5)*.045+z)},{kind:7,thick:()=>.002,bone:'top',flow:(u,v)=>.10*v})}
    m.part(false,()=>{
    // Flowers asleep in the moss. They open when the colour is back.
    for(const [b,p,d,c] of [['budA',[.40,1.042,.26],[.35,1,.75],0],['budB',[-.27,1.160,.16],[-.45,1,.8],1],['budC',[-.46,.818,-.22],[-.7,1,.3],0],['budD',[.13,.943,.90],[.25,1,.8],1]]){
      m.turned(p,d,[[-.01,.006],[.048,.008],[.055,.019],[.064,0]],4,{kind:8,tone:[0,1,0],bone:b})
      m.turned(add(p,d,.046),d,[[0,.006],[.014,.062],[.008,.012]],15,{kind:8,tone:[c,0,1-c],bone:b,shape:(q,v)=>1+.36*cos(q*5)*(v>.2&&v<.8?1:0)})
    }
    for(const [x,y,z,h,l] of [[.36,1.04,.31,.10,.4],[.43,1.045,.22,.13,-.2],[-.33,1.0,.12,.12,-.4],[-.24,1.16,.20,.08,.5],[-.49,.812,-.16,.12,-.5],[.14,1.06,-.33,.10,.2],[.02,.812,.60,.08,.2]])
      m.strand([[x,y-.02,z],[x+l*h*.2,y+h*.5,z],[x+l*h,y+h,z+.02]],profile([[0,.012],[.5,.009],[1,0]]),{sides:4,flat:.4,kind:8,bone:y>1?'mid':'body',flow:t=>.12*t,tone:[0,0,0]})})
  },
  marks:`
    if(kind<.5||kind>4.5&&kind<5.5){
      // Stone: cool and speckled, with pale bands. Moss sits where rain rests.
      float n=cloud(r*6.),speck=cloud(r*58.),band_=cloud(vec3(r.x*2.,r.y*17.+n*3.,r.z*2.));bool brow=kind<.5&&vTone.b>.5;
      vec3 rock=mix(vec3(.43,.47,.60),vec3(.74,.75,.80),n)*(1.-.35*vTone.r);rock=mix(rock,rock*mix(vec3(1.),dye[0],.4),.35);
      rock*=.86+.20*speck;if(kind<.5)rock=mix(rock,rock*.35,cut(length((vec2(abs(r.x),r.y)-vec2(.036,.688))/vec2(.013,.009))-1.)*step(1.2,r.z));rock=mix(rock,vec3(.90,.90,.92),.50*smoothstep(.60,.70,band_));rock=mix(rock,rock*.6,smoothstep(.74,.80,speck));
      float damp=vTurn.y+(n-.5)*.75+(cloud(r*24.)-.5)*.42-.13,face_=step(1.,r.z)*step(r.y,.85);
      if(brow)damp=vTurn.y*.5+.55+(cloud(r*30.)-.5)*.3;else if(kind<.5)damp-=.55;
      if(r.y<.40)damp-=.42;
      float moss=cut(-(damp-.44)*.5)*(1.-face_*(1.-step(.5,vTone.b))),lip=smoothstep(.30,.44,damp)*(1.-moss);
      vec3 green=mix(dye[1],dye[0],smoothstep(.42,.80,damp+.35*(cloud(r*40.)-.5)));green=mix(green,mix(dye[2],dye[0],.45),smoothstep(1.05,1.40,damp+.4*(cloud(r*31.)-.5)));
      c=mix(rock*(1.-.42*lip*step(kind,5.5)),green,moss);
      // Old cracks where the light comes back.
      float line_=crackle(r*3.1+2.),deep_=cut((line_-.030)*.5)*(1.-moss)*(kind<.5?0.:1.)*smoothstep(.42,.60,cloud(r*2.3+5.));
      c=mix(c,mix(vec3(.10,.10,.2),dye[4],.35*tide.z),deep_);lit+=dye[4]*deep_*tide.z*1.2;
      keep=.20*moss;if(kind<.5&&!brow)c=mix(c,vec3(.86,.84,.86),.30);
    }else if(kind<4.5){
      float twist=sin(vPart.z*300.+vPart.y*6.28)*.5+.5;c=mix(vec3(.55,.40,.22),vec3(.93,.80,.52),twist);
    }else if(kind<6.5){
      if(vTone.g>.5){
        c=mix(vec3(.93,.87,.76),vec3(.75,.62,.48),step(.5,fract(r.x*24.))*.35);
        vec2 w=vec2(abs(r.x),r.y-1.372);
        if(vTurn.z>.6){float door=cut(max(abs(r.x)-.056,abs(r.y-1.372)-.066));c=mix(c,vec3(.20,.10,.13),door);
          float round_=cut(length(vec2(r.x,r.y-1.378))-.043),bar=cut(min(abs(r.x),abs(r.y-1.378))-.0045);
          vec3 lamp_=mix(dye[4],vec3(1.,.88,.55),.6);c=mix(c,lamp_,round_*(1.-bar));lit+=lamp_*round_*(1.-bar)*tide.z*.9;keep=round_*.45;}
      }else if(vTone.r>.5){float tile=fract(vPart.z*7.);c=mix(dye[3]*.62,dye[3],smoothstep(.0,.25,tile)*smoothstep(1.,.75,tile));c=mix(c,dye[3]*.4,step(.93,vPart.y));
        float m_=cut((.60-cloud(r*13.)-.18*vPart.y)*.5);c=mix(c,dye[0]*.85,m_);keep=.10+.2*m_;}
      else if(vTone.b>.5)c=dye[3]*.72;
      else c=vec3(.60,.62,.68);
    }else if(kind<7.5){c=vec3(.97,.96,.93);c*=1.-.22*step(.5,fract(vPart.z*2.5));}
    else{if(vTone.g>.5)c=vec3(1.,.82,.30);else if(vTone.r>.5)c=mix(dye[2],vec3(1.),.4);else if(vTone.b>.5)c=mix(dye[3],vec3(1.),.35*vPart.z);else{c=mix(dye[1],dye[0],vPart.z);keep=.3;}}`,
  wire(r){
    r.legs=['FL','BR','FR','BL'].map((n,i)=>({leg:new Leg(r,'body','leg'+n,'low'+n,'foot'+n,n[0]==='F'?-1:1),front:n[0]==='F',side:n[1]==='L'?1:-1,off:[0,.52,.5,.02][i]}))
    r.buds=[['A',0],['B',.12],['C',.2],['D',.08]].map(([n,k])=>({bud:r.B['bud'+n],k}))
  },
  pace:.55,
  pose({B,rest,legs,buds},s,f){
    const {t,dt,move,wind,strike,hurt,free,alert}=s,glad=step(.5,.72,free),lost=1-step(.25,.5,free),live=strike>0&&strike<1
    // A slow diagonal walk: .55 m/s at full speed, each foot planted most of the time.
    const rate=.50+.45*move,duty=.66,reach=.55*move*duty/rate;if(move>.004)s.walk+=dt*rate
    const p=s.walk,sway=sin(p*tau),beat=sin(p*2*tau)
    // Up on the hind legs, a held breath, then all of it comes down.
    const w=wind*(1-step(.16,.34,strike)),rear=w*step(.1,.9,wind),slam=live?bell(strike-.40,.085):0,after=live&&strike>.36?Math.exp(-(strike-.36)*9)*sin((strike-.36)*46):0
    const breath=sin(t*1.15),joy=glad*(1-step(.97,1,free)),bounce=joy*abs(sin((free-.6)*PI*5))
    const pitch=-.62*rear+.07*slam+.02*after-.10*hurt,lift=.27*rear-.045*slam+.02*after
    B.body.position.set(.030*sway*move+.012*sin(t*.5),rest.body.y+.010*breath+.014*beat*move+lift+.07*bounce-.03*hurt,-.13*rear-.05*hurt)
    B.body.rotation.set(pitch+.012*beat*move,.03*sway*move,-.035*sway*move+.010*sin(t*.6)+.05*sin(hurt*14)*hurt+.05*sin(free*22)*joy)
    // Stacked stones answer one after another.
    const wob=.025*sin(p*tau-.7)*move+.008*sin(t*.9);B.mid.rotation.set(-pitch*.10+.03*after,.02*sin(t*.4),wob+.04*sin(hurt*17-1)*hurt);B.mid.position.y=rest.mid.y+.05*max(0,after)+.004*breath+.05*bounce
    B.top.rotation.set(-pitch*.16+.05*after,.05*sin(t*.37+1),wob*1.5+.06*sin(hurt*17-2)*hurt+.05*sin(free*22-1)*joy);B.top.position.y=rest.top.y+.07*max(0,after)+.004*breath+.05*bounce
    B.shrine.rotation.set(-pitch*.2+.06*after,0,wob*1.8+.07*sin(hurt*17-3)*hurt);B.shrine.position.y=rest.shrine.y+.05*max(0,after)
    const nod=sin(t*.55),drowse=(1-alert)*(1-w)*lost
    const settle=live?step(.34,.42,strike)*(1-step(.62,1,strike)):0;B.body.position.y-=.050*settle
    B.neck.rotation.set(.04*drowse+.03*nod*drowse-.10*settle+.32*rear-.30*slam+.10*hurt-.10*glad,.16*sin(t*.31)*(1-alert)*(1-w),0);B.neck.position.set(0,rest.neck.y,rest.neck.z-.10*hurt+.03*alert)
    B.head.rotation.set(.04*drowse+.05*nod*drowse+.16*rear+.05*beat*move-.18*glad-.08*alert,.14*sin(t*.31-.4)*(1-alert),.05*sin(t*.47)+.14*sin(t*2.6)*glad)
    B.tail.rotation.set(.1*breath-.4*rear,.35*sin(t*.9)*(.4+.6*move)+.6*sin(t*9)*glad,0)
    for(let i=0;i<4;i++){
      const q=legs[i]
      const o=stride(p+q.off,duty,reach,.13*move);let x=q.side*.05*settle,y=o.y,z=o.z+(q.front?.07:-.05)*settle
      if(q.front&&(rear>0||live)){const k=rear;y=mix(y,.60+.05*sin(t*7+q.side),k);z=mix(z,.10+.05*q.side*sin(t*5),k);x=-q.side*.04*k}
      if(bounce>0&&q.front)y+=.05*bounce
      q.leg.set(x,max(0,y),z,q.front&&(w>0||live)?min(.5,y*.9):o.roll*.35*move)
    }
    for(let i=0;i<4;i++){const {bud,k}=buds[i],v=step(.50+k,.74+k,free),z=v*(1+.25*sin(min(1,v)*PI));bud.scale.setScalar(max(.001,z*1.25));bud.rotation.set(.12*sin(t*1.7+k*20),0,.12*sin(t*1.4+k*9))}
    f.lamp=.12+.05*sin(t*1.9)+.55*w+1.1*free*(.8+.2*sin(t*2.2))+.4*slam
    f.cross=lost*max(.55*alert,.95*w,live?.9:0);f.shut=max(f.shut,lost*mix(.56+.12*nod,.20,max(alert,w,live?1:0)));f.wince=hurt>.12&&free<.05?1:0;f.joy=free>.7?1:0
    f.smile=mix(-.55,1,step(.4,.62,free));f.open=max(glad*.62,live?.6*slam:0,.5*rear*step(.6,1,wind));f.blush=mix(.15,.9,glad)
  }
}
