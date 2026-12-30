import * as T from 'three'

const {PI,sin,cos,sqrt}=Math, tau=2*PI, grade=18
const ivory=0xffefd4, brass=0xf2ae48, gold=0xffdc77, red=0xd63725, scarlet=0xef432d
const oxblood=0x852629, steel=0x6c7586, iron=0x242738, coal=0x131829, black=0x0e1120
const pale=0xdfe2e5, warm=0xffecad

export function trainSpeed(time){
  const u=Math.min(1,Math.max(0,(time-4)*.1))
  return 3+8*u*u*(3-2*u)
}
// The drone reel may call the train to the bridge it is filming. The sound,
// the steam and the carriages all read the same distance, so they agree.
let shift=0
export const trainPose={x:0,y:grade,z:0,yaw:0}
export function trainDistance(time){
  const u=Math.min(1,Math.max(0,(time-4)*.1))
  return shift+3*time+80*u**3*(1-.5*u)+8*Math.max(0,time-14)
}

// Distances along the loop are in metres. A short chord between the two
// bogies sets the pose of each rigid carriage, including around the headland.
function railway(){
  const control=[[0,-61],[83,-94.2],[137,-119.3],[175,-175],[165,-239],[105,-312],
    [-49,-433],[-109,-551],[-58,-696],[127,-878],[112,-1081],[-60,-1243],
    [-310,-1212],[-489,-1080],[-536,-861],[-534,-508],[-475,-270],
    [-397,-149],[-289,-62],[-220,-14],[-182,0],[-120,-13],[-52,-40.2]]
  const path=new T.CatmullRomCurve3(control.map(([x,z])=>new T.Vector3(x,grade,z)),true)
  path.arcLengthDivisions=16384
  const length=path.getLength()
  const point=d=>path.getPointAt((d/length%1+1)%1)
  function frame(d,half=.18){
    const a=point(d-half),b=point(d+half)
    const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
    const yaw=Math.atan2(a.z-b.z,b.x-a.x)
    const s=sin(yaw),c=cos(yaw)
    return {x,z,yaw,p:(u,y,v,l=1)=>[x+u*c+v*s,y,z-u*s+v*c,l]}
  }
  return {length,point,frame}
}

let loop
const theLine=()=>loop??=railway()
// Arch number i as {x,z,yaw}, for anything that has to line up with the piers.
export function archAt(i){
  const {length,frame}=theLine(),span=length/Math.round(length/21.6)
  return frame((i+.5)*span)
}
export function pierAt(i){
  const {length,frame}=theLine(),total=Math.round(length/21.6)
  return frame(i*length/total)
}
// Put the locomotive `ahead` metres past the point of the line nearest (x,z).
export function callTrain(time,x,z,ahead=0){
  const {length,point}=theLine()
  let best=1e9,at=0
  for(let step=8,from=0,to=length;step>.4;from=at-step,to=at+step,step/=5){
    for(let d=from;d<=to;d+=step){
      const p=point(d),r=(p.x-x)**2+(p.z-z)**2
      if(r<best){best=r;at=d}
    }
  }
  const now=trainDistance(time)-shift
  shift=((at+ahead-30.35-now)%length+length)%length
}

// Direct indexed construction keeps all the stonework for one reach of the
// line in one draw. The same small kit batches rigid coach fittings by pivot.
let facets=1
const sides=n=>Math.max(4,Math.ceil(n*facets))
// Stonework also carries where it lies: metres along, metres across, kind.
const WALL=0,END=1,SOFFIT=2,RING=3,BED=4,IRON=5,BAND=6
export function kit(){
  const positions=[],colors=[],index=[],palette=new Map(),lay=[],turned=[]
  let kind=WALL
  function face(c,a,b,d,e){
    let color=palette.get(c)
    if(!color)palette.set(c,color=new T.Color(c))
    const start=positions.length/3
    function push(p){
      const v=p[3]??1
      positions.push(p[0],p[1],p[2]);colors.push(color.r*v,color.g*v,color.b*v)
      if(p.length>4)lay.push(p[4],p[5],kind)
    }
    push(a);push(b);push(d);index.push(start,start+1,start+2)
    if(e){push(e);index.push(start,start+2,start+3)}
  }
  function join(c,A,B){
    for(let i=0;i<A.length;i++){
      const j=(i+1)%A.length
      face(c,A[i],A[j],B[j],B[i])
    }
  }
  function cap(c,A){
    for(let i=1;i<A.length-1;i++)face(c,A[0],A[i],A[i+1])
  }
  function box(c,x,y,z,w,h,d,a=0){
    const ring=(u,v)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([s,t])=>
      [x+s*w*.5*cos(a)-u*sin(a),y+u*cos(a)+s*w*.5*sin(a),z+t*d*.5,v])
    const A=ring(-h*.5,.83),B=ring(h*.5,1)
    join(c,A,B);cap(c,B);cap(c,A.reverse())
  }
  function cylinder(c,x,y,z,w,h,axis=1,r=w,n=16){
    n=sides(n)
    function ring(f,width){
      return Array.from({length:n},(_,i)=>{
        const a=width*sin(tau*i/n),b=width*cos(tau*i/n)
        if(axis===0)return [x+f,y-a,z+b]
        if(axis===2)return [x+a,y-b,z+f]
        return [x+a,y+f,z+b]
      })
    }
    const A=ring(-h*.5,w),B=ring(h*.5,r)
    turned.push([positions.length/3,n*4,axis,[x,y,z],(w-r)/h])
    join(c,A,B);cap(c,B);cap(c,A.reverse())
  }
  function rod(c,a,b,r,n=8){
    n=sides(n)
    const dir=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize()
    const u=Math.abs(dir.x)>.87?new T.Vector3(0,0,1):new T.Vector3(1,0,0)
    const v=new T.Vector3().crossVectors(dir,u).normalize()
    u.crossVectors(v,dir).normalize()
    const circle=p=>Array.from({length:n},(_,j)=>{
      const x=r*cos(j*tau/n),y=r*sin(j*tau/n)
      return [p[0]+u.x*x+v.x*y,p[1]+u.y*x+v.y*y,p[2]+u.z*x+v.z*y]
    })
    const A=circle(a),B=circle(b)
    join(c,A,B);cap(c,A.reverse());cap(c,B)
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    if(lay.length)g.setAttribute('lay',new T.Float32BufferAttribute(lay,3))
    g.computeVertexNormals()
    // Turned parts are round, whatever number of sides they are cut with.
    const normal=g.attributes.normal,n=new T.Vector3()
    for(const [from,count,axis,centre,slope] of turned)for(let i=from;i<from+count;i++){
      n.set(...[0,1,2].map(j=>j===axis?0:positions[i*3+j]-centre[j])).normalize()
      n.setComponent(axis,slope).normalize()
      normal.setXYZ(i,n.x,n.y,n.z)
    }
    return g
  }
  return {face,join,cap,box,cylinder,rod,geometry,as(k){kind=k}}
}
export function batch(parent,geometry,material,name){
  const m=new T.Mesh(geometry,material)
  m.name=name
  parent.add(m)
  return m
}

