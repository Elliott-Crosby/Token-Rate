'use client'
import Link from 'next/link'

import { useState, useMemo, useEffect, useRef } from 'react'
import { ALL_MODELS } from '@/lib/models'
import { track } from '@/lib/track'

import dynamic from 'next/dynamic'
import { formatMoney } from '@/lib/conversions'
import { tokenCost } from '@/lib/token-cost.mjs'
const CachePanel = dynamic(() => import('./CachePanel'))

function Slider({ label, value, min, max, step, onChange }: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <label className="grid gap-2 text-sm">
      <span className="flex items-baseline justify-between gap-2">
        {label}<strong className="site-in tabular-nums">{value.toLocaleString('en-US')}</strong>
      </span>
      <input className="w-full accent-emerald-600" type="range" aria-label={label}
        min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} />
    </label>
  )
}

export default function ApiCostClient() {
  const [inputTokens, setInputTokens] = useState(500)
  const [outputTokens, setOutputTokens] = useState(300)
  const [requestsPerDay, setRequestsPerDay] = useState(1000)

  const [cacheOpen, setCacheOpen] = useState(false)
  const requestsPerMonth = requestsPerDay * 30

  // Only count real slider interactions, not the default estimate on first paint.
  const interacted = useRef(false)

  // Debounced — one "calculation" event per settled slider adjustment.
  useEffect(() => {
    if (!interacted.current) return
    const id = setTimeout(() => {
      track('value_entered', { tool: 'api_cost_estimator', mode: 'requests', value: requestsPerMonth })
    }, 1000)
    return () => clearTimeout(id)
  }, [inputTokens, outputTokens, requestsPerMonth])

  const results = useMemo(() =>
    ALL_MODELS
      .map((m) => {
        const monthly = requestsPerMonth * tokenCost(inputTokens, outputTokens, m.input, m.output)
        return { model: m, monthly }
      })
      .sort((a, b) => a.monthly - b.monthly),
    [inputTokens, outputTokens, requestsPerMonth]
  )

  return (
    <div className="site-stack">
      <div className="grid gap-4">
        <Slider label="Input tokens per request" value={inputTokens} min={100} max={10000} step={100}
          onChange={value => { setInputTokens(value); interacted.current = true }} />
        <Slider label="Output tokens per request" value={outputTokens} min={50} max={5000} step={50}
          onChange={value => { setOutputTokens(value); interacted.current = true }} />
        <Slider label="Requests per day" value={requestsPerDay} min={100} max={100000} step={100}
          onChange={value => { setRequestsPerDay(value); interacted.current = true }} />
        <dl className="site-facts">
          <div><dt>Tokens / request</dt><dd>{(inputTokens + outputTokens).toLocaleString('en-US')}</dd></div>
          <div><dt>Requests / month</dt><dd>{requestsPerMonth.toLocaleString('en-US')}</dd></div>
          <div><dt>Total tokens / month</dt><dd>{((inputTokens + outputTokens) * requestsPerMonth / 1_000_000).toFixed(1)}M</dd></div>
        </dl>
      </div>
      <details className="site-disclosure" onToggle={e => setCacheOpen(e.currentTarget.open)}>
        <summary>Prompt caching</summary>
        {cacheOpen && <CachePanel input={inputTokens} output={outputTokens} volume={requestsPerMonth} />}
      </details>
      <div>
        <h2 className="mb-2 font-semibold">Uncached monthly cost · OpenRouter</h2>
        <table className="site-data" aria-label="Estimated monthly costs">
          <thead><tr><th scope="col">Model</th><th scope="col" className="hidden sm:table-cell">Creator</th><th scope="col" className="site-in text-right">Monthly cost</th></tr></thead>
          <tbody>{results.map(({ model, monthly }) => (
            <tr key={model.slug}>
              <th scope="row" className="text-left"><Link href={`/models/${model.slug}`} prefetch={false} className="hover:underline">{model.name}</Link></th>
              <td className="hidden sm:table-cell">{model.provider}</td>
              <td className="site-in whitespace-nowrap text-right">{formatMoney(monthly, 2)}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="site-meta">Based on a 30-day month and catalog rates. <Link className="site-action" href="/">Compare base rates →</Link></p>
      </div>
    </div>
  )
}
