// Local detail for the five lands from Daisy Cape to the Cinder Rim.
// Each scene batches the stationary work by material, including emissives.
import * as T from 'three'
import {workshop,ornament,lightMap} from './relics.js'
import {random,roads,clearing} from '../route.js'

const {PI,sin,cos,hypot}=Math,tau=2*PI
const brass=0xe9a64c,edge=0xffde85,ink=0x23334a,cream=0xfff2cf
const ring=(a,r,h=0)=>[r*cos(a),h,r*sin(a)]
const point=(p,q)=>p.map((v,j)=>v+q[j])

// Both the original and reflection cameras see the daymark and the boats.
// The platform footprint also enters the water depth and foam atlas.
function lighthouse({scene,random:r},k){
  const first=scene.children.length
  const x=-128,z=-175
  const at=(u,y,v)=>[x+u,y,z+v]
  const column=(c,a,b,w,d=w,type='solid')=>k.rod(type,c,at(0,a,0),at(0,b,0),w,d,24)
  column(0x928d80,-3,5,21,16)
  column(0xddd2bd,5,9,16,14)
  column(0x88a54b,9,9.8,14,14)
  for(let i=0;i<63;i++){
    const a=i*2.4,b=12+r()*16,h=Math.max(.5,15-.56*b+r()*3),w=r()*4.2+1
    k.add('solid',i%3?0xb0a998:0x77747a,new T.DodecahedronGeometry(1).scale(w,h,w*.86),
      ...at(b*cos(a),-.8,b*sin(a)),.32*r(),a)
  }
  // The stepped lantern room has an iron gallery and a ribbed copper cap.
  for(const row of [
    [ink,9.6,11,6,5.5],[cream,11,19,5.25,4.62],[0xd43b26,19,26,4.62,4.07],
    [cream,26,34,4.07,3.45],[0xd43b26,34,38,3.45,3.14],[ink,38,39.4,3.4,5],
    [cream,39.4,39.8,5],[ink,39.8,40.4,3.2],[0xffdd89,40.4,44.2,2.94,2.94,'light'],
    [ink,44.2,44.8,3.6],[0xcd3822,44.8,47.6,3.58,.48],[ink,47.6,50,.24,.16]
  ])column(...row)
  for(let i=0;i<16;i++){
    const a=i*PI/8,atEdge=(a,h,d)=>at(d*cos(a),h,d*sin(a))
    for(const h of [40.6,41.5])k.rod('solid',ink,atEdge(a,h,4.64),atEdge(a+PI/8,h,4.64),.077,.077,4)
    k.rod('solid',ink,atEdge(a,39.8,4.64),atEdge(a,41.5,4.64),.077,.077,4)
    if(i%2)continue
    k.rod('solid',ink,atEdge(a,40,3),atEdge(a,44.6,3),.18,.18,5)
    k.rod('solid',0x813632,atEdge(a,44.9,3.56),atEdge(a,47.6,.5),.085,.085,5)
    for(const h of [15,23,30]){
      const d=5.28-(h-11)*.078
      k.box('solid',ink,.99,1.96,.25,...atEdge(a,h,d),0,PI*.5-a)
    }
  }
  k.gem('solid',brass,.66,1,.66,x,50,z)
  for(const side of [-1,1]){
    const u=9*side
    k.box('solid',cream,5,4,7,...at(u,11.7,1))
    for(const s of [-1,1]){
      k.box('solid',0xab4232,3.8,.45,7.88,...at(u+s*1.5,14.61,1),-s*.59)
      k.box('solid',ink,.87,1.42,.25,...at(u+s*1.27,12,4.5))
    }
    k.box('solid',0x844539,1,3,1,...at(u+1.5,15,-1.2))
  }
  k.finish()
  for(const mesh of scene.children.slice(first)){
    mesh.name='Daisy Cape • Breakwater light'
    mesh.layers.enable(2);mesh.userData.coastRock=true
    mesh.castShadow=mesh.receiveShadow=false
  }
  // Sails are sewn from six curved gores, with hems in the ship's colour.
  const boats=[]
  for(const [u,v,s,yaw,trim] of [[-87,-94,.72,.35,0xd74328],[-65,-119,.55,.66,0x156dab],
    [93,-37,1,-.42,0xca4133],[113,-57,.66,-.24,0x368e89],[67,-255,1.1,.63,0xe5762e],[-170,-344,1.3,.11,0x146599]]){
    const before=scene.children.length
    k.rod('solid',0x874422,[0,0,0],[0,16,0],.134,.082,6)
    k.rod('solid',0xad632a,[0,2.6,0],[-7,3.2,0],.116,.095,6)
    k.wire('solid',ink,[[0,15.5,0],[4,7,0],[6.5,1.24,0]],.047,4,8)
    for(const side of [-1,1]){
      for(let j=0;j<6;j++){
        const sail=new T.PlaneGeometry(1,1,6,3),p=sail.attributes.position
        for(let i=0;i<p.count;i++){
          const f=(j+.5-p.getY(i))/6,t=p.getX(i)+.5
          p.setXYZ(i,side*(.27+t*(.08+f*6.32)),(side>0?13.6:15.24)*(1-f)+f*(side>0?2.32:2.69+.48*t),sin(PI*t)*f*1.27)
        }
        sail.computeVertexNormals()
        k.add('solid',j===4?trim:j%2?0xffe4af:cream,sail)
      }
    }
    k.plaque('solid',trim,[[0,15.7],[-3,15.11],[0,14.76]],.035,0)
    for(const [col,y,w,h] of [[ink,.14,6.25,1.16],[trim,1,6.46,.62],[cream,1.35,6.6,.36],[0xbe7e49,1.53,6.43,.17]])
      k.add('solid',col,new T.SphereGeometry(1,10,6).scale(w,h,2.02),0,y,0)
    k.finish()
    const boat=scene.children[before]
    boat.name='Cobalt • Packet boat'
    boat.layers.enable(2);boat.castShadow=boat.receiveShadow=false
    boat.scale.setScalar(s)
    boat.position.set(u,0,v)
    boat.rotation.y=yaw
    boats.push(boat)
  }
  return t=>boats.forEach((b,i)=>{
    b.position.y=.114*sin(t*1.6+i)
    b.rotation.x=.092*sin(t*.91+i)
    b.rotation.z=.042*cos(t*1.13+i)
  })
}

