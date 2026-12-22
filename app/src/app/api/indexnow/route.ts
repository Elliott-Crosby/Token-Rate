import { indexNowInfo, submitIndexNow } from '@/lib/indexnow'

export const dynamic = 'force-static'

export const GET = indexNowInfo

export function POST(req: Request) {
  return submitIndexNow(req, process.env.INDEXNOW_PING_SECRET, process.env.INDEXNOW_KEY)
}
