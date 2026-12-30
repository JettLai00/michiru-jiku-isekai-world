import {Quaternion,Vector3,MathUtils} from 'three'

// Michiru's hair, skirt and ribbons hang from her and keep off her body.
// Every strand is a row of joints with weight. It wants to keep the shape it was
// drawn in, trails a little behind each move and slides around her arms, legs
// and back. All sums are in her own unturned space: forward is -Z, left is -X.
const {min,max,exp,abs,ceil}=Math
const run=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i)
// body: the joint it hangs from. upright: how much of her leaning it ignores.
// hold: how hard it keeps its shape at the root and at the tip. calm: how soon it
// stops swinging. air: how much
// the wind takes it. size: half its thickness. shy: which limbs push it away,
// and first the same for its first joint: hair grows close to the neck.
const HAIR={body:9,upright:.55,hold:[900,120],calm:.62,air:1,size:.05,shy:['back','arms'],first:['arms']}
const SKIRT={body:1,upright:.35,hold:[520,330],calm:.75,air:.16,size:.02,shy:['legs','arms']}
const strands=[
  ...[23,33,43,53,63].map(i=>({...HAIR,sheet:'hair',joints:run(i,i+9)})),
  // Once around her, so that each strand has its neighbours beside it.
  ...[159,205,163,175,179,183,171,167,155].map(i=>({...SKIRT,sheet:'skirt',ring:true,joints:run(i,i+3)})),
  {body:125,upright:.4,hold:[520,260],calm:.7,air:.35,size:.03,shy:['arms','front'],joints:run(126,140)},
  {body:142,upright:.4,hold:[420,150],calm:.65,air:.5,size:.012,shy:['back'],joints:run(145,154)},
  {body:0,upright:.5,hold:[420,150],calm:.6,air:.55,size:.02,shy:['legs'],joints:run(209,222)}
]
// Each limb is a round bar between two joints, thick at one end and thin at the other.
// past goes on beyond the second joint: a hand is longer than its first bone.
const limbs={
  back:[[1,3,.082,.082],[3,8,.075,.05]],
  front:[[2,3,.085,.105]],
  legs:[[223,224,.095,.064],[227,228,.095,.064]],
  arms:[[88,89,.056,.044],[89,90,.044,.056],[90,97,.04,.036,.09],[107,108,.056,.044],[108,109,.044,.056],[109,116,.04,.036,.09]]
}
const STEP=1/60
export function hangings(bones){
  const parent=new Map();bones.forEach((b,i)=>b.children.forEach(c=>parent.set(bones.indexOf(c),i)))
  // The joints of her body that anything here needs, parents first.
  const body=[],want=i=>{if(i===undefined||body.includes(i))return;want(parent.get(i));body.push(i)}
  for(const s of strands)want(s.body);for(const list of Object.values(limbs))for(const [a,b] of list){want(a);want(b)}
  const turned=new Map(body.map(i=>[i,new Quaternion()])),placed=new Map(body.map(i=>[i,new Vector3()]))
  const rest=new Map(),rows=strands.map(s=>({...s,joints:s.joints.map((i,k,all)=>{
    const from=parent.get(i);if(k?from!==all[k-1]:from!==s.body)throw Error('Unexpected strand at '+i)
    rest.set(i,new Quaternion())
    const next=all[k+1],along=(next?bones[next].position:bones[i].position).clone(),far=k/(all.length-1),hold=MathUtils.lerp(...s.hold,Math.sqrt(far))
    return {i,offset:bones[i].position,along,length:along.length(),far,hold,at:new Vector3(),was:new Vector3(),home:new Vector3(),off:new Vector3(),shape:new Quaternion(),now:new Quaternion()}
  }),top:new Vector3(),before:new Vector3()}))
  const bars=Object.fromEntries(Object.entries(limbs).map(([name,list])=>[name,list.map(([a,b,r0,r1,past=0])=>({a,b,r0,r1,past,p:new Vector3(),d:new Vector3(),n:1}))]))
  const none=new Quaternion(),frame=new Quaternion(),q=new Quaternion(),shape=new Quaternion(),head=new Vector3(),goal=new Vector3(),dir=new Vector3(),push=new Vector3(),v=new Vector3(),up=new Vector3(0,1,0)
  const sheets=['hair','skirt'].map(name=>rows.filter(row=>row.sheet===name))
  let started=false,facing=0,last=STEP,seen=0
  function skeleton(){
    for(const i of body){
      const p=parent.get(i),b=bones[i]
      if(p===undefined){turned.get(i).copy(b.quaternion);placed.get(i).copy(b.position);continue}
      turned.get(i).multiplyQuaternions(turned.get(p),b.quaternion)
      placed.get(i).copy(b.position).applyQuaternion(turned.get(p)).add(placed.get(p))
    }
    for(const list of Object.values(bars))for(const o of list){
      o.p.copy(placed.get(o.a));o.d.copy(placed.get(o.b)).sub(o.p)
      if(o.past)o.d.setLength(o.d.length()+o.past)
      o.n=max(1e-6,o.d.lengthSq())
    }
  }
  function keepOff(p,shy,size,seated){
    for(const name of shy)for(const o of bars[name]){
      const share=name==='arms'||name==='legs'?1-seated:1;if(share<=0)continue
      v.copy(p).sub(o.p);const k=min(1,max(0,v.dot(o.d)/o.n)),r=(o.r0+(o.r1-o.r0)*k+size)*share
      v.addScaledVector(o.d,-k);const d=v.length()
      if(d<r&&d>1e-6)p.addScaledVector(v,(r-d)/d)
    }
  }
  // Where each joint would be in the shape she was drawn in.
  function drawn(){
    for(const row of rows){
      head.copy(placed.get(row.body));frame.copy(turned.get(row.body))
      for(let k=0;k<row.joints.length;k++){
        const j=row.joints[k]
        if(!k){
          // It hangs from her, and does not lean with her all the way.
          head.add(v.copy(j.offset).applyQuaternion(frame));frame.slerp(none,row.upright);row.top.copy(head)
        }
        frame.multiply(rest.get(j.i));j.shape.copy(frame)
        j.home.copy(j.along).applyQuaternion(frame).add(head);head.copy(j.home)
      }
    }
  }
  // One short moment. Each joint is drawn to its own place by its own spring, so
  // a strand cannot whip itself up. What pushes a joint aside pushes the next too.
  function step(dt,wind,gust,t,seated,still,floor){
    for(let n=0;n<rows.length;n++){
      const row=rows[n],air=wind*row.air*(1+gust*Math.sin(t*2.3+n*1.7)+gust*.6*Math.sin(t*5.1+n*2.9))
      head.copy(row.top);push.set(0,0,0)
      for(const j of row.joints){
        const {at,was}=j;goal.copy(j.home).add(push)
        v.copy(at).sub(was).multiplyScalar(still?0:exp(-2*row.calm*Math.sqrt(j.hold)*dt)*dt/last);was.copy(at)
        at.addScaledVector(dir.copy(goal).sub(at),min(.5,j.hold*dt*dt)).add(v);at.z+=air*j.far*dt*dt
        v.copy(at);was.sub(v)
        for(let again=0;again<2;again++){
          at.sub(head).setLength(j.length).add(head)
          keepOff(at,j.far?row.shy:row.first||row.shy,row.size*(j.far?1:.4),seated)
          if(at.y<floor)at.y=floor
        }
        // Being held back is no swing of its own.
        was.add(at)
        push.copy(at).sub(j.home).multiplyScalar(.7);head.copy(at)
      }
    }
    // Hair and skirt are one sheet: strands take their neighbours along.
    for(const sheet of sheets)for(let k=0;k<sheet[0].joints.length;k++){
      for(const {joints} of sheet)joints[k].off.copy(joints[k].at).sub(joints[k].home)
      const n=sheet.length,ring=sheet[0].ring
      for(let i=0;i<n;i++){
        const a=sheet[ring?(i+n-1)%n:max(0,i-1)].joints[k],b=sheet[ring?(i+1)%n:min(n-1,i+1)].joints[k],j=sheet[i].joints[k]
        v.copy(a.off).add(b.off).multiplyScalar(.5).sub(j.off).multiplyScalar(min(.5,dt*14));j.at.add(v);j.was.add(v)
      }
    }
    last=dt
  }
  // Turn each joint just enough to look along its strand.
  function write(){
    for(const row of rows){
      let above=turned.get(row.body);head.copy(row.top);frame.set(0,0,0,1)
      for(const j of row.joints){
        dir.copy(j.at).sub(head).normalize();head.addScaledVector(dir,j.length)
        shape.multiplyQuaternions(frame,j.shape)
        q.setFromUnitVectors(v.copy(j.along).applyQuaternion(shape).normalize(),dir)
        frame.premultiply(q);j.now.multiplyQuaternions(q,shape)
        bones[j.i].quaternion.copy(above).invert().multiply(j.now);above=j.now
      }
    }
  }
  // settle: show at once how she would stand after a while, for a picture of her or
  // when nobody saw her for a time. That is 60 moments of work, so a still frame
  // (dt of nothing) only keeps what there is.
  // floor: the ground under her when she kneels, or her hair would sink into it.
  // seated: when she rides, the skirt is laid over her knees (drape in michiru.js)
  // and her arms are placed later (reach), so neither pushes anything here.
  return {rest,update(t,dt,{wind=0,gust=0,turn=null,seated=0,settle=false,floor=-9}){
    skeleton();drawn()
    const moving=dt>0&&dt<=.2,still=settle||!started||moving&&(t<seen||t-seen>.5)
    seen=t
    if(!started)for(const row of rows)for(const j of row.joints){j.at.copy(j.home);j.was.copy(j.home)}
    started=true
    if(still)for(let i=0;i<60;i++)step(STEP,wind,0,t,seated,i>56,floor)
    else if(moving){
      // She turns, and what hangs from her comes after.
      const by=turn===null?0:MathUtils.euclideanModulo(facing-turn+Math.PI,2*Math.PI)-Math.PI
      if(by&&abs(by)<.6){q.setFromAxisAngle(up,by*.5);for(const row of rows)for(const j of row.joints){j.at.applyQuaternion(q);j.was.applyQuaternion(q)}}
      // The roots ride along with her. Only towards the tips is there time to swing.
      for(const row of rows){
        dir.copy(row.top).sub(row.before)
        if(dir.lengthSq()<.04)for(const j of row.joints){v.copy(dir).multiplyScalar((1-j.far)**1.5);j.at.add(v);j.was.add(v)}
      }
      const n=max(1,min(6,ceil(dt/STEP-.2)));for(let i=0;i<n;i++)step(dt/n,wind,gust,t+dt*(i+1)/n,seated,false,floor)
    }
    if(turn!==null)facing=turn
    for(const row of rows)row.before.copy(row.top)
    write()
  }}
}
