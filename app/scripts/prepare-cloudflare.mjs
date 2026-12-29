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
  'deepseek-api-pricing-guide-2026': '/providers/deepseek',
  'google-gemini-api-pricing-guide-2026': '/providers/google',
  'grok-xai-api-pricing-guide-2026': '/providers/xai',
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
