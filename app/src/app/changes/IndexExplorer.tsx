'use client'

import { useState } from 'react'
import Link from 'next/link'
import { baskets, type IndexRow } from '@/lib/price-index.mjs'
import workloads from '@/lib/workloads.json'
import { formatMoney } from '@/lib/conversions'

type Event = { at: string; id: string; label: string; slug?: string; kind: string; before: string; after: string }

function Plot({ rows }: { rows: IndexRow[] }) {
  const points = rows.filter(r => r.index != null)
  if (points.length < 2) return <p className="site-meta">Select at least two complete fixed-basket observations to plot a trend.</p>
  const dates = points.map(p => Date.parse(p.at))
  const min = Math.min(...points.map(p => p.index!),100)
  const max = Math.max(...points.map(p => p.index!),100)
  const pad = Math.max((max-min)*0.1,0.02)
  const y = (n: number) => 109 - (n-min+pad) * 98 / (max-min+2*pad)
  const x = (at: string) => 76 + 414*(Date.parse(at)-dates[0])/(dates.at(-1)!-dates[0])
  return <figure className="my-3">
    <figcaption className="site-meta">Fixed index by observation time (UTC) · First sample = 100 · OpenRouter</figcaption>
    <svg viewBox="0 0 500 136" className="w-full max-w-[42rem] index-plot" role="img" aria-label="Fixed price index. Exact observations follow in the table.">
      {[max+pad,(min+max)/2,min-pad].map(v => <g key={v}>
        <text x="0" y={y(v)+4} fill="var(--site-muted)" fontSize="13">{v.toFixed(2)}</text>
        <line x1="75" x2="495" y1={y(v)} y2={y(v)} stroke="var(--site-rule)" />
      </g>)}
      {points.map(r => <circle key={r.at} fill="var(--site-green)" cx={x(r.at)} cy={y(r.index!)} r="3">
        <title>{r.at + ' · ' + r.index!.toFixed(4)}</title></circle>)}
      <text x="62" y="131" fontSize="13" fill="currentColor">{points[0].at.slice(0,10)}</text>
      <text x="495" textAnchor="end" y="131" fontSize="13" fill="currentColor">{points.at(-1)!.at.slice(0,10)}</text>
    </svg>
  </figure>
}

export default function IndexExplorer({ rows, events }: { rows: IndexRow[]; events: Event[] }) {
  const [key,setKey] = useState<keyof typeof workloads>('general')
  const [start,setStart] = useState('')
  const [end,setEnd] = useState('')
  const [provider,setProvider] = useState('')
  const inRange = (r: { at: string }) => (!start || r.at.slice(0,10) >= start) && (!end || r.at.slice(0,10) <= end)
  const selected = rows.filter(r => r.key === key && inRange(r))
  const visible = events.filter(e => inRange(e) && (!provider || e.id.startsWith(provider + '/')))
  const w = workloads[key]
  return <>
    <section className="site-section">
      <div className="site-heading"><h2>Cost of 10,000 calls</h2><a className="site-action text-sm" href="/price-index.csv" download>All workloads CSV ↓</a></div>
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 text-sm">
        <label className="grid gap-1 min-w-0 col-span-2">Workload<select aria-label="Workload" className="site-control" value={key} onChange={e => setKey(e.target.value as typeof key)}>
          {baskets.map(k => <option key={k} value={k}>{workloads[k].label}</option>)}
        </select></label>
        <label className="grid gap-1 min-w-0">From<input className="site-control" type="date" value={start} onChange={e => setStart(e.target.value)} /></label>
        <label className="grid gap-1 min-w-0">Through<input className="site-control" type="date" value={end} onChange={e => setEnd(e.target.value)} /></label>
        {(start || end) && <button className="site-action" onClick={() => { setStart(''); setEnd('') }}>All dates</button>}
      </div>
      <p className="site-meta">{w.input.toLocaleString('en-US')} input and {w.output.toLocaleString('en-US')} billed output tokens per call. <Link className="site-action" href={'/tools/api-cost-estimator?workload=' + key + '&requests=10000'}>Estimate these calls →</Link></p>
      {selected.length === 0 ? <p role="status">No observations in this date range.</p> : <>
        <Plot rows={selected} />
        <div className="site-data-scroll" tabIndex={0} role="region" aria-label="Daily index observations">
          <table className="site-data min-w-[32rem]"><thead><tr>{['Date UTC','Fixed mean','Index','Market median','Listings'].map((h,i) =>
            <th key={h} scope="col" className={i ? 'text-right' : ''}>{h}</th>)}</tr></thead>
            <tbody>{selected.slice(-90).reverse().map(r => <tr key={r.at}><th scope="row" className="text-left">{r.at.slice(0,10)}</th>
              <td className="text-right">{r.mean == null ? '—' : formatMoney(r.mean)}</td>
              <td className="text-right site-in">{r.index?.toFixed(3) ?? '—'}</td>
              <td className="text-right">{r.median == null ? '—' : formatMoney(r.median)}</td><td className="text-right">{r.n}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {selected.length > 90 && <p className="site-meta">Table shows the latest 90 selected observations. Download all dates above.</p>}
      </>}
    </section>
    <section className="site-section">
      <div className="site-heading"><h2>Listing changes</h2>
        <select aria-label="Filter events by creator" className="site-control" value={provider} onChange={e => setProvider(e.target.value)}>
          <option value="">All creators</option>
          {[...new Set(events.map(e => e.id.split('/')[0]))].sort().map(p => <option key={p}>{p}</option>)}
        </select>
      </div>
      <p className="site-meta">Input / output USD per million tokens. Cache events show read / write / one-hour write. A removal requires two missing checks. Showing up to 200 matching events.</p>
      {!visible.length ? <p>No matching changes.</p> : <div className="site-data-scroll" tabIndex={0} role="region" aria-label="Listing changes">
        <table className="site-data min-w-[37rem]"><thead><tr><th>Date UTC</th><th>Model</th><th>Event</th><th>Before</th><th>After</th></tr></thead>
          <tbody>{visible.slice(0,200).map(e => <tr key={e.id+e.at}><td>{e.at.slice(0,10)}</td>
            <th className="text-left" scope="row">{e.slug ? <Link prefetch={false} className="site-action" href={'/models/' + e.slug}>{e.label}</Link> : e.label}</th>
            <td>{e.kind}</td><td>{e.before}</td><td>{e.after}</td></tr>)}</tbody>
        </table></div>}
    </section>
  </>
}
