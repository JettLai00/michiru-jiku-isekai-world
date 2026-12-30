import * as T from 'three'

// Every light has four stops: a deep backing, a saturated body, a bright inner
// colour and a core hotter than white paper. The backing is only ever a breath
// behind the light. It keeps a shape readable on a sunny meadow.
export const STAR=0,MOON=1,SUN=2,FOE=3,DUST=4,ECLIPSE=5,NOVA=6,EMBER=7,ROSE=8,FREE=9
const slots=13,stops=[
  [0x021838,0x0066ff,0x1fb8ff,0xb8f0ff,2.7],
  [0x16043c,0x5e12f5,0xa84dff,0xf0ccff,2.5],
  [0x300a00,0xf54a00,0xff9a12,0xffe9a6,2.9],
  [0x2a0006,0xf50014,0xff3a1c,0xffc89a,2],
  [0x080f48,0x2b45ff,0x7488ff,0xdfe4ff,2.5],
  [0x020008,0x3c08a0,0x9a3dff,0xffe0c0,2.8],
  [0x301400,0xf57a00,0xffbe32,0xfff2c4,2.8],
  [0x180400,0xf52a00,0xff6f14,0xffd486,2.2],
  [0x30022c,0xf52aa0,0xff74cc,0xffdcf4,2.3]
]
const dye=new T.Color(),white=new T.Color(1,1,1),night=new T.Color(0x0a0820)
export function inks(){
  const list=new Float32Array(slots*12)
  let next=0
  function mix(k,power=1){list[k]=dye.r*power;list[k+1]=dye.g*power;list[k+2]=dye.b*power;return k+3}
  function put(slot,[a,b,c,d,power]){
    let k=slot*12
    dye.set(a);k=mix(k);dye.set(b);k=mix(k,1.1);dye.set(c);k=mix(k,1.25)
    dye.set(d);mix(k,power)
  }
  stops.forEach((s,i)=>put(i,s))
  // Four spare pots for colours that belong to one creature.
  function pot(hue){
    const slot=FREE+next++%4,c=new T.Color()
    if(hue?.isColor)c.copy(hue)
    else if(typeof hue==='number'&&hue<=1)c.setHSL(hue,.82,.56)
    else c.set(hue??0x66e0c8)
    let k=slot*12
    dye.copy(c).lerp(night,.85);k=mix(k)
    dye.copy(c);k=mix(k,1.1)
    dye.copy(c).lerp(white,.22);k=mix(k,1.3)
    dye.copy(c).lerp(white,.74);mix(k,2.4)
    return slot
  }
  pot();next=0
  return {uniform:{value:list},pot}
}

