import { indexCsv } from '@/lib/price-index.mjs'
import { indexRows } from '@/lib/history'

export const dynamic = 'force-static'
export function GET() {
  return new Response(indexCsv(indexRows), { headers: { 'Content-Type': 'text/csv; charset=utf-8' } })
}
