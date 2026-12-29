type Rates = { input: number; output: number; read?: number | null; write?: number | null }
export type Usage = { input: number; output: number; cached?: number; written?: number; prompt?: number }
export function usageCost(model: Rates & { bands?: readonly (Rates & { threshold: number })[] }, usage: Usage): number
