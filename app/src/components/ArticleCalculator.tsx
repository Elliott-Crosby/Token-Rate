'use client'

import { useState } from 'react'
import Link from 'next/link'
import workloads from '@/lib/workloads.json'
import { type ArticleQuote, type Tool, titles } from '@/lib/article-tools'
import { formatMoney } from '@/lib/conversions'
import { parseTokenCount, cachedCost, cacheBreakEven } from '@/lib/token-cost.mjs'
import { rateFor, requestCost, escalationCost, costPerSuccess } from '@/lib/scenario.mjs'
import WorkloadPicker from './WorkloadPicker'
import DataBars from './DataBars'

const labels = {
  input: 'Input tokens / call', output: 'Billed output / call', requests: 'Calls / month', retry: 'Retried once (%)',
  hit: 'Cache hits (%)', escalation: 'Escalated (%)', accepted: 'Final success (%)', users: 'Active users',
  fee: 'Router fee (%)', setup: 'Switch cost (USD)', reasoning: 'Extra reasoning / call',
}
type Field = keyof typeof labels
const extra: Partial<Record<Tool, Field[]>> = {
  monthly: ['retry'], cache: ['hit'], routing: ['escalation'], success: ['retry','accepted'],
  user: ['users'], migration: ['fee','setup'], reasoning: ['reasoning'],
}

function WordEstimate() {
  const [words, setWords] = useState('1,000')
  const n = parseTokenCount(words)
  return <div className="my-3 grid gap-2 text-sm">
    <label className="grid gap-1">English words
      <input className="site-control" inputMode="numeric" value={words} onChange={e => setWords(e.target.value)} />
    </label>
    <output>{n == null ? 'Enter a whole word count.' : 'About ' + Math.round(n / 0.75).toLocaleString('en-US') + ' tokens at 0.75 words per token.'}</output>
    <Link href="/tools/words-to-tokens">Estimate from actual text →</Link>
  </div>
}