const absAngle=a=>Math.abs(Math.atan2(sin(a),cos(a)))
// Limestone laid in courses, seen after a century of salt. Every surface
// knows how far along and across the line it lies, so joints follow bends.
function limestone(tex,span){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.vertexShader='attribute vec3 lay;varying vec3 masonry,bond;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmasonry=position;bond=lay;')
    s.fragmentShader=`varying vec3 masonry,bond;uniform sampler2D grain;
      float dice(vec2 p){return fract(sin(dot(p,vec2(12.93,78.21)))*437.58);}
      // x: tone of this block. y: how much of the pixel is mortar.
      vec2 course(vec2 q,vec2 size){
        vec2 px=fwidth(q);
        float row=floor(q.y/size.y);
        vec2 g=vec2(q.x/size.x+.5*mod(row,2.)+.3*dice(vec2(row,3.)),q.y/size.y),f=fract(g);
        vec2 e=min(f,1.-f)*size,l=1.-smoothstep(vec2(.008),vec2(.034)+px,e);
        float seen=1.-smoothstep(.22,.75,max(px.x/size.x,px.y/size.y));
        return vec2(mix(.5,dice(floor(g)),seen),max(l.x,l.y)*seen);
      }
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        vec3 c=diffuseColor.rgb;
        float kind=floor(bond.z+.5),y=masonry.y,far=length(vViewPosition);
        float along=kind==1.?bond.y:bond.x;
        vec2 q=masonry.xz+y*vec2(.36,.67);
        float broad=texture2D(grain,q*.011).r,mid=texture2D(grain,q*.071+.3).r,grit=texture2D(grain,q*.31).r;
        if(kind==4.){
          // Two tracks painted under the real sleepers, for the far reaches.
          float side=min(abs(bond.y),abs(bond.y+3.974)),pitch=${(span/24).toFixed(5)},px=fwidth(bond.x);
          float stone=texture2D(grain,masonry.xz*.047).g;
          c=mix(vec3(.17,.145,.125),vec3(.46,.41,.35),stone*.7+.3*mid);
          float u=abs(fract(bond.x/pitch)-.5)*pitch;
          float tie=mix((1.-smoothstep(.15-px,.165+px,u)),.35,smoothstep(.35,.9,px))*(1.-smoothstep(1.5,1.57,side));
          c=mix(c,vec3(.105,.07,.05)*(.7+.6*mid),tie);
          c*=1.-.42*exp(-side*side*2.6);
        }else if(kind==5.){
          c*=.62+.7*mid;
        }else{
          vec2 b=kind==3.?course(vec2(bond.x,y*.0+.5),vec2(1.,40.)):kind==2.?course(bond.yx,vec2(.74,.31)):
            kind==6.?course(vec2(along,.5),vec2(1.42,40.)):course(vec2(along,y),vec2(1.18,.52));
          c*=.76+.46*b.x;
          c=mix(c,c*vec3(1.1,.97,.78),smoothstep(.62,.9,fract(b.x*7.3)));
          c=mix(c,vec3(.4,.27,.2),.55*step(.955,fract(b.x*13.7)));
          c*=.72+.3*broad+.22*mid+.2*grit;
          c*=1.-.5*b.y;
          if(kind==2.)c*=vec3(.7,.64,.62);
          if(kind<1.){
            // A row of shadowed blocks carries the string course.
            float d=fract(bond.x/.72),fade=1.-smoothstep(.12,.4,fwidth(bond.x));
            float band=smoothstep(15.66,15.7,y)*(1.-smoothstep(16.12,16.15,y));
            c*=1.-.52*band*mix(.42,smoothstep(.5,.56,d)*(1.-smoothstep(.95,1.,d)),fade);
          }
          if(kind<2.&&y<16.2){
            // Rain carries soot down from the deck, then lime out of the joints.
            float run=texture2D(grain,vec2(along*.115,y*.0055)).r*.62+texture2D(grain,vec2(along*.37,y*.012)).r*.38;
            c*=1.-.5*smoothstep(.5,.72,run)*smoothstep(3.5,15.,y);
            float lime=texture2D(grain,vec2(along*.19+.37,y*.013)).r;
            c=mix(c,vec3(.66,.63,.55),.42*smoothstep(.63,.8,lime)*smoothstep(4.,9.,y));
            float pier=abs(along-${span.toFixed(5)}*floor(along/${span.toFixed(5)}+.5));
            if(kind<1.)c=mix(c,vec3(.29,.125,.05),.6*(1.-smoothstep(.06,.3,abs(pier-2.9+.1*(mid-.5))))*smoothstep(8.2,12.8,y)*(1.-smoothstep(12.9,13.1,y))*(.4+run));
          }
          // Lichen likes the sunlit coping.
          float spot=texture2D(grain,q*.19+.7).r;
          c=mix(c,vec3(.47,.33,.09),.55*smoothstep(.66,.74,spot)*smoothstep(15.,17.,y));
          c=mix(c,vec3(.24,.27,.17),.6*smoothstep(.55,.75,broad*.6+spot*.4)*smoothstep(4.,1.8,abs(y-14.6)));
          // Splash zone, barnacles, weed and the black line of low water.
          float tide=y+1.5*(mid-.5)+.8*(grit-.5);
          c*=mix(vec3(.62,.63,.6),vec3(1.),smoothstep(1.8,5.2,tide));
          float shell=smoothstep(.52,.62,texture2D(grain,q*.9).r)*smoothstep(1.5,2.,tide)*(1.-smoothstep(2.5,3.1,tide));
          c=mix(c,vec3(.62,.61,.55),.6*shell*(1.-smoothstep(25.,80.,far)));
          float weed=(1.-smoothstep(1.25,2.15,tide));
          c=mix(c,mix(vec3(.035,.06,.02),vec3(.16,.2,.045),grit*.7+.4*(mid-.3)),weed*.93);
          c=mix(c,vec3(.028,.036,.034),1.-smoothstep(.12,.55,tide-.25*mid));
        }
        diffuseColor.rgb=c;
      }`)
  }
  return m
}

