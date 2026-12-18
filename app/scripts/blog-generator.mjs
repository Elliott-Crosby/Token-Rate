import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { draft, eligible, rank, report, validateReport } from './_lib/articles.mjs'
import { signals } from './_lib/signals.mjs'
import { validateBlogPost } from './_lib/validate-blog-post.mjs'

const load = path => JSON.parse(readFileSync(path, 'utf8'))
const save = (path,value) => writeFileSync(path,JSON.stringify(value,null,2)+'\n')
const comparableTitle = title => title.toLowerCase().replace(/[^a-z0-9]/g,'')
const sameTopic = (a,b) => a.slug === b.slug || comparableTitle(a.title) === comparableTitle(b.title)
const posts = dir => readdirSync(dir).filter(f => f.endsWith('.json')).map(f => load(dir+'/'+f))
const strip = post => JSON.stringify({ ...post, updatedAt: undefined, publishedAt: undefined,
  comparison: { ...post.comparison, caption: undefined } })
const monday = now => new Date(now - ((new Date(now).getUTCDay()+6)%7)*86400000).toISOString().slice(0,10)

// Only an installed local model can provide prose. No provider keys, remote fallback or tool use.
async function explain(post) {
  const model = process.env.LOCAL_EDITOR_MODEL
  if (!model || !/^[\w.-]+(:[\w.-]+)?$/.test(model) || /cloud/i.test(model)) return
  const response = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, stream: false, options: { num_predict: 160 },
      prompt: 'Suggest a concrete evaluation procedure for the following workload. Return one short paragraph only. No names, numbers, citations, costs or product claims. '+post.sections[0].body }),
  })
  if (!response.ok) throw Error('Local generation unavailable')
  const text = (await response.json()).response?.trim()
  if (text?.length >= 80 && text.length <= 900 && !/[\d$%<>\[\]]|https?:/i.test(text)) {
    post.sections.push({ heading: 'What to test before switching', body: text })
    post.editorialAI = true
  }
}

export async function generate(root, now, topics, mode = 'both') {
  const catalog = load(root+'/../src/lib/catalog.json')
  const models = eligible(catalog,now)
  const date = catalog.checkedAt.slice(0,10)
  const blog = root+'/blog'
  const queue = root+'/blog-drafts'
  mkdirSync(queue, { recursive: true })
  if (mode !== 'drafts') {
    const post = report(models,date)
    validateReport(post,models,date)
    const path = blog+'/'+post.slug+'.json'
    const old = existsSync(path) && load(path)
    if (old && !old.generatedReport) throw Error('Cannot overwrite editorial article')
    post.generatedReport = true
    if (!old || strip(post) !== strip(old)) {
      if (old) { post.publishedAt = old.publishedAt; post.updatedAt = date }
      save(path,post)
      console.log('Validated deterministic report',post.slug)
    }
  }
  if (mode === 'report') return
  const state = root+'/editorial-weeks.json'
  const ledger = existsSync(state) ? load(state) : {}
  const week = monday(now)
  if (ledger[week]?.length >= 2) return
  const { events } = load(root+'/history.json')
  const routes = load(root+'/routes.json')
  const ranked = rank(models,topics,events,now)
  const published = posts(blog)
  const pending = posts(queue)
  const recent = new Set(Object.values(ledger).slice(-4).flat())
  const candidates = []
  for (const a of ranked) {
    const route = routes.find(r => r.channel === 'OpenRouter' && r.id === a.id && r.billing === a.billing &&
      !r.request && r.checkedAt.startsWith(date) && (r.input !== a.input || r.output !== a.output))
    if (route) candidates.push(draft(a,a,date,route))
    const b = ranked.find(m => m.creator !== a.creator && !m.variant && m.input !== a.input)
    if (b) candidates.push(draft(a,b,date))
  }
  const selected = ledger[week] ?? []
  for (const post of candidates) {
    if (selected.length >= 2) break
    const provider = post.category === 'providers'
    if (selected.some(s => s.endsWith('-route-costs') === provider)) continue
    if (pending.some(p => sameTopic(p,post)) || recent.has(post.slug)) continue
    const old = published.find(p => sameTopic(p,post))
    if (old && (old.generatedReport || strip(post) === strip(old) || pending.some(p=>p.slug===old.slug))) continue
    if (old) {
      post.slug = old.slug
      post.category = old.category
      post.publishedAt = old.publishedAt
      post.updatedAt = date
    }
    try { await explain(post) } catch { console.warn('Using calculated copy only') }
    const errors = validateBlogPost(post.slug+'.json',post)
    if (errors.length) throw Error(errors.join(', '))
    const path = queue+'/'+post.slug+'.json'
    writeFileSync(path,JSON.stringify(post,null,2)+'\n',{flag:'wx'})
    selected.push(post.slug)
    ledger[week] = selected
    save(state,ledger)
    console.log(old ? 'Queued revision' : 'Queued draft',post.slug)
  }
  if (selected.length < 2) console.warn('Insufficient distinct topics for this week')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv.includes('--report') ? 'report' : 'drafts'
  const now = Date.now()
  await generate(fileURLToPath(new URL('../content',import.meta.url)), now, mode === 'report' ? null : await signals(now), mode)
}
