import { tokenCost } from '../../src/lib/token-cost.mjs'
import { validateBlogPost } from './validate-blog-post.mjs'

const usd = n => '$' + n.toLocaleString('en-US', { useGrouping: false, minimumFractionDigits: 2, maximumFractionDigits: 10 })
const total = (m,i,o) => tokenCost(i,o,m.input,m.output)*10000
const clean = s => s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const valid = m => [m.input,m.output].every(n => Number.isFinite(n) && n > 0) &&
  !m.request && !m.id.includes(':') && m.context >= 10000 && m.maxOutput >= 2000 &&
  m.outputs.length === 1 && m.outputs[0] === 'text' && m.inputs.includes('text') && !/[\[\]<>]/.test(m.name)
const catalogSource = 'https://openrouter.ai/api/v1/models'

export function eligible(catalog, now) {
  const age = now - Date.parse(catalog.checkedAt)
  if (catalog.source !== catalogSource || !(age >= 0 && age < 48*3600000)) throw Error('Stale or unknown pricing source')
  const models = catalog.models.filter(valid)
  if (models.length < 5 || new Set(models.map(m => m.id)).size !== models.length) throw Error('Invalid report population')
  return models
}

export function rank(models, { queries, news }, events, now) {
  const recent = new Set(events.filter(e => ['Rate change','Listed'].includes(e.kind) &&
    now - Date.parse(e.at) <= 14*86400000).map(e => e.id))
  const match = (s,m) => (' ' + clean(s) + ' ').includes(' ' + clean(m.name) + ' ')
  const score = m => Number(recent.has(m.id))*10 + Number(news.some(n => match(n.title,m)))*6 +
    Math.min(5, queries.filter(q => match(q,m)).length)
  return models.map(m => ({ m, score: score(m) })).sort((a,b) => b.score-a.score || b.m.created-a.m.created)
    .map(x => x.m)
}

const link = m => `[${m.name}](/models/${m.slug})`
const source = { label: 'OpenRouter model catalog', url: catalogSource }
const workloads = [[8000,200],[1000,2000]]

function table(models, names, date) {
  return {
    caption: `Base USD rates per million tokens and total USD for 10,000 requests, observed ${date} UTC.`,
    columns: ['Listing','Input','Output','8,000 in / 200 out','1,000 in / 2,000 out'],
    rows: models.map((m,i) => [names[i],usd(m.input),usd(m.output),...workloads.map(([a,b]) => usd(total(m,a,b)))]),
  }
}

export function report(models, date) {
  const winners = workloads.map(([a,b]) => [...models].sort((x,y) => total(x,a,b)-total(y,a,b)).slice(0,5))
  const rows = [...new Set(winners.flat())]
  const [brief,long] = winners.map(list => list[0])
  const outputFraction = (m,i,o) => Math.round(100 * o*m.output / (i*m.input + o*m.output))
  return {
    slug: 'text-workload-price-report', category: 'comparisons', kind: 'guide', publishedAt: date,
    title: 'Text API cost report for extraction and long answers',
    description: `Compare base token charges across ${models.length} OpenRouter listings for two workloads with the same request count.`,
    readTime: '2 min read', sources: [source], faq: [],
    comparison: table(rows, rows.map(m => m.name), date),
    sections: [
      { heading: 'Extract a short answer from a long document',
        body: `At 8,000 input and 200 output tokens, ${link(brief)} is among the lowest-cost listings at ${usd(total(brief,8000,200))} for 10,000 requests. Output accounts for about ${outputFraction(brief,8000,200)}% of that amount. Removing 1,000 input tokens from every document saves ${usd(brief.input*10)} at this rate. Check that trimming preserves the evidence needed to extract the right answer.` },
      { heading: 'Generate a longer response',
        body: `At 1,000 input and 2,000 output tokens, ${link(long)} is among the lowest at ${usd(total(long,1000,2000))}. Output accounts for about ${outputFraction(long,1000,2000)}% of this bill. If the same task can be completed in 1,500 output tokens, the difference is ${usd(long.output*5)} per 10,000 requests. Count retries when comparing completed tasks.` },
      { heading: 'How to reproduce the comparison',
        body: `The table combines the five lowest estimates for each workload, listing each model once. We included priced text-output listings with documented limits of at least 10,000 context and 2,000 output tokens. We excluded suffixed routes and known per-request fees. Multiply each token count by its rate, add the products, then divide by a million and multiply by request count. Use the [monthly estimator](/tools/api-cost-estimator) to test your usage. Actual routing, caching, tool calls and long-context tiers can change the result.` },
    ],
  }
}

