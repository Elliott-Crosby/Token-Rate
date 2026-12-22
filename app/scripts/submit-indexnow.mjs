import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { INDEXNOW_SITE, indexNowKeyUrl, sendIndexNow } from '../src/lib/indexnow-client.mjs'
import { sha256, sitemapEntries } from './_lib/indexnow-manifest.mjs'
import { initialIndexNowState, reconcileIndexNow, indexNowBatch, recordIndexNowResult } from './_lib/indexnow-state.mjs'

const branch = 'codex/indexnow-state'
const repository = process.env.GITHUB_REPOSITORY
const token = process.env.GITHUB_TOKEN
assert.ok(repository && token, 'GitHub repository and workflow token are required')
const stateUrl = `https://api.github.com/repos/${repository}/contents/indexnow-state.json`

async function github(method, url, body) {
  return fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  })
}

async function getPublished(url) {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
  assert.equal(response.status, 200, `Cannot read ${url}`)
  return response.text()
}

// Confirm that the manifest and sitemap are from the same deployed version.
let manifest
for (let attempt = 0; attempt < 5; attempt++) {
  const xml = await getPublished(`${INDEXNOW_SITE}/sitemap.xml`)
  const candidate = JSON.parse(await getPublished(`${INDEXNOW_SITE}/indexnow-manifest.json`))
  if (candidate.sitemapHash === sha256(xml)) {
    const canonical = sitemapEntries(xml).map(page => page.url).sort()
    assert.deepEqual(candidate.pages.map(page => page.url).sort(), canonical)
    assert.ok(candidate.pages.every(page => /^[a-f0-9]{64}$/.test(page.hash)))
    manifest = candidate
    break
  }
  await delay(3000)
}
assert.ok(manifest, 'A deployment is still propagating. The next scheduled run will retry.')

const key = readFileSync('public/tokenrate-indexnow-key.txt', 'utf8').trim()
assert.equal((await getPublished(indexNowKeyUrl(key))).trim(), key, 'Live IndexNow key is incorrect')

let stateSha
let savedState
const saved = await github('GET', `${stateUrl}?ref=${encodeURIComponent(branch)}`)
if (saved.status === 200) {
  const file = await saved.json()
  stateSha = file.sha
  savedState = JSON.parse(Buffer.from(file.content, 'base64').toString())
} else {
  assert.equal(saved.status, 404, `Cannot read IndexNow state: ${saved.status}`)
  savedState = initialIndexNowState(manifest.pages, Date.now())
}

async function persist(state) {
  if (stateSha && JSON.stringify(state) === JSON.stringify(savedState)) return
  const response = await github('PUT', stateUrl, {
    branch, message: 'Record IndexNow submission state', sha: stateSha,
    content: Buffer.from(JSON.stringify(state, null, 2) + '\n').toString('base64'),
  })
  assert.ok(response.ok, `Could not persist IndexNow state (${response.status})`)
  stateSha = (await response.json()).content.sha
  savedState = state
}

const now = Date.now()
let state = reconcileIndexNow(savedState, manifest.pages, now)
const pendingCount = Object.keys(state.pending).length
if (!pendingCount || state.nextAttemptAt > now) {
  await persist(state)
  console.log(pendingCount ? `${pendingCount} URLs queued; next attempt after ${new Date(state.nextAttemptAt).toISOString()}` : 'No changed URLs to submit')
  process.exit(0)
}

const batch = indexNowBatch(state)
// Persist the queue and a cooldown before making the request. If the job is
// interrupted, a later run can retry safely without losing unacknowledged URLs.
state = { ...state, nextAttemptAt: now + 6 * 3600000 }
await persist(state)
let result
try {
  result = await sendIndexNow(key, batch.map(([url]) => url))
} catch {
  result = { status: 0, ok: false, retryAfter: null }
}
state = recordIndexNowResult(state, batch, result, Date.now())
await persist(state)
console.log(`IndexNow ${result.status || 'network error'}; ${result.ok ? 'accepted' : 'deferred'} ${batch.length} URLs; ${Object.keys(state.pending).length} pending`)
if (!result.ok) {
  console.log(`Next attempt after ${new Date(state.nextAttemptAt).toISOString()}`)
  console.log('::warning::IndexNow submission deferred; queued URLs are retained for automatic retry')
  if (state.failures >= 3 || (result.status !== 0 && result.status !== 429 && result.status < 500)) process.exitCode = 1
}
