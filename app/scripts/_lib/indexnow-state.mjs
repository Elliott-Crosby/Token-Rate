import { INDEXNOW_BATCH_LIMIT } from '../../src/lib/indexnow-client.mjs'

const HOUR = 3600000

export function initialIndexNowState(pages, now) {
  // Existing pages form the baseline. Recent content is eligible for an initial
  // submission, without replaying the site's entire historical catalog.
  const known = Object.fromEntries(pages.filter(page => {
    const changed = Date.parse(page.changedAt)
    return !Number.isFinite(changed) || changed < now - 24 * HOUR
  }).map(page => [page.url, page.hash]))
  return { known, pending: {}, batchSize: INDEXNOW_BATCH_LIMIT, failures: 0, nextAttemptAt: 0, lastAttempt: null }
}

export function reconcileIndexNow(state, pages, now) {
  const current = Object.fromEntries(pages.map(page => [page.url, page.hash]))
  const pending = {}
  for (const url of new Set([...Object.keys(state.known), ...Object.keys(current), ...Object.keys(state.pending)])) {
    const hash = current[url] ?? null
    if (hash === (state.known[url] ?? null) && !(hash === null && state.pending[url])) continue
    pending[url] = {
      hash,
      priority: hash === null || !state.known[url] ? 0 : 1,
      queuedAt: state.pending[url]?.queuedAt ?? now,
    }
  }
  return { ...state, pending }
}

export function indexNowBatch(state) {
  return Object.entries(state.pending).sort(([urlA, a], [urlB, b]) =>
    a.priority - b.priority || a.queuedAt - b.queuedAt || urlA.localeCompare(urlB),
  ).slice(0, state.batchSize)
}

export function recordIndexNowResult(state, batch, result, now) {
  state = { ...state, known: { ...state.known }, pending: { ...state.pending } }
  const lastAttempt = { at: new Date(now).toISOString(), status: result.status, urlCount: batch.length, ok: result.ok }
  if (result.ok) {
    for (const [url, item] of batch) {
      if (item.hash === null) delete state.known[url]
      else state.known[url] = item.hash
      delete state.pending[url]
    }
    return { ...state, lastAttempt, failures: 0, batchSize: Math.min(INDEXNOW_BATCH_LIMIT, state.batchSize + 1), nextAttemptAt: now + HOUR }
  }
  const failures = state.failures + 1
  const throttled = result.status === 429
  const temporary = throttled || result.status === 0 || result.status >= 500
  const baseDelay = throttled ? 6 * HOUR : HOUR
  const backoff = temporary ? Math.min(24 * HOUR, baseDelay * 2 ** Math.min(failures - 1, 5)) : 24 * HOUR
  return {
    ...state, lastAttempt, failures,
    batchSize: throttled ? Math.max(1, Math.floor(state.batchSize / 2)) : state.batchSize,
    nextAttemptAt: now + Math.max(backoff, (result.retryAfter ?? 0) * 1000),
  }
}
