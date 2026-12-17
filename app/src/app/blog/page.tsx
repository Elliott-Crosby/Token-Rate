import Link from 'next/link'
import { getAllBlogPosts } from '@/lib/blog'
import { CATEGORIES } from '@/lib/categories'
import { buildMetadata } from '@/lib/seo'
import JsonLd, { breadcrumbSchema } from '@/components/JsonLd'
import RelatedPages from '@/components/RelatedPages'
import SitePage from '@/components/SitePage'

export const metadata = buildMetadata({
  title: 'Guides — AI Tokens, Pricing & Cost Planning',
  description: 'Practical guides to AI tokens, provider pricing, cost optimization, and model comparisons.',
  path: '/blog',
})

export default function BlogIndex() {
  const posts = getAllBlogPosts()
  return (
    <>
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Guides', url: 'https://tokenrate.dev/blog' },
      ])} />
      <SitePage title="Guides" action={<Link className="site-action" href="/compare">Model comparisons →</Link>}>
        <div className="site-stack">
          {CATEGORIES.map(category => {
            const guides = posts.filter(post => post.category === category.slug)
            if (!guides.length) return null
            return (
              <section key={category.slug} className="site-section">
                <h2><Link className="site-action" href={`/blog/${category.slug}`}>{category.label}</Link></h2>
                <RelatedPages pages={guides.map(post => ({
                  href: `/blog/${post.category}/${post.slug}`, label: post.title, description: post.description,
                }))} />
              </section>
            )
          })}
        </div>
      </SitePage>
    </>
  )
}
