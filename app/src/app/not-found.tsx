import Link from 'next/link'
import SitePage from '@/components/SitePage'

export default function NotFound() {
  return (
    <SitePage title="Page not found" narrow>
      <div className="site-chips">
        <Link href="/">Calculator</Link>
        <Link href="/models">Models</Link>
        <Link href="/blog">Guides</Link>
      </div>
    </SitePage>
  )
}