// plain: only the stones, for the train room (scenes/train.js), where they move.
export function bridge(scene,line,tex,mobile,plain=false){
  const total=Math.round(line.length/21.6),span=line.length/total
  const m=limestone(tex,span)
  const coping=0xe2d6bb,paleStone=0xeadbbb,greyStone=0xc3b69e,sandstone=0xd9c49c,rust=0x5a3527
  const front=2.74,rear=-6.69
  const shadow=plain?null:shadowPainter()
  const wires=[]
  function cross(d){
    const {p}=line.frame(d)
    return (y,z,l=1)=>{const q=p(0,y,z,l);q.push(d,z);return q}
  }
  // Profiles run from front to back. All edges use a common set of
  // coordinates in the curving track frame, even on the tightest bend.
  for(let begin=0;begin<total;begin+=12){
    const k=kit()
    function beam(c,a,b,y,h,z0,z1,closed=false,kind=WALL){
      const profile=p=>[p(y,z1,.78),p(y,z0,.78),p(y+h,z0),p(y+h,z1)]
      const A=profile(a),B=profile(b)
      k.as(kind);k.join(c,A,B)
      if(closed){k.as(kind===WALL?END:kind);k.cap(c,A.reverse());k.cap(c,B)}
    }
    // A pointed cutwater parts the swell on both faces of a pier.
    function cutwater(c,d,w,y0,y1,z,tip,rise){
      const a=cross(d-w/2),b=cross(d+w/2),n=cross(d),s=tip>z?1:-1
      const [l,r]=s>0?[a,b]:[b,a]
      k.as(WALL)
      k.face(c,l(y1,z),l(y0,z,.8),n(y0,tip,.8),n(y1,tip))
      k.face(c,n(y1,tip),n(y0,tip,.8),r(y0,z,.8),r(y1,z))
      k.as(rise<.1?WALL:IRON)
      k.face(greyStone,l(y1,z),n(y1,tip),n(y1+rise,z))
      k.face(greyStone,n(y1,tip),r(y1,z),n(y1+rise,z))
    }
    // Cast rosettes at the ends of the tie bars that hold the walls together.
    function rosette(d,y,z,s){
      const hub=cross(d)(y,z+s*.15),n=mobile?6:9
      const ring=Array.from({length:n},(_,i)=>{const a=i*tau/n;return cross(d+s*.44*cos(a))(y+.44*sin(a),z+s*.04)})
      k.as(IRON)
      for(let i=0;i<n;i++)k.face(rust,ring[i],ring[(i+1)%n],hub)
    }
    function post(c,at,y0,y1,z,w,taper=.7){
      const f=line.frame(at),n=mobile?4:6
      const ring=(y,r)=>Array.from({length:n},(_,i)=>{const a=i*tau/n;const q=f.p(r*sin(a),y,z+r*cos(a));q.push(at,z);return q})
      const A=ring(y0,w),B=ring(y1,w*taper)
      k.as(IRON);k.join(c,A,B);k.cap(c,B)
    }
    for(let spanId=begin;spanId<Math.min(begin+12,total);spanId++){
      const d=spanId*span
      function course(c,w,y,h,inset,kind){
        const a=cross(d-w/2),b=cross(d+w/2)
        beam(c,a,b,y,h,rear+inset,front-inset,true,kind)
      }
      course(greyStone,5.03,-.5,1.36,-.535)
      course(sandstone,4.56,.86,.414,-.32,BAND)
      course(paleStone,3.52,1.274,4.346,.022)
      course(greyStone,3.94,5.62,.58,-.21,BAND)
      for(const [z,s] of [[front,1],[rear,-1]]){
        cutwater(greyStone,d,5.03,-.5,.86,z+s*.535,z+s*2.9,.02)
        cutwater(paleStone,d,3.52,.86,3.35,z-s*.022,z+s*2.15,2.1)
      }
      const a=cross(d-1.76),b=cross(d+1.76)
      beam(sandstone,a,b,6.2,9.94,rear,front)
      for(const s of [-1,1]){
        const z=s>0?front:rear
        const base=z+(s>0?-.02:-.245)
        beam(greyStone,cross(d-.76),cross(d+.76),6.21,9.97,base,base+.265,true)
        for(const e of [-1,1])rosette(d+e*2.9,13.1,z,s)
      }
      // Every fourth pier widens into a refuge with a lamp for the gangers.
      if(spanId%4===2)for(const s of [-1,1]){
        const z=s>0?front:rear
        for(const [w,y,h,o] of [[1.9,13.7,.62,.42],[2.35,14.32,.62,.72],[2.8,14.94,.62,1.02],[3.3,15.56,1.2,1.34]]){
          const [z0,z1]=s>0?[z-.05,z+o]:[z-o,z+.05]
          beam(y>15?paleStone:sandstone,cross(d-w/2),cross(d+w/2),y,h,z0,z1,true)
        }
        const [z0,z1]=s>0?[z-.3,z+1.46]:[z-1.46,z+.3]
        beam(paleStone,cross(d-1.78),cross(d+1.78),16.76,1.02,z0+.06,z1-.06,true)
        beam(coping,cross(d-1.86),cross(d+1.86),17.78,.19,z0,z1,true,BAND)
        if(s>0){
          const at=z+.66
          post(0x2a3a45,d,17.9,18.3,at,.17,.6);post(0x2a3a45,d,18.3,21.1,at,.075,.8)
          post(0x3a4a52,d,21.1,21.2,at,.27,1);post(0xffe9b0,d,21.2,21.68,at,.2,1.25);post(0x2a3a45,d,21.68,22.02,at,.33,.12)
        }
      }
      // Telegraph poles on the seaward side, and the wire that links them.
      if(spanId%2===0){
        const z=rear-.42,h=24.6
        post(0x5b4636,d,15.4,h,z,.14,.72)
        for(const y of [23.1,23.95]){
          beam(0x4d3b2e,cross(d-.05),cross(d+.05),y,.12,z-.95,z+.95,true,IRON)
          if(!mobile)for(const o of [-.82,-.45,.45,.82])post(0xcfe0d8,d,y+.12,y+.32,z+o,.05,.8)
        }
        const next=(spanId+2>total-1?total:spanId+2)*span
        for(const [y,o] of [[23.42,-.82],[23.42,.82],[24.27,-.82],[24.27,.82]])for(let j=0;j<6;j++){
          for(const t of [j/6,(j+1)/6])wires.push(...line.frame(d+(next-d)*t).p(0,y-2.6*t*(1-t),z+o).slice(0,3))
        }
      }
      const n=mobile?12:18
      let edge,h
      for(let j=0;j<=n;j++){
        const t=j*PI/n
        const end=cross(d+span/2-(span/2-1.76)*cos(t))
        const top=6.2+8.41*sin(t)
        if(j){
          const trim=(j===n/2||j===n/2+1)?.99:.667
          // The ring is cut into wedges, counted from the springing.
          const wedge=(q,i)=>{q[4]=36*i/n;return q}
          for(const s of [-1,1]){
            const z=s>0?front:rear
            const l=s>0?edge:end,r=s>0?end:edge
            const u=s>0?h:top,v=s>0?top:h,li=s>0?j-1:j,ri=s>0?j:j-1
            k.as(WALL)
            k.face(sandstone,l(u,z,.66),r(v,z,.66),r(16.14,z),l(16.14,z))
            const raised=z+s*.14
            k.as(RING)
            k.face(paleStone,wedge(l(u,raised),li),wedge(r(v,raised),ri),wedge(r(v+trim,raised),ri),wedge(l(u+trim,raised),li))
            if(!mobile)k.face(greyStone,wedge(l(u,z),li),wedge(r(v,z),ri),wedge(r(v,raised),ri),wedge(l(u,raised),li))
            k.face(paleStone,wedge(l(u+trim,raised),li),wedge(r(v+trim,raised),ri),wedge(r(v+trim,z),ri),wedge(l(u+trim,z),li))
          }
          const round=(q,i)=>{q[4]=i*27/n;return q}
          k.as(SOFFIT)
          k.face(0xa8957f,round(edge(h,rear,.8),j-1),round(end(top,rear,.8),j),round(end(top,front,.8),j),round(edge(h,front,.8),j-1))
        }
        h=top;edge=end
      }
      // One continuous profile makes the string course, both parapets, the
      // ballast and four rails. Subdivide bends by the change in tangent and
      // meet the next span at the same track frame.
      const mid=line.frame(d+span/2).yaw
      const bend=absAngle(line.frame(d).yaw-mid)+absAngle(line.frame(d+span).yaw-mid)
      const sections=Math.max(2,Math.ceil((mobile?8:12)*sqrt(bend)))
      const f=front,r=rear
      const skin=[[BAND,greyStone,16.14,f],[BAND,greyStone,16.14,f+.16],[BAND,greyStone,16.415,f+.16],
        [WALL,paleStone,16.44,f+.274],[BAND,paleStone,16.85,f+.274],[WALL,coping,16.87,f+.03],
        [BAND,coping,17.36,f+.03],[BAND,coping,17.36,f+.13],[BAND,coping,17.84,f+.13],[BAND,coping,17.84,f-.414],[BED,0xffffff,17.64,f-.5],
        [BED,0xffffff,17.64,r+.5],[BAND,coping,17.84,r+.414],[BAND,coping,17.84,r-.13],[BAND,coping,17.36,r-.13],[WALL,coping,17.36,r-.03],
        [BAND,paleStone,16.87,r-.03],[WALL,paleStone,16.85,r-.274],[BAND,greyStone,16.44,r-.274],[BAND,greyStone,16.415,r-.16],[BAND,greyStone,16.14,r-.16],[BAND,greyStone,16.14,r]]
      for(let j=0;j<sections;j++){
        const a=cross(d+j*span/sections),b=cross(d+(j+1)*span/sections)
        for(let i=1;i<skin.length;i++){
          const [kind,c,y,z]=skin[i],[,,v,w]=skin[i-1]
          k.as(kind);k.face(c,a(y,z),a(v,w),b(v,w),b(y,z))
        }
        k.as(IRON)
        for(const z of [-3.974,0])for(const s of [-1,1]){
          const o=z+s*1.04
          k.face(rust,a(18,o+.055),a(17.62,o+.11),b(17.62,o+.11),b(18,o+.055))
          k.face(rust,a(17.62,o-.11),a(18,o-.055),b(18,o-.055),b(17.62,o-.11))
          k.face(0xa3a6ac,a(18,o-.055),a(18,o+.055),b(18,o+.055),b(18,o-.055))
        }
      }
    }
    const g=k.geometry()
    batch(scene,g,m,'Salt stone viaduct')
    shadow?.project(g)
  }
  shadow?.finish(scene)
  const wire=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(wires,3)),
    new T.LineBasicMaterial({color:0x2b2a30,transparent:true,opacity:.42,depthWrite:false}))
  wire.name='Telegraph wire';scene.add(wire)
  if(plain)return null
  return sleepers(scene,line,span,total,mobile)
}

// Timber, chairs and loose ballast exist only around the eye. A slot keeps
// its bay of track until that bay is far behind, so little is rewritten.
function sleepers(scene,line,span,total,mobile){
  const roll=(seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296))(5077)
  const k=kit(),reach=mobile?2:4,bays=2*reach+1,range=mobile?70:115
  for(const z of [-3.974,0]){
    k.box(0x6a5140,0,17.64,z,.316,.16,3.07)
    for(const s of [-1,1]){
      k.box(0x4a3029,0,17.74,z+s*1.04,.3,.07,.42)
      if(!mobile)for(const e of [-1,1])k.box(0x6b4535,e*.09,17.8,z+s*(1.04-e*.15),.07,.09,.07)
    }
  }
  if(!mobile)for(let i=0;i<30;i++){
    const u=(roll()-.5)*.9,v=-6+roll()*8.1,r=.05+.075*roll(),a=roll()*6
    if(Math.abs(u)<.2&&Math.min(Math.abs(v),Math.abs(v+3.974))<1.6)continue
    const q=[[1,0],[0,1],[-1,0],[0,-1]].map(([x,z])=>[u+r*(x*cos(a)-z*sin(a))*1.3,17.63,v+r*(x*sin(a)+z*cos(a))]).reverse()
    const top=[u+.3*r,17.63+r*(.7+.5*roll()),v],c=[0x8d7f70,0xa39787,0x6d6259,0xb5a893][i%4]
    for(let j=0;j<4;j++)k.face(c,q[j],q[(j+1)%4],top)
  }
  const mesh=new T.InstancedMesh(k.geometry(),new T.MeshLambertMaterial({vertexColors:true}),bays*24)
  mesh.name='Sleepers and ballast';mesh.frustumCulled=false;mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=false
  const tint=new T.Color()
  for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,tint.setScalar(.78+.34*roll()))
  scene.add(mesh)
  const centre=Array.from({length:total},(_,i)=>line.point((i+.5)*span))
  const held=new Int32Array(bays).fill(-1),pose=new T.Object3D()
  return camera=>{
    const {x,y,z}=camera.position
    let best=1e9,near=0
    for(let i=0;i<total;i++){
      const p=centre[i],d=(p.x-x)**2+(p.z-z)**2
      if(d<best){best=d;near=i}
    }
    mesh.visible=best+(y-grade)**2<range*range
    if(!mesh.visible)return
    let changed=false
    for(let o=-reach;o<=reach;o++){
      const id=(near+o+total)%total,slot=((near+o)%bays+bays)%bays
      if(held[slot]===id)continue
      held[slot]=id;changed=true
      for(let j=0;j<24;j++){
        const f=line.frame((id+(j+.5)/24)*span),turn=j%2
        // Turned end for end about the middle of the two tracks.
        const [px,,pz]=f.p(0,0,turn?-3.974:0)
        pose.position.set(px,0,pz);pose.rotation.y=f.yaw+turn*PI;pose.updateMatrix()
        mesh.setMatrixAt(slot*24+j,pose.matrix)
      }
    }
    if(changed)mesh.instanceMatrix.needsUpdate=true
  }
}

