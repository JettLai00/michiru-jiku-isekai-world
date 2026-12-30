// The small winged animals: lofted bodies, wings with an arm and a hand, and
// feathers laid one by one. Every animal faces +z with y up. `limb` tells the
// shader what moves: 0 body, 1 arm, 2 hand. On perched birds 1 is the head
// and -1 the folded wing.
import * as T from 'three'

const {sin,cos,PI,hypot,min,max,floor}=Math,tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>min(1,max(0,t)),step=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)}
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const dye=h=>new T.Color(h).toArray()
// Read a list of [t,value] stops. Values may be numbers or colours.
const along=(stops,t)=>{
  let i=1;while(i<stops.length-1&&t>stops[i][0])i++
  const [a,p]=stops[i-1],[b,q]=stops[i],k=clamp((t-a)/(b-a||1))
  return Array.isArray(p)?lerp(p,q,k):mix(p,q,k)
}

export function plumes(){
  const p=[],n=[],c=[],l=[],ix=[]
  const vert=(q,tone,limb)=>{p.push(...q);n.push(0,0,0);c.push(...tone);l.push(limb);return p.length/3-1}
  // Smooth the faces laid since `from` into one surface.
  function smooth(from){
    for(let i=from;i<ix.length;i+=3){
      const t=[ix[i],ix[i+1],ix[i+2]],[a,b,d]=t.map(k=>p.slice(k*3,k*3+3)),f=cross(sub(b,a),sub(d,a))
      for(const k of t)for(let j=0;j<3;j++)n[k*3+j]+=f[j]
    }
    for(const k of new Set(ix.slice(from)))unit(n.slice(k*3,k*3+3)).forEach((v,j)=>n[k*3+j]=v)
  }
  // Rings of {q,tone,limb}. A ring of one point closes the end.
  function skin(rings,open=false){
    const from=ix.length,id=rings.map(r=>r.map(o=>vert(o.q,o.tone,o.limb??0)))
    for(let i=1;i<id.length;i++){
      const a=id[i-1],b=id[i],m=max(a.length,b.length)
      for(let j=0;j<(open?m-1:m);j++){
        const k=(j+1)%m
        if(a.length>1)ix.push(a[j],a[k],b.length>1?b[k]:b[0])
        if(b.length>1)ix.push(a.length>1?a[j]:a[0],b[k],b[j])
      }
    }
    smooth(from)
  }
  // Ellipses along a line of [x,y,z,wide,high,limb]. Zero width closes an end.
  // paint(t,up,q) gives the colour: up is 1 on the back and -1 below.
  function loft(line,sides,paint,{limb=0,side=[1,0,0],turn=0}={}){
    line=line.map(o=>[...o.slice(0,4),o[4]??o[3],o[5]??limb])
    const frame=line.map((o,i)=>{
      const T_=unit(sub(line[min(line.length-1,i+1)].slice(0,3),line[max(0,i-1)].slice(0,3))),Y=unit(cross(T_,side))
      return [cross(Y,T_),Y]
    })
    const at=(i,a,out=1)=>{
      const k=min(line.length-2,floor(i)),t=i-k,o=lerp(line[k].slice(0,5),line[k+1].slice(0,5),t),[X,Y]=[0,1].map(j=>unit(lerp(frame[k][j],frame[k+1][j],t)))
      return add(add(o.slice(0,3),X,o[3]*cos(a)*out),Y,o[4]*sin(a)*out)
    }
    skin(line.map((o,i)=>{
      const t=i/(line.length-1),w=o[5]
      if(!o[3])return [{q:o.slice(0,3),tone:paint(t,0,o),limb:w}]
      return Array.from({length:sides},(_,j)=>{const a=turn+j/sides*tau,q=at(i,a);return {q,tone:paint(t,sin(a),q),limb:w}})
    }))
    return at
  }
  // One feather from a to b. rows are [along,width], e is -1 at the front edge.
  function blade(a,b,w,{up=[0,1,0],rows=[[0,.55],[.62,1],[1,0]],tone,limb=0,bend=0,drop=0,tilt=0}={}){
    const from=ix.length,A=sub(b,a),L=hypot(...A),S=unit(cross(up,A)),U=unit(cross(A,S)),last=limb.length?limb:[limb,limb]
    let old
    for(const [v,k] of rows){
      const m=add(add(add(a,A,v),S,bend*v*v*L),U,-drop*v*v*L),put=e=>vert(add(add(m,S,e*w*k),U,e*tilt*w*k),tone(v,e),mix(last[0],last[1],v))
      const now=k?[put(-1),put(1)]:[put(0)]
      if(old){if(k)ix.push(old[0],now[0],now[1]);if(old[1]!==undefined)ix.push(old[0],now[1]??now[0],old[1])}
      old=now
    }
    smooth(from)
  }
  // The solid front of a wing: [x,y,front,back,thick,limb] from root to tip.
  function vane(line,top,under,lead=top){
    skin(line.map(([x,y,f,b,h,limb],i)=>h?[
      {q:[x,y,b],tone:top(i/(line.length-1)),limb},{q:[x,y+h,mix(f,b,.36)],tone:top(i/(line.length-1)),limb},
      {q:[x,y,f],tone:lead(i/(line.length-1)),limb},{q:[x,y-h*.45,mix(f,b,.36)],tone:under(i/(line.length-1)),limb}
    ]:[{q:[x,y,f],tone:top(1),limb}]))
  }
  // A domed eye that looks along `way`, with one spark of light.
  function eye(at,way,r,{iris=dye(0x0c0a10),core=iris,spark=dye(0xffffff),limb=0,sides=6}={}){
    const from=ix.length,N=unit(way),X=unit(cross([0,1,0],N)),Y=cross(N,X),q=(a,k,h)=>add(add(add(at,X,cos(a)*r*k),Y,sin(a)*r*k),N,h*r)
    const hoop=(k,h,tone)=>Array.from({length:sides},(_,i)=>vert(q(i/sides*tau,k,h),tone,limb)),rim=hoop(1,.12,iris)
    let ring=rim
    if(core!==iris&&sides>6){
      const mid=hoop(.60,.42,iris);ring=hoop(.60,.43,core)
      rim.forEach((k,i)=>{const j=(i+1)%sides;ix.push(k,rim[j],mid[j],k,mid[j],mid[i])})
    }
    const o=vert(q(0,0,.58),core,limb)
    ring.forEach((k,i)=>ix.push(o,k,ring[(i+1)%sides]));smooth(from)
    if(!spark)return
    const s=ix.length;ix.push(...[2.7,.9,1.8].map((a,i)=>vert(q(a,[.50,.18,.62][i],.64),spark,limb)));if(cross(sub(p.slice(-6,-3),p.slice(-9,-6)),sub(p.slice(-3),p.slice(-9,-6))).reduce((a,v,i)=>a+v*N[i],0)<0)ix.push(...ix.splice(s).reverse())
    smooth(s)
  }
  // Lay parts on the +x side, then mirror them.
  function both(fn){
    const v=p.length/3,f=ix.length,end=()=>p.length/3;fn()
    const m=end(),g=ix.length
    for(let i=v;i<m;i++){p.push(-p[i*3],p[i*3+1],p[i*3+2]);n.push(-n[i*3],n[i*3+1],n[i*3+2]);c.push(c[i*3],c[i*3+1],c[i*3+2]);l.push(l[i])}
    for(let i=f;i<g;i+=3)ix.push(ix[i]+m-v,ix[i+2]+m-v,ix[i+1]+m-v)
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [k,a,size] of [['position',p,3],['normal',n,3],['color',c,3],['limb',l,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,size))
    g.setIndex(ix);return g
  }
  return {skin,loft,blade,vane,eye,both,finish}
}

