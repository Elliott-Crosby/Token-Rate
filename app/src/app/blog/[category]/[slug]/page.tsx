import { notFound, permanentRedirect } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { articlePath, getAllBlogPosts, getArticleLinks, getBlogPost, getBlogPostsByCategory } from '@/lib/blog'
import { getCategory } from '@/lib/categories'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import ArticleBody, { articleDate, ArticleTable } from '@/components/ArticleBody'
import SitePage from '@/components/SitePage'
import FAQSection from '@/components/FAQSection'
import RelatedPages from '@/components/RelatedPages'
import JsonLd, { articleSchema, breadcrumbSchema, faqSchema } from '@/components/JsonLd'
import AdSlot from '@/components/AdSlot'

const IN_ARTICLE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE

export function generateStaticParams() {
  return getAllBlogPosts().map((p) => ({ category: p.category, slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>
}): Promise<Metadata> {
  const { category, slug } = await params
  const post = getBlogPost(slug)
  if (!post || post.category !== category) return {}
  return buildMetadata({
    title: post.seoTitle ?? post.title,
    description: post.description,
    path: articlePath(post),
  })
}

export default async function PostPage({ params }: { params: Promise<{ category: string; slug: string }> }) {
  const { category, slug } = await params

  const post = getBlogPost(slug)
  if (!post) notFound()
  if (post.category !== category) permanentRedirect(articlePath(post))

  const topic = getCategory(post.category)?.label ?? category
  const url = SITE_URL + articlePath(post)
  const related = getArticleLinks(post, [...getBlogPostsByCategory(post.category), ...getAllBlogPosts()])
  const showGuideExtras = post.kind === 'guide'
  const date = post.updatedAt ?? post.publishedAt

  return (
    <>
      <JsonLd data={articleSchema({
        title: post.title, description: post.description, url,
        datePublished: post.publishedAt, dateModified: date,
        imageUrl: url + '/opengraph-image',
      })} />
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Guides', url: 'https://tokenrate.dev/blog' },
        { name: topic, url: `https://tokenrate.dev/blog/${category}` },
        { name: post.title, url },
      ])} />
      {post.faq.length > 0 && <JsonLd data={faqSchema(post.faq)} />}
      <SitePage narrow title={post.title} intro={post.description}
        meta={<p className="site-meta"><Link className="site-action" href={`/blog/${category}`}>{topic}</Link> · {post.updatedAt && post.updatedAt !== post.publishedAt ? 'Updated ' : 'Published '}<time dateTime={date}>{articleDate.format(new Date(date))}</time>{post.readTime && ` · ${post.readTime}`}</p>}>
        <div className="site-stack">
          {post.pricingAsOf && <p className="site-meta">By <Link className="site-action" href="/about">TokenRate</Link> · Prices as of <time dateTime={post.pricingAsOf}>{articleDate.format(new Date(post.pricingAsOf))}</time></p>}
          {showGuideExtras && post.tldr && <p className="site-note">{post.tldr}</p>}
          {post.comparison && post.comparison.rows.length > 0 && (
            <ArticleTable table={post.comparison} highlightFirstRow />
          )}
          <AdSlot slot={IN_ARTICLE_SLOT} />
          <ArticleBody post={post} />
          <FAQSection faqs={post.faq} />
          <Link href="/" className="site-action">Open the token calculator →</Link>
          <RelatedPages title="Related reading" pages={related} />
        </div>
      </SitePage>
    </>
  )
}
