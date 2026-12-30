// The follow camera. It hangs on a line behind a point just above her
// shoulders, always looks along that line and never turns by itself, so a move
// of the mouse is a move of the picture and nothing else.
const {sin,cos,min,max,abs,sqrt,exp,atan2}=Math
// Obstacles are listed with room for her body around them (see block in
// world.js). The lens needs less.
const skin=.4,body=.32,slim=.3,margin=.16
const soft=(v,a,b)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
export function orbit(){
  let boom=0,lift=0,tip=0
  // pivot: height of the point she turns around in the picture. full: the
  // wanted length of the line. side: metres to the right, 0 on foot. front: it stops
  // before whatever is solid, also when hardly any room is left there (see sight.js).
  return ({x,z,feet,pivot,yaw,pitch,full,side=0,ground,obstacles,dt,cut,roof=null,front=false})=>{
    const sx=sin(yaw),cz=cos(yaw),flat=cos(pitch),drop=sin(pitch),ox=x+cz*side,oz=z+sx*side
    let clear=full
    for(const o of obstacles){
      // Whoever goes see-through himself is no wall for the lens (story/rail/trunk-model.js).
      if(o.thin)continue
      // Right up against a trunk the lens stops inside it, where its far side
      // is not drawn, and never comes so close that she has to vanish.
      // Indoors the pillars are thick and closed, so there it comes closer instead.
      // A post passing the lens is calmer than a camera that jumps for it.
      const solid=o.r-body
      if(solid<slim||feet>o.top||o.clear&&feet>o.over)continue
      const u=o.x-ox,v=o.z-oz,along=cz*v-sx*u,across=u*cz+v*sx,r=solid+margin
      if(along<=0||along>full*flat+r||abs(across)>=r+.3)continue
      const half=sqrt(max(0,r*r-across*across)),a=front?max(.12,(along-half)/flat):max(1,roof?0:min(1.6,along/flat),(along-half)/flat),b=min(full,(along+half)/flat)
      if(pivot-drop*(drop>0?b:a)>o.top+.2)continue
      // Gradual on every side: it swings behind her as she turns, it never
      // appears there.
      clear=min(clear,full+(a-full)*soft(along/r,.1,.85)*soft(r+.3-abs(across),0,.45))
    }
    // Under a ceiling the line ends below it.
    let ceiling=Infinity
    if(roof&&drop<0)for(let i=1,was=roof(ox,oz)-pivot;i<=32;i++){
      const s=full*i/32,gap=roof(ox-sx*flat*s,oz+cz*flat*s)-pivot+drop*s
      if(gap<0){ceiling=max(.6,full*(i-1+max(0,was)/(max(0,was)-gap))/32);break}
      was=gap
    }
    clear=min(clear,ceiling)
    // Slide in along the line instead of sinking into a bank or the meadow, but
    // not so far that only her hat is left: from there on the lens rises.
    let last=0,room=pivot-ground(ox,oz)-skin
    for(let i=1;i<=8;i++){
      const s=clear*i/8,gap=pivot-drop*s-ground(ox-sx*flat*s,oz+cz*flat*s)-skin
      if(gap<0){clear=min(clear,max(2.5-.8*soft(pitch,0,.4),last+(s-last)*max(0,room)/(max(0,room)-gap)));break}
      last=s;room=gap
    }
    // How high the lens must be to see her chest over the ground between them.
    // Below the lip of a cliff that is very high, so go closer first.
    const chest=feet+.95,over=r=>{
      let y=-9
      for(let i=1;i<=6;i++){const s=r*flat*i/6;y=max(y,chest+(ground(ox-sx*s,oz+cz*s)+.12-chest)*6/i)}
      return y
    }
    for(let i=0;i<4&&clear>1.3&&over(clear)-pivot>clear*flat*1.15;i++)clear=max(1.2,clear*.8)
    // In at once, out slowly: walking past a row of trees must not pump.
    boom=cut||!dt?clear:boom+(clear-boom)*(1-exp(-dt*(clear<boom?15:3.2)))
    boom=min(boom,ceiling)
    const px=ox-sx*flat*boom,pz=oz+cz*flat*boom
    const line=pivot-drop*boom,floor=max(ground(px,pz)+skin*.7,over(boom)),need=max(0,floor-line)
    lift=cut||!dt?need:lift+(need-lift)*(1-exp(-dt*(need>lift?20:6)))
    const y=max(line+lift,ground(px,pz)+skin*.3)
    // High above her, her chest is the middle of the picture.
    const back=max(.1,flat*boom),high=soft(lift,0,.8)*(1-soft(pitch,-.05,.35)),head=atan2(pivot-y,back)+.2,see=head+(atan2(pivot-.8-y,back)+.08-head)*high
    // Lifted off its line the lens looks down as far as it takes to keep her in
    // the picture. On the line this is the pitch the player asked for.
    const wanted=max(0,pitch-see);tip=cut||!dt?wanted:tip+(wanted-tip)*(1-exp(-dt*7))
    return {x:px,y,z:pz,reach:boom,tilt:pitch-tip}
  }
}

// With her back to a wall the lens would hang in the wall. Then it comes out in front
// of it, and where hardly any room is left it looks from her eyes. rope: what the usual
// camera was given, at: what came of it, want: something covers her there, eye: how high
// her eyes are. Nothing comes back while the usual camera will do.
export function comeOut(){
  const before=orbit(),ease=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt),mix=(a,b,t)=>a+(b-a)*t
  let close=0,inside=0,narrow=false
  return ({rope,at,want,eye,x,z,dt,still=false,stop=false})=>{
    if(stop)close=inside=0
    if(!want&&close<.002||stop&&!want){close=inside=0;narrow=false;return null}
    const start=close<.002;if(start)narrow=false
    const near=before({...rope,front:true,cut:rope.cut||start});narrow=near.reach<(narrow?1.2:.95)
    const now=still||dt===0
    close=now?+want:ease(close,+want,want?13:5,dt);inside=now?+narrow:ease(inside,+narrow,narrow?13:7,dt)
    const to={x:mix(near.x,x,inside),y:mix(near.y,eye,inside),z:mix(near.z,z,inside),tilt:mix(near.tilt,rope.pitch,inside)}
    const p={};for(const k in to)p[k]=mix(at[k],to[k],close)
    // So near she would be nothing but a hat before the lens. From high above she is seen.
    p.hidden=Math.hypot(p.x-x,p.y-eye,p.z-z)<.9
    return p
  }
}
