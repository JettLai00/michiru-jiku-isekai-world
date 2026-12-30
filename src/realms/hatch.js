import * as T from 'three'
import {skin,wyvern} from './nest-drakes.js'

const {PI,sin,cos,hypot,atan2}=Math
const {clamp,smoothstep}=T.MathUtils
const v=(...p)=>new T.Vector3(...p)
const polar=(a,d,y)=>v(sin(a)*d,y,cos(a)*d)
const tint=(a,b,u)=>new T.Color(a).lerp(new T.Color(b),clamp(u,0,1))
const tau=2*PI

function mount(group,geometry,material,name){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  group.add(mesh)
  return mesh
}

// The eight shell fragments share both sides of each crack. One extra
// surface follows the interior, turning the broken edges into golden rims.
function shell(group,heat){
  const pieces=[],whole=new T.Group()
  group.add(whole)
  const porcelain=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:43,specular:0x72665b})
  porcelain.onBeforeCompile=s=>{
    s.uniforms.heat=heat
    s.vertexShader='attribute vec2 flex;varying vec2 shellUV;varying vec3 shellPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shellUV=flex;shellPoint=position;
    `)
    s.fragmentShader='uniform float heat;varying vec2 shellUV;varying vec3 shellPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=pow(clamp(shellUV.x,0.,1.),4.);
      float marble=sin(shellUV.y*57.+sin(shellPoint.x*24.)+2.*sin(shellPoint.z*16.));
      float gleam=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
      outgoingLight+=diffuseColor.rgb*(.17+.081*marble)+gleam*vec3(.107,.14,.21);
      outgoingLight+=heat*(.081+.92*edge)*vec3(1.93,.612,.095);
      #include <opaque_fragment>`)
  }
  function point(u,t,inner=false){
    const edge=-.614+.101*cos(tau*24*u)+.062*sin(tau*9*u)+.056*sin(tau*17*u)
    const b=t>=0?edge+(PI/2-edge)*t:edge+(PI/2+edge)*t
    const a=tau*u+(.073*sin(47*t)+.064*cos(27*t+u*tau*7))*(.97-.32*t)
    const r=inner?.951:1
    return polar(a,.481*r*cos(b)*(1-.129*sin(b)),.781+.676*r*sin(b))
  }
  for(let i=-1;i<8;i++){
    const base=i<0,rows=base?7:13,cols=base?64:8
    const section=skin(),grid=[]
    for(let l=0;l<2;l++){
      for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
        const u=base?k/cols:(i+k/cols)/8
        const t=base?j/rows-1:j/rows
        const seam=base?j===rows:!j||!k||k===cols
        const stripe=.29+.17*cos(8*t+tau*u*3)+.073*sin(53*t+u*88)
        const hue=l?0xce844d:tint(0xfff7ce,0x2daebc,stripe+.29*(1-t))
        const p=point(u,t,!!l)
        const a=section.vertex(p,seam?0xffcc79:hue,+seam,t)
        if(!l)grid.push(p)
        if(j&&k)section.quad(a-cols-2,a-cols-1,a,a-1)
      }
    }
    const size=(rows+1)*(cols+1)
    function join(a,b){section.quad(a,b,b+size,a+size)}
    for(let k=0;k<cols;k++){
      const a=k+(base?rows*(cols+1):0)
      join(a,a+1)
    }
    if(!base){
      for(let k=0;k<rows;k++)for(const col of [0,cols]){
        const a=k*(cols+1)+col
        join(a,a+cols+1)
      }
      // A ring of little stars is scratched inside, as in the field note.
      const center=point((i+.5)/8,.329,true)
      const a=(i+.5)*tau/8
      const star=center.clone().sub(polar(a,.009,0))
      const id=section.vertex(star,0xfffecf,1)
      for(let j=0;j<10;j++){
        const angle=j*PI/5+i*.31,r=j%2?.022:.062
        const p=star.clone().add(polar(a+PI/2,sin(angle)*r,cos(angle)*r))
        section.vertex(p,0xfff6b7,.79)
        if(j)section.idx.push(id,id+j,id+j+1)
      }
      section.idx.push(id,id+10,id+1)
      for(let j=0;j<9;j++){
        const u=(i+.18+.64*(.5+.5*cos(i*73+31*j)))/8,t=.18+.54*(.5+.5*sin(11*i+4*j))
        const r=.012+.019*cos(13*i+6*j)**2
        const p=point(u,t)
        p.sub(polar(u*tau,.46*r,0))
        section.oval(p,r,r*1.21,r,j%3?0x256477:0xeaac4b,6,4)
      }
    }
    const g=section.geometry()
    const mesh=mount(whole,g,porcelain,base?'Star shell · cup':'Star shell · fragment')
    if(base)continue
    g.computeBoundingBox()
    const start=g.boundingBox.getCenter(v())
    g.translate(-start.x,-start.y,-start.z)
    mesh.position.copy(start)
    const a=(i+.5)*tau/8,axis=polar(a+PI/2,1,0)
    const angle=1.77+.254*sin(i*13)
    // Set each shard down on its lowest vertex, against the bed of moss.
    let low=1
    for(const p of grid)low=Math.min(low,p.sub(start).applyAxisAngle(axis,angle).y)
    const end=polar(a,.808+.068*cos(i*7),.097-low)
    pieces.push({mesh,start,end,axis,angle,i})
  }
  return (time,age)=>{
    const strain=smoothstep(age,0,1.3)*(1-smoothstep(age,1.31,1.56))
    const tap=Math.max(0,sin(time*2.52))**16
    const quiet=1-smoothstep(age,0,.35)
    whole.rotation.z=(quiet*.062*tap+strain*.129)*sin(time*22.7)
    whole.rotation.x=(quiet*.028*tap+strain*.057)*cos(time*26.9)
    heat.value=.14+.52*tap*quiet+strain*1.91+.62*(1-smoothstep(age,1.44,2.19))
    if(age<-1||age>3.65&&pieces[0].mesh.userData.landed)return
    for(const {mesh,start,end,axis,angle,i} of pieces){
      const delay=1.34+.027*(i%3)
      const p=clamp((age-delay)/(.707+.163*(.5+.5*cos(i*41))),0,1)
      const tumble=1-(1-p)**2
      mesh.position.lerpVectors(start,end,tumble)
      mesh.position.y+=(.341+.093*cos(7*i))*4*p*(1-p)
      mesh.quaternion.setFromAxisAngle(axis,angle*tumble)
      mesh.position.addScaledVector(axis,.0067*strain*sin(22*time+i))
      mesh.userData.landed=p===1
    }
  }
}

