import * as T from 'three'
import {random} from '../route.js'

const {sin,cos,PI,hypot}=Math

// Where the crust leaks. The ground paints sulphur round these points, rocks
// keep clear of them, and the art layer raises a chimney on each.
let field
export function vents(ground,trail,sites){
  if(field)return field
  const r=random(4107)
  field=[{x:12.6,z:64.4,size:1.15},{x:-3.6,z:52.2,size:1},{x:-20.5,z:66,size:.8}]
  for(let i=0;i<900&&field.length<13;i++){
    const a=r()*2*PI,d=54+44*r(),x=cos(a)*d,z=sin(a)*d-17,size=.62+.6*r()
    if(trail(x,z)<4.4+size||ground(x,z)<7||hypot(x,z-72)<17||sites.some(p=>hypot(x-p.x,z-p.z)<9.5))continue
    if([[-38,53.6],[-77,-11],[78,-2],[7.8,63],[-11,68],[-58,-43],[-77,26],[52,-72],[85,-27],[66,48],[-6,-69],[27,63],[7,-92]].some(([u,w])=>hypot(x-u,z-w)<6.5))continue
    if(field.some(p=>hypot(x-p.x,z-p.z)<19))continue
    field.push({x,z,size})
  }
  return field
}

// Steam billowing from the rock has a sunlit lip, a dense cool centre and
// a copper underside. The same wind bends each stack as it climbs.
export function fumaroles({scene,tex,clock,mobile,ground,trail,sites},pulse){
  const r=random(972),g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const fields=[],values=[]
  function plume(x,y,z,w,h,hot,count){
    for(let i=0;i<count;i++){
      fields.push(x,y,z,w)
      values.push(h,hot,r(),i/count)
    }
  }
  for(let i=0;i<(mobile?11:16);i++){
    const a=i*2.399,R=140+r()*39
    plume(sin(a)*R,-2,cos(a)*R-17,12+r()*15,38+62*r(),0,mobile?5:7)
  }
  for(const a of [.73,1.42,1.86,2.95,4.36,5.13,5.48]){
    plume(sin(a)*41,.5,cos(a)*41-17,4.7,21+r()*19,1,mobile?5:7)
  }
  // White steam from the sulphur chimneys, thin enough to see through.
  for(const {x,z,size} of vents(ground,trail,sites))plume(x,ground(x,z)+1.3*size,z,.62*size,7.5*size,2,mobile?6:10)
  g.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(fields),4))
  g.setAttribute('field',new T.InstancedBufferAttribute(new Float32Array(values),4))
  g.instanceCount=fields.length/4
  const mat=new T.ShaderMaterial({
    uniforms:{t:clock,cloud:{value:tex},pulse},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float t,pulse;attribute vec4 origin,field;
      varying vec2 uvSmoke;varying vec4 mixSmoke;varying float white,lift;
      void main(){
        white=step(1.5,field.y);
        float hot=field.y*(1.-white),seed=field.z;
        float age=fract(field.w+t*mix(mix(.024,.093,hot),.16,white));
        vec3 p=origin.xyz;
        p.y+=(white>0.?pow(age,.72):age)*field.x*(1.+hot*pulse*.32+white*pulse*.5);
        float width=origin.w*mix(.5+1.43*age,.34+3.1*age,white);
        p.x+=width*(age*age*1.73+sin(t*.29+age*3.+p.z)*.36+.42*seed*(1.-white));
        p.z+=width*.46*cos(p.x+t*.32)*(1.-.7*white);
        vec4 local=modelViewMatrix*vec4(p,1.);
        float cover=mix(smoothstep(5.,28.,-local.z),smoothstep(1.5,6.,-local.z),white);
        lift=max(9.*white,p.y+width*(position.x*viewMatrix[1][0]+position.y*viewMatrix[1][1]));
        local.xy+=position.xy*width;
        mixSmoke=vec4(age,hot,seed,cover);
        uvSmoke=position.xy;
        gl_Position=projectionMatrix*local;
      }`,
    fragmentShader:`
      uniform float t,pulse;uniform sampler2D cloud;
      varying vec2 uvSmoke;varying vec4 mixSmoke;varying float white,lift;
      void main(){
        vec2 p=uvSmoke;float age=mixSmoke.x,hot=mixSmoke.y;
        vec2 q=p*.066+mixSmoke.z*.56-vec2(.00087,.0019)*t;
        float n=texture2D(cloud,q).r*.76+texture2D(cloud,q*3.7).r*.24;
        float occ=1.-smoothstep(.12,.99,dot(p,p)+.67-1.18*n);
        vec3 c=mix(vec3(.078,.037,.102),vec3(.31,.149,.182),.46+.64*n);
        c+=vec3(.54,.138,.047)*pow(1.-age,3.)*(.52+hot);
        c+=vec3(.36,.158,.065)*smoothstep(.13,.98,.86*p.y-.6*p.x+n*.39);
        vec3 steam=mix(vec3(.4,.27,.34),vec3(1.02,.76,.62),smoothstep(-.35,.75,.62*p.y-.6*p.x+1.3*(n-.5)));
        steam+=vec3(.5,.36,.05)*pow(1.-age,6.);
        c=mix(c,steam,white);
        float fade=mix(.53*sin(age*3.14159),.5*smoothstep(0.,.06,age)*pow(1.-age,1.5),white);
        gl_FragColor=vec4(c,occ*fade*mixSmoke.w*smoothstep(.1,5.,lift));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.name='Fumaroles';scene.add(mesh)
}
