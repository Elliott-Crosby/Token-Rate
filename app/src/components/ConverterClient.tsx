'use client'

import { useEffect, useMemo, useState } from 'react'
import type { InputMode, ModelPricing, ProviderGroup } from '@/lib/types'
import { calculate, formatMoney, formatNumber, formatTokenRate } from '@/lib/conversions'
import { COST_PRESETS, QUALITY_PRESETS, type CostPreset, type QualityPreset } from '@/lib/pricing-filters'
import { track } from '@/lib/track'
import { detectTier, TIER_LABELS, type Tier } from '@/lib/tier'
import { byNewest } from '@/lib/sort'
import PricingStatus from './PricingStatus'

type SortOption = 'newest' | 'value' | 'quality' | 'cheapest' | 'expensive' | 'name' | 'provider'
const MODES = [
  { id: 'money', label: 'Dollars', amount: '13' },
  { id: 'tokens', label: 'Tokens', amount: '100,000' },
  { id: 'characters', label: 'Characters', amount: '400,000' },
] as const
const AMOUNT_LABEL: Record<InputMode, string> = { money: 'Amount in dollars', tokens: 'Token count', characters: 'Character count' }

export default function ConverterClient({ providerGroups, checkedAt }: { providerGroups: ProviderGroup[]; checkedAt: string | null }) {
  const [mode, setMode] = useState<InputMode>('money')
  const [raw, setRaw] = useState('13')
  const [edited, setEdited] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortOption>('newest')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [tierFilter, setTierFilter] = useState<Tier | 'all'>('all')
  const [costPreset, setCostPreset] = useState<CostPreset>('all')
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('all')
  const [highlighted, setHighlighted] = useState<Set<string>>(() => new Set())
  const allModels = useMemo(() => providerGroups.flatMap(group => group.models), [providerGroups])
  const filterCount = [tierFilter, costPreset, qualityPreset].filter(value => value !== 'all').length
  const amount = (mode === 'money' ? raw.trim().replace(/^\$\s*/, '') : raw.trim())
  const numericValue = Number(amount.replaceAll(',', ''))
  const amountValid = /^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/.test(amount) && (mode === 'money' ? Number.isFinite(numericValue) && numericValue <= Number.MAX_SAFE_INTEGER : Number.isSafeInteger(numericValue))

  const filteredSorted = useMemo(() => {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    let models = allModels.filter(model => {
      const tier = detectTier(model.name)
      const searchable = [model.name, model.provider, tier, TIER_LABELS[tier]].join(' ').toLowerCase()
      return (tierFilter === 'all' || tierFilter === tier) && terms.every(term => searchable.includes(term))
    })

    // ── Cost filter ────────────────────────────────────────────────────────
    if (costPreset === 'under1') {
      models = models.filter(m => m.inputPricePerToken * 1_000_000 < 1)
    } else if (costPreset === '1to10') {
      models = models.filter(m => { const p = m.inputPricePerToken * 1_000_000; return p >= 1 && p <= 10 })
    } else if (costPreset === 'over10') {
      models = models.filter(m => m.inputPricePerToken * 1_000_000 > 10)
    }

    // ── Quality filter ─────────────────────────────────────────────────────
    if (qualityPreset === 'top60')  models = models.filter(m => m.qualityIndex != null && m.qualityIndex >= 60)
    else if (qualityPreset === 'good50') models = models.filter(m => m.qualityIndex != null && m.qualityIndex >= 50)
    else if (qualityPreset === 'rated')  models = models.filter(m => m.qualityIndex != null)

    // ── 'newest': most recently released model first (OpenRouter `created`) ──
    if (sort === 'newest') return [...models].sort(byNewest)

    if (sort === 'cheapest') {
      return [...models].sort((a, b) => {
        if (a.inputPricePerToken !== b.inputPricePerToken) return a.inputPricePerToken - b.inputPricePerToken
        return (b.qualityIndex ?? -1) - (a.qualityIndex ?? -1)  // tie-break: higher quality first
      })
    }
    if (sort === 'expensive') {
      return [...models].sort((a, b) => {
        if (a.inputPricePerToken !== b.inputPricePerToken) return b.inputPricePerToken - a.inputPricePerToken
        return (b.qualityIndex ?? -1) - (a.qualityIndex ?? -1)  // tie-break: higher quality first
      })
    }
    if (sort === 'quality')   return [...models].sort((a, b) => (b.qualityIndex ?? -1) - (a.qualityIndex ?? -1))
    if (sort === 'value') {
      const v = (m: ModelPricing) => (m.qualityIndex == null || m.inputPricePerToken <= 0)
        ? -1
        : m.qualityIndex / (m.inputPricePerToken * 1_000_000)
      return [...models].sort((a, b) => v(b) - v(a))
    }
    if (sort === 'name')      return [...models].sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'provider')  return [...models].sort((a, b) => a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name))
    return models
  }, [allModels, query, sort, tierFilter, costPreset, qualityPreset])

  const results = useMemo(() => {
    return filteredSorted.map(model => calculate(mode, amountValid ? numericValue : 0, model))
  }, [filteredSorted, mode, amountValid, numericValue])

  // Debounced — capture token-volume distribution, not every keystroke
  useEffect(() => {
    if (!edited || !amountValid || numericValue === 0) return
    const id = setTimeout(() => {
      track('value_entered', { tool: 'home', mode, value: numericValue })
    }, 1000)
    return () => clearTimeout(id)
  }, [edited, amountValid, numericValue, mode])

  const SORT_LABELS: Record<SortOption, string> = {
    newest: 'Newest',
    value: 'Value',
    quality: 'Quality',
    cheapest: 'Lowest input',
    expensive: 'Highest input',
    name: 'Model name',
    provider: 'Creator',
  }

  function toggleHighlight(modelId: string, row: HTMLTableRowElement) {
    if (!highlighted.has(modelId) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      row.animate([{ backgroundColor: 'transparent' }, { backgroundColor: 'var(--row-selected)' }], {
        duration: 210, easing: 'ease-out',
      })
    } else {
      for (const animation of row.getAnimations()) animation.cancel()
    }
    setHighlighted(previous => {
      const next = new Set(previous)
      if (next.has(modelId)) next.delete(modelId)
      else next.add(modelId)
      return next
    })
  }

  return (
    <>
      <div className="tr-entry">
        <label className="tr-amount">
          {mode === 'money' && <span aria-hidden="true">$</span>}
          <input aria-label={AMOUNT_LABEL[mode]} aria-invalid={amount !== '' && !amountValid}
            inputMode="decimal" autoComplete="off" value={raw} onChange={event => {
              setEdited(true)
              setRaw(event.target.value)
            }} />
        </label>
        <fieldset>
          <legend className="tr-sr">Convert from</legend>
          {MODES.map(option => (
            <label key={option.id}>
              <input type="radio" name="home-conversion-mode" checked={mode === option.id} onChange={() => {
                setMode(option.id)
                setRaw(option.amount)
                setEdited(false)
                track('mode_changed', { mode: option.id })
              }} />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>
        <PricingStatus checkedAt={checkedAt} />
      </div>
      {amount !== '' && !amountValid && <p id="mix-error" role="alert">{mode === 'money' ? 'Enter a valid nonnegative amount.' : 'Enter a nonnegative whole number.'}</p>}
      <div className="tr-search">
        <label>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="6.7" cy="6.7" r="4.25" stroke="currentColor" strokeWidth="1.4" />
            <path d="m10 10 3.4 3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input type="search" aria-label="Search models, creators, or tiers" placeholder="Search model, creator, or tier"
            value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <div className="tr-tools">
          <span id="mix-count" aria-live="polite">{query.trim() || filterCount ? `${results.length} of ${allModels.length}` : results.length} models</span>
          <select id="mix-sort" aria-label="Sort models" value={sort} onChange={event => {
            const value = event.target.value as SortOption
            setSort(value)
            track('sort_changed', { sort: value })
          }}>
            {Object.entries(SORT_LABELS).map(([value, label]) => <option key={value} value={value}>Sort · {label}</option>)}
          </select>
          <button id="mix-filters" type="button" aria-expanded={filtersOpen} aria-controls="mix-filter-panel"
            onClick={() => setFiltersOpen(!filtersOpen)}>Filters{filterCount > 0 && ` (${filterCount})`}</button>
        </div>
      </div>
      <div id="mix-filter-panel" className="tr-filter-panel" hidden={!filtersOpen}>
        <label>Tier<select value={tierFilter} onChange={event => {
          const value = event.target.value as Tier | 'all'
          setTierFilter(value)
          track('filter_applied', { type: 'tier', tiers: value === 'all' ? Object.keys(TIER_LABELS) : [value] })
        }}>
          <option value="all">All tiers</option>
          {Object.entries(TIER_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Input per 1M<select value={costPreset} onChange={event => {
          const value = event.target.value as CostPreset
          setCostPreset(value)
          track('filter_applied', { type: 'cost', value })
        }}>
          {COST_PRESETS.map(({ id, label }) => <option key={id} value={id}>{id === 'all' ? 'Any rate' : label}</option>)}
        </select></label>
        <label>Quality<select value={qualityPreset} onChange={event => {
          const value = event.target.value as QualityPreset
          setQualityPreset(value)
          track('filter_applied', { type: 'quality', value })
        }}>
          {QUALITY_PRESETS.map(({ id, label }) => <option key={id} value={id}>{id === 'all' ? 'Any score' : label}</option>)}
        </select></label>
        <button id="mix-reset" type="button" disabled={filterCount === 0} onClick={() => {
          setTierFilter('all')
          setCostPreset('all')
          setQualityPreset('all')
        }}>Reset filters</button>
      </div>
      <table aria-label="Model conversion results" role="table">
        <thead role="rowgroup"><tr role="row">
          <th className="model" scope="col" role="columnheader">Model</th>
          <th className="tier" scope="col" role="columnheader">Tier</th>
          <th className="quality" scope="col" role="columnheader">Quality</th>
          <th className="rates" scope="col" role="columnheader">In / out per 1M</th>
          <th className="in" scope="col" role="columnheader">{mode === 'money' ? 'Input tokens' : 'Input cost'}</th>
          <th className="out" scope="col" role="columnheader">{mode === 'money' ? 'Output tokens' : 'Output cost'}</th>
          <th className="value" scope="col" role="columnheader" title="Quality divided by input dollars per million tokens">Value</th>
        </tr></thead>
        <tbody role="rowgroup">
          {results.map(result => {
            const { model } = result
            const tier = detectTier(model.name)
            const selected = highlighted.has(model.id)
            const score = model.qualityIndex
            const value = score == null ? null : score / (model.inputPricePerToken * 1_000_000)
            const qualitySource = 'Artificial Analysis Intelligence Index'
            const input = result.mode === 'money' ? formatNumber(Math.floor(result.inputTokens)) : formatMoney(result.inputCost)
            const output = result.mode === 'money' ? formatNumber(Math.floor(result.outputTokens)) : formatMoney(result.outputCost)
            return (
              <tr key={model.id} role="row" className={selected ? 'selected' : undefined}
                onClick={event => toggleHighlight(model.id, event.currentTarget)}>
                <th className="model" scope="row" role="rowheader">
                  <button type="button" aria-pressed={selected}>{model.name}</button>
                  <small>{model.provider} · <a href={`/models/${model.slug}`}
                    aria-label={`${model.name} pricing and history`} className="site-action"
                    onClick={event => event.stopPropagation()}>Pricing ↗</a></small>
                </th>
                <td className="tier" role="cell"><span className={tier === 'flagship' ? 'frontier' : undefined}>{TIER_LABELS[tier]}</span></td>
                <td className="quality" role="cell" title={score == null ? undefined : `${qualitySource} quality score`}>
                  <span className="tr-mobile" aria-hidden="true">Quality </span>{score ?? '—'}
                </td>
                <td className="rates" role="cell"><span className="tr-mobile" aria-hidden="true">In / out per 1M </span>
                  {formatTokenRate(model.inputPricePerToken)} / {formatTokenRate(model.outputPricePerToken)}
                </td>
                <td className="in" role="cell"><span className="tr-mobile" aria-hidden="true">Input</span>{amountValid ? input : '—'}</td>
                <td className="out" role="cell"><span className="tr-mobile" aria-hidden="true">Output</span>{amountValid ? output : '—'}</td>
                <td className="value" role="cell"><span className="tr-mobile" aria-hidden="true">Value </span>{value === null ? '—' : value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value.toFixed(value >= 10 ? 0 : 1)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {results.length === 0 && <p className="tr-empty" role="status">No matching models.</p>}
      <p className="tr-note">{mode === 'characters' ? 'Rough English estimate, four characters per token, rounded up.' : 'Each result uses the full amount at its own rate.'} Base token costs only. Quality uses the Artificial Analysis index. Tiers group names.</p>
    </>
  )
}
