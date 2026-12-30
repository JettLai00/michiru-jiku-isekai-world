import * as T from 'three'
import {random,smooth} from '../route.js'
const {sin,cos,PI,abs,sqrt,pow,exp}=Math
const tau=2*PI
// One half-span is the unit of length. Head points towards -Z.
// Spanwise sections give the leading edge, trailing edge, camber and half thickness.
const sections=[
 [0,-.411,.513,.014,.142],[.1,-.419,.432,.007,.134],[.18,-.408,.378,0,.111],
 [.24,-.339,.344,.004,.087],[.32,-.247,.294,.024,.065],[.45,-.151,.237,.031,.048],
 [.59,-.082,.193,.027,.033],[.73,-.025,.152,.019,.024],[.84,-.012,.119,.034,.016],
 [.92,-.044,.067,.076,.011],[.976,-.115,-.042,.145,.006],[1,-.181,-.18,.218,.0004]
]
function section(x){
  let i=0
  while(i<sections.length-2&&sections[i+1][0]<x)i++
  const a=sections[i],b=sections[i+1],c=sections[Math.max(0,i-1)],d=sections[Math.min(i+2,sections.length-1)]
  const h=b[0]-a[0],t=(x-a[0])/h
  const value=k=>a[k]+(b[k]-a[k])*t*t*(3-2*t)+h*t*(1-t)*((1-t)*(b[k]-c[k])/(b[0]-c[0])-t*(d[k]-a[k])/(d[0]-a[0]))
  return [value(1),value(2),value(3),value(4)]
}
function markings(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=2048
  const c=sheet.getContext('2d'),r=random(90023)
  function stroke(path,ink,w){
    c.lineCap='round';c.strokeStyle=ink;c.lineWidth=w;c.stroke(path)
  }
  function spot(x,z,radius,color){
    c.fillStyle=color;c.beginPath();c.arc(x,z,radius,0,tau);c.fill()
  }
  for(const bottom of [false,true]){
    c.setTransform(1024,0,0,1024,1024,bottom?1500:485)
    const grad=c.createLinearGradient(0,-.425,0,.47)
    const palette=bottom?['#4369b0','#e4faff','#dbedff','#a0ccf2','#344eaa']:['#163487','#0754a0','#122e72','#121753','#05539c']
    palette.forEach((color,i)=>grad.addColorStop(i/4,color))
    c.fillStyle=grad;c.fillRect(-1,-.46,2,.99)
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      const border=new Path2D(),rim=new Path2D()
      for(let j=0;j<=256;j++){
        const x=j/256,[z,b]=section(x)
        border.lineTo(x,z);rim.lineTo(x,b)
      }
      for(const path of [border,rim]){
        stroke(path,'#172354',bottom?.058:.044)
        stroke(path,'#1a96be',.012)
        stroke(path,'#a6feff',.003)
      }
      for(let i=0;i<1300;i++){
        const x=r(),[z,b]=section(x)
        const w=r(),y=z+(b-z)*w
        if(bottom&&Math.min(w,1-w)>.22&&r()<.94)continue
        spot(x,y,.0005+.0035*r()**4,bottom?'#20488995':r()<.3?'#edcd76bf':'#76e5fca6')
      }
      let path=new Path2D()
      path.moveTo(.018,.383)
      path.bezierCurveTo(.042,.204,.018,.04,.119,-.073)
      path.bezierCurveTo(.186,-.158,.171,-.265,.144,-.341)
      const lines=[path]
      path=new Path2D()
      path.moveTo(.134,-.319)
      path.bezierCurveTo(.011,-.038,.311,-.057,.509,.108)
      path.bezierCurveTo(.641,.224,.886,.096,.988,-.124)
      lines.push(path)
      for(let i=0;i<3;i++){
        const p=new Path2D()
        p.moveTo(.025,.29-.087*i)
        p.bezierCurveTo(.061,.174-i*.084,.264+.068*i,.154-i*.044,.273+.081*i,.313-i*.028)
        lines.push(p)
      }
      for(const path of lines){
        stroke(path,bottom?'#267aca55':'#14eaf126',.043)
        stroke(path,'#08e7ff77',.019)
        stroke(path,'#68ffff',.006)
        stroke(path,'#f0ffff',.002)
      }
      const stars=[[.045,-.247],[.079,-.114],[.261,-.13],[.34,-.066],[.397,-.069],[.475,-.038],[.552,.022],[.677,.039],[.79,.024],[.92,-.015]]
      for(const series of [stars,[[.079,.011],[.123,.059],[.218,.043],[.305,.114],[.193,.177],[.218,.043]]]){
        const p=new Path2D()
        for(const [x,z] of series){
          p.lineTo(x,z);const a=.004+r()*.005
          spot(x,z,a*3,'#ffc56933');spot(x,z,a*1.5,'#ffc54c')
          spot(x,z,a,'#fffcee')
        }
        stroke(p,bottom?'#5085c2':'#ffdf8e',.0017)
      }
      if(bottom)for(let j=0;j<5;j++){
        const z=-.251+j*.066,p=new Path2D()
        p.moveTo(.061,z+.056)
        p.quadraticCurveTo(.129,z+.047,.207,z-.031)
        p.quadraticCurveTo(.15,z+.055,.061,z+.056)
        c.fillStyle='#1b326a';c.fill(p);stroke(p,'#416699',.002)
      }
      c.restore()
    }
    // The five stars in the Wind Loom story form a second, larger crown.
    const crown=new Path2D()
    for(const [x,z] of [[-.17,-.162],[-.083,-.217],[0,-.164],[.083,-.217],[.17,-.162]]){
      crown.lineTo(x,z)
      spot(x,z,.033,'#ffc94d44');spot(x,z,.017,'#edb043')
      spot(x,z,.012,'#fffee3')
    }
    stroke(crown,bottom?'#b48355':'#ffffca',.0027)
  }
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}

