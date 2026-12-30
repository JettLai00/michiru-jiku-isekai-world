import * as T from 'three'
import {ring as sway,swell,turn,since} from '../touch/answer.js'
import {region,random,planWalk,home} from '../route.js'
import {workshop,lightMap,glow,ornament,pennant} from './relics.js'

const {sin,cos,PI}=Math,tau=PI*2
const gold=0xd7a04e,edge=0xffda83,iron=0x26374c,red=0xb63829,teal=0x29877c
const paper=0xffecca,amber=0xffbf58,aqua=0x7feeff,navy=0x223557,stone=0xbfb9a4,wood=0x8e522d,oak=0xbd7640
const ring=(k,r,y,c=gold,b=.034)=>k.ring('lit',c,r,b,0,y,0,0,0,PI/2)
function ball(k,c,x,y,z,r,t='lit',h=r){
  k.add(t,c,new T.SphereGeometry(r,18,12).scale(1,h/r,1),x,y,z)
}
function post(k,x,y,h,r=.106,c=wood,z=0){
  k.rod('lit',c,[x,y,z],[x,h,z],r,r*.81)
  for(const a of [y+.092,h-.15])k.rod('lit',gold,[x,a,z],[x,a+.068,z],r*1.17,r*1.17)
}
function lens(k,x,y,z,r,c){
  k.ring('lit',gold,r,r*.19,x,y,z)
  k.add('light',c,new T.SphereGeometry(r*.9,22,12).scale(1,1,.47),x,y,z)
}
function arrow(k,c,x,y,z,s){
  k.plaque('lit',c,[[-s,.16],[-s,-.16],[s-.24,-.16],[s,0],[s-.24,.16]],.104,.02,x,y,z)
  for(let i=-1;i<2;i++)k.plaque('light',paper,ornament(.061,.096),.01,0,x+i*.31,y,z+.081)
}
function machine({k,part,animate}){
  k.box('lit',iron,1.18,.34,.75,0,.385,0)
  k.box('lit',red,1.116,1.44,.744,0,1.252,0)
  for(const y of [.59,1.95,2.12])k.box('lit',gold,1.26,.074,.88,0,y,0)
  k.box('lit',navy,1.19,.133,.8,0,2.035,0)
  k.box('lit',iron,.861,.48,.04,0,1.586,.39)
  for(let i=0;i<5;i++){
    k.box('lit',paper,.12,.29,.04,(i-2)*.157,1.587,.419)
    k.plaque('lit',red,ornament(.043,.094),.015,0,(i-2)*.157,1.586,.451)
  }
  for(const s of [-1,1])lens(k,s*.342,1.147,.399,.061,s<0?aqua:amber)
  k.box('lit',iron,.57,.098,.124,0,.872,.433)
  const slide=part(0,.87,.46,b=>{
    b.box('lit',paper,.418,.011,.37,0,0,.166)
    for(let j=0;j<4;j++)b.box('lit',red,.278-j*.037,.006,.011,0,.007,.074+j*.053)
  })
  // The ticket is punched and slides out to her.
  animate((t,on,age)=>{const s=swell(age-.22,.28,1.3,.7);slide.rotation.x=.37-.3*s;slide.position.z=.46+.22*s;slide.position.y=.87+.05*sway(age,34,.12)})
  post(k,.689,.821,1.441,.042,iron);ball(k,edge,.689,1.468,0,.119)
  k.rod('lit',iron,[.51,.83,0],[.7,.83,0],.101)
  const badge=part(0,2.467,0,b=>{b.ring('lit',gold,.286,.055,0,0,0);b.plaque('light',amber,ornament(.213,.246),.064,.006,0,.003,0)},true)
  animate((t,on,age)=>{badge.rotation.y=tau*turn(age-.3,1.6);badge.scale.setScalar(1+.25*swell(age-.3,.12,.3,.8))})
}
function signal({k,part,animate}){
  post(k,0,.15,4.64,.159,iron)
  for(let i=0;i<7;i++)k.rod('lit',i%2?paper:red,[0,.32+i*.47,0],[0,.778+i*.47,0],.168,.168)
  k.box('lit',iron,.56,1.11,.39,0,4,.092)
  lens(k,0,4.25,.308,.18,0xff7657);lens(k,0,3.79,.308,.18,aqua)
  const arm=part(0,3.174,.219,b=>{
    b.box('lit',red,1.921,.339,.12,.482,0,0)
    for(let i=0;i<3;i++)b.box('lit',paper,.153,.343,.135,.56+.34*i,0,0)
    lens(b,0,0,.071,.145,gold)
  })
  animate((t,on,age)=>arm.rotation.z=.73*(1-on)+.018*sin(t)+.73*swell(age,.3,1.3,.8)+.07*sway(age-2.4,13,.3))
}
function bells(ctx,n){
  const {k,part,animate}=ctx
  for(const s of [-1,1])post(k,s*1.08,.1,3.776,.121)
  k.box('lit',wood,2.69,.289,.38,0,3.62,0)
  k.box('lit',gold,2.78,.065,.464,0,3.798,0)
  for(let i=0;i<n;i++){
    const x=n===1?0:(i-1.5)*.51,y=n===1?2.98:2.74+.37*sin(i*1.25)
    const r=n===1?1.7:.61
    k.rod('lit',gold,[x,y,0],[x,3.51,0],.027)
    const b=part(x,y,0,q=>{
      q.turn('lit',i%2?teal:gold,[[.05,0],[.19,-.12],[.24,-.21],[.26,-.43],[.361,-.56],[.38,-.63],[.31,-.633],[.19,-.37],[.048,-.094]])
      ring(q,.291,-.48,edge,.021);ring(q,.221,-.172,edge,.014)
      q.rod('lit',iron,[0,-.124,0],[0,-.712,0],.028);ball(q,gold,0,-.73,0,.09)
    })
    b.scale.setScalar(r)
    animate((t,on,age)=>b.rotation.z=(.056+.187*on)*sin(2.346*t+i*1.61)+.6*sway(age-i*.12,n===1?4.2:6.1,1.5))
  }
}
function mail({k,part,animate}){
  post(k,0,.16,1.429,.166,iron)
  k.box('lit',red,1.11,.991,.83,0,1.772,0)
  for(const y of [1.322,2.215])k.box('lit',gold,1.21,.068,.948,0,y,0)
  k.box('lit',navy,.702,.106,.102,0,1.897,.442)
  for(let j=0;j<3;j++){
    const y=1.92-j*.041,z=.58+j*.12
    const letter=part(0,y,z,b=>{b.box('lit',paper,.434,.023,.36,.021*j,0,0,0,.101-.082*j,.34);ball(b,red,0,.014,0,.051,'lit',.018)},true)
    // Off they fly, once around the box and back into the slot.
    animate((t,on,age)=>{const a=age-(2-j)*.17,s=swell(a,.5,.6,.9),r=tau*turn(a,2);letter.position.set(1.15*s*sin(r+j*2.1),y+(.75+.22*j)*s,z+(1.15*cos(r)-1.15)*s*.8);letter.rotation.set(.5*s*sin(a*9),r,.6*s*sin(a*7+j))})
  }
  for(const s of [-1,1])for(let j=0;j<4;j++){
    const l=1.091-j*.15
    k.plaque('lit',j%2?gold:edge,[[0,0],[l*s,.127],[l*s,.203],[0,.171]],.068,.02,s*.443,1.82+j*.156,0,s*.092*j)
  }
  arrow(k,iron,0,2.447,0,.853)
}
function telescope({k,part,animate},night){
  for(let i=0;i<3;i++){
    const a=tau*i/3
    k.rod('lit',wood,[sin(a)*.838,.133,cos(a)*.838],[0,1.936,0],.072,.118,8)
  }
  ring(k,.461,.928)
  post(k,0,1.767,2.23,.195)
  const optic=part(0,2.286,0,q=>{
    for(const [a,b,r,c] of [[-1.44,-.79,.367,gold],[-.78,.44,.279,navy],[.45,.88,.19,gold],[.879,1.15,.139,iron]]){
      q.rod('lit',c,[0,0,a],[0,0,b],r,r,28)
      q.ring('lit',edge,r,.043,0,0,a)
    }
    lens(q,0,0,-1.482,.328,night?0x91c8ff:0x4dd8c4)
    for(const s of [-1,1])q.rod('lit',gold,[s*.29,0,0],[s*.43,0,0],.128,.147)
  })
  optic.rotation.x=night?.58:.132
  animate((t,on,age)=>{const s=swell(age,.55,1,1.5);optic.rotation.y=.43+.3*sin(.29*t)+.95*s;optic.rotation.x=(night?.58:.132)+.24*s;optic.scale.z=1+.16*s})
}
function gate(ctx){
  const {k}=ctx
  for(const s of [-1,1]){
    for(let j=0;j<9;j++)k.box('lit',j%2?stone:paper,.512,.425,.67,1.018*s,.377+j*.428,0)
    k.box('lit',gold,.67,.146,.81,1.018*s,4.091,0)
  }
  k.box('lit',stone,2.99,.37,.927,0,4.284,0)
  k.box('lit',iron,3.13,.151,1.028,0,4.551,0)
  pennant(ctx,0,4.12,0,1.213,2.47,teal)
  // The ground trembles under a step far away.
  ctx.animate((t,on,age)=>ctx.root.position.y=ctx.low+.022*sway(age-1.55,30,.3))
}
function tusk({k,root,low,animate}){
  animate((t,on,age)=>{root.position.y=low+.012*sway(age,33,.5);root.rotation.z=.01*sway(age,21,.6)})
  const p=new T.CatmullRomCurve3([[0,.13,0],[-.68,1.45,0],[-.56,2.9,0],[.22,4.21,0],[1.13,4.89,0]].map(v=>new T.Vector3(...v)))
  for(let j=0;j<51;j++){
    const a=j/51,b=(j+1)/51
    const r=u=>.44*(1-u**1.6)+.007
    k.rod('lit',j%12===3?gold:paper,p.getPoint(a).toArray(),p.getPoint(b).toArray(),r(a)*1.017,r(b),24)
    if(j<38&&j%2===0)k.box('lit',oak,.39,.07,.35,p.getPoint(a).x+.363,p.getPoint(a).y,.083)
  }
}
function city({k,part,animate}){
  // Lamps go up over the roofs, tower after tower.
  const flights=[0,1,2,3,4,5,6].map(j=>{const x=j?cos(tau*j/6)*.89:0,z=j?sin(tau*j/6)*.89:0,h=1.6+(j?1.114+.29*sin(j):2.18),lamp=part(x,h,z,b=>b.gem('light',amber,.05,.085,.05,0,0,0));animate((t,on,age)=>{const a=age-j*.13,s=swell(a,.25,1.3,1);lamp.visible=s>.01;lamp.scale.setScalar(s||.01);lamp.position.y=h+.42*Math.min(2.6,Math.max(0,a));lamp.rotation.y=a*2});return lamp})
  k.turn('lit',stone,[[0,.19],[.82,.19],[.77,.4],[.44,.56],[.318,1.09],[1.329,1.31],[1.354,1.42],[0,1.42]])
  ring(k,1.344,1.39)
  for(let j=0;j<7;j++){
    const x=j?cos(tau*j/6)*.89:0,z=j?sin(tau*j/6)*.89:0,h=j?1.114+.29*sin(j):2.18,r=j?.217:.383
    k.rod('lit',stone,[x,1.396,z],[x,1.43+h,z],r,r*.913,10)
    for(let l=0;l<6;l++){
      const a=tau*l/6,u=x+.88*r*cos(a),v=z+.88*r*sin(a)
      k.box('lit',paper,.116,.154,.116,u,1.491+h,v)
      k.box('light',amber,.041,.146,.048,u+.029*cos(a),1.11+h,v+.029*sin(a))
    }
    if(j)k.wire('lit',stone,[[x,1.74,z],[.89*cos(tau*(j+.5)/6),2.11,.89*sin(tau*(j+.5)/6)],[.89*cos(tau*(j+1)/6),1.74,.89*sin(tau*(j+1)/6)]],.093)
  }
}
function tree({k,part,animate},falling){
  const rand=random(3682)
  const c=falling?aqua:amber
  for(let i=0;i<9;i++){
    const a=tau*i/9,h=3.1+rand()*1.35
    const p=r=>[r*cos(a),r*sin(a)]
    const point=(r,y)=>[p(r)[0],y,p(r)[1]]
    k.wire('lit',wood,[point(.098,.2),point(.42,1.4),point(1,2.17),point(1.257,h)],.088,7,16)
    for(let j=0;j<8;j++){
      const q=point(1.161+rand()*.38,h-.68+rand()*.87)
      k.gem('lit',falling?0x4e7998:j%2?0x92ad53:0x427035,.116,.29,.113,...q,a)
    }
    ball(k,c,...point(1.15,h),.057,'light')
  }
  const seed=part(0,2.5,0,q=>{
    q.gem('light',c,.272,.57,.272,0,0,0)
    q.ring('lit',gold,.676,.041,0,0,0,0,0,.45)
    q.ring('lit',gold,.731,.021,0,0,0,0,1.34)
  })
  animate((t,on,age)=>{
    // A heart that beats twice.
    const s=swell(age,.3,1,1.8),beat=swell(age-.12,.09,.02,.42)+swell(age-.95,.09,.02,.5)
    seed.rotation.y=t*.54+tau*turn(age,2.8);seed.position.y=2.69+.29*sin(t)+on*.39+.35*s;seed.scale.setScalar(1+.3*beat+.12*s)
  })
}
function compass({k,part,animate}){
  post(k,0,.15,1.513,.135)
  for(let j=0;j<24;j++){
    const a=j*tau/24
    k.box('lit',j%6?gold:paper,.066,j%6?.123:.31,.157,1.25*sin(a),2.69+1.25*cos(a),0,-a)
  }
  for(const r of [1.144,1.388])k.ring('lit',gold,r,.054,0,2.69,0)
  const rose=part(0,2.69,0,q=>{
    q.plaque('lit',edge,ornament(.942,1.087,.231,8),.074,.012,0,0,0)
    lens(q,0,0,.093,.177,aqua)
  })
  animate((t,on,age)=>rose.rotation.z=.122*t+tau*turn(age,2.6)+.12*sway(age-1.7,8,.6))
}
function lantern(ctx){
  const {k,part,animate}=ctx
  post(k,0,.1,1.57,.156)
  for(const y of [1.48,3.14])k.rod('lit',gold,[0,y,0],[0,y+.095,0],.748,.73,8)
  for(let i=0;i<8;i++){
    const a=tau*i/8
    post(k,.68*cos(a),1.569,3.141,.04,navy,.68*sin(a))
  }
  k.turn('lit',navy,[[0,3.184],[.888,3.203],[.548,3.411],[.112,3.967],[0,4.088]])
  const fire=part(0,2.289,0,b=>ball(b,aqua,0,0,0,.383,'light',.702))
  animate((t,on,age)=>{const s=swell(age,.18,.9,1.8);fire.scale.set(1+.22*s+.03*s*sin(t*21),1+.12*s+.05*s*sin(t*17),1+.22*s+.03*s*sin(t*21))})
  glow(ctx,0,2.28,0,5,aqua)
}
function tea({k,part,animate}){
  k.box('lit',wood,2.34,.139,1.632,0,1.145,0)
  k.box('lit',teal,.89,.018,1.673,0,1.22,0)
  for(const side of [-1,1]){
    k.box('lit',teal,.89,.48,.02,0,.99,.826*side)
    k.box('light',gold,.89,.018,.024,0,.82,.826*side)
    k.plaque('light',edge,ornament(.074,.112),.028,0,0,1.016,.826*side)
    for(let i=-5;i<=5;i++)k.rod('lit',gold,[.08*i,.76,.826*side],[.08*i,.649,.826*side],.012,.022)
  }
  for(const x of [-.9,.9])for(const z of [-.63,.63])post(k,x,.104,1.122,.094,wood,z)
  for(let j=0;j<5;j++){
    const a=tau*j/5,x=.807*cos(a),z=.48*sin(a)
    k.turn('lit',paper,[[0,0],[.088,0],[.178,.16],[.19,.279],[.174,.279],[.16,.178],[0,.089]],x,1.218,z)
    k.ring('lit',gold,.187,.014,x,1.474,z,0,0,PI/2)
    k.ring('lit',paper,.077,.021,x+.191,1.353,z)
    k.rod('lit',wood,[x,1.411,z],[x,1.426,z],.166,.164)
  }
  const pot=part(0,1.223,0,b=>{
    b.turn('lit',teal,[[0,0],[.202,0],[.354,.218],[.254,.476],[.151,.504],[.081,.59],[0,.61]],0,0,0)
    b.wire('lit',gold,[[.221,.299,0],[.428,.608,0],[0,.878,0],[-.428,.608,0],[-.221,.299,0]],.034)
    b.rod('lit',teal,[-.162,.174,0],[-.548,.444,0],.104,.045)
  },true),stream=part(0,0,0,b=>b.rod('light',0xffd78a,[0,0,0],[0,-1,0],.014,.02,8))
  // The pot rises, leans over and fills the cup before it.
  animate((t,on,age)=>{
    const up=swell(age,.4,1.1,.7),lean=swell(age-.3,.3,.6,.45),wet=swell(age-.55,.1,.4,.12)
    pot.position.set(-.1*up,1.223+.42*up,0);pot.rotation.z=.72*lean
    const x=pot.position.x-.548*cos(pot.rotation.z)-.444*sin(pot.rotation.z),y=pot.position.y-.548*sin(pot.rotation.z)+.444*cos(pot.rotation.z)
    stream.visible=wet>.02;stream.position.set(x,y,0);stream.scale.set(wet||.01,Math.max(.01,y-1.42),wet||.01)
  })
}
const craft=[machine,signal,c=>bells(c,1),mail,c=>telescope(c,false),gate,tusk,c=>bells(c,4),city,c=>tree(c,false),compass,lantern,c=>telescope(c,true),tea,c=>tree(c,true)]

