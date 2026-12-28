'use client'

import { useEffect, useMemo, useState } from 'react'
import WorkloadCalculator from './WorkloadCalculator'
import { useSharedScenario } from './WorkloadPicker'
import type { ProviderGroup } from '@/lib/types'
import { detectTier, TIER_LABELS } from '@/lib/tier'
import { formatNumber, formatTokenRate } from '@/lib/conversions'
import { byNewest } from '@/lib/sort'
import { track } from '@/lib/track'

export default function PriceCompareClient({ providerGroups }: { providerGroups: ProviderGroup[] }) {
  const [provider, setProvider] = useState('')
  const [query, setQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const groups = useMemo(() => providerGroups.map(group => ({
    name: group.name, models: [...group.models].sort(byNewest),
  })), [providerGroups])
  const models = useMemo(() => groups.flatMap(group => group.models), [groups])
  const selected = useMemo(() => models.filter(model => selectedIds.has(model.id)), [models, selectedIds])
  useSharedScenario(w => {
    if (w.models.length) setSelectedIds(new Set(models.filter(m => w.models.includes(m.slug)).map(m => m.id)))
  })
  const current = groups.find(group => group.name === provider)
  const choices = current?.models.filter(model => model.name.toLowerCase().includes(query.trim().toLowerCase()))
  const currentSelected = current?.models.filter(model => selectedIds.has(model.id)) ?? []
  const rates = selected.map(model => model.inputPricePerToken)
  const lowest = Math.min(...rates)
  const highest = Math.max(...rates)

  useEffect(() => {
    if (selected.length < 2) return
    const timer = setTimeout(() => track('model_compared', {
      model_ids: selected.map(model => model.id).sort(),
      providers: [...new Set(selected.map(model => model.provider))].sort(),
      count: selected.length,
    }), 1500)
    return () => clearTimeout(timer)
  }, [selected])

  function toggle(id: string) {
    setSelectedIds(previous => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="site-stack site-tool">
      <section aria-label="Choose models">
        <div className="flex flex-wrap items-center gap-3">
          <select className="site-control" aria-label="Choose creator" value={provider} onChange={event => {
            setProvider(event.target.value)
            setQuery('')
          }}>
            <option value="">Choose a creator</option>
            {groups.map(group => <option key={group.name}>{group.name}</option>)}
          </select>
          {current && <input className="site-control" type="search" aria-label="Search creator models" placeholder="Find a model"
            value={query} onChange={event => setQuery(event.target.value)} />}
          {selected.length > 0 && <button className="site-action text-sm" type="button" onClick={() => setSelectedIds(new Set())}>Clear all</button>}
        </div>
        {current && (
          <>
            <div className="site-picker">
              {choices?.map(model => (
                <label key={model.id}>
                  <input type="checkbox" checked={selectedIds.has(model.id)} onChange={() => toggle(model.id)} />
                  <span>{model.name}</span>
                </label>
              ))}
              {choices?.length === 0 && <p className="site-meta">No models match this search.</p>}
            </div>
            {currentSelected.length > 0 && <button className="site-action site-meta" type="button" onClick={() => {
              setSelectedIds(previous => {
                const next = new Set(previous)
                for (const model of current.models) next.delete(model.id)
                return next
              })
            }}>Clear {current.name}</button>}
          </>
        )}
      </section>
      <section aria-label="Selected models">
        <p className="site-meta" role="status">
          {selected.length ? `${selected.length} ${selected.length === 1 ? 'model' : 'models'} selected` : 'Choose a creator to start comparing models.'}
        </p>
        {selected.length > 0 && (
          <table className="site-data site-compare-table" aria-label="Model price comparison" role="table">
            <thead role="rowgroup"><tr role="row">
              <th scope="col" role="columnheader">Model</th>
              <th scope="col" role="columnheader">Tier</th>
              <th scope="col" role="columnheader" className="site-in">Input / 1M</th>
              <th scope="col" role="columnheader" className="site-out">Output / 1M</th>
              <th scope="col" role="columnheader">Context</th>
              <th scope="col" role="columnheader">Quality</th>
              <th scope="col" role="columnheader" title="Quality divided by input dollars per million tokens">Value</th>
              <th scope="col" role="columnheader"><span className="sr-only">Remove</span></th>
            </tr></thead>
            <tbody role="rowgroup">{selected.map(model => {
              const score = model.qualityIndex
              const value = score == null || model.inputPricePerToken <= 0 ? null : score / (model.inputPricePerToken * 1_000_000)
              return (
                <tr key={model.id} role="row">
                  <th scope="row" role="rowheader" className="compare-model text-left">
                    {model.name}<small>{model.provider}</small>
                  </th>
                  <td role="cell"><span className="site-mobile-label">Tier</span>{TIER_LABELS[detectTier(model.name)]}</td>
                  <td role="cell" className="site-in">
                    <span className="site-mobile-label">Input / 1M</span>{formatTokenRate(model.inputPricePerToken)}
                    {lowest !== highest && model.inputPricePerToken === lowest && <small>Lowest input</small>}
                    {lowest !== highest && model.inputPricePerToken === highest && <small>Highest input</small>}
                  </td>
                  <td role="cell" className="site-out"><span className="site-mobile-label">Output / 1M</span>{formatTokenRate(model.outputPricePerToken)}</td>
                  <td role="cell"><span className="site-mobile-label">Context</span>{model.contextLength ? formatNumber(model.contextLength) : '—'}</td>
                  <td role="cell"><span className="site-mobile-label">Quality</span><span title="Artificial Analysis Intelligence Index">{score ?? '—'}</span></td>
                  <td role="cell"><span className="site-mobile-label">Value</span>{value === null ? '—' : value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value.toFixed(value >= 10 ? 0 : 1)}</td>
                  <td role="cell" className="compare-remove"><button type="button" className="site-action" aria-label={`Remove ${model.name}`} onClick={() => toggle(model.id)}>Remove</button></td>
                </tr>
              )
            })}</tbody>
          </table>
        )}
      </section>
      {selected.length > 0 && <WorkloadCalculator showLink={false} models={selected.map(m => ({
        name: m.name, slug: m.slug, input: m.inputPricePerToken * 1e6, output: m.outputPricePerToken * 1e6,
        context: m.contextLength, maxOutput: m.maxOutput, bands: m.bands,
      }))} />}
    </div>
  )
}
