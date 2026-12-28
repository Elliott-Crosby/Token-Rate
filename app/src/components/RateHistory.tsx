import Link from 'next/link'
import type { ModelData } from '@/lib/models'
import { observations, changes } from '@/lib/history'
import { pricePerMillion as usd } from '@/app/models/ModelTable'

export default function RateHistory({ model }: { model: ModelData }) {
  const points = observations.flatMap(({ at, values, cache }) => {
    const pair = values[model.id]
    return pair?.[2] === model.canonical ? [{ at, input: pair[0], output: pair[1], cache: cache?.[model.id] }] : []
  }).slice(-90)
  const start = Date.parse(points[0]?.at)
  const span = Date.parse(points.at(-1)?.at ?? '') - start
  const max = Math.max(...points.flatMap(p => [p.input, p.output]))
  return <section className="site-section" data-indexnow-observation="true">
    <div className="site-heading"><h2>Price history</h2><Link className="site-action text-sm" href="/changes">All price changes →</Link></div>
    <p className="site-meta">OpenRouter · USD per million tokens · UTC · <span className="site-in">● Input</span> · <span className="site-out">■ Output</span></p>
    {points.length < 2 ? <p className="history-empty">{points.length ? 'Waiting for a second observation' : 'Waiting for a first observation'}</p> : <>
      <svg viewBox="0 0 680 146" className="w-full" role="img" aria-label="Observed input and output rates. Exact values in the table below.">
        {[0, 0.5, 1].map(f => <g key={f}>
          <line x1="75" x2="670" y1={122-f*105} y2={122-f*105} stroke="var(--site-rule)" />
          <text x="0" y={127-f*105} fontSize="13" fill="var(--site-muted)">{usd.format(max*f)}</text>
        </g>)}
        {points.map(p => <g key={p.at} transform={`translate(${75+590*(Date.parse(p.at)-start)/span} 0)`}>
          <title>{`${p.at} · ${usd.format(p.input)} in · ${usd.format(p.output)} out`}</title>
          <rect x="-3" width="6" height="6" y={119-p.output/max*105} fill="var(--site-blue)" />
          <circle cx="0" cy={122-p.input/max*105} r="2.8" fill="var(--site-green)" />
        </g>)}
      </svg>
      <div className="site-heading site-meta"><span>{points[0].at.slice(0,10)}</span><span>{points.at(-1)?.at.slice(0,10)}</span></div>
    </>}
    {!!points.length && <details className="site-disclosure"><summary>Daily observations ({points.length})</summary>
      <div className="site-data-scroll"><table className="site-data"><caption className="site-meta text-left">Cache read and write rates start with the first available observation. Dashes indicate missing quotes.</caption><thead><tr><th>Observed UTC</th><th>Input</th><th>Output</th><th>Read</th><th>Write</th><th>1h write</th></tr></thead>
        <tbody>{[...points].reverse().map(p => <tr key={p.at}><td>{p.at.replace('T',' ').slice(0,19)}
          {changes.some(c => c.id === model.id && c.at === p.at && c.kind === 'Correction') && ' · Correction'}</td>
          <td>{usd.format(p.input)}</td><td>{usd.format(p.output)}</td>{[0,1,2].map(i => <td key={i}>{p.cache?.[i] == null ? '—' : usd.format(p.cache[i])}</td>)}</tr>)}</tbody></table></div>
    </details>}
  </section>
}
