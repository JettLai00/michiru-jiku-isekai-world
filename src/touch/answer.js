// How a thing answers a hand. Every keepsake keeps the moment it was last touched,
// and gets its age in seconds. Long ago (NEVER) all of these are at rest, so
// nothing has to be reset.
export const NEVER=1e6
const {sin,exp}=Math,soft=k=>k<=0?0:k>=1?1:k*k*(3-2*k)
// Struck: swings to and fro and comes to rest. speed: how fast, hold: how long.
export const ring=(age,speed=6,hold=1.1)=>age<=0||age>hold*7?0:sin(age*speed)*exp(-age/hold)*(1-soft(age/hold/7))
// Rises, stays, and goes back.
export const swell=(age,up=.35,stay=.5,down=1.4)=>age<=0||age>=up+stay+down?0:soft(age/up)*(1-soft((age-up-stay)/down))
// Goes from 0 to 1 once: quick away, slow to arrive. It ends at 1, so it is for
// whole turns, which look the same at both ends.
export const turn=(age,time=2)=>{if(age<=0)return 0;if(age>=time)return 1;const k=1-age/time;return 1-k*k*k*(1+2*(1-k))}
// The age of the last touch of keepsake i.
export const since=(touched,i,t)=>touched?.[i]===undefined?NEVER:t-touched[i]
