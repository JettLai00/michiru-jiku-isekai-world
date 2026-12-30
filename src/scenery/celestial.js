import * as T from 'three'
import {random,region,ground} from '../route.js'

export function skyRealm(scene,tex,clock){
  const night=region===2
  const material=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{t:clock,tex:{value:tex}},
    defines:{DUSK:night?0:1},
    vertexShader:`varying vec3 ray;
    void main(){ray=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`
      varying vec3 ray;uniform float t;uniform sampler2D tex;
      float noise(vec2 p){return texture2D(tex,p).r;}
      float stars(vec2 p){
        vec2 v=fract(p)-.5,id=floor(p);
        float r=fract(sin(dot(id,vec2(.391,1.602)))*15348.);
        return smoothstep(.973,.999,r)*(1.-smoothstep(.0,.178,length(v)))*(.75+.25*sin(t*2.+r*481.));
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        vec2 uv=d.xz/(h+.1)*.21;
        vec2 p=vec2(atan(d.x,-d.z),d.y);
        #if DUSK
          vec3 col=mix(vec3(1.,.78,.51),vec3(.92,.34,.4),smoothstep(.05,.29,h));
          col=mix(col,vec3(.24,.16,.46),smoothstep(.11,.58,h));
          vec2 q=uv*vec2(.15,.67)+vec2(t*.001,0.);
          float clouds=noise(q)*.79+noise(q*3.64)*.21;
          col=mix(col,mix(vec3(1.,.674,.39),vec3(.69,.244,.41),smoothstep(.175,.39,h)),smoothstep(.465,.58,clouds)*.77);
          float s=length(d-normalize(vec3(-.215,.193,-1.)));
          col+=vec3(1.,.57,.19)*exp(-s*6.)+vec3(.7,.55,.5)*(1.-smoothstep(.113,.116,s));
          col+=.6*stars(p*72.)*smoothstep(.27,.55,h);
        #else
          vec3 col=mix(vec3(.302,.261,.56),vec3(.056,.069,.218),smoothstep(-.02,.33,h));
          col=mix(col,vec3(.014,.023,.089),h);
          float arc=.31+.091*sin(p.x*4.+t*.06)+.07*sin(11.*p.x+.06*t);
          float wave=d.y-arc;
          float ray=noise(vec2(p.x,.009*t))*.8+noise(vec2(p.x*5.,.01*t))*.2;
          col+=mix(vec3(.05,.7,.68),vec3(.49,.11,.68),.5+.48*sin(4.*p.x+t*.13))*
            smoothstep(-.04,.035,wave)*exp(-abs(wave)*8.)*(.52+.83*ray);
          col+=vec3(.2,.12,.32)*smoothstep(.52,.71,noise(p*.24+t*.0006));
          col+=stars(p*67.)+stars(p*141.)*.51;
          float m=length(d-normalize(vec3(.355,.256,-1.)));
          col+=vec3(.35,.48,.69)*exp(-m*10.)+vec3(.78,.82,.92)*(1.-smoothstep(.064,.066,m));
        #endif
        gl_FragColor=sRGBTransferEOTF(vec4(max(col,0.),1.));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.SphereGeometry(10,24,16),material)
  mesh.frustumCulled=false;mesh.renderOrder=100;scene.add(mesh)
}

// A broken astronomical instrument rotates above the islands.
export function sunDial(scene){
  const group=new T.Group()
  group.position.set(-60,88,-205)
  scene.add(group)
  const gold=new T.MeshBasicMaterial({color:0xffdf8d}),rim=new T.MeshBasicMaterial({color:0xfff6bc})
  const iron=new T.MeshLambertMaterial({color:0x984828})
  for(let i=0;i<3;i++){
    const r=[38,46,55][i]
    for(const [delta,thickness,m] of [[0,.83,iron],[1.06,.175,gold],[-1.03,.16,rim]]){
      const t=new T.Mesh(new T.TorusGeometry(r+delta,thickness,8,142),m)
      t.rotation.set(i*.28-.27,i*.32-.34,.2,'ZYX')
      group.add(t)
    }
  }
  const n=72,prisms=new T.InstancedMesh(new T.OctahedronGeometry(),iron,n)
  const inlay=new T.InstancedMesh(new T.OctahedronGeometry(),rim,n)
  const obj=new T.Object3D()
  for(let i=0;i<n;i++){
    const a=Math.PI*2*i/n,s=i%6===0?5.8:i%3===0?2.8:1
    obj.position.set(47*Math.cos(a),47*Math.sin(a),1)
    obj.rotation.z=a;obj.scale.set(s,Math.sqrt(s),.85);obj.updateMatrix();prisms.setMatrixAt(i,obj.matrix)
    obj.position.z=2;obj.scale.multiplyScalar(.59);obj.updateMatrix();inlay.setMatrixAt(i,obj.matrix)
  }
  group.add(prisms,inlay)
  return (open,t)=>{group.rotation.z=t*.015+open*Math.PI/6}
}

export function cloudSea({scene,tex,clock}){
  const mat=new T.ShaderMaterial({
    uniforms:{tex:{value:tex},t:clock},
    vertexShader:`varying vec3 pt; void main(){pt=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tex;uniform float t; varying vec3 pt;
    void main(){
      vec2 uv=pt.xz*.00125+t*.00056;
      float f=texture2D(tex,uv).r*.72+texture2D(tex,uv*4.+.002*t).r*.19+texture2D(tex,uv*10.).r*.09;
      vec3 color=mix(vec3(.66,.29,.46),vec3(1.,.823,.56),smoothstep(.32,.59,f));
      color=mix(color,vec3(1.,.8,.54),smoothstep(40.,255.,distance(cameraPosition,pt)));
      gl_FragColor=sRGBTransferEOTF(vec4(color,1.));
      #include <colorspace_fragment>
    }`
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(1350,1350).rotateX(-Math.PI/2),mat))
}
export function drift({scene,clock}){
  const rand=random(1840),g=new T.BufferGeometry(),points=[]
  for(let i=0;i<4500;i++){
    const x=rand()*224-112,z=rand()*185-68,y=ground(x,z)
    if(y>0)points.push(x,y+.15+rand()*4,z)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  scene.add(new T.Points(g,new T.ShaderMaterial({
    uniforms:{time:clock,tint:{value:new T.Color(region===2?0x98fffd:0xffdd91)}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`uniform float time;varying float k;void main(){
      vec3 p=position;float a=p.x+p.z*12.64;
      p+=vec3(.93*sin(a+time*.4),.45*cos(a*4.+time*.7),.8*sin(a*.7+time*.6));
      float d=distance(cameraPosition,p);
      k=smoothstep(1.,3.,d)*(1.-smoothstep(12.,35.,d))*pow(.5+.5*sin(a*4.+time*1.72),3.);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=clamp(91./d,1.,17.);
    }`,
    fragmentShader:`uniform vec3 tint;varying float k;void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(tint,(1.-smoothstep(.045,.41,r))*k);}`
  })))
}