// ---- The animals ----------------------------------------------------------
// Where each wing turns: the shoulder and the wrist.
export const joints={
  swift:[[.06,.05,.05],[.27,.06,.10]],gull:[[.07,.055,.05],[.42,.06,.14]],crane:[[.10,.05,.05],[.60,.06,.16]],bat:[[.09,.07,.04],[.44,.10,.22]]
}

// A sickle of a bird: short arm, long hand, forked tail.
export function swift(fine=true,plum=false){
  const a=plumes(),[pale,back,quill,throat,rim]=(plum?[0x6b3449,0x4c2238,0x37182c,0xc98a86,0x9c5c69]:[0xfffbea,0xb9c6d2,0x8a9cb0,0xffffff,0xfffbea]).map(dye),bill=dye(0x2a2530)
  const at=a.loft([[0,.0,-.41,0],[0,.008,-.30,.042,.034],[0,.0,-.15,.088,.078],[0,-.002,.02,.112,.10],[0,.008,.15,.098,.092],[0,.022,.24,.086,.082],[0,.026,.31,.074,.066],[0,.018,.355,.042,.034],[0,.013,.375,0]].filter((_,i)=>fine||i!==2&&i!==5),fine?8:5,
    (t,up,q)=>lerp(up<-.2&&q[2]>.14?throat:pale,back,step(-.05,.6,up)),{turn:fine?PI/8:PI/2})
  a.loft([[0,.016,.355,.020,.016],[0,.013,.385,.010,.009],[0,.004,.415,0]].filter((_,i)=>fine||i!==1),4,()=>bill,{turn:PI/2})
  a.both(()=>{
    a.eye(at(fine?5.75:3.8,.36,1.0),[1,.22,.45],.026,{sides:fine?6:4,iris:dye(0x0b0910)})
    a.vane([[.03,.045,.13,-.12,.034,0],[.14,.056,.155,-.10,.030,1],[.27,.06,.175,-.04,.022,1.5],[.46,.056,.125,.03,.013,2],[.68,.046,.015,0,0,2]].filter((_,i)=>fine||i!==1),()=>back,()=>pale,()=>lerp(back,quill,.5))
    // Primaries: each ends a little further out, so the edge draws a sickle.
    const m=fine?8:5,arm=fine?4:2
    for(let i=0;i<m;i++){
      const t=i/(m-1),r=[mix(.25,.62,t),.052-.004*t,mix(.02,.04,t)],e=[mix(.36,1.02,t**.92),.046-.02*t,mix(-.155,-.30,t**1.4)]
      a.blade(r,e,mix(.050,.032,t)*(fine?1:1.6),{rows:[[0,.6],[fine?.6:.7,1],[1,0]],bend:mix(.02,.10,t),tilt:.12,limb:2,tone:(v,s)=>lerp(lerp(back,quill,.35+.65*v),rim,s>0?.42:0)})
    }
    for(let i=0;i<arm;i++){
      const t=i/arm,x=mix(.045,.25,t)
      a.blade([x,.05,-.03],[x+.02+.05*t,.044,mix(-.20,-.165,t)],fine?.040:.07,{rows:[[0,.9],[.75,.9],[1,0]],tilt:.12,limb:[mix(.4,1,t),mix(.5,1.5,t)],tone:(v,s)=>lerp(lerp(back,quill,.6*v),rim,s>0?.4:0)})
    }
    // Two long streamers and the short feathers between them.
    for(const [x,z,w] of fine?[[.135,-.63,.030],[.080,-.52,.032],[.030,-.45,.032]]:[[.13,-.62,.034],[.045,-.47,.04]])
      a.blade([x*.18,.012,-.27],[x,.010,z],w,{bend:-.08,tilt:.1,tone:(v,s)=>lerp(lerp(back,quill,v),rim,s>0?.35:0)})
  })
  return a.finish()
}

