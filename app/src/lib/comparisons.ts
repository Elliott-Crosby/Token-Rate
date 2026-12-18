import { ALL_MODELS, getModelBySlug, type ModelData } from './models'
import topics from './comparison-topics.json'
import { tokenCost } from './token-cost.mjs'
import { formatMoney } from './conversions'

export const getComparisonModels = (topic: { modelSlugs: string[] }) =>
  topic.modelSlugs.map(getModelBySlug).filter((m): m is ModelData => !!m)
export const exampleCost = (m: ModelData) => tokenCost(1000, 300, m.input, m.output)

const standard = ALL_MODELS.filter(m => !m.id.includes(':') && !m.request)
const groups: Record<string, ModelData[]> = {
  'cheapest-ai-models': [...standard].sort((a, b) => exampleCost(a) - exampleCost(b)).slice(0, 10),
  'long-context-models-compared': [...standard].sort((a,b) => (b.context ?? 0) - (a.context ?? 0)).slice(0, 10),
  'reasoning-models-compared': standard.filter(m => m.tier === 'reasoning').slice(0, 10),
  'best-models-for-coding': standard.filter(m => /cod(e|ing)|coder/i.test(m.name)).slice(0, 10),
}

export const ALL_COMPARISONS = topics.map(topic => {
  const models = groups[topic.slug] ?? getComparisonModels(topic)
  const missing = groups[topic.slug] ? [] : topic.modelSlugs.filter(s => !getModelBySlug(s))
  const costs = models.map(m => `${m.name} ${formatMoney(exampleCost(m))}`)
  const description = missing.length ? 'Some original listings no longer have a current quote. Only available rates are shown.'
    : `OpenRouter token costs for ${models.length} listings at 1,000 input and 300 output tokens per request.`
  return {
    ...topic, description, modelSlugs: models.map(m => m.slug), missing,
    verdict: costs.join(' · '), updatedAt: models.map(m => m.updatedAt).sort().at(-1),
    noIndex: models.length < 2,
  }
})
export const getComparisonBySlug = (slug: string) => ALL_COMPARISONS.find(c => c.slug === slug)
