import catalog from './catalog.json'
import creators from './creators.json'
import { detectTier } from './tier'

export const MODELS_UPDATED_AT = catalog.checkedAt.slice(0, 10)
export const PROVIDERS = creators
export const getProviderBySlug = (slug: string) => creators.find(c => c.slug === slug)
export const RETIRED = catalog.retired

// Keep provider/providerSlug as the legacy creator keys used by /providers and search.
export const ALL_MODELS = catalog.models.map(m => ({
  ...m,
  bands: ('bands' in m ? m.bands : undefined) as import('./scenario.mjs').Quote['bands'],
  provider: getProviderBySlug(m.creator)!.name,
  providerSlug: m.creator,
  inputPricePerMillion: m.input,
  outputPricePerMillion: m.output,
  contextWindow: m.context,
  outputLimit: m.maxOutput,
  tier: detectTier(m.name),
  qualityIndex: m.quality ?? undefined,
}))
export type ModelData = typeof ALL_MODELS[number]
// Send only the public fields used by the simple calculators to the browser.
export const calculatorRates = ALL_MODELS.map(({ name, slug, provider, input, output, context, maxOutput, bands }) =>
  ({ name, slug, provider, input, output, context, maxOutput, bands }))
export type CalculatorRates = typeof calculatorRates
export const getModelBySlug = (slug: string) => ALL_MODELS.find(m => m.slug === slug)
export const getModelsByProvider = (slug: string) => ALL_MODELS.filter(m => m.creator === slug)
export function getRelatedModels(model: ModelData) {
  return getModelsByProvider(model.creator)
    .filter(m => m.slug !== model.slug)
    .sort((a, b) => Number(b.canonical === model.canonical) - Number(a.canonical === model.canonical)
      || Math.abs(a.input - model.input) - Math.abs(b.input - model.input))
    .slice(0, 3)
}
