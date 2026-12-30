import * as T from 'three'

// A new land needs some seventy shader programs. Drawing it right away waits
// for them one by one and holds the page still for seconds. So ask for all of
// them at once, let the graphics card work, and draw when it is done.
// PATIENCE is for a browser that never says so. The first picture then waits
// for what is missing, as it always did.
const PATIENCE=20000,SLICE=40

const shadowSide={[T.FrontSide]:T.BackSide,[T.BackSide]:T.FrontSide,[T.DoubleSide]:T.DoubleSide}
// What three.js copies to a shadow material before it uses it.
const settings=m=>({side:m.shadowSide??shadowSide[m.side],alphaTest:m.alphaToCoverage?.5:m.alphaTest,map:m.map??null,alphaMap:m.alphaMap??null})
// The shadow pass draws with materials of its own, which compile() never sees.
// Lend every caster the one it will get and ask for those as well.
function askShadows(renderer,scene,camera,lent){
  // Shadows are drawn without the fog of the scene.
  const fog=scene.fog;scene.fog=null
  const home=new Map(),target=new T.WebGLRenderTarget(1,1),stand={}
  const plain=m=>{
    const s=settings(m)
    return stand[Object.values(s).map(v=>v?.isTexture?'map':v).join()]??=Object.assign(new T.MeshDepthMaterial(),s)
  }
  scene.traverse(o=>{
    if(!o.material)return
    const usual=o.material,own=o.customDepthMaterial
    home.set(o,usual)
    if(own)Object.assign(own,settings([usual].flat()[0]))
    o.material=!o.castShadow?null:own??(Array.isArray(usual)?usual.map(plain):plain(usual))
  })
  try{renderer.setRenderTarget(target);renderer.compile(scene,camera)}
  finally{
    for(const [o,m] of home)o.material=m
    scene.fog=fog
    renderer.setRenderTarget(null);target.dispose()
  }
  lent.push(...Object.values(stand))
}

export function preparation({renderer,scene,camera,ask}){
  const lent=[]
  let since=0,done=false,open=false,list
  function finish(){done=true;for(const m of lent)m.dispose();lent.length=0}
  // True once the land can be drawn without a long wait.
  function ready(hero){
    if(done)return true
    const now=performance.now()
    if(!since){
      since=now
      const back=renderer.getRenderTarget()
      ask(hero);askShadows(renderer,scene,camera,lent)
      renderer.setRenderTarget(back)
      return false
    }
    if(!renderer.info.programs.every(p=>p.isReady())){
      // A window in the background sends nothing by itself, and then the answer never comes.
      renderer.getContext().flush?.()
      return open=now-since>PATIENCE
    }
    // Each program is asked for its inputs before its first use. In between
    // drawing, every such question waits for all the drawing before it.
    list??=[...renderer.info.programs]
    while(list.length&&performance.now()-now<SLICE)list.pop().getUniforms()
    return open=!list.length
  }
  // The stand-ins keep their programs alive until the first picture has them.
  return {ready,drawn(){if(open&&!done)finish()},dispose:finish}
}
