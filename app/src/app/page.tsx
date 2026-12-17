import type { Metadata } from 'next'
import ConverterClient from '@/components/ConverterClient'
import JsonLd, { webAppSchema } from '@/components/JsonLd'
import { ALL_MODELS } from '@/lib/models'
import { getPricingCatalog } from '@/lib/pricing-catalog'
import { SITE_URL } from '@/lib/seo'
import './homepage.css'

export const metadata: Metadata = {
  title: { absolute: 'AI Token Calculator — Free, Live Pricing | TokenRate' },
  description: `Free AI token calculator with live pricing. Convert tokens to dollars and compare AI cost across Claude, GPT-5, Gemini, and ${ALL_MODELS.length}+ models instantly.`,
  alternates: { canonical: SITE_URL },
}

export default async function Home() {
  const { providerGroups, pricingLive } = await getPricingCatalog()

  return (
    <div id="tr-mix">
      <JsonLd data={webAppSchema()} />
      <div className="tr-wrap calculator-content">
        <h1>AI token calculator</h1>
        <ConverterClient providerGroups={providerGroups} pricingLive={pricingLive} />
      </div>
    </div>
  )
}