// Two smaller unbroken eggs and the fine grass beneath the outer wicker.
function lining(group){
  const straw=skin()
  for(let i=0;i<135;i++){
    const a=2.4*i,d=.48+.652*(.5+.5*cos(i*17.7))
    const h=.116+.051*sin(a*7)
    straw.tube([polar(a,d,h),polar(a+.17,d+.049,.181),polar(a+.335,d+.105,.129)],
      [.006,.018,.002],tint(0x663435,0xffc472,.61+.34*sin(i*28.1)),3)
  }
  for(const side of [-1,1]){
    const p=v(side*.948,side===1?.394:.36,.48)
    const r=side===1?.242:.198
    straw.oval(p,r,1.414*r,r,(t,a)=>tint(0x34788a,0xffe1a0,.48+.279*t+.166*sin(16*t+.58*sin(7*a))),16,12)
    for(let j=0;j<35;j++){
      const a=j*2.4,u=.761*sin(j*26)
      const q=p.clone().add(polar(a,.963*r*cos(u),1.394*r*sin(u)))
      const s=.015+.018*sin(j*19)**2
      straw.oval(q,s,s*1.28,s,j%3?0x8c5338:0xeab653,5,3)
    }
  }
  mount(group,straw.geometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Stargrass and unhatched eggs')
}

// Outside the garden the whole clutch fits in one draw. Keep the central
// egg last in the index buffer so it can disappear after hatching.
function clutch(group,world,heat){
  const lod=new T.LOD(),detail=new T.Group(),far=skin()
  for(const side of [-1,1]){
    far.oval(v(.948*side,.385,.48),.22,.315,.22,0xddbc85,8,6)
  }
  const hatched=far.idx.length
  far.oval(v(0,.781,0),.481,.676,.481,(u,a)=>tint(0x70acb8,0xf9dc9e,u+.23*cos(a*9)),12,10)
  const proxy=new T.Mesh(far.geometry(),new T.MeshLambertMaterial({vertexColors:true}))
  proxy.name='The distant clutch'
  group.add(lod)
  lod.addLevel(detail,0)
  lod.addLevel(proxy,world.mobile?16:23,.11)
  proxy.visible=false
  lining(detail)
  const crack=shell(detail,heat)
  return (time,age)=>{
    if(age>1.47)proxy.geometry.setDrawRange(0,hatched)
    crack(time,age)
  }
}

function hatchling(group,world){
  const clock={value:0},joy={value:0},look={value:0},tilt={value:0}
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:34,specular:0x544764})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{clock,joy,look,tilt})
    s.vertexShader='attribute vec2 flex;uniform float clock,joy,look,tilt;varying vec2 membrane;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wing=min(1.,flex.x),tail=max(0.,flex.y);
      float t=clock;
      membrane=vec2(flex.x-1.,-2.-flex.y);
      float flap=.148+.076*sin(4.7*t)+joy*(.43+.377*sin(t*18.3));
      float span=max(0.,abs(position.x)-.216);
      transformed.y+=span*wing*sin(flap);
      transformed.x+=sign(position.x)*span*wing*(cos(flap)-1.);
      transformed.z+=wing*span*(.19+.072*sin(t*4.2));
      transformed.x+=tail*tail*.139*sin(3.17*t-tail*2.97);
      transformed.y+=tail*.092*sin(t*2.85-tail*2.4);
      float w=smoothstep(.827,1.309,position.y)*(1.-wing);
      if(wing==0.&&flex.y<0.){
        float blink=pow(max(0.,cos(2.276*t+.66)),116.);
        transformed.y=mix(transformed.y,1.445+.725*(abs(position.x)-.168),blink);
      }
      vec3 q=transformed-vec3(0.,1.245,.427);
      q*=1.+.134*w;
      float turn=w*(look+.056*sin(2.154*t));
      float pitch=w*(tilt+.047*cos(3.659*t)+joy*(.121*sin(t*11.2)-.132));
      float roll=w*(.116*sin(1.98*t)+.149*joy);
      q.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q.xy;
      q.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*q.xz;
      q.yz=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*q.yz;
      transformed=q+vec3(0.,1.245,.427);
      transformed.y+=smoothstep(.385,1.16,position.y)*(.032*sin(3.42*t)+.036*joy);
    `)
    s.fragmentShader='varying vec2 membrane;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.81);
      outgoingLight+=(.247+.59*rim)*diffuseColor.rgb+max(vec3(0.),vColor.rgb-1.)*.823;
      if(membrane.y>=0.){
        float u=membrane.y,v=membrane.x;
        float striation=pow(max(0.,cos(33.*u+.73*sin(v*12.))),8.);
        outgoingLight+=diffuseColor.rgb*(.25*v+.17*striation);
      }
      #include <opaque_fragment>`)
  }
  const young=new T.LOD()
  for(const near of [true,false]){
    const geometry=wyvern(true,1,near)
    const colors=geometry.attributes.color
    for(let i=0;i<colors.count;i++){
      const r=colors.getX(i),g=colors.getY(i),b=colors.getZ(i)
      if(b>r&&g>r&&g>.026){
        const opal=tint(0x086e96,0xcafff5,Math.sqrt(g)*1.22)
        colors.setXYZ(i,opal.r,opal.g,opal.b)
      }
    }
    const mesh=new T.Mesh(geometry,mat)
    mesh.visible=near
    mesh.name='Hatchling of the Shell Garden'
    young.addLevel(mesh,near?0:world.mobile?14:19,.12)
  }
  group.add(young)
  young.visible=false
  return (time,delta,age,wave,bearing,height)=>{
    clock.value=time
    const emerge=smoothstep(age,1.479,2.168)
    young.visible=emerge>0
    if(!young.visible)return
    const greet=Math.max(0,1-smoothstep(age,2.4,3.58),1-smoothstep(wave,.771,1.79))
    const leap=clamp((wave-.161)/.857,0,1)
    const hop=4*leap*(1-leap)
    const first=clamp((age-1.59)/.88,0,1)
    joy.value=greet
    young.position.y=.14+.306*hop+.106*4*first*(1-first)
    young.scale.set(.73*emerge,.786*emerge*(1+.048*hop),.73*emerge)
    const gap=bearing-young.rotation.y
    const turn=atan2(sin(gap),cos(gap))
    young.rotation.y+=turn*(1-Math.exp(-3.8*delta))
    look.value=clamp(turn,-.541,.541)+.192*cos(time*1.6)
    tilt.value=clamp(-height-.14,-.44,.137)
  }
}