// Herring gull: grey mantle, black fingers with white spots, a red dot on the bill.
export function gull(fine=true){
  const a=plumes(),[white,grey,mist,dark,bill,red,pink]=[0xfaf8f2,0x8797ab,0xc3ccd6,0x14151b,0xf6b42c,0xd8301f,0xe79a8e].map(dye)
  const at=a.loft([[0,.022,-.42,0],[0,.02,-.31,.052,.036],[0,.008,-.17,.092,.078],[0,0,.0,.114,.108],[0,.006,.13,.10,.10],[0,.026,.22,.074,.076],[0,.044,.29,.070,.070],[0,.048,.345,.060,.056],[0,.044,.395,.026,.026]].filter((_,i)=>fine||i!==2&&i!==5),fine?9:6,
    (t,up,q)=>lerp(white,grey,step(.25,.75,up)*step(.19,.10,q[2])*step(-.27,-.18,q[2])),{turn:PI/2})
  // The bill is deep near the tip, and hooked.
  a.loft([[0,.042,.375,.024,.028],[0,.037,.44,.015,.021],[0,.028,.485,.012,.022],[0,.006,.515,0]],fine?6:4,(t,up)=>lerp(bill,white,.12*max(0,up)),{turn:PI/2})
  a.both(()=>{
    if(fine)a.eye([.0135,.016,.480],[1,-.12,.2],.0095,{iris:red,core:red,spark:null,sides:4})
    a.eye(at(fine?6.5:4.5,.42,.99),[1,.25,.42],.021,{iris:dye(0xf3d35c),core:dye(0x060508),sides:fine?7:4})
    a.vane([[.03,.048,.16,-.12,.040,0],[.20,.062,.215,-.09,.034,1],[.42,.06,.245,-.02,.024,1.5],[.60,.056,.185,.05,.014,2],[.78,.05,.075,0,0,2]].filter((_,i)=>fine||i!==1),()=>grey,()=>white,()=>lerp(grey,white,.55))
    const m=fine?9:5,k=fine?6:3
    for(let i=0;i<m;i++){
      const t=i/(m-1),black=step(.35,.62,t),r=[mix(.40,.73,t),.046,mix(-.01,.085,t)],e=[mix(.50,1.02,t**.9),.048,-.155+.10*t*t*t-.03*sin(PI*t)]
      a.blade(r,e,mix(.056,.034,t)*(fine?1:1.6),{rows:!fine?[[0,.6],[.7,1],[1,0]]:t>.45?[[0,.6],[.5,1],[.80,.8],[.90,.55],[1,0]]:[[0,.6],[.75,1],[1,0]],bend:.05*t,tilt:.12,limb:2,
        tone:(v,s)=>{const base=lerp(grey,mist,s>0?.5:0);return t>.45?v>.95?dark:v>.85?white:v>.4?lerp(base,dark,black):lerp(base,dark,.15*black):v>.95?white:lerp(base,white,step(.5,.9,v)*.5)}})
    }
    for(let i=0;i<k;i++){
      const t=i/k,x=mix(.05,.41,t)
      a.blade([x,.05,-.02],[x+.02+.05*t,.042,mix(-.205,-.165,t)],fine?.046:.085,{rows:fine?[[0,1],[.72,1],[1,.35]]:[[0,1],[1,.7]],tilt:.12,limb:[mix(.3,1,t),mix(.4,1.45,t)],tone:(v,s)=>lerp(lerp(grey,mist,s>0?.55:0),white,step(.7,1,v))})
    }
    // Pink feet are carried under the tail.
    a.loft([[.045,-.075,-.10,.012,.012],[.040,-.052,-.26,.008,.008],[.040,-.045,-.33,0]],3,()=>pink)
    a.blade([.040,-.05,-.27],[.046,-.058,-.40],.028,{rows:[[0,.25],[1,1]],tone:()=>pink})
  })
  const f=fine?7:3
  for(let i=0;i<f;i++){const s=(i/(f-1)-.5)*2;a.blade([s*.025,.024-.004*Math.abs(s),-.30],[s*.145,.020-.012*Math.abs(s),-.575+.03*s*s],fine?.036:.06,{rows:[[0,.6],[.85,1],[1,.4]],tilt:.1,tone:(v,e)=>lerp(white,mist,e>0?.7:.1)})}
  return a.finish()
}

