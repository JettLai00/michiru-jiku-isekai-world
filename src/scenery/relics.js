import * as T from 'three'
import {ring,swell,turn,since} from '../touch/answer.js'

const {sin,cos,PI}=Math, tau=2*PI
const gold=0xe2a241, rim=0xffdb77, bronze=0x955428, slate=0x303952, ink=0x123a65, jade=0x46e7e6, ivory=0xffedbc
const stones=[0xc4b8a0,0xe2d3ba,0xccc7bc,0xddd0b5,0xd3cbb1,0xb6b2a7]
const point=(r,a,z=0)=>[r*cos(a),r*sin(a),z]
const vector=a=>new T.Vector3(...a)
const regular=(n,r,start=0)=>Array.from({length:n},(_,i)=>point(r,tau*i/n+start))

export function ornament(width,height,inner=.28,arms=4){
  return Array.from({length:arms*2},(_,i)=>{
    const a=i*PI/arms,r=i%2?inner:1
    return [r*width*cos(a),r*height*sin(a)]
  })
}

// Keep each moving assembly in its own local coordinates. Static details
// at a site share indexed batches, with sharp and rolled edges kept intact.
export function workshop(parent,materials,casts=true){
  const parts=new Map()
  function add(type,color,g,x=0,y=0,z=0,rz=0,ry=0,rx=0){
    if(!parts.has(type)) parts.set(type,{p:[],n:[],c:[],idx:[]})
    const {p,n,c,idx}=parts.get(type),start=p.length/3
    if(rx) g.rotateX(rx)
    if(rz) g.rotateZ(rz)
    if(ry) g.rotateY(ry)
    const tint=new T.Color(color)
    const pos=g.attributes.position,norm=g.attributes.normal
    for(let i=0;i<pos.count;i++){
      p.push(x+pos.getX(i),y+pos.getY(i),z+pos.getZ(i))
      n.push(norm.getX(i),norm.getY(i),norm.getZ(i))
      c.push(tint.r,tint.g,tint.b)
    }
    if(g.index)for(const i of g.index.array)idx.push(i+start)
    else for(let i=0;i<pos.count;i++)idx.push(i+start)
  }
  function finish(){
    for(const [type,{p,n,c,idx}] of parts){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
      g.setAttribute('color',new T.Float32BufferAttribute(c,3))
      g.setIndex(idx)
      const mesh=new T.Mesh(g,materials[type])
      mesh.castShadow=casts && type!=='light'
      mesh.receiveShadow=type!=='light'
      parent.add(mesh)
    }
    parts.clear()
  }
  const box=(t,c,w,h,d,...at)=>add(t,c,new T.BoxGeometry(w,h,d),...at)
  function plaque(t,c,outline,d,b,...at){
    const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
    const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:b>0,bevelSegments:1,bevelThickness:b,bevelSize:b})
    add(t,c,g.translate(0,0,-d/2),...at)
  }
  function wire(t,c,points,r,sides=6,segments=points.length*3){
    const curve=new T.CatmullRomCurve3(points.map(vector))
    add(t,c,new T.TubeGeometry(curve,segments,r,sides))
  }
  function rod(t,c,a,b,r,top=r,n=12){
    const start=vector(a),end=vector(b),dir=end.clone().sub(start)
    const g=new T.CylinderGeometry(top,r,dir.length(),n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
    add(t,c,g,...start.lerp(end,.5).toArray())
  }
  const gem=(t,c,w,h,d,...at)=>add(t,c,new T.OctahedronGeometry(1).scale(w,h,d),...at)
  const ring=(t,c,r,b,...at)=>add(t,c,new T.TorusGeometry(r,b,7,Math.max(26,Math.ceil(Math.sqrt(r)*65))),...at)
  const turn=(t,c,p,...at)=>add(t,c,new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),48),...at)
  return {add,finish,box,plaque,wire,rod,gem,ring,turn}
}

export function lightMap(){
  const n=64,data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/n*2-1,y=(Math.floor(i/n)+.5)/n*2-1
    data.set([255,255,255,255*Math.pow(Math.max(0,1-Math.hypot(x,y)),2.6)],i*4)
  }
  const texture=new T.DataTexture(data,n,n)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

export function glow({map,root,animate},x,y,z,r,c,speed=2){
  const orb=new T.Sprite(new T.SpriteMaterial({map,color:c,blending:T.AdditiveBlending,depthWrite:false}))
  orb.position.set(x,y,z)
  orb.scale.setScalar(r)
  root.add(orb)
  // Touched, every glow swells once.
  animate((t,lit,age)=>{const s=swell(age,.2,.4,1.8);orb.material.opacity=.55+.28*lit+.13*sin(t*speed+y)+.5*s;orb.scale.setScalar(r*(1+.55*s))})
}

