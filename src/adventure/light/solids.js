import * as T from 'three'
import {brush,wells,lay,paint,crowd} from './ink.js'

// Tongues of fire and petals of light. Each one stands on the ground, leans
// and curls over its tip.
export function petals(layer,uniforms,limit){
  const rows=9,cols=4,geometry=new T.InstancedBufferGeometry(),at=[],index=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)at.push(i/cols*2-1,j/rows,0)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;index.push(a,a+1,b,b,a+1,b+1)}
  geometry.setAttribute('position',new T.Float32BufferAttribute(at,3));geometry.setIndex(index)
  const material=paint(wells+`uniform float clock;attribute vec4 spot,form,tint,more;varying vec2 vAt;flat varying vec4 vTint;flat varying float vKind;
    void main(){
      float s=position.y,x=position.x,lean=form.z,k=abs(form.w)<.01?.01:form.w,b=lean+k*s;
      vec2 mid=vec2((cos(lean)-cos(b))/k,(sin(b)-sin(lean))/k)*form.x;
      float wide=mix(sin(3.14159*pow(s*.94+.05,more.y)),1.-s*.7,more.x)*form.y;
      vec3 away=vec3(sin(spot.w),0.,cos(spot.w)),across=vec3(away.z,0.,-away.x);
      float cup=(1.-x*x)*wide*.34,sway=more.x*s*s*sin(clock*9.+tint.w*40.-s*3.)*.12*form.x;
      vec3 p=spot.xyz+away*(mid.x+cos(b)*cup)+vec3(0.,mid.y-sin(b)*cup,0.)+across*(x*wide+sway);
      dip(tint.x);vAt=vec2(x,s);vTint=tint;vKind=more.x;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,brush+`varying vec2 vAt;flat varying vec4 vTint;flat varying float vKind;
    void main(){
      float x=vAt.x,s=vAt.y,d=abs(x),seed=vTint.w,cover;vec3 light;
      float n=texture2D(ink,vec2(x*.2+seed,s*.42-clock*(.15+.65*vKind)+seed*3.)).r,hair=texture2D(ink,vec2(s*.3+seed-clock*(.1+.6*vKind),x*.22+seed)).g;
      if(vKind>.5){
        // Fire: whole at the root, torn into licks at the tip.
        float body=(1.-d*d)*1.1-s*.72+(n-.5)*.95+(hair-.5)*.25,a=smoothstep(.12,.5,body)*smoothstep(0.,.1,s);
        float heat=clamp(body*.85-s*.18,0.,1.);vec2 b=burn(n,vTint.z);
        light=(ramp(.16+heat*.82)*a*1.2)*b.x+c2*b.y*a*.8;cover=a*.55*b.x;
      }else{
        // A petal: a clear skin, bright veins and a burning edge.
        float in_=smoothstep(1.,.93,d),edge=bell(d-.9,.06),vein=bell(d-.0,.05)*(1.-s),a=in_*(.18+.5*hair*hair+.3*s)*smoothstep(0.,.15,s);vec2 b=burn(n*.6+hair*.4,vTint.z);
        light=(ramp(.26+.3*s+.25*hair)*a*1.1+c3*edge*.4*smoothstep(.1,.6,s)+c2*vein*.4)*b.x+c2*b.y*in_*.5;cover=(a*.6+edge*.2)*b.x;
      }
      float keep=vTint.y*room(.3)*shy(.8,3.);light*=keep;cover*=keep;
      ${lay}
    }`,uniforms)
  const list=crowd(layer,geometry,['spot','form','tint','more'],limit,material,22,'Light • petals'),{data}=list
  return {...list,
    // "flame" turns a petal into a tongue. "full" moves its widest part.
    put(pal,x,y,z,yaw,tall,wide,lean,curl,alpha=1,wear=0,seed=0,flame=0,full=.72){
      if(!list.room()||tall<=.01||alpha<=0||wear>=1)return
      const o=list.next()
      data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=yaw
      data[o+4]=tall;data[o+5]=wide;data[o+6]=lean;data[o+7]=curl
      data[o+8]=pal;data[o+9]=alpha;data[o+10]=wear;data[o+11]=seed;data[o+12]=flame;data[o+13]=full
    }}
}

// Cut crystals: a six-sided spear with a shoulder and a point. Every face is
// flat, so each one catches the light at its own moment.
export function crystals(layer,uniforms,limit){
  const geometry=new T.InstancedBufferGeometry(),at=[],edge=[],flat=[],six=Math.PI/3
  const ring=(i,r,s)=>[Math.cos(i*six)*r,s,Math.sin(i*six)*r]
  const face=(a,b,c)=>{
    at.push(...a,...b,...c);edge.push(1,0,0,0,1,0,0,0,1)
    const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];flat.push(...n,...n,...n)
  }
  for(let i=0;i<6;i++){
    const a=ring(i,.62,0),b=ring(i+1,.62,0),c=ring(i,1,.68),d=ring(i+1,1,.68)
    face([0,-.16,0],a,b);face(a,c,b);face(b,c,d);face(c,[0,1,0],d)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(at,3));geometry.setAttribute('edge',new T.Float32BufferAttribute(edge,3));geometry.setAttribute('flatly',new T.Float32BufferAttribute(flat,3))
  const material=paint(wells+`attribute vec3 edge,flatly;attribute vec4 spot,way,tint;attribute float spin;varying vec3 vEdge,vEye,vN;varying float vUp;flat varying vec4 vTint;
    void main(){
      vec3 up=normalize(way.xyz+vec3(1e-5)),x=normalize(cross(abs(up.y)>.98?vec3(1.,0.,0.):vec3(0.,1.,0.),up)),z=cross(x,up);
      float s=sin(spin),c=cos(spin),L=max(spot.w,.001),W=max(way.w,.001);vec3 p=position,n=flatly;p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;
      vec3 q=spot.xyz+(x*p.x+z*p.z)*W+up*p.y*L;vN=(x*n.x+z*n.z)*L+up*n.y*W;
      vEye=cameraPosition-q;vEdge=edge;vUp=position.y;dip(tint.x);vTint=tint;
      gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    }`,brush+`varying vec3 vEdge,vEye,vN;varying float vUp;flat varying vec4 vTint;
    void main(){
      vec3 n=normalize(vN+1e-6),e=normalize(vEye);float k=abs(dot(n,e)),rim=1.-k,g=min(vEdge.x,min(vEdge.y,vEdge.z)),w=fwidth(g);
      vec3 glance=reflect(-e,n);float sun=power(max(dot(glance,normalize(vec3(-.5,.7,-.4))),0.),14.),sky=glance.y*.5+.5;
      float net=texture2D(ink,vEdge.xy*.35+vTint.w+glance.xz*.12).a,line=1.-smoothstep(.012,.03+w,g);
      vec2 b=burn(texture2D(ink,vEdge.yz*.5+vTint.w).r,vTint.z);
      vec3 light=ramp(.2+.26*sky+.24*rim+.2*vUp+.16*net)*.82+c3*(sun*.8+line*.3+power(max(vUp,0.),5.)*.35)+c2*rim*rim*.45;
      light=light*b.x+c3*b.y*.5;float cover=.8*b.x,keep=vTint.y*room(.12)*shy(.5,2.);light*=keep;cover*=keep;
      ${lay}
    }`,uniforms)
  const list=crowd(layer,geometry,['spot','way','tint'],limit,material,23,'Light • crystals'),{data}=list
  geometry.setAttribute('spin',new T.InterleavedBufferAttribute(geometry.attributes.spot.data,1,12))
  return {...list,
    // Rooted at a place, pointing along a direction, so long and so wide.
    put(pal,x,y,z,dx,dy,dz,long,wide,alpha=1,wear=0,seed=0,spin=0){
      if(!list.room()||long<=.005||alpha<=0||wear>=1)return
      const o=list.next()
      data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=long;data[o+4]=dx;data[o+5]=dy;data[o+6]=dz;data[o+7]=wide
      data[o+8]=pal;data[o+9]=alpha;data[o+10]=wear;data[o+11]=seed;data[o+12]=spin
    }}
}
