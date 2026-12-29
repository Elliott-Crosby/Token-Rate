import Link from 'next/link'
import SitePage from '@/components/SitePage'
import { buildMetadata } from '@/lib/seo'

export const metadata = buildMetadata({ title: 'Privacy', path: '/privacy',
  description: 'How TokenRate handles calculator input, contact messages, analytics and advertising.' })

export default function Privacy() {
  return <SitePage narrow title="Privacy" meta={<p className="site-meta">Updated December 29, 2026</p>}>
    <div className="site-stack site-prose">
      <section className="site-section"><h2>Calculators and preferences</h2>
        <p>Calculations run in your browser. TokenRate does not send pasted prompt text to a model or analytics service. Your theme preference is saved in local storage. Clear site data to remove it.</p>
      </section>
      <section className="site-section"><h2>Hosting and messages</h2>
        <p>Our host <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> processes requests, including IP addresses and browser information, to deliver and protect the site. When you contact us, your email, subject and message are shared with our form or email service to handle your request. Please keep sensitive information out of messages.</p>
      </section>
      <section className="site-section"><h2>Analytics and advertising</h2>
        <p>In the EEA, UK and Switzerland, analytics stays off until you accept it. Elsewhere it is on until you decline. A Global Privacy Control signal turns it off unless you accept. To apply the right default, your browser asks our host which country your connection is from. When analytics is on, Google Analytics and PostHog receive page visits, device information and calculator events including token counts and amounts. Analytics may use cookies or other identifiers.</p>
        <p>TokenRate does not show ads today. If that changes, Google AdSense or Carbon Ads may process device information, IP addresses and page context to serve and measure ads. Google and its partners may use cookies for personalized ads. See <a href="https://policies.google.com/technologies/partner-sites">how Google uses data</a>, <a href="https://myadcenter.google.com/">Google ad settings</a> and <a href="https://www.buysellads.com/privacy">BuySellAds privacy</a>.</p>
      </section>
      <section className="site-section"><h2>Your choices</h2>
        <p>Select “Privacy choices” at the bottom of any page to accept or decline at any time. Your choice is saved in local storage. You can block cookies in your browser. For questions or requests about access, correction or deletion of your information, <Link href="/contact">contact us</Link>.</p>
      </section>
    </div>
  </SitePage>
}