// A cloth with an embroidered border and the painters' star woven into
// the same mesh. Keep the entire top seam attached to its crossbar.
export function pennant({root,animate},x,y,z,w,h,field){
  const cols=28,rows=36
  const cloth=new T.PlaneGeometry(w,h,cols,rows)
  const pos=cloth.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)/w,v=.5-pos.getY(i)/h
    pos.setY(i,-v*h*(1-Math.abs(u)*.51))
  }
  // Woven star, chevrons and worked gold edges, sampled with mipmaps at
  // distance. Undo the hanging hem's taper to keep the medallion round.
  const data=new Uint8Array(192*384*4)
  for(let iy=0;iy<384;iy++)for(let ix=0;ix<192;ix++){
    const a=Math.abs((ix+.5)/192-.5),v=1-(iy+.5)/384
    const dy=(v*(1-a*.51)-.346)*h/w,r=Math.hypot(a,dy)
    const star=a+.61*Math.abs(dy)+a*Math.abs(dy)*12<.223
    const edge=Math.abs(.467-a)<.019||Math.abs(.42-a)<.006||Math.abs(v-.938)<.007
    const braid=v<.04||v>.965||Math.abs(v-.89+.13*a)<.01
    const arms=Math.abs(dy-.168+.43*a)<.016&&a<.322&&a>.085
    const thread=star||edge||braid||arms||Math.abs(r-.227)<.008||Math.abs(r-.25)<.004?rim:field
    const tone=.947+.049*sin(v*143)+.029*cos(ix*3.21)
    const at=(ix+iy*192)*4
    data[at]=Math.min(255,(thread>>16)*tone)
    data[at+1]=((thread>>8)&255)*tone
    data[at+2]=(thread&255)*tone
    data[at+3]=255
  }
  const map=new T.DataTexture(data,192,384)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  const flag=new T.Mesh(cloth,new T.MeshPhongMaterial({map,side:T.DoubleSide,specular:0x272130,shininess:10}))
  flag.position.set(x,y,z)
  root.add(flag)
  cloth.boundingSphere=new T.Sphere(new T.Vector3(0,-h*.5,0),h+w)
  const rest=pos.array.slice(),normal=cloth.attributes.normal
  pos.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  animate((t,lit,age)=>{
    const gust=1+1.7*swell(age,.25,.6,2)
    for(let i=0;i<pos.count;i++){
      const px=rest[3*i],py=rest[3*i+1],v=-py/h
      const a=px*8+v*4-t*2.6+x,b=px*19+v*6-t*3.1
      const sway=sin(a),fold=(.17+.092*sway+.051*sin(b))*gust
      pos.setXYZ(i,px+.09*v*sin(t*1.47+v*2),py+.03*v*sway,v*fold)
      const dx=v*(.736*cos(a)+.969*cos(b))
      const dy=-(fold+v*(.368*cos(a)+.306*cos(b)))/h
      normal.setXYZ(i,-dx,-dy,1)
    }
    pos.needsUpdate=true
    normal.needsUpdate=true
  })
}

