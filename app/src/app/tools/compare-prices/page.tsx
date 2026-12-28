import { buildMetadata } from '@/lib/seo'
import { getPricingCatalog } from '@/lib/pricing-catalog'
import PriceCompareClient from '@/components/PriceCompareClient'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'

export const metadata = buildMetadata({
  title: 'Compare AI Token Prices — Multi-Model Price Comparison',
  description: 'Compare model input and output prices, quality, and context windows side by side.',
  path: '/tools/compare-prices',
})

export default function ComparePricesPage() {
  const { providerGroups } = getPricingCatalog()
  return (
    <ToolPage title="Compare model prices" path="/tools/compare-prices"
      intro="Select models from one or more creators to compare input and output rates, context windows and quality scores.">
      <PriceCompareClient providerGroups={providerGroups} />
      <p className="site-meta">OpenRouter base rates. Quality uses the Artificial Analysis index. Value divides that score by input dollars per million tokens.</p>
      <RelatedPages pages={[
        { href: '/blog/comparisons/artificial-analysis-intelligence-index-vs-arena-elo', label: 'Artificial Analysis vs Arena.ai scores' },
        { href: '/blog/comparisons/workload-cost-benchmarks', label: 'Five modeled API workloads' },
        { href: '/compare', label: 'Compare costs for example workloads' },
        { href: '/compare/cheapest-ai-models', label: 'Cheapest models for a sample request' },
      ]} />
    </ToolPage>
  )
}
