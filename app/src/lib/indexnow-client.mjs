export const INDEXNOW_SITE = 'https://tokenrate.dev'
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
export const INDEXNOW_BATCH_LIMIT = 10

export function indexNowKeyUrl(key) {
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key ?? '')) throw new Error('Invalid IndexNow key')
  return `${INDEXNOW_SITE}/${key}.txt`
}

export function validateIndexNowUrls(urls) {
  if (!Array.isArray(urls) || urls.length < 1 || urls.length > INDEXNOW_BATCH_LIMIT) {
    throw new Error(`Submit between 1 and ${INDEXNOW_BATCH_LIMIT} changed URLs`)
  }
  const normalized = urls.map(value => {
    if (typeof value !== 'string') throw new Error('Each URL must be a string')
    const url = new URL(value)
    if (url.origin !== INDEXNOW_SITE || url.username || url.password || url.search || url.hash) {
      throw new Error('Only canonical tokenrate.dev URLs are accepted')
    }
    return url.href
  })
  return [...new Set(normalized)]
}

export function retryAfterSeconds(value, now = Date.now()) {
  if (!value) return null
  if (/^\d+$/.test(value)) return Number(value)
  const date = Date.parse(value)
  return Number.isFinite(date) ? Math.max(0, Math.ceil((date - now) / 1000)) : null
}

export async function sendIndexNow(key, urls, fetcher = fetch) {
  const urlList = validateIndexNowUrls(urls)
  const response = await fetcher(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'tokenrate.dev', key, keyLocation: indexNowKeyUrl(key), urlList }),
    signal: AbortSignal.timeout(20000),
  })
  return {
    status: response.status,
    ok: response.status === 200 || response.status === 202,
    urlCount: urlList.length,
    retryAfter: retryAfterSeconds(response.headers.get('Retry-After')),
  }
}
