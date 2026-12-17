import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getBlogPostsByCategory } from '@/lib/blog'
import { CATEGORIES, getCategory, isCategorySlug } from '@/lib/categories'
import { buildMetadata } from '@/lib/seo'
import SitePage from '@/components/SitePage'
import RelatedPages from '@/components/RelatedPages'

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>
}): Promise<Metadata> {
  const { category } = await params
  const cat = getCategory(category)
  if (!cat) return {}
  return buildMetadata({
    title: `${cat.label} — TokenRate Guides`,
    description: cat.description,
    path: `/blog/${category}`,
  })
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  if (!isCategorySlug(category)) notFound()
  const topic = getCategory(category)
  if (!topic) notFound()
  const posts = getBlogPostsByCategory(category)

  return (
    <SitePage title={topic.label} intro={topic.description} narrow
      action={<Link className="site-action" href="/blog">All guides →</Link>}>
      {posts.length ? <RelatedPages pages={posts.map(post => ({
        href: `/blog/${category}/${post.slug}`, label: post.title, description: post.description,
      }))} /> : <p className="site-meta">No guides in this category yet.</p>}
    </SitePage>
  )
}
