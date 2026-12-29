export interface CopilotRate { input: number; cached: number; write: number | null; output: number }
export interface CopilotModel extends CopilotRate {
  name: string
  creator: string
  long: (CopilotRate & { threshold: number }) | null
}
export const USD_PER_CREDIT: number
export function copilotRate(model: CopilotModel, promptTokens: number): CopilotRate
export function copilotCost(model: CopilotModel | undefined, counts: { input: number; cached?: number; written?: number; output: number }):
  { usd: number; credits: number; long: boolean } | null
