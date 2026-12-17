import type { FAQ } from '@/lib/faqs'

export default function FAQSection({ faqs, title = 'Frequently asked questions' }: { faqs: FAQ[]; title?: string }) {
  if (!faqs.length) return null
  return (
    <section className="site-section">
      <h2>{title}</h2>
      {faqs.map(faq => (
        <details className="site-disclosure" name={title} key={faq.question}>
          <summary>{faq.question}</summary>
          <p>{faq.answer}</p>
        </details>
      ))}
    </section>
  )
}
