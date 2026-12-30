import * as T from 'three'
import {tracks} from './network.js'
import {fieldOf,matter} from './road-forest.js'

const TAU=Math.PI*2
function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function plant(kind,seed){
  const r=random(seed),p=[],colors=[],indices=[],c=new T.Color()
  function v(x,y,z,col,light=1){
    const i=p.length/3;p.push(x,y,z);c.set(col).multiplyScalar(light).toArray(colors,colors.length);return i
  }
  function tri(a,b,c){indices.push(a,b,c)}
  function quad(a,b,c,d){tri(a,b,d);tri(b,c,d)}
  // Folded blade, with a raised midrib and a curved tip.
  function blade(x,y,z,a,len,rise,w,col){
    const dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx
    const root=v(x,y,z,col,.42)
    const l=v(x+dx*len*.46+sx*w,y+rise*.69,z+dz*len*.46+sz*w,col,.82)
    const m=v(x+dx*len*.47,y+rise*.77,z+dz*len*.47,col,1.09)
    const q=v(x+dx*len*.46-sx*w,y+rise*.69,z+dz*len*.46-sz*w,col,.68)
    const tip=v(x+dx*len,y+rise,z+dz*len,col,1.05)
    tri(root,l,m);tri(root,m,q);tri(l,tip,m);tri(m,tip,q)
  }
  function stem(x,z,h,col){
    const rows=[]
    for(let j=0;j<2;j++){
      const row=[]
      for(let k=0;k<3;k++){
        const a=k*TAU/3
        row.push(v(x+Math.cos(a)*.013,j*h,z+Math.sin(a)*.013,col,.62+j*.3))
      }
      rows.push(row)
    }
    for(let k=0;k<3;k++)quad(rows[0][k],rows[1][k],rows[1][(k+1)%3],rows[0][(k+1)%3])
  }
  const green=kind===1?0x76ad65:kind===2?0x6b9858:0x7da34f
  if(kind===0||kind===3){
    for(let j=0;j<5;j++){
      const a=r()*TAU,d=r()*.49,x=Math.cos(a)*d,z=Math.sin(a)*d
      for(let k=0;k<5;k++){
        blade(x,-.07,z,k*TAU/5+r()*.4,.16+r()*.19,.20+r()*.29,.031+r()*.025,green)
      }
    }
    if(kind===3)for(let j=0;j<3;j++){
      const x=(r()-.5)*.8,z=(r()-.5)*.8,h=.48+r()*.27
      stem(x,z,h,0x9caa59)
      for(let k=0;k<3;k++)blade(x,h-.10+k*.041,z,k*2.4,.045,.077,.022,0xe3bb77)
    }
  }else if(kind===1){
    // Arched fern fronds with paired pinnae along the rachis.
    for(let j=0;j<7;j++){
      const a=j*TAU/7+r()*.18,dx=Math.cos(a),dz=Math.sin(a),len=.42+r()*.23
      for(let k=1;k<=5;k++){
        const t=k/6,x=dx*len*t,z=dz*len*t,y=-.04+Math.sin(t*1.8)*.39
        const size=(1-t*.72)*.20
        for(const sign of [-1,1])blade(x,y,z,a+sign*1.03,size,.052,size*.22,green)
      }
      blade(0,-.05,0,a,len,.32,.012,0x98b974)
    }
  }else if(kind===4){
    // A low woody shrub with arching shoots and paired oval leaves.
    for(let j=0;j<6;j++){
      const a=j*TAU/6+r()*.4,dx=Math.cos(a),dz=Math.sin(a)
      const reach=.24+r()*.22,h=.42+r()*.22
      blade(0,-.07,0,a,reach,h,.019,0x806b42)
      for(let k=1;k<=3;k++){
        const t=k/3,x=dx*reach*t,z=dz*reach*t,y=-.05+h*t
        for(const side of [-1,1])blade(x,y,z,a+side*.9,.12+r()*.08,.075,.052,0x79a35e)
      }
    }
  }else{
    // Low flowering shrubs and small, cupped wildflowers.
    for(let j=0;j<5;j++){
      const a=j*TAU/5,x=Math.cos(a)*.34,z=Math.sin(a)*.34
      for(let k=0;k<4;k++)blade(x,-.05,z,k*TAU/4,.17,.17+r()*.12,.055,green)
      const h=.34+r()*.23
      stem(x,z,h,green)
      const petal=0xffffff
      const petals=kind===5?6:kind===6?8:5
      const length=kind===5?.077:kind===6?.135:.11
      const cup=kind===5?.105:kind===6?.018:.046
      for(let k=0;k<petals;k++){
        const b=k*TAU/petals+a,dx=Math.cos(b),dz=Math.sin(b),sx=-dz,sz=dx
        const root=v(x,h-.018,z,petal,.69)
        const l=v(x+dx*length*.67+sx*.034,h+cup*.59,z+dz*length*.67+sz*.034,petal,.95)
        const tip=v(x+dx*length,h+cup,z+dz*length,petal,1)
        const q=v(x+dx*length*.67-sx*.034,h+cup*.59,z+dz*length*.67-sz*.034,petal,.83)
        quad(root,l,tip,q)
      }
      for(let k=0;k<5;k++){
        const b=k*TAU/5,n=(k+1)*TAU/5
        tri(v(x,h+.026,z,0xffcd65),v(x+Math.cos(b)*.03,h+.01,z+Math.sin(b)*.03,0xffba45),
          v(x+Math.cos(n)*.03,h+.01,z+Math.sin(n)*.03,0xffba45))
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere()
  return g
}
const petals=[0xf2c4d6,0xf6c66e,0xbfa8f0,0xb5dcec,0x8fd3bd,0xf0a673,0xe6dc8a,0xa9a8ee,0xd8627c,0xf0946a,0xf0d27a,0xcfe8f7,0xf7b3cb,0xa9dcc0]
const herbs=[0x86a552,0xb29a4c,0x6f8b82,0x84ab7e,0x74a679,0xa3a552,0x8cab52,0x6d8490,0x7d5560,0x8d5f48,0xa3a24d,0x9dbbc4,0x8bad6e,0x5f8c66]

// Companions of the verge: patches share a species, with irregular gaps.
export function understory(world){
  const {ground,overland:f,clock,mobile}=world,field=fieldOf(world)
  const r=random(894153),reach=mobile?46:78
  // Greens and petals take different dyes. White paint marks a petal.
  const green=matter('herb',{side:T.DoubleSide,alphaTest:.01,flat:true,uniforms:{gale:clock},vertexHead:'uniform float gale;',
    dye:`float petal=1.-step(.001,abs(color.r-color.g)+abs(color.g-color.b));
      vec3 dye=vec3(1.);
      #ifdef USE_INSTANCING_COLOR
        dye=instanceColor;
      #endif
      vColor=vec4(mix(mix(vec3(dot(color,vec3(.3,.6,.1))),color,.35)*dye*2.3,color*dye,petal),1.);`,
    vertex:`#ifdef USE_INSTANCING
        vec3 anchor=instanceMatrix[3].xyz;
        float cover=1.-smoothstep(${(reach*.68).toFixed(1)},${reach.toFixed(1)},distance(cameraPosition,anchor));
        cover*=smoothstep(.7,1.9,distance(cameraPosition,anchor));
        transformed.x+=sin(gale*1.65+anchor.x*.19+anchor.z*.13+position.x)*.05*max(position.y,0.);
        transformed*=cover;
      #endif`})
  const kinds=[0,1,2,3,4,5,6].map(k=>{
    const g=plant(k,741+k*127),n=g.attributes.normal
    // Light every plant from above, with a little of its own form.
    for(let i=0;i<n.count;i++){const x=n.getX(i)*.35,y=Math.abs(n.getY(i))*.35+.8,z=n.getZ(i)*.35,l=Math.hypot(x,y,z);n.setXYZ(i,x/l,y/l,z/l)}
    return field.kind('Verge plants '+k,{lods:[[[g,green]]],reach})
  })
  const c=new T.Color(),d=new T.Color()
  function add(x,z,k,scale){
    if(Math.abs(x)>f.width/2-3||Math.abs(z)>f.depth/2-3)return
    const y=ground(x,z),id=f.biome[f.cell(x,z)]
    if(y<1.5||f.way(x,z)<2.5+scale*.4||f.steep(x,z)>.75)return
    if(k===2)k=[2,5,6][(id+Math.floor(r()*3))%3]
    c.set([2,5,6].includes(k)?petals[id]:herbs[id]).lerp(d.set(petals[(id+5)%14]),[2,5,6].includes(k)?r()*.2:0).multiplyScalar(.84+r()*.28)
    field.add(kinds[k],{x,y:y-.02,z,size:scale,yaw:r()*TAU,color:c})
  }
  for(const {points} of tracks)for(let i=3;i<points.length-3;i+=2){
    const p=points[i],q=points[i+1],dx=q.x-p.x,dz=q.z-p.z
    for(const side of [-1,1]){
      if(r()<(mobile?.5:.22))continue
      const offset=3+r()**1.7*17,x=p.x-dz*offset*side,z=p.z+dx*offset*side
      const pick=r(),k=pick<.3?0:pick<.5?1:pick<.76?2:pick<.88?3:4
      for(let j=0,n=2+Math.floor(r()*4);j<n;j++){
        const a=r()*TAU,d=.25+r()*1.5
        add(x+Math.cos(a)*d,z+Math.sin(a)*d,k,.6+r()*.62)
      }
    }
  }
  return ()=>{}
}
