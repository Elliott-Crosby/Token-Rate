import { indexNowInfo, submitIndexNow } from '../src/lib/indexnow'

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/indexnow') {
      if (request.method === 'GET') return indexNowInfo()
      if (request.method === 'POST') {
        return submitIndexNow(request, env.INDEXNOW_PING_SECRET, env.INDEXNOW_KEY)
      }
      return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } })
    }
    return env.ASSETS.fetch(request)
  },
}

export default worker
