// Cobalt Line. Chalk, salt and steam. See docs/scene-contract.md.
import * as T from 'three'
import {noise} from '../scenery/horizon.js'
import {random} from '../route.js'
import {workshop} from '../scenery/relics.js'
import {archAt,pierAt,callTrain,trainPose} from '../scenery/sealine.js'
import {gull,plumed,joints} from '../cast/plumage.js'

const {PI,sin,cos,min,max,abs,hypot,sqrt}=Math,tau=PI*2
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>min(1,max(0,t))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

export const look={exposure:.8,glow:.085,saturation:1.07,chroma:.95,cel:.78}

// Points beside the viaduct: arch number, height, metres to the seaward side.
const beside=(i,y,v)=>archAt((i+161)%161).p(0,y,v).slice(0,3)
// The race needs its rival. Reading the camera offset tells the scene that
// this shot is on the air, and the train is called to the same bridge.
const race={live:false,last:-9}
export const shots=[
  // Off the cape: flowers, open air, then the whole line and its red engine.
  {seconds:8,fov:56,rider:[[1.5,63.4,77],[.5,63.6,69],[-5,59,48],[-4,48,18],[6,37,-12],[24,30,-32]],
    camera:{side:2.6,up:1.5,back:5.2,swing:-7.4},look:'rider'},
  // Neck and neck with the engine, white cliffs behind the arches.
  {seconds:10,fov:54,rider:[-5,-3.4,-1.8,-.2,1.4].map((i,n)=>beside(Math.round(i),[23.8,23,23.1,23.7,24.6][n],[-12.6,-11.6,-11.2,-11.4,-12.6][n])),
    camera:{get side(){race.live=true;return -4.9},up:.2,back:-3.8,swing:1.2},look:'rider'},
  // Under an arch, low over the shoals, and up the chalk face.
  {seconds:11,fov:60,rider:[beside(0,8,-84),beside(0,6.4,-40),beside(0,7,-2),beside(0,9,30),[17,22,8],[11,45,27],[4,70,41]],
    camera:{side:1.7,up:1.1,back:6.2,swing:-4.2},look:'rider'},
  // Around the Breakwater light, with the cape and the line beyond it.
  {seconds:10,fov:52,rider:[[-181,27,-196],[-160,33,-212],[-130,38,-212],[-103,41,-198],[-84,41,-170],[-62,38,-140]],
    camera:{side:-4.6,up:.9,back:-4.8,swing:-1.5},look:'rider'}
]

