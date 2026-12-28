export function parseTokenCount(value: string | number): number | null
export function cacheBreakEven(input: number, read: number | null, write: number | null): number | null
export function tokenCost(inputTokens: number, outputTokens: number, inputRate: number, outputRate: number): number

export function cachedCost(input: number, output: number, reusable: number, hit: number, inputRate: number, outputRate: number, read: number | null, write: number | null): number | null

export function affordableTokens(budget: number, perToken: number): number
