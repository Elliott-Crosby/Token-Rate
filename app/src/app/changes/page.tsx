import Link from 'next/link'
import SitePage from '@/components/SitePage'
import Dataset from '@/components/Dataset'
import { ALL_MODELS, RETIRED } from '@/lib/models'
import { changes, observations, indexRows } from '@/lib/history'
import { fixed } from '@/lib/price-index.mjs'
import { getAllBlogPosts, articlePath } from '@/lib/blog'
import { buildMetadata } from '@/lib/seo'
import announcements from '../../../content/provider-events.json'
import { pricePerMillion as usd } from '../models/ModelTable'
import IndexExplorer from './IndexExplorer'

const description = 'Track five AI workloads in USD, compare a fixed basket with daily market medians and download the OpenRouter price index.'
export const metadata = buildMetadata({ title: 'AI API Price Index and LLM Price Changes', path: '/changes', description })

function format(values?: (number | null)[]) {
  return values?.map(v => v == null ? '—' : usd.format(v)).join(' / ') ?? '—'
}
export default function Changes() {
  const models = new Map([...ALL_MODELS, ...RETIRED].map(m => [m.id, m]))
  const reports = getAllBlogPosts().filter(p => p.slug.startsWith('ai-price-report-'))
  const events = changes.map(c => {
    const model = models.get(c.id)
    const directions = c.from && c.to && c.kind === 'Rate change' ? [0,1].map(i => Math.sign(Number(c.to![i])-Number(c.from![i]))) : []
    const kind = directions.length ? (directions.includes(1) && directions.includes(-1) ? 'Mixed rates' : directions.includes(1) ? 'Increase' : 'Decrease') : c.kind
    return { id:c.id, at:c.at, label:model?.name ?? c.id, slug:model?.slug, kind:kind + (c.reason ? ' · ' + c.reason : ''),
      before: format(c.oldCache ?? (c.from ? [c.from[0],c.from[1]] : undefined)),
      after: format(c.newCache ?? (c.to ? [c.to[0],c.to[1]] : undefined)) }
  })
  return <SitePage title="AI API Price Index" action={<Link className="site-action" href="/models">Models →</Link>}
    intro="Compare the cost of the same work over time. Observations use OpenRouter base prices in USD, recorded once per UTC day.">
    <Dataset path="/changes" name="TokenRate AI API Price Index" description={description} csv="/price-index.csv" date={observations.at(-1)!.at} />
    <div className="site-stack">
      <div className="site-prose">
        {reports.slice(0,3).map(p => <p key={p.slug}><Link href={articlePath(p)}>{p.title} →</Link></p>)}
        <details className="site-disclosure mt-3"><summary>Methodology and fixed models</summary>
          <p>The fixed column averages the cost of 10,000 calls on each of five equally weighted models. Divide by the mean on {observations[0].at.slice(0,10)} and multiply by 100. A missing listing, changed revision, flagged correction or source change leaves a gap. New models never enter this series.</p>
          <p className="my-2">{fixed.map(id => models.get(id) ? <Link key={id} className="mr-3" href={'/models/' + models.get(id)!.slug}>{models.get(id)!.name}</Link> : id)}</p>
          <p>The market column takes the median across positive, unsuffixed quotes from the same <a href={observations[0].source}>catalog</a> each day, excluding flagged corrections. Entry and exit can move it even at unchanged prices. These are hypothetical text volumes without limits, cache discounts, retries, tools or fees. An agent call represents one step. Feed events are observation dates, separate from provider announcements.</p>
        </details>
      </div>
      <IndexExplorer rows={indexRows} events={events} />
      <section className="site-section site-prose">
        <h2>Provider announcements and scheduled changes</h2>
        {[...announcements].sort((a,b) => a.day.localeCompare(b.day)).map(e => <p key={e.source+e.day}><a href={e.source}>{e.day} · {e.kind}</a> · {e.text} <small>Checked {e.verified}</small></p>)}
      </section>
    </div>
  </SitePage>
}
