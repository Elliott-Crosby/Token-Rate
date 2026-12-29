import assert from 'node:assert/strict'
import { indexNowKeyUrl } from '../src/lib/indexnow-client.mjs'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

const base = process.argv[2]
assert.ok(base, 'Usage: node scripts/check-cloudflare.mjs https://<deployment>')
const canonical = 'https://tokenrate.dev'
const sitemap = readFileSync('out/sitemap.xml', 'utf8')
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url)
const checks = []
const images = new Set()

async function get(path, options) {
  return fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(30000), ...options })
}

// The deployment API can finish before the asset version reaches this edge.
// Wait for the exact sitemap produced by this build before auditing its URLs.
let publishedSitemap
for (let attempt = 0; attempt < 20; attempt++) {
  const response = await get('/sitemap.xml', { cache: 'no-store' })
  publishedSitemap = response.ok ? await response.text() : ''
  if (publishedSitemap === sitemap) break
  await delay(3000)
}
assert.equal(publishedSitemap, sitemap, 'The deployed sitemap has not reached the edge')

for (const url of urls) {
  const path = new URL(url).pathname
  checks.push(async () => {
    const response = await get(path)
    assert.equal(response.status, 200, path)
    assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /noindex/i, path)
    const html = await response.text()
    assert.ok(html.includes(`rel="canonical" href="${url}"`), `${path} canonical`)
    assert.ok(html.includes('<title>') && html.includes('name="description"'), `${path} metadata`)
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)) JSON.parse(json)
    for (const [, image] of html.matchAll(/(?:property="og:image"|name="twitter:image") content="([^"]+)"/g)) {
      if (image.startsWith(canonical)) images.add(new URL(image).pathname)
    }
  })
}

for (const line of readFileSync('out/_redirects', 'utf8').trim().split('\n')) {
  const [source, destination] = line.split(' ')
  if (source.includes('*')) continue
  checks.push(async () => {
    const response = await get(source)
    assert.equal(response.status, 308, source)
    assert.equal(new URL(response.headers.get('location'), base).pathname, destination, source)
  })
}

// Edge locations switch versions at different times, so one can still serve the
// previous build after the sitemap matches. Retry before calling it a failure.
async function settle(check) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await check()
    } catch (error) {
      if (attempt === 8) throw error
      await delay(5000)
    }
  }
}

async function run(tasks) {
  for (let i = 0; i < tasks.length; i += 12) await Promise.all(tasks.slice(i, i + 12).map(settle))
}

await run(checks)
await run(['/index.txt', '/models.txt', '/tools/token-to-usd.txt', '/indexnow-manifest.json'].map(path => async () => {
  const response = await get(path)
  assert.equal(response.status, 200, path)
  assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/i, path)
  await response.body.cancel()
}))
assert.ok(images.size > 1, 'Expected per-route social images')
await run([...images].map(path => async () => {
  const response = await get(path)
  assert.equal(response.status, 200, path)
  assert.equal(response.headers.get('content-type'), 'image/png', path)
  const buffer = Buffer.from(await response.arrayBuffer())
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', path)
  assert.equal(buffer.readUInt32BE(16), 1200, path)
  assert.equal(buffer.readUInt32BE(20), 630, path)
}))
const key = readFileSync('out/tokenrate-indexnow-key.txt', 'utf8').trim()
const keyFile = new URL(indexNowKeyUrl(key)).pathname.slice(1)
await run(['sitemap.xml', 'llms.txt', 'llms-full.txt', 'robots.txt', 'pricing.csv', 'price-index.csv', 'research/tokenizers/counts.csv', 'research/tokenizers/samples.json',
  'research/tokenizers/measure.py', 'research/workloads-2026-12.csv', 'research/benchmark.mjs', 'tokenrate-indexnow-key.txt', keyFile, 'indexnow-manifest.json'].map(file => async () => {
  const response = await get('/' + file)
  assert.equal(response.status, 200, file)
  if (file.endsWith('.csv') || file.startsWith('research/')) assert.match(response.headers.get('content-disposition'), /attachment/)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), readFileSync('out/' + file), file)
}))
const indexNow = await get('/api/indexnow')
assert.equal(indexNow.status, 200)
assert.ok((await indexNow.json()).urlCount >= urls.length)
assert.equal((await get('/api/indexnow', { method: 'POST' })).status, 401)
assert.equal((await get('/this-path-does-not-exist')).status, 404)
const trailing = await get('/tools/')
assert.equal(trailing.status, 308)
assert.equal(new URL(trailing.headers.get('location'), base).pathname, '/tools')
if (new URL(base).origin === canonical) {
  const www = await get('https://www.tokenrate.dev/tools?ref=check')
  assert.equal(www.status, 308)
  assert.equal(www.headers.get('location'), canonical + '/tools?ref=check')
  const http = await get('http://tokenrate.dev/tools')
  assert.ok([301, 308].includes(http.status))
  assert.equal(http.headers.get('location'), canonical + '/tools')
}
console.log(`${urls.length} canonical URLs, ${checks.length - urls.length} redirects, ${images.size} social images, CSV, robots, sitemap, IndexNow and 404 passed`)