// Red-crowned crane: neck and legs held straight, dark inner wings.
export function crane(fine=true){
  const a=plumes(),[white,shade,ink,red,bill,leg]=[0xfbfaf4,0xc9d2da,0x1b1c26,0xd23328,0xb9a877,0x34323a].map(dye)
  const at=a.loft([[0,.03,-.46,0],[0,.0,-.24,.105,.085],[0,-.01,.02,.155,.135],[0,.03,.27,.085,.085],[0,.08,.52,.040,.042],[0,.11,.80,.034,.036],[0,.122,.89,.052,.052],[0,.105,.965,.022,.022],[0,.07,1.17,0]].filter((_,i)=>fine||i!==1),fine?5:4,
    (t,up,q)=>q[2]>.95?bill:q[2]>.85?(up>.4?red:up<-.3?ink:white):q[2]>.40?(up>.4&&q[2]>.7?white:ink):lerp(white,shade,.6*step(.1,-.9,up)),{turn:PI/2})
  a.both(()=>{
    a.eye(at(fine?6:5,.30,1.02),[1,.2,.3],.021,{sides:fine?4:3,spark:null})
    const line=[[.05,.05,.17,-.16,0],[.30,.07,.235,-.15,1],[.60,.06,.255,-.07,1.5],[.90,.055,.165,.03,2]].filter((_,i)=>fine||i!==1)
    // A cambered sheet of white coverts with the dark inner feathers behind it.
    a.skin(line.map(([x,y,f,b,limb])=>[{q:[x,y-.012,b],tone:shade,limb},...(fine?[{q:[x,y+.035,mix(f,b,.4)],tone:white,limb}]:[]),{q:[x,y,f],tone:white,limb}]),true)
    const k=fine?4:2,m=fine?6:4
    for(let i=0;i<k;i++){const t=i/k,x=mix(.09,.60,t+.5/k);a.blade([x-.01,.045,mix(-.10,-.02,t)],[x+.03*t,.020,mix(-.40,-.30,t)],fine?.080:.15,{rows:fine?[[0,1],[.7,.95],[1,.25]]:[[0,1],[1,.6]],tilt:.1,limb:t+.5/k>.9?1.3:mix(.5,1.2,t),tone:(v,s)=>s>0?lerp(ink,shade,.12):ink})}
    // Open fingers at the tip.
    for(let i=0;i<m;i++){
      const t=i/(m-1),r=[mix(.60,.86,t),.05,mix(-.02,.12,t)],e=[mix(.72,1.38,t**.8),.05+.05*t,mix(-.33,.0,t**1.5)]
      a.blade(r,e,mix(.075,.036,t)*(fine?1:1.3),{rows:[[0,.7],[.6,1],[1,0]],limb:2,bend:.06*t,tilt:.1,tone:(v,s)=>lerp(white,shade,(s>0?.55:0)+.4*v)})
    }
    a.blade([.045,-.03,-.30],[.035,.0,-1.02],.017,{rows:fine?[[0,1.6],[.5,1],[1,.8]]:[[0,1.6],[1,1]],up:[.5,1,0],tone:()=>leg})
    a.blade([.035,.0,-.98],[.040,-.02,-1.14],.022,{rows:[[0,.5],[1,1]],tone:()=>leg})
  })
  return a.finish()
}

