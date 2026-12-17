import { buildMetadata } from '@/lib/seo'
import { getPricingCatalog } from '@/lib/pricing-catalog'
import PriceCompareClient from '@/components/PriceCompareClient'
import ToolPage from '@/components/ToolPage'

export const metadata = buildMetadata({
  title: 'Compare AI Token Prices — Multi-Model Price Comparison',
  description: 'Compare model input and output prices, quality, and context windows side by side.',
  path: '/tools/compare-prices',
})

export default async function ComparePricesPage() {
  const { providerGroups, pricingLive } = await getPricingCatalog()
  return (
    <ToolPage title="Compare model prices" path="/tools/compare-prices">
      <PriceCompareClient providerGroups={providerGroups} />
      {!pricingLive && <p className="site-meta">Rates are from the saved catalog.</p>}
    </ToolPage>
  )
}
