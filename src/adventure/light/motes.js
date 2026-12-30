import * as T from 'three'
import {brush,wells,lay,paint,crowd} from './ink.js'

// Small lights on squares: glints, streaks, bursts, signs, smoke and the two
// great discs.
export const SPARK=0,DROP=1,GLOW=2,CRESCENT=3,DAYSTAR=4,STARSIGN=5,FLARE=6,DISC=7,ECLIPSED=8,RING=9,SMOKE=10,SEAL=11
export function motes(layer,uniforms,limit){
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geometry.setIndex([0,1,2,0,2,3])
  const material=paint(wells+`attribute vec4 spot,way,kind,tint;varying vec2 vAt;flat varying vec4 vKind;flat varying vec3 vTint;flat varying float vSize;
    void main(){
      vec3 right,up,eye=cameraPosition-spot.xyz;
      if(way.w>1.5){
        vec3 n=normalize(way.xyz+vec3(1e-5));right=normalize(abs(n.y)>.995?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),n));up=cross(n,right);
      }else if(way.w>.5){up=normalize(way.xyz+vec3(1e-5));right=normalize(cross(up,eye)+vec3(1e-5));}
      else{right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);}
      float s=sin(kind.x),c=cos(kind.x);vec2 p=position.xy*vec2(1.,kind.y);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*spot.w;
      dip(tint.x);vAt=position.xy;vKind=kind;vTint=tint.yzw;vSize=spot.w;
      vec4 q=viewMatrix*vec4(spot.xyz+right*p.x+up*p.y,1.);
      if(way.w>1.5)q.xyz*=1.-min(.4,.12/length(q.xyz));
      gl_Position=projectionMatrix*q;
    }`,brush+`varying vec2 vAt;flat varying vec4 vKind;flat varying vec3 vTint;flat varying float vSize;
    float side(vec2 p,vec2 a,vec2 b){vec2 e=b-a,q=p-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}
    float star(vec2 p,float n,float r,float k){
      float w=3.14159/n,g=mod(atan(p.x,p.y+1e-6)+w,2.*w)-w;vec2 q=length(p)*vec2(cos(g),abs(sin(g)));
      vec2 a=vec2(r,0.),b=r*k*vec2(cos(w),sin(w)),e=b-a,v=q-a;float d=length(v-e*clamp(dot(v,e)/dot(e,e),0.,1.));
      return -d*sign(e.x*v.y-e.y*v.x);
    }
    float cross_(vec2 p,float thin){p=abs(p);return bell(p.x,thin*(1.-min(1.,p.y))+1e-3)*power(1.-p.y,2.)+bell(p.y,thin*(1.-min(1.,p.x))+1e-3)*power(1.-p.x,2.);}
    void main(){
      vec2 p=vAt;float r=length(p),kind=vKind.z,k=vKind.w,wear=vTint.y,seed=vTint.z,g=atan(p.y,p.x+1e-6),cover=0.,near=max(0.,1.-r),soft=.25;vec3 light=vec3(0.);
      if(kind<.5){
        // A glint: a hot point and four fine needles.
        float c=cross_(p,.09),core=bell(r,.15);
        light=c3*(core*1.1+c*.55)+c2*(c*.8+power(near,3.)*.5)+c1*power(near,2.)*.3;cover=min(1.,core+c*.5);
      }else if(kind<1.5){
        // A streak. Its head is up.
        float h=p.y*.5+.5,w=.5*h*sqrt(max(0.,1.-h*h*h))+.015,x=abs(p.x)/w,body=bell(x,.75)*h*h,core=bell(x,.34)*h*h*h;
        light=c3*core*1.25+c2*body*.8+c1*bell(x,1.5)*h*.25;cover=body*.55;
      }else if(kind<2.5){float a=near*near;light=mix(c1,c2,a)*a*a*.9+c1*a*.25;soft=vSize*.6;
      }else if(kind<5.5){
        // Signs: a cut jewel of light with a soft crown around it.
        float d;if(kind<3.5)d=max(r-.7,.6-length(p-vec2(.33,.18)));
        else if(kind<4.5)d=min(r-.34,max(star(p,8.,.76,.52),.44-r));
        else d=star(p,4.,.8,.36);
        float w=fwidth(d),in_=smoothstep(w,-w,d),lip=bell(d+.03,.028),depth=clamp(-d*4.,0.,1.);
        float facet=.5+.5*sin(g*(kind<3.5?3.:kind<4.5?16.:4.)+1.57);
        light=(ramp(.34+.3*depth+.12*facet+.12*p.y)*.9+c3*lip*.62)*in_+c2*exp(-max(d,0.)*13.)*(1.-in_)*.42+c1*power(near,2.)*.22;
        cover=in_*.88+exp(-max(d,0.)*16.)*.25*(1.-in_);
      }else if(kind<6.5){
        // The instant of a hit: a white heart, four long spikes, uneven rays.
        float ray=wrap(vec2(g*.63662+seed,seed*.7)).g,far=1.-r/(.35+.65*ray);ray=power(ray,1.6)*power(max(far,0.),1.4);
        float c=cross_(p,.06),core=bell(r,.2);
        light=c3*(core*1.25+c*.8+ray*.22*bell(r,.5))+c2*(ray*1.25+power(near,3.)*.7)+c1*(near*near*.45+ray*.5);cover=min(1.,core+ray*.45+c*.4);soft=.8;
      }else if(kind<7.5){
        // A small sun. Its skin boils and its crown licks outward.
        float R=.5*min(1.,k*1.15),x=r/max(R,.01),in_=smoothstep(1.02,.98,x),z=sqrt(max(0.,1.-x*x));
        vec2 q=p/max(R,.01)/(.62+.6*z);float a=texture2D(ink,q*.21+vec2(clock*.05,seed)).r,b=texture2D(ink,q*.34+vec2(a*.22,-clock*.07)).a,cell=texture2D(ink,q*.5+a*.3).r;
        float e=.24+.3*a+.42*b*b+.2*(1.-z);
        float lick=wrap(vec2(g*.31831+seed,r*.5-clock*.32)).r,crown=power(1.-clamp((r-R)/(.1+.42*lick*lick*k),0.,1.),1.7)*(1.-in_)*step(.01,k);
        float ray=power(wrap(vec2(g*.31831,clock*.04+seed)).g,3.)*power(near,1.5)*k;
        light=ramp(e)*in_*(1.05+.35*cell)+(c2*.7+c3*.25)*bell(x-1.,.07)+(mix(c1,c2,crown)*crown*1.25)+c2*ray*.8+c1*near*near*.45*k;
        cover=in_*.96+crown*.5;soft=1.;
      }else if(kind<8.5){
        // The black disc before the sun. Past 1, "k" slides its halves apart.
        float open=max(0.,k-1.),s=sin(.72),q=cos(.72),grow=min(k,1.);p*=1.25;vec2 m=vec2(p.x*q+p.y*s,-p.x*s+p.y*q);float half_=m.y<0.?-1.:1.;
        m.y-=half_*open*.13;m.x-=half_*open*.34;float gone=step(m.y*half_,0.),R=length(m),G=atan(m.y,m.x+1e-6),disc=.46*grow,x=R-disc;
        float lick=wrap(vec2(G*.31831-clock*.06+seed,R*.42-clock*.28)).r,hair=wrap(vec2(R*.12-clock*.1,G*.63662+R*.5)).g;
        float out_=step(0.,x),crown=power(1.-clamp(x/((.12+.4*lick*lick)*grow+1e-3),0.,1.),1.6)*out_;
        float ring=bell(x-.012,.018)+.4*bell(x-.05,.03)*hair;
        light=(c3*ring*1.5+ramp(.25+.5*crown*hair+.2*crown)*crown*1.3+c1*exp(-max(x,0.)*6.)*out_*.35)*(1.-gone);
        cover=(smoothstep(.012,-.012,x)+crown*.55)*(1.-gone);
        // The lips of the cut are still hot.
        light+=c3*bell(m.y*half_,.02+.03*open)*step(R,disc+.06)*(1.-gone)*step(.001,open)*(1.-min(1.,open));
        light*=smoothstep(1.,.8,r);cover*=smoothstep(1.,.8,r);soft=1.;
      }else if(kind<9.5){
        // A ring of pressure: sharp in front, streaming behind.
        float x=r/.92,hair=wrap(vec2(x*.3-k,g*.63662+seed)).g,front=bell(x-1.,.016+.03*k),back=power(clamp((x-.45)/.55,0.,1.),4.)*step(x,1.);
        light=(c2*front*.8+c3*front*hair*.5)*(.25+.9*hair)+ramp(.26+.3*hair)*back*hair*1.1;cover=back*.3*hair+front*.25;
      }else if(kind<10.5){
        // A puff of coloured dust, lit from above and eaten from the rim.
        float s=sin(seed*40.),c=cos(seed*40.);vec2 q=mat2(c,-s,s,c)*p;float n=texture2D(ink,q*.27+seed).r,m=texture2D(ink,q*.6-seed).r;
        float d=r+(n-.5)*.75+(m-.5)*.3,a=smoothstep(.82,.35,d)*smoothstep(1.,.8,r),b=burn(n*.6+m*.4,wear).x,top=clamp(.5+p.y*.55+(n-.5)*1.2,0.,1.);
        light=mix(c0*.6+c1*.12,c2*.42+c1*.1,top)*a*b;cover=a*b*.5;soft=vSize*.8;wear=0.;
      }else{
        // Her circle: fine rings, a seven-pointed knot and small marks. It is
        // written around the rim as "k" grows.
        float turn=fract(g/6.28318+.25),shown=smoothstep(k*1.1,k*1.1-.08,turn),e=1.;
        for(int i=0;i<7;i++){float b=float(i)*.8976,f=b+2.6928;e=min(e,side(p,.7*vec2(sin(b),cos(b)),.7*vec2(sin(f),cos(f))));}
        float tick=max(abs(r-.855)-.03,abs(mod(g,.12566)-.06283)*r-.006),bead=length(vec2(r-.78,(mod(g,.8976)-.4488)*r))-.022;
        float d=min(min(min(abs(r-.95),abs(r-.915)+.002),min(abs(r-.74),abs(r-.24))),min(e+.002,max(min(tick,bead),0.)));
        float w=fwidth(r)*.9+.003,line=bell(d,w),halo=exp(-d*26.);
        float n=texture2D(ink,p*.3+vec2(clock*.03,seed)).a;
        light=((c2*.75+c3*.22)*line+c1*halo*.42+c1*(n*.28+.1)*smoothstep(1.,.6,r))*shown*smoothstep(1.,.96,r);cover=(line*.35+.16*smoothstep(1.,.9,r))*shown;soft=.1;
      }
      float eaten=wear>0.?burn(texture2D(ink,p*.31+seed).r,wear).x:1.,keep=vTint.x*eaten*room(soft)*shy(.25,1.1);
      light*=keep;cover*=keep;
      ${lay}
    }`,uniforms)
  const list=crowd(layer,geometry,['spot','way','kind','tint'],limit,material,25,'Light • motes'),{data}=list
  function put(kind,pal,x,y,z,size,alpha,spin,tall,k,wear,seed,wx,wy,wz,mode){
    if(!list.room()||size<=0||alpha<=0||wear>=1)return
    const o=list.next()
    data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=size
    data[o+4]=wx;data[o+5]=wy;data[o+6]=wz;data[o+7]=mode
    data[o+8]=spin;data[o+9]=tall;data[o+10]=kind;data[o+11]=k
    data[o+12]=pal;data[o+13]=alpha;data[o+14]=wear;data[o+15]=seed
  }
  return {...list,
    // Turned to the eye, along a direction, or lying in a plane.
    face:(kind,pal,x,y,z,size,alpha=1,spin=0,tall=1,k=1,wear=0,seed=0)=>put(kind,pal,x,y,z,size,alpha,spin,tall,k,wear,seed,0,0,0,0),
    along:(kind,pal,x,y,z,size,wx,wy,wz,tall=1,alpha=1,k=1,wear=0)=>put(kind,pal,x,y,z,size,alpha,0,tall,k,wear,0,wx,wy,wz,1),
    plane:(kind,pal,x,y,z,size,wx,wy,wz,alpha=1,spin=0,k=1,wear=0,seed=0)=>put(kind,pal,x,y,z,size,alpha,spin,1,k,wear,seed,wx,wy,wz,2)}
}
