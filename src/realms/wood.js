import * as T from 'three'
import {forest,bake,poolMap,surface} from './wood-flora.js'
import {archive,windows} from './wood-archive.js'
import {batch,dice,mix,polar,tau,v,place} from './wood-kit.js'
const {sin,cos,hypot,PI}=Math
function scenery(ctx){
  const {scene,tex,ground,trail,clock,mobile}=ctx
  const sky=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{t:clock,cloud:{value:tex}},
    vertexShader:`varying vec3 ray;void main(){
      ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    }`,
    fragmentShader:`varying vec3 ray;uniform float t;uniform sampler2D cloud;
    void main(){
      vec3 d=normalize(ray);
      vec2 uv=d.xz/(.36+max(0.,d.y));
      float m=texture2D(cloud,.083*uv+t*.00066).r*.661+texture2D(cloud,uv*.36).r*.339;
      float lift=smoothstep(0.,.3,d.y);
      vec3 c=mix(mix(vec3(.025,.051,.114),vec3(.05,.075,.15),lift),vec3(.005,.009,.034),smoothstep(.05,.66,d.y));
      c+=lift*vec3(.075,.07,.15)*smoothstep(.47,.81,m);
      float nebula=abs(d.y-.62+.24*d.x+.1*sin(6.*d.z)+.22*m);
      c+=lift*vec3(.09,.17,.24)*exp(-nebula*8.)*m;
      vec2 cell=uv*167.;
      float salt=fract(sin(dot(floor(cell),vec2(8.67,17.34)))*37733.);
      vec2 shy=.2+.6*fract(vec2(salt*37.,salt*91.7));
      float spot=length(fract(cell)-shy);
      c+=lift*step(.93,salt)*(.75+.25*sin(298.*salt+t))*exp(-spot*spot*75.)*vec3(.79,.98,1.22);
      float moon=length(d-normalize(vec3(-.29,.379,-1.)));
      c+=vec3(.3,.45,.66)*exp(-moon*7.)+vec3(.92,.96,.9)*(.72+.4*m)*(1.-smoothstep(.067,.069,moon));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  place(scene,'Ink and stardust',new T.SphereGeometry(700,27,17),sky)
  const cut=mobile?120:164,g=new T.PlaneGeometry(192,192,cut,cut).rotateX(-PI/2),p=g.attributes.position,h=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    p.setY(i,ground(x,z));h.push(trail(x,z))
  }
  g.setAttribute('path',new T.Float32BufferAttribute(h,1))
  g.computeVertexNormals()
  // Worn flagstones on the walk, fallen leaves and moss beside it. Everything
  // is drawn from the ground position, so nothing slides or repeats.
  const m=surface(new T.MeshLambertMaterial(),ctx,{key:'floor',pools:true,warm:.72,head:'attribute float path;varying float way;',vertex:'way=path;',declare:`varying float way;
    vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
    // Distance to the nearest joint, then a random number for the slab.
    vec3 slabs(vec2 p){
      vec2 c=floor(p),f=p-c,id=c;float a=9.,b=9.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
        vec2 o=vec2(float(i),float(j)),q=o+.16+.68*hash2(c+o)-f;
        q=abs(q);float d=max(q.x*.94+q.y*.36,q.y*.94+q.x*.36);
        if(d<a){b=a;a=d;id=c+o;}else b=min(b,d);
      }
      return vec3(b-a,hash2(id+7.));
    }
    // One fallen leaf in each cell, at any angle.
    vec3 leafAt(vec2 p,float seed){
      vec2 c=floor(p),k=hash2(c+seed),f=p-c-.5-(k-.5)*.34;
      float a=k.x*6.283+k.y*3.;f=mat2(cos(a),sin(a),-sin(a),cos(a))*f;
      float rib=abs(f.y),shape=.17*(1.-pow(abs(f.x)/.4,1.7));
      return vec3(smoothstep(-.012,.02,shape-rib)*step(abs(f.x),.4),smoothstep(0.,.03,rib)*.35+.65,k.y);
    }
    // Star charts of brass, set into slate at the landings.
    float starChart(vec2 p,float w){
      float r=length(p);
      vec2 d=abs(p);
      float arm=max(d.x,d.y)+min(d.x,d.y)*3.6;
      vec2 b=abs(mat2(.707,.707,-.707,.707)*p);
      float ray=max(b.x,b.y)+min(b.x,b.y)*3.8;
      float mark=min(abs(arm-.76),abs(ray-.55));
      float ring=min(abs(r-.961),min(abs(r-.89),abs(r-.34)));
      float div=abs(fract(atan(p.y,p.x+.00001)*7.63944)-.5);
      float tick=(1.-smoothstep(.006,.02+w,div*.13))*(1.-smoothstep(.033,.033+w,abs(r-.8)));
      float ink=max(tick,1.-smoothstep(.003,.016+w,min(mark,ring)));
      return max(ink,1.-smoothstep(.048,.076+w,r))*(1.-smoothstep(.017,.051,w));
    }`,
  color:`
    vec2 q=wpos.xz;
    float g=texture2D(noise,q*.324).r,n=texture2D(noise,q*.062).r,a=texture2D(noise,q*.014).r,fine=texture2D(noise,q*1.31).r;
    float w=max(.0005,length(fwidth(q))),crisp=1.-smoothstep(.02,.085,w);
    float rim=way+.9*(n-.5)+.5*(g-.5);
    // Damp loam, then a carpet of leaves.
    vec3 c=mix(vec3(.05,.036,.026),vec3(.105,.072,.043),g);
    vec3 dry=mix(vec3(.15,.082,.034),vec3(.075,.055,.036),n);
    if(crisp>.01){
      vec3 l0=leafAt(q*3.1+n*.6,3.),l1=leafAt(q*4.3+9.,11.),l2=leafAt(q*3.6-g*.5+31.,19.);
      vec3 t0=mix(vec3(.075,.05,.03),vec3(.2,.1,.032),l0.z),t1=mix(vec3(.05,.055,.026),vec3(.27,.15,.045),l1.z*l1.z),t2=mix(vec3(.09,.042,.026),vec3(.16,.13,.06),l2.z);
      vec3 near=c*.7;
      near=mix(near,t0*l0.y,l0.x);near=mix(near*(1.-.35*l1.x),t1*l1.y,l1.x*step(.25,l1.z));near=mix(near,t2*l2.y,l2.x*step(.45,l2.z));
      relief=(l0.x*.012+l1.x*.02+l2.x*.026*step(.45,l2.z))*crisp;
      c=mix(mix(c,dry,.6),near*1.18,crisp);
    }else c=mix(c,dry,.6);
    float moss=smoothstep(.47,.61,n*.55+a*.35+g*.22);
    vec3 green=mix(vec3(.022,.055,.022),vec3(.105,.165,.048),g*.7+fine*.45-.1);
    c=mix(c,green,moss*(.62+.38*smoothstep(1.6,3.2,way))*smoothstep(.25,.5,fine+moss*.55));relief+=moss*(g*.06+fine*.03);
    // The walk.
    if(rim<2.3){
      vec3 s=slabs(q*.98+vec2(n,a)*.5);
      float keep=1.-smoothstep(.95,1.75,rim+(s.y-.5)*1.1),joint=smoothstep(.02,.075+w,s.x);
      vec3 stone=mix(vec3(.13,.12,.115),vec3(.235,.205,.172),s.z*.7+.3*n)*(.62+.42*g+.3*fine);
      stone=mix(stone,green*1.2,.55*smoothstep(.55,.72,g+.3*(1.-joint)));
      vec3 bed=mix(vec3(.075,.056,.04),green,.45*n+.25);
      vec3 path=mix(bed,stone,joint);
      // Swept clear in the middle, leaves blown to the edges.
      float drift=smoothstep(.2,1.5,rim+.8*(g-.5));
      c=mix(c,mix(path,c,drift*.35*(1.-joint*.5)),keep);
      relief=mix(relief,joint*.045+fine*.012+s.y*.02,keep);
    }
    c*=.8+.4*n;
    vec2 delta=q-vec2(.25,69.89);
    if(q.y<50.)delta=q-vec2(-4.,34.);
    if(q.y<23.)delta=q-vec2(0.,2.);
    if(q.y< -13.)delta=q-vec2(31.,-33.);
    float d=length(delta),alloy=0.;
    if(d<1.23){
      float edge=1.-smoothstep(.996,1.047,d);
      alloy=starChart(delta,w)*edge;
      c=mix(c,vec3(.052,.06,.085)*(.62+.738*g),edge);
      c=mix(c,vec3(.72,.46,.17)*(.6+.5*g),alloy);
      relief=mix(relief,alloy*.02+g*.008,edge);
    }
    diffuseColor.rgb*=c*1.55;
  `,relief:' '})
  m.userData.bump=.8
  place(scene,'The leaf-strewn walk',g,m).receiveShadow=true
  place(scene,'The violet mist',new T.PlaneGeometry(860,860).rotateX(-PI/2).translate(0,-.33,0),new T.MeshBasicMaterial({color:0x2c405f}))
}
// Soft-edged shafts share one translucent pass. They fade when the
// camera enters them, so there is no hard near-plane cut on a flyover.
function shafts(ctx){
  const r=dice(28473),pos=[],uv=[],idx=[]
  for(let j=0;j<29;j++){
    const a=r(-.4,.4),x=r(-52,48),z=r(-35,61),w=r(1.38,6.28)
    const y=ctx.ground(x,z)
    for(const u of [-1,1])for(const t of [0,1]){
      const p=v(x-17*t,y-2+51*t,z-8*t).add(polar(a+PI/2,u*w*(1-.61*t)))
      pos.push(p.x,p.y,p.z);uv.push(u,t)
    }
    const i=j*4
    idx.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  const mat=new T.ShaderMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 q;varying vec3 at;void main(){
      q=uv;at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
    }`,
    fragmentShader:`varying vec2 q;varying vec3 at;void main(){
      float d=length(at-cameraPosition);
      float f=pow(max(0.,1.-q.x*q.x),3.)*smoothstep(0.,.12,q.y)*(1.-smoothstep(.77,1.,q.y));
      f*=smoothstep(2.,14.,d)*(1.-smoothstep(63.,117.,d));
      gl_FragColor=vec4(.46,.64,.9,.07*f*(.82+.18*sin(18.*q.x)));
      #include <colorspace_fragment>
    }`
  })
  mat.forceSinglePass=true
  place(ctx.scene,'Moonlight through the crowns',g,mat)
}

