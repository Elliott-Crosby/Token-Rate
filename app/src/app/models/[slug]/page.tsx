import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ALL_MODELS, RETIRED, getModelBySlug, getRelatedModels, MODELS_UPDATED_AT } from '@/lib/models'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import SitePage from '@/components/SitePage'
import { pricePerMillion as usd } from '../ModelTable'
import { getLinkedAnalysis } from '@/lib/blog'
import RelatedPages from '@/components/RelatedPages'
import JsonLd, { breadcrumbSchema } from '@/components/JsonLd'
import { formatMoney } from '@/lib/conversions'
import { tokenCost } from '@/lib/token-cost.mjs'
import ProviderRates from '@/components/ProviderRates'
import RateHistory from '@/components/RateHistory'

export function generateStaticParams() {
  return [...ALL_MODELS, ...RETIRED].map(m => ({ slug: m.slug }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const model = getModelBySlug(slug)
  return buildMetadata({
    title: model ? `${model.name} Pricing, Context & API Cost` : 'Listing unavailable',
    description: model ? `OpenRouter ${model.billing} rates for ${model.name} per million tokens. ${usd.format(model.input)} input and ${usd.format(model.output)} output. Compare routes and request costs.` : 'No current quote for this listing.',
    path: `/models/${slug}`, noIndex: !model || model.variant,
  })
}

export default async function ModelPage({ params }: Props) {
  const { slug } = await params
  const model = getModelBySlug(slug)
  if (!model) {
    const old = RETIRED.find(m => m.slug === slug)
    if (!old) notFound()
    return <SitePage title={old.name} intro={`No current OpenRouter rate for ${old.id}.`}>
      <Link className="site-action" href="/models">Browse current listings →</Link>
    </SitePage>
  }
  const examples = [1000, 10000, 100000].filter(n =>
    (!model.context || n * 1.3 <= model.context) && (!model.maxOutput || n * 0.3 <= model.maxOutput))
  return <>
    <JsonLd data={breadcrumbSchema([
      { name: 'TokenRate', url: SITE_URL }, { name: 'Models', url: SITE_URL + '/models' },
      { name: model.name, url: SITE_URL + '/models/' + slug },
    ])} />
    <SitePage title={model.name + ' pricing'}
      action={<Link className="site-action" href="/tools/token-to-usd">Price a request →</Link>}
      meta={<p className="site-meta">Created by <Link className="site-action" href={`/providers/${model.providerSlug}`}>{model.provider}</Link> · <a className="site-action" href={`https://openrouter.ai/${model.id}`}>OpenRouter</a> · {model.billing} · Checked <time dateTime={MODELS_UPDATED_AT}>{MODELS_UPDATED_AT}</time> UTC</p>}>
      <div className="site-stack">
        <dl className="site-facts">
          <div><dt>Input / 1M tokens</dt><dd className="site-in">{usd.format(model.input)}</dd></div>
          <div><dt>Output / 1M tokens</dt><dd className="site-out">{usd.format(model.output)}</dd></div>
          <div><dt>Context window</dt><dd>{model.context?.toLocaleString('en-US') ?? '—'}</dd></div>
          <div><dt>Maximum output</dt><dd>{model.maxOutput?.toLocaleString('en-US') ?? '—'}</dd></div>
        </dl>
        <ProviderRates model={model} />
        <RateHistory model={model} />
        {!!examples.length && <section className="site-section">
          <h2>Cost examples</h2>
          <p className="site-meta">Base token charges for three output tokens per ten input tokens.{model.tiered && ' Higher tiers may apply for long prompts.'}{model.request && ` Excludes $${model.request} per request.`}</p>
          <table className="site-data"><thead><tr><th>Input tokens</th><th>Output tokens</th><th>Total</th></tr></thead>
            <tbody>{examples.map(n => <tr key={n}><td>{n.toLocaleString('en-US')}</td><td>{(n*0.3).toLocaleString('en-US')}</td>
              <td>{formatMoney(tokenCost(n, n*0.3, model.input, model.output))}</td></tr>)}</tbody>
          </table>
        </section>}
        <details className="site-disclosure"><summary>Model details</summary>
          <p>Listing ID · {model.id}</p><p>Revision · {model.canonical}</p>
          <p>Input · {model.inputs.join(', ') || 'Unknown'}</p><p>Output · {model.outputs.join(', ') || 'Unknown'}</p>
          {model.quality != null && <p>Artificial Analysis Intelligence Index · {model.quality} via OpenRouter</p>}
        </details>
        <RelatedPages title="Related pricing analysis" pages={getLinkedAnalysis("/models/" + model.slug)} />
        <RelatedPages title="Related models" pages={getRelatedModels(model).map(m => ({
          href: '/models/' + m.slug, label: m.name, description: `${m.provider} · ${usd.format(m.input)} / 1M input`,
        }))} />
      </div>
    </SitePage>
  </>
}
