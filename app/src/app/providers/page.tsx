import Link from 'next/link'
import { ALL_MODELS, PROVIDERS } from '@/lib/models'
import { buildMetadata } from '@/lib/seo'
import JsonLd, { breadcrumbSchema } from '@/components/JsonLd'
import RelatedPages from '@/components/RelatedPages'
import SitePage from '@/components/SitePage'

export const metadata = buildMetadata({
  title: 'LLM API Pricing by Model Creator',
  description: 'Browse OpenRouter token prices by creator, including OpenAI, Anthropic, Google and DeepSeek. Compare model families and sample request costs.',
  path: '/providers',
})

export default function ProvidersIndex() {
  const counts = new Map<string, number>()
  for (const model of ALL_MODELS) counts.set(model.providerSlug, (counts.get(model.providerSlug) ?? 0) + 1)
  const pages = PROVIDERS.filter(provider => counts.has(provider.slug)).map(provider => {
    const count = counts.get(provider.slug) ?? 0
    const description = `${count} ${count === 1 ? 'model' : 'models'}`
    return { href: `/providers/${provider.slug}`, label: provider.name, description }
  })
  return (
    <>
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Providers', url: 'https://tokenrate.dev/providers' },
      ])} />
      <SitePage title="Model creators" action={<Link className="site-action" href="/models">All models →</Link>}>
        <RelatedPages pages={pages} />
      </SitePage>
    </>
  )
}