function motes(ctx){
  const xyz=[],uv=[],color=[],attr=[],idx=[]
  function add(p,w,c,alpha=.6,fly=0){
    const i=xyz.length/3,hue=new T.Color(c)
    for(const x of [-1,1])for(const y of [-1,1]){
      xyz.push(p.x,p.y,p.z);uv.push(x,y)
      color.push(hue.r,hue.g,hue.b);attr.push(w,alpha,fly)
    }
    idx.push(i,i+2,i+3,i,i+3,i+1)
  }
  function finish(){
    const r=dice(6357)
    for(let j=0;j<(ctx.mobile?1100:1700);j++){
      const x=r(-60,60),z=r(-49,74),y=ctx.ground(x,z)
      if(y<0)continue
      add(v(x,y+r(.4,2.57)+r()**3*15,z),r(.117,.437),j%7===3?0xffb9a0:j%4===1?0x9fe6dc:0xffc562,r(.616,1),r(.34,1))
    }
    for(let j=0;j<265;j++){
      const x=r(-60,60),z=r(-49,74)
      add(v(x,ctx.ground(x,z)+.39,z),r(5.7,14),j%2?0x7fa6c4:0x8f9cc8,.075,-1)
    }
    const g=new T.BufferGeometry()
    for(const [key,arr,n] of [['position',xyz,3],['uv',uv,2],['tint',color,3],['traits',attr,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
    g.setIndex(idx)
    const m=new T.ShaderMaterial({
      uniforms:{t:ctx.clock,call:ctx.pulse},depthWrite:false,blending:T.AdditiveBlending,transparent:true,
      vertexShader:`attribute vec3 tint,traits;uniform float t,call;varying vec2 p;varying vec4 light;varying float bug;
      void main(){
        vec3 q=position;
        float f=traits.z;
        float phase=t*f+q.x*7.7+q.z*3.71;
        float glow=traits.y;
        if(f>0.){
          q+=vec3(sin(phase),.46*cos(phase*1.42)+call*4.,cos(phase))*(1.+1.92*call);
          glow*=.61+.39*cos(4.7*phase);
        }
        vec4 eye=modelViewMatrix*vec4(q,1.);
        eye.xy+=uv*traits.x*vec2(.5,f<0.?.081:.5);
        gl_Position=projectionMatrix*eye;
        bug=f;p=uv;
        light=vec4(tint,glow*exp(-.00015*eye.z*eye.z)*smoothstep(.27,1.3,-eye.z));
      }`,
      fragmentShader:`varying vec4 light;varying vec2 p;varying float bug;
      void main(){
        float d=dot(p,p);
        float f=exp(-d*4.)*.61;
        if(bug>0.)f+=1.71*exp(-d*57.);
        gl_FragColor=vec4(light.rgb,light.a*f);
        #include <colorspace_fragment>
      }`
    })
    place(ctx.scene,'Fireflies and lantern halos',g,m)
  }
  return {add,finish}
}
function stories(ctx){
  const s=batch(),r=dice(1734)
  // An open book: leather boards, brass corners and pages that arch from the
  // spine. The shader beats each side about the hinge.
  for(const side of [-1,1]){
    const at=(x,y,z)=>v(side*x,y,z)
    s.face(0xffffff,at(.02,-.02,-.38),at(.02,-.02,.38),at(.59,.02,.38),at(.59,.02,-.38))
    s.face(0xffffff,at(.59,.02,-.38),at(.59,.02,.38),at(.59,.045,.38),at(.59,.045,-.38))
    for(const z of [-1,1])s.face(0xd9a14e,at(.6,.0,.39*z),at(.48,-.012,.39*z),at(.6,.0,.27*z))
    for(let k=0;k<3;k++){
      const rise=t=>.035+k*.022+(.05+.028*k)*sin(PI*Math.pow(t,.55)),wide=.545-k*.022,c=mix(0xc9a878,0xfff0cf,k/2)
      for(let i=0;i<4;i++)s.face(c,at(wide*i/4,rise(i/4),-.355),at(wide*i/4,rise(i/4),.355),at(wide*(i+1)/4,rise((i+1)/4),.355),at(wide*(i+1)/4,rise((i+1)/4),-.355))
    }
    for(let j=0;j<6;j++){
      const y=t=>.084+.106*sin(PI*Math.pow(t,.55))+.004,z=-.25+j*.095
      s.face(0x6d5348,at(.1,y(.2),z),at(.1,y(.2),z+.022),at(.44-j%3*.05,y(.87-j%3*.1),z+.022),at(.44-j%3*.05,y(.87-j%3*.1),z))
    }
  }
  s.box(0xe08a35,v(0,.1,.06),.035,.012,.9)
  ctx.books.push({p:v(2.51,ctx.ground(2.51,66)+2.23,66),anchor:true,size:1.28,yaw:-.79})
  for(let i=0;i<64;i++){
    const a=r(0,tau),p=i<16?v(r(-7,7),r(10.4,22.7),r(11,61)):v(0,0,-18).add(polar(a,r(10,20),r(12,39)))
    ctx.books.push({p,size:r(.55,1.52),yaw:a})
  }
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x4a3420})
  m.onBeforeCompile=s=>{
    s.uniforms.time=ctx.clock
    s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float a=time*3.31+instanceMatrix[3].x;
      transformed.y+=abs(position.x)*(.3+.292*sin(a));
      transformed.z+=.089*abs(position.x)*sin(a);
      // The boards take one of six dyes. Pages stay cream.
      if(color.r>.99&&color.b>.99){
        float dye=floor(fract(instanceMatrix[3].z*.37+float(gl_InstanceID)*.618)*5.99);
        vColor.rgb=dye<1.?vec3(.21,.035,.028):dye<2.?vec3(.03,.11,.12):dye<3.?vec3(.24,.105,.025):dye<4.?vec3(.045,.085,.05):dye<5.?vec3(.05,.055,.15):vec3(.14,.045,.075);
      }`)
  }
  const mesh=new T.InstancedMesh(s.geometry(),m,ctx.books.length)
  mesh.name='Books in flight';mesh.frustumCulled=false
  ctx.scene.add(mesh)
  const dummy=new T.Object3D()
  return (time,focus,age)=>{
    ctx.books.forEach(({p,size,yaw=0,anchor},i)=>{
      const t=i*27.1+time*(.56+.13*cos(i*3))
      dummy.position.copy(p)
      if(anchor){
        dummy.position.y+=.157*sin(t*2.3)
        if(focus&&p.distanceTo(focus)<8.5){
          const target=focus.clone().lerp(p,.431)
          target.y=focus.y+1.76
          dummy.position.lerp(target,ctx.pulse.value)
        }
      }
      else{
        dummy.position.add(polar(t,2.91,1.58*cos(t*.91)))
        if(focus&&i<21){
          const to=focus.clone().add(polar(time*.83+i*2.4,3.73+1.8*cos(i*19),2.68+1.19*sin(time*2+i)))
          dummy.position.lerp(to,ctx.pulse.value)
        }
      }
      dummy.rotation.set(.349+.1*cos(t),yaw+(anchor?.15*sin(t):t*.56),.14*sin(2*t),'YXZ')
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      mesh.setMatrixAt(i,dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate=true
  }
}
export function build(world){
  const ctx={...world,solid:batch(),lit:batch(),books:[],lamps:[],panes:windows(),pools:{value:null},pulse:{value:0}}
  const {scene,ground,sites}=ctx
  // Slate moonlight and warm earth bounce, so lamplight is the only gold.
  scene.fog?.color.set(0x2c405f)
  world.sun?.color.set(0xa9c6f2)
  scene.traverse(o=>{if(o.isHemisphereLight){o.color.set(0x9db8e2);o.groundColor.set(0x5b4c44);o.intensity=1.5}})
  scenery(ctx)
  shafts(ctx)
  const glow=motes(ctx)
  ctx.light=glow.add
  const level=archive(ctx)
  const finishWood=forest(ctx)
  glow.finish()
  ctx.pools.value=poolMap(ctx.lamps,ground)
  world.pools=ctx.pools
  // Held by a material as well, so leaving the region frees it.
  scene.getObjectByName('The leaf-strewn walk').material.lampPools=ctx.pools.value
  finishWood()
  ctx.panes.finish(ctx)
  const main=place(scene,'The Starleaf Archive',bake(ctx.solid.geometry(),ctx.lamps,true),surface(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),ctx,{key:'joinery',warm:.8,color:`float worn=texture2D(noise,vec2(wpos.x+wpos.z,wpos.y*.4)*.7).r;diffuseColor.rgb*=.72+.52*worn;`}))
  main.castShadow=main.receiveShadow=true
  const magic=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const event={value:new T.Vector4(0,0,0,-1)}
  magic.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{rite:event,wake:ctx.pulse,time:ctx.clock})
    s.vertexShader='uniform vec4 rite;uniform float wake,time;varying float response;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 q=position-rite.xyz;
      response=wake*(1.-smoothstep(2.1,7.1,length(q.xz)));
      if(rite.w==3.&&length(q.xz)<1.59&&q.y>1.75&&q.y<3.56){
        float a=wake*(3.16+1.48*sin(time*.87));
        transformed.xz=rite.xz+mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;
        transformed.y+=wake*.28*sin(5.*time+q.z);
      }
      if(rite.w==1.)transformed.y+=response*.21*sin(6.*time+position.x);
      if(rite.w==2.)transformed.xz+=q.xz*response*.22;
    `)
    s.fragmentShader='varying float response;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=response*(vec3(.45,.11,.16)+.66*diffuseColor.rgb);
      #include <opaque_fragment>`)
  }
  place(scene,'Silk lanterns',ctx.lit.geometry(),magic)
  const fly=stories(ctx)
  const echo=new T.PointLight(0x3deaff,0,11)
  scene.add(echo)
  const warm=new T.PointLight(0xff9a48,25,9)
  warm.position.set(0,level+2.45,-6.55)
  scene.add(warm)
  const actions=['Borrow a book','Wake the caps','Light the nursery','Turn the orrery','Open the last book']
  let since=-100,focus
  return (t,camera,ride,hero)=>{
    const age=t-since
    ctx.pulse.value=T.MathUtils.smoothstep(age,0,1.93)*(1-T.MathUtils.smoothstep(age,5.47,8.74))
    fly(t,focus,age)
    echo.intensity=ctx.pulse.value*(26+7*cos(t*5.69))
    if(ride){
      const u=t-ride.since,a=ride.turn||0,e=(ride.lift??.52)-.52
      if(ride.deck){
        camera.position.set(.91*sin(u*.21),level+2.34+.145*cos(u*.32),-3.924)
        camera.lookAt(0,level+2.077,-8.71)
        camera.rotation.reorder('YXZ')
        camera.rotation.y-=a
        camera.rotation.x-=e
      }else{
        camera.position.set(8.4*sin(u*.155-a),23+11*e+4.89*cos(u*.21),18+5.26*cos(u*.155-a))
        camera.lookAt(0,23,-13)
      }
    }else if(hero&&age>8.74){
      const i=sites.findIndex(p=>hypot(hero.x-p.x,hero.z-p.z)<7.8)
      if(i>=0||hypot(hero.x,hero.z-72)<12){
        const seen=sites[i]?.look||{x:2.51,z:66},at=[seen.x,ground(seen.x,seen.z)+2.2,seen.z]
        ctx.prompt?.(actions[i]||'Summon the books',()=>{
          since=t
          focus=v(hero.x,ground(hero.x,hero.z),hero.z)
          const p=sites[i]?.look||hero
          event.value.set(p.x,ground(p.x,p.z),p.z,i)
          echo.position.set(p.x,event.value.y+2.31,p.z)
          echo.color.set(i===2?0xff79c5:i===1?0x4dfffe:0xffcc76)
          ctx.chime?.()
        },at)
      }
    }
  }
}
