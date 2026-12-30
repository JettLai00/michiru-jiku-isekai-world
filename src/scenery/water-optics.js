import * as T from 'three'

// The red and green channels are the partial derivatives of a periodic
// wave field. Pack crest height and a caustic network into the same fetch.
// The mip chain filters the slopes before evaluating reflection and glints.
function rippleTile(){
  const n=256,values=new Uint8Array(n*n*4),lut=new Float32Array(n)
  const heights=new Float32Array(n*n)
  let seed=445
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<n;i++)lut[i]=Math.sin(2*Math.PI*i/n)
  for(let k=0;k<36;k++){
    const a=(roll()-.5)*1.42+(k%4===0?1.15:0)
    const freq=5+k*.89,dx=Math.round(freq*Math.sin(a)),dy=Math.round(freq*Math.cos(a))
    const step=roll()*255|0,scale=6/freq
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)heights[j*n+i]+=scale*lut[(step+dx*i+dy*j)&255]
  }
  const nodes=Array.from({length:144},()=>[.14+roll()*.72,.14+roll()*.72])
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=i+n*j
    const sx=heights[j*n+((i-1)&255)]-heights[j*n+((i+1)&255)]
    const sy=heights[((j-1)&255)*n+i]-heights[((j+1)&255)*n+i]
    const byte=t=>Math.max(0,Math.min(255,Math.round(t)))
    const x=i*12/n+sx*.055,y=j*12/n+sy*.055
    let first=10,second=10
    for(let v=Math.floor(y)-1;v<=Math.floor(y)+1;v++)for(let u=Math.floor(x)-1;u<=Math.floor(x)+1;u++){
      const q=nodes[(u+12)%12+12*((v+12)%12)],d=(x-u-q[0])**2+(y-v-q[1])**2
      if(d<first){second=first;first=d}else if(d<second)second=d
    }
    const gap=Math.sqrt(second)-Math.sqrt(first)
    values[4*k]=byte(128+64*sx)
    values[4*k+1]=byte(128+47*sy)
    values[4*k+2]=byte(128+19*heights[k])
    values[4*k+3]=byte(196*Math.exp(-gap*gap*211)+59*Math.exp(-gap*gap*23))
  }
  const texture=new T.DataTexture(values,n,n)
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.generateMipmaps=texture.needsUpdate=true
  return texture
}

// Slice the actual banks, pier footings and rocks at the water plane once.
// A distance transform gives continuous distances in metres on either side
// of each contour, including the gaps between adjacent piers.
function bathymetry(scene,level,terrain,chart,w,h,accept){
  const n=w*h,data=new Uint8Array(n*2),shore=new Float32Array(n)
  const dx=chart.z/w,dz=chart.w/h,diag=Math.hypot(dx,dz)
  shore.fill(32)
  for(let i=0;i<n;i++)data[i*2+1]=255
  if(terrain)for(let j=0;j<h;j++){
    const z=(j+.5)*dz+chart.y
    if(Math.abs(z)>136)continue
    for(let i=0;i<w;i++){
      const x=(i+.5)*dx+chart.x
      if(Math.abs(x)>136)continue
      const d=level-terrain(x,z),k=j*w+i
      if(d<=0)shore[k]=0
      data[2*k+1]=Math.min(255,Math.max(0,d*85))
    }
  }
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3()
  function edge(out,u,v){
    return out.copy(u).lerp(v,-u.y/(v.y-u.y))
  }
  scene.traverseVisible(m=>{
    if(!m.isMesh||m.isInstancedMesh||!m.material.isMeshLambertMaterial||!accept(m))return
    m.updateWorldMatrix(true,false)
    const attr=m.geometry.attributes.position,indices=m.geometry.index?.array
    const count=indices?indices.length:attr.count
    const source=attr.array,M=m.matrixWorld,e=M.elements
    const upright=e[1]===0&&e[9]===0&&e[5]===1&&e[13]===level
    for(let i=0;i<count;i+=3){
      const ia=indices?indices[i]:i,ib=indices?indices[i+1]:i+1,ic=indices?indices[i+2]:i+2
      if(upright){
        const s=source[ia*3+1]>=0
        if((source[ib*3+1]>=0)===s&&(source[ic*3+1]>=0)===s)continue
      }
      a.fromBufferAttribute(attr,ia).applyMatrix4(M);a.y-=level
      b.fromBufferAttribute(attr,ib).applyMatrix4(M);b.y-=level
      c.fromBufferAttribute(attr,ic).applyMatrix4(M);c.y-=level
      if((a.y>=0)===(b.y>=0)){
        if((a.y>=0)===(c.y>=0))continue
        edge(p,c,a);edge(q,c,b)
      }else{
        edge(p,a,b)
        if((a.y>=0)===(c.y>=0))edge(q,b,c)
        else edge(q,a,c)
      }
      const x0=(p.x-chart.x)/dx,z0=(p.z-chart.y)/dz,x1=(q.x-chart.x)/dx,z1=(q.z-chart.y)/dz
      const steps=Math.ceil(1.76*Math.hypot(x1-x0,z1-z0))||1
      for(let j=0;j<=steps;j++){
        const x=Math.floor(x0+(x1-x0)*j/steps),z=Math.floor(z0+(z1-z0)*j/steps)
        if(x>=0&&x<w&&z>=0&&z<h)shore[z*w+x]=0
      }
    }
  })
  for(const d of [1,-1])for(let j=d>0?1:h-2;j>=0&&j<h;j+=d){
    for(let x=d>0?1:w-2;x>0&&x<w-1;x+=d){
      const i=x+j*w,k=i-d*w
      shore[i]=Math.min(shore[i],shore[i-d]+dx,shore[k]+dz,shore[k-1]+diag,shore[k+1]+diag)
    }
  }
  for(let i=0;i<n;i++)data[i*2]=Math.round(shore[i]*255/32)
  const texture=new T.DataTexture(data,w,h,T.RGFormat)
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter
  texture.generateMipmaps=texture.needsUpdate=true
  return texture
}

