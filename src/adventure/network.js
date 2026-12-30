// Undirected edges in atlas order. The third column is the conveyance and
// the last two are outbound trail indices for the two directions.
export const connections=[
  [3,2,'sky'],[3,1,'sky'],[1,0,'sky'],[1,12,'sky'],[12,4,'sea'],[12,0,'walk',4,3],
  [4,5,'sea'],[5,0,'rail'],[0,2,'walk',1,0],[2,8,'walk',4,3],[0,8,'walk',4,0],
  [8,7,'sky'],[7,6,'walk',2,3],[8,6,'walk',2,1],[0,10,'walk',2,0],[10,6,'walk',2,4],
  [6,9,'sky'],[5,10,'rail'],[10,9,'walk',4,0],[2,11,'sky'],[11,7,'sky'],[11,8,'sky'],
  [5,13,'rail'],[13,9,'sky'],[10,13,'walk',3,0],[3,4,'sea']
]

// The lands are visited scene by scene for now. The High Road that joins them
// on foot is finished and tested. Set this to true to open it again.
export const openRoad=false
// The next land that still has places to find. When all are finished, the one
// after this.
export const nextLand=(id,found=[])=>{
  for(let i=1;i<layout.length;i++){const to=(id+i)%layout.length;if(!(found[to]>=5))return to}
  return (id+1)%layout.length
}

export const labels=['Lake Aster','Sunreach','The Veil','Skysea','Blue Deep','Cobalt Line','Crown Vale','Starwatch','Hollow Castle','Dragonfall','Lanternwick','Aurorafall','Hanamori','Starleaf']
export const layout=[
  [39,46,174],
  [15,39,112],
  [37,15,118],
  [14,12,90],
  [16,87,34],
  [38,82,98],
  [86,57,112],
  [86,13,104],
  [63,36,143],
  [87,86,90],
  [63,64,141],
  [62,11,98],
  [14,63,121],
  [63,87,96],
]
// One continuous terrain in metres. Keep the illustrated atlas's aspect
// ratio and sample its quadratic curves at roughly one metre intervals.
export const width=784,depth=584
export const gates=layout.map(([u,v,r],id)=>({id,x:(u-50)*width/100,z:(v-50)*depth/100,r:r*.8}))
export const exitGate={x:0,z:78}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const tracks=connections.map(([a,b,mode])=>{
  const p=gates[a],q=gates[b],n=Math.ceil(distance(p,q)*1.05)
  const dx=q.x-p.x,dz=q.z-p.z
  const points=Array.from({length:n+1},(_,i)=>{
    const t=i/n,k=.3*t*(1-t)
    return {x:p.x+t*dx-k*dz,z:p.z+t*dz+k*dx}
  })
  return {a,b,mode,points}
})
export const neighbours=id=>tracks.filter(t=>t.a===id||t.b===id).map(t=>t.a===id?t.b:t.a)
export const defaultTo=id=>id===0?8:id===8?0:neighbours(id)[0]

// Route from either end of the closest stretch, including when the
// traveller has doubled back or rejoined the road from the hills.
export function bearings(to){
  const cost=gates.map(()=>Infinity),next=[],left=new Set(gates.map(g=>g.id))
  cost[to]=0
  while(left.size){
    let end
    for(const id of left)if(end===undefined||cost[id]<cost[end])end=id
    left.delete(end)
    for(const t of tracks){
      if(t.a!==end&&t.b!==end)continue
      const i=t.a===end?t.b:t.a,value=cost[end]+t.points.length-1
      if(value>=cost[i])continue
      cost[i]=value
      next[i]={end,points:i===t.a?t.points:[...t.points].reverse()}
    }
  }
  function from(id){
    const path=[gates[id]]
    while(id!==to){
      const step=next[id]
      path.push(...step.points.slice(1));id=step.end
    }
    return path
  }
  function join(hero){
    let closest=Infinity,edge,index
    for(const t of tracks)for(let j=0;j<t.points.length;j++){
      const p=t.points[j],d=(p.x-hero.x)**2+(p.z-hero.z)**2
      if(d<closest){closest=d;edge=t;index=j}
    }
    const {a,b,points}=edge
    if(cost[a]+index<cost[b]+points.length-1-index)
      return [...points.slice(1,index+1).reverse(),...from(a)]
    return [...points.slice(index,-1),...from(b)]
  }
  return {to,from,join}
}
export function departure(id,to){
  const points=bearings(to).from(id),p=points[9],q=points[19]
  return {...p,yaw:Math.atan2(q.x-p.x,p.z-q.z),pitch:-.09,to}
}
export function validCamp(p,ground){
  return p&&Number.isInteger(p.to)&&!!gates[p.to]&&
    [p.x,p.z,p.yaw,p.pitch].every(Number.isFinite)&&Math.abs(p.pitch)<=1.32&&
    Math.abs(p.x)<width/2&&Math.abs(p.z)<depth/2&&ground(p.x,p.z)>.18
}
