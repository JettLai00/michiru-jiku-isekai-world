import * as T from 'three'

// The mason's yard for the vault. Every solid part of the hall is cut here and
// merged into one mesh with one shader, and everything that only shines (dust,
// flames, light shafts) into a second. Two draw calls for the whole place.
const {sin,cos,abs,min,max,PI,sqrt,hypot}=Math,tau=PI*2
export const wall=0,paving=1,dressed=2,brass=3,crystal=4,cloth=5,glow=6,seal=7,heaven=8,frieze=9
export const vec=(...p)=>new T.Vector3(...p)
const Y=vec(0,1,0)
export const place=(x,y,z,yaw=0,tilt=0,roll=0,s=1)=>new T.Matrix4().compose(vec(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,roll,'YXZ')),vec(s,s,s))
// A frame whose x runs along a wall, y climbs and z points into the room.
export const face=(o,u,n)=>new T.Matrix4().makeBasis(u,Y,n).setPosition(o)

// Collect parts. A part is {p,n,r,i}: positions, normals, a surface coordinate
// in metres that the shader carves by, and triangles.
export function yard(floorY){
  const pos=[],nor=[],tint=[],craft=[],run=[],index=[],color=new T.Color(),v=vec(),m=vec(),normal=new T.Matrix3()
  const a=vec(),b=vec(),c=vec()
  let count=0
  function add(part,kind,hue,at,{shine=0,seed=0,ao=1,shift=0}={}){
    const base=count,{p,n,r,i}=part
    color.set(hue)
    if(at)normal.getNormalMatrix(at)
    for(let k=0;k<p.length;k+=3){
      v.set(p[k],p[k+1],p[k+2]);m.set(n[k],n[k+1],n[k+2])
      if(at){v.applyMatrix4(at);m.applyMatrix3(normal)}
      m.normalize()
      pos.push(v.x,v.y,v.z);nor.push(m.x*127,m.y*127,m.z*127,0)
      tint.push(255*sqrt(color.r),255*sqrt(color.g),255*sqrt(color.b),255)
      // Parts standing on the floor sink into its shade.
      const seat=kind===wall||kind===paving||kind===glow||kind===crystal?1:.58+.42*min(1,max(0,v.y-floorY)/.5)
      craft.push(kind,min(255,shine*255),seed*255,255*ao*seat)
      run.push(r[k/3*2]+shift,r[k/3*2+1])
    }
    // Wind each triangle to agree with its normal, so mirrored parts are safe.
    for(let k=0;k<i.length;k+=3){
      const [d,e,f]=[i[k]+base,i[k+1]+base,i[k+2]+base]
      a.fromArray(pos,d*3);b.fromArray(pos,e*3).sub(a);c.fromArray(pos,f*3).sub(a);b.cross(c)
      const s=b.x*(nor[d*4]+nor[e*4]+nor[f*4])+b.y*(nor[d*4+1]+nor[e*4+1]+nor[f*4+1])+b.z*(nor[d*4+2]+nor[e*4+2]+nor[f*4+2])
      if(s<0)index.push(d,f,e);else index.push(d,e,f)
    }
    count+=p.length/3
  }
  function finish(material,name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.BufferAttribute(new Int8Array(nor),4,true))
    g.setAttribute('tint',new T.BufferAttribute(new Uint8Array(tint),4,true))
    g.setAttribute('craft',new T.BufferAttribute(new Uint8Array(craft),4))
    g.setAttribute('run',new T.Float32BufferAttribute(run,2))
    g.setIndex(index)
    const mesh=new T.Mesh(g,material);mesh.name=name
    return mesh
  }
  return {add,finish}
}

// The same parts as plain geometry, for props with their own material.
export function solid({p,n,i}){
  const g=new T.BufferGeometry(),a=vec(),b=vec(),c=vec(),d=vec(),index=[]
  for(let k=0;k<i.length;k+=3){
    a.fromArray(p,i[k]*3);b.fromArray(p,i[k+1]*3).sub(a);c.fromArray(p,i[k+2]*3).sub(a);b.cross(c)
    d.fromArray(n,i[k]*3).add(c.fromArray(n,i[k+1]*3)).add(c.fromArray(n,i[k+2]*3))
    index.push(i[k],...b.dot(d)<0?[i[k+2],i[k+1]]:[i[k+1],i[k+2]])
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  return g.setIndex(index)
}

// One dressed stone with its arrises taken off. No bevel leaves a plain block.
export function stone(w,h,d,b=.03){
  const part={p:[],n:[],r:[],i:[]},s=[w/2,h/2,d/2],ids={}
  for(let axis=0;axis<3;axis++)for(const g of [-1,1]){
    const u=(axis+1)%3,v=(axis+2)%3
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const q=[0,0,0],n=[0,0,0];q[axis]=g*s[axis];q[u]=i*(s[u]-b);q[v]=j*(s[v]-b);n[axis]=g
      const sign=[0,0,0];sign[axis]=g;sign[u]=i;sign[v]=j
      ids[axis+':'+sign]=part.p.length/3
      part.p.push(...q);part.n.push(...n)
      part.r.push(axis===1?q[0]:axis===0?q[2]:q[0],axis===1?q[2]:q[1])
    }
    const e=part.p.length/3-4;part.i.push(e,e+1,e+2,e,e+2,e+3)
  }
  if(!b)return part
  const at=(axis,...sign)=>ids[axis+':'+sign]
  for(let axis=0;axis<3;axis++){
    const u=(axis+1)%3,v=(axis+2)%3
    for(const i of [-1,1])for(const j of [-1,1]){
      const f=[0,0,0],e=[0,0,0];f[u]=e[u]=i;f[v]=e[v]=j;f[axis]=-1;e[axis]=1
      const [k,l,m,n]=[at(u,...f),at(u,...e),at(v,...e),at(v,...f)]
      part.i.push(k,l,m,k,m,n)
    }
  }
  for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1])part.i.push(at(0,i,j,k),at(1,i,j,k),at(2,i,j,k))
  return part
}

