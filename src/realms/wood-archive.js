import * as T from 'three'
import {dice,mix,place,polar,tau,v} from './wood-kit.js'
import {brow,elders,growth} from './wood-flora.js'
const {sin,cos,PI}=Math
const trim=0xa8743f,gold=0xffd374,dark=0x33241f,oak=0x6b4b37,wall=0x9c7a54
const inks=[0x2a5157,0x7c3430,0x5f4657,0x37496a,0x855a34,0x4b634a,0x9a7f4e,0x51352a]
const brass=0xd9a14e,sun=0xffe2a0,blue=0x9fe0d8

// Every pane looks into a small furnished room: a back wall of shelves and a
// lamp somewhere inside, shifted by the angle of view.
export function windows(){
  const pos=[],uv=[],side=[],seed=[],idx=[]
  return {
    add(p,a,w,h,k=pos.length*.137){
      const t=polar(a+PI/2,1),i=pos.length/3
      for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
        pos.push(p.x+t.x*x*w/2,p.y+y*h/2,p.z+t.z*x*w/2);uv.push(x*w/2,(y+1)*h/2);side.push(t.x,t.z);seed.push(k%7,h)
      }
      idx.push(i,i+1,i+3,i,i+3,i+2)
    },
    finish({scene,clock}){
      const g=new T.BufferGeometry()
      for(const [k,a,n] of [['position',pos,3],['uv',uv,2],['side',side,2],['seed',seed,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
      g.setIndex(idx)
      const m=new T.MeshBasicMaterial({side:T.DoubleSide})
      m.onBeforeCompile=s=>{
        s.uniforms.time=clock
        s.vertexShader='attribute vec2 side,seed;varying vec2 at,room;varying vec3 gaze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          at=uv;room=seed;vec3 d=position-cameraPosition;
          gaze=vec3(dot(d.xz,side),d.y,abs(dot(d.xz,vec2(-side.y,side.x))));`)
        s.fragmentShader='uniform float time;varying vec2 at,room;varying vec3 gaze;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          vec2 slope=gaze.xy/max(.2,gaze.z);
          vec2 q=at+slope*1.15;float s=room.x,h=room.y;
          // Small panes are round.
          if(h<1.6&&length(vec2(at.x*1.15,at.y-h*.5))>h*.5)discard;
          float glow=.42+.75*exp(-1.5*length((at+slope*.7-vec2(.25*sin(s*9.),h*.62))));
          vec3 c=vec3(1.,.6,.24)*glow;
          // Shelves of books on the far wall.
          float row=q.y/.52,r=floor(row),v=fract(row),b=(q.x+s)/.085,id=floor(b);
          float n=fract(sin(id*12.98+r*78.2+s*37.)*43758.5);
          float book=step(v,.5+.36*n)*step(.1,fract(b))*step(.2,n)*step(.06,v);
          float soft=1.-smoothstep(.25,.8,fwidth(b));
          vec3 cloth=mix(vec3(.34,.09,.04),mix(vec3(.12,.17,.13),vec3(.5,.27,.08),step(.66,n)),step(.38,n));
          c=mix(c*.62,c*cloth*1.7,mix(.42,book,soft));
          c=mix(c,vec3(.11,.05,.025)*glow*2.,1.-smoothstep(.05,.075,v));
          // A lamp hangs in the room and curtains frame the glass.
          c+=vec3(1.,.74,.36)*1.7*exp(-26.*pow(length(at+slope*.5-vec2(.18*sin(s*5.),h*.66)),2.));
          float fold=smoothstep(.13,.02,abs(abs(at.x)-.56+.1*sin(at.y*1.7+s)));
          c+=vec3(.5,.26,.1)*.25*smoothstep(h,0.,at.y);
          diffuseColor.rgb=c*1.55*(.93+.07*sin(time*2.1+s*20.));`)
      }
      place(scene,'Reading room windows',g,m)
    }
  }
}
export function archive(ctx){
  const {solid:s,lit:l,light,ground,trail,block,books,lamps,panes}=ctx
  const r=dice(516)
  const add=(p,x,y,z)=>p.clone().add(v(x,y,z))
  function lamp(p,k=1){
    s.post(trim,add(p,0,-k*.47,0),.155*k,.038*k,.26*k,6)
    l.post(sun,add(p,0,-.33*k,0),.615*k,.223*k,.19*k,6)
    s.post(trim,add(p,0,k*.28,0),.26*k,.354*k,.063*k,6)
    for(let i=0;i<4;i++)s.post(dark,p.clone().add(polar(PI*i/2,.189*k,-.32*k)),.64*k,.016*k,.016*k,4)
    light(p,2.5*k,0xff963a,.6)
    lamps.push({p:add(p,0,-.1,0),r:7.2*k,e:1.05*k})
  }
  // Shingled roofs: each course laps over the one below it.
  function dome(p,w,h,n=16){
    const curve=t=>1.06*Math.pow(1-t,1.75)+.05*(1-t)+.012,steps=ctx.mobile?6:9,roof=[]
    for(let i=0;i<steps;i++){const t=i/steps;roof.push([t-.012,curve(t)+.035],[t+.004,curve(t)-.004])}
    roof.push([1,.02])
    s.sweep((t,a)=>mix(0x1b2836,0x52737a,.22+.3*Math.abs(sin(a*n/2+Math.floor(t*steps)*1.57))+.28*t),roof.map(([t])=>add(p,0,h*t,0)),roof.map(([,q])=>q*w),n)
    for(let j=0;j<8;j++){
      const a=tau*j/8,path=[0,.18,.42,.7,1].map(t=>p.clone().add(polar(a,(curve(t)+.03)*w,h*t)))
      s.sweep(trim,path,.02*w,4)
      s.orb(brass,path[0],.04*w,.06*w,5,3)
    }
    s.post(trim,add(p,0,h-.21,0),w*.49,w*.046,.001,6)
    s.orb(brass,add(p,0,h+.09*w,0),.07*w,.08*w,8,5)
    s.post(dark,add(p,0,-.065*h,0),.13,1.096*w,1.096*w,n)
  }
  // A hanging room: bay windows on a turned boss, held by curved knees, with
  // a narrow gallery and a brass rail.
  function tower(x,z,y,w,h){
    const n=10,p=v(x,y,z)
    // Staves of two timbers, hooped with brass like a barrel.
    s.sweep((t,a)=>Math.round(a*n/PI)%2?mix(dark,0x5c4233,.3+.5*t):mix(oak,0x8c6c4e,.6*t),[add(p,0,-2.5,0),add(p,0,-2.2,0),add(p,0,-1.5,0),add(p,0,-.7,0),add(p,0,-.3,0)],[.03*w,.16*w,.36*w,.8*w,1.1*w],n*2)
    s.ring(brass,add(p,0,-1.5,0),.375*w,.045,false,20);s.ring(brass,add(p,0,-.7,0),.81*w,.05,false,20)
    s.orb(brass,add(p,0,-2.6,0),.09*w,.12*w,8,5)
    s.post(oak,add(p,0,-.31,0),.3,1.3*w,1.3*w,n)
    s.post(trim,add(p,0,-.05,0),.07,1.33*w,1.33*w,n)
    s.post(wall,p,h,w*.985,w*.985,n)
    for(let j=0;j<n;j++){
      const a=j*tau/n,u=.415*w,mid=a+PI/n
      const at=(x,y,z=0)=>p.clone().add(polar(a,w*.96+z,y)).add(polar(a+PI/2,x))
      s.box(dark,at(0,h*.47),u+.26,h*.774,.204,a)
      panes.add(at(0,h*.47,.125),a,u,h*.667,j+x)
      s.box(oak,at(0,h*.47,.18),.07,h*.708,.094,a)
      for(let k=1;k<4;k++)s.box(oak,at(0,.14*h+.164*h*k,.17),u,.052,.09,a)
      s.box(trim,at(0,h*.119,.169),u+.31,.13,.4,a)
      s.box(oak,at(0,h*.835,.15),u+.4,.16,.34,a)
      s.box(dark,p.clone().add(polar(mid,w,h*.5)),.23,h,.2,mid)
      // Rail, balusters and the knee below.
      const r0=p.clone().add(polar(mid,1.25*w,0)),r1=p.clone().add(polar(mid+tau/n,1.25*w,0))
      s.post(brass,r0,.92,.035,.035,4)
      for(const y of [.5,.92])s.sweep(brass,[add(r0,0,y,0),add(r1,0,y,0)],y>.6?.04:.022,4)
      s.sweep(oak,[p.clone().add(polar(mid,.3*w,-1.75)),p.clone().add(polar(mid,.72*w,-1.35)),p.clone().add(polar(mid,1.16*w,-.32))],[.1,.13,.1],4)
      if(cos(a)>0&&j%2===0)light(at(0,h*.49,.352),u*2,0xff983f,.3)
    }
    dome(add(p,0,h,0),1.36*w,w*1.5)
    lamp(add(p,.5*w,-1.7,1.02*w),.9)
    lamps.push({p:add(p,0,-3.2,0),r:12,e:.55},{p:add(p,0,h*.5,w+2),r:9,e:.5})
  }
  const base=ground(0,-18)
  tower(-7,-15,base+10,4.05,6.94)
  tower(7.44,-14,base+15,3.57,5.77)
  tower(-1.2,-14,base+23,4.41,7.39)
  tower(12.8,-19,base+26,2.34,4.47)
  tower(-13.11,-20,base+19,2.74,5.04)
  for(const [x,z,h] of [[-36,4,14],[32,24,13],[-20,51,11],[22,-38,12]]){
    tower(x,z,h+ground(x,z),2.79,4.53)
  }
  s.sweep(0x4b382d,[v(-40,ground(-40,-3)+3,-3),v(-39,ground(-40,-3)+8,1),v(-36,ground(-36,4)+13,4)],[1.75,1.25,.83],9)
  // A helical stair climbs around the trunk into the lantern galleries.
  let rail
  for(let j=0;j<107;j++){
    const a=j*.086+.31,y=base+.208*j
    const p=v(0,y,-18).add(polar(a,8.18))
    // The stair passes through the scriptorium by its two side doors.
    if(p.z>-12.4&&Math.abs(p.x)<5.6&&y>base+9.4&&y<base+16.6){rail=null;continue}
    s.box(oak,p,1.04,.193,2.19,a)
    const post=p.clone().add(polar(a,1.01,1.18))
    if(j%3===0)s.post(trim,add(post,0,-1.17,0),1.17,.076,.059,5)
    if(rail)s.sweep(trim,[rail,post],.069,5)
    if(j%13===0)lamp(add(post,0,.44,0),.81)
    rail=post
  }
  // Rope walkways carry the lamps and a double rail above the book route.
  function bridge(a,b){
    const strips=[[],[],[],[]],steps=27
    const theta=Math.atan2(b.x-a.x,b.z-a.z)
    for(let i=0;i<=steps;i++){
      const t=i/steps,p=a.clone().lerp(b,t)
      p.y-=2.4*sin(t*PI)
      s.box(oak,p,1.83,.161,a.distanceTo(b)/steps*.984,theta)
      for(let j=0;j<4;j++){
        const q=p.clone().add(polar(theta+PI/2,j%2?.839:-.839,j<2?.037:1.39))
        strips[j].push(q)
        if(i%3===0&&j<2)s.post(trim,q,1.42,.059,.056,5)
        if(i%6===0&&j===2)lamp(add(q,0,.26,0),.72)
      }
    }
    for(const strip of strips)s.sweep(trim,strip,.052,4)
  }
  bridge(v(-7,base+9.84,-12),v(-36,ground(-36,4)+14,7))
  bridge(v(8,base+14.88,-12),v(32,ground(32,24)+13,27))
  bridge(v(-36,ground(-36,4)+14,7),v(-20,ground(-20,51)+11,50))
  function shelf(p,w,h,rows){
    s.box(dark,add(p,0,h*.5,-.14),w,h,.28)
    for(const sign of [-1,1])s.box(trim,add(p,sign*w*.5,h*.5,.146),.151,h,.72)
    for(let k=0;k<=rows;k++){
      const base=h*k/rows
      s.box(oak,add(p,0,base,.17),w,.099,.723)
      if(k===rows)continue
      let x=-w/2+.119
      while(x<w/2-.21){
        const d=r(.11,.262),height=h/rows*r(.58,.862)
        s.box(inks[Math.floor(r(0,8))],add(p,x+d*.5,base+height*.5+.056,.24),d,height,.438)
        if(r()<.43)l.box(gold,add(p,x+d*.5,base+height*.71,.462),d*.78,.022,.015)
        x+=d+.011
      }
    }
  }
  function desk(p){
    s.box(oak,add(p,0,.924,0),3,.139,1.32)
    for(let i=0;i<4;i++)s.post(trim,add(p,i%2?1.21:-1.21,-.087,i<2?.459:-.459),1,.068,.132,6)
    for(let j=0;j<4;j++)s.box(inks[j],add(p,-.909,1.04+.115*j,.11),.603,.109,.43,j*.237)
    lamp(add(p,1,1.412,-.22),.87)
    books.push({p:add(p,0,1.33,.115),anchor:true,size:.887})
  }
  // The high scriptorium is open toward the vale. Its floor and guard
  // rails frame the reader's close camera.
  const y=base+10.61
  s.box(dark,v(0,y-.247,-7),11,.46,9.21)
  // Joists, curved braces back to the trunk and two lamps under the floor.
  for(let j=0;j<7;j++)s.box(oak,v(-4.8+1.6*j,y-.62,-7),.26,.34,9.3)
  for(const z of [-3.1,-6.4])s.box(trim,v(0,y-.86,z),11.1,.24,.32)
  for(const x of [-4.4,-1.6,1.6,4.4])s.sweep(oak,[v(x*.75,y-6.4,-12.4),v(x*.9,y-3.6,-10.4),v(x,y-1.7,-7.2),v(x*1.04,y-.8,-3.4)],[.34,.3,.24,.2],7)
  for(const x of [-3,3]){s.sweep(dark,[v(x,y-.7,-3.2),v(x,y-1.7,-3.2)],.025,4);lamp(v(x,y-2.1,-3.2),1)}
  for(let j=0;j<25;j++)s.box(j%2?oak:0x65402b,v(-5.27+.439*j,y,-7),.43,.081,9.2)
  for(const side of [-1,1]){
    s.box(trim,v(side*5.36,y+.96,-7),.14,.15,9.24)
    for(let i=0;i<12;i++)s.post(trim,v(side*5.36,y,-11.3+.762*i),1.03,.047,.047,5)
    shelf(v(3.21*side,y,-9.66),2.89,4.73,6)
    lamp(v(1.826*side,y+2.526,-8.44),1.1)
    s.sweep(dark,[v(1.826*side,y+2.93,-8.44),v(1.826*side,y+5.87,-8.44)],.029,5)
    s.post(dark,v(side*4.95,y,-8.5),5.39,.206,.172,8)
    dome(v(side*4.95,y+5.39,-8.5),1.1,1.94)
  }
  s.box(oak,v(0,y+5.31,-7.9),10.6,.3,.34);s.box(brass,v(0,y+5.44,-6.62),11.5,.09,.1)
  // A shingled lean-to runs back to the bark.
  for(let i=0;i<9;i++)for(let j=0;j<14;j++)s.box(mix(0x1d2c3b,0x4a6b75,r(.1,.8)),v(-5.3+j*.815+(i%2?.2:0),y+5.52+i*.3+r(-.015,.015),-6.9-i*.56),.8,.07,.72,new T.Quaternion().setFromAxisAngle(v(1,0,0),.42))
  s.box(dark,v(0,y+2.38,-9.71),3.83,5.42,.34)
  for(let j=0;j<3;j++)l.ring(j?brass:blue,v(0,y+2.79,-9.45),1.55-j*.164,.021,true,50)
  for(let j=0;j<12;j++){
    const a=j*tau/12
    const pt=k=>v(k*cos(a),y+2.79+k*sin(a),-9.41)
    l.sweep(gold,[pt(.98),pt(1.65)],j%3?.011:.028,4)
    l.orb(sun,pt(.919),j%3?.056:.119)
  }
  l.orb(sun,v(0,y+2.79,-9.45),.356)
  light(v(0,y+2.79,-9.15),3.45,0xffbc51,.45)
  desk(v(0,y,-7.124))
  desk(v(0,ground(0,-3.5),-3.5))
  block(0,-3.5,1.58)
  for(const side of [-1,1]){
    const x=side*3.56
    shelf(v(x,ground(x,-6)-.23,-6),3.65,5.97,6)
    block(x,-6,1.98)
  }
  // The Lending Gate and the suspended brass orrery.
  for(const [x,z,scale] of [[-9,36,1],[35,-38,1.111]]){
    const p=v(x,ground(x,z),z)
    s.post(dark,p,.294,1.58,1.44,10)
    s.post(trim,add(p,0,.282,0),.114,1.513,1.513,10)
    s.post(oak,add(p,0,.374,0),.859,.89,.45,8)
    l.ring(brass,add(p,0,.56,0),.849,.038)
    const hub=add(p,0,2.61,0)
    const tilt=x<0?1.45:-.79
    for(let i=0;i<3;i++){
      const a=tilt+.33*i
      const path=Array.from({length:49},(_,j)=>hub.clone().add(polar(a,scale*(1.73-.164*i)*cos(j*tau/48),scale*(1.73-.164*i)*sin(j*tau/48))))
      s.sweep(trim,path,.068,7)
      if(i===1)for(let j=0;j<48;j+=3)l.orb(j%6?blue:sun,path[j],.079)
    }
    block(x,z,1.52)
    if(x<0)books.push({p:hub,anchor:true,size:1.88,yaw:1.51})
    else{
      l.orb(blue,hub,.537,.522,16,10)
      for(let j=0;j<8;j++)l.orb(gold,hub.clone().add(polar(j*tau/8,1.22,.33*cos(j*5))),.167)
    }
    light(hub,5,x<0?0xffa850:blue,.36)
    lamps.push({p:hub,r:7,e:x<0?.8:.5,cool:x>0})
  }
  for(let i=0;i<17;i++){
    const z=67-i*3.85,x=(i%2?1:-1)*(3.19+1.09*sin(i))-2.91*Math.exp(-((z-36)**2)/190)
    if(ctx.trail(x,z)<2.24)continue
    const p=v(x,ground(x,z)-.18,z)
    s.post(oak,p,2.386,.127,.077,8)
    s.post(trim,add(p,0,1.91,0),.158,.185,.161,6)
    lamp(add(p,0,2.576,0),1.17)
    block(x,z,.19)
  }
  for(const [id,rows,w] of [[1,5,2.7],[2,6,3.1],[7,5,2],[9,5,2.2],[3,4,2],[8,5,2.4],[4,5,2.5]])carve(elders[id],rows,w)
  // Bookcases grown into the trunks. The bark folds round them as a frame.
  function carve([x,z,w,h],rows,wide){
    if(trail(x,z)<=w*1.42+1.97)return
    const t=growth(ground,trail,x,z,w,h,2),a=brow(t,x<0?Math.max(-1,x+12):Math.min(1,x-12),z+(z>50?4:7)),n=polar(a,1),e=polar(a+PI/2,1)
    const y0=1.05,high=rows*.72,c=t.axis(y0+high/2);let out=0
    for(let i=-2;i<=2;i++)for(let j=0;j<=4;j++){
      const y=y0+high*j/4,s=i*wide/4,q=t.at(a+Math.asin(Math.min(.95,s/w)),y).sub(c)
      out=Math.max(out,q.x*n.x+q.z*n.z)
    }
    out=Math.min(out,w*1.35)
    const at=(x,y,d=0)=>c.clone().addScaledVector(n,out+d).addScaledVector(e,x).setY(t.y0+y0+y)
    s.box(0x241812,at(0,high/2,-.35),wide+.1,high,.8,a)
    for(let k=0;k<=rows;k++){
      const y=k*.72,arch=k===rows?.78:1
      s.box(oak,at(0,y,.26),wide*arch,.075,.56,a)
      if(k===rows)continue
      s.box(brass,at(0,y+.12,.545),wide*.97,.022,.022,a)
      const half=(k===rows-1?.4:.475)*wide
      for(let x=-half;x<half-.05;){
        const d=r(.075,.17),height=r(.4,.6),gap=r()
        if(gap<.07){x+=r(.15,.4);continue}
        const tilt=gap>.93?.16:0
        s.box(inks[Math.floor(r(0,8))],at(x+d/2+tilt*.2,y+.04+height/2,.24+r(-.04,.05)),d,height,.38,new T.Quaternion().setFromAxisAngle(v(0,1,0),a).multiply(new T.Quaternion().setFromAxisAngle(v(0,0,1),-tilt)))
        if(gap<.5)s.box(brass,at(x+d/2,y+.04+height*.74,.437),d*.8,.025,.012,a)
        x+=d+.008+tilt*.45
      }
    }
    // A living frame: two root stems that meet over the top shelf.
    for(const q of [-1,1]){
      const line=[at(q*(wide*.5+.5),-1.5,-.1),at(q*(wide*.5+.2),-.5,.22),at(q*(wide*.5+.13),high*.35,.36),at(q*(wide*.5+.1),high*.72,.36),at(q*wide*.34,high+.24,.36),at(-q*wide*.12,high+.5,.22),at(-q*wide*.45,high+.95,-.3)]
      s.sweep((t,b)=>mix(0x33261f,0x8a6a4c,.45+.3*cos(b*3+t*9)),new T.CatmullRomCurve3(line).getPoints(16),Array.from({length:17},(_,i)=>.21-.09*i/16),7,.05)
    }
    for(const q of [-1,1])for(const [u,d,g] of [[.42,-.3,.3],[.62,-.75,.4]]){
      const line=[at(q*(wide*.5+u+.5),-1.6,d),at(q*(wide*.5+u+.1),-.4,d+.12),at(q*(wide*.5+u),high*.4,d+.1),at(q*(wide*.5+u*.7),high*.8,d+.06),at(q*wide*.3,high+.55,d+.05)]
      s.sweep((t,b)=>mix(0x2e2320,0x7a5f48,.4+.35*cos(b*2+t*7)),new T.CatmullRomCurve3(line).getPoints(9),Array.from({length:10},(_,i)=>g*(1-.045*i)),7,.05)
    }
    // Brass rail and a rolling ladder.
    const rail=high*.8,foot=wide*(x<0?.2:-.22)
    s.sweep(brass,[at(-wide*.5,rail,.66),at(wide*.5,rail,.66)],.028,6)
    for(const q of [-.21,.21])s.sweep(trim,[at(foot+q,-1.02,1.35),at(foot+q,rail+.35,.62)],.036,5)
    for(let i=1;i<9;i++){const f=i/9;s.sweep(oak,[at(foot-.21,-1.02+(rail+1.37)*f,1.35-.73*f),at(foot+.21,-1.02+(rail+1.37)*f,1.35-.73*f)],.025,4)}
    const hang=at(0,high+.02,.95)
    s.sweep(brass,[at(0,high+.55,.3),at(0,high+.66,.75),hang.clone().add(v(0,.35,0))],.025,4)
    lamp(hang,.72)
    lamps.push({p:at(0,high*.45,1.5),r:4.2,e:.8})
    for(const q of [-.28,.28]){const f=at(q*wide,0,0);if(trail(f.x,f.z)>wide*.3+1)block(f.x,f.z,wide*.3)}
  }
  // The returns trolley and a reading chair, left where the walk begins.
  function trolley(x,z,a){
    const o=v(x,ground(x,z),z),e=polar(a+PI/2,1),n=polar(a,1),at=(x,y,d)=>o.clone().addScaledVector(e,x).addScaledVector(n,d).add(v(0,y,0))
    const round=(p,q,w)=>s.sweep(w,Array.from({length:17},(_,i)=>p.clone().addScaledVector(e,cos(i*tau/16)*q).add(v(0,sin(i*tau/16)*q,0))),.032,5)
    for(const q of [-.62,.62])for(const d of [-.4,.4]){
      const hub=at(q,.27,d);round(hub,.25,oak);round(hub,.2,brass);s.orb(brass,hub,.05,.05,6,4)
      for(let i=0;i<6;i++)s.sweep(oak,[hub,hub.clone().addScaledVector(e,cos(i*tau/6)*.24).add(v(0,sin(i*tau/6)*.24,0))],.016,4)
    }
    for(const q of [-.8,.8])for(const d of [-.3,.3]){s.post(oak,at(q,.3,d),1.12,.034,.03,6);s.orb(brass,at(q,1.46,d),.05,.06,6,4)}
    for(const [y,tilt] of [[.4,0],[.86,0]]){
      s.box(oak,at(0,y,0),1.66,.05,.66,a);s.box(brass,at(0,y+.13,.335),1.6,.022,.022,a);s.box(trim,at(0,y+.02,.34),1.66,.09,.03,a)
      for(let x=-.74;x<.62;){
        const d=r(.05,.11),h=r(.24,.37),lean=r()<.12?.2:0
        s.box(inks[Math.floor(r(0,8))],at(x+d/2+lean*.1,y+.03+h/2,.06),d,h,.4,new T.Quaternion().setFromAxisAngle(v(0,1,0),a).multiply(new T.Quaternion().setFromAxisAngle(v(0,0,1),-lean)))
        if(r()<.5)s.box(brass,at(x+d/2,y+.03+h*.75,.264),d*.8,.016,.01,a)
        x+=d+.006+lean*.3
      }
    }
    s.box(oak,at(0,1.32,0),1.7,.05,.7,a)
    for(let i=0;i<4;i++)s.box(inks[(i*3)%8],at(-.42+r(-.04,.04),1.385+i*.075,.02),.5,.07,.36,a+r(-.3,.3))
    books.push({p:at(.12,1.41,.05),anchor:true,size:.62,yaw:a})
    lamp(at(.6,1.72,-.06),.72)
    block(x,z,.85)
  }
  function chair(x,z,a){
    const o=v(x,ground(x,z)-.04,z),e=polar(a+PI/2,1),n=polar(a,1),at=(x,y,d)=>o.clone().addScaledVector(e,x).addScaledVector(n,d).add(v(0,y,0))
    // A round back that sweeps down into two arms, buttoned and worn.
    for(let k=0;k<9;k++){
      const b=-1.35+k*.3375,p=at(sin(b)*.62,0,-cos(b)*.52+.08),tall=.72+.62*Math.pow(Math.max(0,cos(b)),.7)
      s.sweep((t,q)=>mix(0x4a1d1c,0xa5483a,.3+.45*t+.2*cos(q)),[p.clone().add(v(0,.24,0)),p.clone().add(v(0,.5,0)),p.clone().addScaledVector(n,-.06*cos(b)).add(v(0,tall*.8,0)),p.clone().addScaledVector(n,-.08*cos(b)).add(v(0,tall,0)),p.clone().addScaledVector(n,-.07*cos(b)).add(v(0,tall+.07,0))],[.1,.15,.14,.12,.03],7)
      if(k%2)s.orb(brass,at(sin(b)*.48,tall*.75,-cos(b)*.36+.08),.022,.022,5,3)
    }
    s.sweep((t,q)=>mix(0x5a2320,0xb9604a,.3+.5*t),[at(0,.3,.1),at(0,.36,.1),at(0,.5,.1),at(0,.56,.1),at(0,.57,.1)],[.44,.53,.54,.44,.02],14)
    for(const q of [-.42,.42])for(const d of [-.3,.5])s.post(oak,at(q,0,d),.32,.035,.055,6)
    // Stump table, cup and an open book.
    const t=at(1.12,0,.24)
    s.post((_,q)=>mix(0x3b2b22,0x7a5a40,.5+.4*cos(q*5)),t.clone().add(v(0,-.1,0)),.66,.42,.31,11);s.post(0xb48a5c,t.clone().add(v(0,.56,0)),.02,.31,.3,11)
    s.sweep(0xd8d2c0,[t.clone().add(v(.12,.585,.1)),t.clone().add(v(.12,.62,.1)),t.clone().add(v(.12,.68,.1))],[.035,.06,.066],8)
    for(let i=0;i<3;i++)s.box(inks[(i*2+1)%8],t.clone().add(v(-.09,.61+i*.055,-.05)),.3,.05,.22,a+i*.3)
    lamp(t.clone().add(v(-.09,1.03,-.05)),.6)
    block(x,z,.62);block(t.x,t.z,.4)
  }
  trolley(-4.55,65.9,1.15)
  chair(-7.9,63.2,.95)
  // Someone lives in most of the giants: small round windows, high up.
  const homes=dice(4410)
  for(const [id,tree] of elders.entries()){
    if(!id)continue
    const [x,z,w,h]=tree;if(trail(x,z)<=w*1.42+1.97)continue
    const t=growth(ground,trail,x,z,w,h,2),face=Math.atan2(-x*.6,40-z)
    for(let k=0;k<3;k++){
      const y=6.2+k*r(2.1,3.4),a=face+homes(-.9,.9),q=homes(.34,.62),n=polar(a,1)
      let out=0;const c=t.axis(y)
      for(const u of [-1,0,1])for(const d of [-1,0,1]){const g=t.at(a+u*q/w,y+d*q).sub(c);out=Math.max(out,g.x*n.x+g.z*n.z)}
      const p=c.clone().addScaledVector(n,out+.05),e=polar(a+PI/2,1)
      const rim=f=>Array.from({length:13},(_,i)=>p.clone().addScaledVector(e,cos(i*tau/12)*q*f).add(v(0,sin(i*tau/12)*q*f*1.15,0)))
      panes.add(p.clone().addScaledVector(n,.03),a,q*2,q*2.3,k+id)
      s.sweep(oak,rim(1.02),.13*q+.05,4);if(!ctx.mobile)s.sweep(brass,rim(.84),.03,3)
      s.box(oak,p.clone().addScaledVector(n,.06),.05,q*2,.05,a);s.box(oak,p.clone().addScaledVector(n,.06),q*1.9,.05,.05,a)
      s.box(oak,p.clone().addScaledVector(n,.14).add(v(0,-q*1.22,0)),q*2.3,.08,.34,a)
      light(p.clone().addScaledVector(n,.4),q*2.6,0xff983f,.3)
      lamps.push({p:p.clone().addScaledVector(n,.9),r:4.5,e:.55})
    }
  }
  return y
}