// Flatten the actual masonry along the sun vector into a single mask. This
// preserves light through each opening without multiplying overlapping faces.
function shadowPainter(){
  const width=2048,height=3328,mask=new Uint8Array(width*height)
  const left=-600,north=-1300,scale=2.4
  function project(g){
    const p=g.attributes.position,idx=g.index.array
    const u=new Float32Array(p.count),v=new Float32Array(p.count)
    for(let i=0;i<p.count;i++){
      u[i]=(p.getX(i)-left+Math.max(0,p.getY(i))*58/155)*scale
      v[i]=(p.getZ(i)-north+Math.max(0,p.getY(i))*131/155)*scale
    }
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2]
      const x=u[a],y=v[a],dx=u[b]-x,dy=v[b]-y,ex=u[c]-x,ey=v[c]-y
      const area=dx*ey-dy*ex
      if(area>=0)continue
      const l=Math.ceil(Math.min(x,u[b],u[c])),r=Math.floor(Math.max(x,u[b],u[c]))
      const n=Math.ceil(Math.min(y,v[b],v[c])),s=Math.floor(Math.max(y,v[b],v[c]))
      for(let j=n;j<=s;j++)for(let k=l;k<=r;k++){
        const m=(k-x)*ey-(j-y)*ex,p=dx*(j-y)-dy*(k-x)
        if(m<=0&&p<=0&&m+p>=area)mask[j*width+k]=255
      }
    }
  }
  function finish(scene){
    const map=new T.DataTexture(mask,width,height,T.RedFormat)
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=map.needsUpdate=true
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{field:{value:map}},
      vertexShader:`varying vec2 sampleUV;varying float d;
        void main(){
          sampleUV=vec2(uv.x,1.-uv.y);
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;d=-p.z;
        }`,
      fragmentShader:`uniform sampler2D field;varying vec2 sampleUV;varying float d;
        void main(){
          gl_FragColor=vec4(.017,.126,.236,texture2D(field,sampleUV).r*.49*(1.-smoothstep(170.,550.,d)));
        }`
    })
    m.map=map
    const g=new T.PlaneGeometry(width/scale,height/scale).rotateX(-PI*.5)
    const plane=batch(scene,g,m,'Viaduct shadow')
    plane.position.set(left+(width-1)/(2*scale),.06,north+(height-1)/(2*scale))
    plane.renderOrder=-1
  }
  return {project,finish}
}

// Barrel roof with rolled drip edging. Opaque glazing is cut into bands of
// different reflected colors so the clerestory reads against sky or water.
export function roof(k,x,y,rise,length,half,c){
  function rib(u){
    const A=[]
    for(let i=0;i<=18;i++){
      const a=(i/9-1)*1.06
      A.push([u,y+rise*(cos(a)-cos(1.06))/(1-cos(1.06)),half*sin(a)/sin(1.06)])
    }
    return A
  }
  const A=rib(x-length*.5),B=rib(x+length*.5)
  k.join(c,A,B)
  k.cap(c,A.slice().reverse())
  k.cap(c,B)
  for(const s of [-1,1])k.box(iron,x,y-.046,s*half,length+.018,.123,.074)
}
export function truck(k,x,low=false){
  const h=low?.505:.578
  k.box(black,x,h+.216,0,2.72,.33,2.11)
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      const a=x+d*.865
      k.cylinder(black,a,h,s*1.04,h,.207,2,h,18)
      k.cylinder(steel,a,h,s*1.157,h*.865,.055,2,h*.865,18)
      k.cylinder(iron,a,h,s*1.194,h*.731,.056,2,h*.731,16)
      k.cylinder(0x988170,a,h,s*1.298,h*.245,.092,2,h*.245,10)
    }
    k.box(iron,x,h+.023,s*1.22,2.12,.167,.086)
    k.box(steel,x,h+.207,s*1.213,1.08,.087,.078)
    k.box(coal,x,h+.319,s*1.22,2.15,.134,.09)
    // Leaf springs sit on the axle boxes, with a coil at each end of the beam.
    for(const d of [-1,1]){
      const a=x+d*.865
      for(let i=0;i<4;i++)k.box(i%2?0x3a3436:0x575057,a,h+.33+i*.034,s*1.33,.98-i*.2,.028,.1)
      k.box(iron,a,h+.4,s*1.335,.09,.26,.13)
      k.cylinder(0x6b5148,x+d*.3,h+.12,s*1.29,.075,.3,1,.075,7)
    }
    k.rod(0x4c4145,[x-.42,h-.02,s*1.3],[x+.42,h-.02,s*1.3],.026,5)
  }
}
export function carriage(last,walk=false){
  const k=kit(),navy=0x213250,glass=0x477a97
  k.box(black,0,1.12,0,12.674,.342,2.75)
  k.box(red,0,2.785,0,12.41,3.064,3.195)
  k.box(iron,0,.941,0,13.624,.17,.258)
  for(const s of [-1,1]){
    truck(k,s*4.289)
    k.box(oxblood,0,1.382,s*1.596,12.438,.182,.113)
    k.box(brass,0,1.545,s*1.619,12.406,.12,.098)
    k.box(rosewood,0,1.809,s*1.599,12.397,.117,.088)
    k.box(gold,0,2.239,s*1.597,12.47,.128,.118)
    k.box(brass,0,4.006,s*1.63,12.461,.104,.083)
    k.box(scarlet,0,4.152,s*1.61,12.57,.164,.119)
    for(let i=-3;i<=3;i++){
      const u=i*1.351
      k.box(oxblood,u,3.141,s*1.614,1.267,1.497,.091)
      k.box(navy,u,3.141,s*1.661,1.146,1.377,.059)
      k.box(glass,u,3.141,s*1.693,1.041,1.19,.035)
      k.box(0x6da1ba,u,3.483,s*1.717,1.045,.438,.018)
      k.box(0x2f4c69,u,2.688,s*1.719,1.038,.27,.023)
      k.box(iron,u,3.529,s*1.735,1.111,.068,.048)
      k.box(brass,u+.401,3.034,s*1.733,.079,.918,.029)
    }
    for(const j of [-1,1]){
      const u=j*5.414
      k.box(oxblood,u,2.756,s*1.611,1.178,2.81,.088)
      k.box(scarlet,u,2.755,s*1.675,1.032,2.652,.065)
      k.box(navy,u,3.263,s*1.719,.759,1.212,.052)
      k.box(glass,u,3.257,s*1.75,.609,1.061,.035)
      k.box(brass,u-.341*j,2.415,s*1.751,.17,.064,.049)
      k.box(steel,u,1.141,s*1.419,1.34,.103,.732)
    }
    // Drapes behind the glass, painted flush with each pane.
  for(const s of [-1,1])for(let i=-3;i<=3;i++)for(const e of [-1,1]){
    const u=i*1.351+e*.43,z=s*1.7285,w=.088,q=[[u-w,3.72,z],[u-w*(e<0?1:.35),2.6,z],[u+w*(e>0?1:.35),2.6,z],[u+w,3.72,z]]
    k.face(i%2?0xb99a74:0xc8ae88,...(s>0?q:q.reverse()))
  }
  // Sprung buffers, a screw coupling and the folded gangway.
  for(const e of [-1,1]){
    for(const s of [-1,1]){
      k.cylinder(iron,e*6.4,1.06,s*.93,.105,.3,0,.105,9)
      k.cylinder(steel,e*6.57,1.06,s*.93,.2,.05,0,.2,12)
    }
    k.rod(0x4c4145,[e*6.4,.98,.05],[e*6.76,.9,.05],.04,6)
    for(let j=0;j<3;j++)k.box(j%2?0x1c1a20:0x2d2830,e*(6.5+j*.075),2.72,0,.05,2.5-.05*(j%2),1.52-.06*(j%2))
    k.rod(0x26222a,[e*6.36,1.2,-.5],[e*6.72,.72,-.42],.035,5)
  }
  // Recessed vestibules on both ends.
    k.box(iron,s*6.296,2.789,0,.172,2.922,1.714)
    k.box(0x683332,s*6.393,2.748,0,.079,2.71,1.43)
    k.box(navy,s*6.45,3.17,0,.077,1.277,1.122)
    k.box(red,s*6.467,1.496,0,.144,.214,2.87)
    for(const j of [-1,1]){
      k.box(navy,6.219*s,3.189,j*1.222,.071,1.266,.494)
      k.box(steel,6.272*s,2.257,j*1.297,.079,.132,.47)
    }
  }
  roof(k,0,4.287,.517,12.702,1.747,0x635956)
  // For her to run on: a walk of boards along the middle, in place of the vents.
  if(walk)for(let j=0;j<21;j++)for(const w of [-.62,-.21,.21,.62])k.box([0x8a6a4a,0x7c5d40,0x94734f,0x81623f][(j*3+Math.round(w*5)+9)%4],(j-10)*.6,4.822-.02*w*w*3,w,.585,.05,.385)
  for(let j=-4;j<=4;j++){
    if(walk)break
    const u=j*1.304
    k.box(iron,u,4.864,0,.499,.169,.705)
    k.box(steel,u,4.973,0,.539,.074,.771)
    for(let i=-2;i<=2;i++)k.box(iron,u+i*.087,5.013,0,.048,.009,.587)
  }
  // Rolled seams follow the barrel's transverse profile.
  const ribs=facets<1?8:14
  for(let j=-5;j<=5;j++)for(let i=0;i<ribs;i++){
    const p=(t,dx,up)=>[1.112*j+dx,4.287+up+.517*(cos(t)-cos(1.06))/(1-cos(1.06)),1.747*sin(t)/sin(1.06)]
    const a=(i*2/ribs-1)*1.06,b=((i+1)*2/ribs-1)*1.06
    k.face(0x48424a,p(a,0,.03),p(a,-.034,-.01),p(b,-.034,-.01),p(b,0,.03))
    k.face(0x5a525b,p(a,.034,-.01),p(a,0,.03),p(b,0,.03),p(b,.034,-.01))
  }
  for(const s of [-1,1])k.cylinder(0xaba292,0,4.638,s*1.003,.051,12.45,0,.051,8)
  for(const s of [-1,1]){
    crest(k,0,1.962,s*1.705,.247,s)
    for(let i=-3;i<=3;i++){
      k.box(mahogany,i*1.351,2.428,s*1.738,1.225,.089,.127)
      for(const y of [2.289,4.021]){
        k.cylinder(gold,i*1.351,y,s*1.685,.035,.027,2,.035,8)
      }
    }
    if(last)for(const y of [4.07,4.157]){
      k.box(gold,0,y,s*1.682,12.44,.017,.023)
    }
  }
  return k.geometry()
}
const rosewood=0xad2b26

