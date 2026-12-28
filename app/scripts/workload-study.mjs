import { writeFileSync } from 'node:fs'
import { tokenCost } from '../src/lib/token-cost.mjs'
import history from '../content/history.json' with { type: 'json' }
import workloads from '../src/lib/workloads.json' with { type: 'json' }

// Freeze the source and protocol. A new study gets a new file, never a refresh.
const sample = history.samples.find(r => r.at === '2026-12-24T18:37:30.725Z')
const models = ['deepseek/deepseek-v4.1-flash-1214','meta-llama/llama-3.1-8b-instruct','anthropic/claude-haiku-5.5']
const rows = ['observed_utc,workload,model,revision,input,output,requests,modeled_usd']
for (const key of ['extraction','classification','summary','coding','json']) {
  const {input,output} = workloads[key]
  for (const id of models) {
    const [a,b,revision] = sample.values[id]
    rows.push([sample.at,key,id,revision,input,output,10000,(tokenCost(input,output,a,b)*10000).toFixed(6)].join(','))
  }
}
writeFileSync('public/research/workloads-2026-12.csv',rows.join('\n')+'\n')
