import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PROVIDERS, getProviderBySlug, getModelsByProvider, MODELS_UPDATED_AT } from '@/lib/models'
import { comparisonLinks, exampleCost } from '@/lib/comparisons'
import { formatMoney } from '@/lib/conversions'
import { buildMetadata } from '@/lib/seo'
import { getLinkedAnalysis } from '@/lib/blog'
import RelatedPages from '@/components/RelatedPages'
import SitePage from '@/components/SitePage'
import ModelDirectory from '../../models/ModelDirectory'
import { catalogEntry } from '../../models/ModelTable'
import JsonLd, { breadcrumbSchema, itemListSchema } from '@/components/JsonLd'

export function generateStaticParams() {
  return PROVIDERS.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const provider = getProviderBySlug(slug)
  if (!provider) return {}
  const models = getModelsByProvider(slug)
  return buildMetadata({
    title: `${provider.name} API Pricing — Input & Output Token Rates`,
    description: models.length
      ? `Compare ${provider.name} API prices across ${models.length} OpenRouter ${models.length === 1 ? 'listing' : 'listings'}. Check costs per million tokens, context limits and price history.`
      : 'No current OpenRouter listings.',
    noIndex: !models.length,
    path: `/providers/${slug}`,
  })
}

export default async function ProviderPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const provider = getProviderBySlug(slug)
  const models = getModelsByProvider(slug).sort((a, b) => a.inputPricePerMillion - b.inputPricePerMillion)
  if (!provider) notFound()
  const lowest = models.filter(m => !m.variant && !m.request && (m.context == null || m.context >= 1300)
    && (m.maxOutput == null || m.maxOutput >= 300)).sort((a, b) => exampleCost(a) - exampleCost(b))[0]

  return (
    <>
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Providers', url: 'https://tokenrate.dev/providers' },
        { name: provider.name, url: `https://tokenrate.dev/providers/${slug}` },
      ])} />
      {models.length > 0 && <JsonLd data={itemListSchema({
        name: `${provider.name} models`,
        urls: models.map(model => `https://tokenrate.dev/models/${model.slug}`),
      })} />}
      <SitePage title={`${provider.name} model pricing on OpenRouter`}
        intro={lowest && <>For 1,000 input and 300 output tokens, <Link className="site-action" href={`/models/${lowest.slug}`}>{lowest.name}</Link> costs {formatMoney(exampleCost(lowest))} at base rates, the lowest estimate among this creator’s standard models without request fees.</>}
        action={<Link className="site-action" href="/providers">All creators →</Link>}
        meta={<p className="site-meta">USD per million tokens · Checked <time dateTime={MODELS_UPDATED_AT}>{MODELS_UPDATED_AT}</time> UTC
          {provider.url && <> · <a className="site-action" href={provider.url} target="_blank" rel="noopener noreferrer">Creator website ↗</a></>}</p>}>
        {models.length > 0
          ? <ModelDirectory models={models.map(catalogEntry)} singleProvider />
          : <p className="site-note">The catalog has no model rates for {provider.name} yet.</p>}
        <div className="site-stack mt-6">
          <RelatedPages title="Compare API prices" pages={comparisonLinks(models.map(m => m.slug))} />
          <RelatedPages title="Related pricing analysis" pages={getLinkedAnalysis("/providers/" + slug)} />
        </div>
      </SitePage>
    </>
  )
}
