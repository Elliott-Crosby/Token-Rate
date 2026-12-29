import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import direct from '../content/direct-prices.json' with { type: 'json' }
import catalog from '../src/lib/catalog.json' with { type: 'json' }
import study from '../content/study-snapshot-2026-12.json' with { type: 'json' }
import history from '../content/history.json' with { type: 'json' }
import news from '../content/provider-events.json' with { type: 'json' }
import presets from '../src/lib/workloads.json' with { type: 'json' }
import { priceIndex, indexCsv, fixed } from '../src/lib/price-index.mjs'
import { observe } from '../scripts/_lib/history.mjs'
import { applySchedules } from '../scripts/_lib/providers.mjs'
import { monthlyReport } from '../scripts/monthly-report.mjs'
import { readScenario, rateFor, requestCost, escalationCost, costPerSuccess } from '../src/lib/scenario.mjs'
import { accepted, ceiling, run, summarize, tasks, withBudget } from '../public/research/benchmark.mjs'
import { usageCost } from '../src/lib/usage-cost.mjs'
import { runInNewContext } from 'node:vm'

const near = (n,expected) => assert.ok(Math.abs(n-expected)<1e-9,n+' != '+expected)
const csv = path => readFileSync('public/research/'+path,'utf8').trim().split(/\r?\n/).slice(1).map(r=>r.split(','))
const day = '2026-12-24'
const snapshot = history.samples.find(r => r.at.startsWith(day))

test('shared scenarios preserve exact counts and reject malformed URL values', () => {
  for (const [key,w] of Object.entries(presets)) {
    assert.deepEqual(readScenario('?workload='+key),{input:w.input,output:w.output,requests:w.requests,models:[]})
  }
  for (const query of ['workload=constructor','input=-1&output=2','workload=agent&requests=0','workload=rag&input=3e5','output=3'])
    assert.equal(readScenario(query), null)
  assert.deepEqual(readScenario('workload=rag&input=0&models=a,b,../c'),{input:0,output:500,requests:30000,models:['a','b']})
})

test('whole-request thresholds, cache rates, batch and missing quotes', () => {
  const h = direct.find(q => q.slug==='claude-haiku-5-5')
  const a = direct.find(q => q.slug==='gpt-6-3-astra')
  near(requestCost(h,100000,1000),0.0105)
  near(requestCost(h,100001,1000),0.0525005)
  assert.equal(rateFor(h,100001).read,0.05)
  assert.equal(rateFor(h,100001).write,0.625)
  near(requestCost(a,272000,10000),2.576)
  near(requestCost(a,272001,10000),4.952016)
  near(requestCost(a,300000,10000,true),2.7)
  assert.equal(requestCost({input:1,output:1},2,3,true),null)
  assert.equal(requestCost(undefined,1,2),null)
  assert.equal(requestCost({...a,context:4},3,2),null)
  assert.equal(requestCost({...a,maxOutput:1},3,2),null)
})

test('retries, escalation break-even and zero successes', () => {
  near(escalationCost(.0006,.012,.10)*100000,180)
  near(escalationCost(.0006,.012,.95)*100000,1200)
  assert.equal(escalationCost(.0006,.012,1.1),null)
  near(costPerSuccess(.00012,.40,1)*10000,1.68)
  assert.equal(costPerSuccess(1,0,0),null)
})

test('scheduled Standard quotes stay independent of routes and switch on the effective date', () => {
  const row = {id:'google/gemini-3.8-flash',channel:'Direct',input:1.5,output:7.5,read:.15}
  const [current] = applySchedules([row],'2026-12-31')
  assert.equal(current.input,.75)
  assert.equal(applySchedules([current],'2027-01-01')[0].output,7.5)
  assert.equal(applySchedules([{...row,channel:'OpenRouter'}],day)[0].input,1.5)
})

test('index isolates entry, revisions, missing observations, corrected samples and changed sources', () => {
  const first = {at:'2026-01-01',source:'A',values:Object.fromEntries(fixed.map(id=>[id,[1,5,id]]))}
  const second = { ...first,at:'2026-01-02',values:{...first.values,new:[.1,1,'new']} }
  const check = (s,c) => priceIndex([first,s],c)[5]
  near(check(second).mean,25)
  near(check(second).index,100)
  assert.equal(check(second).n,6)
  assert.equal(check({...second,source:'B'}).mean,null)
  assert.equal(check(second,[{day:second.at,id:fixed[0]}]).mean,null)
  second.values[fixed[0]] = [1,5,'changed']
  assert.equal(check(second).index,null)
  delete second.values[fixed[0]]
  assert.equal(check(second).mean,null)
  const index = priceIndex(history.samples)
  const general = index.find(r=>r.at===snapshot.at)
  near(general.mean,fixed.reduce((sum,id)=>sum+(1000*snapshot.values[id][0]+300*snapshot.values[id][1])/100,0)/fixed.length)
  near(general.median,10.50)
  assert.equal(indexCsv(index).trim().split('\n').length,1+history.samples.length*5)
})

test('daily cache history preserves missing vs free and reports cache-only changes', () => {
  const m = {id:'m',input:1,output:2,canonical:'r',read:0,write:null}
  const initial = observe({samples:[],events:[]},{models:[m],source:'a',checkedAt:'2026-01-01'})
  const next = observe(initial,{models:[{...m,write:1.25}],source:'a',checkedAt:'2026-01-02'})
  assert.deepEqual(initial.samples[0].cache.m,[0,null,null])
  assert.equal(next.events[0].kind,'Cache change')
  assert.deepEqual(next.events[0].newCache,[0,1.25,null])
})

