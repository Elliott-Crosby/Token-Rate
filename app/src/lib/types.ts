export type InputMode = 'money' | 'tokens' | 'characters'

export interface ModelPricing {
  id: string
  slug: string
  name: string
  provider: string
  inputPricePerToken: number
  outputPricePerToken: number
  maxOutput?: number | null
  bands?: import('./scenario.mjs').Quote['bands']
  contextLength?: number
  qualityIndex?: number        // Artificial Analysis, exact listing only
  isVariant?: boolean          // speed/preview tier or dated snapshot — deprioritised in sorts
  created?: number             // unix seconds — listing date from OpenRouter; drives "newest first"
}

export interface ProviderGroup {
  name: string
  models: ModelPricing[]
}

export interface MoneyResult {
  mode: 'money'
  model: ModelPricing
  inputTokens: number
  outputTokens: number
  inputChars: number
  outputChars: number
}

export interface TokensResult {
  mode: 'tokens'
  model: ModelPricing
  characters: number
  inputCost: number
  outputCost: number
}

export interface CharsResult {
  mode: 'characters'
  model: ModelPricing
  tokens: number
  inputCost: number
  outputCost: number
}

export type CalculationResult = MoneyResult | TokensResult | CharsResult
