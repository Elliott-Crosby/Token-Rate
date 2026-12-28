'use client'
import Link from 'next/link'

import { useState, useMemo, useEffect, useRef } from 'react'
import type { CalculatorRates } from '@/lib/models'
import { track } from '@/lib/track'

import dynamic from 'next/dynamic'
import { formatMoney } from '@/lib/conversions'
import { requestCost } from '@/lib/scenario.mjs'
import WorkloadPicker from '@/components/WorkloadPicker'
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

export default function ApiCostClient({ models }: { models: CalculatorRates }) {
  const [inputTokens, setInputTokens] = useState(500)
  const [outputTokens, setOutputTokens] = useState(300)
  const [requestsPerDay, setRequestsPerDay] = useState(1000)

  const [cacheOpen, setCacheOpen] = useState(false)
  const [upper, setUpper] = useState({ input:10000, output:5000, daily:100000 })
  const [monthlyOverride, setMonthlyOverride] = useState<number | null>(null)
  const requestsPerMonth = monthlyOverride ?? requestsPerDay * 30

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
    models
      .map((m) => {
        const cost = requestCost(m, inputTokens, outputTokens)
        const monthly = cost == null ? null : requestsPerMonth * cost
        return { model: m, monthly }
      })
      .sort((a, b) => (a.monthly ?? Infinity) - (b.monthly ?? Infinity)),
    [models, inputTokens, outputTokens, requestsPerMonth]
  )

  return (
    <div className="site-stack">
      <div className="grid gap-4">
        <WorkloadPicker apply={w => {
          setUpper({ input:Math.max(w.input,10000), output:Math.max(w.output,5000), daily:Math.max(Math.ceil(w.requests/30),100000) })
          setInputTokens(w.input)
          setOutputTokens(w.output)
          setRequestsPerDay(Math.round(w.requests / 30))
          setMonthlyOverride(w.requests)
        }} />
        <Slider label="Input tokens per request" value={inputTokens} min={0} max={upper.input} step={1}
          onChange={value => { setInputTokens(value); interacted.current = true }} />
        <Slider label="Output tokens per request" value={outputTokens} min={0} max={upper.output} step={1}
          onChange={value => { setOutputTokens(value); interacted.current = true }} />
        <Slider label={monthlyOverride != null && monthlyOverride % 30 ? "Requests per day (rounded)" : "Requests per day"} value={requestsPerDay} min={0} max={upper.daily} step={1}
          onChange={value => { setMonthlyOverride(null); setRequestsPerDay(value); interacted.current = true }} />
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
              <td className="site-in whitespace-nowrap text-right">{monthly == null ? 'Over limit' : formatMoney(monthly, 2)}</td>
            </tr>
          ))}</tbody>
        </table>
        <p className="site-meta">30 days per month. Includes listed prompt bands above each threshold. Excludes time-based rates and fees. <Link className="site-action" href="/">Compare base rates →</Link></p>
      </div>
    </div>
  )
}
