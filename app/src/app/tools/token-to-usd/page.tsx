import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'
import TokenToUsdClient from './TokenToUsdClient'

export const metadata: Metadata = buildMetadata({
  title: 'Token to USD Calculator — Convert AI Tokens to Dollars',
  description:
    'Convert tokens to USD across AI models. Compare a single token count or enter input and output usage separately to estimate your total API cost.',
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
    <ToolPage title="Token to USD calculator" path="/tools/token-to-usd"
      intro="Price a request from its input and output token counts."
      instructions={{ name: "Token to USD calculator", description: "Estimate the USD cost of input and output tokens across AI models.",
        url: SITE_URL + '/tools/token-to-usd', totalTime: 'PT30S', steps: HOW_TO_STEPS }}>
      <TokenToUsdClient />
      <details className="site-disclosure">
        <summary>How the estimate works</summary>
        <p>Multiply input and output tokens by their respective rates per million, add the two amounts, then divide by one million.</p>
        <p>Use the counts returned by your API. If reasoning tokens are already included in output, count them once. Cache charges, batch discounts, other modalities, and provider-specific fees can change the invoice.</p>
        <p><Link className="site-action" href="/blog/fundamentals/tokens-to-dollars-conversion">Worked pricing example →</Link></p>
      </details>
      <RelatedPages pages={[
        { href: '/tools/api-cost-estimator', label: 'Forecast monthly spend' },
        { href: '/', label: 'Full token calculator' },
      ]} />
    </ToolPage>
  )
}
