import * as T from 'three'
import {noise} from './horizon.js'

// A single distant landmark. All growth is specified in metres from the taproot.
const {sin,cos,PI}=Math, tau=2*PI
const v=(...xyz)=>new T.Vector3(...xyz)
const ray=(a,r,y=0)=>v(cos(a)*r,y,sin(a)*r)
const color=hex=>new T.Color(hex)
const mix=(a,b,t)=>color(a).lerp(color(b),T.MathUtils.clamp(t,0,1))
const curve=points=>new T.CatmullRomCurve3(points)
const step=T.MathUtils.smoothstep
const pocket=()=>typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches||typeof innerWidth==='number'&&innerWidth<740

// The moon harp's note. Night relics set the moment it is plucked, and the
// light runs out along every root and bough from there.
export const pluck={value:-1e3}
export const seat=[-32,0,-212]

// Relief for bark as a repeating height field. Red holds long plates parted
// by furrows, green a soft mottling for moss, blue the round lichen colonies.
let relief
function barkField(){
  if(relief)return relief
  const n=256,data=new Uint8Array(n*n*4)
  let seed=90121
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const cells=(w,h)=>({w,h,at:Array.from({length:w*h},()=>[.1+roll()*.8,.1+roll()*.8,roll()])})
  const plates=cells(9,4),spots=cells(17,13),fine=cells(26,8)
  function near({w,h,at},u,v){
    const x=u*w,y=v*h
    let a=9,b=9,id
    for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++)for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
      const q=at[(i+w*2)%w+w*((j+h*2)%h)],d=Math.hypot(x-i-q[0],(y-j-q[1]))
      if(d<a){b=a;a=d;id=q}else if(d<b)b=d
    }
    return [a,b,id[2]]
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,k=4*(j*n+i)
    const warp=.018*sin(tau*(2*v+u))+.011*sin(tau*(5*v-2*u))+.006*sin(tau*(11*v+3*u))
    const [a,b,lift]=near(plates,u+warp,v+.03*sin(tau*(3*u+v))),[c,d]=near(fine,u+warp*1.6,v+.02*sin(tau*4*u))
    const plate=step(b-a,.0,.34)*(.62+.3*lift),split=step(d-c,.0,.3)
    const mottle=.5+.21*sin(tau*(3*u+2*v)+3*sin(tau*(u-2*v)))+.17*sin(tau*(7*u-5*v)+2*sin(tau*3*v))+.12*(split-.5)
    const [e,,size]=near(spots,u+warp*.6,v+warp)
    data[k]=255*Math.min(1,plate*(.74+.26*split)+.06*lift)
    data[k+1]=255*Math.min(1,Math.max(0,mottle))
    data[k+2]=255*(size>.62?step(.12+(size-.62)*.72-e,-.05,.06):0)
    data[k+3]=255
  }
  relief=new T.DataTexture(data,n,n)
  relief.wrapS=relief.wrapT=T.RepeatWrapping
  relief.magFilter=T.LinearFilter;relief.minFilter=T.LinearMipmapLinearFilter
  relief.generateMipmaps=relief.needsUpdate=true;relief.anisotropy=4
  relief.addEventListener('dispose',()=>{relief=null})
  return relief
}

