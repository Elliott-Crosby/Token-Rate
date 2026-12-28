import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { baskets, priceIndex, workloadCost } from '../src/lib/price-index.mjs'
import workloads from '../src/lib/workloads.json' with { type: 'json' }
import { validateBlogPost } from './_lib/validate-blog-post.mjs'

const money = n => '$' + Number(n.toFixed(6))
const day = s => s.at.slice(0,10)
const signed = n => (n > 0 ? '+' : '') + n.toFixed(2) + '%'

export function monthlyReport(log, catalog, news, corrections = [], baseline = false) {
  const last = log.samples.at(-1)
  if (!last || last.at !== catalog.checkedAt || last.source !== 'https://openrouter.ai/api/v1/models') return null
  const date = day(last)
  const month = date.slice(0,7)
  const period = log.samples.filter(s => s.at.startsWith(month))
  const start = period[0]
  if (period.length < (baseline ? 2 : 20) || period.some(s => s.source !== last.source)) return null
  const eligible = catalog.models.filter(m => !m.id.includes(':') && !m.request && m.inputs.includes('text')
    && m.outputs.join() === 'text' && m.context >= 13500 && m.maxOutput >= 1500
    && !corrections.some(c => c.day === date && c.id === m.id))
  if (eligible.length < 5) return null
  const series = priceIndex(log.samples,corrections)
  const rows = baskets.map(key => {
    const first = series.find(r => r.key === key && r.at === start.at)
    const end = series.find(r => r.key === key && r.at === last.at)
    const sorted = eligible.map(m => ({ m, cost: workloadCost(last.values[m.id],key) })).sort((a,b) => a.cost-b.cost)
    return { first,end,winner:sorted[0],key }
  })
  if (rows.some(r => !r.first.mean || !r.end.mean)) return null
  const moves = Object.entries(last.values).flatMap(([id,pair]) => {
    const old = start.values[id]
    if (id.includes(':') || !old || old[2] !== pair[2] ||
        corrections.some(c => c.id === id && c.day >= day(start) && c.day <= date)) return []
    const a = workloadCost(old,'general'), b = workloadCost(pair,'general')
    return a === b ? [] : [{id,a,b,pct:100*(b/a-1)}]
  }).sort((a,b) => Math.abs(b.pct)-Math.abs(a.pct))
  const relevant = news.filter(e => e.verified <= date && (e.day.startsWith(month) ||
    (e.day > date && Date.parse(e.day)-Date.parse(date) <= 90*86400000)))
  if (!baseline && !moves.some(m => Math.abs(m.pct) >= 5) && !relevant.some(e => e.day.startsWith(month))) return null
  const events = kind => log.events.filter(e => e.at.startsWith(month) && !e.id.includes(':') && e.kind === kind).map(e => e.id)
  const label = new Date(date).toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})
  const table = rows.map(({key,first,end,winner}) => {
    const w = workloads[key]
    return [w.label, w.input + ' / ' + w.output, money(first.mean),money(end.mean), money(end.median),winner.m.name,money(winner.cost)]
  })
  const [general] = rows
  const delta = r => 100 * (r.end.mean / r.first.mean - 1)
  const largest = [...rows].sort((a,b) => Math.abs(delta(b))-Math.abs(delta(a)))[0]
  const sections = [
    {heading:'What changed for a fixed workload',
      body:`The largest proportional move in our fixed basket was for ${workloads[largest.key].label.toLowerCase()} (${signed(delta(largest))}). At one million calls that changes the estimate by ${money(Math.abs(largest.end.mean-largest.first.mean)*100)}. The general market median went from ${money(general.first.median)} to ${money(general.end.median)}. Listings can enter or leave that median. Use the fixed series for budget changes on unchanged models.\n\n` +
        moves.slice(0,3).map(m => `${m.id} moved from ${money(m.a)} to ${money(m.b)} per 10,000 general calls (${signed(m.pct)}).`).join(' ')},
    {heading:'Which listings were cheapest?',
      body:`We priced 10,000 uncached calls on ${eligible.length} paid, unsuffixed text-output listings with text input, no listed request fee, at least 13,500 context and 1,500 output tokens. The table shows one minimum per workload on ${date}, with ties resolved by catalog order. We did not test quality or latency. [Compare the extraction workload](/tools/compare-prices?workload=extraction&requests=10000&models=${[...new Set(rows.map(r => r.winner.m.slug))].join(',')}) and check [cost per accepted task](/blog/comparisons/compare-ai-models-cost-per-successful-task) before switching.`},
    {heading:'New and removed listings',
      body:`We observed ${events('Listed').length} new unsuffixed listings and ${events('Removed').length} confirmed removals. ` +
        ['Listed','Removed'].filter(k => events(k).length).map(k => k + ' examples include ' + events(k).slice(0,3).join(', ') + '.').join(' ') +
        ' A removal requires two missing checks. Only provider notices establish retirement dates.'},
    ...[false,true].flatMap(upcoming => {
      const items = relevant.filter(e => (e.day > date) === upcoming)
      return items.length ? [{heading:upcoming ? 'Confirmed dates ahead' : 'Provider announcements',
        body:items.map(e => e.day + ' · ' + e.text).join('\n\n')}] : []
    }),
    {heading:'Coverage and method',
      body:`This report uses ${period.length} daily observations from ${day(start)} through ${date} UTC. ${baseline ? 'This partial month establishes a baseline. There is no previous month to compare. ' : ''}The fixed mean uses the same five revisions on both dates. Market medians use all positive unsuffixed base quotes. For each listing multiply input and output counts by their respective USD rates per million, add, then divide by 100 for 10,000 calls. See the [AI API Price Index](/changes) for daily values, CSV and eligibility details.`},
  ]
  return { slug:'ai-price-report-' + month, category:'comparisons',kind:'guide',publishedAt:date,pricingAsOf:date,
    title:label + ' AI API price report' + (baseline ? ' · Baseline' : ''),
    description:`From ${day(start)} to ${date}, the fixed cost of 10,000 general calls moved from ${money(general.first.mean)} to ${money(general.end.mean)}. Compare five workloads and the lowest quotes.`,
    readTime:'3 min read', faq:[], sections,
    comparison:{ caption:'OpenRouter · USD for 10,000 calls · Fixed mean at start and end, market median and minimum at end',
      columns:['Workload','In / out','Start','End','Median','Lowest listing','Cost'], rows:table },
    sources:[{label:'OpenRouter model catalog',url:last.source}, ...relevant.map(e => ({label:e.kind+' · '+e.day,url:e.source}))],
    relatedSlugs:['workload-cost-benchmarks','text-workload-price-report'] }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const load = p => JSON.parse(readFileSync(p + '.json','utf8'))
  const now = new Date().toISOString().slice(0,10)
  const catalog = load('src/lib/catalog')
  const baseline = process.argv.includes('--baseline')
  const end = new Date(Date.parse(now)+86400000).getUTCDate() === 1
  if (catalog.checkedAt.startsWith(now) && (baseline || end || process.argv.includes('--draft'))) {
    const report = monthlyReport(load('content/history'),catalog,load('content/provider-events'),load('content/price-corrections'),baseline)
    if (report) {
      const file = report.slug + '.json'
      const target = 'content/blog-drafts/' + file
      const errors = validateBlogPost(file,report)
      if (errors.length) throw Error(errors.join(', '))
      if (!existsSync('content/blog/'+file) && !existsSync(target)) {
        writeFileSync(target, JSON.stringify(report,null,2)+'\n',{flag:'wx'})
        console.log('Queued for review',file)
      }
    }
  }
}