// One picture for everything, baked once. Red: folded cloud. Green: long hairs
// for anything that streams. Blue: fine grain. Alpha: a net of bright seams,
// for water light, cracks and glass.
let baked
function bake(n){
  const data=new Uint8Array(n*n*4)
  let seed=917
  const roll=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  function field(w,h){
    const v=Float32Array.from({length:w*h},roll),ease=t=>t*t*(3-2*t)
    return (x,y)=>{
      x-=Math.floor(x);y-=Math.floor(y)
      const a=x*w,b=y*h,i=Math.floor(a),j=Math.floor(b),f=ease(a-i),g=ease(b-j)
      const at=(p,q)=>v[(q%h)*w+p%w]
      return (at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g
    }
  }
  const wa=field(3,3),wb=field(3,3),f1=field(5,5),f2=field(10,10),f3=field(21,21),f4=field(43,43),hair=field(3,38),thin=field(7,90),fine=field(12,150),grain=field(90,90)
  const cells=7,px=Float32Array.from({length:cells*cells*2},roll)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
    const x=i/n,y=j/n,u=x+(wa(x,y)-.5)*.34,v=y+(wb(x,y)-.5)*.34
    const cloud=f1(u,v)*.46+f2(u,v)*.28+f3(u,v)*.16+f4(u,v)*.1
    data[k]=255*Math.min(1,Math.max(0,(cloud-.5)*2+.5))
    data[k+1]=255*Math.min(1,Math.max(0,(hair(x,y)*.46+thin(x,y)*.34+fine(x,y)*.2-.5)*1.7+.5))
    data[k+2]=255*(grain(x,y)*.6+f4(x,y)*.4)
    const a=(x+(f2(x,y)-.5)*.05)*cells,b=(y+(f2(y,x)-.5)*.05)*cells,ci=Math.floor(a),cj=Math.floor(b);let one=9,two=9
    for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){
      const o=(((cj+q)%cells+cells)%cells*cells+((ci+p)%cells+cells)%cells)*2,d=Math.hypot(ci+p+.12+.76*px[o]-a,cj+q+.12+.76*px[o+1]-b)
      if(d<one){two=one;one=d}else if(d<two)two=d
    }
    data[k+3]=255*Math.pow(Math.max(0,1-(two-one)*1.55),3)
  }
  return data
}
export function paper(){
  const n=256,map=new T.DataTexture(baked??=bake(n),n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
  return map
}

export const wells=`uniform vec3 pal[${slots*4}];
flat varying vec3 c0,c1,c2,c3;
void dip(float p){int k=int(p+.5)*4;c0=pal[k];c1=pal[k+1];c2=pal[k+2];c3=pal[k+3];}
`
// "room" is 1 in open air and falls to 0 where the light meets something solid.
// "shy" keeps a large shape from covering the lens when it passes the camera.
export const brush=`uniform sampler2D ink,depthField;uniform float clock,hasDepth;uniform vec2 reach,page;
flat varying vec3 c0,c1,c2,c3;
vec3 ramp(float t){t=clamp(t,0.,1.);return t<.34?mix(c0,c1,smoothstep(0.,.34,t)):t<.7?mix(c1,c2,(t-.34)/.36):mix(c2,c3,(t-.7)/.3);}
// "gap" is the open space behind it in metres. Below 0 something hides it.
float gap(){
  if(hasDepth<.5)return 99.;
  float z=texture2D(depthField,gl_FragCoord.xy/page).r;
  return reach.x*reach.y/max(reach.y-z*(reach.y-reach.x),1e-4)-1./gl_FragCoord.w;
}
float room(float soft){return clamp(gap()/soft,0.,1.);}
float shy(float a,float b){return smoothstep(a,b,1./gl_FragCoord.w);}
float power(float x,float p){return pow(max(x,1e-4),p);}
// For pictures wrapped round a circle: no thin line where the ends meet.
vec4 wrap(vec2 q){return textureLod(ink,q,.6);}
float bell(float x,float w){x/=w;return exp(-x*x);}
// Light is eaten away along a glowing edge, never faded as one flat sheet.
vec2 burn(float n,float w){
  if(w<=0.)return vec2(1.,0.);
  float e=w*1.24-.12;return vec2(smoothstep(e,e+.16,n),smoothstep(e,e+.05,n)*(1.-smoothstep(e+.05,e+.2,n)));
}
`
// "light" is already multiplied by its strength, "cover" hides what lies behind.
// Performance mode has no film to hold bright light, so it gets less of it.
export const lay=`light*=hasDepth<.5?.58:1.;if(max(light.r,max(light.g,light.b))+cover<.003)discard;
  gl_FragColor=vec4(clamp(light,0.,16.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a=clamp(cover,0.,1.);`
export function paint(vertexShader,fragmentShader,uniforms,side=T.DoubleSide){
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,side,premultipliedAlpha:true})
}
// A list of pictures or solids that repeat one small shape. Sixteen numbers each.
export function crowd(layer,geometry,names,limit,material,order,name){
  const step=16,data=new Float32Array(limit*step),buffer=new T.InstancedInterleavedBuffer(data,step),send=sheet(buffer,step)
  for(const [i,key] of names.entries())geometry.setAttribute(key,new T.InterleavedBufferAttribute(buffer,4,i*4))
  geometry.instanceCount=0
  const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=order;mesh.name=name;mesh.userData.lost=0;layer.add(mesh)
  let n=0,frames=0
  return {mesh,data,reset(){n=0},room:()=>n<limit||(mesh.userData.lost++,false),next:()=>n++*step,count:()=>n,
    flush(){geometry.instanceCount=n;show(mesh,n,frames++);if(n)send(n)},
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}}
}
// A growing list on the graphics card. Only the part in use is sent.
export function sheet(buffer,width){
  const range={start:0,count:0}
  buffer.setUsage(T.DynamicDrawUsage)
  return n=>{
    range.count=n*width;buffer.updateRanges.length=0;buffer.updateRanges.push(range);buffer.needsUpdate=true
  }
}
export function show(mesh,n,old){mesh.visible=n>0||old<2}
const table=Float32Array.from({length:512},(_,i)=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)})
export const chance=i=>table[i&511]
export const seg=(t,a,b)=>t<=a?0:t>=b?1:(t-a)/(b-a)
export const out=t=>1-(1-t)*(1-t)*(1-t)
export const fall=t=>t*t*t
export const soft=t=>t*t*(3-2*t)
export const over=t=>{const u=t-1;return 1+2.4*u*u*u+1.4*u*u}
