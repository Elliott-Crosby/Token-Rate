'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Quote as RateQuote } from '@/lib/scenario.mjs'
import { requestCost } from '@/lib/scenario.mjs'
import WorkloadPicker from './WorkloadPicker'
import { formatMoney } from '@/lib/conversions'
import { parseTokenCount } from '@/lib/token-cost.mjs'

type Quote = RateQuote & { slug: string; name: string }

export default function WorkloadCalculator({ models, showLink = true }: { models: Quote[]; showLink?: boolean }) {
  const [prompt, setPrompt] = useState('1,000')
  const [completion, setCompletion] = useState('300')
  const [volume, setVolume] = useState('10,000')
  const input = parseTokenCount(prompt)
  const output = parseTokenCount(completion)
  const requests = parseTokenCount(volume)
  const valid = input !== null && output !== null && requests !== null
  const fields = [
    { label: 'Input tokens per request', value: prompt, set: setPrompt },
    { label: 'Output tokens per request', value: completion, set: setCompletion },
    { label: 'Requests per month', value: volume, set: setVolume },
  ]
  const rows = models.map(m => {
    const exceeds = valid && ((m.context != null && input + output > m.context)
      || (m.maxOutput != null && output > m.maxOutput))
    const cost = valid && !exceeds ? requestCost(m, input, output) : null
    return { ...m, cost, exceeds }
  }).sort((a, b) => (a.cost ?? Infinity) - (b.cost ?? Infinity))

  return <section className="site-section" id="calculator">
    <h2>{models.length === 1 ? models[0].name + ' cost calculator' : 'Compare API costs'}</h2>
    <div className="mb-3"><WorkloadPicker apply={w => {
      setPrompt(String(w.input))
      setCompletion(String(w.output))
      setVolume(String(w.requests))
    }} /></div>
    <div className="grid gap-3 sm:grid-cols-3 mb-3">
      {fields.map(field => <label key={field.label} className="grid gap-1 text-sm font-semibold">
        {field.label}
        <input className="site-control tabular-nums" inputMode="numeric" value={field.value}
          aria-invalid={parseTokenCount(field.value) === null} onChange={event => field.set(event.target.value)} />
      </label>)}
    </div>
    {!valid && <p role="alert" className="site-meta">Enter whole numbers of zero or more in all three fields.</p>}
    <div aria-live="polite" className="site-data-scroll">
      <table className="site-data" aria-label="Estimated API cost in USD">
        <thead><tr><th scope="col">Model</th><th scope="col" className="text-right">Per request</th><th scope="col" className="text-right">Per month</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.slug}>
          <th scope="row" className="text-left">{row.name}</th>
          {row.exceeds ? <td colSpan={2} className="text-right">Exceeds listed token limit</td> : <>
            <td className="text-right site-in">{row.cost == null ? '—' : formatMoney(row.cost)}</td>
            <td className="text-right site-out">{row.cost == null || requests == null ? '—' : formatMoney(row.cost * requests)}</td>
          </>}
        </tr>)}</tbody>
      </table>
    </div>
    {showLink && valid && requests > 0 && requests <= 1e9 && models.length <= 12 && <p className="site-meta"><Link className="site-action" prefetch={false}
      href={'/tools/compare-prices?' + new URLSearchParams({models: models.map(m => m.slug).slice(0,12).join(','),input:String(input),output:String(output),requests:String(requests)})}>
      Compare this workload with other models →</Link></p>}
    <p className="site-meta">OpenRouter USD estimate. Published prompt bands apply above each threshold. Include billed reasoning once in output. Excludes caching, time-based rates, tools and other fees. Check any unlisted limits with the provider.</p>
  </section>
}
