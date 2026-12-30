// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {batch,dice,mix,polar,tau,v} from '../realms/wood-kit.js'
import {barkStuff,elders,evenly,paint,surface,timber} from '../realms/wood-flora.js'
const {sin,cos,PI,hypot,abs,floor}=Math

export const look={exposure:.8,glow:.085,saturation:1.03,chroma:.94,lift:[.004,.007,.016]}
export const shots=[
  // Up from the lantern walk, between the trunks, to the hanging rooms.
  {seconds:8,fov:54,camera:[[.8,12.4,70],[-1.4,12.6,59],[-1.8,14.2,47],[.4,18.5,34],[2.6,24.5,20]],look:[[-4,12.2,52],[-2,14,30],[0,20,-10],[-.6,27,-15]]},
  // Michiru rides past the reading balcony and round the oldest tree.
  {seconds:10,fov:52,rider:[[.5,13.4,60],[-1.5,14,42],[1.5,16.5,25],[1,20.5,9],[-6,23.5,1.5],[-15,25,1]],camera:{side:3.4,up:.9,back:4.2,swing:-5},look:'rider'},
  // A slow arc at the height of the lit windows.
  {seconds:9,fov:46,camera:[[13,20,13],[3,23,15],[-9,25.5,12]],look:[[2,18,-10],[-1,22,-13],[-3,26,-15]]},
  // Low over the floor to the oldest caps.
  {seconds:7,fov:48,camera:[[-31,7.8,21],[-37,8.2,17.5],[-42.5,8.8,14]],look:[[-49,8,11],[-50,9.4,10],[-50,10.4,9.5]]}
]

