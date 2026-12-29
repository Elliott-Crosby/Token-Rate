import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'
import TokenToUsdClient from './TokenToUsdClient'
import { calculatorRates, MODELS_UPDATED_AT } from '@/lib/models'

export const metadata: Metadata = buildMetadata({
  title: 'Token to USD Calculator: AI Tokens to Dollars',
  description:
    'Convert AI tokens to USD from 1K to 1 billion tokens and beyond. Compare GPT, Claude and Gemini rates or enter input and output counts for a request.',
  path: '/tools/token-to-usd',
})

const HOW_TO_STEPS = [
  {
    name: 'Enter a token count',
    text: 'Type the number of tokens you want to price. The calculator starts at 1,000,000 tokens so you see estimated costs instantly.',
  },
  {
    name: 'Find your model',
    text: 'Search by name — like Sonnet, GPT-4o, or Gemini — or tap a creator to narrow the list. Sort by clicking any column header.',
  },
  {
    name: 'Read input and output cost',
    text: 'A single count shows separate input and output estimates. Switch to Input + output and enter both usage counts to see the combined total. Check the model rate date and additional billing categories.',
  },
]

export default function TokenToUsdPage() {
  return (
    <ToolPage title="AI tokens to USD calculator" path="/tools/token-to-usd"
      intro="See what one million tokens cost at each model’s input or output rate. Choose Input + output to price both parts of a request."
      instructions={{ name: "Token to USD calculator", description: "Estimate the USD cost of input and output tokens across AI models.",
        url: SITE_URL + '/tools/token-to-usd', totalTime: 'PT30S', steps: HOW_TO_STEPS }}>
      <TokenToUsdClient models={calculatorRates} checkedAt={MODELS_UPDATED_AT} />
      <section className="site-section">
        <h2>How much do 1 billion tokens cost?</h2>
        <p>At an example price of $2 per million input tokens, a billion input tokens cost $2,000. If 800 million are input and 200 million are output at $10 per million, the total is $1,600 + $2,000 = $3,600.</p>
        <p className="site-meta">These are aggregate volumes across requests. Select 1B above for separate input and output estimates at each model’s base rates.</p>
      </section>
      <details className="site-disclosure">
        <summary>How the estimate works</summary>
        <p>Multiply input and output tokens by their respective rates per million, add the two amounts, then divide by one million.</p>
        <p>Use the counts returned by your API. If reasoning tokens are already included in output, count them once. Cache charges, batch discounts, other modalities, and provider-specific fees can change the invoice.</p>
        <p><Link className="site-action" href="/blog/fundamentals/tokens-to-dollars-conversion">Worked pricing example →</Link></p>
      </details>
      <RelatedPages pages={[
        { href: '/tools/claude-tokens-to-dollars', label: 'Claude tokens to dollars' },
        { href: '/tools/github-copilot-token-calculator', label: 'GitHub Copilot tokens to credits' },
        { href: '/tools/api-cost-estimator', label: 'Forecast monthly spend' },
        { href: '/', label: 'Full token calculator' },
      ]} />
    </ToolPage>
  )
}
