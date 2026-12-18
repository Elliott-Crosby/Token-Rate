import Link from 'next/link'
import type { ModelData } from '@/lib/models'
import { TIER_LABELS } from '@/lib/tier'
import styles from './directory.module.css'

export type CatalogEntry = Pick<ModelData,
  'slug' | 'name' | 'provider' | 'providerSlug' | 'tier' | 'contextWindow' |
  'inputPricePerMillion' | 'outputPricePerMillion'
>

export function catalogEntry(model: ModelData): CatalogEntry {
  const { slug, name, provider, providerSlug, tier, contextWindow, inputPricePerMillion, outputPricePerMillion } = model
  return { slug, name, provider, providerSlug, tier, contextWindow, inputPricePerMillion, outputPricePerMillion }
}

export const pricePerMillion = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 10,
})
const compactTokens = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
})
const exactTokens = new Intl.NumberFormat('en-US')

export default function ModelTable({ models, markers }: { models: CatalogEntry[]; markers?: Record<string, string[]> }) {
  return (
    <table className={styles.table} aria-label="Model pricing directory" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">Model</th>
          <th scope="col" role="columnheader">Creator</th>
          <th scope="col" role="columnheader">Tier</th>
          <th className={styles.context} scope="col" role="columnheader">Context</th>
          <th className={styles.input} scope="col" role="columnheader">Input / 1M</th>
          <th className={styles.output} scope="col" role="columnheader">Output / 1M</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {models.map(model => (
          <tr key={model.slug} role="row">
            <th className={styles.model} scope="row" role="rowheader">
              <Link href={`/models/${model.slug}`} prefetch={false}>{model.name}</Link>
              {markers?.[model.slug]?.length ? <small className={styles.marker}>{markers[model.slug].join(' · ')}</small> : null}
            </th>
            <td className={styles.provider} role="cell">
              <Link href={`/providers/${model.providerSlug}`} prefetch={false}>{model.provider}</Link>
            </td>
            <td className={styles.tier} role="cell">
              <span className={model.tier === 'flagship' ? styles.frontier : undefined}>{TIER_LABELS[model.tier]}</span>
            </td>
            <td className={styles.context} role="cell">
              <span className={styles.mobileLabel} aria-hidden="true">Context</span>
              {model.contextWindow ? <span title={`${exactTokens.format(model.contextWindow)} tokens`}>{compactTokens.format(model.contextWindow)}</span> : '—'}
            </td>
            <td className={styles.input} role="cell">
              <span className={styles.mobileLabel} aria-hidden="true">Input / 1M</span>
              {pricePerMillion.format(model.inputPricePerMillion)}
            </td>
            <td className={styles.output} role="cell">
              <span className={styles.mobileLabel} aria-hidden="true">Output / 1M</span>
              {pricePerMillion.format(model.outputPricePerMillion)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
