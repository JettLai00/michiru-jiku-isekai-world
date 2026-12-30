// Runs every check of the world at the same time. None needs a browser.
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {entries} from './shared.mjs'
const root=fileURLToPath(new URL('../..',import.meta.url)),checks=entries.filter(f=>f.includes('/check'))
const results=await Promise.all(checks.map(f=>new Promise(done=>execFile('node',[f],{cwd:root,timeout:180000,maxBuffer:3e7},(error,out,err)=>{
  console.log((error?'FAILED ':'passed ')+f+'\n  '+(error?(err||error.message).trim().slice(-1200):out.trim().split('\n').at(-1).slice(0,220)));done(!error)}))))
const bad=results.filter(r=>!r).length;console.log(bad?bad+' of '+results.length+' checks failed':results.length+' checks passed');process.exitCode=bad?1:0