export function tender(){
  const k=kit()
  k.box(coal,0,.894,0,8.166,.203,.22)
  k.box(iron,0,1.159,0,7.297,.376,2.863)
  k.box(red,0,1.879,0,7.174,1.166,3.01)
  k.box(black,0,2.539,0,6.868,.195,2.879)
  for(const s of [-1,1]){
    truck(k,1.713*s,true)
    k.box(oxblood,0,2.778,s*1.383,7.138,.966,.213)
    k.box(scarlet,0,2.773,s*1.498,7.186,.913,.115)
    k.box(iron,0,3.268,s*1.411,7.259,.136,.327)
    k.box(gold,0,2.288,s*1.557,7.177,.146,.069)
    k.box(brass,0,1.47,s*1.514,7.195,.092,.101)
    k.box(red,3.432*s,2.862,0,.224,.842,2.82)
    for(let i=-3;i<=3;i++)k.box(rosewood,i*.958,2.801,s*1.57,.064,.819,.081)
    crest(k,0,2.34,s*1.648,.529,s)
  }
  // Heap up separate dark facets above the coal bunker's sides.
  for(let i=0;i<16;i++)for(let j=0;j<5;j++){
    const u=(i-7.5)*.389,v=(j-2)*.479,h=3.161+.512*cos(u*.459)*cos(v*1.168)
    k.cylinder((i+j)%2?coal:0x29283a,u,2.913+.5*(h-3),v,.379,h-2.42,1,.129+.085*sin(i*64+j*12),5)
  }
  return k.geometry()
}