function surface(n,m,point,flip=false,wrap=false){
  const p=[],uv=[],index=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const [x,y,z,u=0,v=0]=point(i/n,j/m)
    p.push(x,y,z);uv.push(u,v)
    if(i&&j){
      const a=(i-1)*(m+1)+j-1,b=a+m+1
      if(flip)index.push(a,a+1,b,b,a+1,b+1)
      else index.push(a,b,a+1,b,b+1,a+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
  if(wrap){
    const norm=g.attributes.normal
    for(let i=0;i<=n;i++){
      const a=i*(m+1),b=a+m
      const v=new T.Vector3().fromBufferAttribute(norm,a).add(new T.Vector3().fromBufferAttribute(norm,b)).normalize()
      norm.setXYZ(a,...v);norm.setXYZ(b,...v)
    }
  }
  return g
}
function disc(n,m){
  // Give each side its own UV seam at the trailing edge. The duplicate
  // ring has no area and prevents sampling the other half of the atlas.
  const mid=m/2
  const g=surface(n,m+1,(u,w)=>{
    const k=Math.round(w*(m+1)),bottom=k>mid,v=(bottom?k-1:k)/m
    const x=sin((u-.5)*PI),s=abs(x),[front,back,camber,h]=section(s)
    const a=tau*v,f=.5-.5*cos(a)
    const z=front+(back-front)*f
    const thick=h*sin(a)*(1.33-.83*f)
    const y=camber+thick+.019*sin(f*PI*2)*(1-s)
    const uv=(bottom?1500:485)/2048
    return [x,y,z,.5+.5*x,1-uv-.5*z]
  },true,true)
  const norm=g.attributes.normal
  for(let j=0;j<=n;j++){
    const k=j*(m+2)+mid
    const v=new T.Vector3().fromBufferAttribute(norm,k).add(new T.Vector3().fromBufferAttribute(norm,k+1)).normalize()
    norm.setXYZ(k,...v);norm.setXYZ(k+1,...v)
  }
  return g
}
// All decorations are built in bind space, then share the mantle's deformation.
export function createTidewing(high=true,skin=markings()){
  const root=new T.Group()
  const dark=0x131a56,indigo=0x12458a,mint=0x73faff,pearl=0xd1faff
  const paint=new Map()
  function add(g,color,basic=false){
    if(!paint.has(color))paint.set(color,basic?new T.MeshBasicMaterial({color,side:T.DoubleSide}):new T.MeshPhongMaterial({color,emissive:new T.Color(color).multiplyScalar(.16),shininess:23,specular:0x13344c,side:T.DoubleSide}))
    const mesh=new T.Mesh(g,paint.get(color));root.add(mesh);return mesh
  }
  const body=new T.Mesh(disc(high?144:72,high?72:36),new T.MeshPhongMaterial({map:skin,emissiveMap:skin,emissive:0x767a87,specular:0x245379,shininess:21,side:T.DoubleSide}))
  body.name='Pectoral disc';root.add(body)
  const orb=(x,y,z,w,h,d,c,lit=false)=>add(new T.SphereGeometry(1,high?24:12,high?14:8).scale(w,h,d).translate(x,y,z),c,lit)
  // Rounded snout, recessed buccal cavity and turned lip.
  orb(0,.007,-.398,.192,.066,.046,indigo)
  orb(0,-.002,-.411,.182,.056,.0415,0x081237)
  function wire(points,r,c,lit=false){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    add(new T.TubeGeometry(curve,high?32:16,r,6),c,lit)
  }
  wire([[-.176,-.014,-.427],[-.134,-.043,-.432],[0,-.052,-.43],[.134,-.043,-.432],[.176,-.014,-.427]],.007,pearl)
  for(const side of [-1,1]){
    orb(side*.212,.019,-.346,.047,.043,.063,dark)
    orb(side*.244,.024,-.367,.019,.022,.024,0x050e2d)
    orb(side*.255,.024,-.379,.012,.014,.011,0xffbc43,true)
    orb(side*.261,.025,-.386,.007,.01,.005,dark)
    orb(side*.264,.032,-.389,.004,.004,.004,0xfffeef,true)
    // A cephalic lobe rolls inward like a small spiral scoop.
    const lip=(u,v)=>{
      const a=v*3.52-.34,w=.059*(.92+.39*sin(PI*u))*sqrt(1-u**5)
      const x=.204+.048*sin(PI*u)-.077*u**3-w*cos(a)
      return [side*x,-.012-.039*u-w*sin(a),-.31-.196*u+.022*sin(a)]
    }
    add(surface(28,12,(u,v)=>lip(u,.53+.47*v)),indigo)
    add(surface(28,12,(u,v)=>lip(u,.53*v)),pearl)
    wire(Array.from({length:12},(_,k)=>lip(k/11,1)),.004,mint,true)
  }
  const tail=(u,v)=>{
    const a=v*tau,r=.005*sqrt(1-u)+.059*exp(-13*u)
    return [r*cos(a),.004+r*sin(a)*.83+.036*sin(5.9*u),.391+1.244*u]
  }
  add(surface(64,12,tail,false,true),dark)
  wire(Array.from({length:24},(_,i)=>tail(i/23,.25)),.0026,mint,true)
  const ridge=(u,v)=>{
    const z=.158+.259*u+.033*cos(tau*v)*sin(PI*u)
    return [sin(tau*v)*.019*sin(PI*u),.026+(.071+.067*u)*sin(PI*u)**1.1*(.7+.3*cos(tau*v)),z]
  }
  add(surface(32,14,ridge,false,true),indigo)
  return root
}

// Batch the face, fins and tail once per level of detail. Their positions are
// already in the same local coordinates as the disc.
function meshes(high,skin){
  const model=createTidewing(high,skin)
  const pos=[],norm=[],col=[],idx=[]
  for(const part of model.children.slice(1)){
    const g=part.geometry,k=pos.length/3,c=part.material.color
    pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array)
    for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b)
    for(const i of g.index.array)idx.push(k+i)
    g.dispose();part.material.dispose()
  }
  const extras=new T.BufferGeometry()
  for(const [name,a] of Object.entries({position:pos,normal:norm,color:col}))extras.setAttribute(name,new T.Float32BufferAttribute(a,3))
  extras.setIndex(idx)
  const body=model.children[0]
  body.material.dispose()
  for(const g of [body.geometry,extras])g.boundingSphere=new T.Sphere(new T.Vector3(0,0,.4),1.54)
  return [body.geometry,extras]
}

