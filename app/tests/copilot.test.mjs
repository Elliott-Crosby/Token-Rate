import test from 'node:test'
import assert from 'node:assert/strict'
import snapshot from '../content/copilot-rates.json' with { type: 'json' }
import { copilotCost } from '../src/lib/copilot.mjs'
import { parsePlans, parseRates } from '../scripts/_lib/copilot.mjs'

const near = (n, expected) => assert.ok(Math.abs(n - expected) < 1e-9, n + ' != ' + expected)
const model = { name: 'A', creator: 'X', input: 2, cached: 0.1, write: 2.5, output: 10,
  long: { threshold: 272000, input: 4, cached: 0.2, write: 5, output: 15 } }
const page = `1 AI credit = $0.01 USD
### OpenAI
| Model | Tier | Threshold (input tokens) | Input | Cached input | Cache write | Output |
| --- | --- | --- | ---: | ---: | ---: | ---: |
|  |  |  |  |  |  |  |
${Array.from({ length: 10 }, (_, i) => `| M${i}[^note] | Default | ≤ 272K | $2.00 | $0.10 | Not applicable | $10.00 |`).join('\n')}
| M0 | Long context | > 272K | $4.00 | $0.20 | $5.00 | $15.00 |
`

test('Copilot credits follow the token buckets and the whole-request long tier', () => {
  const short = copilotCost(model, { input: 10000, cached: 40000, written: 2000, output: 1500 })
  near(short.usd, 0.02 + 0.004 + 0.005 + 0.015)
  near(short.credits, 4.4)
  assert.equal(copilotCost(model, { input: 272000, output: 0 }).long, false)
  const long = copilotCost(model, { input: 200000, cached: 72001, output: 1000 })
  assert.equal(long.long, true)
  near(long.usd, 0.8 + 72001 * 0.2 / 1e6 + 0.015)
  assert.equal(copilotCost(model, { input: -1, output: 1 }), null)
  assert.equal(copilotCost(undefined, { input: 1, output: 1 }), null)
})

test('Copilot parser reads tiers and rejects changed formats', () => {
  const models = parseRates(page)
  assert.equal(models.length, 10)
  assert.deepEqual(models[0], { name: 'M0', creator: 'OpenAI', input: 2, cached: 0.1, write: null, output: 10,
    long: { threshold: 272000, input: 4, cached: 0.2, write: 5, output: 15 } })
  assert.throws(() => parseRates(page.replace('$0.01', '$0.02')), /credit value/)
  assert.throws(() => parseRates(page.replace('$10.00', 'ten')), /Unexpected Copilot price/)
  assert.throws(() => parsePlans('', ''), /plan tables/)
})

test('published Copilot snapshot is complete', () => {
  assert.ok(snapshot.models.length >= 10 && snapshot.plans.length >= 5)
  for (const m of snapshot.models) assert.ok(m.output >= m.input && m.input > 0, m.name)
  assert.match(snapshot.sources.rates, /^https:\/\/docs\.github\.com\//)
})
