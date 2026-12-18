import SitePage from '@/components/SitePage'
import { buildMetadata } from '@/lib/seo'

export const metadata = buildMetadata({ title: 'Advertising inquiries', path: '/advertise',
  description: 'Contact TokenRate about unobtrusive advertising for developers and AI builders.' })

export default function Advertise() {
  return <SitePage narrow title="Advertising inquiries">
    <div className="site-prose">
      <p>TokenRate helps developers compare AI costs. We consider clearly labeled placements that leave the calculators and results easy to use.</p>
      <p className="mt-3">Advertising never influences rates, scores or editorial coverage. We don’t offer paid rankings or affiliate links.</p>
      <p className="mt-3"><a href="mailto:nodea.ai@gmail.com?subject=TokenRate%20advertising">Email an inquiry →</a></p>
    </div>
  </SitePage>
}
