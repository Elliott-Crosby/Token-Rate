import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ALL_COMPARISONS, getComparisonBySlug, getComparisonModels } from '@/lib/comparisons'
import { buildMetadata } from '@/lib/seo'
import SitePage from '@/components/SitePage'
import ModelTable from '../../models/ModelTable'
import FAQSection from '@/components/FAQSection'
import JsonLd, { faqSchema, breadcrumbSchema, datasetSchema, itemListSchema } from '@/components/JsonLd'
import { COMPARISON_FAQS } from '@/lib/faqs'

export function generateStaticParams() {
  return ALL_COMPARISONS.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const comp = getComparisonBySlug(slug)
  if (!comp) return {}
  return buildMetadata({
    title: comp.title,
    description: comp.description,
    path: `/compare/${slug}`,
  })
}

export default async function ComparePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const comparison = getComparisonBySlug(slug)
  if (!comparison) notFound()

  const models = getComparisonModels(comparison)
  const blendedCost = (model: (typeof models)[number]) => model.inputPricePerMillion + 0.3 * model.outputPricePerMillion
  const [least, next] = [...models].sort((a, b) => blendedCost(a) - blendedCost(b))
  const cheapest = next && blendedCost(least) < blendedCost(next) ? least.slug : undefined
  const markers = Object.fromEntries(models.map(model => [
    model.slug, [
      ...(comparison.winnerSlug === model.slug ? ['Our pick'] : []),
      ...(cheapest === model.slug ? ['Lowest blended cost'] : []),
    ],
  ]))
  const url = `https://tokenrate.dev/compare/${slug}`

  return (
    <>
      <JsonLd data={faqSchema(COMPARISON_FAQS)} />
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Comparisons', url: 'https://tokenrate.dev/compare' },
        { name: comparison.title, url },
      ])} />
      <JsonLd data={datasetSchema({
        name: comparison.title, description: comparison.description,
        url, dateModified: comparison.updatedAt, keywords: comparison.tags,
      })} />
      <JsonLd data={itemListSchema({
        name: comparison.title, urls: models.map(model => `https://tokenrate.dev/models/${model.slug}`),
      })} />
      <SitePage title={comparison.title} intro={comparison.description}
        action={<Link className="site-action" href="/tools/compare-prices">Compare prices →</Link>}
        meta={<p className="site-meta">Updated <time dateTime={comparison.updatedAt}>{comparison.updatedAt}</time></p>}>
        <div className="site-stack">
          <section className="site-section">
            <h2>Verdict</h2>
            <p className="site-prose">{comparison.verdict}</p>
          </section>
          <section className="site-section">
            <h2>Pricing and specs</h2>
            <ModelTable models={models} markers={markers} />
            {cheapest && <p className="site-meta">Blended cost assumes 3 output tokens per 10 input tokens.</p>}
          </section>
          <section className="site-section">
            <h2>Model notes</h2>
            {models.map(model => (
              <details className="site-disclosure" key={model.slug}>
                <summary>{model.name}</summary>
                <p>{model.description}</p>
                {model.strengths.length > 0 && <ul className="list-disc space-y-1 pl-5">
                  {model.strengths.slice(0, 2).map(strength => <li key={strength}>{strength}</li>)}
                </ul>}
              </details>
            ))}
          </section>
          <FAQSection faqs={COMPARISON_FAQS} />
          <Link className="site-action" href="/compare">All comparisons →</Link>
        </div>
      </SitePage>
    </>
  )
}
