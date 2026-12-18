import type { Metadata } from 'next'
import ConverterClient from '@/components/ConverterClient'
import JsonLd, { webAppSchema } from '@/components/JsonLd'
import { ALL_MODELS } from '@/lib/models'
import { getPricingCatalog } from '@/lib/pricing-catalog'
import { SITE_URL } from '@/lib/seo'
import './homepage.css'

export const metadata: Metadata = {
  title: { absolute: 'AI Token Calculator — OpenRouter Pricing | TokenRate' },
  description: `Free AI token calculator with OpenRouter pricing. Convert tokens to dollars and compare base costs across ${ALL_MODELS.length} model listings.`,
  alternates: { canonical: SITE_URL },
}

export default function Home() {
  const { providerGroups, checkedAt } = getPricingCatalog()

  return (
    <div id="tr-mix">
      <JsonLd data={webAppSchema()} />
      <div className="tr-wrap calculator-content">
        <h1>AI token calculator</h1>
        <ConverterClient providerGroups={providerGroups} checkedAt={checkedAt} />
      </div>
    </div>
  )
}