// Ferns, stones and the books nobody has put back yet.
export function enrich(world){
  const {scene,ground,trail,block,mobile,clock}=world,pools=world.pools||{value:null},ctx={tex:world.tex,clock,pools}
  const r=dice(60413),dummy=new T.Object3D(),tint=new T.Color()
  const free=(x,z,gap=1)=>ground(x,z)>1&&hypot(x,z-73)>4.6&&hypot(x,z+18)>9+gap&&!elders.some(([u,w,k])=>hypot(u-x,w-z)<k*1.15+gap*.4)
  function scatter(name,g,m,spots,shadow){
    const o=new T.InstancedMesh(g,m,spots.length);o.name=name;o.frustumCulled=false
    spots.forEach(([x,y,z,a,size,c,tilt=0,high=size],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(tilt,a,tilt*.6,'YXZ');dummy.scale.set(size,high,size);dummy.updateMatrix()
      o.setMatrixAt(i,dummy.matrix);o.setColorAt(i,tint.set(c))
    })
    o.castShadow=!!shadow;o.receiveShadow=true;scene.add(o);return o
  }

  // Fern crowns: arched fronds of cut leaflets around one root.
  {
    const pos=[],nor=[],uv=[],idx=[],n=mobile?7:9,seg=mobile?3:4
    for(let j=0;j<n;j++){
      const a=j*tau/n+r(-.2,.2),len=r(.8,1.1)*(j%3?1:.7),rise=r(.62,.95)*(j%3?1:1.3),e=polar(a+PI/2,1),b=pos.length/3
      for(let i=0;i<=seg;i++){
        const t=i/seg,p=polar(a,len*Math.pow(t,1.15),rise*sin(t*2.35)*.72+.02),w=.17
        for(const s of [-1,1]){pos.push(p.x+e.x*s*w,p.y-.05*t,p.z+e.z*s*w);nor.push(sin(a)*(.2+.5*t),1,cos(a)*(.2+.5*t));uv.push(s*.5+.5,t)}
        if(i){const k=b+i*2;idx.push(k-2,k-1,k+1,k-2,k+1,k)}
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
    const map=paint(256,(c,leaf)=>{
      c.strokeStyle='#6b6a48';c.lineWidth=4;c.beginPath();c.moveTo(128,256);c.lineTo(128,8);c.stroke()
      for(let i=0;i<19;i++){const t=i/19,h=118*Math.pow(sin(PI*Math.min(1,.16+t*.86)),.8)+6;for(const s of [-1,1])leaf(128,244-t*232,9.5-3*t,h,s*(1.22-.35*t),'#7d8a72','#e6efcf','#00000022')}
    })
    const m=evenly(surface(new T.MeshLambertMaterial({map,alphaTest:.4,side:T.DoubleSide}),ctx,{key:'fern',pools:true,warm:.62,vertex:`
      vec3 root=instanceMatrix[3].xyz;float sway=sin(time*1.3+root.x*.7+root.z*.4)+.4*sin(time*2.9+root.x+position.x*3.);
      transformed.x+=sway*.035*uv.y;transformed.y-=.02*sway*uv.y*uv.y;
      transformed*=smoothstep(.6,2.,length(cameraPosition.xz-root.xz));`}))
    const spots=[]
    for(let i=0;i<9000&&spots.length<(mobile?230:430);i++){
      const near=i%3>0,x=near?r(-24,24):r(-56,56),z=near?r(-6,80):r(-48,82),d=trail(x,z)
      if(d<1.9||d>(near?13:22)||!free(x,z,.6)||sin(x*.33+z*.21)+sin(x*.17-z*.4)<r(-1,.9))continue
      spots.push([x,ground(x,z)-.05,z,r(0,tau),r(.55,1.35),mix(0x4e7a45,0x8a9c56,r()*r()+(d<4?.2:0)),r(-.09,.09)])
    }
    scatter('Fern crowns',g,m,spots)
  }

  // Mossy fieldstones line the walk and break up the leaf litter.
  {
    const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.13*sin(x*3.1+z*2.3)+.1*cos(y*4.3-x*2.7)+.05*sin(z*7.+y*5.)
      const flat=q=>Math.max(-.78,Math.min(.78,q*k))
      p.setXYZ(i,flat(x)*1.15,flat(y)*.72,flat(z)*.95)
    }
    // Share normals between the loose faces, so the stone reads as one worn lump.
    g.computeVertexNormals()
    const nor=g.attributes.normal,sums=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(q=>Math.round(q*200)).join()
    for(let i=0;i<p.count;i++){const k=key(i),n=sums.get(k)||v(0,0,0);sums.set(k,n.add(v(nor.getX(i),nor.getY(i),nor.getZ(i))))}
    for(let i=0;i<p.count;i++){const n=sums.get(key(i)).clone().normalize();nor.setXYZ(i,n.x,n.y,n.z)}
    const m=surface(new T.MeshLambertMaterial(),ctx,{key:'stone',pools:true,warm:.8,color:`
      float grit=texture2D(noise,wpos.xz*.4+wpos.y*.3).r,fleck=texture2D(noise,wpos.zy*1.1+wpos.x*.6).r;
      diffuseColor.rgb*=.55+.5*grit+.3*fleck;relief=grit*.05+fleck*.02;`,
      relief:`float over=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),fuzz=smoothstep(.55,.8,over*.55+grit*.62);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.025,.055,.02),vec3(.11,.165,.048),fleck),fuzz*.9);`})
    const spots=[]
    for(let i=0;i<9000&&spots.length<(mobile?130:250);i++){
      const x=r(-50,50),z=r(-44,80),d=trail(x,z),kerb=i%2===0
      if(d<1.5||kerb&&d>2.3||!kerb&&(d>15||r()<.7)||!free(x,z))continue
      const size=kerb?r(.12,.3):r(.2,.75)
      if(!kerb&&d<size*1.3+1.2)continue
      spots.push([x,ground(x,z)+size*.12,z,r(0,tau),size,mix(0x5d605f,0x8b8374,r()),r(-.2,.2),size*r(.7,1.15)])
    }
    scatter('Mossy fieldstones',g,m,spots,true)
  }

  // Piles of returned books and slipped pages, each beside the walk.
  const inks=[0x2a5157,0x7c3430,0x5f4657,0x37496a,0x855a34,0x4b634a,0x9a7f4e,0x51352a],s=batch()
  function volume(p,w,h,d,c,a){
    // Boards, a rounded back and a block of cream pages between them.
    const q=polar(a,1),e=polar(a+PI/2,1),at=(x,y,z)=>p.clone().addScaledVector(e,x).addScaledVector(q,z).add(v(0,y,0))
    s.box(0xe2cfa4,at(.012,h/2,0),w-.03,h-.03,d-.035,a)
    s.box(c,at(0,.009,0),w,.018,d,a);s.box(c,at(0,h-.009,0),w,.018,d,a);s.box(c,at(-w/2,h/2,0),.024,h,d,a)
    for(const z of [-.32,.32])s.box(0xc9963f,at(-w/2-.008,h/2,z*d),.014,h*.96,.02,a)
  }
  const sheet=(x,z,a,size)=>{
    const e=polar(a,1),q=polar(a+PI/2,1),at=(u,w,y)=>{const p=v(x,0,z).addScaledVector(e,u*size).addScaledVector(q,w*size*.72);p.y=ground(p.x,p.z)+.035+y*size;return p}
    const c=mix(0xcbb78e,0xf3e6c4,r())
    s.face(c,at(-.5,-.5,.02),at(-.5,.5,.03),at(0,.5,.01),at(0,-.5,.0));s.face(c,at(0,-.5,.0),at(0,.5,.01),at(.5,.5,.16),at(.5,-.5,.1))
    for(let i=0;i<3;i++)s.face(0x6d5a4a,at(-.38+i*.13,-.36,.034),at(-.38+i*.13,.34,.034),at(-.35+i*.13,.34,.034),at(-.35+i*.13,-.36,.034))
  }
  let piles=0
  for(let i=0;i<900&&piles<(mobile?14:22);i++){
    const x=i<200?r(-8,8):r(-46,46),z=i<200?r(40,68):r(-34,40),d=trail(x,z)
    if(d<1.95||d>3.6||!free(x,z,1)||hypot(x+4.55,z-65.9)<1.7||hypot(x+7.9,z-63.2)<2)continue
    piles++
    let y=ground(x,z)-.02
    const a=r(0,tau),n=floor(r(2,7))
    for(let k=0;k<n;k++){const h=r(.06,.13),w=r(.3,.42)*(1-k*.03);volume(v(x+r(-.04,.04),y,z+r(-.04,.04)),w,h,w*r(1.25,1.45),inks[floor(r(0,8))],a+r(-.45,.45));y+=h}
    if(n<5)volume(v(x,ground(x,z),z).add(polar(a+.9,.48)),.34,.08,.46,inks[floor(r(0,8))],a+1.7)
    for(let k=0;k<4;k++){const p=polar(r(0,tau),r(.5,1.5));if(trail(x+p.x,z+p.z)>1.1)sheet(x+p.x,z+p.z,r(0,tau),r(.22,.32))}
  }
  // Rope ladders hang from the rooms over the walk.
  for(const [x,z,rise,a] of [[-20,51,11,.9],[32,24,13,-2.2]]){
    const e=polar(a+PI/2,1),o=v(x,ground(x,z)+rise,z).add(polar(a,3.35)),floorY=ground(o.x,o.z)+.6
    if(trail(o.x,o.z)<1.6)continue
    const at=(q,t)=>o.clone().addScaledVector(e,q).add(polar(a,.35*sin(t*2.6))).setY(o.y+(floorY-o.y)*t)
    for(const q of [-.24,.24])s.sweep(0xa98c5e,[0,.2,.4,.6,.8,1].map(t=>at(q,t)),.028,4)
    for(let i=1,n=floor((o.y-floorY)/.42);i<n;i++)s.sweep(0x7a4a30,[at(-.29,i/n),at(.29,i/n)],.032,5)
  }
  const props=new T.Mesh(s.geometry(),surface(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),ctx,{key:'returns',pools:true,warm:.7}))
  props.name='Returned books and pages';props.castShadow=props.receiveShadow=true;scene.add(props)

  // One old giant came down beside the walk and is going back to soil.
  {
    const wood=timber(),from=v(6.9,0,68.2),to=v(11.6,0,63.4),line=[]
    for(let i=0;i<=8;i++){const p=from.clone().lerp(to,i/8);p.y=ground(p.x,p.z)+.34+.05*sin(i*1.7);line.push(p)}
    wood.limb(line,line.map((_,i)=>.62-.02*i+.03*sin(i*2.3)),mobile?10:16,.7,3)
    // Hollow at the near end: a pale broken rim round a dark throat.
    wood.limb([line[0].clone().lerp(line[1],-.04),line[0].clone().lerp(line[1],.03)],[.61,.47],mobile?10:16,.95,5)
    wood.limb([line[0].clone().lerp(line[1],.02),line[1],line[2]],[.47,.42,.06],mobile?10:16,-1,5)
    wood.limb([line[5],line[5].clone().add(v(.5,.8,.7)),line[5].clone().add(v(.7,1.35,1.3))],[.24,.17,.05],7,.6,8)
    const g=wood.geometry(),n=g.attributes.position.count;g.setAttribute('lume',new T.BufferAttribute(new Float32Array(n*2).fill(.12),2))
    const log=new T.Mesh(g,surface(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),ctx,barkStuff))
    log.name='Fallen giant';log.castShadow=log.receiveShadow=true;scene.add(log)
    for(const i of [1,3,5,7])block(line[i].x,line[i].z,.6)
  }

  // Loose pages ride the draught between the rooms. The shader does the flying.
  {
    const g=new T.PlaneGeometry(.3,.42,3,1),m=surface(new T.MeshLambertMaterial({side:T.DoubleSide,emissive:0x2c2418}),ctx,{key:'pages',pools:true,warm:1.2,vertex:`
      vec3 o=instanceMatrix[3].xyz;float k=o.x*3.1+o.z*1.7,age=time*.11+k;
      float roll=sin(age*7.+k)*.9,turn=age*2.4+sin(age*3.)*1.2;
      transformed.z+=.09*cos(position.x*7.+time*3.+k);
      transformed.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*transformed.yz;
      transformed.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*transformed.xz;
      transformed+=vec3(2.6*sin(age*1.3),1.1*sin(age*2.1+k),2.6*cos(age*1.1+k));`})
    const spots=[]
    for(let i=0;i<(mobile?34:62);i++){
      const x=i%4?r(-9,9):r(-34,34),z=i%4?r(4,68):r(-20,40)
      spots.push([x,ground(x,z)+(i%3?r(2.6,7):r(6,17)),z,0,r(.8,1.35),i%5?0xd9c8a2:0xb89f74])
    }
    scatter('Pages on the draught',g,m,spots)
  }
  return null
}
