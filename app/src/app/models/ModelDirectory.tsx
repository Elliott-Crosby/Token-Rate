'use client'

import { useMemo, useState } from 'react'
import { TIER_LABELS } from '@/lib/tier'
import ModelTable, { type CatalogEntry } from './ModelTable'
import styles from './directory.module.css'

export default function ModelDirectory({ models, singleProvider }: { models: CatalogEntry[]; singleProvider?: boolean }) {
  const [query, setQuery] = useState('')
  const [provider, setProvider] = useState('')

  const providers = useMemo(() => {
    const bySlug = new Map(models.map(model => [model.providerSlug, model.provider]))
    return Array.from(bySlug).sort(([, a], [, b]) => a.localeCompare(b))
  }, [models])
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = models.filter(model => {
    if (provider && model.providerSlug !== provider) return false
    const searchable = [model.name, model.slug, model.provider, model.providerSlug, model.tier, TIER_LABELS[model.tier]]
      .join(' ').toLowerCase()
    return terms.every(term => searchable.includes(term))
  })
  const filtering = terms.length > 0 || provider !== ''

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.controls}>
          <label className={styles.search}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="6.7" cy="6.7" r="4.25" stroke="currentColor" strokeWidth="1.4" />
              <path d="m10 10 3.4 3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <input type="search" aria-label="Search models" placeholder="Search models" autoComplete="off"
              value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          {!singleProvider && <select className={styles.providerFilter} aria-label="Filter by provider" value={provider}
            onChange={event => setProvider(event.target.value)}>
            <option value="">All providers</option>
            {providers.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
          </select>}
        </div>
        <span className={styles.count} role="status">
          {filtering ? `${results.length} of ${models.length} models` : `${models.length} models`}
        </span>
      </div>
      <ModelTable models={results} />
      {results.length === 0 && (
        <div className={styles.empty}>
          <p>No matching models.</p>
          <button type="button" onClick={() => { setQuery(''); setProvider('') }}>Clear search and filter</button>
        </div>
      )}
    </>
  )
}