// Small flower spikes come up through the stones beside the shepherds' road.
function heather({ground,trail,random:r,mobile},k){
  const patches=[[-2.41,68.4],[2.82,68.91],[5.1,66.4],[-7.4,60],[7,63]]
  for(let i=0;i<(mobile?31:56);i++){
    const x=r()*164-82,z=r()*140-48
    if(trail(x,z)>3&&clearing(x,z)>6)patches.push([x,z])
  }
  const gem=new T.OctahedronGeometry()
  for(const [x,z] of patches){
    for(let j=0;j<7;j++){
      const u=x+.65*sin(j*2.4)*r(),v=z+.57*cos(j*2.4)*r()
      if(trail(u,v)<1.45)continue
      const y=ground(u,v),h=.28+.52*r(),lean=.11*sin(j*7)
      if(!j){
        k.add('solid',0x98917e,new T.IcosahedronGeometry(.29),u,y-.12,v,.42,1.4*x)
        continue
      }
      const stem=t=>[u+lean*t,y+h*t,v]
      k.rod('solid',0x58812e,stem(-.1),stem(.95),.011,.005,4)
      for(let n=0;n<3;n++){
        const a=2.4*n+j
        k.add('solid',0x709e38,gem.clone().scale(.038,.15,.012),...point(stem(.24),ring(a,.078)),.73,PI-a)
      }
      const hue=new T.Color(j%2?0x453ca1:0x9b4886)
      for(let n=0;n<14;n++){
        const a=n*2.4,w=1-.5*n/14
        k.add('solid',hue.clone().lerp(new T.Color(0xffecf7),n*.059),gem.clone().scale(w*.039,h*.074,w*.034),
          ...point(stem(.51+n*.036),ring(a,w*.032)),.66,PI-a)
      }
    }
  }
}

