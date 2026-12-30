import * as T from 'three'
import {brush,wells,lay,paint,crowd} from './ink.js'

// Hollow bodies of light with real depth: a shield, a breaking wave, a pillar,
// a turning disc. One small net, bent four ways on the graphics card.
export const DOME=0,WAVE=1,PILLAR=2,WHIRL=3
export function shells(layer,uniforms,limit,small=false){
  const cols=small?40:64,rows=small?9:14,geometry=new T.InstancedBufferGeometry(),at=[],index=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)at.push(i/cols,j/rows,0)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;index.push(a,b,a+1,a+1,b,b+1)}
  geometry.setAttribute('position',new T.Float32BufferAttribute(at,3));geometry.setIndex(index)
  const material=paint(wells+`uniform float clock;attribute vec4 spot,form,tint,more;varying vec2 vAt;varying vec3 vN,vEye;varying float vUp;flat varying vec4 vTint,vMore;flat varying vec2 vForm;
    vec3 body(vec2 q){
      float a=q.x*6.28318,s=q.y,R=form.x,H=form.y,k=more.x;vec3 o=vec3(sin(a),0.,cos(a));
      if(k<.5){float e=mix(form.z,1.5708,s);return o*cos(e)*R+vec3(0.,sin(e)*H,0.);}
      if(k<1.5){
        // The crest leans out over its foot, higher in some places than others.
        float b=.82+.18*sin(a*5.+tint.w*20.)+.1*sin(a*11.-tint.w*31.),t=s*2.45;
        return o*(R+H*b*form.z*(-cos(t)*.75+.1))+vec3(0.,H*b*sin(t)*(1.+.12*s),0.);
      }
      if(k<2.5){float flare=1.+form.z*pow(1.-s,3.);return o*R*flare+vec3(0.,H*s,0.);}
      // A disc, tipped by "lean" toward its yaw.
      float r=mix(H,R,s);vec3 p=o*r;float c=cos(form.z),n=sin(form.z);p=vec3(p.x,p.y*c-p.z*n,p.y*n+p.z*c);return p;
    }
    void main(){
      vec2 q=position.xy;vec3 p=body(q),u=body(q+vec2(.01,0.))-p,v=body(vec2(q.x,q.y+(q.y>.5?-.02:.02)))-p;if(q.y>.5)v=-v;
      float s=sin(spot.w),c=cos(spot.w);mat3 turn=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
      vN=turn*cross(v,u);p=turn*p+spot.xyz;vEye=cameraPosition-p;vUp=q.y;
      dip(tint.x);vAt=q;vTint=tint;vMore=more;vForm=form.xy;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,brush+`varying vec2 vAt;varying vec3 vN,vEye;varying float vUp;flat varying vec4 vTint,vMore;flat varying vec2 vForm;
    void main(){
      float u=vAt.x,s=vAt.y,k=vMore.x,seed=vTint.w,wear=vTint.z,heat=vMore.z;
      float face=abs(dot(normalize(vN+1e-6),normalize(vEye))),rim=1.-face,cover,soft=.5;vec3 light;
      if(k<.5){
        // A shield: thin in the middle, bright where it curves away, and water
        // light crawling over it.
        vec2 q=vec2(u*2.,s*.7);float w=texture2D(ink,q*.8+vec2(0.,clock*.05)+seed).r,net=texture2D(ink,q+vec2(clock*.03,w*.13+seed)).a;
        float free=gap(),edge=power(rim,2.4),foot=bell(free,.2)*step(0.,free);vec2 b=burn(w*.7+.3*net,wear);
        light=(mix(c1,c2,edge)*edge*.95+c3*power(rim,7.)*.34+ramp(.3+.36*net)*net*(.22+.78*rim)*.6+c1*.05+c2*foot*.35)*(.7+.5*heat)*b.x+c2*b.y*.5*(.2+rim);
        cover=(edge*.4+net*.1*rim+.03)*b.x;float seen=smoothstep(-.02,.05,free);light*=seen;cover*=seen;
      }else if(k<1.5){
        // A wave: hairs run up from the foot, foam burns along the lip.
        float hair=texture2D(ink,vec2(s*.3-clock*.42+seed,u*4.)).g,n=texture2D(ink,vec2(u*3.,s*.5-clock*.25+seed)).r,net=texture2D(ink,vec2(u*5.,s*.42-clock*.3)).a;
        float lip=bell(s-.86-(n-.5)*.16,.075),foam=smoothstep(.72,.98,s+(n-.5)*.42);
        vec2 b=burn(clamp(n*.5+hair*.35+s*.18,0.,1.),wear);float root=smoothstep(0.,.22,s);
        float a=(.22+.75*hair*hair+.3*net)*root*(.45+.55*s);
        light=(ramp(.16+.26*s+.26*hair)*a*1.15+c3*lip*(.25+.4*heat)*(.3+.7*hair)+c2*foam*.45)*b.x+c2*b.y*.45*root;cover=(a*.62+lip*.35)*b.x;
        float end=smoothstep(1.,.95,s);light*=end;cover*=end;soft=.35;
      }else if(k<2.5){
        // A pillar has no edge: it is fullest where it faces the eye.
        float hair=texture2D(ink,vec2(s*vForm.y*.05-clock*.9+seed,u*3.)).g,fine=texture2D(ink,vec2(s*vForm.y*.09-clock*1.5,u*5.+seed)).g;
        float thick=power(face,1.8),high=power(1.-s,1.25);vec2 b=burn(hair*.6+high*.4,wear);
        light=(ramp(.2+.34*hair*high+.16*heat)*thick*(.2+.85*hair*fine*1.6)+c3*power(face,14.)*heat*.32)*high*b.x;cover=thick*high*.3*b.x;soft=.8;
      }else{
        // A whirl: arms that wind inward and a hot inner lip.
        float r=s,arm=texture2D(ink,vec2(r*.32+clock*.5*vMore.y,u*2.+r*.55+clock*.12*vMore.y)).g,n=texture2D(ink,vec2(u*2.+r*.8+clock*.2*vMore.y,r*.6+seed)).r;
        float a=power(1.-r,1.1)*smoothstep(0.,.06,r)*(.22+1.2*arm*arm);vec2 b=burn(n*.6+(1.-r)*.4,wear);
        light=(ramp(.2+.36*arm+.22*(1.-r))*a*1.35+c3*bell(r-.05,.045)*(.35+.4*heat))*b.x;cover=a*.5*b.x;soft=.3;
      }
      float keep=vTint.y*(k<.5?1.:room(soft))*shy(1.1,vMore.w);light*=keep;cover*=keep;
      ${lay}
    }`,uniforms)
  const list=crowd(layer,geometry,['spot','form','tint','more'],limit,material,21,'Light • shells'),{data}=list
  function put(kind,pal,x,y,z,yaw,r,h,p,alpha,wear,seed,spin,heat,near){
    if(!list.room()||r<=.01||alpha<=0||wear>=1)return
    const o=list.next()
    data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=yaw
    data[o+4]=r;data[o+5]=h;data[o+6]=p;data[o+7]=0
    data[o+8]=pal;data[o+9]=alpha;data[o+10]=wear;data[o+11]=seed
    data[o+12]=kind;data[o+13]=spin;data[o+14]=heat;data[o+15]=near
  }
  return {...list,
    // "low" is the angle it starts from: 0 on the ground, -PI/2 for a full ball.
    dome:(pal,x,y,z,r,h=r,alpha=1,wear=0,heat=0,low=0,seed=0,yaw=0)=>put(DOME,pal,x,y,z,yaw,r,h,low,alpha,wear,seed,0,heat,4.4),
    wave:(pal,x,y,z,r,h,alpha=1,wear=0,heat=0,lean=1,seed=0,yaw=0)=>put(WAVE,pal,x,y,z,yaw,r,h,lean,alpha,wear,seed,0,heat,5.4),
    pillar:(pal,x,y,z,r,h,alpha=1,wear=0,heat=0,flare=.6,seed=0)=>put(PILLAR,pal,x,y,z,0,r,h,flare,alpha,wear,seed,0,heat,4),
    whirl:(pal,x,y,z,r,hole,yaw,lean,alpha=1,wear=0,heat=0,spin=1,seed=0)=>put(WHIRL,pal,x,y,z,yaw,r,hole,lean,alpha,wear,seed,spin,heat,3)}
}
