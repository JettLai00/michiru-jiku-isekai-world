// Compares the guides with the source.
//   node guide/tools/check.mjs [chapter.md ...]
// - every quoted piece of code really stands in the file it names, line by line and in order
// - every example of our own can be read by JavaScript
// - the front page of the public copy is read as if it stood at the top of the repository
// - every link and every picture exists, and every picture has words for those who cannot see it
// - every file written as `src/…` exists; those outside the public copy are only named, never linked
import {readFile,readdir,access} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve,relative} from 'node:path'
import {transform} from 'esbuild'
import {shared} from './shared.mjs'
import {sizes} from './sizes.mjs'
const guide=fileURLToPath(new URL('..',import.meta.url)),root=resolve(guide,'..'),open=await shared()
const wanted=process.argv.slice(2),front=['tools/public/README.md','../README.md'].find(f=>existsSync(guide+f)),files=[...await readdir(guide),front].filter(f=>f.endsWith('.md')&&(!wanted.length||wanted.includes(f)))
const there=p=>access(p).then(()=>true,()=>false),slug=t=>t.toLowerCase().replace(/<[^>]+>|[`*]/g,'').replace(/[^\p{L}\p{N}\s_-]/gu,'').trim().replace(/\s/g,'-')
const heads=async f=>[...(await readFile(f,'utf8')).replace(/```[^]*?```/g,'').matchAll(/^#+ (.+)$/gm)].map(m=>slug(m[1].replace(/\[([^\]]*)\]\([^)]*\)/g,'$1')))
// The public copy names files that are only in the game. There they cannot be looked up.
const whole=await access(root+'/src/main.js').then(()=>true,()=>false),{secret}=await import('./private-words.mjs').catch(()=>({}))
let bad=0,quotes=0,own=0,links=0,pictures=0
for(const f of files){
  const text=await readFile(guide+f,'utf8'),say=(at,what)=>{bad++;console.log(f+':'+text.slice(0,at).split('\n').length+'  '+what)}
  for(const m of text.matchAll(/(<!-- code: (.+?) -->\n)?```(\w*)\n([^]*?)```/g)){
    const [,,from,kind,body]=m
    if(!from){if(['js','glsl','css','html'].includes(kind))say(m.index,'code without a source: put <!-- code: src/file.js --> or <!-- code: example --> before it');continue}
    if(from==='example'){own++;if(kind==='js')await transform(body,{loader:'js',supported:{'top-level-await':true}}).catch(e=>say(m.index,'the example cannot be read: '+e.message.split('\n')[1]));continue}
    quotes++;const source=await readFile(resolve(root,from),'utf8').catch(()=>null)
    if(source===null&&!whole)continue
    if(source===null){say(m.index,'no such file: '+from);continue}
    const lines=source.split('\n').map(l=>l.trim());let k=0
    for(const raw of body.split('\n')){
      const l=raw.trim();if(!l||/^(\/\/|#|<!--|\/\*)? ?…/.test(l))continue
      const next=lines.findIndex((s,i)=>i>=k&&s===l)
      if(next<0){say(m.index,'not in '+from+(lines.includes(l)?' in this order: ':': ')+l.slice(0,110));break}
      k=next+1
    }
  }
  const plain=text.replace(/```[^]*?```/g,s=>s.replace(/[^\n]/g,' '))
  for(const m of plain.matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)\)/g)){
    const [,image,label,to]=m;if(/^https?:/.test(to))continue
    const [path,anchor]=to.split('#'),full=path?resolve(f===front?root:guide,path):guide+f
    links++;if(image){pictures++;if(label.length<12)say(m.index,'say what the picture shows: '+to)}
    if(f===front&&/^(LICENSE|THIRD-PARTY-NOTICES\.md)$/.test(path)&&await there(guide+'tools/public/'+path))continue
    // The models lie in the public copy only (models.mjs).
    if(whole&&f===front&&path.startsWith('src/models'))continue
    if(!await there(full)){say(m.index,'leads nowhere: '+to);continue}
    const inside=relative(root,full);if(inside.startsWith('src')&&!inside.endsWith('/')&&/\.\w+$/.test(inside)&&!open.has(inside))say(m.index,'is not in the public copy, only name it: '+to)
    if(anchor&&full.endsWith('.md')&&!(await heads(full)).includes(anchor))say(m.index,'no such heading: '+to)
  }
  for(const m of plain.matchAll(/`((?:src|backend|tools|guide|docs)\/[\w./-]+)`/g))if(whole&&!await there(resolve(root,m[1])))say(m.index,'no such file: '+m[1])
  if(secret)for(const m of plain.matchAll(RegExp(secret,'g')))say(m.index,'private: '+m[0])
}
if(!(await sizes(root.replace(/\/?$/,'/'),{check:true})).right){bad++;console.log('  the front page shows old sizes: run node guide/tools/sizes.mjs')}
console.log(files.length+' pages, '+quotes+' quotes, '+own+' examples, '+links+' links, '+pictures+' pictures: '+(bad?bad+' to mend':'all good'));process.exitCode=bad?1:0
