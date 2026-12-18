import routes from '../../../content/routes.json'
import { pricingCsv } from '@/lib/csv.mjs'

export const dynamic = 'force-static'

export function GET() {
  return new Response(pricingCsv(routes), { headers: {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="tokenrate-direct-pricing.csv"',
    'X-Content-Type-Options': 'nosniff',
  } })
}