// Integrate tangent rotations from the shoulder to the tip. This bends the
// fin around its root without stretching its span as the wing rises and falls.
const bend=`
  float reach=max(abs(position.x)-.19,0.);
  float across=reach/.81;
  float phase=stroke-1.33*position.z;
  vec2 offset=vec2(0.);
  float angle=0.;
  for(int i=0;i<6;i++){
    float f=(float(i)+.5)/6.;
    float u=across*f;
    angle=1.01*sin(phase-1.68*u)*smoothstep(0.,.93,u)+.17*u*sin(phase*2.-2.3*u);
    offset+=vec2(cos(angle)-1.,sin(angle))*reach/6.;
  }
  angle*=sign(position.x);
  float s=sin(angle),c=cos(angle);
  mat2 roll=mat2(c,s,-s,c);
  float follow=smoothstep(.4,1.62,position.z);
`
function rig(mat,stroke,deep){
  mat.onBeforeCompile=shader=>{
    shader.uniforms.stroke=stroke
    shader.vertexShader='uniform float stroke;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',bend+'\n#include <beginnormal_vertex>\nobjectNormal.xy=roll*objectNormal.xy;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed.xy+=offset*vec2(sign(position.x),1.)+vec2(-s,c-1.)*position.y;
        transformed.y+=.018*sin(phase-.57)*smoothstep(-.43,.36,position.z);
        transformed.x+=follow*(.123*sin(stroke*.63-4.5*position.z)+.054*cos(stroke-6.*position.z));
        transformed.y+=follow*.041*sin(stroke*.64-5.6*position.z);
      `)
    shader.fragmentShader='uniform float stroke;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float glow=smoothstep(.55,.92,max(diffuseColor.g,diffuseColor.r))*(1.-smoothstep(.57,.96,min(diffuseColor.b,diffuseColor.r)));
        outgoingLight+=diffuseColor.rgb*(glow*(.55+.19*sin(stroke))+.17);
        #include <opaque_fragment>
    `)
  }
  return mat
}
export const flights=[
  // Half-span, ellipse center, radii, starting heading, circulation, flight level.
  [43,-54,17,70,78,-.655,.046,0],
  [15,-30,16,114,114,-1.74,.046,4],
  [11,-30,16,115,115,-2.06,.046,14],
  [26,-24,7,125,125,.35,.046,18],
  [19,-22,15,116,116,3.25,.046,17],
  [12,-22,15,111,111,2.85,.046,10],
  [14,-34,24,98,98,1,.046,7],
  [8,-34,24,99,99,1.5,.046,20]
]
export function course(i,time,deep){
  const [r,cx,cz,rx,rz,initial,rate,level]=flights[i],a=initial+time*rate
  const x=cx+rx*cos(a),z=cz+rz*sin(a)
  // Over the higher southern shelf, lift the migration and follow the
  // derivative of that arc so the head leads the body into the ascent.
  const base=deep?50:69,rise=deep?7.5:2.75
  const y=base+level+rise*(1+sin(a))+6*sin(a*2+2.1)+3*cos(3*a+i)
  const yaw=Math.atan2(rx*sin(a),-rz*cos(a))
  const pitch=Math.atan2(12*cos(a*2+2.1)-9*sin(3*a+i)+rise*cos(a),Math.hypot(rx*sin(a),rz*cos(a)))
  const roll=-.21+.19*sin(a*2.0+.37)+.062*cos(time*.43+i)
  return {x,y,z,yaw,pitch,roll,r}
}
// A soft projected silhouette of the mother crosses the trails. A second
// dynamic shadow pass over the full reef would be expensive on mobile.
function penumbra(scene,deep,sun){
  const origin={value:new T.Vector3()},axes={value:new T.Vector3()}
  const light={value:deep?new T.Vector2(.49,.34):new T.Vector2(-sun.x/sun.y,-sun.z/sun.y)}
  const receivers=new Set()
  scene.traverse(o=>{
    if(o.receiveShadow&&o.isMesh&&o.material.isMeshLambertMaterial)receivers.add(o.material)
  })
  for(const m of receivers){
    const before=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-tidewing'
    m.onBeforeCompile=function(s,r){
      before.call(m,s,r)
      Object.assign(s.uniforms,{rayCenter:origin,rayAxes:axes,lightSlope:light})
      s.vertexShader='uniform vec3 rayCenter,rayAxes; uniform vec2 lightSlope; varying vec2 beneath;\n'+s.vertexShader
        .replace('#include <project_vertex>',`
          #include <project_vertex>
          vec4 localPt=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            localPt=instanceMatrix*localPt;
          #endif
          vec3 dRay=(modelMatrix*localPt).xyz-rayCenter;
          beneath=mat2(rayAxes.x,rayAxes.y,-rayAxes.y,rayAxes.x)*(dRay.xz+dRay.y*lightSlope)/43.;
          beneath.x*=rayAxes.z;`)
      s.fragmentShader='varying vec2 beneath;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float span=abs(beneath.x);
        float distanceToWing=abs(beneath.y-.067*span)+.48*span;
        float shade=(1.-smoothstep(.34,.58,distanceToWing))*(1.-smoothstep(.78,1.05,span));
        outgoingLight*=mix(vec3(1.),vec3(.51,.62,.76),shade);
        #include <opaque_fragment>`)
    }
  }
  return (leader,stroke)=>{
    const a=leader.rotation.y
    origin.value.copy(leader.position)
    axes.value.set(cos(a),sin(a),1.09-.09*cos(2*stroke-2.5))
  }
}
export function migration(scene,deep,sun){
  const shadow=penumbra(scene,deep,sun)
  const skin=markings(),adult=meshes(true,skin),small=meshes(false,skin)
  const rays=flights.map(([r],i)=>{
    const stroke={value:0},group=new T.Group()
    const [body,extras]=r>=24?adult:small
    const main=rig(new T.MeshPhongMaterial({
      map:skin,emissiveMap:skin,emissive:deep?0x86859a:0x656578,shininess:30,specular:0x316998
    }),stroke,deep)
    group.add(new T.Mesh(body,main),new T.Mesh(extras,rig(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:28,specular:0x254270}),stroke,deep)))
    group.name='Tidewing '+(i+1);group.scale.setScalar(r);scene.add(group)
    return {group,stroke}
  })
  let start
  return (time,camera,ride)=>{
    start??=time
    const t=time-start
    rays.forEach(({group,stroke},i)=>{
      const {x,y,z,yaw,pitch,roll,r}=course(i,t,deep)
      group.position.set(x,y,z);group.rotation.set(pitch,yaw,roll,'YXZ')
      stroke.value=3.02+i*2.45+t*(.77+.73*(1-r/43))
    })
    const lead=rays[0].group
    shadow(lead,rays[0].stroke.value)
    if(ride){
      const a=lead.rotation.y+.39+.48*sin((time-ride.since)*.075)-ride.turn
      const range=77,elevation=ride.lift+.07*sin(.13*t)
      camera.position.set(
        lead.position.x+Math.sin(a)*range*Math.cos(elevation),
        lead.position.y+range*Math.sin(elevation),
        lead.position.z+Math.cos(a)*range*Math.cos(elevation))
      camera.position.y=Math.min(deep?107:142,camera.position.y)
      camera.lookAt(lead.position)
    }
  }
}

