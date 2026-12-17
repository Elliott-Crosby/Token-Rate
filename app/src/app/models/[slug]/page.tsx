import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ALL_MODELS, getModelBySlug, getRelatedModels } from '@/lib/models'
import { buildMetadata } from '@/lib/seo'
import SitePage from '@/components/SitePage'
import { pricePerMillion } from '../ModelTable'
import { TIER_LABELS } from '@/lib/tier'
import FAQSection from '@/components/FAQSection'
import RelatedPages from '@/components/RelatedPages'
import JsonLd, { faqSchema, breadcrumbSchema, productSchema } from '@/components/JsonLd'
import { MODEL_FAQS } from '@/lib/faqs'
import { getLivePricing, resolveModelPricing } from '@/lib/pricing-live'
import { formatMoney } from '@/lib/conversions'

export function generateStaticParams() {
  return ALL_MODELS.map((m) => ({ slug: m.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const model = getModelBySlug(slug)
  if (!model) return {}
  // Variant pages (speed tiers, dated snapshots) duplicate a primary model — keep
  // them usable but out of the index so they don't dilute crawl budget.
  return buildMetadata({
    title: `${model.name} Pricing, Context Window & API Cost`,
    description: `${model.name} API pricing: $${model.inputPricePerMillion}/1M input, $${model.outputPricePerMillion}/1M output. ${model.contextWindow.toLocaleString()}-token context window. See cost examples, strengths, and model comparisons.`,
    path: `/models/${slug}`,
    noIndex: model.variant,
  })
}

const TOKEN_EXAMPLES = [
  { label: '1,000-word article', tokens: 1333 },
  { label: '10-page document', tokens: 3333 },
  { label: '1,000 lines of code', tokens: 5000 },
  { label: '100K-token document', tokens: 100000 },
]

export default async function ModelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const model = getModelBySlug(slug)
  if (!model) notFound()

  const live = await getLivePricing(model)
  const pricing = resolveModelPricing(model, live)
  const { inputPricePerMillion: input, outputPricePerMillion: output } = pricing
  const faqs = MODEL_FAQS(model.name, input, output)
  const url = `https://tokenrate.dev/models/${slug}`
  const notes = [
    { label: 'Strengths', items: model.strengths },
    { label: 'Limitations', items: model.weaknesses },
    { label: 'Use cases', items: model.useCases },
  ].filter(section => section.items.length > 0)

  return (
    <>
      <JsonLd data={faqSchema(faqs)} />
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Models', url: 'https://tokenrate.dev/models' },
        { name: model.name, url },
      ])} />
      <JsonLd data={productSchema({
        name: model.name, description: model.description, url, brand: model.provider,
        inputPrice: input, outputPrice: output, updatedAt: model.updatedAt,
      })} />
      <SitePage title={`${model.name} pricing`}
        action={<Link className="site-action" href="/tools/token-to-usd">Price a request →</Link>}
        meta={<p className="site-meta"><Link className="site-action" href={`/providers/${model.providerSlug}`}>{model.provider}</Link> · {TIER_LABELS[model.tier]} · {pricing.source === 'live' ? 'Live OpenRouter rates' : <>Catalog rates, updated <time dateTime={model.updatedAt}>{model.updatedAt}</time></>}</p>}>
        <div className="site-stack">
          <dl className="site-facts">
            <div><dt>Input / 1M tokens</dt><dd className="site-in">{pricePerMillion.format(input)}</dd></div>
            <div><dt>Output / 1M tokens</dt><dd className="site-out">{pricePerMillion.format(output)}</dd></div>
            <div><dt>Context window</dt><dd>{model.contextWindow.toLocaleString('en-US')}</dd></div>
            <div><dt>Maximum output</dt><dd>{model.outputLimit.toLocaleString('en-US')}</dd></div>
          </dl>
          <p className="site-prose">{model.description}</p>
          <section className="site-section">
            <h2>Cost examples</h2>
            <p className="site-meta">Output examples assume 3 output tokens per 10 input tokens.</p>
            <div className="site-data-scroll">
              <table className="site-data site-example-table">
                <thead><tr><th scope="col">Example</th><th scope="col" className="text-right">Input tokens</th><th scope="col" className="text-right site-in">Input cost</th><th scope="col" className="text-right site-out">Output cost</th></tr></thead>
                <tbody>
                  {TOKEN_EXAMPLES.map(({ label, tokens }) => (
                    <tr key={label}>
                      <th scope="row" className="text-left">{label}</th>
                      <td className="text-right">{tokens.toLocaleString('en-US')}</td>
                      <td className="site-in text-right">{formatMoney(tokens * input / 1_000_000)}</td>
                      <td className="site-out text-right">{formatMoney(tokens * 0.3 * output / 1_000_000)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {notes.length > 0 && (
            <section className="site-section">
              <h2>Model notes</h2>
              {notes.map(({ label, items }) => (
                <details className="site-disclosure" key={label}>
                  <summary>{label}</summary>
                  <ul className="list-disc space-y-1 pl-5">{items.map(item => <li key={item}>{item}</li>)}</ul>
                </details>
              ))}
            </section>
          )}
          <FAQSection faqs={faqs} />
          <RelatedPages title="Related models" pages={getRelatedModels(model).map(related => ({
            href: `/models/${related.slug}`, label: related.name,
            description: `${related.provider} · ${pricePerMillion.format(related.inputPricePerMillion)} / 1M input`,
          }))} />
        </div>
      </SitePage>
    </>
  )
}