export default function ArticleCalculator({ tool, workload, quotes, initial }: {
  tool: Tool; workload: keyof typeof workloads; quotes: ArticleQuote[]; initial: string
}) {
  const w = workloads[workload]
  const [slug, setSlug] = useState(initial)
  const [fields, setFields] = useState<Record<Field,string>>({
    input: String(tool === 'context' ? (initial.startsWith('gpt') ? 272001 : 100001) : tool === 'routing' ? 3000 : tool === 'cache' ? 4000 : w.input),
    output: String(tool === 'context' ? 1000 : tool === 'routing' ? 600 : w.output),
    requests: String(tool === 'routing' ? 100000 : w.requests), hit: '75', retry: '0', escalation: '10',
    accepted: '90', users: '3000', fee: '5', setup: '100', reasoning: '500',
  })
  if (tool === 'words') return <WordEstimate />
  const choices = quotes.filter(q => (tool !== 'migration' || q.channel === 'Direct')
    && (tool !== 'context' || q.bands?.length) && (tool !== 'routing' || q.slug !== 'gpt-6-2-sol'))
  const model = choices.find(q => q.slug === slug)
  const second = tool === 'routing' ? quotes.find(q => q.slug === 'gpt-6-2-sol')
    : tool === 'migration' ? quotes.find(q => q.channel === 'OpenRouter' && q.slug === slug) : undefined
  const controls: Field[] = ['input']
  if (tool !== 'cache') controls.push('output')
  if (!['usd','reasoning','context'].includes(tool)) controls.push('requests')
  controls.push(...(extra[tool] ?? []))
  const value = (key: Field) => parseTokenCount(fields[key]) ?? NaN
  const invalid = (key: Field) => !Number.isFinite(value(key)) || value(key) > 1e9 || (labels[key].includes('%') && value(key) > 100)
    || (['users','requests'].includes(key) && value(key) === 0)
  const input = value('input')
  const output = tool === 'cache' ? 0 : value('output') + (tool === 'reasoning' ? value('reasoning') : 0)
  const volume = controls.includes('requests') ? value('requests') : 1
  const base = requestCost(model, input, output)
  const other = requestCost(second, input, output)
  const rate = model && rateFor(model, input)
  const facts: [string,string][] = []
  const money = (label: string, n: number) => facts.push([label,formatMoney(n)])
  const delta = (n: number) => money(n < 0 ? 'Extra / month' : 'Saved / month', Math.abs(n))
  let note = ''
  let bars: [string,number][] = []
  let axis = ''
  if (model && rate && base != null && !controls.some(invalid)) {
    const monthly = base * volume
    if (tool === 'routing' && other != null) {
      const total = escalationCost(base, other, value('escalation') / 100)! * volume
      money('Sol only', other * volume)
      money('With escalation', total)
      delta(other * volume - total)
      note = 'Every task pays for the first call. Escalations add one GPT-6.2 Sol call of equal size.'
      axis = 'Escalated'
      bars = [0,25,50,75,100].map(n => [n + '%', escalationCost(base, other, n / 100)! * volume])
    } else if (tool === 'migration' && other != null) {
      const billed = other * volume * (1 + value('fee') / 100)
      money('Router + assumed fee', billed)
      money('Direct / month', monthly)
      facts.push(['Payback', billed > monthly ? (value('setup') / (billed - monthly)).toFixed(1) + ' months' : 'No savings'])
      note = 'Switch from OpenRouter to the same direct model. Enter your own effective fee and one-time engineering cost.'
    } else if (tool === 'cache') {
      const threshold = cacheBreakEven(rate.input, rate.read ?? null, rate.write ?? null)
      const cost = (pct: number) => cachedCost(input,0,input,pct/100,rate.input,0,rate.read ?? null,rate.write ?? null)
      const result = cost(value('hit'))
      if (threshold != null && result != null && input > 0) {
        money('Prefix / month', result * volume)
        delta(monthly - result * volume)
        facts.push(['Break-even', (threshold * 100).toFixed(2) + '%'])
        axis = 'Cache hits'
        bars = [0,25,50,75,100].map(n => [n + '%', cost(n)! * volume])
        note = 'Eligible prefix only. Hits pay $' + rate.read + ' and misses $' + rate.write + ' per million. Storage excluded.'
      }
    } else if (tool === 'batch') {
      const batch = requestCost(model,input,output,true)
      if (batch != null) {
        money('Standard', monthly)
        money('Batch / month', batch * volume)
        delta(monthly - batch * volume)
        note = 'Batch at $' + rate.batch?.input + ' in / $' + rate.batch?.output + ' out per million. Assumes eligible jobs without retries.'
      }
    } else if (tool === 'success') {
      const result = costPerSuccess(base,value('retry') / 100,value('accepted') / 100)
      money('Spend incl. retries', monthly * (1 + value('retry') / 100))
      facts.push(['Per success', result == null ? 'No successes' : formatMoney(result)])
      note = 'Assumed final pass rate across original tasks. One equal-cost repeat per retried task.'
    } else if (tool === 'monthly' || tool === 'user') {
      const total = monthly * (1 + value('retry') / 100)
      money('Per attempt', base)
      money('Per month', total)
      if (tool === 'monthly' && value('retry')) note = 'The full estimator includes retries rounded to whole calls.'
      if (tool === 'user') money('Per user', total / value('users'))
      else {
        axis = 'Calls / month'
        bars = [...new Set([Math.ceil(volume/2),volume,volume*2])].map(n => [n.toLocaleString('en-US'),n*total/volume])
      }
    } else if (!['routing','migration'].includes(tool)) {
      money('Per call', base)
      if (tool === 'context' && model.bands?.length) {
        const boundary = model.bands[0].threshold
        axis = 'Input tokens'
        bars = [boundary,boundary+1].map(n => [n.toLocaleString('en-US'),requestCost(model,n,output)!])
        note = 'Above ' + boundary.toLocaleString('en-US') + ' input tokens the higher rates cover the entire call.'
      }
      if (tool === 'reasoning') note = 'Add reasoning only if it is billed as output and missing from your output count.'
    }
  }
  const params = new URLSearchParams({input:String(input),output:String(output),requests:String(volume),
    models: [...new Set([slug,second?.slug ?? (slug === 'gpt-6-luna' ? 'claude-haiku-5-5' : 'gpt-6-luna')])].join(',')})
  const destination = tool === 'cache' ? 'prompt-caching' : tool === 'usd' ? 'token-to-usd'
    : ['monthly','user'].includes(tool) ? 'api-cost-estimator' : 'compare-prices'
  if (tool === 'monthly' && value('retry')) params.set('requests', String(Math.round(volume * (1 + value('retry') / 100))))
  if (tool === 'cache') params.set('hit',fields.hit)
  return <div className="my-4 grid gap-3 text-sm text-[var(--site-ink)] border-y border-[var(--site-rule)] py-4">
    <h3 className="font-semibold">{titles[tool]}</h3>
    {tool !== 'cache' && <WorkloadPicker embedded apply={p => setFields({...fields,
      input:String(p.input), output:String(p.output), requests:String(p.requests), retry:'0'})} />}
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="grid gap-1 min-w-0">Model
        <select className="site-control" value={slug} onChange={e => setSlug(e.target.value)}>
          {!model && <option value={slug}>Quote unavailable</option>}
          {choices.map(q => <option key={q.slug} value={q.slug}>{q.name}</option>)}
        </select>
      </label>
      {controls.map(key => <label className="grid gap-1 min-w-0" key={key}>
        {key === 'requests' && ['success','routing'].includes(tool) ? 'Tasks / month' : key === 'input' && tool === 'cache' ? 'Prefix tokens' : labels[key]}
        <input className="site-control tabular-nums" inputMode="numeric" value={fields[key]} aria-invalid={invalid(key)}
          onChange={e => setFields({...fields,[key]:e.target.value})} />
      </label>)}
    </div>
    <div aria-live="polite">{facts.length ? <dl className="site-facts">{facts.map(([label,n]) =>
      <div key={label}><dt>{label}</dt><dd className="site-in">{n}</dd></div>)}</dl>
      : <p>{controls.some(invalid) ? 'Enter whole numbers, positive volumes up to one billion and percentages from 0 to 100.' : 'No supported quote for these counts. Check token limits and rates.'}</p>}</div>
    {model && rate && <>
      <p className="text-[var(--site-muted)]">{note} USD per million tokens · <a href={model.source}>{model.channel}</a> · ${rate.input} in / ${rate.output} out · checked <time dateTime={model.checkedAt}>{model.checkedAt.slice(0,10)}</time>.
        {second && <> <a href={second.source}>{second.channel} {second.name}</a> · ${rateFor(second,input).input} in / ${rateFor(second,input).output} out · <time dateTime={second.checkedAt}>{second.checkedAt.slice(0,10)}</time>.</>}
        {' '}Text charges only.</p>
      {bars.length > 0 && <DataBars category={axis} unit={tool === 'context' ? 'USD / call' : 'USD / month'} rows={bars} source={model.channel + ' · ' + model.name} />}
    </>}
    <Link prefetch={false} href={'/tools/' + destination + (facts.length ? '?' + params : '')}>
      {tool === 'cache' ? 'Open the cache calculator' : 'Compare these token counts at OpenRouter rates'} →</Link>
  </div>
}
