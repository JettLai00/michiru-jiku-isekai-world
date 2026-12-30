// The files of a great figure (Vesper, the Dragon King): shape and picture, packed by
// the tools. The page holds a small list for each, with links in the hosted game and
// the data itself in the single-file copy.
// On a bad line: again after 1, 2, 4 and then every 8 seconds, for about a minute.
export const patient=(ask,tries=10,wait=1000)=>ask().catch(e=>{if(tries<2)throw e;return new Promise(r=>setTimeout(r,wait)).then(()=>patient(ask,tries-1,Math.min(8000,wait*2)))})
export function figureFiles(id,who,key='shape'){
  let shape=null,coming=null
  const list=()=>{try{return JSON.parse(document.getElementById(id).textContent)}catch{return {}}},pathOf=name=>list()[name]
  // Takes the packed file apart. Every list is read in place.
  function feed(buffer){
    const n=new DataView(buffer).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),base=4+n
    const read=(k,Kind)=>new Kind(buffer,base+head.at[k][0],head.at[k][1])
    return shape={reach:head.reach,count:head.count,p:read('p',Int16Array),n:read('n',Int8Array),uv:read('uv',Uint16Array),si:read('si',Uint8Array),sw:read('sw',Uint8Array),part:read('part',Uint8Array),
      desk:[read('ink',Uint16Array),read('plain',Uint16Array)],phone:[read('inkS',Uint16Array),read('plainS',Uint16Array)]}
  }
  // One request for everybody who asks.
  function fetchShape(){
    if(shape)return Promise.resolve(shape)
    const path=typeof document==='undefined'?null:pathOf(key)
    if(!path)return Promise.reject(Error('No files for '+who))
    return coming??=patient(()=>fetch(path).then(r=>{if(!r.ok)throw Error(who+' could not load');return r.arrayBuffer()})).then(feed).catch(e=>{coming=null;throw e})
  }
  return {pathOf,feed,known:()=>shape,fetchShape}
}
