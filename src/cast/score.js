// Original pieces for the diary. Scale degrees 1–9 and A–D go up from
// middle register, a dash sustains a note and a dot leaves space.
// Each line is eight bars. The return changes the voicing and counterpoint.
const major=[0,2,4,5,7,9,11], minor=[0,2,3,5,7,8,10], dorian=[0,2,3,5,7,9,10]
const lydian=[0,2,4,6,7,9,11], harmonic=[0,2,3,5,7,8,11], phrygian=[0,1,3,5,7,8,10]
export const music=[
  ['Blue Rooftops',62,major,74,'reed','16451251',
    '3--5.6-5 2---..12 3-2-1--3 2---.567 8--5-3.2 6---.5-3 2--345-2 1----...'],
  ['Letters on the Wind',60,lydian,68,'strings','12561421',
    '5---6-78 9---8--5 2-4-5--- 3--2.356 8---9-A- B--A.986 4-5-6-4- 3---..2-'],
  ['Names in the Roots',57,dorian,56,'glass','14371651',
    '.5-3.2-- 4--65-.. 3--.2-1- 7---..54 5-.823-- 6----4-3 2-..3-7- 1------.'],
  ['A Sea Without Shores',65,major,64,'flute','41564251',
    '6---.589 A---.85- 9--8.6-5 3------. 4-6-8--9 A---..96 5-3-2--- 1---.356'],
  ['Under the Rain',55,dorian,48,'tide','16741471',
    '3---5--. 6-----.. .7--5--2 4---..3- 1--.3-2- 4----.56 7---2--- 1------.'],
  ['In the Window Seat',62,major,86,'reed','13561451',
    '.3-5.8-5 7-5-3-.2 2-3-5-7- 6---..35 6-.486-4 3-5-8-3- 2-3-2-.7 1---.123'],
  ['Footfalls of Giants',58,major,60,'horn','14654151',
    '1---5--- 6--5.4-- 3--1.3-5 2-----.. 4-6-8--6 5---3-1- 2--3.5-7 8-------'],
  ['First Watch',60,major,57,'felt','64152351',
    '8--.5--3 6--.8-.- 5---3-2- 2----... 4---6--9 7--5-3.. 2--.5-7- 8----...'],
  ['The Last Bell',59,phrygian,45,'tide','12641251',
    '1------. 2----.1- 6----5-. 4----3-2 1----... 2-3-4--- 5----2-- 1-------'],
  ['Breath of Porcelain',57,harmonic,54,'horn','16453151',
    '5--.3-1- 6-----.. 4---6-8- 7---.5-- 3--5-8-9 A---8-5- 7--.5--7 8------.'],
  ['One More Dance',62,major,93,'felt','14516351',
    '3-53.2 4-64.3 2-57.9 8--53- 6-83.6 5-73.5 2-327- 1---..'],
  ['When the Ice Sings',61,lydian,52,'glass','12531621',
    '8--.9--- A---..B- 9---5--4 3------. 5---8-9- A--.6--- 4-5-2--4 3----...'],
  ['A Petal in My Tea',62,[0,1,3,5,7,8,10],64,'silk','14561451',
    '5-.4.2-1 4---.5-6 5--.8-9- 8----.65 1--2.4-5 6-8-9--8 5-.42--- 1-----..'],
  ['The Borrowed Page',59,minor,70,'glass','13467151',
    '3-.58- 7--.53 4-6-8- 6--4-. 7-29-- 8-5-3- 2--537 8----.']
]
const voices={
  reed:[.071,.21,.13,.035],flute:[.2,.08,.034,.003],strings:[.31,.3,.15,.09,.06,.046],
  glass:[.021,.24,.01,.083,0,.034],felt:[.018,.35,.12,.054,.015],tide:[.44,.15,.015,.033],
  horn:[.28,.34,.26,.134,.046],silk:[.013,.51,.29,.143,.081,.033]
}
const accompaniment={
  tide:'0...2..1',horn:'0..2.1..',glass:'.2.1..3.',reed:'0.21.32.',flute:'02.1.23.',
  silk:'0.2..1.2',strings:'0.1.2.31',felt:'0.21..3.'
}
export function createScore(ctx,destination){
  const gain=ctx.createGain(),filter=ctx.createBiquadFilter()
  filter.frequency.value=4000
  gain.connect(filter).connect(destination)
  // Small damped echo, shared by the entire ensemble.
  const delay=ctx.createDelay(),air=ctx.createBiquadFilter(),feedback=ctx.createGain()
  delay.delayTime.value=.394;air.frequency.value=1750;feedback.gain.value=.22
  filter.connect(delay).connect(air).connect(feedback);feedback.connect(delay);feedback.connect(destination)
  const waves={}
  for(const [name,[, ...partials]] of Object.entries(voices)){
    waves[name]=ctx.createPeriodicWave(new Float32Array(partials.length+2),Float32Array.from([0,1,...partials]))
  }
  let area=-1,group,volume=1,n=0,time=0,step,tonic,scale,part,bars,harmony,beats
  function level(value){
    volume=value
    gain.gain.setTargetAtTime(value,ctx.currentTime,.09)
  }
  function enter(index,now){
    if(group){
      const old=group
      old.gain.setTargetAtTime(0,now,.165)
      setTimeout(()=>old.disconnect(),1800)
    }
    area=index
    group=ctx.createGain()
    group.gain.value=0
    group.gain.setTargetAtTime(1,now,.39)
    group.connect(gain)
    const [,root,mode,tempo,voice,chords,phrase]=music[area]
    tonic=root;scale=mode;part=voice;harmony=chords
    bars=phrase.split(' ');beats=bars[0].length
    step=30/tempo;n=0;time=now+.06
  }
  function sound(voice,degree,offset,duration,volume,late=0){
    const i=degree-1,midi=tonic+offset+scale[(i+70)%7]+12*Math.floor(i/7)
    const osc=ctx.createOscillator(),amp=ctx.createGain(),start=time+late
    osc.frequency.value=440*Math.pow(2,(midi-69)/12)
    osc.setPeriodicWave(waves[voice])
    const attack=Math.min(voices[voice][0],.44*duration)
    const pluck=attack<.05
    amp.gain.setValueAtTime(0,start)
    amp.gain.linearRampToValueAtTime(volume,start+attack)
    amp.gain.exponentialRampToValueAtTime(volume*(pluck?.22:.67),start+duration)
    const end=start+duration+(pluck?.95:.57)
    amp.gain.exponentialRampToValueAtTime(.00004,end)
    osc.connect(amp).connect(group)
    osc.start(start);osc.stop(end+.01)
  }
  function play(){
    const bar=Math.floor(n/beats)%8,b=n%beats,repeat=Math.floor(n/(beats*8))%2
    const line=bars[bar],root=Number(harmony[bar]),lead=parseInt(line[b],16)
    if(!b){
      sound('strings',root,-24,step*(beats-.6),.054)
      sound('tide',root+4,-24,step*(beats-1),.027,.065)
    }
    const arp=beats===6?'0.21.2':accompaniment[part],ch=arp[b]
    if(ch!=='.'&&(bar!==7||b<4)){
      let pick=[0,2,4,7][Number(ch)]
      if(repeat&&b>0&&pick===2)pick=4
      sound(part==='silk'?'silk':'felt',root+pick,-12,step*1.67,b?.029:.038,.018)
    }
    if(lead){
      let hold=1
      while(line[b+hold]==='-')hold++
      const len=step*(hold-.065)
      sound(part,lead,part==='horn'?-12:0,len,.054+(b===0?.009:0))
      if(repeat&&hold>=2)sound(part==='glass'?'flute':'strings',lead,part==='horn'?0:-12,len,.019,.063)
    }
    if(repeat&&bar%2===1&&b===beats-2&&bar!==7)sound('glass',root+4,0,step*2,.017)
  }
  return {level,tick(index){
    const now=ctx.currentTime
    if(area!==index)enter(index,now)
    // Skip gaps after backgrounding or a terrain build. Don't replay a backlog.
    if(time<now-.1)time=now+.035
    while(time<now+.44){
      if(volume>0)play()
      n=(n+1)%(16*beats)
      time+=step
    }
  }}
}
