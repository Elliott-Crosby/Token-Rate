// TokenRate model test. Node 22+. No packages needed.
//   node benchmark.mjs                                     print the 40 tasks and expected answers
//   node benchmark.mjs --estimate 3 provider/model ...     price a run without a key or any model call
//   node benchmark.mjs --execute 3 20 provider/model ...   run it: 3 repetitions, stop before $20
// A run needs OPENROUTER_API_KEY. Use a separate key with its own spending limit.
// Output is JSON Lines: one record per attempt, then summaries. Model answers are compared, never executed.
import { isDeepStrictEqual } from 'node:util'
import { pathToFileURL } from 'node:url'

const invoice = `INVOICE A-1207
Issued 2026-11-28 | Due 2026-12-28 | PO 88-1410
Bill to: Fern & Rowe Ltd, 14 Dock Street
2 x Desk lamp @ 24.50
5 x Cable, 2 m @ 3.20
1 x Assembly @ 40.00
Subtotal 105.00
Discount (10%) -10.50
Tax (8%) 7.56
Total USD 102.06
Previous invoice A-1198 (USD 87.20) was paid on 2026-11-02.`
const emails = `From: Dana. The Leeds order ships Tuesday 5 January 2027, not Monday.
From: Omar. Thanks. Please change the quantity from 40 to 45 units and keep the blue finish.
From: Dana. Done. The new total is 45 units at 12 pounds each. Delivery is still free.`
const policy = `Returns policy, version 7, in force from 1 October 2026.
1. Most items can be returned within 30 days of delivery for a full refund.
2. Opened software and personalised items cannot be returned unless they are faulty.
3. Faulty items can be returned within 12 months. We pay the postage for faulty items only.
4. Sale items can be returned within 14 days of delivery, for store credit only.
5. Refunds go back to the original payment card within 5 working days of the item reaching us.
6. Members on the Plus plan have 60 days instead of 30. This does not extend the sale item limit.
7. Orders above 500 dollars need a return number, which the support team issues by email.`
const incident = `09:00 Deploy 412 released. 09:04 Search errors reach 38%. 09:06 Alert sent to the on-call engineer.
09:11 Engineer suspects the database and restarts it. No change. 09:19 Deploy 412 rolled back.
09:21 Search errors return to 0%. 10:30 Review finds a missing index in deploy 412.`
const table = `id,region,plan,seats,active
101,EU,pro,12,yes
102,US,free,1,yes
103,EU,pro,7,no
104,US,team,30,yes
105,EU,team,25,yes
106,US,pro,9,yes`
const labels = 'Labels: billing, login, shipping, bug, cancel. Pick the one label for what the customer needs done first. Reply only with the lowercase label.\nMessage: '
const answer = 'Answer from the text only. Reply with the shortest exact answer and no full stop. If the text does not say, reply NOT FOUND.\n\n'
const prints = 'What does this JavaScript print? Reply only with the printed text.\n\n'
const bug = 'One line of this JavaScript has a bug. Reply only with its line number.\n\n'
const only = 'Return only JSON. '