// ---- Perched ---------------------------------------------------------------
export const necks={pigeon:[0,.185,.070],stork:[0,.74,.20]}

// Rock dove: a round breast, a neck of green and violet, two bars on the wing.
export function pigeon(fine=true){
  const a=plumes(),[blue,pale,slate,bar,green,violet,foot,cere,bill,amber]=[0x93a0b4,0xc4ccd8,0x5d6a80,0x23262f,0x2f9a7c,0x9c5a9e,0xd9564f,0xf3efe9,0x3c3a42,0xf08a24].map(dye)
  const feet=.07,N=fine?10:7
  const neck=(q,up)=>{const h=step(.165,.20,q[1])*step(.06,.075,q[2]+q[1]*.2);return lerp(lerp(blue,slate,.25+.2*up),lerp(violet,green,step(.18,.235,q[1]-up*.012)),h*(1-step(.222,.254,q[1])))}
  a.loft([[0,.128,-.150,0],[0,.130,-.120,.036,.024],[0,.132,-.06,.066,.052],[0,.138,.005,.080,.072],[0,.158,.055,.074,.070],[0,.190,.084,.057,.056,.12],[0,.222,.096,.043,.044,.5],[0,.250,.102,.034,.034,.9],[0,.274,.104,0,0,1]].filter((_,i)=>fine||i!==1&&i!==5),N,(t,up,q)=>q[1]<.10?lerp(blue,slate,.35):neck(q,up),{turn:PI/2})
  const head=a.loft([[0,.272,.070,0],[0,.276,.080,.026,.028],[0,.278,.104,.0385,.040],[0,.273,.130,.033,.036],[0,.269,.150,.015,.018],[0,.270,.156,0]].filter((_,i)=>fine||i!==1),fine?9:6,(t,up)=>lerp(slate,blue,.30+.3*up),{limb:1,turn:PI/2})
  a.loft([[0,.268,.142,.010,.010],[0,.265,.164,.0065,.0075],[0,.254,.182,0]],fine?5:3,()=>bill,{limb:1,turn:PI/2})
  if(fine)a.loft([[0,.277,.146,0],[0,.276,.154,.009,.006],[0,.270,.165,0]],4,()=>cere,{limb:1,turn:PI/2})
  a.both(()=>{
    a.eye(head(fine?2.65:1.65,.22,1),[1,.12,.42],.0118,{iris:amber,core:dye(0x080608),limb:1,sides:fine?8:5})
    // The folded wing is a shield laid over the flank.
    const us=fine?[0,.08,.32,.56,.63,.70,.77,.84,.92,1]:[0,.10,.55,.68,.82,1],vs=fine?[0,.25,.5,.75,1]:[0,.5,1]
    a.skin(us.map(u=>vs.map(v=>{
      const z=mix(.088,-.135,u)-.03*v*(1-u)+.012*sin(PI*v)*u,fat=sin(PI*min(1,.12+u*.80))**.6,s=mix(1.25,-.42,v)*(1-.45*step(.45,1,u))+.12*u,out=(.98+.17*sin(PI*v)**.6)*mix(.84,1,step(0,.09,u))
      const w=.078*fat*out,h=.074*fat*out,edge=(u>.6&&u<.72)||(u>.80&&u<.93&&v>.2)
      return {q:[max(.006,w*cos(s)),mix(.158,.140,u)+h*sin(s)*.86,z],tone:edge?bar:u>.95?slate:u<.05?lerp(blue,slate,.3):lerp(pale,blue,.2+.4*v*(1-u)),limb:-step(0,.35,u)}
    })).map(r=>r.reverse()),true)
    for(let i=0;i<(fine?4:2);i++)a.blade([.040-.006*i,.142+.004*i,-.10],[.022-.007*i,.118+.003*i,-.225-.012*i],.016,{up:[.5,1,0],rows:[[0,1],[.7,.9],[1,0]],limb:-1,tone:(v,s)=>s<0?slate:bar})
    // Red legs, three toes forward and one back.
    a.loft([[.034,.105,.010,.022,.026],[.034,.070,.008,.0075,.008],[.034,.004,.004,.0055,.0055]],fine?5:3,(t)=>t<.3?slate:foot)
    for(const [x,z,w] of [[-.020,.046,.0065],[.004,.054,.0065],[.027,.044,.0065],[.0,-.030,.0055]])a.blade([.034,.012,.004],[.034+x,.002,.004+z],w,{rows:fine?[[0,.8],[.7,1],[1,0]]:[[0,1],[1,0]],tone:v=>v>.9?bill:foot})
  })
  const f=fine?7:3
  for(let i=0;i<f;i++){const s=(i/(f-1)-.5)*2;a.blade([s*.014,.128-.004*s*s,-.10],[s*.042,.106-.008*s*s,-.270+.006*s*s],fine?.014:.026,{rows:[[0,.7],[.74,1],[.8,1],[1,.7]].filter((_,i)=>fine||i!==2),tilt:.15,tone:(v,e)=>v>.78?bar:e>0?slate:blue})}
  return a.finish()
}