export function engine(){
  const k=kit()
  k.box(black,-.248,1.119,0,13.72,.297,1.84)
  k.box(oxblood,.071,1.593,0,13.611,.418,2.438)
  for(const s of [-1,1]){
    k.box(red,.05,1.939,s*1.439,13.806,.182,.632)
    k.box(brass,.05,1.863,s*1.739,13.76,.071,.084)
    k.box(iron,-1,2.049,s*1.396,10.391,.081,.59)
  }
  // Cab sides, upper vents, lamp housings and a double-layer canopy.
  k.box(scarlet,-4.94,3.158,0,3.75,3.431,3.063)
  k.box(oxblood,-4.904,2.206,0,3.95,.226,3.164)
  roof(k,-4.889,4.703,.449,4.48,1.786,iron)
  k.box(rosewood,-4.97,5.164,0,2.152,.32,1.204)
  k.box(0x494454,-4.97,5.39,0,2.424,.139,1.328)
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const x=-5.804+j*1.667
      k.box(iron,x,3.745,s*1.553,1.421,1.568,.135)
      k.box(0x4e7691,x,3.71,s*1.621,1.268,1.327,.068)
      k.box(0x9bc8d3,x,4.197,s*1.662,1.243,.259,.065)
    }
    k.box(brass,-4.941,2.934,s*1.606,3.729,.106,.194)
    crest(k,-4.905,2.599,s*1.623,.283,s)
    k.box(brass,-4.938,4.618,s*1.636,3.672,.124,.101)
    k.box(black,-3.014,4.196,s*1.013,.146,.85,.552)
    k.box(0x5391a9,-2.934,4.196,s*1.013,.022,.756,.428)
    k.box(warm,-2.909,4.258,s*1.013,.037,.043,.496)
    k.rod(gold,[-6.481,1.472,s*1.768],[-6.481,3.317,s*1.768],.041)
    k.rod(brass,[-6.481,3.317,s*1.492],[-6.481,3.317,s*1.768],.043)
    for(let j=0;j<9;j++)k.cylinder(brass,-6.61+j*.419,2.21,s*1.601,.044,.062,2,.044,8)
    k.box(iron,-6.52,1.529,s*1.626,.756,.865,.204)
    for(let i=0;i<3;i++)k.box(steel,-6.54,1.186+.295*i,s*1.764,.818,.093,.169)
    k.cylinder(black,-5.316,.667,s*1.04,.667,.253,2,.667,22)
    k.cylinder(steel,-5.316,.667,s*1.188,.477,.083,2,.477,20)
    k.cylinder(black,-5.316,.667,s*1.261,.376,.081,2,.376,20)
  }
  // Steam dome, safety bonnet, firebox and riveted boiler straps.
  k.cylinder(red,1.02,3.037,0,1.293,8.056,0,1.293,36)
  for(const x of [-2.75,-1.117,.61,2.489,4.834]){
    k.cylinder(x===4.834?brass:rosewood,x,3.037,0,1.343,.195,0,1.343,36)
    k.cylinder(gold,x,3.037,0,1.352,.07,0,1.352,36)
  }
  for(const x of [-1.852,.094,1.972]){
    const high=x<0
    k.cylinder(oxblood,x,4.351,0,.579,.542,1,.414,20)
    k.cylinder(high?red:brass,x,4.661,0,.409,.349,1,.381,20)
    k.cylinder(high?brass:iron,x,4.882,0,.431,.133,1,.25,20)
    k.cylinder(iron,x,4.986,0,.215,.119,1,.091,18)
  }
  for(const s of [-1,1]){
    k.cylinder(brass,.886,3.351,1.337*s,.054,7.70,0,.054,10)
    for(let i=0;i<6;i++)k.cylinder(iron,-2.837+i*1.476,3.351,1.307*s,.065,.17,2,.065,10)
    k.cylinder(steel,.737,2.438,s*1.248,.086,7.6,0,.086,10)
    k.cylinder(iron,3.514,.881,s*1.389,.374,1.976,0,.374,16)
    k.cylinder(brass,4.511,.881,s*1.389,.378,.103,0,.378,16)
  }
  truck(k,4.81,true)
  k.cylinder(iron,5.737,3.037,0,1.31,1.54,0,1.31,36)
  k.cylinder(brass,6.488,3.037,0,1.347,.184,0,1.347,36)
  k.cylinder(black,6.645,3.037,0,1.228,.169,0,1.096,36)
  k.cylinder(steel,6.762,3.037,0,.908,.093,0,.875,26)
  k.cylinder(iron,6.829,3.037,0,.765,.055,0,.765,26)
  k.cylinder(gold,6.906,3.037,0,.216,.119,0,.216,16)
  for(let i=0;i<10;i++)k.cylinder(steel,6.766,3.037+.993*sin(i*tau/10),.993*cos(i*tau/10),.066,.155,0,.066,8)
  // Plate edges are riveted, and copper pipes run back along the boiler.
  if(facets===1){
    const stud=(p,n,r=.027)=>{
      const [u,v]=Math.abs(n[0])>.5?[[0,1,0],[0,0,1]]:[[1,0,0],[0,-n[2],n[1]]]
      const at=(a,b)=>p.map((q,i)=>q+u[i]*a*r+v[i]*b*r),top=p.map((q,i)=>q+n[i]*r*.75)
      const q=[at(1,0),at(0,1),at(-1,0),at(0,-1)]
      for(let i=0;i<4;i++)k.face(0x9c3a30,...(n[0]>.5?[q[i],q[(i+1)%4],top]:[q[(i+1)%4],q[i],top]))
    }
    for(const x of [-2.6,-1.27,-.97,.46,.76,2.34,2.64,4.69])for(let i=0;i<34;i++){
      const a=-2.2+i*4.4/33
      stud([x,3.037+1.295*cos(a),1.295*sin(a)],[0,cos(a),sin(a)])
    }
    for(const s of [-1,1])for(let i=0;i<46;i++)stud([-6.7+i*.3,1.94,s*1.757],[0,0,s],.024)
    for(const s of [-1,1])for(let i=0;i<9;i++)for(const x of [-6.72,-3.16])stud([x,1.9+i*.3,s*1.534],[0,0,s],.026)
    for(let i=0;i<20;i++){const a=i*tau/20;stud([6.735,3.037+1.13*cos(a),1.13*sin(a)],[1,0,0],.03)}
  }
  for(const s of [-1,1]){
    const copper=0xb3653a
    k.rod(copper,[-2.9,2.62,s*1.36],[3.1,2.62,s*1.36],.035,7)
    k.rod(copper,[3.1,2.62,s*1.36],[3.5,1.2,s*1.42],.035,7)
    k.rod(copper,[-1.1,4.2,s*.74],[-1.1,2.05,s*1.42],.03,6)
    k.rod(0x57505a,[2.0,4.2,s*.7],[1.5,.5,s*1.36],.026,6)
    // Leaf springs over the driving axles.
    for(const x of [-3.194,-1.052,1.09])for(let i=0;i<4;i++)k.box(i%2?0x3a3436:0x5d555c,x,2.13+i*.036,s*1.55,1.15-i*.22,.03,.1)
    // Buffers, brake hose and lamp irons on the front beam.
    k.cylinder(iron,7.28,1.42,s*1.2,.12,.36,0,.12,10)
    k.cylinder(steel,7.49,1.42,s*1.2,.25,.06,0,.23,16)
    k.rod(0x211d24,[7.24,1.3,s*.42],[7.42,.86,s*.46],.04,6)
    k.cylinder(brass,7.23,1.86,s*1.25,.12,.2,0,.12,10)
    k.cylinder(warm,7.35,1.86,s*1.25,.095,.05,0,.08,10)
  }
  k.box(0x243a58,7.215,1.42,0,.04,.27,.98)
  // Chimney mouth and headlamp.
  for(const s of [-1,1]){
    k.cylinder(brass,3.256,4.459,s*.35,.087,.67)
    k.cylinder(gold,3.256,4.814,s*.35,.123,.136)
    k.cylinder(brass,3.256,4.965,s*.35,.119,.18,1,.209)
    k.cylinder(black,3.256,5.053,s*.35,.167,.014)
    k.rod(brass,[4.41,2.028,s*1.068],[5.88,3.914,s*.523],.059)
  }
  for(const [y,w,h,r,c] of [[4.338,.704,.424,.379,black],[4.816,.38,.591,.421,iron],
    [5.364,.422,.546,.705,iron],[5.629,.735,.139,.735,brass],[5.777,.739,.177,.661,iron]]){
    k.cylinder(c,5.556,y,0,w,h,1,r,26)
  }
  k.cylinder(black,5.556,5.884,0,.529,.063,1,.529,24)
  k.cylinder(brass,6.639,4.359,0,.368,.675,0,.368,20)
  k.cylinder(warm,7.028,4.359,0,.27,.174,0,.224,20)
  k.box(scarlet,6.972,1.402,0,.457,.486,3.697)
  for(let i=-6;i<=6;i++)k.box(rosewood,7.271,.96,i*.271,.136,1.087,.092,.489)
  k.box(iron,7.559,.441,0,.196,.176,3.624)
  return k.geometry()
}

export function drivers(parent,material){
  const k=kit(),r=.94,throwRadius=.318
  for(const s of [-1,1]){
    k.cylinder(steel,0,0,s*1.04,r,.201,2,r,28)
    k.cylinder(rosewood,0,0,s*1.161,.84,.07,2,.84,26)
    k.cylinder(iron,0,0,s*1.209,.779,.036,2,.779,26)
    for(let j=0;j<7;j++)k.box(scarlet,0,0,s*1.233,.094,1.593,.089,PI*j/7)
    for(let j=0;j<14;j++){
      const a=tau*j/14
      k.cylinder(brass,.719*cos(a),.719*sin(a),s*1.28,.031,.024,2,.031,6)
    }
    k.cylinder(brass,0,0,s*1.281,.233,.12,2,.233,18)
    k.cylinder(steel,s>0?throwRadius:0,s>0?0:throwRadius,s*1.352,.119,.182,2,.119,12)
  }
  const wheel=k.geometry()
  const wheels=[-3.194,-1.052,1.09].map(x=>{
    const m=batch(parent,wheel,material,'Driving wheels')
    m.position.set(x,r,0)
    return m
  })
  const bars=[-1,1].map(s=>{
    const k=kit()
    k.box(pale,-1.052,0,s*1.444,4.479,.146,.126)
    for(const {position} of wheels){
      k.cylinder(steel,position.x,0,s*1.479,.154,.154,2,.154,13)
      k.cylinder(brass,position.x,0,s*1.566,.068,.062,2,.068,10)
    }
    k.box(steel,2.021,0,s*1.441,1.925,.105,.088)
    return batch(parent,k.geometry(),material,'Coupling rods')
  })
  return d=>{
    const a=-d/r
    for(const m of wheels)m.rotation.z=a
    bars[0].position.set(-throwRadius*sin(a),r+throwRadius*cos(a),0)
    bars[1].position.set(throwRadius*cos(a),r+throwRadius*sin(a),0)
  }
}

