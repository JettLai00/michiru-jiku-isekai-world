// Which source files belong to the public copy: what the explorer needs, and a few
// parts that are worth reading by themselves. Characters, story and server stay out.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../..',import.meta.url))
export const entries=['guide/explorer/explore.js','src/sound.js','src/cast/score.js','src/cast/cloth.js','src/cast/orbit.js','src/adventure/mobile.js','src/adventure/wild.js','src/adventure/slime.js',
  'src/scenes/check.js','src/cast/check-scenery.js','src/scenes/check-palace.js','src/scenes/check-throne.js','src/scenes/check-train.js','src/scenes/check-rocks.js','src/adventure/check-light.js']
export async function shared(){
  const r=await build({absWorkingDir:root,entryPoints:entries,bundle:true,write:false,metafile:true,format:'esm',platform:'node',outdir:'x',external:['three','three/*'],define:{HOSTED:'false',STUDIO:'false',CHAPTERS:'99'},loader:{'.bin':'file','.webp':'file'},logLevel:'error'})
  return new Set(Object.keys(r.metafile.inputs).filter(f=>!f.includes('node_modules')))
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log([...await shared()].sort().join('\n'))
