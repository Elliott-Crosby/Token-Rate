import test from 'node:test'
import assert from 'node:assert/strict'
import { initialIndexNowState, reconcileIndexNow, indexNowBatch, recordIndexNowResult } from '../scripts/_lib/indexnow-state.mjs'
import { pageFingerprint } from '../scripts/_lib/indexnow-manifest.mjs'
import { sendIndexNow, retryAfterSeconds, validateIndexNowUrls } from '../src/lib/indexnow-client.mjs'

const now = Date.parse('2026-12-22T12:00:00Z')
const hour = 3600000
const page = (path, hash, changedAt = null) => ({ url: `https://tokenrate.dev${path}`, hash, changedAt })

test('unchanged pages are skipped, changes and removals persist until acknowledged', () => {
  const a = page('/models/a', 'first')
  const b = page('/models/b', 'unchanged')
  const changed = { ...a, hash: 'new' }
  const added = page('/blog/new', 'new')
  let state = initialIndexNowState([a, b], now)
  state = reconcileIndexNow(state, [a, b], now)
  assert.deepEqual(state.pending, {})
  state = reconcileIndexNow(state, [changed, added], now)
  assert.equal(state.pending[b.url].hash, null)
  assert.equal(state.pending[added.url].hash, 'new')
  const batch = indexNowBatch(state)
  state = recordIndexNowResult(state, batch, { status: 202, ok: true }, now)
  state = reconcileIndexNow(state, [changed, added], now + hour)
  assert.deepEqual(state.pending, {})
  assert.equal(state.known[changed.url], 'new')
  assert.equal(state.known[b.url], undefined)
})

test('429 retains pending URLs and respects Retry-After, adaptive batch and later acknowledgement', () => {
  const pages = Array.from({ length: 12 }, (_, i) => page(`/models/${i}`, 'new', new Date(now).toISOString()))
  let state = reconcileIndexNow(initialIndexNowState(pages, now), pages, now)
  const batch = indexNowBatch(state)
  assert.equal(batch.length, 10)
  state = recordIndexNowResult(state, batch, { status: 429, ok: false, retryAfter: 12 * 3600 }, now)
  assert.equal(state.nextAttemptAt, now + 12 * hour)
  assert.equal(state.batchSize, 5)
  assert.equal(Object.keys(state.pending).length, 12)
  const retry = indexNowBatch(state)
  state = recordIndexNowResult(state, retry, { status: 200, ok: true }, now + 12 * hour)
  assert.equal(Object.keys(state.pending).length, 7)
  assert.equal(state.batchSize, 6)
  assert.equal(retryAfterSeconds('120'), 120)
  assert.equal(retryAfterSeconds(new Date(now + hour).toUTCString(), now), 3600)
})

test('observation-only timestamps and charts do not trigger duplicate indexing', () => {
  const html = (rate, time) => `<title>Pricing</title><main><p>${rate}</p><p>Checked <time dateTime="${time}">${time}</time> UTC</p><section data-indexnow-observation="true"><p>observed ${time}</p></section></main>`
  assert.equal(pageFingerprint(html('$1', 'yesterday')), pageFingerprint(html('$1', 'today')))
  assert.notEqual(pageFingerprint(html('$1', 'today')), pageFingerprint(html('$2', 'today')))
})

test('IndexNow validates canonical URLs, submits the standard key file and preserves throttling', async () => {
  const url = 'https://tokenrate.dev/models/a'
  assert.throws(() => validateIndexNowUrls(['https://example.org/']))
  assert.throws(() => validateIndexNowUrls([url + '?x=1']))
  assert.throws(() => validateIndexNowUrls(Array(11).fill(url)))
  const result = await sendIndexNow('test-key-123', [url, url], async (endpoint, options) => {
    assert.equal(endpoint, 'https://api.indexnow.org/indexnow')
    const body = JSON.parse(options.body)
    assert.equal(body.keyLocation, 'https://tokenrate.dev/test-key-123.txt')
    assert.deepEqual(body.urlList, [url])
    return new Response(null, { status: 429, headers: { 'Retry-After': '7200' } })
  })
  assert.deepEqual(result, { status: 429, ok: false, urlCount: 1, retryAfter: 7200 })
})
