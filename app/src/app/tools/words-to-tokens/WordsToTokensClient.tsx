'use client'

import { useEffect, useState } from 'react'
import { CHARS_PER_TOKEN, formatMoney } from '@/lib/conversions'
import { ALL_MODELS } from '@/lib/models'
import { track } from '@/lib/track'

const MODELS_TO_SHOW = ALL_MODELS.filter(model =>
  ['claude-sonnet-5', 'claude-haiku-4-5', 'gpt-4o', 'gpt-4o-mini', 'gemini-3-1-pro', 'gemini-3-5-flash'].includes(model.slug),
)

export default function WordsToTokensClient() {
  const [text, setText] = useState('')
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
      </div>
      <dl className="site-facts" aria-live="polite">
        <div><dt>Characters</dt><dd>{chars.toLocaleString('en-US')}</dd></div>
        <div><dt>Words</dt><dd>{words.toLocaleString('en-US')}</dd></div>
        <div><dt>Estimated tokens</dt><dd className="site-in">{tokens.toLocaleString('en-US')}</dd></div>
      </dl>
      {tokens > 0 && (
        <section className="site-section">
          <h2>Estimated cost</h2>
          <table className="site-data">
            <thead><tr><th scope="col">Model</th><th scope="col" className="site-in text-right">Input</th><th scope="col" className="site-out text-right">Output</th></tr></thead>
            <tbody>{MODELS_TO_SHOW.map(model => (
              <tr key={model.slug}>
                <th scope="row" className="text-left">{model.name}</th>
                <td className="site-in text-right">{formatMoney(tokens * model.inputPricePerMillion / 1_000_000, 4)}</td>
                <td className="site-out text-right">{formatMoney(Math.ceil(tokens * 0.5) * model.outputPricePerMillion / 1_000_000, 4)}</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="site-meta">OpenRouter rates. Output estimates assume half as many output tokens as input tokens, rounded up.</p>
        </section>
      )}
    </div>
  )
}