// ---- Chalk ---------------------------------------------------------------
// One material for the headland and the stacks: flint lines, rain stains,
// turf wherever a ledge can hold it and a weedy foot.
export function chalk(tex){
  const m=new T.MeshLambertMaterial({color:0xffffff})
  m.userData.bump=1.5
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.vertexShader='attribute float hollow;varying float shade;varying vec3 rock,lean;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrock=position;lean=normal;shade=hollow;')
    s.fragmentShader='varying float shade;varying vec3 rock,lean;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        vec3 p=rock,n=normalize(lean);
        vec2 q=abs(n.x)>abs(n.z)?p.zy:p.xy;
        float broad=texture2D(grain,q*vec2(.006,.009)).r,mid=texture2D(grain,q*.034+.2).r,fine=texture2D(grain,q*vec2(.13,.21)).r,grit=texture2D(grain,q*.7).r;
        vec3 c=mix(vec3(.66,.60,.49),vec3(.91,.875,.79),clamp(.15+.62*mid+.5*broad,0.,1.));
        c*=.7+.34*fine+.16*grit;
        c*=mix(vec3(1.),vec3(.40,.43,.50),shade);
        // Beds dip gently to the east. Flints pick out every few metres.
        float bed=p.y+.045*p.x+2.6*(broad-.5)+.7*(mid-.5),layer=bed/2.9,px=fwidth(layer);
        float line=1.-smoothstep(.02,.05+px,abs(fract(layer)-.5));
        c*=1.-.42*line*smoothstep(.38,.6,fine*.6+mid*.4)*(1.-smoothstep(.2,.7,px));
        c*=.93+.12*step(.5,fract(layer*.5));
        // Vertical cracks and the ochre washed out of the soil above.
        float crack=texture2D(grain,vec2((p.x+p.z)*.062,p.y*.0075)).r;
        c*=1.-.4*smoothstep(.6,.78,crack);
        float wash=texture2D(grain,vec2((p.x+p.z)*.031+.4,p.y*.003)).r;
        c=mix(c,vec3(.60,.45,.26)*(.7+.5*fine),.42*smoothstep(.54,.76,wash)*smoothstep(8.,46.,p.y));
        // Turf and samphire.
        float turf=smoothstep(.5,.74,n.y+.42*(mid-.5)+.25*(fine-.5));
        vec3 green=mix(vec3(.07,.13,.022),vec3(.25,.33,.07),clamp(fine*.9+.7*(mid-.35),0.,1.))*(.45+.95*grit);
        c=mix(c,green,turf*smoothstep(3.,7.,p.y));
        // Low water: dark weed, wet chalk, then the bleached splash zone.
        float tide=p.y+2.2*(mid-.5)+1.1*(fine-.5);
        c*=mix(vec3(.6,.62,.58),vec3(1.),smoothstep(1.8,6.5,tide));
        c=mix(c,mix(vec3(.04,.055,.02),vec3(.19,.2,.06),grit),.9*(1.-smoothstep(.9,2.2,tide)));
        diffuseColor.rgb=c;
      }`)
  }
  return m
}
function put(scene,name,geometry,material,o={}){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name;Object.assign(mesh,o);scene.add(mesh)
  return mesh
}

// The seaward face is one weathered sheet hung from the turf. It is draped
// over whatever already stands against the bluff, so nothing pokes through.
function headland({scene,ground,mobile},stone){
  const X0=-119,X1=119,dx=.7,nx=Math.round((X1-X0)/dx)+1,dy=.8,ny=82,LOW=-4
  const wall=new Float32Array(nx*ny).fill(1e3)
  for(const mesh of scene.children){
    if(!mesh.userData.coastRock||!mesh.geometry||/light/.test(mesh.name))continue
    const p=mesh.geometry.attributes.position.array,idx=mesh.geometry.index?.array
    for(let i=0,n=idx?idx.length:p.length/3;i<n;i+=3){
      const [a,b,c]=[0,1,2].map(j=>(idx?idx[i+j]:i+j)*3)
      const ax=(p[a]-X0)/dx,ay=(p[a+1]-LOW)/dy,bx=(p[b]-X0)/dx,by=(p[b+1]-LOW)/dy,cx=(p[c]-X0)/dx,cy=(p[c+1]-LOW)/dy
      const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
      const w=min(p[a+2],p[b+2],p[c+2])
      for(let v=max(0,Math.floor(min(ay,by,cy)));v<=min(ny-1,Math.ceil(max(ay,by,cy)));v++)
        for(let u=max(0,Math.floor(min(ax,bx,cx)));u<=min(nx-1,Math.ceil(max(ax,bx,cx)));u++){
          let z=w
          if(abs(area)>1e-5){
            const s=((u-ax)*(cy-ay)-(v-ay)*(cx-ax))/area,t=((bx-ax)*(v-ay)-(by-ay)*(u-ax))/area
            if(s<-.6||t<-.6||s+t>1.6)continue
            z=max(w,p[a+2]+clamp(s)*(p[b+2]-p[a+2])+clamp(t)*(p[c+2]-p[a+2]))
          }
          wall[v*nx+u]=min(wall[v*nx+u],z)
        }
    }
  }
  // The bluff itself, as a distance for each height.
  const crest=new Float32Array(nx),land=new Float32Array(nx*ny)
  for(let u=0;u<nx;u++){
    const x=X0+u*dx,edge=69.67-.00198*x*x+.51*sin(.67*x)+.8*sin(.18*x)
    crest[u]=ground(x,edge+.1)
    let z=edge+.1,h=crest[u]
    for(let v=ny-1;v>=0;v--){
      const y=LOW+v*dy
      while(h>y&&z>edge-13){z-=.2;h=ground(x,z)}
      land[v*nx+u]=z
    }
  }
  // Grow each buttress by a cell, then ease the steps between neighbours.
  let face=new Float32Array(nx*ny)
  const at=(a,u,v)=>a[clampInt(v,ny)*nx+clampInt(u,nx)]
  const hold=new Float32Array(nx*ny)
  for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
    let z=1e3
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)z=min(z,at(wall,u+i,v+j))
    face[v*nx+u]=hold[v*nx+u]=min(z-.3,land[v*nx+u]-.35)
  }
  for(let pass=0;pass<5;pass++){
    const next=new Float32Array(nx*ny)
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++)
      next[v*nx+u]=min(hold[v*nx+u],(at(face,u-1,v)+at(face,u+1,v)+at(face,u,v-1)+at(face,u,v+1)+2*at(face,u,v))/6)
    face=next
  }
  const sample=(a,x,y)=>{
    const u=clamp((x-X0)/(X1-X0))*(nx-1.001),v=clamp((y-LOW)/dy/(ny-1))*(ny-1.001),i=u|0,j=v|0,f=u-i,g=v-j
    return mix(mix(a[j*nx+i],a[j*nx+i+1],f),mix(a[(j+1)*nx+i],a[(j+1)*nx+i+1],f),g)
  }
  // Walk the lip: up one flank, round the corner, along the front and back.
  const lip=x=>69.67-.00198*x*x+.51*sin(.67*x)+.8*sin(.18*x)
  const step=mobile?2.3:.9,columns=[],R=7,E=112,zc=lip(E)+R+.1
  // The landward side is coarser. Only a long flight ever sees it.
  const rear=x=>128+.9*sin(.53*x)-.3
  for(let x=0;x>-E;x-=step*2.4)columns.push([x,rear(x),0,1,-420+x])
  for(let a=PI/2;a>0;a-=step*1.6/R)columns.push([-E-(R-.6)*cos(a),rear(-E)-R+R*sin(a),-cos(a),sin(a),-E-R*1.57-(rear(-E)-R-zc)-R*a])
  for(let z=rear(-E)-R;z>zc;z-=step*1.6)columns.push([-E-R+.6,z,-1,0,-E-R*1.57-(z-zc)])
  for(let a=0;a<PI/2;a+=step*(mobile?.35:.5)/R)columns.push([-E-(R-.6)*cos(a),zc-(R-.1)*sin(a),-cos(a),-sin(a),-E-R*(PI/2-a)])
  for(let x=-E;x<=E;x+=step)columns.push([x,lip(x)+.1,0,-1,x])
  for(let a=PI/2;a>0;a-=step*(mobile?.35:.5)/R)columns.push([E+(R-.6)*cos(a),zc-(R-.1)*sin(a),cos(a),-sin(a),E+R*(PI/2-a)])
  for(let z=zc;z<rear(E)-R;z+=step*1.6)columns.push([E+R-.6,z,1,0,E+R*1.57+(z-zc)])
  for(let a=0;a<PI/2;a+=step*1.6/R)columns.push([E+(R-.6)*cos(a),rear(E)-R+R*sin(a),cos(a),sin(a),E+R*1.57+(rear(E)-R-zc)+R*a])
  for(let x=E;x>=-step*2.4;x-=step*2.4)columns.push([x,rear(x),0,1,540-x])
  const V=mobile?30:60,U=columns.length,out=new Float32Array(U*(V+1)),pos=[],idx=[],hollow=new Float32Array(U*(V+1))
  columns.forEach(([x,z,nx,nz,s],i)=>{
    const top=ground(x,z),front=nz===-1
    let reach=0,h=top
    for(let j=V;j>=0;j--){
      const t=j/V,y=mix(-3.2,top-.02,1-(1-t)**1.25),loose=smooth(0,7,top-y)
      while(h>y&&reach<36){reach+=.25;h=ground(x+nx*reach,z+nz*reach)}
      // The corner takes over the last buttress of the front and lets it go.
      const end=nz<0&&!front?smooth(0,.95,-nz)*(lip(x<0?-E:E)-sample(face,x<0?-E:E,y)):0
      const base=front?z-sample(face,x,y):max(reach+(mobile?1.1:.5)+5.6*abs(nx*nz),end)
      // Buttresses, then ribs, then the beds that weather back.
      const big=6.2*(noise(s*.043+40,y*.006)-.42),ribs=3.1*(noise(s*.135+7,y*.02+3)-.4),small=1.1*(noise(s*.46,y*.11)-.42)
      const bed=1.15*(noise(y*.33+s*.012,s*.03+9)-.3)+.35*noise(y*1.1,s*.08)
      const scree=max(0,8.5*(noise(s*.071+3,2.7)-.42)*2-y)*1.05+.7*max(0,3-y)
      let o=base+loose*(max(-.1,big+ribs*.8+small)+bed)+scree
      // The swell has cut a few caves where the ribs meet.
      const cave=smooth(.6,.74,noise(s*.09+21,5.5))*(1-smooth(5,9.5,y+3*noise(s*.3,1)))
      o=max(o-cave*4.2,base)
      if(j===V)o=-.6
      out[i*(V+1)+j]=o
      pos[(i*(V+1)+j)*3]=x+nx*o;pos[(i*(V+1)+j)*3+1]=j===V?ground(x-nx*.6,z-nz*.6)-.06:y;pos[(i*(V+1)+j)*3+2]=z+nz*o
      if(i&&j){const k=i*(V+1)+j;idx.push(k-V-2,k-V-1,k,k-V-2,k,k-1)}
    }
  })
  // Recesses keep their shade although the sun looks straight at the face.
  const of=(i,j)=>out[clampInt(i,U)*(V+1)+clampInt(j,V+1)],w=mobile?[1,2,4]:[2,5,10]
  for(let i=0;i<U;i++)for(let j=0;j<=V;j++){
    let d=0
    for(const r of w)d+=(of(i-r,j)+of(i+r,j)+.8*of(i,j-(r>>1))+.8*of(i,j+(r>>1)))/3.6-of(i,j)
    hollow[i*(V+1)+j]=clamp(d*.17)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('hollow',new T.BufferAttribute(hollow,1))
  g.setIndex(idx);g.computeVertexNormals()
  const mesh=put(scene,'Salt stone headland',g,stone,{receiveShadow:true,castShadow:false})
  // Ledges wide enough to carry turf, for the planting pass.
  const ledges=[],N=g.attributes.normal
  for(let i=0;i<pos.length/3;i++)if(N.getY(i)>.72&&pos[i*3+1]>14&&i%(V+1)<V-1)ledges.push([pos[i*3],pos[i*3+1],pos[i*3+2]])
  const foot=columns.map((c,i)=>{let j=0;while(pos[(i*(V+1)+j)*3+1]<.4)j++;const k=(i*(V+1)+j)*3;return [pos[k]+c[2],pos[k+2]+c[3]]})
  return {mesh,ledges,foot}
}
const clampInt=(i,n)=>i<0?0:i>=n?n-1:i

// Old stacks and an arch stand where the headland used to reach.
function stacks({scene,mobile},stone){
  const pos=[],idx=[]
  function grid(n,m,fn){
    const base=pos.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      pos.push(...fn(i/n,j/m))
      if(i&&j){const k=base+i*(m+1)+j;idx.push(k-m-2,k-1,k,k-m-2,k,k-m-1)}
    }
  }
  const N=mobile?20:40,M=mobile?14:26
  const profile=[[0,1.32],[.06,1.2],[.1,.98],[.17,.93],[.3,1],[.42,.93],[.55,.95],[.7,.86],[.82,.84],[.91,.74],[.965,.5],[1,0]]
  const width=t=>{let i=1;while(i<profile.length-1&&profile[i][0]<t)i++;const [a,b]=profile[i-1],[c,d]=profile[i];return mix(b,d,(t-a)/(c-a))}
  function stack(x,z,r,h,seed,long=1,turn=0){
    grid(N,M,(u,v)=>{
      const a=-u*tau,ca=cos(a),sa=sin(a),t=v<.8?v*1.02:mix(.816,1,(v-.8)/.2)
      const f=1+.5*(noise(ca*1.7+seed,sa*1.7+t*1.1)-.5)+.26*(noise(ca*5+seed,sa*5+t*3)-.5)+.16*(noise(t*h*.55+seed,ca+3)-.5)
      const w=r*width(t)*f,p=w*ca*long,q=w*sa,y=-3+(h+3)*t+(t>.85?1.6*(noise(ca*2+seed,sa*2)-.5):0)
      return [x+p*cos(turn)-q*sin(turn)+h*.05*t*sin(seed),y,z+p*sin(turn)+q*cos(turn)]
    })
  }
  stack(96,-214,12.5,37,3.1,1.25,.3)
  stack(142,-206,5.4,24,8.4)
  stack(152,-218,3.1,11,5.7);stack(76,-196,3.6,8.5,1.9,1.4)
  stack(-26,-116,4.3,9.5,12.4,1.5,.9);stack(-33,-108,2.1,4.6,6.2)
  // The arch leaps from the big stack to its own leg in the sea.
  const path=new T.CatmullRomCurve3([[97,25.5,-213],[108,27.5,-211.5],[118,27,-210],[125.5,22.5,-209],[128,13,-208.4],[128.6,4,-208],[129,-5,-208]].map(p=>new T.Vector3(...p)))
  const p=new T.Vector3(),d=new T.Vector3(),box=(c,s)=>(abs(c)**4+abs(s)**4)**-.25
  grid(mobile?16:34,mobile?12:22,(t,v)=>{
    path.getPointAt(t,p);path.getTangentAt(t,d)
    const a=-v*tau,ca=cos(a),sa=sin(a),r=(4.7+1.7*smooth(.72,1,t)+.9*smooth(.35,0,t))*mix(1,box(ca,sa),.7)
      *(1+.42*(noise(ca*1.5+t*6,sa*1.5+4)-.5)+.2*(noise(p.y*.55+t*5,v*6)-.5))
    const s=ca*r,q=sa*r*1.12
    return [p.x-d.y*s,p.y+d.x*s,p.z+q]
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  g.setAttribute('hollow',new T.BufferAttribute(new Float32Array(pos.length/3),1))
  put(scene,'Salt stone stacks',g,stone).userData.coastRock=true
}

// ---- Sea -----------------------------------------------------------------
// Lace around every pier foot and a wake behind each boat. One draw.
function lace({scene,clock,mobile},tex){
  const boats=scene.children.filter(o=>o.name==='Cobalt • Packet boat')
  const n=mobile?44:74,first=n>>1,count=n+boats.length
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.4,polygonOffsetUnits:-3,
    uniforms:{time:clock,grain:{value:tex}},
    vertexShader:`varying vec2 at,world;varying float wake,seed,depth;
      void main(){
        // The vertical axis of a flat decal is free, so it carries kind and phase.
        wake=instanceMatrix[1].x;seed=instanceMatrix[1].y;at=position.xz*(wake>.5?vec2(26.,13.):vec2(17.,30.));
        vec4 p=instanceMatrix[0]*at.x+instanceMatrix[2]*at.y+instanceMatrix[3];p.w=1.;world=p.xz;
        vec4 v=viewMatrix*p;depth=-v.z;gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 at,world;varying float wake,seed,depth;uniform float time;uniform sampler2D grain;
      void main(){
        float a=texture2D(grain,world*.042+vec2(time*.006,-time*.009)).r,b=texture2D(grain,world*.15-vec2(time*.011,time*.004)).r;
        float web=1.-abs(a*.62+b*.38-.5)*7.,cover;
        if(wake>.5){
          // A narrow V, opening astern.
          float back=clamp((at.x+13.)/26.,0.,1.),arm=abs(abs(at.y)-(.7+(1.-back)*3.6));
          cover=(1.-smoothstep(.25,1.15,arm+.9*(a-.5)))*smoothstep(0.,.35,back)*.75+(1.-smoothstep(.3,2.2,abs(at.y)))*smoothstep(.15,.6,back)*web*.6;
          cover*=1.-smoothstep(.86,1.,back);
        }else{
          // Metres outside the pointed plinth of the pier.
          vec2 q=abs(at);float d=max(max(q.x-2.6,q.y-8.1),(q.x*1.05+q.y-9.2)*.7);
          float swell=.5+.5*sin(time*1.15+seed*6.3-d*1.7);
          float edge=1.-smoothstep(.15,.75+.75*swell,d+1.1*(a-.5));
          float rings=smoothstep(.1,.9,web)*(1.-smoothstep(.8,4.7+swell,d))*.62;
          cover=max(edge*.95,rings*(.55+.45*swell));
        }
        cover*=1.-smoothstep(240.,520.,depth);
        gl_FragColor=vec4(mix(vec3(.62,.86,.93),vec3(.94,.985,1.),cover),cover*.86);
        #include <colorspace_fragment>
      }`}),count)
  mesh.name='Cobalt • Sea lace';mesh.frustumCulled=false;mesh.renderOrder=1
  const o=new T.Object3D(),feet=[]
  const lay=(i,wake,seed)=>{o.updateMatrix();o.matrix.elements[4]=wake;o.matrix.elements[5]=seed;mesh.setMatrixAt(i,o.matrix)}
  for(let i=0;i<n;i++){
    const f=pierAt((i-first+161)%161),[x,,z]=f.p(0,0,-1.975)
    o.position.set(x,.16,z);o.rotation.y=f.yaw;lay(i,0,(i*.618)%1)
    for(const v of [5.4,-9.3])feet.push(f.p(0,0,v))
  }
  boats.forEach((b,i)=>{
    // Boats sail toward their own -x, so the wake lies along +x.
    o.position.set(b.position.x+cos(b.rotation.y)*8*b.scale.x,.17,b.position.z-sin(b.rotation.y)*8*b.scale.x)
    o.rotation.y=b.rotation.y+PI;o.scale.setScalar(b.scale.x);lay(n+i,1,0)
  })
  scene.add(mesh)
  return feet
}

// Swells burst against stone, hang for a moment and fall back.
function spray({scene,clock,mobile},tex,feet,foot){
  const roll=random(5113),spots=[]
  const near=feet.filter(p=>p[2]>-190&&p[0]>-190).slice(0,mobile?22:44)
  for(const p of near)spots.push([p[0],p[2],1.5+roll()*1.2])
  for(let i=0;i<(mobile?12:26);i++){const [x,z]=foot[Math.floor((i+roll())*foot.length/(mobile?12:26))];spots.push([x,z,1.8+roll()*2])}
  for(let i=0;i<(mobile?8:18);i++){const a=i*2.4;spots.push([-128+28*cos(a),-175+27*sin(a),2+roll()*2])}
  for(const [x,z,r] of [[96,-214,18],[127,-208,8],[142,-206,8],[-26,-116,8]])for(const a of [.6,1.6,2.6])spots.push([x+r*cos(a),z+r*sin(a)*.8,2.4])
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock,grain:{value:tex}},
    vertexShader:`varying vec2 at;varying float age,seed,fade;uniform float time;
      void main(){
        vec3 spot=instanceMatrix[3].xzy;seed=instanceMatrix[0].x;float beat=time*(.17+.09*seed)+seed*7.;age=fract(beat);
        float tall=spot.z*(.7+.6*fract(sin(floor(beat)*17.3+seed*91.)*431.7)),grow=1.-pow(1.-age,2.6);
        at=position.xy;
        vec4 p=viewMatrix*vec4(spot.x,tall*(2.*grow*(1.-.72*age))-.2,spot.y,1.);
        fade=1.-smoothstep(160.,420.,-p.z);
        p.xy+=at*tall*vec2(.55+.75*grow,.55+.55*grow);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec2 at;varying float age,seed,fade;uniform sampler2D grain;
      void main(){
        vec2 q=at*.11+vec2(seed*3.7,seed*1.9-age*.05);
        float n=texture2D(grain,q).r*.6+texture2D(grain,q*3.1).r*.4;
        float a=(1.-smoothstep(.12,.95,length(at*vec2(1.,.86+.3*at.y))+1.15*(n-.42)))*smoothstep(0.,.08,age)*(1.-smoothstep(.3,.95,age));
        if(a*fade<.01)discard;
        gl_FragColor=vec4(mix(vec3(.70,.86,.95),vec3(1.),n+.25*at.y),a*fade*.68);
        #include <colorspace_fragment>
      }`}),spots.length)
  spots.forEach(([x,z,tall],i)=>mesh.setMatrixAt(i,new T.Matrix4().set(roll(),0,0,x,0,1,0,tall,0,0,1,z,0,0,0,1)))
  mesh.name='Cobalt • Spray';mesh.frustumCulled=false;mesh.renderOrder=2;scene.add(mesh)
}

// ---- Gulls ---------------------------------------------------------------
// Herring gulls: grey mantles, black wing tips, long glides. The flight is a
// function of time in the vertex shader. A few keep company with the train.
export function gulls({scene,clock,mobile}){
  const roll=random(907),n=mobile?20:46,path=new Float32Array(n*4),beat=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    // centre x, centre z, radius, height
    const [x,z,r,h]=i<n*.22?[0,0,0,0]:i<n*.5?[-4+roll()*18,38+roll()*12,12+roll()*20,50+roll()*17]:
      i<n*.74?[-128,-175,13+roll()*20,34+roll()*20]:i<n*.9?[104,-212,12+roll()*18,20+roll()*24]:[20+roll()*30,-40,20+roll()*22,7+roll()*14]
    path.set([x,z,r,h],i*4);beat.set([roll()*tau,(i%2?1:-1)*(7.2+roll()*3)/(r||1),.9+roll()*.35,i<n*.22?1:0],i*4)
  }
  const train={value:new T.Vector4()},g=gull(!mobile),m=plumed('gull',{wing:joints.gull,whole:true,pale:.85,glow:.16,uniforms:{time:clock,train},head:'uniform float time;uniform vec4 train;',move:`
        // Each matrix holds an orbit and a rhythm instead of a pose.
        vec4 path=instanceMatrix[0],beat=instanceMatrix[1];
        float ph=beat.x,ang=ph+time*beat.y,head,bank=.0;vec3 seat;
        if(beat.w>.5){
          float side=sin(ph*3.)>0.?1.:-1.;
          vec2 u=vec2(-34.*fract(ph*1.7)+4.+3.*sin(time*.31+ph),side*(5.2+4.*fract(ph*2.3)+1.2*sin(time*.47+ph*2.)));
          seat=vec3(train.x+u.x*cos(train.w)+u.y*sin(train.w),train.y+3.4+5.*fract(ph*4.1)+.9*sin(time*.6+ph),train.z-u.x*sin(train.w)+u.y*cos(train.w));
          head=train.w-1.5708;bank=.16*sin(time*.47+ph*2.);
        }else{
          float r=path.z*(1.+.16*sin(ang*2.+ph));
          seat=vec3(path.x+r*cos(ang),path.w+2.2*sin(time*.23+ph*3.),path.y+r*sin(ang));
          head=-ang+(beat.y>0.?3.14159:0.);bank=beat.y>0.?-.38:.38;
        }
        float pace=smoothstep(.1,.7,sin(time*.42+ph*5.)),phase=time*8.6*(.88+.24*fract(ph*3.7))+ph*9.;
        beatWing(at,lean,stroke(phase,pace,.17+.04*sin(time*.7+ph)));
        at.y-=.04*sin(phase)*pace;at.xz=-at.xz;lean.xz=-lean.xz;
        float cb=cos(bank),sb=sin(bank),ch=cos(head),sh=sin(head);
        mat3 roll_=mat3(cb,sb,0.,-sb,cb,0.,0.,0.,1.),yaw_=mat3(ch,0.,-sh,0.,1.,0.,sh,0.,ch);
        lean=yaw_*roll_*lean;at=yaw_*roll_*(at*beat.z)+seat;`})
  const mesh=new T.InstancedMesh(g,m,n),one=new T.Matrix4()
  for(let i=0;i<n;i++){path.subarray(i*4,i*4+4).forEach((v,j)=>one.elements[j]=v);beat.subarray(i*4,i*4+4).forEach((v,j)=>one.elements[4+j]=v);mesh.setMatrixAt(i,one)}
  mesh.name='Cobalt • Gulls';mesh.frustumCulled=false;scene.add(mesh)
  return ()=>train.value.set(trainPose.x,trainPose.y,trainPose.z,trainPose.yaw)
}

// ---- The cape ------------------------------------------------------------
// A halt that never got its platform: rope fence, a bench for the view,
// and luggage left on the barrow for the next train.
function halt(world,tex){
  const {scene,ground,trail,block,mobile}=world,roll=random(6121)
  const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  solid.userData.bump=.5
  solid.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.vertexShader='varying vec3 spot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nspot=position;')
    s.fragmentShader='varying vec3 spot;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        float g=texture2D(grain,vec2(spot.x+spot.z,spot.y)*vec2(.55,.09)*4.).r,w=texture2D(grain,vec2(spot.x-spot.z,spot.y)*1.3).r;
        diffuseColor.rgb*=.62+.5*g+.24*w;
      }`)
  }
  const k=workshop(scene,{solid},true),first=scene.children.length
  const oak=0x7d6750,grey=0x958973,rope=0xc2a878,iron=0x2d333c,brass=0xc98f3c
  // Posts follow the lip. Each leans its own way and carries two ropes.
  for(const s of [-1,1]){
    let last=null
    for(let i=0;i<5;i++){
      const x=s*(2.75+i*2.35+roll()*.3),z=70.5-.0045*x*x+.25*roll(),y=ground(x,z),lx=.1*(roll()-.5),lz=.12*(roll()-.6)
      k.rod('solid',i%2?oak:grey,[x,y-.35,z],[x+lx,y+1.02,z+lz],.072,.058,mobile?6:9)
      k.rod('solid',0x5c4a39,[x+lx,y+1.02,z+lz],[x+lx*1.05,y+1.07,z+lz],.058,.03,mobile?6:9)
      const ties=[.93,.52].map(h=>[x+lx*h,y+h,z+lz*h])
      ties.forEach(([a,b,c],n)=>{
        k.ring('solid',rope,.07,.016,a,b,c,0,0,PI/2)
        if(last){
          const [p,q,r]=last[n],sag=.16+.1*roll()
          k.wire('solid',rope,Array.from({length:5},(_,j)=>{const t=j/4;return [mix(p,a,t),mix(q,b,t)-sag*4*t*(1-t),mix(r,c,t)]}),.017,mobile?3:5,mobile?6:12)
        }
      })
      last=ties
    }
  }
  // A frame that stands on the slope: across, up, along.
  const stand=(x,z,turn)=>{
    const y=ground(x,z),c=cos(turn),s=sin(turn)
    return {y,turn,at:(u,v,w)=>[x+u*c+w*s,y+v,z-u*s+w*c]}
  }
  const plank=(f,c,w,h,d,u,v,q,rx=0)=>k.box('solid',c,w,h,d,...f.at(u,v,q),0,f.turn,rx)
  // Bench of driftwood boards on iron ends, looking out to sea.
  {
    const x=-6.3,z=72.1,f=stand(x,z,.16)
    block(x,z,.8,1)
    for(let i=0;i<4;i++)plank(f,[grey,0xa29680,0x8b7c67,grey][i],2.1,.045,.115,0,.47+.006*(i%2),-.2+i*.135)
    for(let i=0;i<3;i++)plank(f,[0xa29680,grey,0x8b7c67][i],2.1,.11,.035,0,.66+i*.145,.34+i*.05,.3)
    for(const s of [-1,1]){
      const u=s*.86
      k.wire('solid',iron,[f.at(u,-.12,-.28),f.at(u,.2,-.2),f.at(u,.43,-.24),f.at(u,.45,.2),f.at(u,.72,.38),f.at(u,1.04,.48)],.028,mobile?4:6,mobile?12:20)
      k.wire('solid',iron,[f.at(u,-.12,.36),f.at(u,.18,.2),f.at(u,.43,.12)],.026,mobile?4:6,8)
      k.wire('solid',iron,[f.at(u,.7,.36),f.at(u,.74,.02),f.at(u,.68,-.22),f.at(u,.46,-.24)],.024,mobile?4:6,12)
    }
    // Somebody's scarf and a flask.
    k.turn('solid',0x3b6f7d,[[0,0],[.045,0],[.047,.17],[.03,.21],[.03,.25],[0,.25]],...f.at(.62,.505,-.02))
    plank(f,0xb6472f,.24,.02,.5,-.5,.51,.02);plank(f,0xb6472f,.24,.34,.02,-.5,.35,-.27)
  }
  // Porter's barrow with trunks.
  {
    const x=5.0,z=71.35,f=stand(x,z,-.4)
    block(x,z,.95,1.5)
    for(let i=0;i<5;i++)plank(f,i%2?0x6f4a30:0x80583a,1.75,.045,.165,0,.5,-.36+i*.18)
    for(const w of [-.42,.42])plank(f,0x5a3a26,1.95,.085,.07,0,.44,w)
    for(const s of [-1,1])for(const u of [-.55,.55]){
      const c=f.at(u,.24,s*.5)
      k.ring('solid',iron,.23,.024,...c,0,f.turn);k.rod('solid',brass,f.at(u,.24,s*.44),f.at(u,.24,s*.56),.045,.045,8)
      for(let i=0;i<4;i++){const a=i*PI/4+u;k.rod('solid',0x8a3226,f.at(u-.22*cos(a),.24-.22*sin(a),s*.5),f.at(u+.22*cos(a),.24+.22*sin(a),s*.5),.013,.013,4)}
    }
    k.wire('solid',iron,[f.at(-.95,.46,-.3),f.at(-1.22,.75,-.3),f.at(-1.3,1.06,-.3),f.at(-1.3,1.06,.3),f.at(-1.22,.75,.3),f.at(-.95,.46,.3)],.022,mobile?4:6,mobile?14:26)
    const trunk=(c,strap,w,h,d,u,v,q)=>{
      plank(f,c,w,h,d,u,v+h/2,q);plank(f,strap,w+.02,.035,d+.02,u,v+h*.72,q)
      for(const s of [-1,1])plank(f,strap,.055,h+.02,d+.025,u+s*w*.3,v+h/2,q)
      for(const s of [-1,1])for(const e of [-1,1])plank(f,brass,.07,.07,.03,u+s*(w/2-.03),v+.04,q+e*(d/2+.004))
      plank(f,brass,.09,.1,.02,u,v+h*.66,q+d/2+.012);plank(f,0x2c1c14,.22,.03,.03,u,v+h+.05,q)
    }
    trunk(0x274a63,0x8a5a33,.98,.46,.6,.18,.525,0)
    trunk(0x7e3b27,0xc49a62,.7,.3,.44,.12,.985,.02)
    trunk(0x9a7c4d,0x5b3622,.46,.34,.36,-.6,.525,.06)
    k.turn('solid',0xc7b48e,[[0,0],[.19,0],[.2,.17],[.205,.17],[.205,.215],[0,.23]],...f.at(.14,1.29,.02))
    k.ring('solid',0x7e2c38,.203,.012,...f.at(.14,1.4,.02),0,0,PI/2)
  }
  // Milepost of dressed chalk beside the path.
  {
    const f=stand(-2.45,71.4,.3)
    k.plaque('solid',0xd9cfb6,[[-.2,-.2],[.2,-.2],[.2,.5],[.13,.62],[0,.67],[-.13,.62],[-.2,.5]],.16,.02,...f.at(0,0,0),0,f.turn)
    plank(f,0x3a4149,.2,.024,.012,0,.44,.1);for(const s of [-1,0,1])k.rod('solid',0x3a4149,f.at(0,.41,.1),f.at(s*.075,.27,.1),.011,.008,4)
  }
  // Loose chalk, half sunk in the turf.
  for(let i=0;i<(mobile?12:26);i++){
    const s=i%2?1:-1,x=s*(2.6+roll()*13),z=70.7+roll()*2.6-.003*x*x,r=.09+.3*roll()**2
    if(trail(x,z)<r+1.7)continue
    const g=new T.IcosahedronGeometry(r,mobile?1:2),p=g.attributes.position,a=roll()*9
    for(let j=0;j<p.count;j++){const f=1+.55*(noise(p.getX(j)/r*1.7+a,p.getY(j)/r*1.7+p.getZ(j)/r*1.3+a)-.5);p.setXYZ(j,p.getX(j)*f*1.25,p.getY(j)*f*.75,p.getZ(j)*f)}
    g.computeVertexNormals();k.add('solid',i%3?0xd8cdb3:0xb9b09c,g,x,ground(x,z)+r*.12,z,0,a)
  }
  k.finish()
  for(const m of scene.children.slice(first))m.name='Cobalt • The unbuilt halt'
}

