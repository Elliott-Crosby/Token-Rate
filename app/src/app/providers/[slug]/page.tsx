import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PROVIDERS, getProviderBySlug, getModelsByProvider } from '@/lib/models'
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
  const cheapest = [...models].sort((a, b) => a.inputPricePerMillion - b.inputPricePerMillion)[0]
  return buildMetadata({
    title: `${provider.name} Model Pricing on OpenRouter`,
    description: cheapest
      ? `${provider.name} model pricing on OpenRouter for ${models.length} models, starting at $${cheapest.inputPricePerMillion}/1M input tokens.`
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
        action={<Link className="site-action" href="/providers">All creators →</Link>}
        meta={provider.url && <p className="site-meta"><a className="site-action" href={provider.url} target="_blank" rel="noopener noreferrer">Creator website ↗</a></p>}>
        {models.length > 0
          ? <ModelDirectory models={models.map(catalogEntry)} singleProvider />
          : <p className="site-note">The catalog has no model rates for {provider.name} yet.</p>}
        <RelatedPages title="Related pricing analysis" pages={getLinkedAnalysis("/providers/" + slug)} />
      </SitePage>
    </>
  )
}
