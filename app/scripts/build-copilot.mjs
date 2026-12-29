// Refresh GitHub Copilot token rates and credit allowances from GitHub Docs (CC BY 4.0).
// On any parsing problem this exits non-zero and leaves the last good snapshot in place.
import { writeFileSync } from 'node:fs'
import { apiUrl, docsUrl, PAGES, parsePlans, parseRates } from './_lib/copilot.mjs'

const get = async page => {
  const response = await fetch(apiUrl(page), { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw Error(`${page} returned ${response.status}`)
  return response.text()
}
const [rates, individuals, organizations] = await Promise.all(Object.keys(PAGES).map(get))
const snapshot = {
  checkedAt: new Date().toISOString().slice(0, 10),
  sources: { rates: docsUrl('rates'), individuals: docsUrl('individuals'), organizations: docsUrl('organizations') },
  plans: parsePlans(individuals, organizations),
  models: parseRates(rates),
}
writeFileSync('content/copilot-rates.json', JSON.stringify(snapshot, null, 2) + '\n')
console.log(snapshot.models.length, 'Copilot models,', snapshot.plans.length, 'plans')
