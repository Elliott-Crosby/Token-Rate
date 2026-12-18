import { sign } from 'node:crypto'

const feeds = ['https://openai.com/news/rss.xml', 'https://blog.google/technology/ai/rss/']
const day = 86400000
const date = ms => new Date(ms).toISOString().slice(0,10)
const request = async (url, options = {}) => {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw Error(`Signal request failed (${response.status})`)
  return response
}

export function announcements(xml, origin, now) {
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].flatMap(([, body]) => {
    function field(key) {
      return body.match(new RegExp(`<${key}>([\\s\\S]*?)</${key}>`,'i'))?.[1]
        .replace(/<!\[CDATA\[|\]\]>/g,'').trim() ?? ''
    }
    const title = field('title')
    const url = field('link')
    const published = Date.parse(field('pubDate'))
    return published <= now && published > now - 35 * day && url.startsWith(origin + '/')
      ? [{ title, url }] : []
  })
}

// Use a read-only service account. Raw queries stay in memory.
async function searchTerms(now) {
  if (!process.env.GSC_SERVICE_ACCOUNT_JSON) return []
  const { client_email, private_key } = JSON.parse(process.env.GSC_SERVICE_ACCOUNT_JSON)
  const encode = obj => Buffer.from(JSON.stringify(obj)).toString('base64url')
  const aud = 'https://oauth2.googleapis.com/token'
  const iat = Math.floor(now / 1000)
  const claim = encode({ alg: 'RS256', typ: 'JWT' }) + '.' + encode({
    iss: client_email, aud, iat, exp: iat + 1800, scope: 'https://www.googleapis.com/auth/webmasters.readonly',
  })
  const assertion = claim + '.' + sign('RSA-SHA256', Buffer.from(claim), private_key).toString('base64url')
  const auth = await request(aud, { method: 'POST', body: new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion,
  }) })
  const token = (await auth.json()).access_token
  const property = encodeURIComponent(process.env.GSC_PROPERTY || 'sc-domain:tokenrate.dev')
  const res = await request(`https://www.googleapis.com/webmasters/v3/sites/${property}/searchAnalytics/query`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ startDate: date(now-31*day), endDate: date(now-3*day), dimensions: ['query'], rowLimit: 250 }),
  })
  return ((await res.json()).rows ?? []).map(row => row.keys[0]).filter(q => /cost|pricing|price|vs|token|cache/i.test(q))
}

export async function signals(now) {
  const news = await Promise.all(feeds.map(async feed => {
    try { return announcements(await (await request(feed)).text(), new URL(feed).origin, now) }
    catch { console.warn('Announcement feed unavailable', feed); return [] }
  }))
  const queries = await searchTerms(now).catch(() => { console.warn('Search Console unavailable'); return [] })
  console.log(news.flat().length, 'recent announcements,', queries.length, 'relevant queries')
  return { news: news.flat(), queries }
}
