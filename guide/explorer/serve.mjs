// Builds the explorer and serves it on this computer only.
//   node guide/explorer/serve.mjs            open http://localhost:4173
//   node guide/explorer/serve.mjs --build    only write guide/explorer/dist
import {build,context} from 'esbuild'
import {copyFile,mkdir,readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {plans} from './show.js'
const here=fileURLToPath(new URL('.',import.meta.url)),asked=process.argv[process.argv.indexOf('--build')+1],dist=process.argv.includes('--build')&&asked?asked:here+'dist'
await mkdir(dist,{recursive:true});await copyFile(here+'index.html',dist+'/index.html')
// The films say how long each file is. That is counted here, not written down.
const lines={};for(const p of Object.values(plans))for(const f of [p.file,...p.steps.map(s=>s.file)])if(f){const text=await readFile(here+'../../'+f,'utf8');lines[f]=[text.trimEnd().split('\n').length,Buffer.byteLength(text)]}
const options={entryPoints:[here+'explore.js'],outfile:dist+'/explorer.js',bundle:true,minify:true,target:'es2020',format:'iife',legalComments:'inline',
  define:{HOSTED:'false',STUDIO:'false',CHAPTERS:'99',LINES:JSON.stringify(lines)},logLevel:'warning'}
if(process.argv.includes('--build')){await build(options);console.log(dist+' is ready')}
else{
  const work=await context(options),port=Number(process.env.PORT)||4173
  await work.serve({servedir:dist,host:'127.0.0.1',port})
  console.log('Michiru & Jiku Isekai World, the explorer: http://localhost:'+port+'\nReload the page after a change. Ctrl+C stops it.')
}
