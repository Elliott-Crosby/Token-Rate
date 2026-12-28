'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { CHARS_PER_TOKEN, formatMoney } from '@/lib/conversions'
import type { CalculatorRates } from '@/lib/models'
import { track } from '@/lib/track'

export default function WordsToTokensClient({ models, study }: {
  models: CalculatorRates
  study: { name: string; text: string; counts: number[] }[]
}) {
  const [text, setText] = useState('')
  const match = study.find(s => text === s.text)
  const chars = Array.from(text).length
  const tokens = Math.ceil(chars / CHARS_PER_TOKEN)
  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  useEffect(() => {
    if (!tokens) return
    const id = setTimeout(() => track('value_entered', { tool: 'words_to_tokens', mode: 'characters', value: tokens }), 1000)
    return () => clearTimeout(id)
  }, [tokens])

  return (
    <div className="site-stack">
      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="words-input" className="text-sm font-semibold">Text</label>
          {text && <button type="button" className="site-action text-sm" onClick={() => setText('')}>Clear</button>}
        </div>
        <textarea id="words-input" rows={6} className="site-control" value={text}
          placeholder="Paste a prompt or document" onChange={event => setText(event.target.value)} />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <select className="site-control" aria-label="Load study sample" value={match?.name ?? ''}
            onChange={e => setText(study.find(s => s.name === e.target.value)?.text ?? '')}>
            <option value="" disabled>Load study sample…</option>
            {study.map(s => <option key={s.name}>{s.name}</option>)}
          </select>
          <Link className="site-action" href="/blog/fundamentals/tokenizer-comparison">How we counted tokens →</Link>
        </div>
      </div>
      <dl className="site-facts" aria-live="polite">
        <div><dt>Characters</dt><dd>{chars.toLocaleString('en-US')}</dd></div>
        <div><dt>Words</dt><dd>{words.toLocaleString('en-US')}</dd></div>
        <div><dt>Estimated tokens</dt><dd className="site-in">{tokens.toLocaleString('en-US')}</dd></div>
      </dl>
      {match && <p role="status" className="site-note">Measured raw tokens for this exact sample · GPT-4o mini {match.counts[0]} · Qwen3-32B {match.counts[1]} · DeepSeek V3.2 {match.counts[2]}. Editing the text returns to estimates only.</p>}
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
          <p className="site-meta">OpenRouter rates using the four-character estimate. Output estimates assume half as many output tokens as input tokens, rounded up.</p>
        </section>
      )}
    </div>
  )
}
