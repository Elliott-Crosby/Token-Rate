import Link from 'next/link'

interface RelatedPage {
  href: string
  label: string
  description?: string
}

export default function RelatedPages({ pages, title }: { pages: readonly RelatedPage[]; title?: string }) {
  if (!pages.length) return null
  return (
    <section className="site-links">
      {title && <h2>{title}</h2>}
      <ul>
        {pages.map(page => (
          <li key={page.href}>
            <Link href={page.href}>
              <div>
                <span>{page.label}</span>
                {page.description && <p>{page.description}</p>}
              </div>
              <span className="site-link-arrow" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
