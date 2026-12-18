import Link from 'next/link'
import SitePage from '@/components/SitePage'
import { ALL_MODELS, RETIRED } from '@/lib/models'
import { changes, observations } from '@/lib/history'
import { buildMetadata } from '@/lib/seo'
import { pricePerMillion as usd } from '../models/ModelTable'

export const metadata = buildMetadata({ title: 'Model price changes', path: '/changes',
  description: 'Track observed changes to OpenRouter token rates, new listings, removals and data corrections.' })

function pair(value: [number, number, string] | null) {
  return value ? usd.format(value[0]) + ' / ' + usd.format(value[1]) : '—'
}
export default function Changes() {
  const index = new Map([...ALL_MODELS, ...RETIRED].map(m => [m.id, m]))
  return <SitePage title="Model price changes" action={<Link className="site-action" href="/models">Models →</Link>}
    intro="OpenRouter input / output in USD per million tokens. Dates are when we observed changes, in UTC.">
    <div className="site-stack">
      <p className="site-meta">Tracking since {observations[0].at.slice(0,10)}. A removal requires two missing checks. Routing and corrections can change a listing independently of direct provider pricing. Showing up to 200 recent events.</p>
      {!changes.length ? <p>No changes recorded since the first snapshot.</p> :
        <div className="site-data-scroll"><table className="site-data">
          <thead><tr><th>Date</th><th>Model</th><th>Event</th><th>Before</th><th>After</th></tr></thead>
          <tbody>{changes.slice(0,200).map(c => {
            const model = index.get(c.id)
            return <tr key={c.id + c.at}><td>{c.at.slice(0,10)}</td>
              <td>{model ? <Link className="site-action" href={`/models/${model.slug}`}>{model.name}</Link> : c.id}</td>
              <td>{c.kind}{c.reason && ' · ' + c.reason}</td><td>{pair(c.from)}</td><td>{pair(c.to)}</td></tr>
          })}</tbody>
        </table></div>}
    </div>
  </SitePage>
}