// Pull a moulding along a path. Frames give an origin and the two directions
// of the profile. Soft bends in the profile share a normal, hard ones do not.
export function sweep(profile,frames,crease=.62){
  const cols=[],seg=[]
  let s=0
  for(let j=0;j<profile.length-1;j++){
    const x=profile[j+1][0]-profile[j][0],y=profile[j+1][1]-profile[j][1],l=hypot(x,y)||1
    seg.push([y/l,-x/l,l])
  }
  const blend=(a,b)=>{const x=a[0]+b[0],y=a[1]+b[1],l=hypot(x,y)||1;return [x/l,y/l]}
  seg.forEach((g,j)=>{
    for(const e of [0,1]){
      const near=seg[j+(e?1:-1)]
      const n=near&&near[0]*g[0]+near[1]*g[1]>1-crease?blend(g,near):g
      cols.push([...profile[j+e],n[0],n[1],s+e*g[2]])
    }
    s+=g[2]
  })
  const part={p:[],n:[],r:[],i:[]},n=cols.length,v=vec()
  frames.forEach(({o,x,y,l},f)=>{
    for(const c of cols){
      v.copy(o).addScaledVector(x,c[0]).addScaledVector(y,c[1]);part.p.push(v.x,v.y,v.z)
      v.set(0,0,0).addScaledVector(x,c[2]).addScaledVector(y,c[3]);part.n.push(v.x,v.y,v.z)
      part.r.push(l,c[4])
    }
    if(f)for(let j=0;j<n;j+=2){const a=(f-1)*n+j,b=f*n+j;part.i.push(a,b,b+1,a,b+1,a+1)}
  })
  return part
}
export const round=(n,r=1,from=0,to=tau)=>Array.from({length:n+1},(_,i)=>{
  const a=from+(to-from)*i/n
  return {o:vec(),x:vec(sin(a),0,cos(a)),y:Y,l:a*r}
})
export const line=(a,b,x,y=Y)=>[{o:a,x,y,l:0},{o:b,x,y,l:a.distanceTo(b)}]
// An arch in the xy plane, half width a, springing at y=0 and rising b.
export function arch(a,b,n,leg=0){
  const out=[];let l=0
  const push=(x,y,nx,ny)=>{const o=vec(x,y,0);if(out.length)l+=o.distanceTo(out.at(-1).o);out.push({o,x:vec(nx,ny,0),y:vec(0,0,1),l})}
  if(leg)push(-a,-leg,-1,0)
  for(let i=0;i<=n;i++){const t=PI-PI*i/n,h=hypot(cos(t)/a,sin(t)/b);push(a*cos(t),b*sin(t),cos(t)/a/h,sin(t)/b/h)}
  if(leg)push(a,-leg,1,0)
  return out
}
// A half-round, from (x0,y0) to (x1,y1), swelling by r along the normal.
export const bead=(x0,y0,x1,y1,r,n=5)=>Array.from({length:n+1},(_,i)=>{
  const t=i/n,k=sin(t*PI)*r,l=hypot(x1-x0,y1-y0)
  return [x0+(x1-x0)*(.5-.5*cos(t*PI))+(y1-y0)/l*k,y0+(y1-y0)*(.5-.5*cos(t*PI))-(x1-x0)/l*k]
})
// Any curved surface. Normals come from the surface itself.
export function sheet(nu,nv,at,scale=[1,1]){
  const part={p:[],n:[],r:[],i:[]},e=1e-3
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const u=i/nu,v=j/nv,p=vec(...at(u,v))
    const x=vec(...at(u+e,v)).sub(vec(...at(u-e,v))),y=vec(...at(u,v+e)).sub(vec(...at(u,v-e)))
    part.p.push(p.x,p.y,p.z);part.n.push(...x.cross(y).normalize().toArray());part.r.push(u*scale[0],v*scale[1])
    if(i&&j){const c=j*(nu+1)+i,d=c-nu-1;part.i.push(d-1,d,c,d-1,c,c-1)}
  }
  return part
}
// A flat face with openings cut through it.
export function plate(outline,holes=[]){
  const s=new T.Shape(outline.map(p=>new T.Vector2(...p)))
  for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))))
  const g=new T.ShapeGeometry(s),p=[...g.attributes.position.array],r=[]
  for(let k=0;k<p.length;k+=3)r.push(p[k],p[k+1])
  const part={p,n:p.map((_,k)=>k%3===2?1:0),r,i:[...g.index.array]}
  g.dispose();return part
}
export const opening=(u,a,sill,spring,rise,n)=>[[u-a,sill],[u+a,sill],...Array.from({length:n+1},(_,i)=>[u+a*cos(PI*i/n),spring+rise*sin(PI*i/n)])]