function sparks(group){
  const star=new T.OctahedronGeometry(1)
  const count=54,cloud=new T.InstancedMesh(star,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),count)
  cloud.name='Star-shell motes'
  cloud.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cloud.boundingSphere=new T.Sphere(v(0,1,0),4)
  cloud.visible=false
  group.add(cloud)
  for(let i=0;i<count;i++)cloud.setColorAt(i,new T.Color(i%4?0xffca6a:0x8afafa))
  const stamp=new T.Object3D()
  return (time,age,wave)=>{
    const birth=wave>age,elapsed=birth?age-1.33:wave
    cloud.visible=elapsed>=0&&elapsed<2.49
    if(!cloud.visible)return
    for(let i=0;i<count;i++){
      const p=clamp((elapsed-.014*i)/(1.27+.33*sin(13*i)),0,1)
      const a=i*2.4+p*2.25+.16*time,r=(birth?.412:.33)+(.84+.37*sin(i*27))*p
      stamp.position.set(r*sin(a),.73+.54*(i%2)+p*(1.7+.33*cos(i*13)),r*cos(a))
      const d=.037*sin(PI*p)**.73
      stamp.scale.set(d*.55,d*(1.11+.762*sin(3*p+19*i)),d*.55)
      stamp.rotation.set(.216*cos(a),a,.235*sin(a))
      stamp.updateMatrix()
      cloud.setMatrixAt(i,stamp.matrix)
    }
    cloud.instanceMatrix.needsUpdate=true
  }
}

