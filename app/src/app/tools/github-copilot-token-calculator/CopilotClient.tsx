'use client'

import { useEffect, useRef, useState } from 'react'
import { copilotCost, type CopilotModel } from '@/lib/copilot.mjs'
import { formatMoney } from '@/lib/conversions'
import { parseTokenCount } from '@/lib/token-cost.mjs'
import { track } from '@/lib/track'

export interface CopilotPlan { name: string; credits: number; perUser: boolean }

const formatCredits = (n: number) => n > 0 && n < 0.01 ? '<0.01' : n.toLocaleString('en-US', { maximumFractionDigits: n < 100 ? 2 : 0 })

export default function CopilotClient({ models, plans, initial }: { models: CopilotModel[]; plans: CopilotPlan[]; initial: string }) {
  const [name, setName] = useState(initial)
  const [values, setValues] = useState({ input: '10,000', cached: '40,000', written: '0', output: '2,000', requests: '100' })
  const interacted = useRef(false)
  const model = models.find(m => m.name === name)
  const count = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, parseTokenCount(value)])) as Record<keyof typeof values, number | null>
  const valid = Object.values(count).every(n => n !== null)
  const each = valid ? copilotCost(model, { input: count.input!, cached: count.cached!, written: count.written!, output: count.output! }) : null
  const requests = count.requests ?? 0
  const total = each ? each.credits * requests : null

  useEffect(() => {
    if (!interacted.current || total === null) return
    const id = setTimeout(() => track('value_entered', { tool: 'copilot_credits', model: name, credits: Math.round(total), requests }), 1000)
    return () => clearTimeout(id)
  }, [name, total, requests])

  const fields: { key: keyof typeof values; label: string }[] = [
    { key: 'input', label: 'New input tokens' }, { key: 'cached', label: 'Cached input tokens' },
    { key: 'written', label: 'Cache write tokens' }, { key: 'output', label: 'Output tokens' }, { key: 'requests', label: 'Requests per month' },
  ]
  return (
    <div className="site-stack">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm font-semibold">
          Model
          <select className="site-control" value={name} onChange={e => { setName(e.target.value); interacted.current = true }}>
            {[...new Set(models.map(m => m.creator))].map(creator => <optgroup key={creator} label={creator}>
              {models.filter(m => m.creator === creator).map(m => <option key={m.name}>{m.name}</option>)}
            </optgroup>)}
          </select>
        </label>
        {fields.map(field => (
          <label key={field.key} className="grid gap-1 text-sm font-semibold">
            {field.label}
            <input className="site-control tabular-nums" inputMode="numeric" value={values[field.key]} aria-invalid={count[field.key] === null}
              onChange={e => { setValues({ ...values, [field.key]: e.target.value }); interacted.current = true }} />
          </label>
        ))}
      </div>
      {!valid && <p role="alert" className="text-sm text-red-700 dark:text-red-300">Enter whole numbers, zero or more.</p>}
      <dl className="site-facts" aria-live="polite">
        <div><dt>Credits per request</dt><dd>{each ? formatCredits(each.credits) : '—'}</dd></div>
        <div><dt>Cost per request</dt><dd>{each ? formatMoney(each.usd) : '—'}</dd></div>
        <div><dt>Credits per month</dt><dd className="site-in">{total !== null ? formatCredits(total) : '—'}</dd></div>
        <div><dt>Value per month</dt><dd className="site-out">{each ? formatMoney(each.usd * requests, 2) : '—'}</dd></div>
      </dl>
      {each?.long && <p className="site-note">This prompt is above {model!.long!.threshold.toLocaleString('en-US')} tokens, so the whole request uses the long-context rate.</p>}
      <div className="site-data-scroll">
        <table className="site-data">
          <thead><tr><th scope="col">Plan</th><th scope="col" className="text-right">Credits per month</th><th scope="col" className="text-right">Requests covered</th><th scope="col" className="text-right">Extra cost</th></tr></thead>
          <tbody>{plans.map(plan => (
            <tr key={plan.name}>
              <th scope="row" className="text-left">{plan.name}{plan.perUser && <small className="block font-normal text-[var(--site-muted)]">per user, pooled</small>}</th>
              <td className="text-right">{plan.credits.toLocaleString('en-US')}</td>
              <td className="text-right">{each && each.credits > 0 ? Math.floor(plan.credits / each.credits + 1e-9).toLocaleString('en-US') : '—'}</td>
              <td className="text-right">{total !== null ? formatMoney(Math.max(0, total - plan.credits) / 100, 2) : '—'}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="site-meta">Extra cost applies only if paid usage is allowed on the account. It excludes the plan price.</p>
    </div>
  )
}
