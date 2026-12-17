import { buildMetadata } from '@/lib/seo'
import SitePage from '@/components/SitePage'
import ContactForm from './ContactForm'

export const metadata = buildMetadata({
  title: 'Contact',
  description: 'Contact TokenRate about a pricing correction, missing model, or feedback.',
  path: '/contact',
})

export default function ContactPage() {
  return (
    <SitePage title="Contact" narrow intro={<>Send feedback or a pricing correction. You can also email <a className="site-action" href="mailto:nodea.ai@gmail.com">nodea.ai@gmail.com</a>.</>}>
      <ContactForm />
    </SitePage>
  )
}
