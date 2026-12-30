// A path from points the same distance apart (two metres of his body), without corners.
export function line(points,gap=2){
  const last=points.length-1,at=(i,k)=>i<0?points[0][k]*(1-i)+points[1][k]*i:i>last?points[last][k]*(1+i-last)-points[last-1][k]*(i-last):points[i][k]
  const mix=(k,i,t)=>{const a=at(i-1,k),b=at(i,k),c=at(i+1,k),d=at(i+2,k);return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)}
  return (s,p,up)=>{const q=s/gap,i=Math.floor(q),t=q-i;p.set(mix(0,i,t),mix(1,i,t),mix(2,i,t));up?.set(0,1,0)}
}