// Bounded motes rising from the actual source. Their age envelope goes to
// zero before positions wrap and the discovery state eases in on one clock.
export function motes({root,animate,clock},x,y,z,r,h,tint,hot=false){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  g.instanceCount=hot?26:48
  g.boundingSphere=new T.Sphere(new T.Vector3(0,h/2,0),h+r+.4)
  const intensity={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{clock,intensity,r:{value:r},h:{value:h},speed:{value:hot?.55:.107},tint:{value:new T.Color(tint)}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float clock,intensity,r,h,speed;
      varying vec2 q;
      varying float brightness;
      void main(){
        float i=float(gl_InstanceID);
        float age=fract(i*.6391+clock*speed*(.8+.7*fract(i*.33341)));
        float a=i*2.396+age*2.2;
        float rad=r*(.26+.75*fract(i*.27))*(1.+.23*sin(4.*age+i));
        vec3 source=vec3(cos(a)*rad,h*age,sin(a)*rad);
        vec4 mv=modelViewMatrix*vec4(source,1.);
        q=position.xy;
        brightness=sin(age*3.14159265)*(.79+.21*sin(i+clock*3.));
        mv.xy+=q*brightness*(.049+.03*intensity)*vec2(.81,1.4);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      varying vec2 q;
      varying float brightness;
      void main(){
        vec2 p=abs(q);
        float flare=exp(-80.*p.x*p.y-4.*dot(p,p));
        gl_FragColor=vec4(tint,brightness*(flare+.3*exp(-5.*dot(p,p))));
      }`
  })
  const stars=new T.Mesh(g,mat)
  stars.position.set(x,y,z)
  root.add(stars)
  animate((t,lit,age)=>{intensity.value=lit+2.4*swell(age,.3,.8,2.4)})
}

function ivy({k,random},x,y,z,length){
  const nodes=[[x,y-.19,z*.57]]
  for(let i=0;i<=7;i++)nodes.push([x+.09*sin(i+x*6),y-length*i/7,z+.04*cos(i*1.7)])
  k.wire('stone',0x506432,nodes,.015,5)
  const vine=new T.CatmullRomCurve3(nodes.map(vector))
  for(let i=0;i<length*14;i++){
    const u=i/(length*14),pt=vine.getPoint(u),side=i%2?1:-1
    const s=(.145+random()*.12)*(1-.59*u),swing=.5+random()*.9
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([
      0,0,0,-.58,-.27,.14,0,-.45,.32,.57,-.27,.1,-.43,-.77,.15,.36,-.77,.12,0,-1.25,.25
    ],3))
    g.setIndex([0,1,2,0,2,3,1,4,2,2,4,6,2,6,5,2,5,3])
    g.computeVertexNormals()
    k.add('leaf',[0x829632,0x5c8626,0x397140,0x94ad38][i%4],g.scale(s,s,s),pt.x,pt.y,pt.z,side*swing,random()-.5)
  }
}

function arch(ctx){
  const {k,obstacle,random}=ctx
  for(const side of [-1,1]){
    const x=2*side
    obstacle(x,0,.79)
    // The shaft alternates wider corner courses and inset bands.
    k.box('stone',0x837c70,1.34,.29,1.28,x,.045,0)
    k.box('stone',stones[4],1.24,.17,1.19,x,.264,0)
    k.box('stone',stones[5],1.04,.22,1.03,x,.445,0)
    k.box('stone',0x827967,.841,2.398,.847,x,1.736,0)
    for(let i=0;i<6;i++)k.box('stone',stones[i],.894+random()*.026,.393,.895+random()*.037,x,.75+i*.4,0)
    for(const s of [-1,1]){
      k.rod('stone',stones[2],[x+s*.39,.52,0],[x+s*.39,2.96,0],.137,.117,16)
      for(const face of [-1,1]){
        k.box('metal',bronze,.042,2.39,.048,x+s*.318,1.75,face*.467)
        k.gem('metal',gold,.074,.33,.052,x+s*.318,1.28,face*.49)
      }
    }
    for(const [width,y,h,col] of [[1.04,2.96,.112,stones[0]],[1.085,3.047,.07,gold],[1.22,3.18,.2,stones[1]]]){
      k.box(col===gold?'metal':'stone',col,width,h,width,x,y,0)
    }
    k.rod('metal',bronze,[x-.585,3.03,.649],[x+.585,3.03,.649],.034)
    for(const sign of [-1,1]){
      k.rod('metal',gold,[x+sign*.46,3.03,.47],[x+sign*.46,3.03,.66],.033)
      k.gem('metal',rim,.128,.059,.055,x+sign*.585,3.03,.649)
    }
    pennant(ctx,x,3.03,.68,.82,side===1?2.29:1.99,0x154f9c)
    k.plaque('metal',bronze,ornament(.275,.617),.038,.012,x,1.72,-.475)
    k.gem('light',jade,.079,.19,.041,x,1.72,-.513)
    // Wind piles grit and low plants against the outside of the plinth.
    for(let i=0;i<30;i++){
      const a=i*2.397,az=.708+.142*cos(i*1.89)
      const px=x+side*(.298+sin(a)*.632),pz=az*Math.sign(cos(a))
      const r=.036+.079*Math.abs(cos(i*2.173))
      k.add('stone',stones[i%6],new T.DodecahedronGeometry(r).scale(1.11,.59,1),px,.012,pz,0,a)
      for(let j=0;j<4;j++){
        const w=.29+j*.083
        k.gem('leaf',j%2?0x72922d:0x96a741,.041,w*.291,.012,px+.058*sin(j*1.773),.079,pz+.058*cos(j*1.773),.146+.168*j,i+j*1.82)
      }
    }
  }
  const n=19
  for(let i=0;i<n;i++){
    const key=i===9,a=(i+.5)*PI/n
    const inner=key?1.39:1.556,outer=key?2.81:2.53+random()*.095
    const gap=(PI/n-.005)/2
    const corners=[point(inner,-gap),point(outer,-gap),point(outer,gap),point(inner,gap)]
    const d=key?1.215:.944+random()*.061
    k.plaque('stone',stones[(i*5)%6],corners,d,.003,0,3.28,0,a)
    for(const face of [-1,1]){
      k.gem('metal',gold,.198,.074,.051,2.26*cos(a),3.28+2.26*sin(a),face*d*.5,a)
    }
  }
  for(const face of [-1,1]){
    const arc=Array.from({length:33},(_,i)=>[1.665*cos(PI*i/32),3.28+1.665*sin(PI*i/32),.495*face])
    k.wire('metal',gold,arc,.048,9,66)
    k.plaque('metal',ink,regular(12,.432,PI/12),.091,.016,0,5.27,.642*face)
    k.ring('metal',rim,.378,.035,0,5.27,.704*face)
    // The star in the keystone turns once when somebody follows the marks below it.
    const star=new T.Group(),s=workshop(star,ctx.materials);star.position.set(0,5.27,.732*face);ctx.root.add(star)
    s.plaque('metal',gold,ornament(.338,.6),.082,.009,0,0,0);s.gem('light',jade,.117,.232,.088,0,0,.07*face);s.finish()
    ctx.animate((t,lit,age)=>{star.rotation.z=-face*tau*turn(age-.25,2.2);star.scale.setScalar(1+.25*swell(age-.25,.3,.7,1.4))})
    for(const sign of [-1,1])for(let j=0;j<3;j++){
      const a=sign*(.14+.16*j)
      k.plaque('metal',j===1?ivory:rim,[[.25,-.03],[.48,.08],[1.065-.09*j,.18],[.785-.09*j,.009],[.392,-.099]].map(([u,v])=>[sign*u,v]),.042,.006,0,5.27,(.646-.042*j)*face,-a)
    }
  }
  for(const [x,len] of [[-2.31,1.72],[-2.11,1],[-1.815,.57],[-1.568,.72],[-1.39,.95],[-1.14,.46],[-.91,.68],[.95,.42],[1.175,.6],[1.4,.4],[2.21,.99]]){
    const y=3.28+Math.sqrt(2.57**2-x*x)
    for(let i=0;i<5;i++)k.add('leaf',i%2?0x4f712f:0x6b8833,new T.DodecahedronGeometry(.15+random()*.08).scale(1,.71,1.36),x,y-.085,random()-.5)
    ivy(ctx,x,y,.57,len)
    ivy(ctx,x,y,-.66,len*.73)
  }
  // Three slash marks on the inner stone and one behind the trailing ivy.
  for(let i=0;i<3;i++)k.gem('stone',0x565649,.144,.018,.027,-1.54,1.443+.078*i,.263,.316,PI/2)
  k.gem('stone',0x565649,.171,.024,.042,-2.223,3.136,.618,-.4)
  // Under a finger they fill with light, one after another.
  const lines=[0,1,2].map(i=>{const g=new T.Group(),s=workshop(g,ctx.materials,false);g.position.set(-1.535,1.443+.078*i,.268);g.rotation.y=PI/2;ctx.root.add(g);s.gem('light',jade,.17,.026,.03,0,0,0);s.finish();return g})
  ctx.animate((t,lit,age)=>lines.forEach((g,i)=>{const s=swell(age-i*.16,.18,1.3,1.2);g.visible=s>.01;g.scale.set(s||.01,1+.5*s,1)}))
  motes(ctx,0,3.01,0,1.16,2.48,jade)
}

function hollow(ctx){
  const {k,obstacle,root,materials,random,animate}=ctx
  const x=-2.16
  obstacle(x,0,1.28)
  k.turn('stone',slate,[[1.21,-.08],[1.24,.105],[1.15,.2],[.82,.26],[0,.26]],x)
  k.turn('metal',bronze,[[1.21,.123],[1.227,.151],[1.15,.231],[1.01,.25]],x)
  for(let i=0;i<7;i++){
    const a=tau*i/7
    k.gem('stone',0x462969,.21,.69,.23,x+.94*sin(a),.25,.94*cos(a),0,a,.32)
    k.gem('light',0xf2afef,.045,.176,.09,x+1.18*sin(a),.6,1.18*cos(a),0,a,.36)
  }
  // A fractured quartz cut with a light line running down the prismatic
  // edges. Facets sample different values as the stone turns.
  const quartz=new T.MeshPhongMaterial({vertexColors:true,shininess:35,specular:0xc5b9ff,emissive:0x2d0966})
  const cluster=new T.Group()
  root.add(cluster)
  const work=workshop(cluster,{...materials,quartz},false)
  function facet(type,c,a,b,d){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...d],3))
    g.computeVertexNormals()
    work.add(type,c,g)
  }
  // Each half has a bright cut face on the same zigzag fracture. The
  // planes are separated by 10cm so the sky shows between the halves.
  const fissure=[.39,.07,.16,-.385,-.224,.29]
  for(const s of [-1,1]){
    const on=(i,r,y)=>[r*sin(i*tau/6),y,r*cos(i*tau/6)]
    const shoulder=i=>on(i,s>0?.486:.556,s*.91)
    const split=i=>on(i,.532,fissure[i%6]+s*.051)
    for(let i=0;i<6;i++){
      const a=shoulder(i),b=shoulder(i+s+6),c=split(i),d=split(i+s+6)
      const tip=[.061*s,s>0?1.597:-1.536,0]
      facet('quartz',s>0?0xc984ff:0x6f36c9,a,b,tip)
      facet('quartz',i%2?0x7934dd:0x9745ee,c,d,a)
      facet('quartz',i%2?0xa951ee:0x7738ec,a,d,b)
      facet('light',0xffccff,d,c,[0,.051*s,0])
      work.rod('light',0xffbdff,c,d,.009,.009,5)
      work.rod('light',0xf4bcff,a,c,.006,.006,5)
      work.rod('light',0xf4bcff,a,tip,.006,.002,5)
    }
  }
  for(let i=0;i<15;i++){
    const a=i*2.4,r=.82+.16*random()
    work.gem('quartz',i%2?0xb44beb:0x7450f3,.137,.2+.34*random(),.139,r*sin(a),-.581+.164*i,r*cos(a),0,a,.085)
  }
  work.finish()
  cluster.position.set(x,2.2,0)
  animate((t,lit,age)=>{
    // Struck, it shivers with its own tone and turns once.
    const sung=swell(age,.06,.5,2.2)
    cluster.rotation.y=t*.294+tau*turn(age,3)
    cluster.position.y=2.2+.092*sin(t*1.48)+.11*lit+.16*sung
    cluster.scale.set(1+.035*ring(age,46,.7),1+.05*sung,1-.035*ring(age,46,.7))
    quartz.emissiveIntensity=.85+.47*lit+.19*cos(t*2)+1.9*sung
  })
  for(let i=0;i<2;i++)k.ring('light',0xe384ff,.58-.1*i,.014,x,.3+i*.012,0,0,0,PI/2)
  glow(ctx,x,.54,0,2.72,0xdd36fe)
  motes(ctx,x,.23,0,1.29,4.69,0xfd99ff)
}

function camp(ctx){
  const {k,obstacle,random,animate,root,materials}=ctx
  const x=-2.17,oak=0x6e4632
  obstacle(x,0,.66)
  k.rod('stone',0x332a32,[x,-.1,0],[x,.042,0],.57,.55,30)
  for(let i=0;i<15;i++){
    const a=tau*i/15
    k.add('stone',i%2?0x766663:0x99897a,new T.DodecahedronGeometry(.13+random()*.03).scale(.95,.86,1.09),x+.55*cos(a),.074,.55*sin(a),random(),a)
  }
  for(let i=0;i<5;i++){
    const a=tau*i/5
    const u=x+1.06*cos(a),v=1.09*sin(a)
    obstacle(u,v,.262)
    k.rod('stone',oak,[u,-.11,v],[u,.341,v],.253,.212,14)
    k.rod('stone',0xdaac76,[u,.34,v],[u,.35,v],.185,.185,14)
    k.ring('stone',0xa0704e,.117,.007,u,.354,v,0,0,PI/2)
    const start=[x+.415*sin(a),.12,.415*cos(a)]
    k.rod('stone',0x452e2b,start,[x,.43,0],.083,.06,9)
    const flame=new T.Group(),work=workshop(flame,materials,false)
    const h=.24+.15*random()
    work.turn('light',i%2?0xff7023:0xffae30,[[0,0],[.127,.15],[.098,h],[.036,h+.13],[0,h+.325]])
    work.finish()
    flame.position.set(x+.136*cos(a),.18,.136*sin(a))
    root.add(flame)
    animate((t,lit,age)=>{
      const flare=swell(age-i*.04,.14,.5,1.6);flame.scale.x=flame.scale.z=1+.45*flare
      flame.scale.y=(.863+.107*sin(t*7+i*4)+.13*sin(i*13+t*11.5))*(1+1.5*flare)
      flame.rotation.z=.189*sin(t*4+i)
    })
  }
  // A travel sketch in the ash on the open side of the fire.
  k.add('stone',0x8c7d73,new T.DodecahedronGeometry(.51,1).scale(.84,.089,1.156),-1.405,-.004,.593)
  // The lines glow again as embers when somebody reads them.
  const {stone}=ctx.materials,ember=stone.clone(),sketch=new T.Group(),pen=workshop(sketch,{stone:ember}),hot=new T.Color(0xff9a3a);ember.onBeforeCompile=stone.onBeforeCompile;root.add(sketch)
  for(let i=0;i<5;i++){
    const path=[[-.129+.036*i,.227],[-.067+.043*i,.059],[-.114+.044*i,-.038]]
    if(i!==4)path.push([-.068+.047*i,-.19])
    pen.wire('stone',0x413636,path.map(([u,v])=>[-1.323+u,.043-.058*(u*u+v*v),.603+v]),.009,5)
  }
  pen.finish();animate((t,lit,age)=>{ember.emissive.copy(hot).multiplyScalar(swell(age,.3,1.6,2)*(.8+.2*sin(t*9)))})
  glow(ctx,x,.56,0,2.31,0xff8614,8)
  motes(ctx,x,.42,0,.245,1.46,0xff8d24,true)
  // A cautionary pennant, notched kite shield and hilt of an old sword.
  const pole=2.17
  obstacle(pole,-.543,.224)
  k.rod('stone',oak,[pole,-.1,-.543],[pole,3.549,-.543],.07,.052,18)
  k.rod('metal',gold,[pole-.65,3.2,-.46],[pole+.65,3.2,-.46],.036)
  k.gem('metal',rim,.109,.307,.112,pole,3.57,-.543)
  for(let i=0;i<5;i++)k.rod('metal',gold,[pole,3.051+.06*i,-.543],[pole,3.09+.06*i,-.543],.065)
  pennant(ctx,pole,3.199,-.43,1.073,1.68,0xb22327)
  const shield=[[-.4,.435],[-.2,.48],[0,.565],[.2,.48],[.4,.435],[.36,-.16],[.25,-.345],[0,-.546],[-.25,-.345],[-.36,-.16]]
  const cx=2.31
  obstacle(cx,.44,.484)
  k.rod('stone',oak,[cx-.61,.19,.252],[cx+.61,.19,.252],.211,.229,16)
  for(const [s,col,z] of [[1,gold,.513],[.887,0x9b2333,.56]]){
    k.plaque('metal',col,shield.map(([u,v])=>[s*u,s*v]),.064,.015,cx,.531,z,0,0,-.17)
  }
  k.plaque('metal',rim,ornament(.263,.409,.34,8),.051,.008,cx,.534,.601,0,0,-.17)
  k.ring('metal',bronze,.132,.023,cx,.535,.639,0,0,-.17)
  k.gem('light',0xffcb61,.097,.121,.051,cx,.53,.663)
  for(let i=0;i<9;i++)k.gem('metal',rim,.02,.02,.02,cx+.94*shield[i][0],.53+.94*shield[i][1],.565-.16*shield[i][1])
  const blade=1.48
  obstacle(blade,.462,.158)
  k.plaque('metal',0xc6ddec,[[-.044,-.1],[-.069,.943],[0,1.09],[.069,.943],[.044,-.1]],.029,.013,blade,0,.462)
  k.box('metal',slate,.021,.85,.066,blade,.47,.462)
  k.rod('metal',ink,[blade,.942,.462],[blade,1.386,.462],.042)
  for(let j=0;j<6;j++)k.ring('metal',gold,.044,.007,blade,1.067+j*.058,.462,0,0,PI/2)
  k.wire('metal',gold,[[-.32,.88],[-.26,.961],[0,1.014],[.26,.961],[.32,.88]].map(([u,v])=>[u+blade,v,.462]),.034)
  k.gem('metal',rim,.091,.147,.071,blade,1,.462)
  k.gem('light',jade,.041,.064,.038,blade,1,.517)
  k.gem('metal',gold,.072,.084,.068,blade,1.405,.462)
}

function shrine(ctx){
  const {k,obstacle,animate,root}=ctx
  const x=1.948,silver=0xdbedff
  obstacle(x,0,1.027)
  k.turn('stone',slate,[[1,-.07],[1,.13],[.94,.164],[.742,.17],[.675,.32],[.412,.38],[.31,.74],[.42,.89],[.79,1.01],[.847,1.126],[.75,1.205],[0,1.205]],x)
  for(const [y,r] of [[.14,.969],[.331,.65],[.474,.383],[.887,.424],[1.063,.823],[1.187,.779]]){
    k.ring('metal',silver,r,.027,x,y,0,0,0,PI/2)
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12
    k.gem('metal',silver,.081,.292,.064,x+.372*sin(a),.63,.372*cos(a),0,a,-.046)
    k.gem('light',jade,.05,.094,.041,x+.417*sin(a),.63,.417*cos(a),0,a,-.046)
  }
  // Two arcs meet at shared horns. Inlay marks trace the moon on both faces.
  const p=[]
  for(let i=0;i<=56;i++)p.push(point(1.23,.815+(tau-1.63)*i/56))
  const tip=point(1.23,.815),dx=.474
  const radius=Math.hypot(tip[0]-dx,tip[1]),start=Math.atan2(tip[1],tip[0]-dx)
  for(let i=1;i<53;i++){
    const a=-start-(tau-2*start)*i/53
    p.push([dx+radius*cos(a),radius*sin(a)])
  }
  const moon=new T.Group(),m=workshop(moon,ctx.materials);moon.position.set(x,2.359,0);root.add(moon)
  m.plaque('metal',silver,p,.189,.038,0,0,0)
  for(const sign of [-1,1])for(let j=-7;j<=7;j++){
    const a=PI+.196*j,r=.9+.21*(j/7)**2
    m.gem('metal',ink,.113,.031,.019,r*cos(a),r*sin(a),.136*sign,a+.31)
    m.gem('metal',gold,.078,.022,.02,r*cos(a+.066),r*sin(a+.066),.137*sign,a-.37)
  }
  m.finish();animate((t,lit,age)=>{moon.rotation.y=tau*turn(age,3)})
  k.turn('metal',gold,[[.319,1.199],[.2,1.268],[.22,1.361],[.385,1.489],[.403,1.55],[.29,1.523],[0,1.517]],x,0,.465)
  const pearl=new T.Mesh(new T.SphereGeometry(.176,26,18),new T.MeshPhongMaterial({color:0x8cfcff,emissive:0x19a5ef,shininess:70}))
  root.add(pearl)
  pearl.position.set(x,1.86,.465)
  // The pearl steps aside while the moon comes round.
  animate((t,lit,age)=>{const s=swell(age,.25,.9,1.2);pearl.position.y=1.889+.064*sin(t*2)+lit*.193+.28*s;pearl.scale.setScalar(1+.35*s)})
  glow(ctx,x,1.93,.49,2.453,0x25d1ff)
  motes(ctx,x,1.4,.465,.65,2.32,0x88e6ff)
}

// The Meridian is physically open beneath the suspended instrument. The
// three rotating bands stay in separate shells at every possible angle.
function meridian(ctx){
  const {k,root,materials,obstacle,animate}=ctx
  const y=5.11
  for(const s of [-1,1]){
    const x=2.762*s
    obstacle(x,0,.716)
    k.box('stone',slate,1.232,.384,1.232,x,.101,0)
    k.box('metal',gold,1.139,.114,1.144,x,.341,0)
    k.box('stone',stones[5],.98,.233,1.04,x,.507,0)
    const shape=[[-.442,.585],[.442,.585],[.26,4.822],[0,5.923],[-.26,4.822]]
    k.plaque('stone',slate,shape,.642,.037,x)
    for(const face of [-1,1]){
      k.gem('metal',bronze,.285,1.85,.1,x,3.042,.354*face)
      k.gem('metal',rim,.201,1.639,.082,x,3.042,.405*face)
      k.gem('light',jade,.094,.812,.067,x,3.042,.456*face)
      for(let i=0;i<5;i++)k.gem('metal',i===4?bronze:gold,.149,.041,.036,x,.812+i*.107,.372*face,i===4?0:sin(i*4)*.24)
      for(const d of [-1,1])k.rod('metal',gold,[x+.41*d,.635,.342*face],[x+.232*d,4.87,.342*face],.034,.029)
    }
    k.rod('metal',bronze,[s*2.12,y,0],[s*3.177,y,0],.141,.165,20)
    k.gem('metal',rim,.31,.623,.254,x,y,0)
    k.gem('light',jade,.211,.436,.182,x,y,.138)
    for(const d of [-1,1]){
      const path=[[2.801,1.416],[2.32,2.046],[1.821,2.278],[1.266,2.633],[1.09,3.282]]
      k.wire('metal',d===1?gold:bronze,path.map(([u,v])=>[s*u,v,d*.146]),.061,9,22)
    }
  }
  // Rigid support, four cardinal needles, and an asymmetric sundial scale.
  k.ring('metal',bronze,2.176,.109,0,y,0)
  for(const d of [-1,1])k.ring('metal',rim,2.178,.041,0,y,d*.089)
  for(let j=0;j<48;j++){
    const a=j*tau/48,long=j%6===0
    const h=long?(j===12?.773:.353):.055+(j%2)*.11,r=2.227+h
    k.gem('metal',j%2?gold:rim,h+.036,long?.136:.055,.069,r*cos(a),y+r*sin(a),0,a)
  }
  for(let i=0;i<3;i++){
    const r=[1.792,1.305,.863][i]
    const band=new T.Group()
    band.position.y=y
    root.add(band)
    const b=workshop(band,materials,false)
    const thickness=[.068,.048,.039][i]
    b.ring('metal',i===0?ink:gold,r,thickness)
    for(const sign of [-1,1])b.ring('metal',i===0?rim:bronze,r+sign*thickness,.021)
    for(let j=0;j<12;j++){
      const a=j*tau/12
      const major=j%3===0
      b.plaque('metal',gold,ornament(major?.17:.109,major?.199:.135),.089,.006,...point(r,a),a+PI/2)
      b.gem('light',i===1?ivory:jade,.056,.098,.11,...point(r,a),a+PI/2)
      if(i===0)for(let u=1;u<=7;u++){
        const theta=a+u*tau/96
        b.gem('metal',u===4?rim:gold,.027,u===4?.072:.045,.079,...point(r,theta),theta+PI/2)
      }
    }
    b.finish()
    animate((t,lit,age)=>{
      const speed=[.081,-.193,.314][i],wound=tau*turn(age-i*.14,2.8)*(i%2?-1:1)
      const align=1-Math.pow(4*lit*(1-lit),.5)
      band.rotation.set(align*.26*sin(t*.48+i),align*(.13+.57*i)*sin(t*.37+i*2)+wound*(i?1:0),speed*t+lit*.47+wound,'YXZ')
    })
  }
  k.plaque('metal',gold,ornament(.572,.572,.453,8),.095,.016,0,y)
  k.ring('metal',rim,.3,.044,0,y,0)
  k.gem('light',0xfff3b0,.252,.248,.259,0,y,0)
  glow(ctx,0,y,0,4.248,0xffb341)
  motes(ctx,0,.118,0,1.435,5.42,0xffcf72)
}

export function buildRelics({scene,ground,block,clock,sites,tex,touched}){
  const materials={
    stone:new T.MeshLambertMaterial({vertexColors:true}),
    metal:new T.MeshPhongMaterial({vertexColors:true,specular:0xe4b974,shininess:29,emissive:0x201103}),
    leaf:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    light:new T.MeshBasicMaterial({vertexColors:true})
  }
  if(tex)materials.stone.onBeforeCompile=shader=>{
    shader.uniforms.patinaMap={value:tex}
    shader.vertexShader='varying vec2 patinaUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\npatinaUV=position.xy+position.z*vec2(.314,.723);')
    shader.fragmentShader='varying vec2 patinaUV; uniform sampler2D patinaMap;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec3 grain=texture2D(patinaMap,patinaUV*.214).rgb;
      float dust=texture2D(patinaMap,patinaUV*.041).r;
      diffuseColor.rgb*=.59+.26*grain.r+.103*grain.g+.411*dust;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.62,.47),smoothstep(.662,.768,dust+.127*(grain.r-.5)));`)
  }
  const map=lightMap(),updates=[]
  const shade=new T.MeshBasicMaterial({color:0x231c30,map,transparent:true,opacity:.69,depthWrite:false})
  const contact=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const builders=[arch,hollow,camp,shrine,meridian]
  for(const [i,build] of builders.entries()){
    const {x,z}=sites[i]
    const root=new T.Group(),k=workshop(root,materials)
    root.position.set(x,ground(x,z),z)
    root.name=sites[i].name || build.name
    scene.add(root)
    const events=[],shadows=[]
    let seed=20377+157*i
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    function obstacle(u,v,r){
      block(x+u,z+v,r)
      const diameter=r*4.23
      shadows.push(new T.Matrix4().makeScale(diameter,1,diameter).setPosition(u,.018,v))
    }
    build({root,k,obstacle,random,map,materials,clock,animate:f=>events.push(f)})
    k.finish()
    const ao=new T.InstancedMesh(contact,shade,shadows.length)
    shadows.forEach((matrix,index)=>ao.setMatrixAt(index,matrix))
    root.add(ao)
    let lit=0,prev=0
    updates.push((t,visited)=>{
      const target=visited?.has(i)?1:0
      lit+=(target-lit)*(1-Math.exp(-3*Math.max(0,t-prev)))
      prev=t
      const age=since(touched,i,t)
      for(const event of events)event(t,lit,age)
    })
  }
  return (t,visited)=>{for(const update of updates)update(t,visited)}
}
