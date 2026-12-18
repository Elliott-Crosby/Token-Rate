import Link from 'next/link'
import { buildMetadata } from '@/lib/seo'
import { MODELS_UPDATED_AT } from '@/lib/models'
import SitePage from '@/components/SitePage'

export const metadata = buildMetadata({
  title: 'About',
  description: 'How TokenRate sources model pricing and estimates token and API costs.',
  path: '/about',
})

export default function AboutPage() {
  return (
    <SitePage title="About TokenRate" intro="Free calculators, model prices, and guides for estimating AI API costs." narrow>
      <div className="site-stack site-prose">
        <section id="author" className="site-section">
          <h2>Who runs TokenRate</h2>
          <p>TokenRate is built and maintained by <a href="https://github.com/Elliott-Crosby" target="_blank" rel="noopener noreferrer">Elliott Crosby</a>. Rankings use public pricing and benchmarks. The site accepts no payments for placement or commissions on API signups.</p>
        </section>
        <section className="site-section">
          <h2>Pricing sources</h2>
          <p>We source rates from <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer">OpenRouter</a>. Calculators share a single daily snapshot. The last successful check was on <time dateTime={MODELS_UPDATED_AT}>{MODELS_UPDATED_AT}</time>.</p>
          <p>Creator pages group model families. Inference providers run the model. Direct rate estimates come from the community-maintained Models.dev catalog. Bills can differ by route, service tier, and billing category. Check your provider’s documentation for the rate your account pays.</p>
        </section>
        <section className="site-section">
          <h2>Scores and token estimates</h2>
          <p>Quality shows the Artificial Analysis Intelligence Index only when supplied for that exact listing by OpenRouter. Value divides this score by the input rate per million. Tiers group model names such as Mini or Pro and do not measure speed.</p>
          <p>The text converter uses four characters per token as a quick English-language estimate. Exact counts depend on the model tokenizer and the text.</p>
        </section>
        <section className="site-section">
          <h2>Corrections</h2>
          <p><Link href="/contact">Send a correction</Link> with the model ID and a link to the provider’s pricing page.</p>
        </section>
      </div>
    </SitePage>
  )
}