// White stork asleep on one leg, or nearly. About 1.15 m to the crown.
export function stork(fine=true){
  const a=plumes(),[white,cream,shade,black,sheen,red,deep,skin]=[0xfcfaf3,0xf1e6d2,0xc6ccd4,0x17161f,0x39344e,0xe2492a,0xa82a1c,0x2a2026].map(dye)
  const N=fine?12:8,cloth=(t,up)=>lerp(lerp(white,cream,.35*(1-up)),shade,.55*step(-.2,-1,up))
  a.loft([[0,.545,-.36,0],[0,.560,-.30,.050,.036],[0,.590,-.18,.108,.092],[0,.625,-.04,.142,.134],[0,.655,.08,.138,.138],[0,.690,.17,.108,.116],[0,.735,.225,.074,.080],[0,.790,.250,.054,.058,.15],[0,.850,.250,.045,.048,.35],[0,.910,.232,.041,.043,.6],[0,.965,.222,.039,.041,.85],[0,1.010,.235,.038,.040,1],[0,1.045,.262,0,0,1]].filter((_,i)=>fine||i!==1&&i!==7&&i!==9),N,cloth,{turn:PI/2})
  const head=a.loft([[0,1.035,.185,0],[0,1.045,.205,.034,.034],[0,1.052,.245,.053,.052],[0,1.046,.290,.048,.046],[0,1.034,.330,.029,.030],[0,1.030,.345,0]],fine?10:7,(t,up)=>lerp(white,cream,.3*(1-up)),{limb:1,turn:PI/2})
  // A dagger of a bill, the lower half a shade darker.
  a.loft([[0,1.034,.315,.024,.027],[0,1.018,.40,.017,.020],[0,.985,.52,.011,.013],[0,.948,.635,0]],fine?8:5,(t,up)=>up<-.1?deep:red,{limb:1,turn:fine?PI/8:PI/2})
  // The long feathers that hang from the breast.
  const hang=fine?9:4
  for(let i=0;i<hang;i++){const s=(i/(hang-1)-.5)*2,x=sin(s*1.05),z=cos(s*1.05),low=.03*(i%2);a.blade([.041*x,.845-low,.246+.044*z],[.092*x,.640+.05*s*s+low,.222+.098*z],.019,{up:[x,.1,z],rows:[[0,0],[.45,1],[1,0]],limb:[.3,0],tone:(v,e)=>lerp(white,shade,(e>0?.6:.1)+.2*v)})}
  a.both(()=>{
    // Dark skin around the eye, drawn out toward the bill.
    const e=head(2.62,.16,1.0);a.eye(e,[1,.12,.36],.020,{iris:skin,core:skin,spark:null,limb:1,sides:fine?9:6});a.eye(add(e,unit([1,.12,.36]),.0075),[1,.12,.36],.0125,{iris:dye(0x120c10),limb:1,sides:fine?8:5})
    const us=fine?[0,.08,.26,.46,.64,.82,1]:[0,.10,.6,1],vs=fine?[0,.2,.4,.6,.8,1]:[0,.35,.7,1]
    a.skin(us.map(u=>vs.map(v=>{
      const z=mix(.205,-.235,u)-.05*v*(1-u),fat=sin(PI*min(1,.14+u*.76))**.6,s=mix(1.30,-.55,v)*(1-.3*step(.5,1,u)),out=(.98+.17*sin(PI*v)**.6)*mix(.84,1,step(0,.09,u))
      return {q:[max(.008,.143*fat*out*cos(s)),mix(.690,.590,u)+.138*fat*out*sin(s)*.88,z],tone:lerp(white,shade,.55*step(.6,1,v)+.12*(floor(u*6)%2)),limb:-step(0,.35,u)}
    })).map(r=>r.reverse()),true)
    // White scales first, then black quills that cross over the tail.
    if(fine)for(let i=0;i<5;i++){const t=i/4;a.blade([.130-.03*t,mix(.545,.655,t),mix(.02,-.06,t)],[.128-.045*t,mix(.510,.610,t),mix(-.15,-.24,t)],.034,{up:[1,.45,0],rows:[[0,.8],[.7,1],[1,.2]],limb:-1,tone:(v,s)=>lerp(white,shade,s>0?.65:.1)})}
    const m=fine?8:4
    for(let i=0;i<m;i++){const t=i/(m-1);a.blade([.128-.050*t,mix(.525,.640,t),mix(-.05,-.17,t)],[mix(.090,.012,t),mix(.455,.545,t),mix(-.30,-.50,t**.7)],fine?.032:.05,{up:[1,.55,0],rows:fine?[[0,.7],[.5,1],[.86,.8],[1,0]]:[[0,.8],[.7,1],[1,0]],limb:-1,drop:.03,tone:(v,s)=>s<0?lerp(black,sheen,.8):black})}
  })
  const f=fine?7:3
  for(let i=0;i<f;i++){const s=(i/(f-1)-.5)*2;a.blade([s*.02,.562,-.28],[s*.050,.515,-.42+.02*s*s],.026,{rows:[[0,.7],[.8,1],[1,.4]],tilt:.12,tone:(v,e)=>lerp(white,shade,e>0?.6:.1)})}
  // It stands on its left leg. The other is folded against the belly.
  const S=fine?8:5,foot=(x,y,z,dir,curl)=>{for(const [u,w] of [[-.55,.085],[0,.10],[.55,.085],[PI,.045]]){const d=dir+u;a.loft([[x,y+.010,z,.011,.010],[x+sin(d)*w*.6,y+.012-curl*.5,z+cos(d)*w*.6,.0085,.008],[x+sin(d)*w,y-curl,z+cos(d)*w,0]],fine?5:3,()=>red,{side:[cos(d),0,-sin(d)]})}}
  a.loft([[.045,.585,-.02,.058,.075],[.045,.500,-.015,.042,.052],[.045,.425,-.005,.022,.026],[.045,.395,.0,0]],S,(t)=>lerp(white,shade,.5*t))
  a.loft([[.045,.44,-.004,.0125,.013],[.044,.290,.006,.0115,.012],[.043,.262,.008,.0185,.019],[.042,.235,.006,.0125,.013],[.036,.004,.0,.011,.012]],S,t=>t>.4&&t<.6?deep:red)
  foot(.036,.0,.0,.12,0)
  a.loft([[-.050,.585,.0,.056,.070],[-.052,.505,.03,.040,.046],[-.050,.450,.075,.020,.022],[-.050,.435,.09,0]],S,(t)=>lerp(white,shade,.5*t))
  a.loft([[-.050,.462,.066,.0125,.0125],[-.048,.420,.135,.0120,.012],[-.046,.410,.150,.018,.018],[-.044,.400,.135,.012,.012],[-.030,.345,-.010,.0105,.011]],S,t=>t>.4&&t<.6?deep:red)
  foot(-.030,.338,-.015,2.8,.05)
  return a.finish()
}

