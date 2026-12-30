import * as T from 'three'

// Light that is drawn after the world. It gets a picture of its own, so it can
// read how far away the ground is, fade softly where it touches something, and
// glow more than a white wall does. The lens lays it over the finished land.
export const SHOCKS=3
export function glowState(){
  const scene=new T.Scene();scene.matrixWorldAutoUpdate=true
  return {
    scene,busy:false,
    // 0 to 1: how far the land steps back while a great spell gathers.
    dim:0,
    // Rings that bend the picture: a place, a radius in metres and a strength.
    shocks:Array.from({length:SHOCKS},()=>({at:new T.Vector3(),r:0,power:0})),
    uniforms:{depthField:{value:null},reach:{value:new T.Vector2(.1,1000)},page:{value:new T.Vector2(1,1)},hasDepth:{value:0}}
  }
}
// The lens keeps the rings as places on the picture: x, y, radius, strength.
export const shockGLSL=`uniform vec4 shocks[${SHOCKS}];uniform float shocking,wideness;
vec3 bent(vec2 at){
  vec2 push=vec2(0.);float split=0.;
  for(int i=0;i<${SHOCKS};i++){
    vec4 s=shocks[i];if(s.w==0.)continue;
    vec2 d=(at-s.xy)*vec2(wideness,1.);float r=length(d),b=(r-s.z)/(.012+s.z*.2),g=exp(-b*b)*s.w;
    push+=d/max(r,1e-4)*g/vec2(wideness,1.);split+=abs(g);
  }
  return vec3(push,split);
}
`
const spot=new T.Vector3(),eye=new T.Vector3()
export function placeShocks(list,camera,out){
  let any=0
  list.forEach((s,i)=>{
    out[i].set(0,0,0,0);if(!s.power)return
    eye.copy(s.at).applyMatrix4(camera.matrixWorldInverse);const far=-eye.z;if(far<.6)return
    spot.copy(s.at).project(camera)
    out[i].set(spot.x*.5+.5,spot.y*.5+.5,s.r/(far*Math.tan(camera.fov*Math.PI/360)*2),s.power*Math.min(1,(far-.6)*.5));any=1
  })
  return any
}