// Six broad facets, and a narrow polished edge between each pair. The edge
// blends its neighbours' normals, so it catches light as a cut gem does.
export function shard(length,r,rng,fine=true){
  const part={p:[],n:[],r:[],i:[]},shoulder=.7+.14*rng(),lean=[(rng()-.5)*r,(rng()-.5)*r],twist=rng()*tau
  const widths=Array.from({length:6},()=>.86+.28*rng())
  const ring=(h,scale,shift,ny)=>{
    const id=part.p.length/3
    for(let j=0;j<6;j++)for(const e of [-1,1]){
      const mid=twist+j*tau/6,a=mid+e*tau/12*(fine?.84:.93),q=r*scale*(widths[j]+widths[(j+e+6)%6])/2
      part.p.push(q*cos(a)+lean[0]*shift,h,q*sin(a)+lean[1]*shift)
      const f=sqrt(1-ny*ny);part.n.push(f*cos(mid),ny,f*sin(mid));part.r.push(h/length,j+(e+1)*.25)
    }
    return id
  }
  const join=(a,b)=>{for(let j=0;j<12;j++){const k=(j+1)%12;part.i.push(a+j,a+k,b+k,a+j,b+k,b+j)}}
  const top=length*shoulder
  const b0=ring(0,.8,0,-.04),b1=ring(top,1,0,-.04)
  join(b0,b1)
  const slope=r/hypot(r,length-top)
  const t0=ring(top+(fine?length*.022:0),.955,.03,slope),t1=ring(length,.07,1,slope)
  if(fine)join(b1,t0)
  join(t0,t1)
  return part
}

// Lamps and crystals are gathered once into two small volumes. Each cell holds
// the mean direction of the light and its strength, so a hundred lights cost
// the shader two texture reads. The hall mirrors in x, so half of it is kept.
export const box={x:12,y:9,z:-27.5,h:9,d:52.5}
export function bake(lights,mobile){
  const step=mobile?.75:.5,nx=Math.round(box.x/step),ny=Math.round(box.h/step),nz=Math.round(box.d/step),zone=z=>z>11?0:z<-6.5?2:1
  const fields=['warm','cool'].map(tone=>{
    const data=new Uint8Array(nx*ny*nz*4),list=lights.filter(l=>l.tone===tone).flatMap(l=>l.x?[l,{...l,x:-l.x}]:[l])
    let k=0
    for(let c=0;c<nz;c++)for(let b=0;b<ny;b++)for(let a=0;a<nx;a++,k+=4){
      const x=(a+.5)*step,y=box.y+(b+.5)*step,z=box.z+(c+.5)*step
      let u=0,v=0,w=0,sum=0
      for(const l of list){
        const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz
        if(d2>l.r*l.r)continue
        let open=1
        // Light passes between chambers only through the doorways.
        for(const door of [11,-6.5])if((z-door)*(l.z-door)<0){
          const t=(z-door)/(z-l.z),gx=abs(x+dx*t),gy=y+dy*t
          open*=(1-T.MathUtils.smoothstep(gx,2.2,2.9))*(1-T.MathUtils.smoothstep(gy,14,15))
        }
        if(!open)continue
        const q=1-d2/(l.r*l.r),e=l.power*open*q*q/(d2+.7),n=1/sqrt(d2+.05)
        u+=dx*n*e;v+=dy*n*e;w+=dz*n*e;sum+=e
      }
      const m=sum>0?127/sum:0
      data[k]=128+u*m;data[k+1]=128+v*m;data[k+2]=128+w*m;data[k+3]=min(255,255*sqrt(sum/4))
    }
    const t=new T.Data3DTexture(data,nx,ny,nz)
    t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true
    return t
  })
  return {warm:fields[0],cool:fields[1]}
}

