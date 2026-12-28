'use client'

import { useState } from 'react'
import { rateFor, type Quote as RateQuote } from '@/lib/scenario.mjs'
import { useSharedScenario } from '@/components/WorkloadPicker'
import Link from 'next/link'
import { cacheBreakEven, cachedCost, parseTokenCount, tokenCost } from '@/lib/token-cost.mjs'
import { formatMoney } from '@/lib/conversions'

type Quote = RateQuote & {
  name: string; slug: string; input: number; read: number; write: number
  threshold: number; context: number | null
}

export default function CacheSavings({ quotes }: { quotes: Quote[] }) {
  const [slug, setSlug] = useState(quotes[0].slug)
  const [prefix, setPrefix] = useState('4,000')
  const [volume, setVolume] = useState('10,000')
  const [hit, setHit] = useState(75)
  useSharedScenario(w => {
    if (!quotes.some(q => q.slug === w.models[0])) return
    setSlug(w.models[0])
    setPrefix(String(w.input))
    setVolume(String(w.requests))
    const pct = parseTokenCount(new URLSearchParams(window.location.search).get('hit') ?? '')
    if (pct != null && pct <= 100) setHit(pct)
  })
  const listing = quotes.find(q => q.slug === slug) ?? quotes[0]
  const tokens = parseTokenCount(prefix)
  const requests = parseTokenCount(volume)
  const model = { ...listing, ...rateFor(listing,tokens ?? 0) }
  const threshold = cacheBreakEven(model.input,model.read ?? null,model.write ?? null)
  const valid = threshold != null && tokens != null && tokens > 0 && (model.context == null || tokens <= model.context)
  const cost = valid ? cachedCost(tokens, 0, tokens, hit / 100, model.input, 0, model.read ?? null, model.write ?? null) : null
  const base = valid && requests != null ? tokenCost(tokens, 0, model.input, 0) * requests : null
  const total = cost != null && requests != null ? cost * requests : null
  const delta = base != null && total != null ? base - total : null
  return <div className="grid gap-4 text-sm">
    <label className="grid gap-1">Model
      <select className="site-control" aria-label="Model" value={slug} onChange={e => setSlug(e.target.value)}>
        {quotes.map(q => <option key={q.slug} value={q.slug}>{q.name}</option>)}
      </select>
    </label>
    <p><Link className="site-action" href={'/models/' + model.slug}>{model.name} pricing</Link> · {formatMoney(model.input)} input · {model.write == null ? '—' : formatMoney(model.write)} write · {model.read == null ? '—' : formatMoney(model.read)} read per million tokens</p>
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="grid gap-1">Reusable tokens per request
        <input className="site-control" inputMode="numeric" value={prefix} aria-invalid={!valid} onChange={e => setPrefix(e.target.value)} />
      </label>
      <label className="grid gap-1">Requests per month
        <input className="site-control" inputMode="numeric" value={volume} aria-invalid={requests == null} onChange={e => setVolume(e.target.value)} />
      </label>
    </div>
    {(!valid || requests == null) && <p role="alert">Enter whole numbers. Use a positive prefix within the model’s context window{model.context && ` (${model.context.toLocaleString('en-US')} tokens)`}.</p>}
    <label className="grid gap-2">Cache hit rate · {hit}%
      <input type="range" min="0" max="100" value={hit} className="accent-emerald-600" onChange={e => setHit(Number(e.target.value))} />
    </label>
    <dl className="site-facts" aria-live="polite">
      <div><dt>Break-even hit rate</dt><dd>{threshold == null ? '—' : (threshold * 100).toFixed(2) + '%'}</dd></div>
      <div><dt>Without cache</dt><dd>{base == null ? '—' : formatMoney(base)}</dd></div>
      <div><dt>With cache</dt><dd>{total == null ? '—' : formatMoney(total)}</dd></div>
      <div><dt>{delta != null && delta < 0 ? 'Extra per month' : 'Saved per month'}</dt>
        <dd className={delta != null && delta > 0 ? 'site-in' : ''}>{delta == null ? '—' : formatMoney(Math.abs(delta))}</dd></div>
    </dl>
  </div>
}