export function validateReport(post, models, date) {
  const errors = validateBlogPost(post.slug+'.json', post)
  if (errors.length || JSON.stringify(post) !== JSON.stringify(report(models,date))) throw Error('Report differs from computed data')
  for (const [name,input,output,first,second] of post.comparison.rows) {
    const m = models.find(row => row.name === name)
    if (!m || input !== usd(m.input) || output !== usd(m.output) || first !== usd(80*m.input+2*m.output) ||
      second !== usd(10*m.input+20*m.output)) throw Error('Report totals failed independent check')
  }
}

export function draft(a,b,date,provider) {
  const entries = provider ? [a,provider] : [a,b]
  const names = provider ? ['OpenRouter listing', provider.provider + ' via OpenRouter'] : [a.name,b.name]
  const [x,y] = entries
  const sections = workloads.map(([i,o],j) => {
    const amount = total(x,i,o)
    const other = total(y,i,o)
    const gap = Math.abs(amount-other)
    const cheaper = names[amount < other ? 0 : 1]
    const outcome = gap < 1e-8 ? 'The base token totals tie.' : `${cheaper} costs ${usd(gap)} less. ${j ? 'For a long-answer task, include any extra calls to finish truncated responses.' : 'Extra retries or fees above that amount erase the advantage.'}`
    const savings = j ? x.output*5 : x.input*10
    return { heading: j ? 'Long replies and revisions' : 'Document extraction',
      body: `With ${i.toLocaleString('en-US')} input and ${o.toLocaleString('en-US')} output tokens per call, 10,000 calls cost ${usd(amount)} for ${names[0]} and ${usd(other)} for ${names[1]}. ${outcome} ${j ? 'Reducing each response by 500 tokens' : 'Removing 1,000 repeated input tokens per request'} would save ${usd(savings)} for ${names[0]}. ${j ? 'Check that shorter replies still meet the acceptance criteria.' : 'Try removing repeated boilerplate first and compare the extracted fields on the same documents.'}` }
  })
  const sorted = [a.slug,b.slug].sort()
  const ratio = (y.input-x.input)/(x.output-y.output)
  const crossover = Number.isFinite(ratio) && ratio > 0 ? `The cost lines cross at about ${Number(ratio.toPrecision(4))} output tokens per input token. Calculate that threshold by dividing the difference in input prices by the reverse difference in output prices.` :
    'Changing the input-to-output ratio alone cannot reverse the order at these base prices.'
  return {
    slug: provider ? a.slug+'-route-costs' : sorted.join('-vs-')+'-workload-costs',
    category: provider ? 'providers' : 'comparisons', publishedAt: date, kind: 'guide', readTime: '2 min read',
    title: provider ? `${a.name} route costs on ${provider.provider} via OpenRouter` : `${a.name} vs ${b.name} for extraction and long answers`,
    description: provider ? 'Compare the catalog estimate with a specific inference route for the same model.' : 'How the output budget affects the cost of two text workloads at equal request volume.',
    comparison: table(entries,names,date), faq: [], sources: [source,...(provider ? [{label: 'OpenRouter endpoint pricing',url:provider.source}] : [])],
    sections: [
      {heading: 'What the estimate buys', body: provider ?
        `The ${link(a)} catalog quote is a starting point. The ${provider.route} endpoint runs the same listing through OpenRouter. A direct account has its own contract. Check the provider tag on a completed request before attributing the bill to this endpoint.` :
        `Start with the same prompts for ${link(a)} and ${link(b)}. The table holds the token counts fixed to isolate the rate difference. For a production decision, record the billable counts and accepted answers separately on each model.`},
      ...sections,
      {heading:'When the result changes',body: crossover + ' Use [the request calculator](/tools/token-to-usd) with observed counts. Include billed reasoning in output and price any cache reads, writes and tools separately. Divide the resulting bill by the number of acceptable responses.'},
    ],
  }
}
