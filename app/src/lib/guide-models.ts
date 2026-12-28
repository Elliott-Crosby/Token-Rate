import { getModelBySlug, type ModelData } from './models'

// Only evergreen tutorials get current examples. Dated reports retain their own quotes.
const examples: Record<string, string[]> = {
  'claude-api-pricing-guide-2026': ['claude-haiku-5-5', 'claude-sonnet-5-6', 'claude-opus-5-6'],
  'openai-api-pricing-guide-2026': ['gpt-6-luna', 'gpt-6-2-sol', 'gpt-6-3-astra'],
  'how-ai-api-pricing-works': ['claude-sonnet-5-6', 'gemini-4-hydrogen', 'gpt-6-3-astra'],
  'tokens-to-dollars-conversion': ['gpt-4o-mini', 'claude-haiku-5-5', 'gemini-3-5-flash'],
}

export function guideModels(slug: string) {
  return (examples[slug] ?? []).map(getModelBySlug).filter((m): m is ModelData => !!m && !m.variant)
}
