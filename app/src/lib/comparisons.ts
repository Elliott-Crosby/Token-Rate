import { ALL_MODELS, getModelBySlug, type ModelData } from './models'
import topics from './comparison-topics.json'
import { tokenCost } from './token-cost.mjs'
import { formatMoney } from './conversions'

export const getComparisonModels = (topic: { modelSlugs: string[] }) =>
  topic.modelSlugs.map(getModelBySlug).filter((m): m is ModelData => !!m)
export const exampleCost = (m: ModelData) => tokenCost(1000, 300, m.input, m.output)

const standard = ALL_MODELS.filter(m => !m.id.includes(':') && !m.request
  && (m.context == null || m.context >= 1300) && (m.maxOutput == null || m.maxOutput >= 300))
const byCost = (a: ModelData, b: ModelData) => exampleCost(a) - exampleCost(b)
const groups: Record<string, ModelData[]> = {
  'cheapest-ai-models': [...standard].sort(byCost).slice(0, 10),
  'long-context-models-compared': [...standard].sort((a,b) => (b.context ?? 0) - (a.context ?? 0)).slice(0, 10),
  'reasoning-models-compared': standard.filter(m => m.tier === 'reasoning').sort(byCost).slice(0, 10),
  'best-models-for-coding': standard.filter(m => /cod(e|ing)|coder/i.test(m.name)).sort(byCost).slice(0, 10),
}

const groupDescriptions: Record<string, string> = {
  'cheapest-ai-models': 'Compare the lowest OpenRouter base costs for 1,000 input and 300 output tokens. Change the token mix to see how this shortlist ranks for your workload.',
  'long-context-models-compared': 'Compare the largest listed context windows and estimate the cost of long prompts. Check tiered rates before budgeting.',
  'reasoning-models-compared': 'Compare models with reasoning labels in their names. Include billed thinking tokens in your output count to estimate monthly spend.',
  'best-models-for-coding': 'Compare API prices for models with code or coding in their names. Try a large source file as input and a short patch as output.',
  'open-source-vs-proprietary-llms': 'Compare hosted open-weight and proprietary API rates for the same workload. Self-hosting and hardware costs are excluded.',
}

export function workloadQuote({ slug, name, input, output, context, maxOutput, bands }: ModelData) {
  return { slug, name, input, output, context, maxOutput, bands }
}

export const ALL_COMPARISONS = topics.map(topic => {
  const models = groups[topic.slug] ?? getComparisonModels(topic)
  const missing = groups[topic.slug] ? [] : topic.modelSlugs.filter(s => !getModelBySlug(s))
  const [a, b] = models
  const description = groupDescriptions[topic.slug] ?? (a && b
    ? `For 1,000 input and 300 output tokens, ${a.name} costs ${formatMoney(exampleCost(a))} and ${b.name} costs ${formatMoney(exampleCost(b))} at OpenRouter base rates.`
    : `${topic.title} has fewer than two current quotes. Only available rates are shown.`)
  return {
    ...topic, description, modelSlugs: models.map(m => m.slug), missing,
    updatedAt: models.map(m => m.updatedAt).sort().at(-1),
    noIndex: models.length < 2,
  }
})
export function comparisonLinks(slugs: string[]) {
  const selected = new Set(slugs)
  return ALL_COMPARISONS.filter(c => !c.noIndex && c.modelSlugs.some(slug => selected.has(slug)))
    .slice(0, 4).map(c => ({ href: '/compare/' + c.slug, label: c.title }))
}

export const getComparisonBySlug = (slug: string) => ALL_COMPARISONS.find(c => c.slug === slug)