// [category, prompt, expected answer]. tests/research.test.mjs runs the code samples to confirm the printed answers.
export const tasks = [
  ['extraction', only + 'Keys: id (string), total_cents (integer).\n\n' + invoice, { id: 'A-1207', total_cents: 10206 }],
  ['extraction', only + 'Keys: due (YYYY-MM-DD), po (string).\n\n' + invoice, { due: '2026-12-28', po: '88-1410' }],
  ['extraction', only + 'Keys: discount_cents and tax_cents, both positive integers.\n\n' + invoice, { discount_cents: 1050, tax_cents: 756 }],
  ['extraction', only + 'Key items: an array of objects with name and qty, in order, leaving out services such as assembly.\n\n' + invoice, { items: [{ name: 'Desk lamp', qty: 2 }, { name: 'Cable, 2 m', qty: 5 }] }],
  ['extraction', only + 'Keys: ship_date (YYYY-MM-DD) and units (integer), using the final agreed values.\n\n' + emails, { ship_date: '2027-01-05', units: 45 }],
  ['extraction', only + 'Keys: total (integer, pounds), delivery_charge (integer, pounds), finish (lowercase string).\n\n' + emails, { total: 540, delivery_charge: 0, finish: 'blue' }],
  ['extraction', only + 'Keys: deploy (integer), rolled_back_at (HH:MM), cause (exactly two lowercase words from the text).\n\n' + incident, { deploy: 412, rolled_back_at: '09:19', cause: 'missing index' }],
  ['extraction', only + 'Key emails: every email address in the text, lowercase, no duplicates, in order of first appearance.\n\nWrite to Ana@example.com or sales@example.org. Ana (ana@example.com) is away on Friday, so copy ops@example.net.', { emails: ['ana@example.com', 'sales@example.org', 'ops@example.net'] }],

  ['classification', labels + 'I was charged twice this month.', 'billing'],
  ['classification', labels + 'My reset email never arrives, so I cannot get in to download my invoice.', 'login'],
  ['classification', labels + 'The parcel says delivered, but nothing is here. If it is lost I want my money back.', 'shipping'],
  ['classification', labels + 'The export button does nothing in Firefox. It works in Chrome.', 'bug'],
  ['classification', labels + 'Please close my account at the end of the month. No complaints, we just do not need it now.', 'cancel'],
  ['classification', labels + 'Why did my price go from 20 to 25 dollars? I like the product and want to stay.', 'billing'],
  ['classification', labels + 'After I sign in, the page goes blank every time I open Reports. Other pages are fine.', 'bug'],
  ['classification', labels + 'I moved house. The order I placed an hour ago is going to my old address.', 'shipping'],

  ['documents', answer + policy + '\n\nQuestion: How many days does a Plus member have to return a sale item?', '14'],
  ['documents', answer + policy + '\n\nQuestion: How many days does a Plus member have to return a full-price lamp?', '60'],
  ['documents', answer + policy + '\n\nQuestion: How much does return postage cost for an unwanted item?', 'NOT FOUND'],
  ['documents', answer + policy + '\n\nQuestion: Can a customer return opened software that is faulty after 6 months? Reply yes or no in lowercase.', 'yes'],
  ['documents', answer + policy + '\n\nQuestion: An order of 640 dollars is being returned. What must the customer get first? Reply with two lowercase words from the text.', 'return number'],
  ['documents', answer + incident + '\n\nQuestion: How many minutes passed between the alert and the rollback? Reply with a number.', '13'],
  ['documents', answer + incident + '\n\nQuestion: What is the name of the on-call engineer?', 'NOT FOUND'],
  ['documents', 'Summarize the incident in exactly this format, lowercase, with no other text: <service> errors peaked at <number>% and ended at <HH:MM>\n\n' + incident, 'search errors peaked at 38% and ended at 09:21'],

  ['coding', prints + 'const a = [3, 1, 2]\nconst b = a\nb.sort()\nconsole.log(a.join("-"))', '1-2-3'],
  ['coding', prints + 'console.log([1, 10, 2, 21].sort().join(","))', '1,10,2,21'],
  ['coding', prints + 'let n = 0\nfor (let i = 0; i < 5; i++) { if (i % 2) continue; n += i }\nconsole.log(n)', '6'],
  ['coding', prints + 'const f = (x, y = x * 2) => x + y\nconsole.log(f(2), f(2, undefined), f(2, null))', '6 6 2'],
  ['coding', prints + 'const s = new Set("banana")\nconsole.log([...s].reverse().join("") + s.size)', 'nab3'],
  ['coding', bug + '1: function average(numbers) {\n2:   if (numbers.length === 0) return 0\n3:   let sum = 0\n4:   for (let i = 0; i <= numbers.length; i++) sum += numbers[i]\n5:   return sum / numbers.length\n6: }', '4'],
  ['coding', bug + '1: async function loadUser(id) {\n2:   const response = await fetch("/users/" + id)\n3:   if (!response.ok) throw new Error("HTTP " + response.status)\n4:   const user = response.json()\n5:   return user.name\n6: }', '4'],
  ['coding', bug + '1: // Returns true when every item is in stock.\n2: function allInStock(items) {\n3:   for (const item of items) {\n4:     if (item.stock > 0) return true\n5:   }\n6:   return true\n7: }', '4'],

  ['json', only + 'Key ids: ids of active EU rows, ascending.\n\n' + table, { ids: [101, 105] }],
  ['json', only + 'Keys EU and US: total seats of active rows in each region.\n\n' + table, { EU: 37, US: 40 }],
  ['json', only + 'Key top: the id of the active row with the most seats that is not on the team plan.\n\n' + table, { top: 101 }],
  ['json', only + 'Keys free, pro, team: the number of rows on each plan, including inactive rows.\n\n' + table, { free: 1, pro: 3, team: 2 }],
  ['json', only + 'Key ids: the unique integers from 8, 1, 2, 8, 13, 2 in descending order.', { ids: [13, 8, 2, 1] }],
  ['json', only + 'Key dates: rewrite these as YYYY-MM-DD in date order. 3 March 2026; 28 Feb 2026; March 1st, 2026.', { dates: ['2026-02-28', '2026-03-01', '2026-03-03'] }],
  ['json', only + 'Turn "name=Ada;roles=admin,editor;active=false" into an object with keys name (string), roles (array) and active (boolean).', { name: 'Ada', roles: ['admin', 'editor'], active: false }],
  ['json', only + 'Keys min, max and median for the numbers 7, 3, 12, 5.', { min: 3, max: 12, median: 6 }],
]

