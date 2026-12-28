import type { ProviderGroup } from './types'
import { ALL_MODELS, PROVIDERS } from './models'
import { checkedAt } from './catalog.json'

export function getPricingCatalog() {
  const providerGroups: ProviderGroup[] = PROVIDERS.map(creator => ({
    name: creator.name,
    models: ALL_MODELS.filter(m => m.creator === creator.slug).map(m => ({
      id: m.id, slug: m.slug, name: m.name, provider: m.provider,
      inputPricePerToken: m.input / 1e6, outputPricePerToken: m.output / 1e6,
      bands: m.bands, maxOutput: m.maxOutput, contextLength: m.context ?? undefined, qualityIndex: m.qualityIndex,
      isVariant: m.variant, created: m.created ?? undefined,
    })),
  })).filter(group => group.models.length)
  return { checkedAt, providerGroups }
}
