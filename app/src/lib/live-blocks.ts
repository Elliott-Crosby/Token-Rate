import { getModelBySlug, type ModelData } from './models'
import { formatMoney } from './conversions'
import { usageCost, type Usage } from './usage-cost.mjs'

/**
 * Live tables inside guide text, filled from the daily catalog at build time.
 *   {{rates | slug, slug}}
 *   {{cost input=2000 output=300 requests=1000 | slug, slug}}
 *   {{bars input=2000 output=300 requests=1000 | slug, slug}}
 * `cached` and `written` are the parts of `input` read from or written to a prompt cache.
 * `prompt` is the largest single prompt when `input` adds up several calls, and picks the price band.
 * A model that leaves the catalog drops out of the table, so a daily refresh cannot break a guide.
 */
export type LiveBlock =
  | { kind: 'table'; caption: string; columns: string[]; rows: string[][] }
  | { kind: 'bars'; unit: string; rows: [string, number][] }

const PATTERN = /^\{\{(rates|cost|bars)((?: [a-z]+=\d+)*) \| ([a-z0-9-]+(?:, ?[a-z0-9-]+)*)\}\}$/

const KEYS = ['input', 'output', 'cached', 'written', 'prompt', 'requests']

export const isLiveBlock = (text: string) => text.startsWith('{{')
const count = (n: number) => n.toLocaleString('en-US')
const dollars = (n: number) => n < .1 ? formatMoney(n)
  : '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const rate = (n: number | null | undefined) => n == null ? '—' : formatMoney(n)

export function parseLiveBlock(text: string) {
  const match = text.match(PATTERN)
  if (!match) throw Error('Malformed live block: ' + text)
  const counts = Object.fromEntries([...match[2].matchAll(/([a-z]+)=(\d+)/g)].map(m => [m[1], Number(m[2])]))
  if (Object.keys(counts).some(k => !KEYS.includes(k))) throw Error('Unknown live block count: ' + text)
  const usage = { input: 0, output: 0, requests: 1, ...counts } as Usage & { requests: number }
  if (match[1] !== 'rates' && !(usage.input > 0 && usage.requests > 0
    && (usage.cached ?? 0) + (usage.written ?? 0) <= usage.input)) throw Error('Invalid live block counts: ' + text)
  return { kind: match[1], usage, slugs: match[3].split(/, ?/) }
}

export function liveBlock(text: string): LiveBlock | null {
  const { kind, usage, slugs } = parseLiveBlock(text)
  const models = slugs.map(getModelBySlug).filter((m): m is ModelData => !!m)
  if (!models.length) return null
  if (kind === 'rates') return {
    kind: 'table', caption: 'USD per million tokens',
    columns: ['Model', 'Input', 'Cached input', 'Cache write', 'Output'],
    rows: models.flatMap(m => [
      [m.name + (m.bands?.length ? ` up to ${count(m.bands[0].threshold)}` : ''), rate(m.input), rate(m.read), rate(m.write), rate(m.output)],
      ...(m.bands ?? []).map(b => [`${m.name} above ${count(b.threshold)}`, rate(b.input),
        rate((b as { read?: number }).read), rate((b as { write?: number }).write), rate(b.output)]),
    ]),
  }
  const total = (m: ModelData) => usageCost(m, usage) * usage.requests
  if (kind === 'bars') return { kind: 'bars', unit: `USD per ${count(usage.requests)}`, rows: models.map(m => [m.name, Number(total(m).toFixed(2))]) }
  return {
    kind: 'table',
    caption: `${count(usage.input)} input tokens${usage.cached ? ` (${count(usage.cached)} cached)` : ''} and ${count(usage.output)} output tokens`,
    columns: ['Model', ...(usage.requests > 1 ? ['Each', `Per ${count(usage.requests)}`] : ['Cost'])],
    rows: models.map(m => [m.name, ...(usage.requests > 1 ? [formatMoney(usageCost(m, usage))] : []), dollars(total(m))]),
  }
}
