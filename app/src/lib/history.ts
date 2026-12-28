import { priceIndex } from './price-index.mjs'
import log from '../../content/history.json'
import corrections from '../../content/price-corrections.json'

type Rates = [number, number, string]
type Observation = { at: string; source: string; cache?: Record<string, (number | null)[]>; values: Record<string, Rates> }
type Change = { at: string; id: string; kind: string; oldCache?: (number | null)[]; newCache?: (number | null)[]; from: Rates | null; to: Rates | null; reason?: string }

export const observations = log.samples as unknown as Observation[]
export const indexRows = priceIndex(observations, corrections)
export const changes = (log.events as Change[]).map(event => {
  const correction = (corrections as { day: string; id: string; reason: string }[])
    .find(c => c.id === event.id && c.day === event.at.slice(0, 10))
  return correction ? { ...event, kind: 'Correction', reason: correction.reason } : event
})
