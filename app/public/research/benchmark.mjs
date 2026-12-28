// Node 22+. Offline by default. For authorized, billable runs set OPENROUTER_API_KEY
// and use: node benchmark.mjs --execute repetitions provider/model [provider/model...]
// Use a dedicated capped key. Output is JSON Lines, one record per attempt, then summaries.
import { isDeepStrictEqual } from 'node:util'
import { pathToFileURL } from 'node:url'

export const tasks = [
  ['extraction','Extract invoice number and total in cents from "Invoice A-12, due Friday, total USD 14.05". Return only JSON with keys id and cents.',{id:'A-12',cents:1405}],
  ['classification','Classify "I was charged twice" as billing, login or shipping. Reply only with the lowercase label.','billing'],
  ['summary','Summarize "A deploy at 09:00 took search offline. The team restored search at 09:12." Use exactly the format <service> down <minutes> min, lowercase, no punctuation.','search down 12 min'],
  ['coding','Fix the arithmetic operator in JavaScript: const area = (w, h) => w + h; Return only the original line with that one character changed.','const area = (w, h) => w * h;'],
  ['json','Return only a JSON object with key ids containing the unique integers from 8, 1, 2, 8 in ascending order.',{ids:[1,2,8]}],
]
export function accepted(expected, text) {
  if (typeof text !== 'string') return false
  try {
    return typeof expected === 'string' ? text.trim() === expected : isDeepStrictEqual(JSON.parse(text),expected)
  } catch { return false }
}

export function summarize(rows) {
  const count = new Set(rows.map(r => r.trial)).size
  const passed = rows.filter(r => r.pass).length
  const cost = rows.every(r => Number.isFinite(r.cost) && r.cost >= 0) ? rows.reduce((a,r) => a+r.cost,0) : null
  return { tasks:count, passed, successRate:passed/count, retries:rows.length-count,
    retryRate:(rows.length-count)/count, cost, costPerSuccess:cost != null && passed ? cost/passed : null,
    meanAttemptMs:rows.reduce((a,r) => a+r.ms,0)/rows.length }
}

export async function run(model, repetitions, call, emit) {
  const rows = []
  for (let i=0; i<repetitions; i++) for (const [task,prompt,expected] of tasks) {
    for (let attempt=1; attempt<=2; attempt++) {
      const config = {model,temperature:0,max_tokens:512,provider:{ require_parameters:true }}
      const at = new Date().toISOString()
      const start = performance.now()
      const result = await call({...config,messages:[{role:'user',content:prompt}]})
      const ms = performance.now()-start
      if (result.error || !result.choices?.length) throw Error('Incomplete provider response. Run aborted.')
      const u = result.usage
      const pass = accepted(expected,result.choices[0].message?.content)
      const row = {at,task,trial:task+'-'+i,attempt,config,returnedModel:result.model ?? null,provider:result.provider ?? null,
        id:result.id ?? null,input:u?.prompt_tokens ?? null,output:u?.completion_tokens ?? null,
        reasoning:u?.completion_tokens_details?.reasoning_tokens ?? null,cost:u?.cost ?? null,ms,pass}
      emit(row)
      rows.push(row)
      if (pass) break
    }
  }
  for (const [task] of tasks) emit({model,task,summary:summarize(rows.filter(r => r.task === task))})
  emit({model,summary:summarize(rows)})
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode,n,...models] = process.argv.slice(2)
  if (mode !== '--execute') console.log(JSON.stringify(tasks,null,2))
  else {
    const key = process.env.OPENROUTER_API_KEY
    if (!key || !models.length || !Number.isInteger(+n) || +n < 1 || +n > 100 ||
        models.some(m => !/^[\w.-]+\/[\w.-]+$/.test(m))) throw Error('Supply a capped API key, 1–100 repetitions and exact model IDs')
    for (const model of models) await run(model,+n,async body => {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(120000),
        headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),
      })
      if (!res.ok) throw Error('HTTP '+res.status+'. Stopped without retry.')
      return res.json()
    }, row => console.log(JSON.stringify(row)))
  }
}
