import Link from 'next/link'
import { buildMetadata } from '@/lib/seo'
import ConverterClient from '@/components/ConverterClient'
import JsonLd, { webAppSchema } from '@/components/JsonLd'
import { ALL_MODELS, getModelBySlug } from '@/lib/models'
import { formatMoney } from '@/lib/conversions'
import { getPricingCatalog } from '@/lib/pricing-catalog'
import './homepage.css'

const title = 'AI Token Calculator: Dollars, Tokens & Characters'
export const metadata = {
  ...buildMetadata({
    title,
    description: `Convert dollars to tokens or estimate API costs from tokens and characters. Compare input and output rates for ${ALL_MODELS.length} OpenRouter listings.`,
  }),
  title: { absolute: title + ' | TokenRate' },
}

// Cheapest to most expensive, covering the models people ask about by name.
const billion = ['gpt-6-luna', 'claude-haiku-5-5', 'gemini-4-hydrogen', 'gpt-6-2-sol', 'claude-sonnet-5-6', 'claude-opus-5-6', 'gpt-6-3-astra']
const usd = (n: number) => n >= 1 ? '$' + n.toLocaleString('en-US') : formatMoney(n)

export default function Home() {
  const examples = billion.flatMap(slug => getModelBySlug(slug) ?? []).sort((a, b) => a.input - b.input)
  const { providerGroups, checkedAt } = getPricingCatalog()

  return <>
    <div id="tr-mix">
      <JsonLd data={webAppSchema()} />
      <div className="tr-wrap calculator-content">
        <h1>AI token calculator</h1>
        <p className="tr-intro">Convert dollars, tokens or characters at OpenRouter rates. <Link className="site-action" href="/tools/token-to-usd">Price a full request</Link> or <Link className="site-action" href="/tools/compare-prices">compare model prices</Link>.</p>
        <ConverterClient providerGroups={providerGroups} checkedAt={checkedAt} />
      </div>
    </div>
    <div className="site-page site-stack">
        <section className="site-section">
          <h2>How much is a billion tokens?</h2>
          <p>A billion tokens costs 1,000 times the price per million, from about {usd(examples[0].input * 1000)} to {usd(examples.at(-1)!.output * 1000)} on these models. It is roughly 750 million English words.</p>
          <table className="site-data site-example-table">
            <thead><tr><th scope="col">Model</th><th scope="col" className="site-in text-right">1B input</th><th scope="col" className="site-out text-right">1B output</th><th scope="col" className="text-right">80% in, 20% out</th></tr></thead>
            <tbody>{examples.map(m => <tr key={m.slug}>
              <th scope="row" className="text-left"><Link className="site-action" href={'/models/' + m.slug}>{m.name}</Link></th>
              <td className="site-in text-right">{usd(m.input * 1000)}</td>
              <td className="site-out text-right">{usd(m.output * 1000)}</td>
              <td className="text-right">{usd(Math.round(m.input * 800 + m.output * 200))}</td>
            </tr>)}</tbody>
          </table>
          <p className="site-meta">Base rates before caching, batch discounts or long-prompt pricing. <Link className="site-action" href="/tools/token-to-usd">Price any token count</Link></p>
        </section>
        <section className="site-section">
          <h2>How many tokens does a dollar buy?</h2>
          <p>Divide 1,000,000 by the price per million tokens. At $2 per million input tokens, $1 buys 500,000 input tokens. At $10 per million output tokens, the same dollar buys 100,000 output tokens.</p>
          <nav className="site-chips mt-3" aria-label="More cost tools">
            <Link href="/tools/claude-tokens-to-dollars">Claude tokens to dollars</Link>
            <Link href="/tools/github-copilot-token-calculator">Copilot tokens to credits</Link>
            <Link href="/tools/words-to-tokens">Estimate tokens from text</Link>
            <Link href="/tools/api-cost-estimator">Estimate monthly API cost</Link>
            <Link href="/compare/cheapest-ai-models">Compare low-cost models</Link>
            <Link href="/about">Pricing sources</Link>
          </nav>
        </section>
    </div>
  </>
}
