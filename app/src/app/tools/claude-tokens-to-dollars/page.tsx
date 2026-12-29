import type { Metadata } from 'next'
import Link from 'next/link'
import { buildMetadata } from '@/lib/seo'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'
import FAQSection from '@/components/FAQSection'
import JsonLd, { faqSchema } from '@/components/JsonLd'
import TokenToUsdClient from '../token-to-usd/TokenToUsdClient'
import { calculatorRates, getModelsByProvider, MODELS_UPDATED_AT } from '@/lib/models'
import { formatMoney } from '@/lib/conversions'
import { affordableTokens } from '@/lib/token-cost.mjs'

const PATH = '/tools/claude-tokens-to-dollars'
const PRICING = 'https://platform.claude.com/docs/en/about-claude/pricing'

export const metadata: Metadata = buildMetadata({
  title: 'Claude Tokens to Dollars Calculator',
  description: 'Convert Claude tokens to USD. See what 1,000 to 1 billion tokens cost on Claude Haiku, Sonnet, Opus and Fable, and how many tokens $1 buys.',
  path: PATH,
})

const models = getModelsByProvider('anthropic').filter(m => !m.variant)
const slugs = new Set(models.map(m => m.slug))
// The newest listing in each Claude family, so the examples follow new releases.
const current = ['Haiku', 'Sonnet', 'Opus', 'Fable'].flatMap(family => models
  .filter(m => m.name.startsWith(`Claude ${family} `))
  .sort((a, b) => (b.created ?? 0) - (a.created ?? 0)).slice(0, 1))
const AMOUNTS = [1_000, 10_000, 100_000, 1_000_000, 10_000_000, 1_000_000_000]
const money = (n: number) => n >= 1000 ? '$' + n.toLocaleString('en-US') : formatMoney(n)
const tokens = (n: number) => n.toLocaleString('en-US')

export default function ClaudeTokensPage() {
  const sonnet = current.find(m => m.name.includes('Sonnet'))!
  const tiered = current.filter(m => m.bands?.length)
  const faqs = [
    { question: 'How many Claude tokens is $1?',
      answer: `${current.map(m => `$1 buys ${tokens(affordableTokens(1, m.input / 1e6))} input tokens or ${tokens(affordableTokens(1, m.output / 1e6))} output tokens on ${m.name}`).join('. ')}.` },
    { question: 'How much are 1 million Claude tokens worth?',
      answer: `${current.map(m => `${m.name}: ${money(m.input)} as input or ${money(m.output)} as output`).join('. ')}.` },
    { question: 'How much is 1 billion Claude tokens?',
      answer: `On ${sonnet.name}, 1 billion input tokens cost ${money(sonnet.input * 1000)} and 1 billion output tokens cost ${money(sonnet.output * 1000)} at base rates. Cached input and batch jobs cost less.` },
    { question: 'Do Claude Pro and Max charge per token?',
      answer: 'No. Those plans have a fixed price and usage limits. The dollar figures here show what the same tokens would cost through the API.' },
  ]
  return (
    <ToolPage title="Claude tokens to dollars" path={PATH}
      intro="Enter a token count to see its cost in USD on every listed Claude model. Input is what you send. Output is what Claude writes.">
      <TokenToUsdClient tool="claude_tokens" models={calculatorRates.filter(m => slugs.has(m.slug))} checkedAt={MODELS_UPDATED_AT} />
      <section className="site-section">
        <h2>Claude token costs from 1,000 to 1 billion</h2>
        <p className="site-meta">Input cost / output cost in USD at base rates.</p>
        <div className="site-data-scroll" tabIndex={0} role="region" aria-label="Claude token costs by amount">
          <table className="site-data" style={{ minWidth: '36rem' }}>
            <thead><tr><th scope="col">Tokens</th>{current.map(m => <th key={m.slug} scope="col" className="text-right">
              <Link className="site-action" href={'/models/' + m.slug}>{m.name}</Link></th>)}</tr></thead>
            <tbody>{AMOUNTS.map(n => <tr key={n}>
              <th scope="row" className="text-left">{tokens(n)}</th>
              {current.map(m => <td key={m.slug} className="text-right">{money(n * m.input / 1e6)} / {money(n * m.output / 1e6)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="site-section">
        <h2>What changes the real cost</h2>
        <ul className="list-disc space-y-1 pl-5 text-[15px] text-[var(--site-muted)]">
          {sonnet.read != null && <li>Cached input is cheaper. A repeated prompt on {sonnet.name} reads at {money(sonnet.read)} per million tokens instead of {money(sonnet.input)}. <Link className="site-action" href="/tools/prompt-caching">Work out your savings</Link>.</li>}
          <li>Batch jobs cost half the base input and output rates.</li>
          {tiered.map(m => <li key={m.slug}>{m.name} costs more for long prompts. Above {tokens(m.bands![0].threshold)} input tokens, the whole request is billed at {money(m.bands![0].input)} input and {money(m.bands![0].output)} output per million.</li>)}
          <li>Claude 4.7 and later use a newer tokenizer that produces about 30% more tokens for the same text than earlier Claude models, so compare total cost and not only the rate. Source: <a className="site-action" href={PRICING}>Anthropic pricing</a>.</li>
        </ul>
      </section>
      <JsonLd data={faqSchema(faqs)} />
      <FAQSection faqs={faqs} />
      <RelatedPages pages={[
        { href: '/blog/providers/claude-api-pricing-guide-2026', label: 'Claude API pricing guide' },
        { href: '/providers/anthropic', label: 'All Claude model prices' },
        { href: '/tools/token-to-usd', label: 'Compare with GPT, Gemini and others' },
      ]} />
    </ToolPage>
  )
}