// A single coastal tidewing circles the causeway, climbing over the tracks
// on both crossings. The widely spaced fin beats are the same as its kin.
export function seabird(scene){
  const skin=markings(),stroke={value:0},root=new T.Group()
  const [body,detail]=meshes(true,skin)
  root.add(new T.Mesh(body,rig(new T.MeshPhongMaterial({map:skin,shininess:19,specular:0x326586}),stroke)),
    new T.Mesh(detail,rig(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}),stroke)))
  scene.add(root);root.name='The line runner';root.scale.setScalar(26)
  const altitude=a=>16+2*sin(3*a)+35*(1-smooth(32,67,abs(-25+91*cos(a)+55.2*sin(a))))
  return t=>{
    const a=t*.037+.063
    root.position.set(138*sin(a),altitude(a),-86+91*cos(a))
    const heading=Math.atan2(-138*cos(a),91*sin(a))
    const pitch=Math.atan2((altitude(a+.01)-altitude(a-.01))*50,Math.hypot(138*cos(a),91*sin(a)))
    root.rotation.set(pitch,heading,-.077+.14*sin(.33*t),'YXZ')
    stroke.value=1.04+.69*t
    return root
  }
}

// A juvenile sized for one rider. Share the deformation and markings with
// the migrating family, including the flex along the trailing edge.
export function saddleRay(scene,deep){
  const skin=markings(),[body,extras]=meshes(true,skin)
  const stroke={value:0},root=new T.Group()
  root.add(new T.Mesh(body,rig(new T.MeshPhongMaterial({map:skin,emissiveMap:skin,emissive:0x686885,shininess:38}),stroke,deep)))
  root.add(new T.Mesh(extras,rig(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}),stroke,deep)))
  root.scale.setScalar(4.24);scene.add(root)
  return (x,y,z,t,roll)=>{root.visible=t>=0;stroke.value=t*2.8;root.position.set(x,y,z);root.rotation.z=roll}
}