// A small brown bat: a ruff of fur, big ears, long fingers under the skin.
export function bat(fine=true){
  const a=plumes(),[fur,ruff,skin,bone,ear,nose]=[0x4a3140,0x8d5f56,0x5b2f45,0x9a6468,0xc27f7c,0x2a1720].map(dye),ember=[2.6,1.35,.28]
  const at=a.loft([[0,.0,-.34,0],[0,.0,-.20,.085,.075],[0,.0,.0,.135,.125],[0,.03,.13,.150,.145],[0,.055,.20,.105,.105],[0,.075,.29,.105,.098],[0,.060,.38,.055,.048],[0,.052,.425,0]].filter((_,i)=>fine||i!==1&&i!==4),fine?7:5,(t,up,q)=>q[2]>.40?nose:q[2]>.33?ruff:q[2]>.06&&q[2]<.22?lerp(ruff,fur,.25*step(0,1,up)):fur,{turn:PI/2})
  a.both(()=>{
    a.eye(at(fine?5.45:3.45,.42,1),[.8,.3,.7],.030,{iris:nose,core:ember,spark:null,sides:4})
    // Ears are cups: a dark back and a warm inside.
    a.skin([[{q:[.020,.150,.27],tone:fur},{q:[.105,.110,.27],tone:fur}],[{q:[.052,.255,.262],tone:ear},{q:[.150,.215,.250],tone:fur}],[{q:[.125,.355,.235],tone:ear}]],true)
    if(fine)a.skin([[{q:[.020,.150,.27],tone:fur},{q:[.105,.110,.27],tone:fur}],[{q:[.092,.215,.235],tone:ear}],[{q:[.125,.355,.235],tone:ear}]],true)
    const S=[.07,.07,.10],E=[.24,.09,.02],W=[.44,.10,.22],tips=[[.98,.08,.06],[.86,.055,-.20],[.62,.045,-.31],[.34,.03,-.33]],hip=[.06,.0,-.26]
    const V=(q,tone,limb)=>({q,tone,limb}),dark=lerp(skin,nose,.35),panel=(A,B,la,lb,sag,mid)=>{
      // Skin from the wrist out to two finger tips, cut in a scallop between them.
      const m=add(lerp(A,B,.5),unit(sub(W,lerp(A,B,.5))),sag),o=lerp(W,m,.55)
      a.skin([[V(W,dark,1.4)],[V(A,skin,la),V(add(o,[0,.012,0]),lerp(skin,ruff,.25),(1.4+la+lb)/3),V(B,skin,lb)]],true)
      a.skin([[V(m,skin,(la+lb)/2)],[V(B,skin,lb),V(add(o,[0,.012,0]),lerp(skin,ruff,.25),(1.4+la+lb)/3),V(A,skin,la)]],true)
    }
    const at_=[2,2,2,1.1]
    for(let i=1;i<4;i++)panel(tips[i-1],tips[i],at_[i-1],at_[i],fine?.075:.06)
    // The inner skin runs from the arm back to the ankle.
    const cut_=add(lerp(tips[3],hip,.5),[0,0,.075])
    a.skin([[V(S,dark,.3),V(E,dark,1),V(W,dark,1.4)],[V(hip,skin,0),V(cut_,skin,.6),V(tips[3],skin,1.1)]].map(r=>r.reverse()),true)
    a.skin([[V([.03,.06,.17],dark,0)],[V(S,dark,.3),V(W,dark,1.4)]].map(r=>r.reverse()),true);a.skin([[V(E,dark,1)],[V(W,dark,1.4),V(S,dark,.3)]],true)
    const rod=(p,q,r,lp,lq)=>a.blade(add(p,[0,.012,0]),add(q,[0,.012,0]),r,{rows:[[0,1],[1,.35]],limb:[lp,lq],tone:()=>bone})
    if(fine){a.loft([[...S,.026,.026,.3],[...E,.020,.020,1],[...W,.016,.016,1.4]],3,()=>bone,{side:[0,0,-1]});a.blade(W,add(W,[.02,.05,.09]),.014,{rows:[[0,1],[1,0]],up:[1,0,0],limb:1.4,tone:()=>bone})}
    else{rod(S,E,.024,.3,1);rod(E,W,.02,1,1.4)}
    tips.forEach((q,i)=>rod(W,q,.014,1.4,at_[i]))
    a.blade([.0,.0,-.24],[.035,-.005,-.47],.06,{rows:[[0,1],[1,0]],tone:()=>dark})
  })
  return a.finish()
}

