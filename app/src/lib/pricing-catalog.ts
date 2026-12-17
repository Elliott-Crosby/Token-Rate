import { unstable_cache } from 'next/cache'
import type { ProviderGroup, ModelPricing } from './types'
import { ALL_MODELS, PROVIDER_PREFIXES } from './models'
import { getQualityMap, lookupQuality } from './quality-index'

interface OpenRouterModel {
  id: string
  name: string
  pricing?: { prompt?: string; completion?: string }
  context_length?: number
  created?: number // unix seconds — release date, used for "newest first" sort
}

// Speed/preview tiers and dated snapshots — kept in the list but pushed below the
// primary models so the "most popular" sort surfaces the real flagship, not a
// pricier "(Fast)" variant or an old dated checkpoint.
function isVariantModel(id: string, name: string): boolean {
  const s = `${id} ${name}`.toLowerCase()
  if (/\(fast\)|\bfast\b|preview|beta|experimental|\bexp\b|online|nitro|thinking|latest/.test(s)) return true
  if (/-20\d{2}(-\d{2})*\b/.test(id)) return true // dated snapshots: -2024-08-06, -2025
  if (/-\d{4}\b/.test(id)) return true            // -2407, -0125, -2501
  return false
}

// Derived from the single source of truth in models.ts so the live calculator
// always covers exactly the providers the catalogue knows about.
const PROVIDER_MAP: { prefix: string; label: string }[] = PROVIDER_PREFIXES.map((p) => ({
  prefix: p.prefix,
  label: p.name,
}))

// Cache the timestamp with the rates so a cache hit keeps the original check time.
const getLivePricingCatalog = unstable_cache(
  async () => {
    const [{ models, checkedAt }, qualityMap] = await Promise.all([
      fetch('https://openrouter.ai/api/v1/models', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      }).then(async response => {
        if (!response.ok) throw new Error(`OpenRouter ${response.status}`)
        const json: { data: OpenRouterModel[] } = await response.json()
        return { models: json.data, checkedAt: new Date().toISOString() }
      }),
      getQualityMap(),
    ])

    const groups: Record<string, ModelPricing[]> = {}
    const seen: Record<string, Set<string>> = {}
    PROVIDER_MAP.forEach(({ label }) => { groups[label] = []; seen[label] = new Set() })

    for (const m of models) {
      const entry = PROVIDER_MAP.find(({ prefix }) => m.id.startsWith(prefix))
      if (!entry) continue

      if (!m.pricing?.prompt || !m.pricing?.completion) continue
      const input = parseFloat(m.pricing.prompt)
      const output = parseFloat(m.pricing.completion)
      if (!Number.isFinite(input) || !Number.isFinite(output) || input <= 0 || output <= 0) continue

      const name = m.name.replace(/^[^:]+:\s*/i, '')
      if (seen[entry.label].has(name)) continue
      seen[entry.label].add(name)

      const quality = lookupQuality(qualityMap, m.id, name)
      groups[entry.label].push({
        id: m.id,
        name,
        provider: entry.label,
        inputPricePerToken: input,
        outputPricePerToken: output,
        contextLength: m.context_length,
        qualityIndex: quality?.score,
        qualitySource: quality?.source,
        isVariant: isVariantModel(m.id, name),
        created: m.created,
      })
    }

    // Dedupe by label — a provider can map from more than one id-prefix
    // (e.g. ByteDance ships under both bytedance/ and bytedance-seed/).
    const emitted = new Set<string>()
    const providerGroups = PROVIDER_MAP.filter(({ label }) => {
      if (emitted.has(label) || groups[label].length === 0) return false
      emitted.add(label)
      return true
    }).map(({ label }) => ({
      name: label,
      models: groups[label].sort((a, b) => b.inputPricePerToken - a.inputPricePerToken),
    }))
    if (!providerGroups.length) throw new Error('No eligible live models')
    return { providerGroups, checkedAt }
  },
  ['openrouter-pricing-catalog'],
  { revalidate: 3600 },
)

export async function getPricingCatalog(): Promise<{ providerGroups: ProviderGroup[]; pricingLive: boolean; checkedAt: string | null }> {
  try {
    return { ...await getLivePricingCatalog(), pricingLive: true }
  } catch {
    const groups = new Map<string, ModelPricing[]>()
    for (const model of ALL_MODELS) {
      if (model.inputPricePerMillion <= 0 || model.outputPricePerMillion <= 0) continue
      const rows = groups.get(model.provider) ?? []
      rows.push({
        id: model.slug,
        name: model.name,
        provider: model.provider,
        inputPricePerToken: model.inputPricePerMillion / 1_000_000,
        outputPricePerToken: model.outputPricePerMillion / 1_000_000,
        contextLength: model.contextWindow,
        qualityIndex: model.qualityIndex,
        qualitySource: model.qualitySource,
      })
      groups.set(model.provider, rows)
    }
    return { providerGroups: Array.from(groups, ([name, models]) => ({ name, models })), pricingLive: false, checkedAt: null }
  }
}