const declare=`
flat varying vec4 vCraft;varying vec3 vTint,vAt,vOut;varying vec2 vRun;
uniform sampler2D grain;uniform highp sampler3D warmVol,coolVol;uniform float beat;
float pick(vec2 p){return fract(sin(dot(p,vec2(41.31,289.17)))*4375.85);}
float inside_(float d,float w){return 1.-smoothstep(-w,w,d);}
// Coursed blocks of uneven height and length. Returns a number for the block,
// the joint, the distance to it, and how the arris leans.
vec3 ashlar(vec2 q,vec2 size,float rough,float px,out vec2 lean){
  float y=q.y/size.y,r=floor(y);
  #define COURSE(k) ((k)+.3*(pick(vec2(k,3.7))-.5))
  if(y<COURSE(r))r-=1.;else if(y>COURSE(r+1.))r+=1.;
  float x=q.x/size.x+.5*mod(r,2.)+.31*pick(vec2(r,9.1)),c=floor(x);
  #define PERPEND(k) ((k)+.42*(pick(vec2(k,r*1.7+.3))-.5))
  if(x<PERPEND(c))c-=1.;else if(x>PERPEND(c+1.))c+=1.;
  vec4 d=vec4(x-PERPEND(c),PERPEND(c+1.)-x,y-COURSE(r),COURSE(r+1.)-y)*size.xxyy+rough;
  float a=min(d.x,d.y),b=min(d.z,d.w),e=min(a,b),w=max(px,.004);
  float fade=1.-smoothstep(.02,.09,px);
  lean=vec2((d.x<d.y?1.:-1.)*(1.-smoothstep(.008,.05,a)),(d.z<d.w?1.:-1.)*(1.-smoothstep(.008,.05,b)))*fade;
  return vec3(pick(vec2(c,r)),(1.-smoothstep(.011-w,.011+w*1.5,e))*min(1.,.022/w+.25),e);
}
// A star of n rays, each split into a lit and a shaded half.
vec2 star(vec2 p,float n,float outer,float inner){
  float s=6.28318/n,a=mod(atan(p.x,p.y)+s*.5,s)-s*.5,l=length(p);
  vec2 q=l*vec2(cos(a),abs(sin(a))),e=inner*vec2(cos(s*.5),sin(s*.5))-vec2(outer,0.);
  return vec2((e.y*(q.x-outer)-e.x*q.y)/length(e),sign(a));
}
float carving(vec2 p){
  // Stars alternate with crescent moons.
  vec2 m=p-vec2(p.x>0.?.46:-.46,0.);
  return max(inside_(star(p,8.,.2,.085).x,.022),inside_(max(length(m)-.17,.145-length(m-vec2(.07,.045))),.014));
}
vec4 lamp(highp sampler3D field,vec3 p){
  vec4 c=texture(field,vec3(abs(p.x)/${box.x.toFixed(1)},(p.y-${box.y.toFixed(1)})/${box.h.toFixed(1)},(p.z-(${box.z.toFixed(1)}))/${box.d.toFixed(1)}));
  c.xyz=c.xyz*2.-1.;c.x*=clamp(p.x*4.,-1.,1.);c.a*=c.a*4.;c.a/=1.+.3*c.a;return c;
}
// Painted light: two soft steps over a wrapped fill.
float form(vec3 n,vec4 l){
  float d=length(l.xyz),c=dot(n,l.xyz)/max(d,.08);
  float step_=.16+.2*smoothstep(-.75,.1,c)+.34*smoothstep(.02,.22,c)+.36*smoothstep(.5,.72,c);
  return l.a*mix(.6,step_,smoothstep(.05,.7,d));
}
const vec3 flame=vec3(1.,.46,.15),gleam=vec3(.2,.74,.92);
`
const surface=`
  int kind=int(vCraft.x+.5);float shine=vCraft.y/255.,seed=vCraft.z/255.,shade=vCraft.w/255.;
  vec2 q=vRun;if(kind==2||kind==3)q+=seed*vec2(37.,19.);
  vec2 spread=fwidth(vRun);float px=max(spread.x,spread.y);
  vec3 tone=vTint*vTint,base=tone,light_=vec3(0.);vec2 lean=vec2(0.);
  float metal=0.,gloss=0.,glass=0.;
  float n1=texture2D(grain,q*.083+.13).r,n2=texture2D(grain,q*.41).r;
  vec2 g2=vec2(texture2D(grain,q*.41+vec2(.005,0.)).r,texture2D(grain,q*.41+vec2(0.,.005)).r)-n2;
  #ifdef FINE
    float n3=texture2D(grain,q*1.73+.4).r;
    vec2 g3=vec2(texture2D(grain,q*1.73+vec2(.4045,.4)).r,texture2D(grain,q*1.73+vec2(.4,.4045)).r)-n3;
  #else
    float n3=n2;vec2 g3=vec2(0.);
  #endif
  float high=vAt.y-9.;
  if(kind==0||kind==8){
    vec2 edge;vec3 b=ashlar(q,kind==0?vec2(1.16,.6):vec2(.94,.52),(n2-.5)*.05-.035*smoothstep(.55,.72,n1)*smoothstep(.5,.62,n2),px,edge);
    base*=(.62+.7*b.x)*(.78+.44*n2)*mix(vec3(1.1,.95,.98),vec3(.88,1.04,1.1),fract(b.x*7.31));
    // Broken corners show paler, unweathered stone.
    base*=1.+.5*smoothstep(.55,.66,n2)*(1.-smoothstep(.015,.11,b.z));
    base*=1.-.72*b.y;
    lean=edge*.6-g2*6.5-g3*3.;
    if(kind==0){
      float run_=texture2D(grain,vec2(q.x*.31,q.y*.022)).r;
      float damp=smoothstep(.5,.78,n1+.46*exp(-high*1.25))+.65*smoothstep(.54,.66,run_)*smoothstep(.2,4.,high);
      damp=min(damp,1.);
      base*=mix(vec3(1.),vec3(.5,.62,.64),damp);gloss=.42*damp;
      base+=vec3(.012,.05,.045)*damp*smoothstep(.5,.6,n2)*exp(-high*.6);
      lean*=1.-.35*damp;
    }else{
      // Gold stars set into the painted vault.
      vec2 g=q/vec2(1.12,.98);float row=floor(g.y);g.x+=.5*mod(row,2.);vec2 id=vec2(floor(g.x),row);
      float big=pick(id+4.1);vec2 at=(fract(g)-.5)*vec2(1.12,.98);
      vec2 s=star(at,8.,.1+.12*big,.036+.03*big);float on=inside_(s.x,max(px,.004))*step(.12,big);
      base=mix(base*vec3(.62,.72,1.2),vec3(.83,.56,.2),on);metal=on;gloss=on*.5;lean=mix(lean,vec2(0.),on*.8);
      light_+=on*vec3(.95,.7,.33)*(.16+.12*sin(beat*(.6+big)+big*40.));
    }
  }else if(kind==1){
    vec2 p=vAt.xz,edge;float mid=vAt.z>0.?18.:-20.,hall=vAt.z>11.?9.5:vAt.z<-6.5?12.:3.,side=abs(p.x);
    vec2 c=p-vec2(0.,mid);float r=length(c),aa=max(px*.8,.003);
    float disc=hall>4.?1.-step(3.86,r):0.,path=1.-smoothstep(1.2,1.5,side);
    vec2 s=disc>.5?vec2(atan(c.x,c.y)*(r<2.6?2.:3.4),r-(r<2.6?.86:2.72)):q+vec2(0.,side<1.38?7.3:0.);
    vec3 b=ashlar(s,disc>.5?vec2(1.26,.98):side<1.38?vec2(1.31,1.02):vec2(1.02,.78),(n2-.5)*.045,px,edge);
    float worn=max(path,disc*.8);
    base*=(.66+.6*b.x)*(.8+.4*n2)*mix(vec3(1.09,.96,.98),vec3(.9,1.03,1.08),fract(b.x*5.7))*(1.+.34*worn);
    base*=1.+.7*smoothstep(.56,.66,n2)*(1.-smoothstep(.01,.09,b.z))*(1.-.5*worn);
    base*=1.-mix(.7,.52,worn)*b.y;
    if(disc>.5)edge=vec2(0.);
    lean=edge*mix(.42,.2,worn)-g2*mix(7.,2.6,worn)-g3*mix(2.6,.8,worn);
    float wet=smoothstep(.5,.6,n1+.1*(1.-path)-.03);
    base*=1.-.42*wet;gloss=mix(.2,.36,worn)+.5*wet;lean*=1.-.75*wet*(1.-b.y);
    // Inlays lie flush in the stone. Feet have worn them where the path runs.
    float inlay=1e3,enamel=1e3,ivory_=1e3,half_=1.;
    if(hall>4.){
      inlay=min(inlay,abs(abs(side-hall+1.35)-.36)-.024);
      vec2 d=vec2(side-hall+1.35,mod(p.y,1.52)-.76);enamel=star(d,4.,.42,.09).x;
    }
    if(disc<.5){inlay=min(inlay,abs(side-1.38)-.034);if(hall<4.)inlay=min(inlay,abs(side-1.27)-.009);}
    if(hall>4.&&r<4.2){
      inlay=min(inlay,min(abs(r-3.8)-.042,min(abs(r-2.76)-.03,abs(r-1.02)-.02)));
      enamel=min(enamel,abs(r-2.55)-.036);
      float t=6.28318/16.,a=mod(atan(c.x,c.y)+t*.5,t)-t*.5;
      vec2 k=star(vec2(r*sin(a),r*cos(a)-3.28),4.,.38,.075);if(k.x<ivory_){ivory_=k.x;half_=k.y;}
      vec2 g=star(c,8.,2.36,.8),h=star(c*mat2(.9239,-.3827,.3827,.9239),8.,1.74,.62);
      if(g.x<.0){base=mix(base*1.5,vec3(.2,.165,.115)*(.7+.6*n2),.5+.5*g.y);inlay=min(inlay,abs(g.x)-.014);lean*=.5;}
      else if(h.x<0.){base*=mix(vec3(.45,.8,1.05),vec3(.75,1.5,1.7),.5+.5*h.y);inlay=min(inlay,abs(h.x)-.012);}
      if(r>2.8&&r<3.76)base*=vec3(.62,.66,.8);
    }
    float lost=smoothstep(.57,.62,n2+.05*path)*.85;
    float on=inside_(inlay,aa)*(1.-lost),gem=inside_(enamel,aa)*(1.-lost*.6),bone=inside_(ivory_,aa)*(1.-lost*.7);
    float lip=(1.-smoothstep(0.,.022+aa,abs(min(inlay,min(enamel,ivory_)))))*(1.-smoothstep(.01,.04,px));
    base*=1.-.45*lip;
    base=mix(base,vec3(.78,.62,.4)*mix(.55,1.,.5+.5*half_)*(.7+.6*n2),bone);
    base=mix(base,mix(vec3(.5,.27,.07),vec3(.05,.17,.15),smoothstep(.5,.62,n1)*.7)*(.65+.8*n3),on);
    metal=on;gloss=mix(gloss,.62,on);lean=mix(lean,-g3*2.,max(on,gem));
    base=mix(base,vec3(.03,.2,.21),gem);light_+=gem*vec3(.05,.52,.5)*(.62+.14*sin(beat*.8+vAt.z*.7));
    // Shade gathers where the floor meets a wall.
    float gap=min(hall-.37-side,hall>4.?min(vAt.z>0.?24.63-p.y:p.y+27.13,1e3):1e3);
    shade*=.5+.5*smoothstep(-.1,.9,gap);
  }else if(kind==2){
    base*=(.8+.4*n2)*(.86+.34*seed)*(1.+.3*smoothstep(.56,.68,n2));
    lean=-g2*3.4-g3*2.2;
    if(shine>.01){
      // Drums and voussoirs: beds cross the length of the piece.
      float t=q.x/(shine*2.),k=floor(t),e=min(fract(t),1.-fract(t))*shine*2.+(n2-.5)*.02,w=max(px,.004);
      base*=(.8+.42*pick(vec2(k,seed)))*(1.-.62*(1.-smoothstep(.007-w,.007+w*1.5,e))*min(1.,.02/w+.2));
      lean.x+=(fract(t)<.5?1.:-1.)*.4*(1.-smoothstep(.006,.035,e))*(1.-smoothstep(.02,.08,px));
    }
    base*=1.-.3*smoothstep(.52,.66,n1);gloss=.16+.2*smoothstep(.5,.66,n1);
    base+=vec3(.0,.02,.018)*exp(-high*1.5)*smoothstep(.45,.6,n1);
  }else if(kind==3){
    float old=smoothstep(.46,.62,n1+.3*(1.-shade))*smoothstep(.4,.56,n2);
    base=mix(base*(.5+.6*n3),vec3(.03,.11,.1),old*.7);
    metal=1.-.6*old;gloss=.74-.5*old;lean=-g2*1.6-g3*1.4;light_+=tone*shine*.5;
  }else if(kind==4){
    glass=1.;gloss=.9;base=tone*tone*.12;
  }else if(kind==5){
    // Heavy woven cloth, brass thread along the hem and one worked star.
    float u=vRun.x,v=vRun.y,weave=.5+.5*sin(u*430.)*sin(v*430.);
    base*=(.75+.5*n2)*mix(1.,.82+.36*weave,1.-smoothstep(.002,.007,px));
    vec2 s=star(vec2(u,v-1.3),8.,.23,.09);float hem=min(abs(abs(u)-.27)-.013,min(abs(v-.12)-.018,abs(v-2.28)-.03));
    float on=max(inside_(s.x,max(px,.003)),inside_(hem,max(px,.003)));
    base=mix(base,vec3(.6,.36,.12)*(.8+.4*weave),on);metal=on*.5;gloss=on*.35;
  }else if(kind==6){
    light_=tone*shine*4.*(.8+.4*n3);base*=.2;
  }else if(kind==7){
    // The seal. Moons cross a dark enamel ring, runes are cut into the brass
    // around it, and the heart is a window onto a deep and starry tide.
    float r=length(vRun),a=atan(vRun.x,vRun.y),aa=max(px,.003);
    base=vec3(.27,.135,.045)*(.75+.5*n3);metal=.85;gloss=.5;lean=-g2*.5-g3*.5;
    // Turned metal shines in two opposite fans.
    base*=.55+.9*pow(abs(cos(a+.6)),6.)+.35*pow(abs(cos(a*2.-.5)),8.);
    if(r<1.6){
      metal=0.;gloss=.85;lean=vec2(0.);
      float deep=smoothstep(1.6,.1,r),swell=sin(r*9.-beat*.5+3.*texture2D(grain,vRun*.06+beat*.004).r*4.+a);
      base=vec3(.01,.02,.06);
      light_=mix(vec3(.012,.03,.13),vec3(.02,.3,.4),deep*.8+.12*swell);
      vec2 cell=floor(vRun*7.),f=fract(vRun*7.)-.5;float k=pick(cell);
      light_+=step(.62,k)*vec3(.7,.95,1.)*exp(-dot(f,f)*90.)*(.6+.4*sin(beat*(.7+k)+k*50.));
      float tide=abs(fract(r*2.4-beat*.03)-.5);light_+=vec3(.02,.2,.22)*(1.-smoothstep(0.,.06+aa,tide))*deep;
    }else if(r>1.74&&r<2.44){
      metal=0.;gloss=.6;base=vec3(.012,.035,.09)*(.7+.6*n2);lean=vec2(0.);
      float t=6.28318/8.,id=floor(a/t+.5),b=a-id*t;vec2 m=vec2(r*sin(b),r*cos(b)-2.09);
      float moon=inside_(length(m)-.235,aa),phase=mod(id+8.,8.),cover=inside_(length(m-vec2((phase-4.)*.13,0.))-.24,aa);
      float lit=phase==0.?1.:phase==4.?0.:1.-cover;
      base=mix(base,vec3(.72,.6,.42),moon*lit);light_=moon*lit*vec3(.7,.62,.42)*.42+moon*(1.-lit)*vec3(.0,.07,.09);
      float ring=inside_(abs(length(m)-.27)-.012,aa);base=mix(base,vec3(.6,.36,.12),ring);metal=ring;
      light_+=vec3(.0,.035,.05);
    }else if(r>2.62&&r<3.16){
      float t=6.28318/40.,id=floor(a/t),b=(fract(a/t)-.5)*t*2.9,y=r-2.89,k=pick(vec2(id,2.));
      // Each rune is a stem with one of four signs.
      float mark=abs(b-(k-.5)*.08)-.014,sign_=floor(k*4.);vec2 m=vec2(b,y-.06*(fract(k*9.)-.5));
      mark=min(mark,sign_<1.?abs(length(m-vec2(0.,.08))-.06)-.012:sign_<2.?max(abs(m.y-abs(m.x)*.9)-.016,abs(b)-.1):sign_<3.?max(min(abs(m.y-.07),abs(m.y+.06))-.012,abs(b)-.085):max(abs(m.y+m.x*.7)-.015,abs(b)-.1));
      mark=max(mark,abs(y)-.19);
      float cut_=inside_(mark,aa),bed=inside_(mark-.022,aa+.012);base*=1.-.85*bed;metal*=1.-bed;
      light_+=cut_*vec3(.05,.95,.88)*(.7+.4*sin(a*3.-beat*.6));
    }
  }else if(kind==9){
    // A carved course: stars between breaking waves.
    vec2 g=vec2(mod(q.x,.92)-.46,q.y-.27);
    float h=carving(g),e=.012;
    lean=-vec2(carving(g+vec2(e,0.))-h,carving(g+vec2(0.,e))-h)*1.5*(1.-smoothstep(.02,.07,px))-g2*5.;
    float gilt=h*(1.-smoothstep(.44,.6,n2+.2*n1));
    base=mix(base*(.55+.5*n2)*(.7+.5*h),vec3(.62,.38,.13),gilt*.85);metal=gilt*.8;gloss=gilt*.5;
  }
  if(glass<.5){base*=mix(.55,1.,shade);}
  diffuseColor.rgb=base*mix(1.,.45,metal);
`
const turn=`
  vec3 up_=normalize(vOut),bent=up_;
  {
    vec3 dx=dFdx(vAt),dy=dFdy(vAt);vec2 rx=dFdx(vRun),ry=dFdy(vRun);float det=rx.x*ry.y-rx.y*ry.x;
    vec3 t=(dx*ry.y-dy*rx.y)*sign(det),b=(dy*rx.x-dx*ry.x)*sign(det);
    float k=dot(t,t)*dot(b,b);
    if(k>0.)bent=normalize(up_-lean.x*t*inversesqrt(dot(t,t))-lean.y*b*inversesqrt(dot(b,b)));
  }
  normal=normalize((viewMatrix*vec4(bent,0.)).xyz);
`
const relight=`
  {
    vec3 eye=normalize(cameraPosition-vAt),from=vAt+up_*.32,back=reflect(-eye,bent);
    vec4 w=lamp(warmVol,from),c=lamp(coolVol,from);
    float flick=1.+.07*sin(beat*6.1+floor(vAt.z*.2)*2.3)+.045*sin(beat*13.7+vAt.z*.3);w.a*=flick;
    vec3 fill=mix(vec3(.05,.045,.1),vec3(.085,.115,.24),bent.y*.5+.5);
    // Firelight finds the brown in blue stone, so lamps read as amber, not pink.
    vec3 earth=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.4,.4,.2))*vec3(1.3,1.05,.66),.66);
    outgoingLight+=shade*(diffuseColor.rgb*(fill*FILL+gleam*form(bent,c)*COOL)+earth*flame*form(bent,w)*WARM);
    if(gloss>.02){
      // Polished surfaces find their surroundings in the same two volumes.
      vec3 far=from+back*mix(.7,2.2,gloss);vec4 we=lamp(warmVol,far),ce=lamp(coolVol,far);
      float fres=pow(1.-max(dot(bent,eye),0.),4.),tight=mix(5.,48.,gloss*gloss);
      float hw=max(dot(back,w.xyz)/max(length(w.xyz),.2),0.),hc=max(dot(back,c.xyz)/max(length(c.xyz),.2),0.);
      vec3 around=flame*(we.a*.42*flick+w.a*1.5*smoothstep(.35,.65,pow(hw,tight)))*WARM+gleam*(ce.a*.42+c.a*1.2*smoothstep(.35,.65,pow(hc,tight)))*COOL+fill*.35;
      vec3 f0=mix(vec3(.05),base*1.7,metal);
      outgoingLight+=around*shade*mix(f0,vec3(1.),fres*(.35+.4*gloss))*gloss*(1.+.35*metal);
    }
    if(glass>.5){
      // Light enters at the root, gathers along inner planes and leaves by the
      // polished edges.
      float tall=clamp(vRun.x,0.,1.),facing=abs(dot(bent,eye));
      vec3 deep=vAt-eye*(.16+.1*facing);
      float vein=texture2D(grain,(deep.xy+deep.zy*vec2(.7,.3))*.55+seed).r,plane_=smoothstep(.5,.54,vein)-smoothstep(.56,.62,vein);
      float facet=pick(floor(bent.xz*9.+bent.y*5.+.5)),root=pow(1.-tall,1.7);
      vec3 inner=mix(tone*tone*.3,tone*.8,.08+.5*root+.42*facet+.16*smoothstep(.72,1.,tall));
      inner+=tone*plane_*.3+mix(tone,vec3(.75,1.,1.),.55)*pow(1.-facing,3.)*.4;
      inner+=vec3(.6,.95,1.)*smoothstep(.8,.93,dot(back,normalize(vec3(.35,.8,.45))))*.4;
      inner+=vec3(.05,.3,.34)*root;
      inner*=1.3;totalEmissiveRadiance+=inner*shine*(.94+.06*sin(beat*.9+seed*30.))*shade;
      outgoingLight+=inner*shine*(.94+.06*sin(beat*.9+seed*30.))*shade;
    }
  }
`
export function masonry({tex,clock,mobile},fields,still){
  const m=new T.MeshLambertMaterial({color:0xffffff})
  // The shared light still adds contact shade, the travellers' shadow and ink.
  m.userData.bump=0;m.warmVol=fields.warm;m.coolVol=fields.cool
  m.customProgramCacheKey=()=>'vault-masonry'+(mobile?'-lite':'')
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{grain:{value:tex??null},warmVol:{value:fields.warm},coolVol:{value:fields.cool},beat:still||!clock?{value:0}:clock})
    s.vertexShader='attribute vec4 tint,craft;attribute vec2 run;flat varying vec4 vCraft;varying vec3 vTint,vAt,vOut;varying vec2 vRun;\n'+
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCraft=craft;vTint=tint.rgb;vRun=run;vAt=position;vOut=normal;')
    s.fragmentShader=(mobile?'':'#define FINE\n')+'#define WARM 3.7\n#define COOL 1.6\n#define FILL .62\n'+declare+s.fragmentShader
      .replace('#include <color_fragment>',surface)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>'+turn)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=light_;')
      // The lamps are already in the volumes. Point lights only serve actors.
      .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('NUM_POINT_LIGHTS > 0','0 > 1'))
      .replace('#include <opaque_fragment>',relight+'#include <opaque_fragment>')
  }
  return m
}

