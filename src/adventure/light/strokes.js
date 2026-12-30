import * as T from 'three'
import {brush,wells,lay,paint,sheet,show} from './ink.js'

// Everything long and thin, drawn as one strip. THREAD is a beam with a hot
// core. BRUSH is a blade of light: its outer edge burns and hairs of light
// stream away from it. SILK is a trail. CURTAIN is a low wall of light.
// A strip runs from its tail to its head.
export const THREAD=0,BRUSH=1,SILK=2,CURTAIN=3
const step=16
export function strokes(layer,uniforms,limit){
  const data=new Float32Array(limit*2*step),buffer=new T.InterleavedBuffer(data,step),geometry=new T.BufferGeometry()
  for(const [i,name] of ['spot','way','band','tint'].entries())geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,i*4))
  const index=new Uint16Array((limit-1)*6)
  for(let i=0,k=0;i<limit-1;i++){const a=i*2;index[k++]=a;index[k++]=a+1;index[k++]=a+2;index[k++]=a+2;index[k++]=a+1;index[k++]=a+3}
  geometry.setIndex(new T.BufferAttribute(index,1))
  const material=paint(wells+`attribute vec4 spot,way,band,tint;varying vec4 vBand;varying vec4 vMix;varying vec3 vOff,vSide;flat varying float vStyle;
    void main(){
      vec3 eye=cameraPosition-spot.xyz;float far=length(eye);
      vec3 side=way.w>1.5?way.xyz:normalize(cross(way.xyz,eye)+vec3(1e-5));
      float w=band.z>0.?max(band.z,far*.0011):0.;
      dip(tint.x);vBand=vec4(band.xy,w,band.w);vMix=vec4(tint.y,tint.w,spot.w,way.w>1.5?way.w-2.:way.w);vStyle=tint.z;
      vSide=side;vOff=side*band.y*w*(tint.z<.5?4.:tint.z<1.5?1.:1.35);
      gl_Position=projectionMatrix*viewMatrix*vec4(spot.xyz+vOff,1.);
    }`,brush+`varying vec4 vBand;varying vec4 vMix;varying vec3 vOff,vSide;flat varying float vStyle;
    void main(){
      // Measured from the middle line, so sharp bends show no teeth.
      float wide=vStyle<.5?4.:vStyle<1.5?1.:1.35;
      float u=vBand.x,v=clamp(dot(vOff,normalize(vSide+1e-5))/max(vBand.z*wide,1e-4),-1.,1.),d=abs(v),s=vBand.w,heat=vMix.z,f=clamp(vMix.w,0.,1.),cover;
      vec3 light;
      if(vStyle>2.5){
        float h=v*.5+.5,hair=texture2D(ink,vec2(h*.16-clock*.22+s,u*.21+s)).g;
        float a=power(1.-h,2.2)*(.35+.9*hair*hair),line=bell(h-.05,.035);
        // The upper line stands above tall flowers, so the edge is never lost.
        float top=bell(h-.9,.035);light=ramp(.42+.3*(1.-h))*a*.9+c3*line*.55+(c2*.7+c1*.6)*top;cover=a*.45+line*.4+top*.55;
      }else if(vStyle>1.5){
        float hair=texture2D(ink,vec2(u*.05-clock*.35+s,v*.24+s)).g,body=power(1.-d,1.3),core=bell(v+.12*sin(u*1.7+s*9.),.16)*f;
        float a=body*(.25+1.1*hair*hair)*smoothstep(0.,.55,f);vec2 b=burn(hair*.55+body*.5,vMix.y);
        light=ramp(.24+.28*hair+.16*f)*a*1.35+c3*core*(.35+.65*heat)*.6+c2*b.y*a*.8;light*=b.x;cover=(a*.55+core*.3)*b.x;
      }else if(vStyle>.5){
        // The edge of a blade sits just inside its outer side.
        float h=v*.5+.5,x=h/.9,in_=smoothstep(1.03,.99,x);
        float hair=texture2D(ink,vec2(u*.045-s*1.3,h*.62+s)).g,wisp=texture2D(ink,vec2(u*.11+s,h*.3-clock*.3)).r;
        float body=power(min(x,1.),1.15)*in_,age=vMix.y+.44*(1.-f)*(1.-f);
        vec2 b=burn(clamp(body*.62+hair*.5-.06,0.,1.),age);
        float a=body*(.4+.95*hair)*b.x,edge=bell(x-.955,.035+.03*heat)*smoothstep(0.,.35,f)*(1.-.7*vMix.y),halo=exp(-max(0.,x-.98)*34.)*(1.-in_);
        light=ramp(.16+.22*hair+.24*x*x+.1*wisp)*a*1.7+c3*edge*(.4+.6*heat)+c2*(b.y*body*.8+halo*.5*f*(1.-vMix.y));
        cover=a*.8+edge*.5;
      }else{
        float x=d*4.,core=bell(x,.42),near=bell(x,1.05),halo=power(1.-d,3.4);
        float flick=.82+.36*texture2D(ink,vec2(u*.12-clock*1.4+s,s)).r;
        light=c3*core*(.4+.6*heat)+c2*near*.8*flick+c1*halo*.5;cover=near*.5;
        vec2 b=burn(texture2D(ink,vec2(u*.13+s,v*.1+s)).r,vMix.y);light*=b.x;cover*=b.x;
      }
      float open=gap(),keep=vMix.x*(vStyle>2.5?max(clamp(open/.12,0.,1.),.5*smoothstep(-1.5,-.7,open)):clamp(open/.3,0.,1.))*shy(.35,1.5);light*=keep;cover*=keep;
      ${lay}
    }`,uniforms)
  const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=24;mesh.name='Light • strokes';mesh.userData.lost=0;layer.add(mesh)
  const send=sheet(buffer,step*2)
  let n=0,first=0,pal=0,style=0,seed=0,run=0,frames=0
  const api={alpha:1,heat:.6,wear:0,mesh,
    reset(){n=0},
    begin(p,s,alpha=1,heat=.6,wear=0,from=0){
      pal=p;style=s;seed=from;run=0;api.alpha=alpha;api.heat=heat;api.wear=wear;first=n
      if(n<limit)n++
    },
    // "w" is half the width. Give a side to lay the strip in a plane: the hot
    // edge of a blade lies on that side.
    to(x,y,z,w,sx,sy,sz){
      if(n>=limit-1){mesh.userData.lost++;return}
      const wide=sx!==undefined
      let k=n*step*2
      if(n>first+1){const p=k-step*2;run+=Math.hypot(x-data[p],y-data[p+1],z-data[p+2])}
      for(let v=-1;v<2;v+=2,k+=step){
        data[k]=x;data[k+1]=y;data[k+2]=z;data[k+3]=api.heat
        data[k+4]=wide?sx:0;data[k+5]=wide?sy:0;data[k+6]=wide?sz:0;data[k+7]=wide?2:0
        data[k+8]=run;data[k+9]=v;data[k+10]=w;data[k+11]=seed
        data[k+12]=pal;data[k+13]=api.alpha;data[k+14]=style;data[k+15]=api.wear
      }
      n++
    },
    end(){
      const a=first+1,b=n-1,size=step*2
      if(b<=a){n=first;return}
      for(let i=a;i<=b;i++){
        const k=i*size,f=(i-a)/(b-a),wide=data[k+7]>1.5
        data[k+7]=data[k+step+7]=(wide?2:0)+f
        if(wide)continue
        const p=Math.max(a,i-1)*size,q=Math.min(b,i+1)*size
        for(let j=0;j<3;j++)data[k+4+j]=data[k+step+4+j]=data[q+j]-data[p+j]
      }
      // A point without width on each side keeps neighbours apart.
      data.copyWithin(first*size,a*size,(a+1)*size);data.copyWithin(n*size,b*size,(b+1)*size);n++
      data[first*size+10]=data[first*size+step+10]=data[(n-1)*size+10]=data[(n-1)*size+step+10]=0
    },
    flush(){
      geometry.setDrawRange(0,Math.max(0,n-1)*6);show(mesh,n,frames++)
      if(n)send(n)
    },
    count:()=>n,
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}
  }
  return api
}
