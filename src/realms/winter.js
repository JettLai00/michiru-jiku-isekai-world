import * as T from 'three'
import {random} from '../route.js'

// All coordinates are in the elder's frame. Dense frost leaves the open jaw,
// then turns to rising, slowing clouds when the jet hits the molten surface.
export function winterBreath(root,head){
  const rng=random(31671)
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const seeds=[]
  for(let i=0;i<980;i++)seeds.push(rng(),rng(),rng(),i/980)
  g.instanceCount=seeds.length/4
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  const uniforms={t:{value:0},force:{value:0},start:{value:new T.Vector3()},velocity:{value:new T.Vector3()}}
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
    attribute vec4 seed;
    uniform float t,force;
    uniform vec3 start,velocity;
    varying vec2 q;
    varying vec4 tint;
    void main(){
      vec3 impact=vec3(4.,.22,36.);
      float f=fract(seed.x+t*(1.29+seed.y*.42));
      float a=seed.z*6.283185+f*5.2+t*1.1;
      vec3 at=mix(start,impact,f)+f*(1.-f)*velocity;
      float spread=(.48+f*5.81)*pow(seed.y,.63);
      at+=vec3(cos(a),.15*sin(a*3.1),sin(a))*spread;
      float size=.82+f*3.85+.67*seed.z;
      float edge=smoothstep(0.,.037,f)*(1.-smoothstep(.926,1.,f));
      tint=vec4(mix(vec3(.052,.428,.964),vec3(.75,1.,1.24),1.-seed.y),.46*edge*force);
      if(seed.w>.485&&seed.w<.84){
        f=fract(seed.x+t*(.231+.35*seed.z));
        float r=2.+(14.+5.*seed.y)*sqrt(f);
        a=seed.y*6.283185+.37*f;
        at=impact+vec3(r*cos(a),1.+17.*f*f*seed.z,r*sin(a));
        size=2.7+3.1*f+1.6*seed.z;
        tint=vec4(.32,.625,.86,.158*force*force*sin(f*3.14159));
      }
      if(seed.w>=.84){
        size=.058+.17*seed.z;
        at+=vec3(cos(a),0.,sin(a))*(1.+8.*f)*seed.y;
        tint=vec4(.55,.98,1.,.91*force*edge);
      }
      q=position.xy;
      vec4 eye=modelViewMatrix*vec4(at,1.);
      eye.xy+=q*size;
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:`
    varying vec2 q;
    varying vec4 tint;
    void main(){
      gl_FragColor=vec4(tint.rgb,tint.a*pow(max(0.,1.-dot(q,q)),3.));
      #include <colorspace_fragment>
    }`})
  const jet=new T.Mesh(g,m)
  jet.frustumCulled=false;jet.renderOrder=3;jet.name='Breath of winter'
  root.add(jet)
  return (time,answer)=>{
    jet.visible=answer>.29
    if(!jet.visible)return
    uniforms.start.value.set(0,-1.7-2.24*answer,12.8).applyQuaternion(head.quaternion).add(head.position)
    uniforms.velocity.value.set(0,-.83,.81).applyQuaternion(head.quaternion)
    uniforms.velocity.value.multiplyScalar(24)
    uniforms.force.value=T.MathUtils.smoothstep(answer,.29,.77)
    uniforms.t.value=time
  }
}
