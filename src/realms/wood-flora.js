import * as T from 'three'
import {batch,dice,mix,polar,tau,v,place} from './wood-kit.js'
const {sin,cos,PI,hypot,exp,max,min,abs,atan2,floor}=Math
const wrap=a=>atan2(sin(a),cos(a))
export const amber=[1,.52,.185],moonglow=[.2,.78,.8]

// ---- Lamplight ----------------------------------------------------------
// Lanterns never move, so their warmth is baked once: per corner on wood and
// leaves, and into one small map for everything that grows near the floor.
// Channel one is lamplight, channel two the cool shine of fungi.
export function bake(g,lamps,facing=false){
  const p=g.attributes.position,n=g.attributes.normal,out=new Float32Array(p.count*2),cells=new Map(),size=8
  for(const l of lamps)for(let i=floor((l.p.x-l.r)/size);i<=floor((l.p.x+l.r)/size);i++)for(let j=floor((l.p.z-l.r)/size);j<=floor((l.p.z+l.r)/size);j++){
    const k=i*1000+j
    if(cells.has(k))cells.get(k).push(l);else cells.set(k,[l])
  }
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),near=cells.get(floor(x/size)*1000+floor(z/size))
    if(!near)continue
    for(const l of near){
      const dx=l.p.x-x,dy=l.p.y-y,dz=l.p.z-z,d2=dx*dx+dy*dy+dz*dz,s=1-d2/(l.r*l.r)
      if(s<=0)continue
      const c=(dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i))/Math.sqrt(d2+.01)
      out[i*2+(l.cool?1:0)]+=l.e*s*s*(facing?max(.07,c*.8+.2):.4+.6*abs(c))
    }
  }
  g.setAttribute('lume',new T.BufferAttribute(out,2))
  return g
}
export function poolMap(lamps,ground,n=384){
  const data=new Uint8Array(n*n*4),px=192/n
  for(const l of lamps){
    const i0=max(0,floor((l.p.x-l.r+96)/px)),i1=min(n-1,(l.p.x+l.r+96)/px),j0=max(0,floor((l.p.z-l.r+96)/px)),j1=min(n-1,(l.p.z+l.r+96)/px)
    const rise=l.p.y-ground(l.p.x,l.p.z)
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=(i+.5)*px-96-l.p.x,z=(j+.5)*px-96-l.p.z,s=1-(x*x+z*z+rise*rise)/(l.r*l.r)
      if(s<=0)continue
      const k=(j*n+i)*4+(l.cool?1:0)
      data[k]=min(255,data[k]+150*l.e*s*s*(.35+.65*abs(rise)/Math.sqrt(x*x+z*z+rise*rise+.01)))
    }
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
  return map
}
// Gather the lamplight into soft bands, like the shared moonlight.
const lamplight=`
  float warmth=1.05*(1.-exp(-1.25*lamp.x)),shine=lamp.y;
  warmth=mix(warmth,.16*smoothstep(.05,.1,warmth)+.32*smoothstep(.2,.3,warmth)+.5*smoothstep(.52,.68,warmth)+.35*smoothstep(1.,1.2,warmth),.42);
  totalEmissiveRadiance+=(diffuseColor.rgb+.012)*(warmth*vec3(${amber})*3.5+shine*vec3(${moonglow})*1.1);
`
// One hook for every surface here: colour, relief and where lamplight comes from.
export function surface(m,ctx,{key,vertex='',head='',declare='',color='',relief='',pools=false,warm=1}){
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{noise:{value:ctx.tex},time:ctx.clock,pools:ctx.pools||{value:null}})
    s.vertexShader='varying vec3 wpos;'+(pools?'':'attribute vec2 lume;varying vec2 vLume;')+'uniform float time;\n'+head+'\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      ${pools?'':'vLume=lume;'}
      #ifdef USE_INSTANCING
        wpos=(instanceMatrix*vec4(position,1.)).xyz;
      #else
        wpos=position;
      #endif
      ${vertex}`)
    s.fragmentShader='varying vec3 wpos;'+(pools?'uniform sampler2D pools;':'varying vec2 vLume;')+'uniform sampler2D noise;uniform float time;\n'+declare+'\n'+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat relief=0.;\n'+color)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+(relief?`{
        ${relief}
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
        float det=dot(sx,r1);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2));
      }`:''))
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec2 lamp='+(pools?'texture2D(pools,wpos.xz/192.+.5).rg*'+(1.7*warm).toFixed(2)+';':'vLume*'+warm.toFixed(2)+';')+lamplight)
  }
  m.customProgramCacheKey=()=>'archive-'+key+warm
  return m
}

// ---- Textures -----------------------------------------------------------
export function paint(size,draw){
  if(typeof document==='undefined')return new T.Texture()
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size
  const c=canvas.getContext('2d')
  draw(c,(x,y,w,h,a,base,tip,rib)=>{
    c.save();c.translate(x,y);c.rotate(a)
    const g=c.createLinearGradient(0,0,0,-h);g.addColorStop(0,base);g.addColorStop(1,tip)
    c.fillStyle=g;c.beginPath();c.moveTo(0,0)
    c.bezierCurveTo(-w,-.31*h,-.47*w,-.73*h,0,-h);c.bezierCurveTo(.72*w,-.66*h,.81*w,-.32*h,0,0);c.fill()
    if(rib){c.strokeStyle=rib;c.lineWidth=1.4;c.beginPath();c.moveTo(0,0);c.lineTo(0,-h*.86);c.stroke()}
    c.restore()
  })
  const map=new T.CanvasTexture(canvas);map.anisotropy=4
  return map
}
// Four sprays of separate leaves on bent twigs. Sky shows between them.
const sprayMap=()=>paint(1024,(c,leaf)=>{
  const r=dice(9938)
  for(let tile=0;tile<4;tile++){
    c.save();c.translate(tile%2*512,(tile>>1)*512);c.beginPath();c.rect(4,4,504,504);c.clip()
    // One bent bough crosses the tile and side twigs leave it in turn.
    const stem=t=>[256+(110-60*tile)*sin(t*2.6)*t+30*(tile%2?1:-1)*(1-t),496-440*t]
    for(let layer=0;layer<2;layer++){
      const twigs=[]
      for(let i=0;i<(layer?8:11);i++){
        const t=.06+.9*i/(layer?8:11),[x,y]=stem(t),side=(i+layer)%2?1:-1
        twigs.push([x,y,side*r(.55,1.25)*(1-.4*t)+r(-.15,.15),r(120,215)*(1-.45*Math.abs(t-.42))])
      }
      c.strokeStyle='#4a4238';c.lineWidth=7;c.beginPath();c.moveTo(...stem(0));for(let t=.05;t<=1;t+=.05)c.lineTo(...stem(t));c.stroke()
      for(const [x0,y0,a,len] of twigs){
        const bend=r(-.5,.5),at=t=>[x0+sin(a+bend*t)*len*t,y0-cos(a+bend*t)*len*t]
        c.lineWidth=4;c.beginPath();c.moveTo(x0,y0);for(let t=.1;t<=1;t+=.1)c.lineTo(...at(t));c.stroke()
        for(let j=1;j<=6;j++){
          const t=j/6,[x,y]=at(t),b=(layer?r(160,232):r(88,150))|0,dark=b*.58|0
          for(const s of j===6?[0]:[-1,1])
            leaf(x,y,r(14,22),r(42,66)*(1.12-.25*t),a+bend*t*1.6+s*r(.7,1.2),`rgb(${dark},${dark},${dark})`,`rgb(${b},${b},${b})`,layer?'#ffffff28':'#00000028')
        }
      }
    }
    c.restore()
  }
})
function meadowMap(bloom){
  return paint(768,(c,leaf)=>{
    const r=dice(9938)
    // Four clumps per atlas: sedge, oat stems, fern fronds and little bells.
    for(let tile=0;tile<4;tile++){
      c.save();c.scale(1.5,1.5);c.translate(tile%2*256,(tile>>1)*256)
      c.beginPath();c.rect(2,2,252,252);c.clip()
      for(let j=0;j<(tile===1?46:tile===2?12:27);j++){
        const x=r(47,214),h=r(49,tile===2?110:222),bend=r(-72,72),w=tile===1?r(1.8,4.1):r(3.4,7.3)
        const g=c.createLinearGradient(x,256,x,256-h),val=r(105,190)|0
        g.addColorStop(0,'#1c2420');g.addColorStop(.6,`rgb(${val},${val+14},${val-10})`);g.addColorStop(1,j%3?'#dfe8c4':'#c9d6d2')
        c.beginPath();c.moveTo(x-w,255)
        c.quadraticCurveTo(x-w*.67+bend*.105,256-h*.85,x+bend,256-h)
        c.quadraticCurveTo(x+w+bend*.176,256-h*.766,x+w,255)
        c.fillStyle=g;c.fill()
      }
      if(tile===2&&!bloom)for(let i=0;i<5;i++){
        const dx=i*42-85
        for(let j=0;j<14;j++){
          const t=j/14,x=128+dx*t*t,y=250-214*t+abs(dx)*t*.627
          for(const side of [-1,1])leaf(x,y,5,38-23*t,dx*.008+side*.96,'#56705a','#cfe0a8')
        }
      }
      if(bloom||tile===3)for(let j=0;j<(bloom?7:4);j++){
        const x=r(36,219),y=r(33,165),dx=128-x
        c.strokeStyle='#7f9a80';c.lineWidth=1.8
        c.beginPath();c.moveTo(128,256);c.quadraticCurveTo(x+dx*.21,y+25,x,y);c.stroke()
        if(!bloom||tile%2)for(let k=0;k<7;k++)leaf(x-.251*k+(k%2?-3:3),y+7*k,5,14,PI+(k%2?.5:-.5),'#b9c7d8','#ffffff')
        else{
          const a=r(-.6,.6),w=r(8,15)
          for(let k=0;k<5;k++)leaf(x,y,w*.6,w,a+k*tau/5,'#b8c4da','#fff')
          c.fillStyle='#ffe9a8';c.beginPath();c.arc(x,y,2.6,0,tau);c.fill()
        }
      }
      c.restore()
    }
  })
}

// ---- Trunks -------------------------------------------------------------
// The shape of one tree as pure numbers, so shelves, doors, windows and ivy
// can all ask where its skin is.
export function growth(ground,trail,x,z,w,h,detail){
  const r=dice(floor(x*931+z*77+w*50)>>>0),a=r(0,tau),y0=ground(x,z)-.51,center=v(x,y0,z)
  const axis=y=>{const f=min(1,max(0,y/h));return center.clone().add(polar(a+f*4,sin(f*4)*w*.37+f*f*3,y))}
  const girth=y=>{const f=max(0,y/h);return w*(.98-.655*f+.13*exp(-f*17))}
  const ridges=[]
  if(detail)for(let j=0,n=detail===2?7:5;j<n;j++){
    const b=a+j*tau/n+r(-.24,.24);let amp=w*(w>6?.34:r(.62,1.12))
    while(amp>.1*w&&trail(x+sin(b)*(w+amp+.6),z+cos(b)*(w+amp+.6))<1.9)amp-=.12*w
    ridges.push({a:b,amp,s:r(.19,.27),g:ground(x+sin(b)*(w+amp),z+cos(b)*(w+amp))-ground(x,z)})
  }
  const skin=(b,y)=>{
    let q=girth(y)*(1+(detail?.028*cos(7*b+y*.21+a)+.02*sin(11*b-y*.13):0))
    for(const k of ridges){const d=wrap(b-k.a)/k.s;if(abs(d)<3)q+=k.amp*exp(-d*d)*exp(-max(0,y-.5-k.g)/(w*(w>6?.36:.72)))}
    return q
  }
  return {x,z,w,h,detail,r,a,y0,center,axis,girth,ridges,skin,at:(b,y,out=0)=>axis(y).add(polar(b,skin(b,y)+out))}
}
export const elders=[[0,-18,6.72,72],[-12,55,3.11,39],[14,53,3.75,42],[-20,49,2.59,39],[32,22,3.05,45],[-40,-3,3.62,52],[22,-40,4.13,53],[19,46,2.44,43],[-24,13,2.82,48],[19,18,2.57,47],[-16,-28,3.18,46],[-12,78,3.51,42],[14,79,3.78,53]]
// The widest smooth patch of trunk that faces a point.
export function brow(t,x,z,spread=.75){
  const face=atan2(x-t.x,z-t.z);let best=face,low=9
  for(let d=-spread;d<=spread;d+=.09){
    let cost=abs(d)*.35
    for(const k of t.ridges)cost+=k.amp/t.w*exp(-((wrap(face+d-k.a)/.42)**2))
    if(cost<low){low=cost;best=face+d}
  }
  return best
}

export function timber(){
  const pos=[],rgb=[],grain=[],idx=[],seams=[]
  const put=(p,c,u,w)=>{pos.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b);grain.push(u,w);return pos.length/3-1}
  const quad=(k,n)=>{idx.push(k,k+1,k+n+1,k,k+n+1,k+n)}
  const umber=new T.Color(0x3b302b),tan=new T.Color(0x9a8069),c=new T.Color()
  function trunk(t){
    const {w,h,detail,ridges}=t
    let angles=[]
    if(detail){
      const steps=detail===2?[-1.7,-.85,0,.85,1.7]:[-1.2,0,1.2]
      for(const k of ridges)for(const s of steps)angles.push(wrap(k.a-t.a-PI+s*k.s)+PI)
      for(let i=0,n=detail===2?16:8;i<n;i++){const b=i*tau/n;if(!angles.some(q=>abs(wrap(q-b))<.12))angles.push(b)}
      angles.sort((p,q)=>p-q)
    }else angles=[0,1,2,3,4,5].map(i=>i*tau/6)
    angles.push(angles[0]+tau)
    const rows=detail===2?[-1.9,-.1,.5,1.1,.62*w,1*w,1.5*w,2.3*w,.24*h,.36*h,.52*h,.72*h,h]:detail?[-1.6,.1,.7,.6*w,1.2*w,2.2*w,.3*h,.6*h,h]:[-3,.12*h,.5*h,h]
    const n=angles.length,first=pos.length/3
    rows.forEach((y,i)=>{
      const o=t.axis(y),g=t.girth(y)
      angles.forEach((b,j)=>{
        const a=b+t.a,q=t.skin(a,y),hollow=detail?min(1,max(0,(q-g)/(w*.5))):.3
        c.copy(umber).lerp(tan,(.2+.5*hollow+.12*cos(a*3+y))*(detail?min(1,.55+max(0,y)*.16):.55))
        put(y<0?o.clone().add(polar(a,q)).setY(t.y0+y):o.clone().add(polar(a,q)),c,b*w,y+t.a*9)
      })
      if(i)for(let j=0;j<n-1;j++)quad(first+(i-1)*n+j,n)
      seams.push([first+i*n,first+i*n+n-1])
    })
  }
  function limb(path,radii,sides,tone=.5,seed=0){
    let axis=v(1,.167,.15),run=0
    const n=sides+1,first=pos.length/3
    path.forEach((p,i)=>{
      const d=(path[i+1]||p).clone().sub(path[i-1]||p).normalize(),z=axis.clone().cross(d).normalize()
      axis=d.clone().cross(z)
      if(i)run+=p.distanceTo(path[i-1])
      for(let j=0;j<n;j++){
        const a=-j*tau/sides,q=radii[i]*(1+.07*sin(a*2+i*1.7+seed))
        c.copy(umber);if(tone<0)c.multiplyScalar(.12);else c.lerp(tan,tone*(.7+.3*cos(a+i)))
        put(p.clone().addScaledVector(axis,cos(a)*q).addScaledVector(z,sin(a)*q),c,-a*max(.3,radii[0])+seed,run+seed*3)
      }
      if(i)for(let j=0;j<sides;j++)quad(first+(i-1)*n+j,n)
      seams.push([first+i*n,first+i*n+sides])
    })
  }
  function geometry(){
    const g=new T.BufferGeometry()
    for(const [k,a,n] of [['position',pos,3],['color',rgb,3],['grain',grain,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    g.setIndex(idx);g.computeVertexNormals()
    const q=g.attributes.normal
    for(const [i,j] of seams){
      const x=q.getX(i)+q.getX(j),y=q.getY(i)+q.getY(j),z=q.getZ(i)+q.getZ(j),l=hypot(x,y,z)||1
      q.setXYZ(i,x/l,y/l,z/l);q.setXYZ(j,x/l,y/l,z/l)
    }
    return g
  }
  return {trunk,limb,geometry}
}
export const barkStuff={
  key:'bark',warm:.68,head:'attribute vec2 grain;varying vec2 vGrain;',vertex:'vGrain=grain;',
  declare:`varying vec2 vGrain;
  // Long fissures cut the bark into plates, and each plate cracks across.
  float plates(vec2 q,out float tone){
    float n=texture2D(noise,q*vec2(.09,.035)).r,m=texture2D(noise,q*vec2(.37,.11)+.3).r;
    float x=q.x*1.7+(n-.5)*3.4+(m-.5)*.9,col=floor(x),f=x-col,id=fract(sin(col*91.7)*437.5);
    float y=q.y*(.24+.16*id)+id*7.+(m-.5)*.8,row=floor(y),g=y-row;
    tone=fract(sin(col*17.3+row*61.1)*917.3);
    float edge=min(min(f,1.-f)*1.25,min(g,1.-g)*3.);
    return smoothstep(0.,.27,edge+(m-.5)*.2);
  }`,
  color:`
    float tone,near=1.-smoothstep(26.,70.,length(vViewPosition));
    float plate=plates(vGrain,tone);
    float fine=texture2D(noise,vGrain*vec2(.9,.22)).r;
    diffuseColor.rgb*=mix(.8,mix(.34,.82+.34*tone,plate),near)*(.62+.72*fine);
    relief=(plate*.085+fine*.05)*near;
    // Pale lichen maps and velvet moss, thick near the ground.
    float patchy=texture2D(noise,wpos.xz*.05+wpos.y*vec2(.031,.047)).r,crumb=texture2D(noise,wpos.zx*.31+wpos.y*.27).r;
    float lichen=smoothstep(.6,.68,patchy*.62+crumb*.42)*.5;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.235,.2)*(.6+.6*crumb),lichen*plate);
  `,
  relief:`
    float upward=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
    float mossy=smoothstep(.42,.62,.34*patchy+.42*crumb+.42*upward);
    mossy*=.35+.65*smoothstep(-.1,.5,upward+patchy*.4);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.022,.05,.02),vec3(.1,.155,.045),crumb),mossy*.86);
    relief+=mossy*crumb*.05;
  `
}

// ---- Leaves -------------------------------------------------------------
// Sprays face the lens but keep the normal of the leaf mass they belong to,
// so each layer of the crown has a lit top and a dark belly.
function canopy(ctx){
  const pos=[],nor=[],rgb=[],uv=[],corner=[],idx=[]
  function add(p,n,size,c,spin,tile,flat=.8){
    const i=pos.length/3,u=tile%2*.5,w=(tile>>1)*.5
    for(let j=0;j<4;j++){
      const x=(j%2-.5)*size,y=((j>>1)-.5)*size
      pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);rgb.push(c.r,c.g,c.b)
      uv.push(u+j%2*.5,w+(j>>1)*.5)
      corner.push(x*cos(spin)-y*sin(spin),(x*sin(spin)+y*cos(spin))*flat)
    }
    idx.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  const c=new T.Color(),deep=new T.Color()
  // A shallow dome of sprays, densest along its upper rim.
  function pad(p,R,n,hue,r,scale=1){
    deep.copy(hue).multiplyScalar(.2)
    for(let k=0;k<n;k++){
      const b=k*2.4+r(-.3,.3),lift=k/n,ring=Math.sqrt(1-lift*lift*.86)*r(.72,1.06)
      const d=v(sin(b)*ring,lift*.62-.17+r(-.1,.1),cos(b)*ring)
      c.copy(deep).lerp(hue,min(1,max(.05,.16+lift*.95+r(-.16,.2))))
      add(p.clone().addScaledVector(d,R),v(d.x*.8,d.y+.42,d.z*.8).normalize(),R*r(.74,1.12)*scale,c,r(0,tau),k%4)
    }
  }
  function finish(lamps){
    const g=new T.BufferGeometry()
    for(const [k,a,n] of [['position',pos,3],['normal',nor,3],['color',rgb,3],['uv',uv,2],['corner',corner,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    g.setIndex(idx);bake(g,lamps)
    const m=surface(new T.MeshLambertMaterial({map:sprayMap(),alphaTest:.36,vertexColors:true}),ctx,{key:'crown',warm:.75,head:'attribute vec2 corner;',vertex:`
      float gust=.7*sin(position.z*.3+time*1.1+position.x*.27)+.3*cos(position.x*.9+time*2.3);
      transformed.x+=gust*.16;transformed.y+=gust*.07;
    `})
    const hook=m.onBeforeCompile
    m.onBeforeCompile=s=>{hook(s);s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
      mvPosition.xy+=corner*smoothstep(.7,3.4,-mvPosition.z)*(1.+.03*gust);
      gl_Position=projectionMatrix*mvPosition;`)}
    place(ctx.scene,'Layered leaves',g,m).receiveShadow=false
  }
  return {add,pad,finish}
}
// Both faces of a blade take light from above.
export function evenly(m){
  const hook=m.onBeforeCompile
  m.onBeforeCompile=s=>{hook(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')}
  return m
}
function meadow(ctx,name,bloom){
  const xyz=[],nor=[],uv=[],rgb=[],ext=[],idx=[],color=new T.Color()
  function add(p,w,h,c,a=0){
    const i=xyz.length/3,kind=floor(a*2.171)%4;color.set(c)
    for(let j=0;j<4;j++){
      const x=j%2,y=j>>1,q=p.clone().add(polar(a,(x-.5)*w,y*h))
      xyz.push(q.x,q.y,q.z);nor.push(0,1,0)
      uv.push((x+kind%2)*.5,(y+(kind>>1))*.5)
      rgb.push(color.r,color.g,color.b);ext.push(y,h)
    }
    idx.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [k,a,n] of [['position',xyz,3],['normal',nor,3],['color',rgb,3],['uv',uv,2],['ext',ext,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    g.setIndex(idx)
    const m=surface(new T.MeshLambertMaterial({map:meadowMap(bloom),alphaTest:.38,side:T.DoubleSide,vertexColors:true}),ctx,{key:'meadow',pools:true,warm:.62,head:'attribute vec2 ext;',vertex:`
      float wind=.72*sin(position.z*.538+time*1.69+position.x*.59)+.33*cos(position.x*1.69+time*3.11);
      float clear=smoothstep(.78,2.34,length(cameraPosition.xz-position.xz));
      transformed.y-=ext.y*(1.-clear)+ext.y*ext.x*wind*wind*.073;
      transformed.x+=ext.x*ext.y*wind*.2;
      transformed.z+=ext.y*.069*ext.x*cos(time*1.87+position.x);
    `})
    place(ctx.scene,name,g,evenly(m)).receiveShadow=true
  }
  return {add,finish}
}

export function forest(ctx){
  const {scene,ground,block,trail,sites,light,lit,solid,mobile,lamps}=ctx
  const place_=dice(37471),wood=timber(),leaves=canopy(ctx),grass=meadow(ctx,'Sedge and fern'),petals=meadow(ctx,'Bluebells and stars',true)
  const trees=[],hues=[0x5a8c62,0x4a7d64,0x66905a,0x5b8580,0x83915a].map(c=>new T.Color(c)),plum=new T.Color(0x7d6390)
  function tree(x,z,w,h,detail){
    const t=growth(ground,trail,x,z,w,h,detail),{r,a}=t,center=t.center
    const offset=(b,d,y)=>center.clone().add(polar(b,d,y))
    const hue=(trees.length%8===5?plum:hues[floor(r(0,4.99))]).clone()
    if(!detail)hue.multiplyScalar(.5)
    wood.trunk(t)
    if(detail){
      trees.push(t)
      block(x,z,w*1.236)
      // Buttresses run out into roots that crawl over the floor.
      for(const [j,k] of t.ridges.entries()){
        let b=k.a,d=w+k.amp*.42,q=w*r(.2,.27)
        const line=[],n=detail===2?7:5
        for(let i=0;i<=n;i++){
          const px=x+sin(b)*d,pz=z+cos(b)*d
          if(i>1&&trail(px,pz)<1.35)break
          line.push([px,pz])
          d+=w*r(.34,.52);b+=r(-.17,.17)
        }
        // The far end always thins out and dives into the soil.
        const last=line.length-1,size=f=>q*(1-.9*f)
        if(last>1){
          const path=line.map(([px,pz],i)=>v(px,ground(px,pz)+size(i/last)*(.5-.75*i/last)+(i===last?-.16:i?.12*q*sin(i*2.1+j):.2*w),pz))
          const smooth=detail===2?new T.CatmullRomCurve3(path).getPoints(last*2):path
          wood.limb(smooth,smooth.map((_,i)=>size(i/(smooth.length-1))),detail===2?7:5,.62,j*3.1)
        }
        const m=w+k.amp*.5,mx=x+sin(k.a)*m,mz=z+cos(k.a)*m
        if(k.amp>.3*w&&w>1.6&&trail(mx,mz)>w*.37+1.93)block(mx,mz,w*.3)
      }
      const face=atan2(-x,56-z)
      // Fan brackets grow out of the sheltered side in small colonies.
      if((detail===2||r()<.4)&&z!==-18)for(let j=0;j<(detail===2?9:5);j++){
        const b=face+r(-.7,.7),y=r(1.2,3.4)+j*r(.45,.75),size=r(.16,.3)*w*(1-j*.05),p=t.at(b,y,-size*.25)
        const rim=[[-.1,.3],[.02,.9],[.09,1],[.15,.86],[.26,.3]]
        solid.sweep((f,a)=>mix(0x5b4334,0xd9b98a,f<.3?.5:.85-.75*f+.12*cos(a*9)),rim.map(([q])=>p.clone().add(v(0,q*size,0))),rim.map(([,q])=>size*q),mobile?7:9)
        lit.sweep(mix(0x173b3c,0x86d8c6,.42),[p.clone().add(v(0,.015*size,0)),p.clone().add(v(0,.045*size,0))],[size*.93,size*1.015],mobile?7:9)
        if(j%3===0){light(p,1.7*size,0x5fc9bb,.3);lamps.push({p:p.clone().add(polar(b,size,-.5)),r:3,e:.3,cool:true})}
      }
      // Ivy climbs in ropes and hangs loose where it reaches a limb.
      for(let j=0,n=detail===2?4:r()<.6?2:0;j<n;j++){
        const line=[],b0=face+r(-1.2,1.2)
        for(let k=0;k<(detail===2?15:9);k++){
          const y=k*r(.72,.86)*(detail===2?1:1.25),b=b0+.32*sin(k*.6+j*2),p=t.at(b,y,.05)
          line.push(p)
          for(let q=0;q<(mobile?1:2);q++)if(k>0){
            const s=r(.5,1.05),o=p.clone().add(polar(b+r(-.35,.35),r(.02,.25),r(-.4,.3)))
            leaves.add(o,polar(b,1,.35).normalize(),s,mix(0x1d3a26,0x6f9a55,r(.15,.8)),r(0,tau),floor(r(0,3.99)))
          }
        }
        wood.limb(line,line.map((_,i)=>.075*(1-.6*i/line.length)),4,.5,j)
      }
    }
    const branches=detail===2?9:detail?6:3
    for(let j=0;j<branches;j++){
      const b=a+j*2.4,y=(detail===2?.3:detail?.36:.42)+(detail===2?.68:.6)*j/branches
      const root=t.axis(h*y),len=h*r(.17,.32)*(1-.35*j/branches),sag=r(-.03,.05)*h
      const tip=offset(b+.22,len,h*y+.16*h+sag),elbow=offset(b+.1,len*.76,h*y+.125*h+sag*.3),fork=offset(b,len*.4,h*y+.075*h)
      const w0=t.girth(h*y)
      wood.limb(detail?[root,root.clone().lerp(fork,.45).add(v(0,-.012*h,0)),fork,fork.clone().lerp(elbow,.5).add(v(0,.012*h,0)),elbow,tip]:[root,fork,tip],detail?[w0*.72,w0*.42,w0*.3,w0*.23,w0*.15,.04]:[w0*.5,w0*.25,.05],detail===2?8:detail?6:4,.42,j)
      const spots=[tip,elbow]
      if(detail)for(const sign of [-1,1]){
        const twig=elbow.clone().add(polar(b+sign*r(.8,1.2),len*r(.34,.48),h*r(.02,.08)))
        const mid=fork.clone().lerp(twig,.5).add(v(0,.02*h,0))
        wood.limb([fork,mid,twig],[w0*.15,w0*.09,.03],5,.42,j+sign)
        spots.push(twig);if(detail===2)spots.push(mid.add(polar(b+sign*1.4,len*.12,h*.02)))
      }
      if(detail&&j%2===0)for(let k=0;k<(detail===2?5:2);k++){
        // Beards of moss, and here and there a reader's glass lamp.
        const hang=fork.clone().lerp(elbow,r(.05,1)),length=r(2.4,min(9,hang.y-center.y-5))
        if(hang.y-center.y<8)continue
        const line=[0,1,2,3].map(i=>hang.clone().add(v(.1*sin(i*2),-length*i/3,.12*cos(i*2))))
        wood.limb(line,[.05,.035,.03,.015],3,.3,k)
        if(k%3===0){
          lit.orb(0xffc768,line[3],.1,.17,5,3);solid.post(0xb07a3c,line[3].clone().add(v(0,.13,0)),.09,.09,.03,4)
          light(line[3],1.7,0xffa24a,.5)
        }else for(let q=0;q<3;q++)leaves.add(line[3].clone().lerp(hang,q*.2),v(0,.5,0).add(polar(k,.8)).normalize(),r(.7,1.2),mix(0x223c2a,0x7c9a6a,r(.1,.6)),r(-.4,.4),q,1.3)
      }
      for(const [i,p] of spots.entries()){
        const R=len*r(.25,.37)*(i<2?1.12:.92)*(detail?1:1.5)
        leaves.pad(p.clone().add(v(0,R*.12,0)),R,detail===2?mobile?9:13:detail?mobile?7:10:5,hue.clone().offsetHSL(r(-.02,.02),0,r(-.03,.03)),r,mobile?1.14:1)
      }
    }
    return t
  }
  for(const [x,z,w,h] of elders)if(z===-18||trail(x,z)>w*1.42+1.97)tree(x,z,w,h,2)
  for(let i=0;i<1300&&trees.length<54;i++){
    const x=place_(-77,77),z=place_(-69,82),w=place_(1.15,3.17),h=place_(34,62)
    if(ground(x,z)<1||trail(x,z)<4+1.5*w||abs(x)<16&&z>0||sites.some(p=>hypot(x-p.look.x,z-p.look.z)<w+8)||trees.some(t=>hypot(t.x-x,t.z-z)<w+t.w+6.3))continue
    tree(x,z,w,h,1)
  }
  for(let i=0;i<89;i++){
    const a=i*2.4,d=place_(91,157)
    tree(sin(a)*d,cos(a)*d+5,place_(2.7,6.1),place_(47,99),0)
  }
  // Young trees fill the space between path and giants with low, thin leaves.
  const young=dice(5521)
  for(let i=0,n=0;i<900&&n<(mobile?34:52);i++){
    const x=young(-52,52),z=young(-44,80),h=young(4.2,8.5)
    if(ground(x,z)<1||trail(x,z)<3.6+h*.16||hypot(x,z-72)<9||hypot(x,z+7)<15||trees.some(t=>hypot(t.x-x,t.z-z)<t.w*2.1+1)||sites.some(p=>hypot(x-p.look.x,z-p.look.z)<5||hypot(x-p.x,z-p.z)<5))continue
    n++
    const o=v(x,ground(x,z)-.2,z),b=young(0,tau),lean=y=>o.clone().add(polar(b,.5*sin(y/h*2.4),y))
    wood.limb([0,.3,.65,1].map(f=>lean(h*f)),[.13,.1,.06,.02].map(q=>q*h*.17),5,.7,i)
    const hue=hues[i%5].clone().multiplyScalar(1.05)
    for(let j=0;j<4;j++){
      const f=.5+j*.15,p=lean(h*f),e=p.clone().add(polar(b+j*2.4,h*(.3-.05*j),h*.06))
      wood.limb([p,e],[.05,.012],3,.6,j)
      leaves.pad(e,h*(.21-.028*j),mobile?5:7,hue,young,1.1)
    }
  }
  ctx.trees=trees
  function finishWood(){
    const g=bake(wood.geometry(),lamps,true)
    const m=surface(new T.MeshLambertMaterial({vertexColors:true}),ctx,barkStuff)
    m.userData.bump=.7
    const o=place(scene,'The old growth',g,m)
    o.castShadow=o.receiveShadow=true
    leaves.finish(lamps)
  }

  // Caps are solid flesh on top. Only the gills, spots and rim give light.
  function mushroom(x,z,h,kind=0,lean=0){
    const y=ground(x,z),big=kind===1,hue=kind===2?0x9a4f3a:0x4a8583,at=(u,t)=>v(x+h*(u+lean*t),y+t*h,z+.11*h*t)
    const n=big?mobile?24:36:mobile?6:8,c=at(.05,.66),up=t=>c.clone().add(v(0,(t-.66)*h,0))
    solid.sweep((t,a)=>mix(0x54443a,0xe6d6bd,.3+.55*t+.09*cos(8*a)),[at(0,-.08),at(-.03,.12),at(-.04,.36),at(.05,.76)],[.15*h,.095*h,.07*h,.08*h],big?11:5)
    const top=big?[[.655,.462],[.7,.47],[.79,.418],[.88,.31],[.95,.17],[.985,.008]]:[[.66,.45],[.72,.45],[.86,.3],[.96,.01]]
    solid.sweep((t,a)=>mix(mix(0xd8e6d4,hue,min(1,t*3.2)),0x16343f,t*.42+.08*cos(a*5)),top.map(([t])=>up(t)),top.map(([,d])=>d*h),n,big?.02:0)
    lit.sweep((t,a)=>mix(mix(0xffe2b4,0x5fb8b0,t),0x274c55,big?.12+.42*(Math.round(a*n/tau)%2):.3),[c.clone().add(v(0,.045*h,0)),c.clone().add(v(0,.005*h,0)),c],[.05*h,.3*h,.455*h],n)
    if(big){
      solid.sweep((t,a)=>mix(0xe9dcc4,0x8d7a68,t+.2*cos(a*9)),[at(.03,.58),at(.03,.53),at(.03,.49)],[.09*h,.15*h,.185*h],14)
      for(let j=0;j<19;j++){
        const a=j*2.4,q=.71+.235*(j/19)**.8,k=top.findIndex(([t])=>t>q),[t0,d0]=top[k-1],[t1,d1]=top[k],d=d0+(d1-d0)*(q-t0)/(t1-t0)
        solid.orb(0xdfe6d2,up(q).add(polar(a,d*h)),(.012+.022*fract(j*.37))*h,.011*h,7,3)
      }
      block(x,z,.143*h)
      light(at(.05,.5),h*1.1,0x59c4bd,.22)
    }
    lamps.push({p:at(.05,.55),r:min(6,1.2+h*1.5),e:big?.8:kind?.12:.36,cool:true})
  }
  const fract=x=>x-floor(x)
  for(const [x,z,h] of [[-50,10,6.73],[-49,14,3.54],[-49,6,3.91],[5.94,62,2.03],[-7.6,67.4,1.5],[8,38,3.61],[-15,19,3.8]])mushroom(x,z,h,1)
  const spore=dice(812)
  for(let j=0;j<(mobile?64:104);j++){
    const x=spore(-54,54),z=spore(-39,75)
    if(trail(x,z)<2.7||trees.some(t=>hypot(t.x-x,t.z-z)<t.w*1.2))continue
    for(let k=0;k<3;k++)mushroom(x+spore(-.6,.6),z+spore(-.6,.6),spore(.22,.86)*(k?.7:1),j%5===0?2:0,spore(-.12,.12))
  }
  for(let j=0;j<9;j++){
    const p=v(49+sin(2.4*j)*1.35,ground(49,17),17+cos(2.4*j)*1.35),top=p.clone().add(polar(j,.41,spore(1.7,3.22)))
    solid.sweep(0x4f7d52,[p,p.clone().lerp(top,.5).add(polar(j+1,.12)),top],[.07,.05,.045],6)
    for(let k=0;k<3;k++)solid.face(k%2?0x3f6b45:0x5b8a55,p.clone().add(v(0,.2+.4*k,0)),p.clone().add(polar(k*2+j-.3,.45,.62+.4*k)),p.clone().add(polar(k*2+j,.95,.72+.4*k)),p.clone().add(polar(k*2+j+.3,.45,.56+.4*k)))
    for(let k=0;k<8;k++){
      const a=k*tau/8
      lit.sweep(t=>mix(0xd9607c,0xffdca0,t),[top,top.clone().add(polar(a,.383,.186)),top.clone().add(polar(a,.558,.687))],[.026,.18,.013],6)
    }
    lit.orb(0xffeec3,top.clone().add(v(0,.489,0)),.234,.531)
    light(top,2.6,0xff9a5c,.5)
    lamps.push({p:top.clone().add(v(0,.4,0)),r:6,e:.5})
  }
  block(49,17,1.672)
  // Sedge gathers in drifts, thick beside the path and thin under the giants.
  const r=dice(77)
  for(let j=0;j<(mobile?11000:19000);j++){
    const x=r(-62,62),z=r(-54,80),y=ground(x,z),d=trail(x,z)
    const patch=.5+.3*cos(x*.31+z*.17)+.26*sin(x*.21-z*.39)+.12*sin(x*1.3+z*.9)
    if(y<0||d<1.45||hypot(x,z-74)<4.4||patch<r(.12,.72)-(d<3.4?.3:0)+(d>16?.22:0))continue
    const bloom=j%9===0,h=(r(.3,.86)+.42*patch)*(d<2.5?.62:1)
    const c=bloom?mix(0x7f98d0,0xc9b898,sin(.24*x+.12*z)*.5+.5):mix(j%3?0x2b4a34:0x4d4a2e,j%7?0x6d9a5c:0xb09a58,patch*.8+r(-.3,.25))
    const p=v(x,y-.09,z)
    for(let i=0;i<2;i++)(bloom?petals:grass).add(p,h*r(1.15,2.1),h*r(.79,1.17),c,j+i*1.571)
  }
  grass.finish();petals.finish()
  return finishWood
}
