// The great sea dragon. Head and legs come from Tripo,
// the long body is grown by tools/dragon.mjs. Written at rest it lies in one straight
// line along -z, the neck at 0, and dragon.js bends it along any path.
export const links=48,step=2.35,long=links*step
// How thick the body is s metres behind the neck.
export const girth=s=>{const k=Math.min(1,Math.max(0,s/long)),a=Math.min(1,k/.16);return (1.42+.34*a*a*(3-2*a))*(k<.36?1:1-.86*((k-.36)/.64)**1.25)}
export const head={scale:8.2,neck:[0,.40,-.33]}
export const legs=[{at:15.5,scale:5.0},{at:52,scale:4.5}],leg={hip:[0,.84,.03],elbow:[0,.575,-.19]}
export const whisker={links:6,long:1.55,from:[.115,.335,.385]}
export const names=['head',...Array.from({length:links+1},(_,i)=>'s'+i)]
for(let i=0;i<legs.length;i++)for(const q of ['L','R'])names.push('leg'+i+q,'shin'+i+q)
for(const q of ['L','R'])for(let i=0;i<whisker.links;i++)names.push('whisker'+q+i)
// Where each joint is at rest.
export const rest={head:[0,0,0]}
for(let i=0;i<=links;i++)rest['s'+i]=[0,0,-i*step]
const inHead=([x,y,z])=>[x*head.scale,(y-head.neck[1])*head.scale,(z-head.neck[2])*head.scale]
export {inHead}
legs.forEach(({at,scale},i)=>{for(const [q,s] of [['L',1],['R',-1]]){
  const hip=[s*girth(at)*.78,-.25,-at];rest['leg'+i+q]=hip
  rest['shin'+i+q]=[hip[0],hip[1]+(leg.elbow[1]-leg.hip[1])*scale,hip[2]+(leg.elbow[2]-leg.hip[2])*scale]
}})
for(const [q,s] of [['L',1],['R',-1]]){const p=inHead([s*whisker.from[0],whisker.from[1],whisker.from[2]]);for(let i=0;i<whisker.links;i++)rest['whisker'+q+i]=[p[0]+s*i*whisker.long,p[1],p[2]]}
