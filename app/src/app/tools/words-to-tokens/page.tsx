import { studyRows, tokenCsv } from '@/lib/research'
import samples from '../../../../public/research/tokenizers/samples.json'
import type { Metadata } from 'next'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'
import WordsToTokensClient from './WordsToTokensClient'
import { calculatorRates } from '@/lib/models'

export const metadata: Metadata = buildMetadata({
  title: 'Words to Tokens Converter — Estimate AI Token Count Free',
  description:
    'Estimate tokens from words or characters and compare API costs. See English word count examples from a 100-word email to an 80,000-word novel.',
  path: '/tools/words-to-tokens',
})

const HOW_TO_STEPS = [
  {
    name: 'Paste your text',
    text: 'Copy and paste any text (prompt, document, code snippet) into the input field. The tool accepts plain text in any language.',
  },
  {
    name: 'Read the token count',
    text: 'The estimator instantly displays the approximate token count using the rough English estimate of four characters per token.',
  },
  {
    name: 'Compare costs across models',
    text: 'Compare the estimated cost of the same text on Claude, GPT and Gemini models.',
  },
]

export default function WordsToTokensPage() {
  const rows = studyRows(tokenCsv)
  const study = Object.entries(samples).map(([name,text]) => ({
    name,text, counts: rows.filter(r => r[0] === name).map(r => Number(r[4])),
  }))
  const examples = ['claude-sonnet-5-6', 'claude-haiku-5-5', 'gpt-6-3-astra', 'gpt-4o-mini', 'gemini-4-carbon', 'gemini-3-5-flash']
  return (
    <ToolPage title="Words to tokens" path="/tools/words-to-tokens"
      intro="Estimate tokens and costs from pasted text. The estimate uses about four characters per English token. Code, emoji and other languages can vary widely." narrow
      instructions={{ name: "Words to tokens", description: "Estimate tokens in a piece of text and compare API costs.",
        url: SITE_URL + '/tools/words-to-tokens', totalTime: 'PT30S', steps: HOW_TO_STEPS }}>
      <WordsToTokensClient study={study} models={calculatorRates.filter(m => examples.includes(m.slug))} />
      <details className="site-disclosure">
        <summary>English reference · about 0.75 words per token</summary>
        <table className="site-data">
          <thead><tr><th scope="col">Example</th><th scope="col" className="text-right">Words</th><th scope="col" className="text-right site-in">Est. tokens</th></tr></thead>
          <tbody>
            {[
              ['Short email', 100] as const,
              ['Standard email', 250] as const,
              ['Blog post', 1000] as const,
              ['Long article', 3000] as const,
              ['Short story', 7500] as const,
              ['Novella', 40000] as const,
              ['Full novel', 80000] as const,
            ].map(([label, words]) => (
              <tr key={label}><th scope="row" className="text-left">{label}</th><td className="text-right">{words.toLocaleString('en-US')}</td><td className="site-in text-right">~{Math.round(words / 0.75).toLocaleString('en-US')}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
      <RelatedPages pages={[
        { href: '/tools/token-to-usd', label: 'Price a request' },
        { href: '/blog/fundamentals/how-many-tokens-in-1000-words', label: 'Token reference guide' },
      ]} />
    </ToolPage>
  )
}
