import type { Metadata } from 'next'
import Link from 'next/link'
import { ALL_MODELS } from '@/lib/models'
import { buildMetadata } from '@/lib/seo'
import JsonLd, { breadcrumbSchema } from '@/components/JsonLd'
import ModelDirectory from './ModelDirectory'
import { catalogEntry } from './ModelTable'
import styles from './directory.module.css'

export const metadata: Metadata = buildMetadata({
  title: 'AI Model Pricing Comparison — All LLMs Side-by-Side',
  description:
    'Complete directory of AI language model pricing. Compare input/output token costs, context windows, and capabilities across Claude, GPT, Gemini, Llama, DeepSeek, Mistral, Grok and more.',
  path: '/models',
})

export default function ModelsIndex() {
  const models = [...ALL_MODELS]
    .sort((a, b) => a.inputPricePerMillion - b.inputPricePerMillion)
    .map(catalogEntry)

  return (
    <>
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Models', url: 'https://tokenrate.dev/models' },
      ])} />
      <div className={styles.directory}>
        <div className={styles.heading}>
          <h1>Models</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link className={styles.compare} href="/providers">Providers</Link>
            <Link className={styles.compare} href="/tools/compare-prices">Compare prices <span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <ModelDirectory models={models} />
      </div>
    </>
  )
}
