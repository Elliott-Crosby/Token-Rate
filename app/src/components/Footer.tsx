import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <Link href="/" className="font-semibold">TokenRate</Link>
        <p>Pricing via OpenRouter</p>
      </div>
      <nav aria-label="Footer">
        <Link href="/blog/fundamentals/how-ai-api-pricing-works">Pricing guide</Link>
        <Link href="/about">About</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </nav>
    </footer>
  )
}