export function waysides({scene,sites,block,touched}){
  const map=lightMap()
  const lit=new T.MeshPhongMaterial({vertexColors:true,shininess:22,specular:0x2a251d,emissive:region===7?0x14121c:0})
  // A warm bounce from the star hovering over each night-time keepsake.
  // Local material response avoids adding five point lights to the valley.
  if(region===7)lit.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lampDir=normalize(mat3(viewMatrix)*vec3(-.46,.9,.37));
      float bounce=.17+.61*max(0.,dot(lampDir,normal));
      outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.41)*bounce;
      #include <opaque_fragment>
    `)
  }
  const materials={lit,light:new T.MeshBasicMaterial({vertexColors:true})}
  const update=sites.map((site,i)=>{
    const {x,z}=site.look,root=new T.Group()
    root.name=site.name;root.position.set(x,site.y,z)
    const approach=planWalk(sites[i-1]||home,i).at(-12)
    root.rotation.y=Math.atan2(.77*approach.x+.23*site.x-x,.77*approach.z+.23*site.z-z)
    scene.add(root);block(x,z,1.34)
    const events=[],animate=f=>events.push(f)
    const k=workshop(root,materials)
    function part(x,y,z,build,casts=false){
      const pivot=new T.Group()
      pivot.position.set(x,y,z);root.add(pivot)
      const b=workshop(pivot,materials,casts);build(b);b.finish()
      return pivot
    }
    k.rod('lit',iron,[0,-.22,0],[0,.123,0],1.466,1.43,16)
    k.rod('lit',stone,[0,.124,0],[0,.216,0],1.414,1.376,16)
    ring(k,1.354,.215,edge,.019)
    if(region===7){
      k.ring('light',0xffb052,1.417,.018,0,.141,0,0,0,PI/2)
      for(let j=0;j<16;j++){
        const a=j*tau/16
        k.box('light',j%4?0xffc265:0xfff4b4,.024,.008,j%4?.098:.23,1.21*sin(a),.22,1.21*cos(a),0,a)
      }
    }
    const ctx={root,k,animate,part,map,low:site.y}
    craft[(region-5)*5+i](ctx);k.finish()
    const glyph=part(0,4.976,0,b=>{
      b.plaque('light',amber,ornament(.188,.329),.036,.011)
      b.ring('lit',edge,.374,.021)
    })
    glow(ctx,0,5.062,0,1.86,amber)
    let power=0
    return (t,on)=>{
      const age=since(touched,i,t)
      power+=(+on-power)*.054
      glyph.position.y=5.142+.124*sin(t+i)+power*.55
      glyph.rotation.y=t
      glyph.scale.setScalar(1-.75*power+.6*swell(age,.2,.6,1.4))
      for(const tick of events)tick(t,power,age)
    }
  })
  return (time,found)=>update.forEach((tick,i)=>tick(time,found.has(i)))
}
