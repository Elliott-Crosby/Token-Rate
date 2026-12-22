import sitemap from '@/app/sitemap'
import { INDEXNOW_BATCH_LIMIT, INDEXNOW_SITE, sendIndexNow, validateIndexNowUrls } from './indexnow-client.mjs'

export async function submitIndexNow(req: Request, secret?: string, key?: string) {
  if (!secret || !key) return Response.json({ error: 'IndexNow is not configured' }, { status: 500 })
  if (req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let urls: string[]
  try {
    const body = await req.json()
    urls = validateIndexNowUrls(body?.urls)
  } catch {
    return Response.json({ error: `Send JSON { "urls": [...] } with 1–${INDEXNOW_BATCH_LIMIT} changed canonical URLs.` }, { status: 400 })
  }

  try {
    const result = await sendIndexNow(key, urls)
    const headers: Record<string, string> = { 'Cache-Control': 'no-store' }
    if (result.status === 429) headers['Retry-After'] = String(result.retryAfter ?? 21600)
    return Response.json(result, { status: result.ok ? 200 : result.status === 429 ? 429 : 502, headers })
  } catch {
    return Response.json({ error: 'IndexNow temporarily unavailable', ok: false }, { status: 502 })
  }
}

export function indexNowInfo() {
  return Response.json({
    description: 'POST JSON { "urls": [...] } with Authorization: Bearer <INDEXNOW_PING_SECRET> to submit changed canonical URLs. Automated indexing runs after successful deployments.',
    keyFile: `${INDEXNOW_SITE}/tokenrate-indexnow-key.txt`,
    urlCount: sitemap().length,
    batchLimit: INDEXNOW_BATCH_LIMIT,
  })
}
