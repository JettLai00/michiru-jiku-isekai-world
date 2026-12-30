import {trainDistance} from './scenery/sealine.js'
// Audio can only start inside a tap, a click or a key press. The original
// edition can run without the diary's optional instrumental score.
export function soundscape(){
  let ctx,bus,buffer,wind,score,level=1,makeScore,sleep,enabled=false,last=-10,area=-1,axle=0,whistle=-1,pop=0
  function noise(hz,gain,duration){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),v=ctx.createGain()
    src.buffer=buffer;src.loop=true;filter.frequency.value=hz
    src.connect(filter).connect(v).connect(bus)
    if(duration){
      v.gain.setValueAtTime(gain,ctx.currentTime)
      v.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration)
    }else v.gain.value=gain
    const offset=Math.random()*3
    if(duration)src.start(ctx.currentTime,offset,duration)
    else src.start(ctx.currentTime,offset)
    return filter
  }
  function note(pitch,when,length,gain){
    const v=ctx.createGain(),o=ctx.createOscillator(),t=ctx.currentTime+when
    o.frequency.value=pitch
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(gain,t+.06)
    v.gain.exponentialRampToValueAtTime(.00001,t+length)
    o.connect(v).connect(bus);o.start(t);o.stop(t+length)
  }
  function turn(on){
    if(on===enabled)return
    if(!ctx){
      ctx=new AudioContext()
      bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination)
      buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
      const a=buffer.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1
      wind=noise(410,.2)
      score=makeScore?.(ctx,bus);score?.level(level)
      const o=ctx.createOscillator(),g=ctx.createGain()
      o.frequency.value=.127;g.gain.value=153;o.connect(g).connect(wind.frequency);o.start()
    }
    enabled=on
    clearTimeout(sleep)
    if(enabled)ctx.resume()
    else sleep=setTimeout(()=>{score?.rest?.();ctx.suspend()},460)
    bus.gain.setTargetAtTime(enabled?.7:0,ctx.currentTime,.09)
  }
  function chime(){
    if(enabled)[392,587.33,739.99,880].forEach((f,i)=>note(f,i*.23,3,.054))
  }
  function spell(i){
    if(!enabled)return
    const base=[493.88,349.23,220][i]
    noise([1900,700,365][i],.17,.43+i*.25)
    for(let j=0;j<4+i*2;j++)note(base*2**([0,7,12,16,19,24,28,31][j]/12),j*.052,.51+i*.42,.065/(1+.25*j))
    if(i===2){note(55,.64,1.61,.16);note(82.4,.73,1.4,.09)}
  }
  // Every stroke of an attack is one step up, the last one rings.
  function stroke(n){
    if(!enabled)return
    const f=[587.33,698.46,783.99,1046.5,880][n]
    noise([3200,2600,3600,4600,2200][n],.075,.13+n*.03);note(f,0,.34,.03);note(f*1.5,.03,n>2?.9:.3,n>2?.034:.014)
    if(n>2){note(f*2,.06,1.1,.018);note(f/4,.02,.5,.06)}
  }
  function hit(kind){
    if(!enabled)return
    noise(kind==='sun'?320:900,kind==='star'?.13:.24,.12);note(kind==='star'?180:kind==='moon'?130:82,0,.16,.075)
  }
  function react(kind){
    if(!enabled)return
    const notes={stardust:[1174.66,1567.98,2093],eclipse:[110,164.81,659.25,987.77],nova:[261.63,523.25,783.99,1318.5]}[kind]
    noise(kind==='eclipse'?500:2600,.16,.4);notes.forEach((f,i)=>note(f,i*.045,1.1,f<200?.1:.034))
  }
  // Somebody has their colour back.
  function free(big){
    if(!enabled)return
    ;(big?[392,493.88,587.33,783.99,987.77,1174.66]:[587.33,739.99,987.77]).forEach((f,i)=>note(f,i*.075,big?2.4:1.3,.045))
  }
  // Her ward is struck, in the copy without recordings.
  function blow(big){if(enabled){noise(big?420:760,big?.5:.34,big?.34:.16);note(big?92:140,0,big?.4:.2,.13);note(big?1240:1660,.01,.22,.022)}}
  function notice(){if(enabled){note(415.3,0,.13,.05);note(392,.1,.3,.05)}}
  function dodge(){if(enabled)noise(2400,.11,.24)}
  // A star is tied on: one step of a rising scale, with its echo.
  function star(i){
    if(!enabled)return
    const f=[392,440,523.25,587.33,783.99][i]
    note(f,0,2.6,.085);note(f*2,.03,1.7,.03);note(f*1.5,.16,2.2,.028);note(f*3,.3,1.4,.012)
    if(i===4)[392,523.25,659.25,783.99,1046.5].forEach((p,j)=>note(p,.5+j*.16,4.2,.05))
  }
  function unravel(){
    if(!enabled)return
    [523.25,440,349.23].forEach((f,i)=>note(f,i*.13,.9,.04));noise(900,.03,.5)
  }
  function chirp(){
    if(!enabled)return
    for(const k of [1,2,3]){
      const voice=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime
      voice.frequency.setValueAtTime(561*k,t)
      voice.frequency.exponentialRampToValueAtTime(868*k,t+.104)
      voice.frequency.exponentialRampToValueAtTime(533*k,t+.36)
      amp.gain.setValueAtTime(0,t)
      amp.gain.linearRampToValueAtTime(.056/(k*k),t+.069)
      amp.gain.exponentialRampToValueAtTime(.0001,t+.42)
      voice.connect(amp).connect(bus);voice.start();voice.stop(t+.43)
    }
  }
  function thunder(strength=1){
    if(!enabled||area!==8)return
    const level=Math.min(1,Math.max(.1,strength))
    // Delayed low reflections across the canyon after the initial crack.
    for(const [delay,freq,volume,tail] of [[.23,1850,.22,.32],[.29,310,.77,1.4],[.41,117,1.8,4.6],[.88,89,1.2,3.7],[1.43,130,.8,2.8]]){
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain(),t=ctx.currentTime+delay
      s.buffer=buffer;s.loop=true
      f.frequency.value=freq
      v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(level*volume,t+.036)
      v.gain.exponentialRampToValueAtTime(.0001,t+tail)
      s.connect(f).connect(v).connect(bus);s.start(t,delay);s.stop(t+tail)
    }
    note(41,.33,3.7,.084*level)
  }
  function roar(){
    if(!enabled)return
    const t=ctx.currentTime
    for(const [frequency,gain] of [[48,.068],[74,.032],[112,.023],[146,.016]]){
      const o=ctx.createOscillator(),g=ctx.createGain()
      o.type='triangle'
      o.frequency.setValueAtTime(frequency*.59,t)
      o.frequency.exponentialRampToValueAtTime(frequency*1.23,t+1.94)
      o.frequency.exponentialRampToValueAtTime(frequency*.74,t+4.91)
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+1.8)
      g.gain.exponentialRampToValueAtTime(.0001,t+5.4)
      o.connect(g).connect(bus);o.start(t);o.stop(t+5.5)
    }
    for(const [pitch,gain] of [[215,1.14],[827,.128],[3800,.039]]){
      const s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter()
      s.buffer=buffer;s.loop=true
      f.frequency.setValueAtTime(pitch*.66,t)
      f.frequency.exponentialRampToValueAtTime(pitch*1.67,t+2.92)
      f.frequency.exponentialRampToValueAtTime(pitch*.36,t+5.5)
      g.gain.setValueAtTime(0,t+1.05)
      g.gain.linearRampToValueAtTime(gain,t+2.1)
      g.gain.exponentialRampToValueAtTime(.00001,t+6.39)
      s.connect(f).connect(g).connect(bus);s.start(t+1.05);s.stop(t+6.4)
    }
  }
  // Recorded pieces, like Vesper's voice. They are fetched ahead of time and
  // go through the same volume as everything else. play() gives back a way to stop.
  const takes=new Map()
  function fetchTake(path){
    if(!path)return Promise.reject(Error('No sound'))
    if(!takes.has(path)){const p=fetch(path).then(r=>{if(!r.ok)throw Error('No sound');return r.arrayBuffer()});takes.set(path,p);p.catch(()=>takes.delete(path))}
    return takes.get(path)
  }
  const prepare=paths=>{for(const p of paths)if(p)fetchTake(p).catch(()=>{})}
  function play(path,{gain=1,rate=1,from=0,fail}={}){
    if(!enabled||!path)return null
    let source=null,over=false
    fetchTake(path).then(async data=>{
      const sound=data instanceof AudioBuffer?data:await ctx.decodeAudioData(data.slice(0));takes.set(path,Promise.resolve(sound))
      if(over||!enabled)return
      const v=ctx.createGain();v.gain.value=gain;source=ctx.createBufferSource();source.buffer=sound;source.playbackRate.value=rate;source.connect(v).connect(bus)
      // Begun in the middle, it comes in softly: a hard edge would click.
      if(from>0){v.gain.setValueAtTime(0,ctx.currentTime);v.gain.linearRampToValueAtTime(gain,ctx.currentTime+.08)}
      source.start(0,Math.min(from,sound.duration))
      source.fade=(s=.12)=>{v.gain.setTargetAtTime(0,ctx.currentTime,s);source.stop(ctx.currentTime+6*s)}
    }).catch(()=>{if(!over&&enabled)fail?.()})
    return s=>{over=true;source?.fade(s)}
  }
  // Two slowly bending harmonics. The response comes from farther away.
  function call(pitch,delay,volume){
    for(const k of [1,2]){
      const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
      o.frequency.setValueAtTime(pitch*k,t)
      o.frequency.exponentialRampToValueAtTime(pitch*k*1.19,t+1.76)
      o.frequency.exponentialRampToValueAtTime(pitch*k*.985,t+4.25)
      g.gain.setValueAtTime(0,t)
      g.gain.linearRampToValueAtTime(volume/(k*k),t+1.32)
      g.gain.exponentialRampToValueAtTime(.00001,t+4.25)
      o.connect(g).connect(bus);o.start(t);o.stop(t+4.25)
    }
  }
  // The whistle of the engine.
  function toot(gain=1){
    if(!enabled||!ctx)return
    for(const f of [392,493.88,587.33]){
      const o=ctx.createOscillator(),v=ctx.createGain(),now=ctx.currentTime
      o.frequency.setValueAtTime(f*.944,now)
      o.frequency.exponentialRampToValueAtTime(f,now+.12)
      o.frequency.exponentialRampToValueAtTime(f*.958,now+1.75)
      v.gain.setValueAtTime(0,now)
      v.gain.linearRampToValueAtTime(.057*gain,now+.206)
      v.gain.linearRampToValueAtTime(.034*gain,now+1.16)
      v.gain.exponentialRampToValueAtTime(.00001,now+2.12)
      o.connect(v).connect(bus);o.start(now);o.stop(now+2.13)
    }
  }
  // on: she stands on the train itself, and the whistle there means a low beam.
  function rail(elapsed,ride,on=false){
    const dist=trainDistance(elapsed),phase=Math.floor(dist/2.72)
    const gain=on?.62:ride?.deck ? .83 : ride ? .63 : .34*Math.exp(-Math.min(dist%3487,3487-dist%3487)/190)
    if(phase!==axle){
      noise(510,.28*gain,.207);noise(1750,.058*gain,.069)
      if(phase%4===0){note(92,0,.162,.016*gain);note(145,.097,.183,.012*gain)}
      axle=phase
    }
    const signal=Math.floor((elapsed-2)/41)
    if(signal!==whistle){
      whistle=signal
      if(on)return
      toot(gain)
    }
  }
  function tick(t,region,elapsed,hero,fight){
    if(!enabled)return
    if(area!==region){
      area=region
      whistle=-1
      wind.frequency.setTargetAtTime(area===4?175:area===3?520:area===8?1170:area===9?222:410,ctx.currentTime,.56)
      last=t-6
    }
    score?.tick(area,fight)
    if(area===5)rail(elapsed,hero.ride,!!hero.leaps)
    if((area===7||area===9)&&t>pop){
      const d=hero.ride?hero.ride.deck?2:5:Math.hypot(hero.x-3.36,hero.z-61.69)
      if(d<31||area===9){
        const gain=area===9?.36:1/(1+d*.23)
        noise(1350,.086*gain,.286)
        noise(1920+Math.random()*2770,(.021+.095*Math.random()**3)*gain,.043)
      }
      pop=t+.065+Math.random()*.228
    }
    if(t-last<6)return
    last=t
    if(area===8){
      if(score)return
      call(46.25,0,.069);call(47,.5,.045)
      if(Math.floor(t/6)%3===0)for(const n of [123.47,185.2,252.2,343])note(n,1.1,5.5,.019)
      return
    }
    if(area===9){
      if(score&&Math.floor(t/6)%4)return
      const f=hero.ride?.deck?49:73.42
      call(f,.12,.095);call(f*1.49,.42,.056);call(f*2.04,1.26,.024)
      return
    }
    if(area===10&&!score){
      const step=Math.floor(t/6)%4
      for(const [i,f] of [[293.66,369.99,440,587.33],[392,493.88,587.33,659.25],[330,440,554.36,659.25],[293.66,440,554.36,587.33]][step].entries()){
        note(f,i*.42,2.87,.039);note(f*.5,i*.42+.012,1.2,.017)
      }
      return
    }
    if(area===6&&Math.floor(t/6)%3===0){
      call(63,0,.073);call(94.5,.28,.047);call(128,1.3,.018)
      return
    }
    if((area===3||area===4)&&Math.floor(t/6)%3===0){
      const f=area===4?98:146.83
      call(f,0,.058);call(f*1.5,2.4,.025)
      return
    }
    if(score)return
    const notes=[196,293.66,220,246.94,329.63,293.66,220,196]
    const f=notes[Math.floor(t/6)%8]*(area===4?.5:1)
    note(f,0,6,.033);note(f*2,.65,5,.013);note(f*1.5,1.1,4,.022)
  }
  function music(create,volume){
    makeScore=create
    level=volume
    score?.level(level)
  }
  return {toot,star,stroke,hit,blow,react,free,notice,dodge,unravel,spell,turn,on:()=>enabled,music,playMusic(index){if(enabled)score?.tick(index)},hush(on){score?.hush?.(on)},tune:()=>score?.playing?.(),chime,chirp,tick,thunder,roar,prepare,play,suspend(){if(enabled){score?.rest?.();ctx.suspend()}},resume(){if(enabled)ctx.resume().catch(()=>{})}}
}
