import Link from 'next/link'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'
import { ALL_MODELS, MODELS_UPDATED_AT } from '@/lib/models'
import { buildMetadata } from '@/lib/seo'
import { cacheBreakEven } from '@/lib/token-cost.mjs'
import CacheSavings from './CacheSavings'

const path = '/tools/prompt-caching'
export const metadata = buildMetadata({
  title: 'Prompt Caching Calculator — Savings & Break-Even',
  description: 'Calculate the cache hit rate needed to save money on repeated prompts. Compare monthly cache reads and writes with uncached input at OpenRouter rates.',
  path,
})

export default function PromptCaching() {
  const quotes = ALL_MODELS.flatMap(({ name, slug, variant, input, output, read, write, context, bands }) => {
    const threshold = cacheBreakEven(input, read, write)
    if (variant || threshold == null || read == null || write == null) return []
    return [{ name, slug, input, output, read, write, context, bands, threshold }]
  }).sort((a, b) => a.name.localeCompare(b.name))
  return <ToolPage title="Prompt caching calculator" path={path} narrow
    intro="Estimate the monthly cost of a repeated prompt prefix. Each cache hit pays the read rate and each miss pays the full write rate.">
    {quotes.length > 0 ? <CacheSavings quotes={quotes} /> : <p>No comparable cache quotes are available.</p>}
    <p className="site-meta">OpenRouter base rates checked <time dateTime={MODELS_UPDATED_AT}>{MODELS_UPDATED_AT}</time> UTC.
      Includes standard listings with a cheaper read and a published write at or above the input rate.
      Confirm prefix eligibility, expiration and billing with the <Link href="/models" className="site-action">provider</Link>.
      Uses listed prompt bands above each threshold. Excludes storage, time-based adjustments, variable input and output.</p>
    <section className="site-section">
      <h2>When does prompt caching pay off?</h2>
      <p>Subtract the regular input price from the write price. Divide that premium by the difference between the write and read prices. Your hit rate must exceed the result to save money.</p>
      <p>For example, suppose a million tokens cost $2 as ordinary input, $2.50 to write and $0.50 to read. The break-even hit rate is $0.50 divided by $2, or 25%. With 10,000 requests and a 4,000-token prefix, a 75% hit rate cuts the prefix bill from $80 to $40.</p>
    </section>
    <RelatedPages pages={[
      { href: '/blog/cost-optimization/prompt-caching-save-90-percent-on-ai-costs', label: 'How prompt caching works' },
      { href: '/tools/api-cost-estimator', label: 'Include output and other input in a monthly forecast' },
    ]} />
  </ToolPage>
}