// Everything made of light alone. Kinds: 0 shaft, 1 mote, 2 halo, 3 flame.
export function radiance({clock,tex,scene},still){
  const at=[],corner=[],form=[],tint=[],index=[],c=new T.Color()
  function add(kind,x,y,z,w,h,hue,power=1,seed=0){
    const b=at.length/3;c.set(hue).multiplyScalar(power)
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){at.push(x,y,z);corner.push(u,v);form.push(kind,w,h,seed);tint.push(c.r,c.g,c.b)}
    index.push(b,b+1,b+2,b,b+2,b+3)
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [k,list,n] of [['position',at,3],['corner',corner,2],['form',form,4],['tint',tint,3]])g.setAttribute(k,new T.Float32BufferAttribute(list,n))
    g.setIndex(index)
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      uniforms:{beat:clock??{value:0},grain:{value:tex??null},haze:{value:scene.fog.density},pace:{value:still?0:1}},
      vertexShader:`attribute vec2 corner;attribute vec4 form;attribute vec3 tint;
        varying vec2 at;varying vec3 hue;varying vec4 kind;uniform float beat,haze,pace;
        void main(){
          at=corner;kind=form;hue=tint;vec3 p=position;float t=beat*pace,k=form.x,s=form.w;
          if(k>.5&&k<1.5){
            // Dust turns slowly as it sinks, then starts again at the top.
            p.x+=.55*sin(t*.11+s*61.)+.2*sin(t*.31+s*17.);p.z+=.55*cos(t*.13+s*37.);
            p.y=9.2+mod(p.y-9.2-t*(.035+.05*s),6.6);
          }
          vec3 look=cameraPosition-p;float d=length(look);look/=d;
          vec3 side=normalize(cross(vec3(0.,1.,0.),look)),up=k<.5||k>2.5?vec3(0.,1.,0.):cross(look,side);
          float w=form.y*(k<.5?mix(1.35,.62,corner.y*.5+.5):1.);
          if(k>2.5)w*=.94+.12*sin(t*9.+s*40.);
          p+=side*corner.x*w+up*(corner.y*form.z);
          // A halo stands a little in front of its flame, clear of the bowl.
          if(k>1.5)p+=look*(k<2.5?.3:.03);
          hue*=exp(-d*d*haze*haze);
          if(k<.5)hue*=smoothstep(1.5,5.5,d);
          if(k>.5&&k<1.5)hue*=smoothstep(.5,1.6,d)*smoothstep(26.,9.,d)*(.45+.55*sin(t*(.6+s)+s*90.));
          if(k>1.5&&k<2.5)hue*=smoothstep(.6,3.,d);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`varying vec2 at;varying vec3 hue;varying vec4 kind;uniform float beat,pace;uniform sampler2D grain;
        void main(){
          float t=beat*pace,k=kind.x,s=kind.w,a;vec3 c=hue;
          if(k<.5){
            float n=texture2D(grain,vec2(at.x*.05+s+t*.0011,at.y*.012+t*.0016)).r;
            float ray=texture2D(grain,vec2(at.x*.09+s,.3+at.y*.003+t*.0008)).r;
            a=pow(max(0.,1.-at.x*at.x),1.7)*smoothstep(-1.,-.35,at.y)*smoothstep(1.,.86,at.y)*(.35+.65*smoothstep(.36,.62,ray))*(.45+1.1*n);
          }else if(k<1.5)a=exp(-dot(at,at)*4.5)*(1.-smoothstep(.7,1.,length(at)));
          else if(k<2.5){float r=length(at);a=max(0.,1.-r);a=a*a*(.55+.9*a);a*=1.+.08*sin(t*6.3+s*31.);}
          else{
            // Tongues tear away as they climb. Three flat steps of colour.
            float y=at.y*.5+.5,n=texture2D(grain,vec2(at.x*.05+s,y*.07-t*.055)).r,m=texture2D(grain,vec2(at.x*.11+s*2.,y*.13-t*.11)).r;
            float x=at.x+(n-.48)*2.6*y;
            float edge=.74*sqrt(max(0.,y+.05))*pow(max(0.,1.-y),.62)*1.55-abs(x)-(1.-m)*.5*y;
            float outer=smoothstep(0.,.07,edge),mid=smoothstep(.17,.25,edge),heart=smoothstep(.36,.46,edge);
            c=vec3(1.5,.3,.035)*outer+vec3(1.3,.8,.12)*mid+vec3(.9,1.1,.62)*heart;a=1.;
          }
          c*=a;
          #ifdef TONE_MAPPING
            // Performance mode adds these after the film curve. Hold them back.
            c*=c/(c+.24);
          #endif
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`})
    const mesh=new T.Mesh(g,m);mesh.name='Vault light';mesh.frustumCulled=false;mesh.renderOrder=4
    return mesh
  }
  return {add,finish}
}
