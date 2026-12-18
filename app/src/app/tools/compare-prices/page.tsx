import { buildMetadata } from '@/lib/seo'
import { getPricingCatalog } from '@/lib/pricing-catalog'
import PriceCompareClient from '@/components/PriceCompareClient'
import ToolPage from '@/components/ToolPage'

export const metadata = buildMetadata({
  title: 'Compare AI Token Prices — Multi-Model Price Comparison',
  description: 'Compare model input and output prices, quality, and context windows side by side.',
  path: '/tools/compare-prices',
})

export default function ComparePricesPage() {
  const { providerGroups } = getPricingCatalog()
  return (
    <ToolPage title="Compare model prices" path="/tools/compare-prices">
      <PriceCompareClient providerGroups={providerGroups} />
      <p className="site-meta">OpenRouter base rates. Quality uses the Artificial Analysis index. Value divides that score by input dollars per million tokens.</p>
    </ToolPage>
  )
}