// Blue enamel, chipped by the weather. Letters need a canvas.
function nameboard({scene,ground,block}){
  const x=7.75,z=70.95,y=ground(x,z),root=new T.Group()
  root.position.set(x,y,z);root.rotation.y=-.5;root.name='Cobalt • Nameboard';scene.add(root);block(x,z,.5,2)
  const k=workshop(root,{post:new T.MeshLambertMaterial({vertexColors:true})},true)
  for(const s of [-1,1]){
    k.rod('post',0xe7dcc4,[s*1.02,-.6,0],[s*1.02,1.92,0],.062,.055,8)
    k.turn('post',0x9d2f22,[[0,0],[.08,0],[.09,.05],[.05,.1],[.065,.16],[0,.23]],s*1.02,1.92,0)
  }
  k.box('post',0xe7dcc4,2.2,.07,.075,0,1.78,0);k.box('post',0xe7dcc4,2.2,.07,.075,0,1.16,0)
  k.finish();root.children[0].name='Cobalt • Board posts'
  let map=null
  if(typeof document!=='undefined'){
    const el=document.createElement('canvas');el.width=768;el.height=208
    const c=el.getContext('2d'),r=random(77)
    c.fillStyle='#123c66';c.fillRect(0,0,768,208)
    c.strokeStyle='#efe6d0';c.lineWidth=9;c.strokeRect(15,15,738,178)
    c.fillStyle='#f3ead6';c.textAlign='center';c.textBaseline='middle';c.font='700 88px Georgia,serif'
    c.fillText('DAISY CAPE',384,90,680);c.font='italic 34px Georgia,serif';c.fillText('Cobalt Line · trains on the tide',384,158,640)
    for(let i=0;i<46;i++){
      // Chips cluster at the rim, each with a rusty heart.
      const a=r(),edge=r()<.75,px=edge?(r()<.5?r()*26:742+r()*26):r()*768,py=edge?a*208:r()*208,s=2+r()*r()*13
      for(const [q,f] of [['#e8e0cc',1],['#6b3a22',.72],['#3b2219',.4]]){c.fillStyle=q;c.beginPath();c.ellipse(px,py,s*f,s*f*(.6+.5*a),a*3,0,7);c.fill()}
    }
    map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  }
  const m=new T.MeshLambertMaterial({map,color:map?0xffffff:0x123c66});m.userData.bump=.2
  const board=put(root,'Cobalt • Enamel sign',new T.BoxGeometry(1.98,.54,.04),m,{castShadow:true,receiveShadow:true})
  board.position.y=1.47
}

