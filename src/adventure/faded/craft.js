// The potter's bench for the Faded and the animals. Clay melts simple forms
// into one smooth skin with exact normals. Strands, leaves and turned forms
// are for what is thin. All of it lands in one skinned geometry.
import * as T from 'three'

const {sin,cos,PI,abs,min,max,hypot,sqrt,exp,round}=Math
export const clamp=(x,a=0,b=1)=>min(b,max(a,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const step=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const bell=(x,w)=>exp(-(x*x)/(w*w))
export const hash=n=>{const s=sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)}
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=a=>{const l=hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
export const mirror=p=>[-p[0],p[1],p[2]]
// What hangs on a body follows it, in small steps, so that a slow phone does not make
// it swing up for ever.
export function spring(o,want,dt,k=190,c=15){if(!dt){o.x=want;o.v=0;return}for(let n=Math.ceil(dt/.02),h=dt/n,i=0;i<n;i++){o.v+=((want-o.x)*k-o.v*c)*h;o.x+=o.v*h}}
// Smooth value through rows of [t,value].
export const profile=rows=>t=>{
  let i=0;while(i<rows.length-2&&t>rows[i+1][0])i++
  const [a,x]=rows[i],[b,y]=rows[i+1];return mix(x,y,step(a,b,t))
}
// A smooth path through points, as n+1 steps of even length.
export function path(points,n){
  const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p[0],p[1],p[2])),false,'centripetal')
  c.arcLengthDivisions=max(24,n*3);return c.getSpacedPoints(n).map(p=>[p.x,p.y,p.z])
}
// Grid lines: ticks(fine,from,size,to,size,to...).
export function ticks(fine,...s){
  const out=[s[0]]
  for(let i=1;i<s.length;i+=2){
    const a=s[i-1],b=s[i+1],n=max(1,round((b-a)/s[i]*fine))
    for(let k=1;k<=n;k++)out.push(a+(b-a)*k/n)
  }
  return out
}

