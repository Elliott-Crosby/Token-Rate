import Link from 'next/link'
import { buildMetadata } from '@/lib/seo'
import ConverterClient from '@/components/ConverterClient'
import JsonLd, { webAppSchema } from '@/components/JsonLd'
import { ALL_MODELS } from '@/lib/models'
import { getPricingCatalog } from '@/lib/pricing-catalog'
import './homepage.css'

const title = 'AI Token Calculator — Dollars, Tokens & Characters'
export const metadata = {
  ...buildMetadata({
    title,
    description: `Convert dollars to tokens or estimate API costs from tokens and characters. Compare input and output rates for ${ALL_MODELS.length} OpenRouter listings.`,
  }),
  title: { absolute: title + ' | TokenRate' },
}

export default function Home() {
  const { providerGroups, checkedAt } = getPricingCatalog()

  return (
    <div id="tr-mix">
      <JsonLd data={webAppSchema()} />
      <div className="tr-wrap calculator-content">
        <h1>AI token calculator</h1>
        <p className="tr-intro">Convert dollars, tokens or characters at OpenRouter rates. <Link className="site-action" href="/tools/token-to-usd">Price a full request</Link> or <Link className="site-action" href="/tools/compare-prices">compare model prices</Link>.</p>
        <ConverterClient providerGroups={providerGroups} checkedAt={checkedAt} />
        <section className="site-section mt-6">
          <h2>How many tokens does a dollar buy?</h2>
          <p>Divide 1,000,000 by the price per million tokens. At $2 per million input tokens, $1 buys 500,000 input tokens. At $10 per million output tokens, the same dollar buys 100,000 output tokens.</p>
          <nav className="site-chips mt-3" aria-label="More cost tools">
            <Link href="/tools/words-to-tokens">Estimate tokens from text</Link>
            <Link href="/tools/api-cost-estimator">Estimate monthly API cost</Link>
            <Link href="/compare/cheapest-ai-models">Compare low-cost models</Link>
            <Link href="/about">Pricing sources</Link>
          </nav>
        </section>
      </div>
    </div>
  )
}