// Developers routinely strip a code fence, so one around the whole answer is allowed.
export function accepted(expected, text) {
  if (typeof text !== 'string') return false
  const clean = text.trim().replace(/^```\w*\n([\s\S]*?)\n?```$/, '$1').trim()
  try {
    return typeof expected === 'string' ? clean === expected : isDeepStrictEqual(JSON.parse(clean), expected)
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

// Reasoning counts as output, so leave room for it. Newer models reject a temperature setting.
export const MAX_OUTPUT = 4000
// Upper bound for one call: two characters per token is far denser than this English text.
export const ceiling = (price, prompt) => (prompt.length / 2 + 50) * price.input + MAX_OUTPUT * price.output

export async function run(model, repetitions, call, emit) {
  const rows = []
  for (let i=0; i<repetitions; i++) for (const [n,[task,prompt,expected]] of tasks.entries()) {
    for (let attempt=1; attempt<=2; attempt++) {
      const config = {model,max_tokens:MAX_OUTPUT,provider:{ require_parameters:true }}
      const at = new Date().toISOString()
      const start = performance.now()
      const result = await call({...config,messages:[{role:'user',content:prompt}]})
      const ms = performance.now()-start
      if (result.error || !result.choices?.length) throw Error('Incomplete provider response. Run aborted.')
      const u = result.usage
      const content = result.choices[0].message?.content ?? null
      const row = {at,task,trial:n+1+'-'+i,attempt,config,returnedModel:result.model ?? null,provider:result.provider ?? null,
        id:result.id ?? null,input:u?.prompt_tokens ?? null,output:u?.completion_tokens ?? null,
        reasoning:u?.completion_tokens_details?.reasoning_tokens ?? null,cost:u?.cost ?? null,ms,
        pass:accepted(expected,content),content}
      emit(row)
      rows.push(row)
      if (row.pass) break
    }
  }
  for (const task of new Set(tasks.map(t => t[0]))) emit({model,task,summary:summarize(rows.filter(r => r.task === task))})
  emit({model,summary:summarize(rows)})
}

/** Wraps a caller so that no request starts if its highest possible cost could pass the budget. */
export function withBudget(limit, prices, call) {
  let spent = 0
  return async body => {
    const most = ceiling(prices[body.model], body.messages[0].content)
    if (!(spent + most <= limit)) throw Error(`Stopped before the $${limit} budget. Spent $${spent.toFixed(4)}.`)
    const result = await call(body)
    spent += Number.isFinite(result.usage?.cost) ? result.usage.cost : most
    return result
  }
}

async function loadPrices(models) {
  const res = await fetch('https://openrouter.ai/api/v1/models', { signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw Error('Price list: HTTP ' + res.status)
  const { data } = await res.json()
  return Object.fromEntries(models.map(id => {
    const m = data.find(m => m.id === id)
    if (!m) throw Error('Unknown model ' + id)
    return [id, { input: Number(m.pricing.prompt), output: Number(m.pricing.completion) }]
  }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, n, ...rest] = process.argv.slice(2)
  const budget = mode === '--execute' ? Number(rest.shift()) : null
  if (!mode) console.log(JSON.stringify(tasks,null,2))
  else {
    if (!['--estimate','--execute'].includes(mode) || !Number.isInteger(+n) || +n < 1 || +n > 20 || !rest.length ||
      rest.some(m => !/^[\w.-]+\/[\w.-]+$/.test(m))) throw Error('Use --estimate reps model... or --execute reps budget model...')
    const prices = await loadPrices(rest)
    if (mode === '--estimate') {
      const rows = rest.map(id => {
        const p = prices[id]
        // Planning guess: four characters per token, 500 output tokens per answer, one retry in ten.
        const likely = tasks.reduce((a,[,q]) => a + q.length/4*p.input + 500*p.output, 0) * n * 1.1
        return { model: id, calls: tasks.length * n, likely: +likely.toFixed(3), most: +(tasks.reduce((a,[,q]) => a + ceiling(p,q), 0) * n * 2).toFixed(2) }
      })
      console.table(rows)
      console.log('Likely total $' + rows.reduce((a,r) => a + r.likely, 0).toFixed(2))
    } else {
      const key = process.env.OPENROUTER_API_KEY
      if (!key || !(budget > 0 && budget <= 100)) throw Error('Set OPENROUTER_API_KEY and a budget from 1 to 100 dollars')
      const call = withBudget(budget, prices, async body => {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions',{
          method:'POST',redirect:'error',signal:AbortSignal.timeout(120000),
          headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),
        })
        if (!res.ok) throw Error('HTTP '+res.status+'. Stopped without retry.')
        return res.json()
      })
      for (const model of rest) await run(model,+n,call,row => console.log(JSON.stringify(row)))
    }
  }
}
