// Builds the tutorial and serves it on this computer only.
//   node guide/examples/serve.mjs                open http://localhost:4174
//   node guide/examples/serve.mjs --build        only write guide/examples/dist
//   node guide/examples/serve.mjs --build <dir>  only write <dir>
import {build, context} from 'esbuild'
import {copyFile, mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const at = process.argv.indexOf('--build'), only = at > 0
const dist = only && process.argv[at + 1] || here + 'dist'

await mkdir(dist, {recursive: true})
await copyFile(here + 'first-land/index.html', dist + '/index.html')
const options = {
  entryPoints: [here + 'first-land/main.js'], outfile: dist + '/main.bundle.js',
  bundle: true, minify: true, target: 'es2022', format: 'iife', legalComments: 'inline', logLevel: 'warning'
}
if (only) {
  await build(options)
  console.log(dist + ' is ready')
} else {
  const work = await context(options), port = Number(process.env.PORT) || 4174
  await work.serve({servedir: dist, host: '127.0.0.1', port})
  console.log('Your first land: http://localhost:' + port + '\nReload the page after a change. Ctrl+C stops it.')
}