// Sea pinks: tight cushions of leaves with papery heads that nod together.
function thrift({scene,ground,trail,clock,mobile},ledges){
  const pos=[],col=[],bend=[],roll=random(331)
  const tri=(c,b,...p)=>{for(const q of p){pos.push(...q);col.push(...c);bend.push(b)}}
  for(let i=0;i<(mobile?16:34);i++){
    const a=i*2.4,r=.02+.0052*i*(mobile?2:1),l=.09+.05*roll(),c=cos(a),s=sin(a),w=.009
    const g=[.13+.09*roll(),.23+.1*roll(),.07]
    tri(g,.15,[c*r-s*w,0,s*r+c*w],[c*r+s*w,0,s*r-c*w],[c*(r+l*.75),l*.8,s*(r+l*.75)])
  }
  const heads=mobile?5:9
  for(let i=0;i<heads;i++){
    const a=i*2.4+.5,r=.03+.13*sqrt(i/heads),h=.15+.09*roll(),x=r*cos(a),z=r*sin(a),pink=[.80+.12*roll(),.30+.16*roll(),.50+.12*roll()],q=.021+.007*roll()
    tri([.30,.34,.14],.8,[x*.6-.0035,0,z*.6],[x*.6+.0035,0,z*.6],[x,h,z])
    const n=mobile?4:6,ring=Array.from({length:n},(_,j)=>[x+q*cos(j*tau/n),h+.004,z+q*sin(j*tau/n)])
    for(let j=0;j<n;j++){tri(pink,1,ring[(j+1)%n],ring[j],[x,h+q*1.05,z]);tri(pink.map(v=>v*.62),1,ring[j],ring[(j+1)%n],[x,h-q*.7,z])}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('bend',new T.Float32BufferAttribute(bend,1))
  g.computeVertexNormals()
  const p=g.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*.4,.9,p.getZ(i)*.4)
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});m.userData.bump=0
  m.onBeforeCompile=s=>{
    s.uniforms.time=clock
    s.vertexShader='attribute float bend;uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 o=instanceMatrix[3].xyz;transformed.xz+=vec2(.022,.009)*bend*(sin(time*2.1-o.x*.7+o.z*.4)+.5*sin(time*5.3+o.x*3.));}`)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  const spots=[],n=mobile?90:230
  for(let i=0;i<n*6&&spots.length<n;i++){
    // Cushions gather in drifts along the lip and thin out inland.
    const near=roll()<.72,x=(near?26:96)*(roll()-.5)*2,z=69.9-.00198*x*x+.51*sin(.67*x)+.8*sin(.18*x)+(roll()**2)*(near?3.2:5)
    if(trail(x,z)<1.75||noise(x*.55+3,z*.8)<.46)continue
    const y=ground(x,z);if(y<55)continue
    spots.push([x,y,z])
  }
  // Self-sown on the ledges below, where nobody can pick them.
  for(let i=0,n=min(ledges.length,mobile?50:190);i<n;i++)spots.push(ledges[Math.floor((i+roll())*ledges.length/n)])
  const mesh=new T.InstancedMesh(g,m,spots.length),o=new T.Object3D()
  spots.forEach(([x,y,z],i)=>{
    const e=y>ground(x,z)-.5&&y<ground(x,z)+.5?.3:1e6,nx=(ground(x-e,z)-ground(x+e,z))/(2*e),nz=(ground(x,z-e)-ground(x,z+e))/(2*e)
    o.position.set(x,y-.012,z);o.rotation.set(nz,roll()*tau,-nx,'XZY');o.scale.setScalar(1.05+roll()*.95);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
  })
  mesh.name='Cobalt • Sea pinks';mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh)
}

export function enrich(world){
  const {tex=null}=world,stone=chalk(tex)
  const face=headland(world,stone)
  stacks(world,stone)
  const feet=lace(world,tex)
  spray(world,tex,feet,face.foot)
  halt(world,tex);nameboard(world);thrift(world,face.ledges)
  const flock=gulls(world)
  race.live=false;race.last=-9
  return (time,camera)=>{
    if(race.live){
      race.live=false
      // Only on the first frame of the shot, while the picture is dipped.
      if(abs(time-race.last)>.6)callTrain(time,camera.position.x,camera.position.z,3)
      race.last=time
    }
    flock()
    world.scene.userData.attend?.(camera)
  }
}
