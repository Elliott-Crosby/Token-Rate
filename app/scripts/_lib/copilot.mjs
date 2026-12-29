import assert from 'node:assert/strict'

const DOCS = 'https://docs.github.com/en/copilot/'
const API = 'https://docs.github.com/api/article/body?pathname=/en/copilot/'
export const PAGES = {
  rates: 'reference/copilot-billing/models-and-pricing',
  individuals: 'concepts/billing-and-usage/individuals/billing',
  organizations: 'concepts/billing-and-usage/organizations-and-enterprises/billing',
}
export const docsUrl = page => DOCS + PAGES[page]
export const apiUrl = page => API + PAGES[page]

const cells = line => line.trim().slice(1, -1).split('|').map(c => c.replace(/\[\^[^\]]+\]/g, '').trim())
const usd = value => {
  if (/^not applicable$/i.test(value)) return null
  const match = value.match(/^\$(\d+(?:\.\d+)?)$/)
  assert.ok(match, 'Unexpected Copilot price: ' + value)
  return Number(match[1])
}
const threshold = value => {
  const match = value.match(/^> (\d+)K$/)
  assert.ok(match, 'Unexpected Copilot threshold: ' + value)
  return Number(match[1]) * 1000
}

function tables(markdown) {
  const found = []
  let heading = ''
  let rows = null
  for (const line of markdown.split(/\r?\n/)) {
    if (/^#{2,4} /.test(line)) heading = line.replace(/^#+ /, '').trim()
    if (!line.trim().startsWith('|')) { rows = null; continue }
    const row = cells(line)
    if (!rows) { rows = []; found.push({ heading, columns: row, rows }); continue }
    if (row.every(c => /^:?-+:?$/.test(c)) || row.every(c => !c)) continue
    rows.push(Object.fromEntries(found.at(-1).columns.map((c, i) => [c, row[i]])))
  }
  return found
}

export function parseRates(markdown) {
  assert.match(markdown, /1 AI credit = \$0\.01 USD/, 'Copilot credit value changed')
  const models = new Map()
  for (const { heading, columns, rows } of tables(markdown)) {
    if (!['Model', 'Input', 'Cached input', 'Output'].every(c => columns.includes(c))) continue
    for (const row of rows) {
      const rate = { input: usd(row.Input), cached: usd(row['Cached input']),
        write: row['Cache write'] ? usd(row['Cache write']) : null, output: usd(row.Output) }
      assert.ok(rate.input > 0 && rate.output > 0 && rate.cached != null && rate.cached <= rate.input, 'Bad Copilot rate: ' + row.Model)
      if (row.Tier === 'Long context') {
        assert.ok(models.has(row.Model), 'Long tier before default: ' + row.Model)
        models.get(row.Model).long = { threshold: threshold(row['Threshold (input tokens)']), ...rate }
      } else {
        assert.ok(!models.has(row.Model), 'Duplicate Copilot model: ' + row.Model)
        models.set(row.Model, { name: row.Model, creator: heading, ...rate, long: null })
      }
    }
  }
  assert.ok(models.size >= 10, 'Too few Copilot models: ' + models.size)
  return [...models.values()]
}

const count = value => {
  const n = Number(value.replaceAll(',', ''))
  assert.ok(Number.isSafeInteger(n) && n > 0, 'Unexpected credit allowance: ' + value)
  return n
}

export function parsePlans(individuals, organizations) {
  const rowsWith = (markdown, column) => tables(markdown).find(t => t.columns.includes(column))?.rows ?? []
  const plans = [
    ...rowsWith(individuals, 'Total monthly AI credits').map(r => ({ name: r.Plan, credits: count(r['Total monthly AI credits']), perUser: false })),
    ...rowsWith(organizations, 'Total AI credits per user per month').map(r => ({ name: r.Plan, credits: count(r['Total AI credits per user per month']), perUser: true })),
  ]
  assert.ok(plans.length >= 5, 'Copilot plan tables changed')
  return plans
}
