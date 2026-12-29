import Link from 'next/link'
import PrivacyChoices from './PrivacyChoices'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <Link className="site-action" href="/changes">Price changes</Link>
      </div>
      <nav aria-label="Footer">
        <Link href="/compare">Model comparisons</Link>
        <Link href="/providers">Model creators</Link>
        <Link href="/blog/fundamentals/how-ai-api-pricing-works">Pricing guide</Link>
        <Link href="/about">About</Link>
        <a href="/llms.txt">Data for AI assistants</a>
        <Link href="/advertise">Advertise</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <PrivacyChoices />
      </nav>
    </footer>
  )
}
