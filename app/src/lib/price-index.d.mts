import type workloads from './workloads.json'
export type IndexRow = { at: string; key: keyof typeof workloads; mean: number | null; index: number | null; median: number | null; n: number }
export const baskets: (keyof typeof workloads)[]
export const fixed: string[]
export function priceIndex(samples: typeof import('./history').observations, corrections?: { id: string; day: string }[]): IndexRow[]
export function indexCsv(rows: IndexRow[]): string
export function workloadCost(pair: [number,number,string], key: keyof typeof workloads): number
