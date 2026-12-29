'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import WorkloadPicker, { useSharedScenario } from '@/components/WorkloadPicker'
import type { CalculatorRates } from '@/lib/models'
import { formatMoney } from '@/lib/conversions'
import { track } from '@/lib/track'
import Link from 'next/link'
import { parseTokenCount, tokenCost } from '@/lib/token-cost.mjs'

const PRESETS = [1_000, 10_000, 100_000, 1_000_000, 10_000_000, 1_000_000_000]
const compact = new Intl.NumberFormat('en-US', { notation: 'compact' })

type SortKey = 'name' | 'provider' | 'input' | 'output' | 'total'

export default function TokenToUsdClient({ models, checkedAt, tool = 'token_to_usd' }: { models: CalculatorRates; checkedAt: string; tool?: string }) {
  const providers = useMemo(() => [...new Set(models.map(m => m.provider))].sort(), [models])
  const [tokens, setTokens] = useState('1,000,000')
  const [mode, setMode] = useState<'single' | 'combined'>('single')
  const [inputTokens, setInputTokens] = useState('2,000')
  const [outputTokens, setOutputTokens] = useState('500')
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState('All')
  const [sortKey, setSortKey] = useState<SortKey>('input')
  const [sortAsc, setSortAsc] = useState(true)

  useSharedScenario(w => {
    setMode('combined')
    setInputTokens(String(w.input))
    setOutputTokens(String(w.output))
    setSortKey('total')
  })
  const count = parseTokenCount(tokens)
  const inputCount = mode === 'single' ? count : parseTokenCount(inputTokens)
  const outputCount = mode === 'single' ? count : parseTokenCount(outputTokens)
  const valid = inputCount !== null && outputCount !== null

  // Only count real interactions, not the default 1M render on first paint.
  const interacted = useRef(false)

  // Debounced — one "calculation" event per settled token count, not per keystroke.
  useEffect(() => {
    if (!interacted.current || !valid) return
    const id = setTimeout(() => {
      track('value_entered', { tool, mode, input_tokens: inputCount, output_tokens: outputCount })
    }, 1000)
    return () => clearTimeout(id)
  }, [inputCount, outputCount, mode, valid, tool])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    let list = models
    if (provider !== 'All') list = list.filter((m) => m.provider === provider)
    if (q) list = list.filter((m) => m.name.toLowerCase().includes(q) || m.provider.toLowerCase().includes(q))

    const dir = sortAsc ? 1 : -1
    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return dir * a.name.localeCompare(b.name)
        case 'provider':
          return dir * (a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name))
        case 'input':
          return dir * (a.input - b.input)
        case 'output':
          return dir * (a.output - b.output)
        case 'total':
          return dir * (tokenCost(inputCount ?? 0, outputCount ?? 0, a.input, a.output) - tokenCost(inputCount ?? 0, outputCount ?? 0, b.input, b.output))
      }
    })
  }, [models, search, provider, sortKey, sortAsc, inputCount, outputCount])

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc((v) => !v)
    } else {
      // First click on any column is ascending — A→Z for text, cheapest-first for
      // prices — matching the page's default and the second click flips it.
      setSortKey(key)
      setSortAsc(true)
    }
  }

  const tokenFields = mode === 'single'
    ? [{ id: 'token-count', label: 'Token count', value: tokens, set: setTokens, valid: count !== null }]
    : [
      { id: 'input-tokens', label: 'Input tokens', value: inputTokens, set: setInputTokens, valid: inputCount !== null },
      { id: 'output-tokens', label: 'Output tokens', value: outputTokens, set: setOutputTokens, valid: outputCount !== null },
    ]
  const columns: { key: SortKey; label: string; style: string }[] = [
    { key: 'name', label: 'Model', style: 'text-left' },
    ...(providers.length > 1 ? [{ key: 'provider' as const, label: 'Creator', style: 'hidden text-left sm:table-cell' }] : []),
    { key: 'input', label: 'Input', style: 'site-in text-right' },
    { key: 'output', label: 'Output', style: 'site-out text-right' },
  ]
  if (mode === 'combined') columns.push({ key: 'total', label: 'Total', style: 'text-right' })

  return (
    <div className="site-stack">
      <div className="grid gap-3">
        <div className="site-chips" role="group" aria-label="Calculation mode">
          {([{ value: 'single', label: 'Single token count' }, { value: 'combined', label: 'Input + output' }] as const).map(option => (
            <button key={option.value} type="button" aria-pressed={mode === option.value} onClick={() => {
              setMode(option.value)
              setSortKey(option.value === 'combined' ? 'total' : 'input')
              setSortAsc(true)
              interacted.current = true
            }}>{option.label}</button>
          ))}
        </div>
        {mode === 'combined' && <WorkloadPicker embedded apply={w => {
          setInputTokens(String(w.input))
          setOutputTokens(String(w.output))
        }} />}
        <div className="grid gap-3 sm:grid-cols-2">
          {tokenFields.map(field => (
            <label key={field.id} className="grid gap-1 text-sm font-semibold">
              {field.label}
              <input id={field.id} className="site-control tabular-nums" inputMode="numeric" value={field.value}
                aria-invalid={!field.valid} aria-describedby={valid ? undefined : 'token-count-help'}
                onChange={event => { field.set(event.target.value); interacted.current = true }} />
            </label>
          ))}
        </div>
        {mode === 'single' && (
          <div className="site-chips" aria-label="Quick token counts">
            {PRESETS.map(value => <button type="button" key={value} aria-pressed={count === value} onClick={() => {
              setTokens(value.toLocaleString('en-US'))
              interacted.current = true
            }}>{compact.format(value)}</button>)}
          </div>
        )}
        {mode === 'single' && count === 1_000_000_000 && (
          <p className="site-meta">One billion tokens across requests cost 1,000 times the listed price per million. For mixed usage, enter separate totals under Input + output.</p>
        )}
        {!valid && <p id="token-count-help" role="alert" className="text-sm text-red-700 dark:text-red-300">Enter a whole number of tokens, zero or more.</p>}
      </div>
      <div>
        <p className="site-meta mb-3">Base rates for aggregate totals. <Link className="site-action" href="/blog/fundamentals/tokenizer-comparison">See measured token counts</Link> · <Link className="site-action" href={valid && mode === 'combined' ? '/tools/compare-prices?models=claude-haiku-5-5,gpt-6-luna&input=' + inputCount + '&output=' + outputCount : '/tools/compare-prices'}>Compare models per request</Link> · <Link className="site-action" href="/changes">Price history</Link></p>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <input type="search" className="site-control" aria-label="Search models" placeholder="Search models"
            value={search} onChange={event => setSearch(event.target.value)} />
          {providers.length > 1 && <select className="site-control" aria-label="Filter by creator" value={provider} onChange={event => setProvider(event.target.value)}>
            <option value="All">All creators</option>
            {providers.map(name => <option key={name}>{name}</option>)}
          </select>}
          <span className="site-meta ml-auto" role="status">{rows.length} models</span>
        </div>
        <div className="site-data-scroll">
          <table className="site-data token-costs" aria-label="Token costs">
            <thead><tr>{columns.map(({ key, label, style }) => (
              <th key={key} scope="col" className={style} aria-sort={sortKey === key ? (sortAsc ? 'ascending' : 'descending') : 'none'}>
                <button type="button" onClick={() => toggleSort(key)}>
                  {label}{sortKey === key && <span aria-hidden="true"> {sortAsc ? '↑' : '↓'}</span>}
                </button>
              </th>
            ))}</tr></thead>
            <tbody>{rows.map(model => {
              const inputCost = tokenCost(inputCount ?? 0, 0, model.input, 0)
              const outputCost = tokenCost(0, outputCount ?? 0, 0, model.output)
              return (
                <tr key={model.slug}>
                  <th scope="row" className="text-left">
                    <Link href={`/models/${model.slug}`} className="hover:underline" prefetch={false}>{model.name}</Link>
                    <small className="block font-normal text-[var(--site-muted)]">${model.input}/1M in · ${model.output}/1M out</small>
                  </th>
                  {providers.length > 1 && <td className="hidden sm:table-cell">{model.provider}</td>}
                  <td className="site-in whitespace-nowrap text-right">{valid ? formatMoney(inputCost, 4) : '—'}</td>
                  <td className="site-out whitespace-nowrap text-right">{valid ? formatMoney(outputCost, 4) : '—'}</td>
                  {mode === 'combined' && <td className="whitespace-nowrap text-right font-semibold">{valid ? formatMoney(inputCost + outputCost, 4) : '—'}</td>}
                </tr>
              )
            })}</tbody>
          </table>
        </div>
        {!rows.length && <p className="site-meta">No matching models. <button className="site-action" type="button" onClick={() => { setSearch(''); setProvider('All') }}>Clear filters</button></p>}
        <p className="site-meta">
          {mode === 'single' ? 'Input and output are separate estimates.' : 'Total combines input and output costs.'} OpenRouter base rates checked <time dateTime={checkedAt}>{checkedAt}</time>.
        </p>
      </div>
    </div>
  )
}