export function hatch(world,top){
  const group=new T.Group()
  group.name='The Shell Garden'
  group.position.copy(top)
  group.rotation.y=atan2(5,-2.6)
  world.scene.add(group)
  const heat={value:0}
  const crack=clutch(group,world,heat),move=hatchling(group,world),flash=sparks(group)
  let start=Infinity,waved=-Infinity,previous=0,heard=false
  return (time,hero,ride)=>{
    const dx=(hero?.x??0)-top.x,dz=(hero?.z??72)-top.z,d=hypot(dx,dz)
    const age=time-start,wave=time-waved
    const delta=clamp(time-previous,0,.18)
    previous=time
    const near=hero&&!ride&&d<7.15
    if(near){
      if(!Number.isFinite(start)){
        world.prompt?.('Coax the egg to hatch',()=>{
          if(!Number.isFinite(start))start=time
        },[top.x,top.y+.75,top.z])
      }else if(age<3.75||wave<2.48)world.prompt?.()
      else world.prompt?.('Wave to the hatchling',()=>{
        if(time-waved<2.48)return
        waved=time
        world.chime?.()
      },[top.x,top.y+.95,top.z])
    }
    if(age>1.745&&!heard){
      heard=true
      if(d<12)world.chime?.()
    }
    crack(time,age)
    const bearing=near?atan2(dx,dz)-group.rotation.y:0
    const height=near?atan2((world.ground?.(hero.x,hero.z)??top.y)+1.54-top.y-1.267,d):0
    move(time,delta,age,wave,bearing,height)
    flash(time,age,wave)
  }
}

