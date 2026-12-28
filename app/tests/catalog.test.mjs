import test from 'node:test'
import assert from 'node:assert/strict'
import { normalize, perMillion, rates } from '../scripts/_lib/catalog.mjs'
import { endpoints, directRows } from '../scripts/_lib/providers.mjs'
import { observe } from '../scripts/_lib/history.mjs'
import { cachedCost, affordableTokens } from '../src/lib/token-cost.mjs'
import { pricingCsv } from '../src/lib/csv.mjs'
import catalog from '../src/lib/catalog.json' with { type: 'json' }
import routes from '../content/routes.json' with { type: 'json' }
import history from '../content/history.json' with { type: 'json' }

const empty = { models: [], retired: [] }
const row = { id: 'openai/example', name: 'OpenAI: Example', pricing: { prompt: '0.00000001123', completion: '0.000001' } }
const at = n => new Date(n*86400000).toISOString()

test('rates, identity, missing metadata, stable slugs and timestamps', () => {
  assert.equal(perMillion('0.00000001123'),0.01123)
  for (const bad of ['0.1usd','',-1,NaN,Infinity,null]) assert.equal(perMillion(bad),null)
  assert.equal(rates({ prompt: '1' }),null)
  const batch = { ...row, id: row.id+':batch' }
  const first = normalize([batch,row],at(1),empty)
  assert.equal(first.models[0].slug,'example')
  assert.equal(first.models[1].billing,'Batch')
  assert.equal(first.models[0].maxOutput,null)
  assert.equal(first.models[0].quality,null)
  assert.deepEqual(normalize([row,batch],at(2),first).models,first.models)
  assert.throws(() => normalize([],at(3),first))
  assert.throws(() => normalize([row,row],at(3),first))
  assert.throws(() => normalize([row],at(3),first))
  assert.throws(() => normalize([row,{...batch,pricing:{}}],at(3),first))
})

test('endpoint and direct matches require exact model IDs', () => {
  assert.throws(() => endpoints(row,{id:'other',endpoints:[]},at(1)))
  assert.deepEqual(endpoints(row,{id:row.id,endpoints:[{ model_id: row.id+':batch', pricing:row.pricing }]},at(1)),[])
  assert.throws(() => directRows([{ ...row,creator:'openai' }],{ openai:{models:{example:{id:'example-mini'}}} },at(1)))
})

test('observations distinguish changed rates, revisions, corrections and sustained removals', () => {
  let log = { samples: [], events: [] }
  const add = (n,models,corrections) => { log = observe(log,{checkedAt:at(n),source:'test',models},corrections) }
  const m = { id: 'a', canonical:'v1', input:2, output:3 }
  add(1,[m]); add(1,[m])
  assert.equal(log.samples.length,1)
  assert.equal(log.events.length,0)
  add(2,[{...m,input:1},{...m,id:'b'}])
  assert.deepEqual(log.events.map(e=>e.kind),['Rate change','Listed'])
  add(3,[{...m,canonical:'v2'}])
  assert.equal(log.events[0].kind,'Revision')
  add(4,[{...m,canonical:'v2'}])
  assert.equal(log.events[0].kind,'Removed')
  add(5,[{...m,canonical:'v2',input:4}],[{day:at(5).slice(0,10),id:'a',reason:'test'}])
  assert.equal(log.events[0].kind,'Correction')
  assert.throws(() => add(1,[m]))
})

test('checked-in data has unique identities and observations, never simulated points', () => {
  const all = [...catalog.models,...catalog.retired]
  for (const key of ['id','slug']) assert.equal(new Set(all.map(m=>m[key])).size,all.length)
  const ids = new Set(catalog.models.map(m=>m.id))
  assert.ok(routes.every(r=>ids.has(r.id) && r.input>0 && r.output>0 && Date.parse(r.checkedAt)))
  assert.equal(new Set(history.samples.map(s=>s.at.slice(0,10))).size,history.samples.length)
  assert.ok(history.samples.at(-1).at <= catalog.checkedAt)
  assert.ok(catalog.models.every(m=>m.updatedAt <= catalog.checkedAt && m.input>0 && m.output>0))
})

test('cache reads, write premiums and invalid inputs', () => {
  assert.equal(cachedCost(1000,0,1000,1,3,15,0.3,null),0.0003)
  assert.equal(cachedCost(1000,0,1000,0,3,15,null,3.75),0.00375)
  assert.ok(Math.abs(cachedCost(500,300,400,0.75,0.4,1.6,0.1,0.4)*30000-17.70)<1e-10)
  assert.equal(cachedCost(100,0,0,0,1,1,null,null),0.0001)
  assert.equal(cachedCost(100,0,100,0.5,1,1,0.1,null),null)
  assert.equal(cachedCost(100,0,101,1,1,1,0.1,0.1),null)
  assert.equal(cachedCost(100,0,80,2,1,1,0.1,0.1),null)
})

test('CSV includes only cleared direct prices, escapes formulas and quotes, preserves zero and missing', () => {
  const direct = routes.find(r => r.channel==='Direct')
  const csv = pricingCsv([{...direct,name:' =SUM(1,"a")',read:0,write:null}, { ...direct,channel:'OpenRouter' }])
  assert.ok(csv.startsWith('\ufeffprovider_id'))
  assert.equal(csv.split('\r\n').length,3)
  assert.ok(csv.includes('"\u0027 =SUM(1,""a"")"'))
  assert.ok(csv.includes(',0,,'))
  assert.ok(csv.includes(direct.checkedAt))
  assert.throws(()=>pricingCsv([direct,direct]))
  assert.throws(()=>pricingCsv([{...direct,output:NaN}]))
  assert.equal(pricingCsv(routes).split('\r\n').length,routes.filter(r=>r.channel==='Direct' && r.source==='https://models.dev/api.json').length+2)
})

test('a budget equal to the price per million buys a million whole tokens', () => {
  for (const m of catalog.models) for (const rate of [m.input,m.output]) {
    assert.equal(affordableTokens(rate, rate / 1e6),1000000)
    assert.equal(affordableTokens(rate*0.9999999, rate / 1e6),999999)
  }
})