const BALL=0,LIMB=1,SLAB=2,STONE=3
export class Clay{
  constructor(k=.04){this.q=[];this.k=k;this.floor=-1e9;this.sole=.02;this.even=true;this.warp=null}
  // Every form has the same fields in the same order, which keeps this quick.
  push({type,c,e=null,r,m=null,k,tone,cut,edge=0,least=0,len=1},bone,both){
    const o={type,c,e,r,m,k,tone,cut,edge,least,len,bone}
    if(!both){this.q.push(o);return this}
    for(const s of [1,-1]){
      const m={...o,bone:bone.replace('*',s>0?'L':'R')}
      if(s<0){m.c=mirror(o.c);if(o.e)m.e=mirror(o.e);if(o.m){const q=o.m;m.m=[q[0],-q[1],-q[2],-q[3],q[4],q[5],-q[6],q[7],q[8]]}}
      this.q.push(m)
    }
    return this
  }
  form(type,bone,c,r,{turn,k=this.k,tone=[0,0,0],cut=false,both=bone.includes('*'),round:edge=0}={}){
    const size=typeof r==='number'?[r,r,r]:r;let m=null
    if(turn){const e=new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn,'YXZ')).elements;m=[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]]}
    return this.push({type,c,r:size,m,k,tone,cut,edge,least:min(...size)},bone,both)
  }
  ball(bone,c,r,o){return this.form(BALL,bone,c,r,o)}
  stone(bone,c,r,o){return this.form(STONE,bone,c,r,o)}
  slab(bone,c,r,o){return this.form(SLAB,bone,c,r,o)}
  limb(bone,a,b,ra,rb,{k=this.k,tone=[0,0,0],cut=false,both=bone.includes('*')}={}){
    const d=sub(b,a);return this.push({type:LIMB,c:a,e:b,r:[ra,rb,0],k,tone,cut,len:dot(d,d)},bone,both)
  }
  // How far one form is from a point.
  one(o,x,y,z){
    let px=x-o.c[0],py=y-o.c[1],pz=z-o.c[2]
    if(o.type===LIMB){
      const dx=o.e[0]-o.c[0],dy=o.e[1]-o.c[1],dz=o.e[2]-o.c[2],h=clamp((px*dx+py*dy+pz*dz)/o.len)
      px-=dx*h;py-=dy*h;pz-=dz*h;return sqrt(px*px+py*py+pz*pz)-o.r[0]-(o.r[1]-o.r[0])*h
    }
    const m=o.m;if(m){const a=m[0]*px+m[1]*py+m[2]*pz,b=m[3]*px+m[4]*py+m[5]*pz;pz=m[6]*px+m[7]*py+m[8]*pz;px=a;py=b}
    const [a,b,c]=o.r
    if(o.type===SLAB){
      const e=o.edge,u=abs(px)-a+e,v=abs(py)-b+e,w=abs(pz)-c+e,U=max(u,0),V=max(v,0),W=max(w,0)
      return sqrt(U*U+V*V+W*W)+min(max(u,v,w),0)-e
    }
    const u=px/a,v=py/b,w=pz/c,uu=u*u,vv=v*v,ww=w*w;let k0=sqrt(uu+vv+ww)
    if(k0<1e-6)return -o.least
    const k1=sqrt(uu/(a*a)+vv/(b*b)+ww/(c*c)),slope=k0/k1
    if(o.type===STONE)k0=.45*k0+.55*sqrt(sqrt(uu*uu+vv*vv+ww*ww))
    return slope*(k0-1)
  }
  at(x,y,z){
    const q=this.q;let d=1e9
    for(let i=0;i<q.length;i++){
      const o=q[i],k=o.k
      let e=this.one(o,x,y,z)
      if(o.cut){e=-e;const h=max(k-abs(d-e),0)/k;d=max(d,e)+h*h*k*.25}
      else{const h=max(k-abs(d-e),0)/k;d=min(d,e)-h*h*k*.25}
    }
    if(this.warp)d+=this.warp(x,y,z)
    const f=this.floor-y,e=this.sole;if(f>d-e){const h=max(e-abs(d-f),0)/e;d=max(d,f)+h*h*e*.25}
    return d
  }
  slope(x,y,z,out){
    const h=.0025,a=this.at(x+h,y-h,z-h),b=this.at(x-h,y-h,z+h),c=this.at(x-h,y+h,z-h),d=this.at(x+h,y+h,z+h)
    const X=a-b-c+d,Y=-a-b+c+d,Z=-a+b-c+d,l=sqrt(X*X+Y*Y+Z*Z)||1
    out[0]=X/l;out[1]=Y/l;out[2]=Z/l;return l/(4*h)
  }
}

