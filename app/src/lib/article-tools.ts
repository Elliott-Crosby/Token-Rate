import type { Quote } from './scenario.mjs'
import type workloads from './workloads.json'

export type ArticleQuote = Quote & {
  name: string; slug: string; channel: 'Direct' | 'OpenRouter'; source: string; checkedAt: string; writeMinutes?: number
}
export const titles = {
  usd: 'Price a request', words: 'Estimate tokens from words', monthly: 'Estimate a monthly bill',
  cache: 'When does caching save money?', batch: 'Price a batch job', routing: 'Test a second attempt',
  context: 'Test the prompt threshold', success: 'Price an accepted result', user: 'Estimate monthly cost per user',
  migration: 'Compare direct and routed costs', reasoning: 'Include billed reasoning',
}
export type Tool = keyof typeof titles
export const embeds: Record<string, [Tool, keyof typeof workloads, number]> = {
  'tokens-to-dollars-conversion': ['usd', 'support', 1],
  'how-many-tokens-in-1000-words': ['words', 'general', 0],
  'ai-api-budget-worksheet': ['monthly', 'rag', 0],
  'prompt-caching-save-90-percent-on-ai-costs': ['cache', 'coding', 1],
  'batch-api-cut-ai-costs-in-half': ['batch', 'classification', 1],
  'ai-model-routing-cost-analysis': ['routing', 'support', 3],
  'claude-haiku-5-5-long-context-pricing': ['context', 'summary', 2],
  'gpt-6-3-astra-api-cost': ['context', 'summary', 2],
  'compare-ai-models-cost-per-successful-task': ['success', 'extraction', 2],
  'ai-saas-cost-per-user-calculation': ['user', 'support', 1],
  'openrouter-vs-direct-api-pricing-llm': ['migration', 'coding', 1],
  'ai-chatbot-cost-per-1000-conversations': ['monthly', 'support', 4],
  'ai-agent-cost-per-task': ['cache', 'agent', 3],
  'rag-cost-per-query': ['monthly', 'rag', 5],
  'reasoning-models-worth-the-cost': ['reasoning', 'coding', 0],
}