export function optics(world,level,bounds,w,h,terrain,accept=()=>true){
  const chart=new T.Vector4(...bounds)
  const uniforms={chart:{value:chart},waves:{value:rippleTile()},contact:{value:null},detail:{value:1}}
  function bake(){
    uniforms.contact.value=bathymetry(world.scene,level,terrain,chart,w,h,accept)
  }
  function quality(){
    const mode=world.party?.quality?.()
    return uniforms.detail.value=mode==='smooth'?0:world.mobile&&mode!=='detail'?.5:1
  }
  quality()
  return {uniforms,bake,quality}
}

export function surfaceGrid(half,steps,stretch=.16){
  const g=new T.PlaneGeometry(2,2,steps,steps).rotateX(-Math.PI/2),p=g.attributes.position
  const bend=x=>half*x*(stretch+(1-stretch)*x*x)
  for(let i=0;i<p.count;i++)p.setXYZ(i,bend(p.getX(i)),0,bend(p.getZ(i)))
  g.computeBoundingSphere();g.boundingSphere.radius+=4
  return g
}

export const waterCode=`
  uniform sampler2D waves,contact;
  uniform vec4 chart;
  uniform float detail;
  vec2 bankDepth(vec2 p){
    vec2 uv=(p-chart.xy)/chart.zw;
    float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
    return vec2(32.,3.)*mix(vec2(1.),texture2D(contact,uv).rg,smoothstep(0.,.012,edge));
  }
  // Separate the capillary ripples from the slower, wind-driven trains.
  vec4 waveField(vec2 p,float t){
    mat2 rot=mat2(.8,-.6,.6,.8);
    vec4 a=texture2D(waves,p*.013+vec2(.003,-.017)*t);
    vec4 b=texture2D(waves,rot*p*.033+vec2(-.012,-.024)*t);
    vec2 slope=(a.xy-.5)*.68+((b.xy-.5)*rot)*.42;
    if(detail>.25){
      vec4 c=texture2D(waves,(p*rot)*.092+vec2(.003,.037)*t);
      slope+=rot*(c.xy-.5)*.253;
    }
    return vec4(slope,.61*a.z+.39*b.z,b.w);
  }
  float fresnelWater(vec3 v,vec3 n){
    float f=1.-clamp(dot(v,n),0.,1.);
    return .021+.979*f*f*f*f*f;
  }
  float foamCover(float bank,vec4 wave,float grit,float scale,float t){
    // A thin lace that thickens and tears with each small wave, with one older
    // line left behind it. It never closes into a solid band around the shore.
    float u=bank/scale;
    float tide=.46+.25*sin(t*1.46+wave.z*7.+grit*5.)+.7*(grit-.5)+.6*(wave.z-.5);
    float rim=smoothstep(-.16,.12,u)*(1.-smoothstep(.02,.82,u-tide));
    float froth=smoothstep(.3,.8,wave.w*.8+.62*grit+.3*wave.z);
    float gap=smoothstep(.3,.62,grit+.35*wave.z);
    float backwash=1.-smoothstep(.02,.3,abs(u-1.3-.8*tide));
    return clamp(rim*(.13+.77*froth)*(.4+.6*gap)+.3*backwash*froth*gap,0.,1.);
  }
  vec3 glimmer(vec3 refl,vec3 sun,float wave,float roughness){
    float k=clamp(dot(refl,sun),0.,1.);
    float tight=exp2(-(1.-k)*roughness*1010.);
    float soft=exp2(-(1.-k)*roughness*54.);
    return vec3(1.,.906,.704)*(soft*.198+tight*(.68+3.36*smoothstep(.48,.71,wave)));
  }
`