// Furrowed bark with moss on its shoulders and lichen that gives its own
// light. `scale` is 1 for the colossal tree and small for roots by the trail.
// The mesh needs: color (tint and shelter), uv (tiles) and shape (radius, phase).
export function barkMatter(clock,{giant=true}={}){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.userData.bump=giant?.35:.7
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{treeTime:clock,treePluck:pluck,barkMap:{value:barkField()}})
    s.vertexShader='attribute vec2 shape;varying vec2 bShape,bUv;varying vec3 bPos,bUp;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bShape=shape;bUv=uv${giant?'':'*vec2(1.,.3)'};bPos=position;bUp=normal;`)
    s.fragmentShader='varying vec2 bShape,bUv;varying vec3 bPos,bUp;uniform sampler2D barkMap;uniform float treeTime,treePluck;\n'+`
      // Thin roots are seen from arm's length, so they carry a second, finer grain.
      vec3 barkAt(vec2 p){vec3 t=texture2D(barkMap,p).rgb;${giant?'':'t.r=mix(t.r,texture2D(barkMap,p*vec2(3.,2.6)+.3).r,.45);'}return t;}
`+s.fragmentShader
      .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 bT=barkAt(bUv);
      vec3 bWide=texture2D(barkMap,bUv*vec2(1.,.31)+.37).rgb;
      float bSky=normalize(bUp).y;
      float bGrow=bSky*.62+(bWide.g-.5)*1.25+(bT.g-.5)*.5+${giant?'.3*(1.-smoothstep(12.,44.,bPos.y))':'.46'};
      float bMoss=smoothstep(.22,.56,bGrow)*(.45+.55*smoothstep(.12,.6,bT.r));
      vec3 bWood=mix(vec3(.022,.017,.030),vec3(.300,.222,.286),bT.r*bT.r*.8+.3*bWide.g*bT.r);
      vec3 bGreen=mix(vec3(.018,.058,.040),vec3(.105,.195,.110),bT.g*.55+bT.r*.45);
      diffuseColor.rgb*=mix(bWood,bGreen,bMoss)*${giant?'2.':'2.1'};
      float bColony=smoothstep(.54,.68,bWide.g+.3*(bT.g-.5))*(1.-bMoss*.5);
      float bLichen=bT.b*bColony;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.36,.34),bLichen*.6);`)
      .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      {
        // Difference the height field along the screen axes, so the furrows
        // stay smooth instead of breaking into two-pixel steps.
        vec2 ux=dFdx(bUv),uy=dFdy(bUv);
        float foot=max(length(ux),length(uy))*256.;
        vec3 tx=barkAt(bUv+ux),ty=barkAt(bUv+uy);
        float h=bT.r+.35*bT.b*bColony,hx=tx.r+.35*tx.b*bColony-h,hy=ty.r+.35*ty.b*bColony-h;
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
        float deep=${giant?'.62':'.055'}*(1.-smoothstep(3.,9.,foot))*(1.-.45*bMoss);
        vec3 bent=abs(det)*normal-sign(det)*(hx*r1+hy*r2)*deep;
        if(dot(bent,bent)>0.)normal=normalize(bent);
      }`)
      .replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 bHue=mix(vec3(.10,.95,.86),vec3(.46,.42,1.),smoothstep(.35,.7,texture2D(barkMap,bUv*.23+bShape.y).g));
      float bBreath=.72+.28*sin(treeTime*.8+bUv.y*5.+bShape.y);
      totalEmissiveRadiance+=bHue*bLichen*bBreath*${giant?'.42':'.5'};
      ${giant?`
      // The canopy lights the shoulders of the limbs from above, and the
      // shining shallows light the roots from below.
      vec3 bRaw=diffuseColor.rgb;
      totalEmissiveRadiance+=bRaw*vec3(.62,.95,1.25)*smoothstep(12.,58.,bPos.y)*(.62+.5*bSky);
      totalEmissiveRadiance+=bRaw*vec3(.16,.72,.80)*(1.-smoothstep(4.,34.,bPos.y))*(.62-.4*bSky);
      // Sap glimmers at the bottom of the deepest furrows only.
      float bVein=(1.-smoothstep(.03,.2,bT.r))*smoothstep(.5,.66,bWide.g)*smoothstep(.8,3.,bShape.x);
      float bFlow=pow(.5+.5*sin(bUv.y*4.4-treeTime*.7+bShape.y),4.);
      totalEmissiveRadiance+=bHue*bVein*(.1+.55*bFlow);
      float bWave=length(bPos-vec3(0.,20.,0.))-(treeTime-treePluck)*26.;
      totalEmissiveRadiance+=vec3(.42,.9,1.)*exp(-bWave*bWave*.012)*(.12+1.5*(1.-smoothstep(.05,.4,bT.r)));`:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.20,.34,.40)*(.75+.25*bSky);'}`)
  }
  mat.customProgramCacheKey=()=>giant?'world-bark':'trail-root'
  return mat
}

