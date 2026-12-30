import * as T from 'three'
import {brush,wells,lay,paint,show} from './ink.js'

// Paint on the ground. Each wash is a small net laid over the real slope once,
// when it appears. After that only its few numbers change.
export const ROUND=0,LANE=1,TIDE=2,SUNMARK=3,COMPASS=4,SPLAT=5,CALL=6,POOL=7
export function washes(layer,uniforms,limit,cells){
  const side=cells+1,each=side*side,place=new Float32Array(limit*each*3),at=new Float32Array(limit*each*3),index=[]
  for(let s=0;s<limit;s++)for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const k=s*each+j*side+i;at[k*3]=i/cells*2-1;at[k*3+1]=j/cells*2-1;at[k*3+2]=s
    if(i<cells&&j<cells)index.push(k,k+side,k+1,k+1,k+side,k+side+1)
  }
  const geometry=new T.BufferGeometry(),spots=new T.BufferAttribute(place,3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',spots);geometry.setAttribute('at',new T.BufferAttribute(at,3));geometry.setIndex(index)
  // First four numbers: kind, colour, cover, wear. Last four: progress, a
  // second progress, half length and half width in metres.
  const first=new Float32Array(limit*4),last=new Float32Array(limit*4)
  const material=paint(`#define SLOTS ${limit}\n`+wells+`uniform vec4 washA[SLOTS],washB[SLOTS];attribute vec3 at;varying vec2 vAt;flat varying vec4 A,B;flat varying float vSeed;
    void main(){
      int i=int(at.z+.5);A=washA[i];B=washB[i];vAt=at.xy;vSeed=fract(at.z*.37);dip(A.y);
      vec4 q=viewMatrix*vec4(position,1.);
      // Slide along the line of sight: same place on the picture, but in front
      // of short grass and of the coarser ground below.
      q.xyz*=1.-min(.5,(A.x<1.5?.42:.36)/length(q.xyz));
      gl_Position=A.z>0.?projectionMatrix*q:vec4(2.,2.,2.,1.);
    }`,brush+`varying vec2 vAt;flat varying vec4 A,B;flat varying float vSeed;
    float seg(float x,float p,float q){return clamp((x-p)/(q-p),0.,1.);}
    float side(vec2 p,vec2 a,vec2 b){vec2 e=b-a,q=p-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
    void main(){
      vec2 p=vAt*B.zw,q=vAt;float r=length(p),kind=A.x,k=B.x,cover=0.,g=atan(p.y,p.x+1e-6),turn=g*.159155;vec3 light=vec3(0.);
      float cloud=texture2D(ink,p*.11+vSeed).r;
      if(kind<.5){
        // Danger, round. A thin bright rim, and light that fills up to it.
        float R=B.w/1.12,f=R*k,w=fwidth(r)*1.4,in_=smoothstep(R+w,R-w,r),fill=smoothstep(f+w,f-w,r)*in_;
        float hair=wrap(vec2(r*.1-clock*.18,turn*5.)).g,x=r/R;
        float rim=bell(r-R+.06,.035+w)+.45*bell(r-R*.93,.02+w),lead=bell(r-f+.03,.05+w)*in_,notch=step(.5,fract(turn*24.))*smoothstep(.86,.87,x)*smoothstep(.915,.905,x);
        light=(c2*.8+c3*.25*k)*rim+(c2*.6+c3*.3)*lead+c1*in_*(.2+.45*power(x,4.))+ramp(.26+.26*hair*x)*fill*(.24+.6*hair*x*x)+c2*notch*.45;
        light+=c2*exp(-max(0.,r-R)*9.)*(1.-in_)*.3;cover=in_*.42+fill*.2+rim*.3;
      }else if(kind<1.5){
        // Danger, straight: arrows of light run from the foe to the far end.
        vec2 d2=abs(vec2(p.y,p.x))-vec2(B.w,B.z)/vec2(1.12,1.04)+.25;vec2 m=max(d2,0.);float d=length(m)+min(max(d2.x,d2.y),0.)-.25,w=fwidth(d)*1.4,in_=smoothstep(w,-w,d);
        float run=q.x*.52+.5,fill=smoothstep(k+.004,k-.004,run)*in_,arrow=fract((p.x-abs(p.y)*.8)/1.5-clock*1.1),chev=smoothstep(0.,.5,arrow)*smoothstep(.62,.52,arrow)*smoothstep(-.1,-.35,d);
        float hair=texture2D(ink,vec2(p.x*.05-clock*.5,p.y*.22+vSeed)).g,rim=bell(d+.05,.035+w),lead=bell((run-k)*B.z*2.,.07)*in_;
        light=(c2*.8+c3*.25*k)*rim+(c2*.6+c3*.3)*lead+c1*in_*(.2+.4*smoothstep(-.6,0.,d))+ramp(.26+.3*hair)*fill*(.22+.55*hair)+c2*chev*in_*(.3+.4*k);
        light+=c2*exp(-max(0.,d)*9.)*(1.-in_)*.3;cover=in_*.42+fill*.2+rim*.3;
      }else if(kind<2.5){
        // The tide: light through water, thrown outward behind the wave.
        float R=B.w*.94*k,x=r/max(R,.01),in_=smoothstep(1.,.93,x+(cloud-.5)*.07);
        vec2 f=p*.13+vec2(clock*.02,0.),wob=vec2(cloud*.16);float net=.75*texture2D(ink,f+wob).a+.6*texture2D(ink,f*1.7-wob-vec2(0.,clock*.03)).a,front=bell((r-R*.96),.16+.1*k);
        float back=smoothstep(.15,1.,x);
        light=(ramp(.24+.4*net)*net*(.2+.8*back)*.8+c1*(.14+.2*back))*in_+(c2*.6+c3*.2)*front+c2*bell(r-R*.8,.1)*.3*in_;cover=(.2+.12*back)*in_;
      }else if(kind<3.5){
        // Where the sun came down. Cracks glow, the ground goes dark and cools.
        float R=B.w*.96,cool=B.y,z=R*k,x=r/R,rag=(wrap(vec2(turn*3.,vSeed)).r-.5)*.34+(cloud-.5)*.24,in_=smoothstep(z,z*.72,r+rag*R*.4);
        float part_=smoothstep(.34,.66,texture2D(ink,p*.043+.4).r+.4*(1.-x)-.1),net=texture2D(ink,p*.085+cloud*.16).a*part_,fine=texture2D(ink,p*.23-cloud*.1).a*(.35+.65*part_),hair=wrap(vec2(r*.05-.1*k,turn*4.)).g;
        float crack=max(net,fine*.75*smoothstep(1.,.1,x)),live=power(1.-cool,1.6);
        float heart=power(max(0.,1.-r/(R*.42)),1.4),front=bell(r-z,.3+.5*(1.-k))*step(k,.995);
        light=(ramp(.2+.85*crack*(1.-.65*cool))*crack*(1.5*live+.35*(1.-cool))+c1*hair*hair*live*.7*smoothstep(1.,.3,x)+c3*heart*live*live*.9)*in_+c3*front*.7;
        cover=in_*(.62*smoothstep(.02,.4,k)*(.55+.45*hair));
      }else if(kind<4.5){
        // Nova: eight rays burnt into the ground, their points ahead of the wave.
        float z=B.w*.98*k,w=.785398,h=mod(g+w*.5,w)-w*.5,odd=mod(floor((g+w*.5)/w),2.),len=z*mix(1.,.66,odd),along_=r*cos(h),off=abs(r*sin(h));
        float taper=max(0.,1.-along_/max(len,.01)),width=(.62-.18*odd)*taper*min(1.,along_*.9+.25),x=off/max(width,.01),in_=smoothstep(1.,.8,x)*step(along_,len);
        float hair=texture2D(ink,vec2(along_*.07-clock*.5,off*.5+odd)).g,net=texture2D(ink,p*.13).a;
        light=(ramp(.34+.4*hair)*in_*(.4+.7*hair)+c3*bell(x,.34)*in_*.75)+c2*exp(-off*4.)*step(along_,len)*.32+c2*net*smoothstep(z,0.,r)*.45+c3*bell(r-z*.62,.08)*.3;
        cover=in_*.35+smoothstep(z,z*.5,r)*.12;
      }else if(kind<5.5){
        // Colour comes home: it runs out through the grass like water.
        float n=wrap(vec2(turn*3.+vSeed,.3)).r,m=texture2D(ink,p*.3+vSeed).r,R=B.w*.95*k*(.62+.55*(n-.3)),d=(r-R+(m-.5)*.5)/B.w,in_=smoothstep(.02,-.04,d);
        float net=texture2D(ink,p*.28).a;
        light=c1*in_*(.3+.35*net)+c3*bell(d+.02,.022)*.45+c2*net*in_*.55+c2*power(max(0.,1.-r/B.w),3.)*.6;cover=in_*.38;
      }else if(kind<6.5){
        // The circle that calls the sun: rings, a star of seven and a ring of
        // marks, written round and turning against each other.
        float R=B.w*.94,x=r/R,G=g+clock*.35,H=g-clock*.22,e=1.;vec2 s=vec2(cos(G),sin(G))*x;
        for(int i=0;i<7;i++){float b=float(i)*.8976,f=b+2.6928;e=min(e,side(s,.62*vec2(sin(b),cos(b)),.62*vec2(sin(f),cos(f))));}
        float tick=max(abs(x-.86)-.035,abs(mod(H,.1309)-.06545)*x-.007),bead=length(vec2(x-.74,(mod(H,.44880)-.2244)*x))-.02;
        float d=min(min(min(abs(x-.965),abs(x-.93)),min(abs(x-.79),abs(x-.66))),min(min(e,abs(x-.24)),max(min(tick,bead),0.)))*R;
        float w=fwidth(r)*1.2+.012,shown=smoothstep(k*1.25,k*1.25-.1,fract(turn+.25))*smoothstep(1.,.985,x),net=texture2D(ink,p*.16+clock*.02).a;
        light=((c2*.8+c3*.25)*bell(d,w)+c1*exp(-d*7.)*.5+c1*(.08+.3*net*k))*shown+c2*power(max(0.,1.-x),2.)*k*k*.8;cover=(.2+.3*bell(d,w))*shown;
      }else{
        // Light falling on the ground from something bright above it.
        float a=power(max(0.,1.-r/B.w),2.);light=mix(c1,c2,a*.6)*a*(.5+.25*cloud);
      }
      float keep=A.z;if(A.w>0.)keep*=burn(cloud*.8+.1,A.w).x;// A danger must be seen, so it also shines a little through grass and flowers.
      float open=gap();keep*=kind<1.5?max(clamp(open/.1,0.,1.),.36*smoothstep(-1.5,-.7,open)):clamp(open/.1,0.,1.);light*=keep;cover*=keep;
      ${lay}
    }`,{...uniforms,washA:{value:first},washB:{value:last}})
  const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=20;mesh.name='Light • washes';mesh.userData={lost:0,hidden:0};layer.add(mesh)
  const range={start:0,count:0},owner=new Array(limit).fill(null),tag=new Int8Array(limit),used=new Uint8Array(limit),where=new Float64Array(limit*6)
  let frames=0,lo=0,hi=0
  function spread(s,x,z,yaw,long,wide,y,ground){
    const c=Math.cos(yaw),q=Math.sin(yaw)
    for(let i=0,k=s*each*3;i<each;i++,k+=3){
      const u=at[k]*long,v=at[k+1]*wide,px=x+q*u+c*v,pz=z+c*u-q*v
      place[k]=px;place[k+1]=(ground?ground(px,pz):y)+.05;place[k+2]=pz
    }
    lo=Math.min(lo,s);hi=Math.max(hi,s+1)
  }
  return {mesh,
    reset(){used.fill(0);lo=limit;hi=0},
    // "who" and "part" find the same wash again in the next frame. The long
    // side of the net looks along (sin yaw, cos yaw).
    put(who,part,kind,pal,x,y,z,long,wide,yaw,ground,alpha,wear,k,second=0){
      if(alpha<=0||wear>=1)return
      let s=-1
      for(let i=0;i<limit;i++)if(owner[i]===who&&tag[i]===part){s=i;break}
      const fresh=s<0
      if(fresh)for(let i=0;i<limit;i++)if(!owner[i]){s=i;break}
      // A danger is never left out: it takes the place of a mere glow.
      if(s<0&&kind<=LANE)for(let i=0;i<limit;i++)if(first[i*4]===POOL){s=i;used[i]=0;break}
      if(s<0){mesh.userData.lost++;if(kind<=LANE)mesh.userData.hidden++;return}
      const o=s*6
      if(fresh||where[o]!==x||where[o+1]!==z||where[o+2]!==long||where[o+3]!==yaw||where[o+4]!==wide||!ground&&where[o+5]!==y){
        where[o]=x;where[o+1]=z;where[o+2]=long;where[o+3]=yaw;where[o+4]=wide;where[o+5]=y
        spread(s,x,z,yaw,long,wide,y,ground)
      }
      owner[s]=who;tag[s]=part;used[s]=1
      first[s*4]=kind;first[s*4+1]=pal;first[s*4+2]=alpha;first[s*4+3]=wear
      last[s*4]=k;last[s*4+1]=second;last[s*4+2]=long;last[s*4+3]=wide
    },
    flush(){
      let top=0
      for(let i=0;i<limit;i++){if(used[i])top=i+1;else{owner[i]=null;first[i*4+2]=0}}
      geometry.setDrawRange(0,top*cells*cells*6);show(mesh,top,frames++)
      if(hi>lo){range.start=lo*each*3;range.count=(hi-lo)*each*3;spots.updateRanges.length=0;spots.updateRanges.push(range);spots.needsUpdate=true}
    },
    count(){let n=0;for(const v of used)n+=v;return n},dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}}
}
