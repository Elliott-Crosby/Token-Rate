import Link from 'next/link'
import { buildMetadata } from '@/lib/seo'
import { TOOLS } from '@/lib/tools'
import RelatedPages from '@/components/RelatedPages'
import SitePage from '@/components/SitePage'

export const metadata = buildMetadata({
  title: 'AI Cost Tools — Tokens, Pricing & Monthly Budgets',
  description: 'Price an API request, estimate tokens from text, forecast monthly spend, or compare model prices.',
  path: '/tools',
})

export default function ToolsPage() {
  return (
    <SitePage title="Tools" narrow action={<Link className="site-action" href="/">Token calculator →</Link>}>
      <RelatedPages pages={TOOLS} />
    </SitePage>
  )
}