// Loft bark along a path. The frame is carried from ring to ring, so ridges
// never twist at an elbow. `tall` stretches a root into an upright plank.
export function loft(b,path,{base,tip,rows,sides,twist=0,phase=0,tall=0,knots=.09,tile=9,shade=1,taper=1.07,keep,floor}){
  let u=v(.9,0,.34),along=0,last
  const seams=[],around=Math.max(1,Math.round(tau*(base+tip)*.5/tile))
  for(let i=0;i<=rows;i++){
    const t=i/rows,p=path.getPoint(t),axis=path.getTangent(t)
    const w=u.clone().cross(axis).normalize()
    u=axis.clone().cross(w)
    if(last)along+=p.distanceTo(last)
    last=p
    const swell=1+knots*(sin(t*23+phase*3)*.6+sin(t*41+phase)*.4)
    const r=(tip+(base-tip)*(1-t)**taper)*swell
    const plank=1+tall*(1-step(t,.08,.62))
    for(let j=0;j<=sides;j++){
      const a=tau*j/sides,turn=a+twist*t
      const rib=.105*sin(5*a+phase+3*t)+.075*cos(3*a-2*t+phase)+.045*cos(9*a-1.7*t+phase*2)+.03*sin(14*a+4*t)
      const normal=u.clone().multiplyScalar(cos(turn)).addScaledVector(w,sin(turn))
      const away=normal.clone().multiplyScalar(r*(1+rib))
      if(tall){away.y*=plank;away.x/=Math.sqrt(plank);away.z/=Math.sqrt(plank)}
      const q=p.clone().add(away)
      // Hollows between ribs and the underside of a root stay in shelter.
      const c=color(0xffffff).multiplyScalar(shade*T.MathUtils.clamp(.74+rib*2.1+.2*normal.y,.3,1.25))
      if(floor){const lift=q.y-floor(q.x,q.z);c.multiplyScalar(.45+.55*step(lift,-.1,floor.fade??1))}
      const k=b.vertex(q,c,around*j/sides,along/(tile*1.5),r,phase)
      keep?.(q,normal,t,r)
      if(i&&j)b.quad(k-sides-2,k-1,k,k-sides-1)
      if((i===rows||i===0)&&j>1){if(i)b.index.push(k-j,k,k-1);else b.index.push(k-j,k-1,k)}
      if(j===sides)seams.push([k-j,k])
    }
  }
  b.seams.push(...seams)
}

export function batch(){
  const xyz=[],rgb=[],uv=[],shape=[],index=[],seams=[]
  function vertex(p,c,u=0,w=0,a=0,b=0){
    xyz.push(p.x,p.y,p.z)
    rgb.push(c.r,c.g,c.b)
    uv.push(u,w)
    shape.push(a,b)
    return xyz.length/3-1
  }
  function quad(a,b,c,d){index.push(a,b,c,a,c,d)}
  function add(root,name,mat,pad=0,lit=false){
    const geometry=new T.BufferGeometry()
    for(const [key,arr,n] of [['position',xyz,3],['color',rgb,3],['uv',uv,2],['shape',shape,2]]){
      geometry.setAttribute(key,new T.Float32BufferAttribute(arr,n))
    }
    geometry.setIndex(index)
    if(lit){
      geometry.computeVertexNormals()
      const n=geometry.attributes.normal,a=v(),b=v()
      for(const [i,j] of seams){
        a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize()
        n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(j,a.x,a.y,a.z)
      }
    }
    geometry.computeBoundingSphere()
    geometry.boundingSphere.radius+=pad
    const obj=new T.Mesh(geometry,mat)
    obj.name=name
    root.add(obj)
    return obj
  }
  return {vertex,quad,index,seams,add}
}

