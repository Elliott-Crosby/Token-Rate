'use client'

import { useState } from 'react'
import routes from '../../../../content/routes.json'
import { ALL_MODELS } from '@/lib/models'
import { cachedCost, tokenCost, parseTokenCount } from '@/lib/token-cost.mjs'
import { formatMoney } from '@/lib/conversions'

const eligible = routes.filter(r => r.read != null)
const ids = new Set(eligible.map(r => r.id))
const models = ALL_MODELS.filter(m => ids.has(m.id)).sort((a,b) => a.name.localeCompare(b.name))

export default function CachePanel({ input, output, volume }: { input: number; output: number; volume: number }) {
  const [id, setId] = useState('')
  const [choice, setChoice] = useState('')
  const [prefix, setPrefix] = useState('')
  const [hit, setHit] = useState(75)
  const [customWrite, setCustomWrite] = useState('')
  const [miss, setMiss] = useState('')
  const options = eligible.filter(r => r.id === id)
  const r = choice === '' ? undefined : options[Number(choice)]
  const tokens = parseTokenCount(prefix)
  const custom = /^\d+(?:\.\d+)?$/.test(customWrite) && Number.isFinite(Number(customWrite)) ? Number(customWrite) : null
  const write = miss === 'custom' ? custom : miss === 'hour' ? r?.write1h : miss === 'input' ? r?.input : r?.write
  const amount = r && tokens != null && r.read != null && !(miss === 'custom' && custom == null)
    ? cachedCost(input, output, tokens, hit / 100, r.input, r.output, r.read, write ?? null) : null
  const delta = amount != null && r ? (tokenCost(input, output, r.input, r.output) - amount) * volume : null
  return <div className="grid gap-3">
    <label className="grid gap-1">Model
      <select className="site-control" value={id} onChange={e => { setId(e.target.value); setChoice(''); setMiss(''); setCustomWrite('') }}>
        <option value="">Select a model with cache pricing</option>
        {models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
    </label>
    <label className="grid gap-1">Inference provider
      <select className="site-control" disabled={!id} value={choice} onChange={e => { setChoice(e.target.value); setMiss(''); setCustomWrite('') }}>
        <option value="">Select a provider</option>
        {options.map((row,i) => <option key={i} value={i}>{row.provider} · {row.channel} · {row.route} · {row.billing}{row.status && " · " + row.status}</option>)}
      </select>
    </label>
    <label className="grid gap-1">Reusable input tokens
      <input className="site-control" inputMode="numeric" value={prefix} placeholder={`Up to ${input}`} onChange={e => setPrefix(e.target.value)} />
    </label>
    {prefix && (tokens == null || tokens > input) && <p role="alert">Enter a whole number from 0 to {input}.</p>}
    <label className="grid gap-1">Cache hit rate · {hit}%
      <input type="range" className="accent-emerald-600" value={hit} min="0" max="100" onChange={e => setHit(Number(e.target.value))} />
    </label>
    {r && <>
      <label className="grid gap-1">On a cache miss
        <select className="site-control" value={miss} onChange={e => setMiss(e.target.value)}>
          <option value="">{r.write == null ? 'Write rate unknown' : 'Write at listed rate'}</option>
          {r.write1h != null && <option value="hour">One-hour write</option>}
          <option value="custom">Enter a write price</option>
          <option value="input">Assume regular input price</option>
        </select>
      </label>
      {miss === 'custom' && <label className="grid gap-1">Total write price per million tokens (USD)
        <input className="site-control" inputMode="decimal" value={customWrite} onChange={e => setCustomWrite(e.target.value)} />
      </label>}
      <dl className="site-facts">
        <div><dt>Read / 1M</dt><dd>{formatMoney(r.read!)}</dd></div>
        <div><dt>Miss / 1M</dt><dd>{write == null ? '—' : formatMoney(write)}</dd></div>
        <div><dt>Monthly estimate</dt><dd aria-live="polite">{amount == null ? '—' : formatMoney(amount * volume)}</dd></div>
      </dl>
      {delta != null ? <p>{formatMoney(Math.abs(delta))} {delta < 0 ? 'extra' : 'saved'} per month compared with uncached input on this route.</p>
        : write == null && <p>Confirm how misses are billed to estimate the total.</p>}
      <p className="site-meta"><a className="site-action" href={r.source}>{r.channel !== 'Direct' ? 'OpenRouter endpoint' : r.source.includes('aistudio.google.com') ? 'Google price sheet' : 'Models.dev estimate'}</a> · <time dateTime={r.checkedAt}>{r.checkedAt.slice(0,10)}</time> UTC. Assumes an eligible prefix. Base token charges only, excluding storage, long-context adjustments and tools.</p>
    </>}
  </div>
}
