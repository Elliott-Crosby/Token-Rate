import { existsSync, readFileSync, readdirSync, writeFileSync, statSync, copyFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import assert from 'node:assert/strict'
import { writeIndexNowManifest } from './_lib/indexnow-manifest.mjs'
import catalog from '../src/lib/catalog.json' with { type: 'json' }

const root = 'out'
writeIndexNowManifest(root, catalog)
const manifest = JSON.parse(readFileSync('.next/routes-manifest.json', 'utf8'))
const redirects = new Map()
for (const rule of manifest.redirects.filter(rule => !rule.internal)) {
  redirects.set(rule.source, rule.destination)
  redirects.set(rule.source + '/', rule.destination)
}

// The former runtime redirected a post requested under its old/wrong category.
const categories = readdirSync(join(root, 'blog'), { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith('.html'))
  .map(entry => entry.name.slice(0, -5))
for (const category of categories) {
  for (const post of readdirSync(join(root, 'blog', category)).filter(file => file.endsWith('.html'))) {
    for (const other of categories.filter(value => value !== category)) {
      const source = `/blog/${other}/${post.slice(0, -5)}`
      const destination = `/blog/${category}/${post.slice(0, -5)}`
      redirects.set(source, destination)
      redirects.set(source + '/', destination)
    }
  }
}
// Match only retired articles that have a maintained equivalent. Leave other retirements as 404s.
const replacements = {
  'compare-ai-model-prices-side-by-side-tool': '/tools/compare-prices',
  'open-weight-vs-proprietary-llm-costs-2026': '/compare/open-source-vs-proprietary-llms',
  'how-to-calculate-openai-api-costs': '/blog/providers/openai-api-pricing-guide-2026',
  'anthropic-vs-openai-cheaper-for-startups': '/blog/providers/openai-vs-anthropic-api-pricing',
  'token-usage-auditing-find-hidden-costs': '/blog/building/reconcile-ai-api-invoice',
  'deepseek-api-pricing-guide-2026': '/blog/providers/deepseek-v4-1-flash-pricing',
  'google-gemini-api-pricing-guide-2026': '/providers/google',
  'grok-xai-api-pricing-guide-2026': '/providers/xai',
  'llm-api-pricing-glossary': '/blog/fundamentals/how-ai-api-pricing-works',
  'output-token-pricing-explained': '/blog/fundamentals/how-ai-api-pricing-works',
  'how-much-does-an-ai-chatbot-cost-to-run-2026': '/blog/building/ai-chatbot-cost-per-1000-conversations',
  'rag-pipeline-cost-optimization': '/blog/building/rag-cost-per-query',
  'ai-agent-loops-cost-spiral': '/blog/building/ai-agent-cost-per-task',
  'building-cost-aware-ai-agent': '/blog/building/ai-agent-cost-per-task',
  'quality-per-dollar-llm-ranking-2026': '/blog/comparisons/compare-ai-models-cost-per-successful-task',
  'claude-vs-gpt-vs-gemini-quality-per-dollar-showdown': '/blog/comparisons/compare-ai-models-cost-per-successful-task',
  'underrated-bargain-llms-qwen-mistral-llama': '/compare/cheapest-ai-models',
  'best-llm-under-1-dollar-per-million-tokens-2026': '/compare/cheapest-ai-models',
  'mmlu-pro-gpqa-elo-llm-benchmarks-explained': '/blog/comparisons/artificial-analysis-intelligence-index-vs-arena-elo',
}
for (const [slug, destination] of Object.entries(replacements)) {
  if (existsSync(join('content/blog', slug + '.json'))) continue
  const { category } = JSON.parse(readFileSync(join('content/archive/blog', slug + '.json'), 'utf8'))
  assert.ok(existsSync(join(root, destination + '.html')), destination)
  for (const source of [`/blog/${category}/${slug}`, `/blog/${slug}`, `/guides/${slug}`]) {
    redirects.set(source, destination)
    redirects.set(source + '/', destination)
  }
}
// Models Google still requests that left the catalog without a retired page.
const removedModels = {
  openai: ['gpt-4','gpt-3-5-turbo-16k','gpt-5-image-mini','o3-mini-high','o4-mini-high','o1-pro','gpt-5-1-chat','gpt-4o-mini-search-preview'],
  qwen: ['qwen-2-5-7b-instruct','qwen3-max','qwen3-30b-a3b-thinking-2507','qwen3-8-max','qwen3-vl-30b-a3b-thinking'],
  xai: ['grok-build-0-1'], minimax: ['minimax-m1','minimax-m2-1'], meta: ['llama-3-70b-instruct','llama-guard-3-8b'],
  amazon: ['nova-premier-v1'], tencent: ['hunyuan-a13b-instruct'], bytedance: ['seed-1-6-flash'], liquid: ['lfm-2-5-2-6b'], nous: ['hermes-3-llama-3-1-405b'],
  baidu: ['ernie-4-5-vl-424b-a47b'], nvidia: ['nemotron-3-5-content-safety'], google: ['gemma-3n-e4b-it'],
}
for (const [creator, slugs] of Object.entries(removedModels)) {
  const destination = '/providers/' + creator
  // Creators come and go with the daily catalog, so skip rather than fail.
  if (!existsSync(join(root, destination + '.html'))) continue
  for (const slug of slugs) {
    if (existsSync(join(root, 'models', slug + '.html'))) continue
    redirects.set('/models/' + slug, destination)
    redirects.set('/models/' + slug + '/', destination)
  }
}
assert.ok(redirects.size < 2000, 'Cloudflare static redirect limit exceeded')
writeFileSync(join(root, '_redirects'), [...redirects].map(([source, destination]) => `${source} ${destination} 308`).join('\n') + '\n/*/ /:splat 308\n')

// Keep framework navigation payloads crawlable but out of search results.
const payloadPaths = ['/_not-found*', '/__next*', '/indexnow-manifest.json']
for (const file of readdirSync(root)) {
  if (!file.endsWith('.html') || file.startsWith('_')) continue
  const route = file.slice(0, -5)
  payloadPaths.push('/' + route + '.txt')
  if (existsSync(join(root, route))) payloadPaths.push('/' + route + '/*.txt')
}
const payloadHeaders = payloadPaths.map(path => path + '\n  X-Robots-Tag: noindex\n').join('')

// ImageResponse routes intentionally have extensionless canonical URLs.
writeFileSync(join(root, '_headers'), payloadHeaders + `/\n  Link: </llms.txt>; rel="describedby"; type="text/plain"\n/llms*.txt\n  Content-Type: text/plain; charset=utf-8\n/opengraph-image\n  Content-Type: image/png\n/twitter-image\n  Content-Type: image/png\n/*/opengraph-image\n  Content-Type: image/png\n/price-index.csv\n  Content-Type: text/csv; charset=utf-8\n  Content-Disposition: attachment; filename="tokenrate-price-index.csv"\n/research/*\n  Content-Disposition: attachment\n  X-Content-Type-Options: nosniff\n/pricing.csv\n  Content-Type: text/csv; charset=utf-8\n  Content-Disposition: attachment; filename="tokenrate-direct-pricing.csv"\n  X-Content-Type-Options: nosniff\n/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n`)

// Next 16.2 exports nested segment files on Windows. The browser requests
// dotted filenames, as produced by the Linux deployment build.
if (sep === '\\') {
  for (const file of readdirSync(root, { recursive: true })) {
    const parts = file.split(sep)
    const start = parts.findIndex(part => part.startsWith('__next.'))
    if (!file.endsWith('.txt') || start < 0 || start === parts.length - 1) continue
    const target = join(root, ...parts.slice(0, start), parts.slice(start).join('.'))
    copyFileSync(join(root, file), target)
  }
}
const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
assert.ok(files.length <= 20000, 'Cloudflare Free static asset count exceeded')
for (const file of files) {
  assert.ok(statSync(join(file.parentPath, file.name)).size <= 25 * 1024 * 1024, `Asset too large: ${file.name}`)
}
console.log(`${files.length} static files, ${redirects.size} permanent redirects`)
