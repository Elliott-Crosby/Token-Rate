import creators from '../../src/lib/creators.json' with { type: 'json' }

export const source = 'https://openrouter.ai/api/v1/models'

export async function fetchData(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { Accept: 'application/json' } })
  if (!response.ok) throw Error(`HTTP ${response.status} from ${url}`)
  const data = await response.json()
  return { data, checkedAt: new Date().toISOString() }
}

const limit = n => Number.isSafeInteger(n) && n > 0 ? n : null

export function perMillion(value) {
  if (!/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(String(value))) return null
  const rate = Number(value) * 1e6
  return Number.isFinite(rate) ? Number(rate.toPrecision(15)) : null
}

export function rates(p) {
  const input = perMillion(p?.prompt)
  const output = perMillion(p?.completion)
  if (!(input > 0 && output > 0)) return null
  return {
    input, output, read: perMillion(p.input_cache_read), write: perMillion(p.input_cache_write),
    write1h: perMillion(p.input_cache_write_1h),
    tiered: !!p.overrides?.length,
    request: Number(p.request) > 0 ? Number(p.request) : null,
  }
}

function identity({ id, slug, name }) { return { id, slug, name } }

// Preserve every assigned URL across removals, collisions and relistings.
export function normalize(data, checkedAt, previous) {
  if (!Array.isArray(data) || !data.length) throw Error('Empty model feed')
  const old = new Map(previous.models.map(m => [m.id, m]))
  const known = new Map([...previous.retired, ...previous.models].map(m => [m.id, identity(m)]))
  const reserved = new Set(Array.from(known.values(), m => m.slug))
  const seen = new Set()
  const models = []
  for (const m of data) {
    if (!m?.id || typeof m.id !== 'string' || seen.has(m.id)) throw Error('Invalid or duplicate model ID')
    seen.add(m.id)
    const creator = creators.find(c => c.prefixes.some(p => m.id.startsWith(p)))
    if (!creator) continue
    if (old.has(m.id) && !m.architecture?.output_modalities?.includes('text') && old.get(m.id).outputs?.includes('text')) throw Error('Missing text metadata for ' + m.id)
    const price = rates(m.pricing)
    if (!price) {
      if (old.has(m.id)) throw Error(`Invalid rates for ${m.id}`)
      continue
    }
    if (!/^[\w.-]+\/[\w.:-]+$/.test(m.id) || !m.name?.trim()) throw Error(`Invalid model ${m.id}`)
    const [base, suffix] = m.id.split(':')
    const billing = suffix === 'batch' ? 'Batch' : 'Standard'
    const variant = !!suffix || /-(?:fast|preview|beta|exp|experimental|online|nitro|thinking|latest|\d{4}|\d{8})(?:-|$)/.test(base)
    const name = m.name.replace(/^[^:]+:\s*/, '').trim()
    const simple = m.id.split('/')[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    let slug = known.get(m.id)?.slug
    if (!slug) {
      slug = reserved.has(simple) ? creator.slug + '-' + simple : simple
      if (!slug || reserved.has(slug)) throw Error(`Slug conflict for ${m.id}`)
      reserved.add(slug)
    }
    const score = m.benchmarks?.artificial_analysis?.intelligence_index
    const record = {
      id: m.id, slug, name: suffix && !name.toLowerCase().includes(suffix) ? `${name} (${suffix})` : name,
      creator: creator.slug, canonical: m.canonical_slug || m.id, billing, variant,
      ...price,
      ...(m.pricing.overrides?.length ? {
        bands: m.pricing.overrides.flatMap(o => {
          const band = rates(o)
          return band && limit(o.min_prompt_tokens) ? [{ threshold: o.min_prompt_tokens,
            input: band.input, output: band.output, read: band.read, write: band.write }] : []
        }).sort((a,b) => a.threshold - b.threshold),
      } : {}),
      context: limit(m.context_length), maxOutput: limit(m.top_provider?.max_completion_tokens),
      created: limit(m.created), quality: Number.isFinite(score) && score >= 0 ? score : null,
      inputs: m.architecture?.input_modalities ?? [], outputs: m.architecture?.output_modalities ?? [],
    }
    const prior = old.get(m.id)
    const unchanged = prior && Object.keys(record).every(k => JSON.stringify(prior[k]) === JSON.stringify(record[k]))
    models.push({ ...record, updatedAt: unchanged ? prior.updatedAt : checkedAt })
    known.delete(m.id)
  }
  if (!models.length || models.length < old.size * 0.9) throw Error('Incomplete feed, refusing replacement')
  for (const creator of new Set(previous.models.map(m => m.creator))) {
    if (previous.models.filter(m => m.creator === creator).length >= 3 && !models.some(m => m.creator === creator)) throw Error('Missing creator ' + creator)
  }
  return {
    checkedAt, source, models: models.sort((a,b) => a.id.localeCompare(b.id)),
    retired: [...known.values()].sort((a,b) => a.slug.localeCompare(b.slug)),
  }
}
