// The page of the finished tutorial: ?step=5 in the address shows step 5.
import {start} from './common.js'
import * as step1 from './step-1.js'
import * as step2 from './step-2.js'
import * as step3 from './step-3.js'
import * as step4 from './step-4.js'
import * as step5 from './step-5.js'
import * as step6 from './step-6.js'
import * as step7 from './step-7.js'
import * as step8 from './step-8.js'
import * as step9 from './step-9.js'
import * as step10 from './step-10.js'
import * as step11 from './step-11.js'
import * as step12 from './step-12.js'

const steps = [step1, step2, step3, step4, step5, step6, step7, step8, step9, step10, step11, step12]
const names = ['Empty world', 'Ground', 'Light', 'Paint', 'Toon', 'Meadow', 'Trees', 'Buildings', 'Sky', 'Water', 'Picture', 'Walk']

const asked = Number(new URLSearchParams(location.search).get('step')) || steps.length
const now = Math.min(steps.length, Math.max(1, Math.round(asked)))
const bar = document.getElementById('steps')
steps.forEach((_, i) => {
  const link = document.createElement('a')
  link.href = '?step=' + (i + 1)
  link.textContent = i + 1
  link.title = names[i]
  if (i + 1 === now) link.setAttribute('aria-current', 'step')
  bar.append(link)
})
document.getElementById('name').textContent = names[now - 1]
start(steps[now - 1].build)