// The feathered crown is built from curved sprays of paired almond-shaped
// leaflets. Filtered alpha preserves the fine outer branches at lake distance.
function feather(rand){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const g=canvas.getContext('2d')
  function line(x,y,a,b,w){
    g.lineWidth=w
    g.strokeStyle='#8d7bb9'
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
  }
  line(128,256,128,30,3)
  for(let k=0;k<14;k++){
    const sign=k%2?1:-1, y=253-14*k
    const dx=rand(74,108)*sign*(1-.68*(k/14)**2),dy=rand(-55,-25)
    line(128,y,128+dx,y+dy,1.7)
    for(let j=0;j<13;j++){
      const t=(j+1)/13
      g.save()
      g.translate(128+dx*t,y+dy*t)
      g.rotate(sign*((j%2?.1:1.74)+rand(-.46,.46)))
      g.scale(rand(.48,1.3),rand(.45,1.24))
      const n=Math.round(rand(133,255))
      g.fillStyle='rgb('+n+','+n+',255)'
      g.beginPath()
      g.moveTo(0,0)
      g.quadraticCurveTo(15,-14,2,-32)
      g.quadraticCurveTo(-14,-10,0,0)
      g.fill()
      g.restore()
    }
  }
  const t=new T.CanvasTexture(canvas)
  t.premultiplyAlpha=true
  return t
}

