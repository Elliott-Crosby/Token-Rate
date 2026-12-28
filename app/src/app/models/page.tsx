import type { Metadata } from 'next'
import Link from 'next/link'
import { ALL_MODELS, MODELS_UPDATED_AT } from '@/lib/models'
import { buildMetadata } from '@/lib/seo'
import JsonLd, { breadcrumbSchema } from '@/components/JsonLd'
import ModelDirectory from './ModelDirectory'
import { catalogEntry } from './ModelTable'
import styles from './directory.module.css'

export const metadata: Metadata = buildMetadata({
  title: 'LLM API Pricing Comparison per Million Tokens',
  description:
    `Compare input and output prices per million tokens for ${ALL_MODELS.length} OpenRouter listings. Check context limits, price history and direct provider rates.`,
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
          <h1>LLM API pricing</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link className={styles.compare} href="/providers">Creators</Link>
            <Link className={styles.compare} href="/tools/compare-prices">Compare prices <span aria-hidden="true">→</span></Link>
          </div>
        </div>
        <p className="site-meta">OpenRouter base rates · <time dateTime={MODELS_UPDATED_AT}>{MODELS_UPDATED_AT}</time> UTC · USD per million tokens · <Link className="site-action" href="/changes">Price changes</Link> · <a className="site-action" href="/pricing.csv" download>Direct rates CSV (Models.dev)</a></p>
        <ModelDirectory models={models} />
      </div>
    </>
  )
}