export class Model{
  constructor(names,fine=1){
    this.index=Object.fromEntries(names.map((n,i)=>[n,i]));this.fine=fine
    this.p=[];this.n=[];this.t=[];this.k=[];this.si=[];this.sw=[];this.lined=this.idx=[];this.plain=[]
  }
  count(n,least=3){return max(least,round(n*this.fine))}
  // tone: weights of deep, light and accent; what is left is the main dye.
  point(p,n,tone,ao,kind,u,v,flow,bones){
    this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);this.t.push(tone[0],tone[1],tone[2],ao);this.k.push(kind,u,v,flow)
    let sum=0;for(let i=0;i<4;i++)sum+=bones[i]?.[1]??0
    for(let i=0;i<4;i++){
      const b=bones[i],id=b?typeof b[0]==='number'?b[0]:this.index[b[0]]:0
      if(id===undefined)throw Error('No bone '+b[0])
      this.si.push(id);this.sw.push(b?b[1]/sum:0)
    }
    return this.p.length/3-1
  }
  // Dark or tiny parts can do without the drawn line, which saves triangles.
  part(line,make){this.idx=line?this.lined:this.plain;make();this.idx=this.lined}
  // The skin of the clay, cut along grid lines. soft: how far joints blend.
  skin(clay,X,Y,Z,{soft=.03,kind=0,flow=0,tone:paint,hold}={}){
    // Two more lines on every side: a skin that touches the last cell would stay open there.
    [X,Y,Z]=[X,Y,Z].map(g=>{const a=g[1]-g[0],b=g.at(-1)-g.at(-2);return [g[0]-2*a,g[0]-a,...g,g.at(-1)+b,g.at(-1)+2*b]})
    const nx=X.length,ny=Y.length,nz=Z.length,D=new Float32Array(nx*ny*nz),id=(i,j,k)=>(i*ny+j)*nz+k
    const half=clay.even?nx>>1:nx-1
    for(let i=0;i<=half;i++)for(let j=0;j<ny;j++){
      let k=0
      while(k<nz){
        const d=clay.at(X[i],Y[j],Z[k]),o=id(i,j,k);D[o]=d
        // Far from the skin the next few points need no asking.
        const reach=abs(d)*.55;let n=k+1
        while(n<nz&&Z[n]-Z[k]<reach){D[id(i,j,n)]=d;n++}
        k=n
      }
    }
    if(clay.even)for(let i=half+1;i<nx;i++)D.copyWithin(id(i,0,0),id(nx-1-i,0,0),id(nx-1-i,0,0)+ny*nz)
    const cell=new Int32Array(nx*ny*nz).fill(-1),g=[0,0,0],bones=clay.q.filter(o=>!o.cut),near=new Float64Array(bones.length)
    const share=new Float64Array(Object.keys(this.index).length),base=this.p.length/3
    for(let i=0;i<nx-1;i++)for(let j=0;j<ny-1;j++)for(let k=0;k<nz-1;k++){
      let mask=0;const d=[]
      for(let c=0;c<8;c++){const v=D[id(i+(c&1),j+(c>>1&1),k+(c>>2))];d.push(v);if(v<0)mask|=1<<c}
      if(!mask||mask===255)continue
      let x=0,y=0,z=0,n=0
      for(let a=0;a<8;a++)for(const bit of [1,2,4]){
        const b=a|bit;if(b===a||(d[a]<0)===(d[b]<0))continue
        const t=d[a]/(d[a]-d[b]),at=(q,m)=>(a&m?1:0)+((b&m?1:0)-(a&m?1:0))*t
        x+=at(0,1);y+=at(0,2);z+=at(0,4);n++
      }
      const wx=X[i+1]-X[i],wy=Y[j+1]-Y[j],wz=Z[k+1]-Z[k]
      x=X[i]+wx*x/n;y=Y[j]+wy*y/n;z=Z[k]+wz*z/n
      const s=max(.3,clay.slope(x,y,z,g)),far=.4*min(wx,wy,wz)
      for(let r=0;r<2;r++){const e=clamp(clay.at(x,y,z)/s,-far,far);x-=g[0]*e;y-=g[1]*e;z-=g[2]*e}
      if(clay.floor>-1e8&&y<clay.floor+.002)y=clay.floor
      clay.slope(x,y,z,g)
      let least=1e9;for(let q=0;q<bones.length;q++){near[q]=clay.one(bones[q],x,y,z);if(near[q]<least)least=near[q]}
      share.fill(0);const tone=[0,0,0];let sum=0
      for(let q=0;q<bones.length;q++){
        const gap=near[q]-least,o=bones[q];if(gap>soft*6)continue
        share[this.index[o.bone]]+=exp(-gap/soft)
        const w=exp(-gap/.012);sum+=w;tone[0]+=o.tone[0]*w;tone[1]+=o.tone[1]*w;tone[2]+=o.tone[2]*w
      }
      // A sole belongs to its foot alone, or it would slide along with the body.
      const own=hold?.(x,y,z);if(own&&own[1]>0){let s=0;for(let q=0;q<share.length;q++)s+=share[q];for(let q=0;q<share.length;q++)share[q]*=(1-own[1])/s;share[this.index[own[0]]]+=own[1]}
      const all=[];for(let q=0;q<share.length;q++)if(share[q]>.02)all.push([q,share[q]]);all.sort((a,b)=>b[1]-a[1])
      let ao=1;for(const h of [.03,.09]){const e=clay.at(x+g[0]*h,y+g[1]*h,z+g[2]*h);ao-=max(0,h-e)/h*.42}
      const p=[x,y,z],T_=[tone[0]/sum,tone[1]/sum,tone[2]/sum]
      cell[id(i,j,k)]=this.point(p,[g[0],g[1],g[2]],paint?paint(p,g,T_):T_,clamp(ao),kind,0,0,typeof flow==='function'?flow(p):flow,all)
    }
    const quad=(a,b,c,d,flip)=>{
      if(a<0||b<0||c<0||d<0)return
      const q=(u,v)=>{let s=0;for(let e=0;e<3;e++){const r=this.p[u*3+e]-this.p[v*3+e];s+=r*r}return s}
      const t=q(a,c)<=q(b,d)?[a,b,c,a,c,d]:[a,b,d,b,c,d]
      for(let e=0;e<6;e+=3)flip?this.idx.push(t[e],t[e+2],t[e+1]):this.idx.push(t[e],t[e+1],t[e+2])
    }
    for(let i=1;i<nx-1;i++)for(let j=1;j<ny-1;j++)for(let k=1;k<nz-1;k++){
      const o=D[id(i,j,k)]<0,c=(a,b,e)=>cell[id(i-a,j-b,k-e)]
      if(o!==(D[id(i+1,j,k)]<0))quad(c(0,1,1),c(0,0,1),c(0,0,0),c(0,1,0),!o)
      if(o!==(D[id(i,j+1,k)]<0))quad(c(1,0,1),c(1,0,0),c(0,0,0),c(0,0,1),!o)
      if(o!==(D[id(i,j,k+1)]<0))quad(c(1,1,0),c(0,1,0),c(0,0,0),c(1,0,0),!o)
    }
    return this.p.length/3-base
  }
  // A tapering form along points. r(t) is its half width, flat how thin it is
  // across. seat: near this clay its normals melt into the clay's own.
  strand(points,r,{sides=8,flat=1,up=[0,1,0],kind=0,tone=[0,0,0],bone,flow=0,seat,melt=.03,ao=1,wave,floor=-1e9}={}){
    const n=points.length-1,base=this.p.length/3,R=typeof r==='function'?r:()=>r;let last=up
    const g=[0,0,0]
    for(let i=0;i<=n;i++){
      const t=i/n,p=points[i],d=unit(sub(points[min(n,i+1)],points[max(0,i-1)]))
      const want=typeof up==='function'?up(t):last
      let x=sub(want,[d[0]*dot(d,want),d[1]*dot(d,want),d[2]*dot(d,want)]);if(hypot(...x)<1e-4)x=cross(d,[.3,.2,1]);x=unit(x);last=x
      const y=cross(d,x),a=max(1e-5,R(t)),f=typeof flat==='function'?flat(t):flat,b=a*f
      const gap=hypot(...sub(points[min(n,i+1)],points[max(0,i-1)]))||1,lean=clamp(-(R(min(1,t+1/n))-R(max(0,t-1/n)))/gap,-3,3)
      const col=typeof tone==='function'?tone(t):tone,who=typeof bone==='function'?bone(t,p):[[bone,1]]
      for(let s=0;s<=sides;s++){
        const q=s%sides/sides*2*PI,c=cos(q),e=sin(q),w=wave?wave(q,t):1
        const P=add(add(p,x,c*a*w),y,e*b*w);P[1]=max(floor,P[1]);let N=unit(add(unit(add([x[0]*c*f,x[1]*c*f,x[2]*c*f],y,e)),d,lean)),shade=ao
        if(seat){const m=seat.at(P[0],P[1],P[2]);if(m<melt){seat.slope(P[0],P[1],P[2],g);const h=step(0,melt,m);N=unit([mix(g[0],N[0],h),mix(g[1],N[1],h),mix(g[2],N[2],h)]);shade=ao*mix(.72,1,h)}}
        this.point(P,N,col,shade,kind,s/sides,t,typeof flow==='function'?flow(t):flow,who)
      }
    }
    const w=sides+1
    for(let i=0;i<n;i++)for(let s=0;s<sides;s++){
      const a=base+i*w+s,b=a+1,c=a+w,d=c+1
      if(R(i/n)>1e-4)this.idx.push(a,b,c)
      if(R((i+1)/n)>1e-4)this.idx.push(b,d,c)
    }
  }
  // A thin leaf with two faces. fn(u,v) gives the middle, thick(u,v) the half
  // depth. The rim turns outwards, so the drawn line can follow it.
  leaf(nu,nv,fn,{thick=()=>.006,kind=2,tone=[0,0,0],bone,flow=0,ao=()=>1,open=false}={}){
    const w=nu+1,P=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(fn(i/nu,j/nv))
    const at=(i,j)=>P[clamp(j,0,nv)*w+clamp(i,0,nu)],N=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      let c=cross(sub(at(i+1,j),at(i-1,j)),sub(at(i,j+1),at(i,j-1)))
      if(hypot(...c)<1e-9){const k=i<1?1:i>nu-1?nu-1:i;c=cross(sub(at(k+1,j),at(k-1,j)),sub(at(k,j+1),at(k,j-1)))}
      N.push(unit(c))
    }
    for(const side of [1,-1]){
      const base=this.p.length/3
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
        const k=j*w+i,u=i/nu,v=j/nv,p=P[k];let n=N[k],out=[0,0,0]
        if(i===nu)out=add(out,unit(sub(p,at(i-1,j))));if(!open&&i===0)out=add(out,unit(sub(p,at(1,j))))
        if(j===nv)out=add(out,unit(sub(p,at(i,j-1))));if(j===0)out=add(out,unit(sub(p,at(i,1))))
        const rim=hypot(...out)>.01,h=rim?.0012:thick(u,v)
        n=[n[0]*side,n[1]*side,n[2]*side];const q=add(p,n,h);if(rim)n=unit(add(n,unit(out),.9))
        this.point(q,n,typeof tone==='function'?tone(u,v):tone,ao(u,v),kind,u,v,typeof flow==='function'?flow(u,v):flow,typeof bone==='function'?bone(u,v):typeof bone==='string'?[[bone,1]]:bone)
      }
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
        const a=base+j*w+i,b=a+1,c=a+w,d=c+1
        for(const t of (i+j)&1?[[a,b,d],[a,d,c]]:[[a,b,c],[b,d,c]])side>0?this.idx.push(...t):this.idx.push(t[0],t[2],t[1])
      }
    }
  }
  // A turned form round a line: rows of [height,radius] and maybe a hard edge.
  turned(base,dir,rows,sides,{kind=0,tone=[0,0,0],bone,flow=0,shape,ao=1,turn=u=>u*2*PI}={}){
    const d=unit(dir),x=unit(cross(abs(d[2])<.9?[0,0,1]:[1,0,0],d)),y=cross(d,x),start=this.p.length/3,m=rows.length-1,w=sides+1
    for(let j=0;j<=m;j++){
      const [h,r]=rows[j],a=rows[max(0,j-1)],b=rows[min(m,j+1)],dh=b[0]-a[0],dr=b[1]-a[1],l=hypot(dh,dr)||1
      for(let s=0;s<=sides;s++){
        const q=turn(s%sides/sides),k=shape?shape(q,j/m):1,e=[x[0]*cos(q)+y[0]*sin(q),x[1]*cos(q)+y[1]*sin(q),x[2]*cos(q)+y[2]*sin(q)]
        const N=unit(add([e[0]*dh/l,e[1]*dh/l,e[2]*dh/l],d,-dr/l))
        this.point(add(add(base,d,h),e,r*k),N,typeof tone==='function'?tone(j/m,q):tone,ao,kind,s/sides,j/m,flow,typeof bone==='string'?[[bone,1]]:bone)
      }
    }
    for(let j=0;j<m;j++)for(let s=0;s<sides;s++){
      const a=start+j*w+s,b=a+1,c=a+w,e=c+1
      if(rows[j][1]>1e-5)this.idx.push(a,b,c)
      if(rows[j+1][1]>1e-5)this.idx.push(b,e,c)
    }
  }
  // A block with worn edges: the faces stay flat, the bevels turn the light.
  block(c,r,edge,{kind=0,tone=[0,0,0],bone,ao=1}={}){
    const id=[],at=(a,s,u,v)=>id[(a*2+(s>0?1:0))*4+(u>0?1:0)+(v>0?2:0)],tri=(a,b,e,out)=>{const g=i=>[this.p[i*3],this.p[i*3+1],this.p[i*3+2]],n=cross(sub(g(b),g(a)),sub(g(e),g(a)));dot(n,out)>0?this.idx.push(a,b,e):this.idx.push(a,e,b)}
    for(let a=0;a<3;a++)for(const s of [-1,1])for(const v of [-1,1])for(const u of [-1,1]){
      const p=[0,0,0],n=[0,0,0],b=(a+1)%3,e=(a+2)%3;p[a]=s*r[a];p[b]=u*(r[b]-edge);p[e]=v*(r[e]-edge);n[a]=s
      id.push(this.point(add(c,p),n,tone,ao,kind,(u+1)/2,(v+1)/2,0,[[bone,1]]))
    }
    for(let a=0;a<3;a++)for(const s of [-1,1]){
      const n=[0,0,0];n[a]=s;tri(at(a,s,-1,-1),at(a,s,1,-1),at(a,s,1,1),n);tri(at(a,s,-1,-1),at(a,s,1,1),at(a,s,-1,1),n)
      const b=(a+1)%3;for(const u of [-1,1]){const o=[0,0,0];o[a]=s;o[b]=u;const A=at(a,s,u,-1),B=at(a,s,u,1),C=at(b,u,-1,s),D=at(b,u,1,s);tri(A,B,D,o);tri(A,D,C,o)
        for(const v of [-1,1]){const e=[0,0,0];e[a]=s;e[b]=u;e[(a+2)%3]=v;if(a===0)tri(at(0,s,u,v),at(1,u,v,s),at(2,v,s,u),e)}}
    }
  }
  // One worn stone, for where every stone must stand apart from the next.
  pebble(c,r,sides,rows,{kind=5,tone=[0,0,0],bone,floor=-1e9,seed=0,ao=()=>1}={}){
    const start=this.p.length/3,w=sides+1,P=[]
    for(let j=0;j<=rows;j++)for(let s=0;s<=sides;s++){
      const a=j/rows*PI,q=s%sides/sides*2*PI,x=sin(a)*sin(q),y=-cos(a),z=sin(a)*cos(q),k=(x**4+y**4+z**4)**-.25*.55+.45+.045*sin(x*3+seed)*sin(z*4+y*2+seed*2)
      P.push([c[0]+x*k*r[0],max(floor,c[1]+y*k*r[1]),c[2]+z*k*r[2]])
    }
    for(let j=0;j<=rows;j++)for(let s=0;s<=sides;s++){
      const g=(i,k)=>P[clamp(i,0,rows)*w+(k+sides)%sides],p=P[j*w+s],n=j===0?[0,-1,0]:j===rows?[0,1,0]:unit(cross(sub(g(j,s+1),g(j,s-1)),sub(g(j+1,s),g(j-1,s))));if(j&&j<rows&&dot(n,sub(p,c))<0)for(let e=0;e<3;e++)n[e]*=-1
      this.point(p,n,tone,ao(p),kind,s/sides,j/rows,0,[[bone,1]])
    }
    for(let j=0;j<rows;j++)for(let s=0;s<sides;s++){const a=start+j*w+s,b=a+1,e=a+w,f=e+1;if(j)this.idx.push(a,b,e);if(j<rows-1)this.idx.push(b,f,e)}
  }
  finish(){
    const g=new T.BufferGeometry(),f=(name,a,n)=>g.setAttribute(name,new T.BufferAttribute(new Float32Array(a),n))
    f('position',this.p,3);f('normal',this.n,3);f('tone',this.t,4);f('part',this.k,4);f('skinWeight',this.sw,4)
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(this.si),4));g.setIndex(new T.BufferAttribute(new Uint16Array([...this.lined,...this.plain]),1))
    // The line reads the same points through a shorter list.
    const line=new T.BufferGeometry();for(const n of ['position','normal','part','skinWeight','skinIndex'])line.setAttribute(n,g.attributes[n])
    line.setIndex(new T.BufferAttribute(new Uint16Array(this.lined),1))
    return {body:g,line,triangles:(this.lined.length*2+this.plain.length)/3}
  }
}
