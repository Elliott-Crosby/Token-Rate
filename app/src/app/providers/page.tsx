import Link from 'next/link'
import { ALL_MODELS, PROVIDERS } from '@/lib/models'
import { buildMetadata } from '@/lib/seo'
import JsonLd, { breadcrumbSchema } from '@/components/JsonLd'
import RelatedPages from '@/components/RelatedPages'
import SitePage from '@/components/SitePage'

export const metadata = buildMetadata({
  title: 'Model Creators — OpenRouter Rates',
  description: 'Find model lineups and OpenRouter prices by creator.',
  path: '/providers',
})

export default function ProvidersIndex() {
  const counts = new Map<string, number>()
  for (const model of ALL_MODELS) counts.set(model.providerSlug, (counts.get(model.providerSlug) ?? 0) + 1)
  const pages = PROVIDERS.map(provider => {
    const count = counts.get(provider.slug) ?? 0
    const description = count ? `${count} ${count === 1 ? 'model' : 'models'}` : 'No current listings'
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
