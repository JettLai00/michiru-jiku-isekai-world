// Says how big every land is, and writes it into the grid on the front page.
//   node guide/tools/sizes.mjs            writes the numbers
//   node guide/tools/sizes.mjs --check    only says whether they are still right
// Which file belongs to which land stands in sizes.json. It was measured: every land was
// opened in a browser that notes which files really run. A file that runs in one land
// belongs to it. A file that runs in several is shared (measure.mjs). A land is shown with its
// own files and the shared ones that build something in it. In the total every file counts once.
import {readFile,writeFile,stat} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
const packages=fileURLToPath(new URL('.',import.meta.resolve('three'))).replace(/three\/.*$/,'')
export async function sizes(root,{check=false}={}){
  const page=[root+'guide/tools/public/README.md',root+'README.md'].find(existsSync)
  const {with:together,...groups}=JSON.parse(await readFile(root+'guide/tools/sizes.json','utf8')),sum={},land={}
  // The files that are really in the explorer. One that is not in the list would be missed.
  const made=await build({entryPoints:[root+'guide/explorer/explore.js'],bundle:true,minify:true,write:false,nodePaths:[packages],metafile:true,target:'es2020',format:'iife',legalComments:'inline',define:{HOSTED:'false',STUDIO:'false',CHAPTERS:'99',LINES:'{}'},logLevel:'error'})
  const inside=Object.keys(made.metafile.inputs).map(f=>f.replace(/^.*?(?=src\/)/,'')).filter(f=>f.startsWith('src/')&&!f.includes('node_modules')),listed=Object.values(groups).flat()
  const odd=[...inside.filter(f=>!listed.includes(f)),...listed.filter(f=>!inside.includes(f))];if(odd.length)throw Error('sizes.json does not fit any more, measure again: '+odd.join(', '))
  for(const [k,files] of Object.entries(groups)){sum[k]=0;for(const f of files)sum[k]+=(await stat(root+f)).size}
  // A land as you see it: its own files and the shared ones that build something in it.
  for(const [k,files] of Object.entries(together)){const all=[...groups[k],...files];land[k]={files:all.length,size:0};for(const f of all)land[k].size+=(await stat(root+f)).size}
  const kb=n=>Math.round(n/1000).toLocaleString('en-US')+' KB',rest=['shared','rooms','road','creatures','spells'],lands=Object.keys(sum).filter(k=>!rest.includes(k)),add=l=>l.reduce((a,k)=>a+sum[k],0)
  const script=made.outputFiles[0].contents
  const all={lands:add(lands),world:add([...lands,'shared','creatures','spells']),rooms:sum.rooms+sum.road,whole:add(Object.keys(sum)),script:script.length,zipped:gzipSync(script,{level:9}).length,...Object.fromEntries(['shared','creatures','spells'].map(k=>[k,sum[k]]))}
  // The eight files that draw the seven spells.
  const spell=['magic','light/ink','light/casts','light/strokes','light/motes','light/solids','light/shells','light/washes'].map(f=>'src/adventure/'+f+'.js');all.spell=0;for(const f of spell)all.spell+=(await stat(root+f)).size
  all.magic=all.spells-all.spell
  // Numbers stand between <!--size:name--> and <!--/size-->. The name is a land, a group or the path of one file.
  const was=await readFile(page,'utf8'),seen=new Set()
  for(const [,f] of was.matchAll(/<!--size:(src\/[\w\/.-]+)-->/g))all[f]=(await stat(root+f)).size
  const now=was.replace(/<!--size:([\w\/.-]+)-->[^<]*<!--\/size-->/g,(_,k)=>{const n=land[k]?.size??all[k];if(!n)throw Error('No size for '+k);seen.add(k);return `<!--size:${k}-->${land[k]?land[k].files+' files, ':''}${kb(n)}<!--/size-->`})
  const missing=[...lands,'lands','world'].filter(k=>!seen.has(k));if(missing.length)throw Error('The front page does not show '+missing.join(', '))
  if(!check&&now!==was)await writeFile(page,now)
  return {right:now===was,sum,land,all,files:listed.length}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const check=process.argv.includes('--check'),{right,land,all,files}=await sizes(fileURLToPath(new URL('../..',import.meta.url)),{check})
  console.log(Object.entries(land).map(([k,l])=>k+' '+l.files+' files '+Math.round(l.size/1000)+' KB').join(', ')+'\n'+files+' files, '+Math.round(all.world/1000)+' KB for the lands, creatures and spells, '+Math.round(all.whole/1000)+' KB with the rooms and the road, finished script '+Math.round(all.script/1000)+' KB, zipped '+Math.round(all.zipped/1000)+' KB')
  if(check&&!right){console.log('The front page shows old sizes: run node guide/tools/sizes.mjs');process.exitCode=1}
}