test('baseline is reproducible, sparse and uneventful months cannot publish automatically', () => {
  const log = {samples:history.samples.filter(s=>s.at<=snapshot.at),events:history.events.filter(e=>e.at<=snapshot.at)}
  const partial = {...catalog,checkedAt:snapshot.at,models:catalog.models.filter(m=>snapshot.values[m.id])}
  assert.equal(monthlyReport(log,partial,news),null)
  if(catalog.checkedAt===snapshot.at) {
    const result = monthlyReport(log,partial,news,[],true)
    assert.deepEqual(result.comparison,JSON.parse(readFileSync('content/blog/ai-price-report-2026-12.json')).comparison)
  }
  const samples = Array.from({length:24},(_,i)=>({...snapshot,at:'2026-12-'+String(i+1).padStart(2,'0')+snapshot.at.slice(10)}))
  assert.equal(monthlyReport({samples,events:[]},partial,[]),null)
})

test('every measured token cost and modeled workload matches the dated source', () => {
  const counts = csv('tokenizers/counts.csv')
  const totals = new Map()
  assert.equal(counts.length,27)
  for (const [,id,chars,words,n,tw,ct,,rate,cost] of counts) {
    totals.set(id,(totals.get(id)??0)+Number(n))
    assert.equal(Number(rate),study.values[id][0])
    near(Number(cost),n*rate/1e6)
    assert.equal((n/words).toFixed(4),Number(tw).toFixed(4))
    assert.equal((chars/n).toFixed(4),Number(ct).toFixed(4))
  }
  assert.deepEqual([...totals.values()],[664,743,674])
  const modeled = csv('workloads-2026-12.csv')
  assert.equal(modeled.length,15)
  for (const [at,,id,rev,i,o,calls,amount] of modeled) {
    assert.equal(at,study.at)
    const [a,b,version] = study.values[id]
    assert.equal(rev,version)
    near((a*i+b*o)*calls/1e6,Number(amount))
  }
})

test('offline evaluator checks exact answers and retains failed billed attempts',async () => {
  assert.ok(accepted({x:1},'{"x":1}'))
  assert.ok(!accepted({x:1},'{"x":1,"other":2}'))
  assert.equal(summarize([{trial:'1',pass:true,ms:1,cost:null}]).cost,null)
  const records = []
  let calls=0
  await run('test/fixture',1,async body => {
    const expected=tasks.find(t=>t[1]===body.messages[0].content)[2]
    const content = calls++===0 ? 'bad' : typeof expected==='string' ? expected : JSON.stringify(expected)
    return {choices:[{message:{content}}],usage:{cost:.01,completion_tokens:7,completion_tokens_details:{reasoning_tokens:3}}}
  },r=>records.push(r))
  assert.equal(records[0].output,7)
  assert.equal(records[0].reasoning,3)
  assert.equal(records.at(-1).summary.retries,1)
  near(records.at(-1).summary.costPerSuccess,.01*(tasks.length+1)/tasks.length)
})

test('model test answers are right, distinct and inside the budget',async () => {
  assert.equal(tasks.length,40)
  assert.equal(new Set(tasks.map(t => t[1])).size,40)
  assert.ok(Object.values(Object.groupBy(tasks,t => t[0])).every(group => group.length === 8))
  for (const [,prompt,expected] of tasks.filter(t => t[1].startsWith('What does this JavaScript print'))) {
    const lines = []
    runInNewContext(prompt.split('\n\n').slice(1).join('\n\n'),{console:{log:(...a) => lines.push(a.join(' '))}})
    assert.equal(lines.join('\n'),expected)
  }
  assert.ok(accepted({x:1},'```json\n{"x":1}\n```'))
  assert.ok(!accepted('6','6.'))
  let calls = 0
  const price = {input:0,output:1e-3}
  const call = withBudget(10,{m:price},async () => { calls++; return {usage:{cost:3}} })
  const body = {model:'m',messages:[{content:'x'}]}
  assert.equal(ceiling(price,'x'),4)
  await call(body); await call(body); await call(body)
  await assert.rejects(call(body),/Stopped before/)
  assert.equal(calls,3)
})

test('live guide tables price caching and long prompts, and the word count guide matches its data',() => {
  const model = {input:2,output:10,read:.1,write:2.5,bands:[{threshold:1000,input:4,output:15,read:.2,write:5}]}
  near(usageCost(model,{input:1000,output:100}),.003)
  near(usageCost(model,{input:1001,output:100}),.005504)
  near(usageCost(model,{input:5000,output:100,prompt:900}),.011)
  near(usageCost(model,{input:445000,output:6000,cached:408500,written:36500,prompt:900}),.1921)
  near(usageCost({input:1,output:1},{input:100,output:0,cached:50,written:50}),.0001)
  const counts = readFileSync('public/research/words/counts.csv','utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','))
  assert.equal(counts.length,60)
  const english = counts.filter(r => r[1] === 'English').map(r => Number(r[6])).sort((a,b) => a-b)
  const guide = JSON.parse(readFileSync('content/blog/how-many-tokens-in-1000-words.json','utf8'))
  assert.equal((english[14]+english[15])/2,1231)
  for (const n of [1231,english[0],english.at(-1)]) assert.ok(guide.tldr.includes(n.toLocaleString('en-US')))
})
