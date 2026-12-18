import Link from 'next/link'
import { ALL_COMPARISONS } from '@/lib/comparisons'
import { articlePath, getComparisonArticles } from '@/lib/blog'
import { buildMetadata } from '@/lib/seo'
import JsonLd, { breadcrumbSchema } from '@/components/JsonLd'
import RelatedPages from '@/components/RelatedPages'
import SitePage from '@/components/SitePage'

export const metadata = buildMetadata({
  title: 'AI Model Comparisons — Side-by-Side LLM Reviews',
  description: 'Compare AI models by pricing, context windows, and sample request costs.',
  path: '/compare',
})

export default function CompareIndex() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Comparisons', url: 'https://tokenrate.dev/compare' },
      ])} />
      <SitePage title="Model comparisons" action={<Link className="site-action" href="/tools/compare-prices">Compare prices →</Link>}>
        <RelatedPages pages={[
          ...getComparisonArticles().map(post => ({
            href: articlePath(post), label: post.title, description: post.description,
          })),
          ...ALL_COMPARISONS.filter(c => !c.noIndex).map(comparison => ({
            href: `/compare/${comparison.slug}`, label: comparison.title, description: comparison.description,
          })),
        ]} />
      </SitePage>
    </>
  )
}
