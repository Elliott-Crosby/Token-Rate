// Descriptive name groups only. Never infer throughput, quality or limits from price.
export const TIER_LABELS = {
  flagship: 'Pro / large',
  balanced: 'Other',
  fast: 'Compact',
  reasoning: 'Reasoning',
}
export type Tier = keyof typeof TIER_LABELS

export function detectTier(name: string): Tier {
  if (/\b(o[1-9]|r1|qwq|reasoning|thinking)\b/i.test(name)) return 'reasoning'
  if (/\b(haiku|flash|lite|nano|micro|mini|small)\b/i.test(name)) return 'fast'
  if (/\b(pro|opus|large|ultra|max)\b/i.test(name)) return 'flagship'
  return 'balanced'
}
