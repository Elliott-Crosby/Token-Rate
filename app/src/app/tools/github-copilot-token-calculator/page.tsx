import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/seo'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'
import FAQSection from '@/components/FAQSection'
import JsonLd, { faqSchema } from '@/components/JsonLd'
import snapshot from '../../../../content/copilot-rates.json'
import type { CopilotModel } from '@/lib/copilot.mjs'
import CopilotClient from './CopilotClient'

const PATH = '/tools/github-copilot-token-calculator'
const models = snapshot.models as CopilotModel[]
const credits = (usd: number) => (usd * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })
const plan = (name: string) => snapshot.plans.find(p => p.name === name)?.credits.toLocaleString('en-US')

export const metadata: Metadata = buildMetadata({
  title: 'GitHub Copilot Token Cost Calculator',
  description: 'Convert GitHub Copilot tokens to AI credits and dollars. Pick a model, enter your tokens and see how far each Copilot plan goes.',
  path: PATH,
})

export default function CopilotPage() {
  const example = models.find(m => m.name === 'Claude Sonnet 5.6') ?? models[0]
  const faqs = [
    { question: 'How much is one GitHub Copilot AI credit?', answer: 'One AI credit is $0.01 USD, so 100 credits are $1.' },
    { question: 'How do I convert tokens to Copilot credits?',
      answer: `Multiply each token count by the model's price per million, add the results, divide by 1,000,000, then multiply by 100. On ${example.name}, 10,000 input tokens cost ${credits(example.input / 100)} credits and 2,000 output tokens cost ${credits(example.output / 500)} credits.` },
    { question: 'How many AI credits does each plan include?',
      answer: `Each month, Copilot Pro includes ${plan('Copilot Pro')}, Pro+ includes ${plan('Copilot Pro+')} and Max includes ${plan('Copilot Max')}. Business includes ${plan('Copilot Business')} per user and Enterprise ${plan('Copilot Enterprise')} per user, pooled across the account. Unused credits do not roll over.` },
    { question: 'Do code completions use AI credits?', answer: 'No. GitHub does not bill code completions or next edit suggestions in AI credits.' },
    { question: 'Why does my usage differ from this estimate?',
      answer: 'Agent sessions make several model calls per task, and each call resends context. GitHub also gives paid plans a 10% model discount for auto model selection in Copilot Chat and the cloud agent. This calculator uses the full listed rate.' },
  ]
  return (
    <ToolPage title="GitHub Copilot token calculator" path={PATH}
      intro="Turn Copilot tokens into AI credits and dollars, then see how many requests each plan covers.">
      <CopilotClient models={models} plans={snapshot.plans} initial={example.name} />
      <section className="site-section">
        <h2>Copilot credits per million tokens</h2>
        <p className="site-meta">1 credit = $0.01. Checked <time dateTime={snapshot.checkedAt}>{snapshot.checkedAt}</time>. Rates adapted from <a className="site-action" href={snapshot.sources.rates}>GitHub Docs</a> under <a className="site-action" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> and converted to credits.</p>
        <div className="site-data-scroll" tabIndex={0} role="region" aria-label="Copilot credits per million tokens by model">
          <table className="site-data" style={{ minWidth: '34rem' }}>
            <thead><tr><th scope="col">Model</th><th scope="col" className="text-right">Input</th><th scope="col" className="text-right">Cached input</th><th scope="col" className="text-right">Cache write</th><th scope="col" className="text-right">Output</th></tr></thead>
            <tbody>{models.flatMap(m => [{ label: m.name, note: m.creator, rate: m }, ...(m.long ? [{ label: m.name, note: `Above ${m.long.threshold.toLocaleString('en-US')} prompt tokens`, rate: m.long }] : [])])
              .map(({ label, note, rate }) => <tr key={label + note}>
                <th scope="row" className="text-left">{label}<small className="block font-normal text-[var(--site-muted)]">{note}</small></th>
                <td className="text-right">{credits(rate.input)}</td><td className="text-right">{credits(rate.cached)}</td>
                <td className="text-right">{rate.write == null ? '—' : credits(rate.write)}</td><td className="text-right">{credits(rate.output)}</td>
              </tr>)}</tbody>
          </table>
        </div>
      </section>
      <JsonLd data={faqSchema(faqs)} />
      <FAQSection faqs={faqs} />
      <p className="site-meta">Plan credits: <a className="site-action" href={snapshot.sources.individuals}>individual plans</a> and <a className="site-action" href={snapshot.sources.organizations}>Business and Enterprise</a>. TokenRate is not affiliated with GitHub.</p>
      <RelatedPages pages={[
        { href: '/tools/token-to-usd', label: 'Price the same tokens through an API' },
        { href: '/tools/claude-tokens-to-dollars', label: 'Claude tokens to dollars' },
        { href: '/tools/prompt-caching', label: 'See how caching changes the bill' },
      ]} />
    </ToolPage>
  )
}
