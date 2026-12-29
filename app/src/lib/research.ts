import { readFileSync } from 'node:fs'

// Only these frozen studies use controlled fields without commas, line breaks or quotes.
export const tokenCsv = '/research/tokenizers/counts.csv'
export const wordCsv = '/research/words/counts.csv'
export const workloadCsv = '/research/workloads-2026-12.csv'

export function studyRows(file: typeof tokenCsv | typeof wordCsv | typeof workloadCsv) {
  return readFileSync('public' + file,'utf8').trim().split(/\r?\n/).slice(1).map(line => line.split(','))
}
