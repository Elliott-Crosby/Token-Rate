import type { Metadata } from 'next'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import ToolPage from '@/components/ToolPage'
import RelatedPages from '@/components/RelatedPages'
import WordsToTokensClient from './WordsToTokensClient'

export const metadata: Metadata = buildMetadata({
  title: 'Words to Tokens Converter — Estimate AI Token Count Free',
  description:
    'Paste any text to instantly estimate the AI token count. See how many tokens your text uses across GPT-4o, Claude, and Gemini models. Free, no login required.',
  path: '/tools/words-to-tokens',
})

const HOW_TO_STEPS = [
  {
    name: 'Paste your text',
    text: 'Copy and paste any text (prompt, document, code snippet) into the input field. The tool accepts plain text in any language.',
  },
  {
    name: 'Read the token count',
    text: 'The estimator instantly displays the approximate token count using the standard 4-characters-per-token English approximation.',
  },
  {
    name: 'Compare costs across models',
    text: 'See what the same text would cost as input on Claude, GPT-4o, Gemini, and other major AI models — side by side.',
  },
]

export default function WordsToTokensPage() {
  return (
    <ToolPage title="Words to tokens" path="/tools/words-to-tokens"
      intro="Estimate tokens and costs from pasted text. The estimate uses four characters per token." narrow
      instructions={{ name: "Words to tokens", description: "Estimate tokens in a piece of text and compare API costs.",
        url: SITE_URL + '/tools/words-to-tokens', totalTime: 'PT30S', steps: HOW_TO_STEPS }}>
      <WordsToTokensClient />
      <details className="site-disclosure">
        <summary>Word-to-token reference</summary>
        <table className="site-data">
          <thead><tr><th scope="col">Example</th><th scope="col" className="text-right">Words</th><th scope="col" className="text-right site-in">Est. tokens</th></tr></thead>
          <tbody>
            {[
              ['Short email', 100, 133],
              ['Standard email', 250, 333],
              ['Blog post', 1000, 1333],
              ['Long article', 3000, 4000],
              ['Short story', 7500, 10000],
              ['Novella', 40000, 53333],
              ['Full novel', 80000, 106666],
            ].map(([label, words, tokens]) => (
              <tr key={label}><th scope="row" className="text-left">{label}</th><td className="text-right">{words.toLocaleString('en-US')}</td><td className="site-in text-right">~{tokens.toLocaleString('en-US')}</td></tr>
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
