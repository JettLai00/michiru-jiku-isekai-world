// Plays the building films: a whole land, one creature, and one spell. The same code
// runs live in the explorer and for the films of the guide.
import {assemble} from './build-up.js'
import {notes,board,skeleton,glide} from './notes.js'
import {aster,stag,sun} from './plan-aster.js'
import {showSun} from './show-sun.js'
// Where the stag stands on the path at Lake Aster.
const Z=56.5
export const plans={aster,stag,sun}
const soft=(a,b,t)=>{const p=Math.min(1,Math.max(0,(t-a)/(b-a)));return p*p*(3-2*p)}

// open: opens a land with everything taken away. put: places a creature.
export function show(name,{open,put,ground,lines}){
  if(name==='sun')return showSun({open,ground,lines})
  const plan=plans[name],small=name==='stag'
  const {world,film}=open('aster',small?null:plan),grid=small?board(16,32):board()
  const y0=small?ground(0,Z)+.02:0;grid.position.set(0,y0,small?Z:0);world.scene.add(grid)
  let beast,made,bones,pose,way=0,last=0
  if(small){
    pose={};beast=put('stag',0,Z,0,pose)
    const s=plan.steps.filter(s=>s.kinds),paint=plan.steps.find(s=>s.name.startsWith('Colours'))
    made=assemble(beast.root,{parts:s.map(s=>s.kinds),from:s[0].from,to:s.at(-1).to,paint:[paint.from,paint.to-.4],ink:paint.to-.5})
    bones=skeleton(beast.root);world.scene.add(bones.group)
    plan.steps.forEach(s=>s.home??=s.at)
  }
  return {plan,film,seconds:plan.seconds,at(t,camera){
    const dt=Math.max(0,Math.min(.1,t-last));last=t
    if(!small){
      film.at(t);grid.material.uniforms.show.value=1-soft(4.2,6.6,t)
      const [cam,look]=glide(plan.camera,t);cam[1]=Math.max(cam[1],ground(cam[0],cam[2])+1.6)
      world.view={cam:[...cam],look:[...look],fov:50}
      return
    }
    // The land around it comes at the end, all at once.
    film.at(soft(13.9,16.2,t)*film.seconds);grid.material.uniforms.show.value=1-soft(13.9,14.8,t)
    made.at(t);bones.update(soft(.6,2.2,t),1-.55*soft(2.6,3.4,t)-.45*soft(12.6,13.8,t))
    const walk=soft(15.7,16.1,t)*(1-soft(17.2,17.5,t)),wind=t<18.4?soft(17.5,18.3,t):0,strike=t>=18.4&&t<19.5?(t-18.4)/1.1:0
    Object.assign(pose,{move:.5*walk,wind,strike,alert:soft(17.2,17.6,t)*(1-soft(19.5,20,t))})
    way+=dt*(1.7*walk+(strike?2.2*Math.sin(Math.PI*strike):0))
    const root=beast.root;root.position.set(0,ground(0,Z+way),Z+way)
    for(const s of plan.steps)s.at=[s.home[0],s.home[1]+root.position.y,s.home[2]+root.position.z]
    // Once around it: from the front to the side where the ribs are open, and back.
    const a=.75-2.05*soft(1,12.4,t)+2.75*soft(13.2,17.2,t),r=6.1-.7*soft(10.6,12.4,t)*(1-soft(13.2,15,t)),y=root.position.y,px=Math.sin(a)*r,pz=Z+way+Math.cos(a)*r
    world.view={cam:[px,Math.max(y+1.8,ground(px,pz)+.7),pz],look:[0,y+1.45,Z+way],fov:40}
  },
  words(g,W,H,camera,t){notes(g,W,H,camera,plan,t,lines)},
  end(){film.at(film.seconds);world.view=null;grid.removeFromParent();bones?.group.removeFromParent()}}
}
