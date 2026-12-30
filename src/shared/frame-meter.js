// Pass the unclamped requestAnimationFrame timestamp to begin(). Intervals
// measure callback pacing, not guaranteed display presentation. Wall time
// includes any JS/driver stalls. GPU time covers commands after simulationDone.
// Call reset() across pauses and background transitions to omit idle time.
export function frameMeter(renderer){
  const canvas=renderer.domElement
  const stats={}
  const intervals=new Float64Array(256)
  let previous,count,total,slow,cpu,simulation,started,split,interval
  let gl,ext,query,active,pending,frames,lost=false,disposed=false

  function clearWindow(){
    count=total=slow=cpu=simulation=0
  }
  function reset(){
    clearWindow()
    previous=null
    started=split=null
    Object.assign(stats,{fps:0,median:0,p95:0,cpu:0,gpu:null,simulation:0,
      calls:0,triangles:0,slow:0,geometries:0,textures:0})
    // Never carry an outstanding timing sample across windows of play.
    if(query&&!lost){
      if(active)gl.endQuery(ext.TIME_ELAPSED_EXT)
      gl.deleteQuery(query)
    }
    active=pending=false
    query=null
    frames=0
  }
  function restore(){
    lost=false
    gl=renderer.getContext?.()
    ext=gl?.getExtension?.('EXT_disjoint_timer_query_webgl2')
    reset()
  }
  function lose(){
    lost=true
    ext=null
    reset()
  }
  function dispose(){
    disposed=true
    canvas?.removeEventListener('webglcontextlost',lose)
    canvas?.removeEventListener('webglcontextrestored',restore)
    reset()
  }
  canvas?.addEventListener('webglcontextlost',lose)
  canvas?.addEventListener('webglcontextrestored',restore)
  restore()

  // A single reusable query, sampled every eighth frame. If the result is
  // late, skip the next sample instead of waiting or growing a query queue.
  function sampleGPU(){
    if(pending){
      if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return
      const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT)
      stats.gpu=disjoint?null:gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6
      pending=false
    }
    if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return
    query??=gl.createQuery()
    if(!query)return
    gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
    active=true
  }
  function begin(ms){
    if(disposed||lost)return
    interval=previous===null?0:ms-previous
    previous=ms
    started=performance.now()
    split=null
  }
  function simulationDone(){
    if(started===null||split!==null)return
    split=performance.now()
    if(ext&&++frames%8===0)sampleGPU()
  }
  function end(){
    if(started===null)return
    if(active){
      gl.endQuery(ext.TIME_ELAPSED_EXT)
      active=false
      pending=true
    }
    const elapsed=performance.now()-started
    const sim=split===null?0:split-started
    started=null
    const {render,memory}=renderer.info
    stats.calls=render.calls
    stats.triangles=render.triangles
    stats.geometries=memory.geometries
    stats.textures=memory.textures
    if(interval<=0)return elapsed
    cpu+=elapsed
    simulation+=sim
    total+=interval
    if(interval>20)slow++
    intervals[count++]=interval
    if(total<500&&count<intervals.length)return elapsed
    const sorted=intervals.subarray(0,count).sort()
    stats.fps=count*1000/total
    stats.median=(sorted[(count-1)>>1]+sorted[count>>1])/2
    stats.p95=sorted[Math.ceil(.95*count)-1]
    stats.cpu=cpu/count
    stats.simulation=simulation/count
    stats.slow=slow
    clearWindow()
    return elapsed
  }
  return {begin,simulationDone,end,reset,dispose,stats}
}
