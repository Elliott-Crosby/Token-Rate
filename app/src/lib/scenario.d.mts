export type Pair = { input: number; output: number }
export type Rate = Pair & { read?: number | null; write?: number | null; batch?: Pair }
export type Quote = Rate & { context?: number | null; maxOutput?: number | null; bands?: (Rate & { threshold: number })[] }
export type Scenario = Pair & { requests: number; models: string[] }
export function readScenario(search: string): Scenario | null
export function rateFor(model: Quote, input: number): Rate
export function requestCost(model: Quote | undefined, input: number, output: number, batch?: boolean): number | null
export function escalationCost(first: number, fallback: number, fraction: number): number | null
export function costPerSuccess(attempt: number, retryShare: number, successShare: number): number | null
