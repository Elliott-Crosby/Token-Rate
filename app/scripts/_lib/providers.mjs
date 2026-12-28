import schedules from '../../content/scheduled-prices.json' with { type: 'json' }
import { fetchData, rates, source } from './catalog.mjs'

export const directSource = 'https://models.dev/api.json'
const directCreators = new Set(['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'xai'])
export const endpointUrl = id => source + '/' + id + '/endpoints'

export function directRows(models, data, checkedAt) {
  const rows = []
  for (const m of models) {
    if (!directCreators.has(m.creator) || m.id.includes(':')) continue
    const id = m.id.split('/')[1]
    const model = data[m.creator]?.models?.[id]
    const c = model?.cost
    if (model?.id !== id || !c || ![c.input, c.output].every(n => Number.isFinite(n) && n > 0)) continue
    const cache = n => Number.isFinite(n) && n >= 0 ? n : null
    rows.push({
      id: m.id, channel: 'Direct', route: m.creator, provider: data[m.creator].name,
      modelId: id, name: model.name, source: directSource, checkedAt, billing: 'Standard',
      input: c.input, output: c.output, read: cache(c.cache_read), write: cache(c.cache_write),
      write1h: null, request: null, tiered: !!(c.tiers || c.context_over_200k),
      status: model.status || '', quantization: '',
    })
  }
  if (!rows.length) throw Error('Missing direct catalog')
  return rows
}

export function endpoints(m, data, checkedAt) {
  if (data?.id !== m.id || !Array.isArray(data.endpoints)) throw Error('Endpoint identity mismatch')
  return data.endpoints.flatMap(e => {
    const cost = rates(e.pricing)
    if (!cost || e.model_id !== m.id || !e.provider_name || !e.tag || e.status !== 0) return []
    return [{
      id: m.id, channel: 'OpenRouter', provider: e.provider_name, route: e.tag, modelId: e.model_id,
      source: endpointUrl(m.id), checkedAt, billing: e.service_tier || m.billing,
      quantization: e.quantization === 'unknown' ? '' : e.quantization, ...cost,
    }]
  })
}

// Suppress premature community changes. Official observations keep the actual review day.
export function applySchedules(rows, checkedAt) {
  return rows.map(r => {
    const schedule = schedules.find(s => s.id === r.id && r.channel === 'Direct')
    const rate = schedule?.rates.findLast(p => p.from <= checkedAt.slice(0,10))
    if (!rate || checkedAt.slice(0,10) > schedule.reviewAfter || (r.input === rate.input && r.output === rate.output && r.read === rate.read)) return r
    return { ...r, input:rate.input, output:rate.output, read:rate.read, write:null,
      checkedAt:schedule.verified, source:schedule.source }
  })
}

// Optional lookups never overwrite a failed fetch with zero or a fresh timestamp.
export async function collectRoutes(models, prior = [], checkedAt = new Date().toISOString()) {
  const eligible = models.filter(m => !m.id.includes(':'))
  const active = new Set(eligible.map(m => m.id))
  const fallback = prior.filter(r => active.has(r.id))
  let rows = []
  try {
    const { data, checkedAt } = await fetchData(directSource)
    rows = directRows(eligible, data, checkedAt)
  } catch (e) {
    console.warn('Keeping previous direct observations', e.message)
    rows = fallback.filter(r => r.channel === 'Direct')
  }
  let failures = 0
  for (const m of eligible) {
    try {
      if (failures >= 10) throw Error('Too many failed endpoint requests')
      const { data, checkedAt } = await fetchData(endpointUrl(m.id))
      rows.push(...endpoints(m, data.data, checkedAt))
    } catch (error) {
      if (failures < 10) console.warn(m.id, error.message)
      failures++
      rows.push(...fallback.filter(r => r.id === m.id && r.channel === 'OpenRouter'))
    }
  }
  console.log(rows.length, 'routes;', failures, 'endpoint requests unavailable')
  return applySchedules(rows, checkedAt)
}