// ---- Paint and motion --------------------------------------------------------
const vec=a=>'vec3('+a.map(v=>v.toFixed(4)).join(',')+')'
// `move` is the scene's own shader. It bends `at` and `lean`, the point and its
// normal. pale lightens the hidden side of each feather, glow keeps shade open.
export function plumed(name,{wing,neck,head='',move,uniforms={},pale=0,glow=.2,whole=false}){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.userData.bump=0
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader=(whole?'#undef USE_INSTANCING\n':'')+`attribute float limb;${head}
      void spin(inout vec2 v,float a){float c=cos(a),s=sin(a);v=vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
      ${wing?`
      // lift at the shoulder, bend at the wrist, fold of the hand toward the tail.
      void beatWing(inout vec3 at,inout vec3 lean,vec3 w){
        if(limb<=0.)return;
        float side=at.x<0.?-1.:1.,arm=min(limb,1.),hand=clamp(limb-1.,0.,1.);
        at.x*=side;lean.x*=side;
        at-=${vec(wing[1])};spin(at.xz,-w.z*hand);spin(lean.xz,-w.z*hand);spin(at.xy,w.y*hand);spin(lean.xy,w.y*hand);
        at+=${vec(add(wing[1],wing[0],-1))};spin(at.xz,w.z*.3*arm);spin(lean.xz,w.z*.3*arm);spin(at.xy,w.x*arm);spin(lean.xy,w.x*arm);
        at+=${vec(wing[0])};at.x*=side;lean.x*=side;
      }
      // One beat: stiff and wide on the way down, wrist folded on the way up.
      vec3 stroke(float ph,float power,float glide){
        float s=sin(ph),up=smoothstep(-.25,.85,cos(ph));
        return vec3(mix(glide,.10+.62*s,power),mix(-glide*1.5,mix(.16,-.95,up),power),mix(.04,.62*up,power));
      }`:`
      void turnHead(inout vec3 at,inout vec3 lean,vec2 w){
        float k=clamp(limb,0.,1.);if(k<=0.)return;
        at-=${vec(neck)};spin(at.xz,w.x*k);spin(lean.xz,w.x*k);spin(at.zy,w.y*k);spin(lean.zy,w.y*k);at+=${vec(neck)};
      }`}
      `+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 at=position,lean=normal;'+move+'\nvec3 objectNormal=lean;').replace('#include <begin_vertex>','vec3 transformed=at;')
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      ${pale?`if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93),${pale.toFixed(2)}*smoothstep(.12,.32,dot(diffuseColor.rgb,vec3(.333))));`:''}
      totalEmissiveRadiance+=diffuseColor.rgb*${glow.toFixed(3)};`)
  }
  m.customProgramCacheKey=()=>'plumed-'+name
  return m
}
