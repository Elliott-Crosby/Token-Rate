import workloads from './workloads.json' with { type: 'json' }
import { tokenCost } from './token-cost.mjs'

export const baskets = ['general','support','coding','extraction','agent']
export const fixed = ['openai/gpt-6-luna','anthropic/claude-haiku-5.5','google/gemini-4-carbon',
  'deepseek/deepseek-v4-pro','qwen/qwen3-32b']

export function workloadCost(pair, key) {
  const w = workloads[key]
  return tokenCost(w.input,w.output,pair[0],pair[1]) * 10000
}

// Freeze revisions at inception. Never shrink the basket or bridge a source change.
export function priceIndex(samples, corrections = []) {
  const first = samples[0]
  const rows = []
  const inception = new Map()
  for (const sample of samples) {
    const eligible = Object.entries(sample.values).filter(([id,pair]) =>
      sample.source === first.source && !id.includes(':') && pair[0] > 0 && pair[1] > 0 &&
      !corrections.some(c => c.id === id && c.day === sample.at.slice(0,10)))
    const stable = eligible.filter(([id,pair]) => fixed.includes(id) && pair[2] === first.values[id]?.[2])
    for (const key of baskets) {
      const costs = eligible.map(([,pair]) => workloadCost(pair,key)).sort((a,b) => a-b)
      const n = costs.length
      const median = n ? (costs[Math.floor((n-1)/2)] + costs[Math.floor(n/2)]) / 2 : null
      const mean = stable.length === fixed.length ? stable.reduce((a,[,p]) => a + workloadCost(p,key),0) / fixed.length : null
      if (sample === first) inception.set(key,mean)
      const base = inception.get(key)
      rows.push({ at: sample.at, key, mean, index: mean != null && base ? 100*mean/base : null, median, n })
    }
  }
  return rows
}

export function indexCsv(rows) {
  return ['observed_utc,workload,input,output,calls,fixed_mean_usd,index_base_100,market_median_usd,listings',
    ...rows.map(({at,key,mean,index,median,n}) => [at,key,workloads[key].input,workloads[key].output,
      10000,mean,index,median,n].join(','))].join('\r\n') + '\r\n'
}
