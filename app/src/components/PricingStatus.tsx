'use client'

import { useSyncExternalStore } from 'react'

const EASTERN_TIME = 'America/New_York'

function createClock(locales: Intl.LocalesArgument, timeZone: string) {
  const options = { hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone } as const
  return {
    time: new Intl.DateTimeFormat(locales, options),
    full: new Intl.DateTimeFormat(locales, {
      ...options,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      second: '2-digit',
    }),
  }
}

const easternClock = createClock('en-US', EASTERN_TIME)
const browserClock = typeof window === 'undefined'
  ? easternClock
  : createClock(navigator.languages, Intl.DateTimeFormat().resolvedOptions().timeZone || EASTERN_TIME)
const subscribe = () => () => {}

export default function PricingStatus({ checkedAt }: { checkedAt: string | null }) {
  // Hydrate with the server's Eastern display before switching to the visitor's clock.
  const clock = useSyncExternalStore(subscribe, () => browserClock, () => easternClock)
  const checkedAtMs = checkedAt ? Date.parse(checkedAt) : NaN
  if (!checkedAt || !Number.isFinite(checkedAtMs)) return <span className="tr-pricing-status">Using saved rates</span>

  return (
    <span className="tr-pricing-status">
      <span className="tr-pricing-dot" aria-hidden="true" />
      <strong>Last checked</strong>
      <time dateTime={checkedAt} title={clock.full.format(checkedAtMs)}>{clock.time.format(checkedAtMs)}</time>
    </span>
  )
}