export function buildWorldTree(scene,clock){
  const tree=new T.Group()
  tree.position.set(...seat)
  const small=pocket()
  tree.name='World Tree'
  scene.add(tree)
  let seed=174022
  const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const wood=batch(),foliage=batch(),stone=batch(),light=batch(),veil=batch()

  // Small soft glows and rising spores face the observer in both the normal
  // view and the lake capture. Each carries a world radius, not a pixel size.
  function shine(p,hue,r,strength,rise=0){
    const tint=color(hue).multiplyScalar(strength)
    const phase=rand(0,tau)
    const k=light.vertex(p,tint,-r,-r,phase,rise)
    light.vertex(p,tint,r,-r,phase,rise)
    light.vertex(p,tint,r,r,phase,rise)
    light.vertex(p,tint,-r,r,phase,rise)
    light.quad(k,k+1,k+2,k+3)
  }

  // A causeway of basalt columns carries the roots. Each column cools to a
  // six-sided top at its own height, and only the faces that show are built.
  const cell=small?2.9:2.25,wide=cell*Math.sqrt(3)
  const shelf=(x,z)=>{
    const q=Math.hypot(x/57,z/43)+.13*(noise(x*.06+7,z*.06+3)-.5)+.05*(noise(x*.21,z*.21)-.5)
    if(q>1.06)return -6
    const rise=12.4*(1-step(q,.12,.98))**.8-1.3+3.6*(noise(x*.11+31,z*.11+9)-.5)
    return q>.93&&noise(x*.9,z*.9)<.45?-6:rise
  }
  const column=(i,j)=>{
    const x=(i+(j&1)*.5)*wide,z=j*cell*1.5,h=shelf(x,z)
    return {x,z,h:h<-5?h:Math.max(-.7,h+1.5*(noise(i*7.3,j*3.1)-.5))}
  }
  const top=(x,z)=>{const j=Math.round(z/(cell*1.5));return column(Math.round(x/wide-(j&1)*.5),j).h}
  const slate=[0x3a4760,0x515d7c,0x646084]
  for(let j=-20;j<=20;j++)for(let i=-19;i<=19;i++){
    const {x,z,h}=column(i,j)
    if(h<-5)continue
    const tone=color(slate[Math.floor(noise(i*5.1,j*9.7)*2.99)]).multiplyScalar(.9+.55*noise(i*3.3,j*2.7))
    const green=step(noise(x*.08+50,z*.08)+.25*noise(i*2.2,j*4.1),.5,.78)*step(h,1.5,5)
    const face=color(0x3f7a58).lerp(tone,1-green*.85).multiplyScalar(1.18)
    const corner=(k,r,y)=>v(x+sin(k*tau/6)*r,y,z+cos(k*tau/6)*r)
    const near=[[1,0],[j&1?1:0,-1],[j&1?0:-1,-1],[-1,0],[j&1?0:-1,1],[j&1?1:0,1]]
    // Angles run from +z towards +x, so side k spans corner k to k+1.
    const order=[5,0,1,2,3,4]
    const rim=small?1:.86,lip=small?0:.24
    const mid=stone.vertex(v(x,h+.05,z),face)
    const ring=Array.from({length:6},(_,k)=>stone.vertex(corner(k,cell*rim,h),face))
    for(let k=0;k<6;k++)stone.index.push(mid,ring[k],ring[(k+1)%6])
    for(let k=0;k<6;k++){
      const [a,b]=near[order[k]],low=Math.max(-3.2,column(i+a,j+b).h-.3)
      if(!small){
        const worn=face.clone().lerp(tone,.5).multiplyScalar(1.3)
        const e=stone.vertex(corner(k,cell*rim,h),worn);stone.vertex(corner(k,cell,h-lip),worn);stone.vertex(corner(k+1,cell,h-lip),worn);stone.vertex(corner(k+1,cell*rim,h),worn)
        stone.quad(e,e+1,e+2,e+3)
      }
      if(low>=h-lip)continue
      // Wet stone darkens toward the tide line.
      const wet=y=>tone.clone().multiplyScalar(.34+.66*step(y,.1,2.6))
      const s0=stone.vertex(corner(k,cell,h-lip),wet(h));stone.vertex(corner(k,cell,low),wet(low));stone.vertex(corner(k+1,cell,low),wet(low));stone.vertex(corner(k+1,cell,h-lip),wet(h))
      stone.quad(s0,s0+1,s0+2,s0+3)
    }
  }
  top.fade=1.6

  const fewer=n=>small?Math.max(5,Math.round(n*.62)):n
  function bough(path,base,tip,rows,n,twist=0,more){
    loft(wood,path,{base,tip,rows:fewer(rows),sides:fewer(n),twist,phase:rand(0,tau),...more})
  }
  const spine=curve([v(-4,0,-2),v(0,14,0),v(5,26,1),v(3,35,-1),v(-5,48,0),v(-3,64,1),v(6,74,-3),v(-1,92,1)])
  const skin=[],note=(q,n,t,r)=>{if(q.y>14&&q.y<50&&r>1.6&&Math.abs(n.y)<.55)skin.push([q,n.clone(),r])}
  bough(spine,13.5,.6,76,60,3.8,{knots:.03,floor:top,keep:note})
  // Strands that fused with the trunk long ago still wind up its flanks.
  for(let i=0;i<7;i++){
    const p=[]
    for(let j=0;j<=12;j++){
      const t=j/12
      p.push(spine.getPoint(.024+t*.86).add(ray(i*tau/7+5*t+.2*sin(i*4+t*7),11.6*(1-t)+1.4)))
    }
    bough(curve(p),rand(3,5.6),.7,46,18,3.1,{floor:top,keep:note})
  }
  // Buttress roots leave the trunk as tall planks, settle on the columns and
  // follow their steps down into the water.
  const rest=(a,d,up)=>{const q=ray(a,d);q.z*=.76;q.y=Math.max(-1.4,top(q.x,q.z),top(q.x*.95,q.z*.95)-1)+up;return q}
  for(let i=0;i<15;i++){
    const a=i*tau/15+rand(-.13,.13),bend=rand(-.2,.2),far=rand(50,62),thick=rand(2.7,4.4)
    const path=curve([spine.getPoint(rand(.17,.27)).add(ray(a,2)),ray(a,11.5,rand(18,24)),ray(a+.04,18,rand(12.5,15.5)),
      rest(a+bend*.4,27,1.5),rest(a+bend,38,.8),rest(a+bend*.5,far*.88,.5),ray(a+bend*.8,far+4,-3.4).multiply(v(1,1,.8))])
    bough(path,thick,.55,44,17,.9,{tall:1.15,floor:top,taper:1.25,keep:note})
    // Each root forks, and the finer branch looks for its own crack.
    const g=path.getPoint(.36),side=i%2?1:-1
    bough(curve([g,path.getPoint(.47),rest(a+bend+side*.16,37,.7),rest(a+bend+side*.3,46,.4),ray(a+bend+side*.36,58,-3).multiply(v(1,1,.8))]),thick*.5,.3,22,9,0,{floor:top})
  }
  // A few prop roots stride clear of the rock, as they do on a banyan.
  for(let i=0;i<7;i++){
    const a=i*2.4+.5,d=rand(50,68)
    const base=spine.getPoint(rand(.29,.42))
    const q=ray(a,d,-4)
    q.z*=.75
    bough(curve([base,ray(a+.4,12,rand(21,27)),ray(a+.24,24,rand(15,21)),ray(a+.06,d*.72,rand(8,12)),q]),rand(2.6,4.4),.5,34,13,-2.76)
    if(i%2===0)shine(ray(a+.24,24,16),0x3dfffc,14,.11)
  }

  // Bracket fungi, each a shelf with a pale growing lip and lit pores below.
  for(let i=0;i<(small?26:52);i++){
    const [q,n,r]=skin[Math.floor(rand()*skin.length)]
    if(n.z<-.3||q.x*n.x+q.z*n.z<0)continue
    const out=v(n.x,0,n.z).normalize(),side=v(-out.z,0,out.x),size=rand(1.1,2.9)*(.8+r*.04),heart=q.clone().addScaledVector(out,-.35*size)
    const hue=color(rand()<.6?0x3ff2e2:0xb795ff)
    for(let tier=0;tier<2;tier++){
      const m=heart.clone().addScaledVector(side,(tier?.7:0)*size).add(v(0,-tier*size*.62,0)),s0=size*(tier?.62:1),segs=small?7:11
      const at=(k,u,y)=>{const a=(k/segs-.5)*PI*1.05;return m.clone().addScaledVector(out,cos(a)*s0*u*(1+.07*sin(k*2.3+i))).addScaledVector(side,sin(a)*s0*u*1.15).add(v(0,y*s0,0))}
      const bands=[[.05,.26,0x35203f,.9],[.62,.19,0x5b3a63,1],[.9,.07,0xa88cae,1],[1,.0,0xffffff,0],[.88,-.05,0xffffff,0],[.05,-.2,0x1a3a4a,.9]]
      bands.forEach(([u,y,c,own],row)=>{
        const tint=color(c).multiplyScalar(own?.55:0).add(hue.clone().multiplyScalar(own?.03:row===3?.62:.95))
        for(let k=0;k<=segs;k++){
          const id=veil.vertex(at(k,u,y),tint,0,0)
          if(row&&k)veil.quad(id-segs-2,id-1,id,id-segs-1)
        }
      })
    }
    if(i%3===0)shine(heart.clone().addScaledVector(out,size*1.3),i%2?0x3ff2e2:0xb795ff,size*2.6,.16)
  }

  // Tapered flowering racemes hang from the lower tips of the canopy.
  function curtain(p,len,hue){
    const offset=rand(0,tau)
    const width=rand(.32,1.13)
    const knots=small?6:12
    for(let j=0;j<=knots;j++){
      const f=j/knots,t=f*len
      const stem=p.clone().add(v(.022*t*sin(t*.35+offset),-t,.055*t*cos(offset)))
      const w=width*(1-.98*f)*rand(.21,.62)
      const c=color(hue).multiplyScalar(rand(.61,1.6))
      const k=veil.vertex(stem.clone().add(v(-w,0,0)),c,t/len,offset)
      veil.vertex(stem.clone().add(v(w,0,0)),c,t/len,offset)
      if(j)veil.quad(k-2,k-1,k+1,k)
      if(j===knots-1&&rand()<.34)shine(stem,hue,2.8,.52)
    }
    // The ends of each raceme break up into lighter pendant blossoms.
    for(let j=0;j<knots;j++){
      const f=(j+1)/(knots+1),t=f*len
      const stem=p.clone().add(v(.022*t*sin(t*.35+offset),-t,.055*t*cos(offset)))
      const drop=ray(j*2.4+offset,width*(1-.66*f),-len*.061)
      const side=ray(j*2.4+offset+PI/2,width*.28)
      const c=color(hue).multiplyScalar(.63+.15*cos(offset+j))
      const k=veil.vertex(stem,c,f,offset)
      const mid=stem.clone().addScaledVector(drop,.55)
      veil.vertex(mid.clone().add(side),c,f+.03,offset)
      veil.vertex(stem.clone().add(drop),c.clone().multiplyScalar(2.72),f+.061,offset)
      veil.vertex(mid.clone().sub(side),c,f+.03,offset)
      veil.quad(k,k+1,k+2,k+3)
    }
  }
  function cluster(p,r,a,rose){
    const low=rose?0x43237c:0x0d3a78
    const mid=rose?0xcf5fe6:0x17bfcb
    const high=rose?0xffddf4:0xcafffb
    const tint=rand(.7,1.18)
    const sprays=small?25:39
    for(let i=0;i<sprays;i++){
      const b=a+2.4*i
      const tilt=rand(-.83,1.24)
      const len=r*rand(.57,1.15)*(small?1.13:1)
      const axis=ray(b,len*cos(tilt),len*.78*sin(tilt))
      const side=ray(b+PI/2,len*rand(.33,.67),rand(-.34,.34)*len)
      const shade=rand(-.24,.22)+.52*sin(tilt)+.12*sin(b)
      for(let j=0;j<=2;j++){
        const t=.5*j
        const pos=p.clone().addScaledVector(axis,t)
        if(j===1)pos.y+=len*.15
        const sun=(shade+.83*t)
        const c=mix(low,mid,sun).lerp(color(high),T.MathUtils.smoothstep(sun,.86,1.58)).multiplyScalar(tint)
        const k=foliage.vertex(pos.clone().sub(side),c,0,t)
        foliage.vertex(pos.clone().add(side),c,1,t)
        if(j)foliage.quad(k-2,k-1,k+1,k)
      }
    }
    shine(p.clone().add(v(0,r*.32,r*.57)),mid,r*1.69,.10)
    for(let i=0;i<6;i++){
      const q=p.clone().add(ray(rand(0,tau),r*rand(.3,1.32),r*rand(-.96,.31)))
      shine(q,high,rand(.47,1.06),1.15,rand(3,12))
    }
    if(rand()<.55){
      const len=rand(8,26)
      for(let i=0;i<4;i++)curtain(p.clone().add(ray(i*2.4,rand(.6,4))),len*rand(.45,1.1),mix(mid,high,rand(.08,.48)))
    }
  }

  // Primary limbs are composed from the approach. Uneven arches leave clear
  // windows of sky between the lower vault and the high flowering branches.
  const limbs=[
    [.32,-77,61,  3], [.39, 78,60,  8], [.45,-49,64,-39],
    [.49, 48,67,-43], [.53, 34,71, 35], [.54,-36,72, 29],
    [.57,-55,83, -6], [.64, 49,83,  7], [.69, -9,82,-39],
    [.70, 17,86,-19], [.76,-27,95,  6], [.78, -5,82, 23],
    [.83, 27,94,  3], [.87,  1,98, -8]
  ]
  for(const [f,x,y,z] of limbs){
    const base=spine.getPoint(f),tip=v(x,y,z)
    const angle=Math.atan2(z-base.z,x-base.x)
    const points=[base]
    for(let i=1;i<=4;i++){
      const t=i/5,p=base.clone().lerp(tip,t)
      p.add(ray(angle+PI/2,rand(-3,3),[2,-1,-5,-4][i-1]))
      points.push(p)
    }
    points.push(tip)
    const limb=curve(points)
    bough(limb,6.8*(1-f)+1.25,.41,22,12,2)
    for(let j=0;j<4;j++){
      const anchor=limb.getPoint((f<.5?.51:.36)+j*(f<.5?.15:.18))
      const a=angle+(j%2?1:-1)*rand(.56,1.11)
      const bud=anchor.clone().add(ray(a,rand(9,17),rand(5,13)))
      bud.y=Math.min(100,bud.y)
      const mid=anchor.clone().lerp(bud,.53).add(ray(a+PI/2,2,-2))
      bough(curve([anchor,mid,bud]),1.76-.25*j,.24,10,7,1)
      const rose=bud.y+rand(-9,10)>76
      for(let k=-1;k<=1;k++){
        const dir=a+1.99*k
        const start=k<0?mid:bud
        const end=start.clone().add(ray(dir,rand(3.7,8.4),rand(.52,5.1)))
        const elbow=start.clone().lerp(end,.52).add(ray(dir+.71,1,-1))
        bough(curve([start,elbow,end]),.66,.11,5,5)
        cluster(end,rand(7,12.5),dir,rose)
      }
    }
  }

  function material(draw,vertex='',fragment='',extra={}){
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,...extra})
    mat.onBeforeCompile=shader=>{
      shader.uniforms.treeTime=clock;shader.uniforms.treePluck=pluck
      shader.vertexShader='attribute vec2 shape; varying vec3 spot; varying vec2 detail; varying vec2 coords; uniform float treeTime,treePluck;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          detail=shape; coords=uv; spot=position;
          ${vertex}`)
      shader.fragmentShader='varying vec3 spot; varying vec2 detail; varying vec2 coords; uniform float treeTime,treePluck;\n'+
        shader.fragmentShader.replace('#include <opaque_fragment>',fragment+'\n#include <opaque_fragment>')
    }
    mat.customProgramCacheKey=()=>draw
    return mat
  }
  const rock=new T.MeshLambertMaterial({vertexColors:true})
  rock.onBeforeCompile=s=>{
    s.uniforms.treeTime=clock
    s.vertexShader='varying vec3 bPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbPos=position;')
    s.fragmentShader='varying vec3 bPos;uniform float treeTime;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      // Glowing plankton breaks against the lowest steps.
      float lap=.45+.3*sin(treeTime*.9+bPos.x*.23+bPos.z*.31)+.2*sin(bPos.x*1.7-bPos.z*1.1);
      totalEmissiveRadiance+=vec3(.03,.42,.42)*exp(-max(0.,bPos.y-lap)*3.4)*(.12+.4*smoothstep(.2,.9,sin(bPos.x*.19+2.*sin(bPos.z*.13))))+diffuseColor.rgb*vec3(.10,.46,.55)*.4;`)
  }
  rock.customProgramCacheKey=()=>'causeway'
  // Hard edges between columns come from separate corners, not from flat shading.
  stone.add(tree,'Basalt causeway',rock,0,true)
  wood.add(tree,'Heartwood',barkMatter(clock),0,true)
  foliage.add(tree,'Prismatic sprays',material('world-spray',`
    transformed.y+=.24*uv.y*sin(treeTime*1.22+position.x*.33-position.z*.32);
  `,`
    outgoingLight/=diffuseColor.a;
    float wave=length(spot-vec3(0.,20.,0.))-(treeTime-treePluck)*26.;
    outgoingLight*=1.+1.5*exp(-wave*wave*.008);
  `,{map:feather(rand),alphaTest:.32}),.3)
  veil.add(tree,'Flowering curtains',material('world-veil',`
    transformed.x+=uv.x*uv.x*.95*sin(treeTime*1.15+uv.y*.32+position.x*.12);
  `,`
    outgoingLight*=.82+.18*sin(treeTime*1.45+coords.x*8.+coords.y);
  `),1.1)
  light.add(tree,'Fireflies and aureoles',material('world-aura',`
    float age=fract((treeTime*.16+shape.x)*.62);
    transformed.y+=shape.y*age;
    transformed.x+=min(1.,shape.y)*sin(position.z+age*4.);
    transformed+=vec3(uv,0.)*mat3(viewMatrix);
    detail.x=shape.y>0.?smoothstep(.0,.2,age)*(1.-smoothstep(.65,1.,age)):1.;
    coords=sign(uv);
  `,`
    float d=dot(coords,coords);
    diffuseColor.a=detail.x*pow(max(1.-d,0.),3.);
    #ifdef TONE_MAPPING
      // Performance mode adds light after the film curve, where it counts double.
      diffuseColor.a*=.42;
    #endif
  `,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}),31)
}
