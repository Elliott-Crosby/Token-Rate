export const TOOLS = [
  { href: '/tools/token-to-usd', label: 'Tokens to USD', description: 'Price a request from its input and output token counts.' },
  { href: '/tools/words-to-tokens', label: 'Words to Tokens', description: 'Paste a prompt or document to estimate its token count and cost.' },
  { href: '/tools/api-cost-estimator', label: 'Monthly API Cost', description: 'Forecast spend from tokens per request and request volume.' },
  { href: '/tools/compare-prices', label: 'Compare Model Prices', description: 'Compare input and output rates for a shortlist of models.' },
  { href: '/tools/prompt-caching', label: 'Prompt Caching', description: 'Find the break-even hit rate and monthly savings for repeated input.' },
] as const

export type ToolPath = (typeof TOOLS)[number]['href']