// Birth positions are sampled on the locomotive's past trajectory. The
// plume trails on the wind instead of following the engine around curves.
// at: where a puff is after so many seconds, when the train itself stands still (scenes/train.js).
export function steam(scene,tex,line,at=null){
  const count=83,duration=7.6
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const vapor=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  vapor.setUsage(T.DynamicDrawUsage)
  g.setAttribute('vapor',vapor)
  g.instanceCount=count
  const material=new T.ShaderMaterial({
    uniforms:{grain:{value:tex}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 vapor;
      varying vec2 v;
      varying float seed,age,depth;
      void main(){
        age=vapor.w;
        seed=float(gl_InstanceID)*19.27;
        v=position.xy;
        vec4 p=viewMatrix*vec4(vapor.xyz,1.);
        depth=-p.z;
        float scale=.72+sqrt(age)*2.08+age*4.2;
        p.xy+=v*scale*(.94+.14*sin(seed))*vec2(1.16,1.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`uniform sampler2D grain;
      varying vec2 v;
      varying float seed,age,depth;
      void main(){
        float fog=smoothstep(60.,512.,depth);
        vec2 uv=v*.096+vec2(seed*.058+age*.083,seed*.917-age*.063);
        float puff=texture2D(grain,uv).r*.76+texture2D(grain,uv*3.).r*.24;
        float radius=length(v)+.48*(puff-.5);
        float alpha=(1.-smoothstep(.41-age*.21,.74+age*.18,radius))*(1.-smoothstep(.04,1.,age));
        vec3 tint=mix(vec3(.79,.864,.94),vec3(1.,1.,.993),smoothstep(-.56,.24,v.y+puff-.38));
        gl_FragColor=vec4(mix(tint,vec3(.823,.93,1.),fog),alpha*(.96-age*.82));
      }`
  })
  const plume=batch(scene,g,material,'Steam')
  plume.frustumCulled=false
  plume.renderOrder=2
  return t=>{
    for(let i=0;i<count;i++){
      const age=(t/duration+i/count)%1,elapsed=age*duration
      const p=at?at(elapsed):line.point(trainDistance(t-elapsed)+35.906)
      const x=p.x-elapsed*5.34+age*1.126*sin(i*12.38+t)
      const z=p.z+elapsed*1.21+age*2.54*sin(i*2.39+t*.74)
      const y=grade+5.92+9.41*(1-Math.exp(-elapsed*.468))+age*(3.05+1.56*sin(i*8.73+t*.55))
      vapor.setXYZW(i,x,y,z,age)
    }
    vapor.needsUpdate=true
  }
}

// Enamel under a season of soot. The shared daylight reads its tone from
// world space, which would swim along a moving train. Anchor it to the body.
export function enamelPaint(tex){
  const m=new T.MeshPhongMaterial({vertexColors:true,specular:0x746578,shininess:34})
  m.userData.bump=.1
  m.onBeforeCompile=s=>{
    s.uniforms.grime={value:tex}
    s.vertexShader='varying vec3 drift,body;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbody=position;drift=modelMatrix[3].xyz;')
    s.fragmentShader='varying vec3 drift,body;uniform sampler2D grime;\n#define cameraPosition (cameraPosition-drift)\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        float patch_=texture2D(grime,vec2(body.x*.05,body.y*.07+body.z*.05)).r;
        float run=texture2D(grime,vec2(body.x*.42+body.z*.1,body.y*.017)).r;
        float side=smoothstep(1.2,1.5,abs(body.z));
        diffuseColor.rgb*=1.-.3*side*smoothstep(.5,.74,run)*smoothstep(1.3,3.9,body.y);
        float low=1.-smoothstep(.9,2.35,body.y+1.1*(patch_-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.1,.075)*(.6+.8*patch_),.42*low);
        float soot=smoothstep(4.15,4.75,body.y+.8*(patch_-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.042,.05),.5*soot);
      }`)
  }
  return m
}

export function buildSealine({scene,tex,mobile}){
  shift=0;facets=mobile?.6:1
  const line=theLine()
  const trackbed=bridge(scene,line,tex,mobile)
  const enamel=enamelPaint(tex)
  const shadow=new T.MeshBasicMaterial({transparent:true,color:0x100d1b,opacity:.55,depthWrite:false})
  const train=[]
  function attach(name,shape,offset,wheelbase,length){
    const body=batch(scene,shape,enamel,name)
    const shoe=batch(body,new T.PlaneGeometry(length,3.01).rotateX(-PI*.5),shadow,'Running shadow')
    shoe.position.y=-.301
    train.push({body,offset,wheelbase})
    return body
  }
  const engineMesh=attach('Cobalt Line locomotive',engine(),30.35,8.4,13.4)
  const crank=drivers(engineMesh,enamel)
  attach('Coal tender',tender(),19.22,3.43,7.06)
  const car=carriage(false)
  for(let i=0;i<4;i++)attach('Coach '+(i+1),i===3?carriage(true):car,8.61-i*13.532,8.578,12.54)
  const deck=observationDeck(train[train.length-1].body,enamel,tex)
  const vapor=steam(scene,tex,line)
  // Close work depends on the final eye of the frame. The scene layer passes
  // it on once the ride, the drone and the chase camera have settled.
  scene.userData.attend=camera=>{trackbed(camera);deck.attend(camera.position)}
  return (time,camera,ride)=>{
    const s=trainDistance(time)
    for(const {body,offset,wheelbase} of train){
      const f=line.frame(s+offset,wheelbase*.5)
      body.position.set(f.x,grade,f.z)
      body.rotation.y=f.yaw
    }
    trainPose.x=engineMesh.position.x;trainPose.z=engineMesh.position.z;trainPose.yaw=engineMesh.rotation.y
    crank(s)
    vapor(time)
    deck.update(camera,ride,s)
    if(ride&&!ride.deck){
      // Looking back along the carriages shows both the driving wheels and
      // the approaching spans. Drag offsets remain relative to the train.
      const t=time-(ride.since??0),focus=line.frame(s+12.2,6)
      const radius=53+3.24*cos(t*.161)
      const turn=.601+.18*sin(t*.125)-ride.turn
      const elevation=.056+.593*ride.lift
      const along=radius*sin(turn)*cos(elevation),across=radius*cos(turn)*cos(elevation)
      const eye=focus.p(along,grade+2.22+radius*sin(elevation),across)
      camera.position.set(eye[0],eye[1],eye[2])
      camera.lookAt(focus.x,grade+2.22,focus.z)
    }
  }
}

const enamelBlue=0x12355a,teak=0x853c22,mahogany=0x49211e,bronze=0x985833

// A wind rose with a pair of swept wings, mounted on the body and the
// balcony. The center star is cut in eight peaks, each with two lit facets.
export function crest(k,x,y,z,r,side=1,end=false){
  const axis=end?0:2
  function p(u,v,w){
    return end?[x+side*w*r,y+v*r,z-side*u*r]:[x+side*u*r,y+v*r,z+side*w*r]
  }
  function disk(c,w,d,a){
    k.cylinder(c,...p(0,0,w),a*r,d*r,axis,a*r,32)
  }
  disk(brass,0,.29,1)
  disk(enamelBlue,.163,.092,.861)
  for(let i=0;i<16;i++){
    const a=tau*i/16,b=tau*(i+1)/16
    const u=i%2?.214:i%4?.512:.764,v=(i+1)%2?.214:(i+1)%4?.512:.764
    k.face(i%2?ivory:brass,p(0,0,.36),p(u*cos(a),u*sin(a),.216),p(v*cos(b),v*sin(b),.216))
  }
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const h=.37-j*.323,length=2.71-j*.37
    const a=p(.773*s,h-.109,.008),b=p((length-.37)*s,h+.176,.017)
    const c=p(length*s,h+.54,.017),d=p(.794*s,h+.171,.019)
    const A=p(.773*s,h-.109,.176),B=p((length-.37)*s,h+.176,.166)
    const C=p(length*s,h+.54,.163),D=p(.794*s,h+.171,.174)
    const order=q=>s>0?q:q.reverse()
    k.join(bronze,order([a,b,c,d]),order([A,B,C,D]))
    k.cap(j%2?brass:gold,order([A,B,C,D]))
    k.cap(brass,order([d,c,b,a]))
  }
}

function observationDeck(parent,material,tex){
  // Turned and engraved work is kept apart and drawn only near the eye.
  const k=kit(),fine=kit()
  const floor=3.924,front=-6.601,back=-9.852,l=-1.778,r=2.708
  const cx=(front+back)*.5,cz=(l+r)*.5,w=front-back,d=r-l
  // The observation saloon replaces the overhang on the last car. Braces
  // carry the wider starboard end onto two longitudinal chassis beams.
  k.box(black,cx+.119,1.237,0,w+.61,.316,3.093)
  k.box(red,cx+.067,2.581,0,w-.134,2.501,3.061)
  k.box(brass,cx,1.546,0,w+.07,.148,3.114)
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const x=cx+1.014*(j-1)
      k.box(oxblood,x,2.756,s*1.539,.907,1.574,.064)
      k.box(enamelBlue,x,2.786,s*1.58,.812,1.366,.038)
      k.box(0x5996ae,x,3.054,s*1.605,.739,.665,.024)
    }
    k.box(iron,cx,1.154,s*1.063,w+.17,.251,.271)
    k.box(brass,cx,1.831,s*1.536,w-.154,.066,.06)
  }
  for(const x of [back+.084,cx,front-.112]){
    k.rod(iron,[x,1.446,1.429],[x,3.69,r-.184],.076)
    k.box(steel,x,3.673,cz,.115,.123,d)
  }
  for(const s of [-1,1]){
    k.cylinder(iron,back+.002,1.918,s*1.116,.207,.282,0,.207,14)
    k.cylinder(0xff6519,back-.153,1.918,s*1.116,.152,.06,0,.152,14)
    k.box(enamelBlue,back+.035,2.846,s*.865,.092,1.078,1.091)
  }
  crest(k,back-.064,2.291,0,.394,-1,true)
  k.box(iron,cx,3.768,cz,w+.22,.134,d+.22)
  k.box(brass,cx,3.842,cz,w+.237,.055,d+.227)
  for(let i=0;i<20;i++){
    const x=back+(i+.5)*w/20
    k.box([0xb56738,0xac5f36,0x99512e,0xb27249][i%4],x,floor-.029,cz,w/20-.007,.058,d)
    for(const z of [l+.106,r-.106])fine.cylinder(steel,x,floor+.002,z,.012,.005,1,.012,6)
  }
  // Brass collars and finials, walnut handrails, turned balusters.
  function stanchion(x,z){
    const parts=[
      [0,.068,.111,.101,bronze],[.068,.137,.081,.07,gold],
      [.137,.765,.056,.041,iron],[.765,.813,.064,.064,bronze],
      [.813,.866,.068,.046,gold],[.866,.977,.049,.068,iron],
      [.977,1.101,.075,.055,brass],[1.101,1.134,.061,.044,bronze],
      [1.134,1.188,.043,.064,brass],[1.188,1.237,.064,.021,gold]
    ]
    k.cylinder(iron,x,floor+.6,z,.045,1.2,1,.045,6)
    for(const [a,b,w,u,c] of parts)fine.cylinder(c,x,floor+(a+b)*.5,z,w,b-a,1,u,14)
  }
  function rail(a,b,n){
    const p=(u,h)=>[a[0]+(b[0]-a[0])*u,floor+h,a[1]+(b[1]-a[1])*u]
    for(const [h,r,c] of [[.061,.042,iron],[.667,.022,brass],[.718,.014,bronze],[.968,.031,bronze],[1.043,.063,teak]]){
      k.rod(c,p(0,h),p(1,h),r,14)
    }
    for(let j=0;j<n;j++){
      const t=j/n
      const [x,,z]=p(t,0)
      stanchion(x,z)
      for(let i=1;i<=5;i++){
        const u=t+i/(n*6)
        k.rod(iron,p(u,.065),p(u,.665),.017,4)
        fine.rod(i===3?gold:brass,p(u,.392),p(u,.47),i===3?.049:.031,8)
      }
      const u=t+.5/n
      fine.rod(brass,p(u-.051,.719),p(u,.928),.014)
      fine.rod(brass,p(u,.928),p(u+.051,.719),.014)
      fine.rod(brass,p(u,.729),p(u,.966),.018)
    }
  }
  rail([front,l],[front,r],3)
  rail([front,r],[back,r],2)
  rail([back,r],[back,l],3)
  rail([back,l],[front,l],2)
  k.box(teak,front-.045,floor+.625,1.963,.083,.51,1.362)
  k.box(mahogany,front-.092,floor+.625,1.963,.039,.461,1.293)
  for(const sign of [-1,1]){
    k.box(brass,front-.116,floor+.625+.218*sign,1.963,.011,.021,1.297)
    k.box(brass,front-.116,floor+.625,1.963+.638*sign,.012,.415,.022)
    for(const s of [-1,1]){
      const h=floor+.625+.174*sign,v=1.963+.599*s
      k.cylinder(brass,front-.125,h,v,.022,.019,0,.022,12)
      k.box(mahogany,front-.137,h,v,.008,.005,.023)
    }
  }
  crest(k,front-.133,floor+.627,1.963,.212,-1,true)
  // A gimballed compass sits on the outboard brass pedestal.
  const x=-7.067,z=2.61,y=floor+1.241
  fine.cylinder(bronze,x,floor+.559,z,.074,1.115)
  fine.cylinder(iron,x,floor+.038,z,.145,.07)
  fine.cylinder(gold,x,floor+.121,z,.112,.105,1,.078)
  for(const h of [.345,.378,.912,.945])fine.cylinder(brass,x,floor+h,z,.083,.016)
  fine.cylinder(teak,x,y-.107,z,.109,.162,1,.234,32)
  fine.cylinder(gold,x,y-.012,z,.242,.061,1,.242,40)
  fine.cylinder(enamelBlue,x,y+.02,z,.215,.009,1,.215,40)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    fine.cylinder(bronze,x+.228*cos(a),y+.021,z+.228*sin(a),.007,.007,1,.007,8)
  }
  for(let j=0;j<48;j++){
    const a=j*tau/48,long=j%6===0
    const dial=r=>[x+r*cos(a),y+.029,z+r*sin(a)]
    fine.rod(long?gold:ivory,dial(long?.132:.17),dial(.195),.0039,5)
  }
  const needle=new T.Group()
  needle.position.set(x,y+.038,z)
  parent.add(needle)
  const pin=kit()
  for(const s of [-1,1]){
    pin.face(s<0?red:pale,[0,.002,-.028*s],[0,.002,.028*s],[.158*s,0,0])
  }
  pin.cylinder(brass,0,.01,0,.024,.02,1,.015)
  batch(needle,pin.geometry(),material,'Compass hand')
  // Warm wall lamps at the rear corners leave the forward sightline open.
  for(const z of [l,r]){
    k.cylinder(bronze,back,floor+1.277,z,.057,.281)
    k.cylinder(iron,back,floor+1.427,z,.153,.047)
    k.cylinder(warm,back,floor+1.636,z,.125,.368,1,.153,20)
    for(let j=0;j<6;j++){
      const a=j*PI/3
      k.rod(steel,[back+.127*sin(a),floor+1.418,z+.127*cos(a)],[back+.158*sin(a),floor+1.816,z+.158*cos(a)],.012)
    }
    k.cylinder(brass,back,floor+1.852,z,.203,.087)
    k.cylinder(enamelBlue,back,floor+1.966,z,.204,.151,1,.035,20)
    k.cylinder(gold,back,floor+2.046,z,.047,.07)
  }
  const varnish=material.clone(),enamel=material.onBeforeCompile
  varnish.onBeforeCompile=s=>{
    enamel(s)
    s.uniforms.grain={value:tex}
    s.vertexShader='varying vec3 timber;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimber=position;')
    s.fragmentShader='varying vec3 timber;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 c=diffuseColor.rgb;
      if(c.r>c.g*1.8&&c.r<.61){
        vec2 q=timber.zy*vec2(.37,3.3);
        if(timber.y<4.)q=timber.zx*vec2(.31,2.6);
        float g=texture2D(grain,q).r;
        float knot=texture2D(grain,q*vec2(.41,.12)).r;
        float rings=sin(q.y*44.+7.*knot+g*2.);
        diffuseColor.rgb*=.61+.71*g+.156*rings*(1.-smoothstep(.01,.052,fwidth(q.y)));
      }
      float shade=1.-smoothstep(0.,.32,abs(timber.y-3.92));
      vec2 edge=min(abs(timber.xz-vec2(-9.852,-1.778)),abs(timber.xz-vec2(-6.601,2.708)));
      diffuseColor.rgb*=1.-.48*shade*exp(-min(edge.x,edge.y)*5.);
      `)
  }
  batch(parent,k.geometry(),varnish,'Brass observation gallery')
  const turned=batch(parent,fine.geometry(),varnish,'Turned brass and compass')
  const attend=eye=>{turned.visible=needle.visible=eye.distanceToSquared(parent.position)<6400}
  const update=(camera,ride,s)=>{
    needle.rotation.y=-PI*.5-parent.rotation.y
    if(!ride?.deck)return
    // Lock the eye to the last carriage, with only a trace of suspension
    // motion. Every handrail and fixture is outside the eye's turning sphere.
    camera.position.set(-8.748,floor+1.829+.012*sin(s*.741),2.062)
      .applyQuaternion(parent.quaternion).add(parent.position)
    const heading=.298+ride.turn
    camera.rotation.set(.421-1.166*ride.lift,parent.rotation.y-PI*.5-heading,.007*sin(s*.373),'YXZ')
  }
  return {update,attend}
}
