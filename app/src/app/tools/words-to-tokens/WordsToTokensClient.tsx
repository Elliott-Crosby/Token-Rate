'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { CHARS_PER_TOKEN, formatMoney } from '@/lib/conversions'
import type { CalculatorRates } from '@/lib/models'
import { parseTokenCount } from '@/lib/token-cost.mjs'
import { track } from '@/lib/track'

const WORDS_PER_TOKEN = 0.75
const PRESETS = [100, 500, 1_000, 5_000, 10_000, 100_000]

export default function WordsToTokensClient({ models, study }: {
  models: CalculatorRates
  study: { name: string; text: string; counts: number[] }[]
}) {
  const [mode, setMode] = useState<'words' | 'text'>('words')
  const [wordCount, setWordCount] = useState('1,000')
  const [text, setText] = useState('')
  const [exact, setExact] = useState<{ text: string; tokens: number } | null>(null)
  const [counting, setCounting] = useState<'idle' | 'loading' | 'failed'>('idle')
  const interacted = useRef(false)

  const match = study.find(s => text === s.text)
  const entered = parseTokenCount(wordCount)
  const chars = Array.from(text).length
  const measured = mode === 'text' && exact?.text === text && text ? exact.tokens : null
  const words = mode === 'words' ? entered ?? 0 : text.trim() ? text.trim().split(/\s+/).length : 0
  const tokens = mode === 'words' ? Math.round(words / WORDS_PER_TOKEN) : measured ?? Math.ceil(chars / CHARS_PER_TOKEN)

  useEffect(() => {
    if (!tokens || !interacted.current) return
    const id = setTimeout(() => track('value_entered', { tool: 'words_to_tokens', mode, value: tokens }), 1000)
    return () => clearTimeout(id)
  }, [tokens, mode])

  // The vocabulary is about 1 MB, so it downloads only when someone asks for a count.
  async function countExactly() {
    const source = text
    setCounting('loading')
    try {
      const { countTokens } = await import('gpt-tokenizer/encoding/o200k_base')
      setExact({ text: source, tokens: countTokens(source, { disallowedSpecial: new Set() }) })
      setCounting('idle')
      track('exact_count', { tool: 'words_to_tokens' })
    } catch { setCounting('failed') }
  }

  return (
    <div className="site-stack">
      <div className="site-chips" role="group" aria-label="Input type">
        {([['words', 'Word count'], ['text', 'Paste text']] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={mode === value} onClick={() => { setMode(value); interacted.current = true }}>{label}</button>
        ))}
      </div>
      {mode === 'words' ? <div className="grid gap-3">
        <label className="grid gap-1 text-sm font-semibold">
          Words
          <input id="word-count" className="site-control tabular-nums" inputMode="numeric" value={wordCount} aria-invalid={entered === null}
            onChange={event => { setWordCount(event.target.value); interacted.current = true }} />
        </label>
        <div className="site-chips" aria-label="Quick word counts">
          {PRESETS.map(value => <button type="button" key={value} aria-pressed={entered === value} onClick={() => {
            setWordCount(value.toLocaleString('en-US'))
            interacted.current = true
          }}>{value.toLocaleString('en-US')}</button>)}
        </div>
        {entered === null && <p role="alert" className="text-sm text-red-700 dark:text-red-300">Enter a whole number of words, zero or more.</p>}
      </div> : <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="words-input" className="text-sm font-semibold">Text</label>
          {text && <button type="button" className="site-action text-sm" onClick={() => setText('')}>Clear</button>}
        </div>
        <textarea id="words-input" rows={6} className="site-control" value={text}
          placeholder="Paste a prompt or document" onChange={event => { setText(event.target.value); interacted.current = true }} />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <div className="site-chips">
            <button type="button" disabled={!text || counting === 'loading' || measured !== null} onClick={countExactly}>
              {counting === 'loading' ? 'Counting…' : 'Count GPT tokens exactly'}
            </button>
          </div>
          <select className="site-control" aria-label="Load study sample" value={match?.name ?? ''}
            onChange={e => setText(study.find(s => s.name === e.target.value)?.text ?? '')}>
            <option value="" disabled>Load study sample…</option>
            {study.map(s => <option key={s.name}>{s.name}</option>)}
          </select>
          <Link className="site-action" href="/blog/fundamentals/tokenizer-comparison">How we counted tokens →</Link>
        </div>
        {counting === 'failed' && <p role="alert" className="text-sm text-red-700 dark:text-red-300">The tokenizer did not load. The estimate still works.</p>}
      </div>}
      <dl className="site-facts" aria-live="polite">
        {mode === 'text' && <div><dt>Characters</dt><dd>{chars.toLocaleString('en-US')}</dd></div>}
        <div><dt>Words</dt><dd>{words.toLocaleString('en-US')}</dd></div>
        <div><dt>{measured !== null ? 'GPT tokens, exact' : 'Estimated tokens'}</dt><dd className="site-in">{tokens.toLocaleString('en-US')}</dd></div>
      </dl>
      {measured !== null && <p role="status" className="site-note">Counted in your browser with o200k_base, the GPT-4o tokenizer. Other models split text differently. Claude 4.7 and later produce about 30% more tokens than earlier Claude models for the same text.</p>}
      {mode === 'text' && match && <p role="status" className="site-note">Measured raw tokens for this exact sample · GPT-4o mini {match.counts[0]} · Qwen3-32B {match.counts[1]} · DeepSeek V3.2 {match.counts[2]}. Editing the text returns to estimates only.</p>}
      {tokens > 0 && (
        <section className="site-section">
          <h2>Estimated cost</h2>
          <table className="site-data">
            <thead><tr><th scope="col">Model</th><th scope="col" className="site-in text-right">Input</th><th scope="col" className="site-out text-right">Output</th></tr></thead>
            <tbody>{models.map(model => (
              <tr key={model.slug}>
                <th scope="row" className="text-left">{model.name}</th>
                <td className="site-in text-right">{formatMoney(tokens * model.input / 1_000_000, 4)}</td>
                <td className="site-out text-right">{formatMoney(Math.ceil(tokens * 0.5) * model.output / 1_000_000, 4)}</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="site-meta">OpenRouter rates using the {measured !== null ? 'GPT token count' : mode === 'words' ? 'estimate of 0.75 English words per token' : 'four-character estimate'}. Output assumes half as many tokens as input, rounded up.</p>
        </section>
      )}
    </div>
  )
}