// Lights on uneven ground are baked into a small terrain-conforming patch.
// Use the same diagonal and grid steps as route.js to avoid light leaking.
function spill({ground,scene},lights,tint){
  const p=[],uv=[],idx=[],step=2/3
  for(const [x,z,r] of lights){
    const n=Math.ceil(r/step)+1
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
      const u=(Math.round(x/step)+j)*step,v=(Math.round(z/step)+i)*step
      const b=p.length/3,a=b-2*n-1
      p.push(u,ground(u,v)+.019,v)
      uv.push(.5+(u-x)/(2*r),.5+(v-z)/(2*r))
      if(i>-n&&j>-n)idx.push(a-1,b-1,a,b,a,b-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  const material=new T.MeshBasicMaterial({color:tint,map:lightMap(),transparent:true,blending:T.AdditiveBlending,
    depthWrite:false,opacity:.68,polygonOffset:true,polygonOffsetFactor:-1})
  const mesh=new T.Mesh(g,material)
  mesh.name='Warm ground light'
  scene.add(mesh)
  return t=>material.opacity=.59+.024*sin(t*2.6)+.011*sin(t*7.6)
}

function lanterns(world,k){
  const {ground,trail,scene,block}=world
  const posts=[[-2.18,67.3],[4.4,71.6],[6.9,66.1],[-4,54]]
  for(const {points} of roads){
    for(let i=22;i<points.length-21;i+=42){
      const {x,z}=points[i],next=points[i+1],s=i%4?1:-1
      const u=x+s*(next.z-z)*4.7,v=z-s*(next.x-x)*4.7
      if(hypot(u,v-63)<16||trail(u,v)<1.87||clearing(u,v)<7||posts.some(([a,b])=>hypot(u-a,v-b)<13))continue
      posts.push([u,v])
    }
  }
  const map=lightMap()
  const glow=new T.SpriteMaterial({map,color:0xff8d38,blending:T.AdditiveBlending,depthWrite:false,opacity:.68})
  for(const [x,z] of posts){
    const y=ground(x,z),s=x<0?1:-1,h=1.68+.18*cos(x)
    const at=(u,v,w=0)=>[x+u*s,y+v,z+w]
    block(x,z,.11)
    k.rod('solid',0x884e32,at(0,-.17),at(0,h+.16),.071,.044,7)
    for(const v of [.18,.25,h-.17,h+.071])k.rod('solid',brass,at(0,v),at(0,v+.047),.079,.078,8)
    k.rod('solid',0x99532e,at(-.15,h),at(.55,h),.041,.036,7)
    k.rod('solid',brass,at(.37,h),at(.37,h-.18),.012,.012,5)
    k.rod('solid',0xa96434,at(0,h-.23),at(.28,h),.025,.025,5)
    const c=at(.37,h-.405)
    k.add('solid',brass,new T.TorusGeometry(.235,.016,4,16),...c)
    const star=ornament(.189,.234,.436,8)
    k.plaque('solid',brass,star,.08,0,...c)
    k.plaque('light',0xffd77b,star.map(([u,v])=>[u*.85,v*.85]),.092,0,...c)
    k.gem('light',0xfff9d4,.075,.14,.072,...c)
    for(const dir of [-1,1])k.gem('solid',brass,.036,.104,.041,...at(.37+dir*.16,h-.644))
    k.rod('solid',brass,at(.37,h-.64),at(.37,h-.76),.01,.01,4)
    k.rod('solid',0xd85829,at(.37,h-.76),at(.37,h-.91),.019,.052,6)
    if(hypot(x,z-65)<25){
      const orb=new T.Sprite(glow)
      orb.position.set(...c);orb.scale.setScalar(1.57)
      scene.add(orb)
    }
  }
  return spill(world,posts.map(([x,z])=>[x,z,2.3]),0xff7c26)
}

// A double border and the rose window's twelve rays worked into wet silk.
// Gusts pass down the bridge. The sleeve stays fixed on the bronze spar.
function standards(world,k){
  const {clock,scene}=world
  const mapSize=256,data=new Uint8Array(mapSize*mapSize*4)
  for(let i=0;i<mapSize*mapSize;i++){
    const x=(i%mapSize+.5)/mapSize-.5,y=1-(Math.floor(i/mapSize)+.5)/mapSize
    const u=Math.abs(x),v=(y-.38)*2.2*(1-.7*u),r=hypot(u,v)
    const angle=Math.atan2(u,v)
    const brocade=Math.abs(u-.46)<.016||Math.abs(u-.392)<.008||Math.abs(y-.9)<.011||
      y>.972||y<.048||Math.abs(r-.296)<.017||Math.abs(r-.1)<.015||
      (r>.119&&r<.245-.096*Math.abs(sin(angle*6)))||
      (y>.7&&y<.83&&Math.abs(u-.36*(.83-y)*6)<.026)
    const col=brocade?[255,193,87]:r<.27?[61,23,56]:[174,20,50]
    const thread=.89+.065*cos(y*197)+.045*cos(x*99)
    for(let j=0;j<3;j++)data[i*4+j]=col[j]*thread
    data[i*4+3]=255
  }
  const map=new T.DataTexture(data,mapSize,mapSize)
  map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true
  const material=new T.MeshPhongMaterial({map,side:T.DoubleSide,specular:0x583141,shininess:9})
  material.onBeforeCompile=shader=>{
    shader.uniforms.gust=clock
    shader.vertexShader='uniform float gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float f=1.-uv.y;
      float a=uv.x*8.+f*5.+modelMatrix[3].z-gust*2.4;
      float b=uv.x*16.+f*2.+modelMatrix[3].z*.3-gust*3.;
      transformed.x+=f*f*(.17+.116*cos(a*.5));
      transformed.z+=f*(.23+.113*sin(a)+.043*sin(b));
      transformed.y+=f*.052*sin(a);
      vNormal=normalMatrix*normalize(vec3(-f*(.59*cos(a)+.45*cos(b)),.08+f*.24*cos(a),1.));
    `)
  }
  const g=new T.PlaneGeometry(1.56,3.42,22,24),p=g.attributes.position
  for(let j=0;j<p.count;j++){
    const y=(p.getY(j)-1.71)*(1-.7*Math.abs(p.getX(j)/1.56))
    p.setY(j,y)
  }
  for(const side of [-1,1])for(const z of [38.6,47,65.2]){
    const x=side*5.76
    k.rod('solid',ink,[x,9.53,z],[x,15.5,z],.117,.072,8)
    for(const h of [10.51,10.7,14.86,15.23])k.rod('solid',brass,[x,h,z],[x,h+.13,z],.151,.146,8)
    k.gem('solid',brass,.212,.54,.212,x,15.7,z)
    k.rod('solid',brass,[x-.21*side,15.13,z],[x+side*1.96,15.13,z],.069,.046,7)
    k.gem('solid',edge,.13,.134,.13,x+side*1.96,15.13,z)
    const flag=new T.Mesh(g,material)
    flag.name='Garnet silk • Memorial guard'
    flag.position.set(x+side,15.13,z)
    scene.add(flag)
  }
}

function fireOpals(world,k){
  const {ground,trail,random:r,scene,mobile}=world
  const lights=[],veins=[[-4.09,71.59,1.14],[5.7,71.44,1.22],[7.54,69,.95],[-2.39,66,.44]]
  for(let i=0;i<270&&veins.length<(mobile?48:84);i++){
    const a=i*2.4,d=55+50*r(),x=d*cos(a),z=d*sin(a)-17
    if(trail(x,z)<2.42||clearing(x,z)<7||ground(x,z)<2||hypot(x,z-72)<14)continue
    veins.push([x,z,.43+r()*1.04])
  }
  const pos=[],colors=[],idx=[]
  for(const [x,z,s] of veins){
    lights.push([x,z,s*1.89])
    if(s>.87)world.block(x,z,.29*s)
    for(let j=0;j<11;j++){
      const a=j*2.4,w=(j<6?.12:.04)*s+r()*.14*s,b=(j<6?.42:.98)*s*r(),u=x+b*cos(a),v=z+b*sin(a)
      const y=ground(u,v)
      k.add('solid',j%2?0x422839:0x261d30,new T.IcosahedronGeometry(w*1.4),u,y,v,.33,a)
      const height=j===0?s*1.38:j<6?s*(.46+r()*.64):s*(.21+r()*.3)
      const lean=j===0?.16:.44+r()*.51
      const at=(i,f,radius)=>{
        const angle=i*tau/5+a
        return [u+w*radius*cos(angle)+f*height*lean*cos(a),y+f*height,v+w*radius*sin(angle)+f*height*lean*sin(a)]
      }
      const gleam=[0x411431,0x9e1547,0xff5628,0xffbd58,0xffefd1]
      for(let i=0;i<5;i++){
        const shade=.61+.39*r()
        for(const [n,[f,thick]] of [[-.32,1],[.32,1],[.58,.89],[.78,.78],[1,.016]].entries()){
          const base=pos.length/3
          for(let m=0;m<=1;m++){
            pos.push(...at(i+m,f,thick))
            colors.push(...new T.Color(gleam[n]).multiplyScalar(shade*(m?1.14:.86)))
          }
          if(n)idx.push(base-2,base,base+1,base-2,base+1,base-1)
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx)
  const m=new T.MeshBasicMaterial({vertexColors:true})
  const crystal=new T.Mesh(g,m)
  crystal.name='Dragonfall • Veins of fire opal'
  scene.add(crystal)
  const flicker=spill(world,lights,0xff4616)
  return t=>{
    m.color.setScalar(1+.088*sin(t*1.13))
    flicker(t)
  }
}

export function farlands(world,index){
  const build=[lighthouse,heather,lanterns,standards,fireOpals][index-5]
  if(!build)return
  const k=workshop(world.scene,{
    solid:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    light:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  })
  const tick=build({...world,random:random(1058+index)},k)
  k.finish()
  return tick
}
