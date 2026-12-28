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
import { guideModels } from '@/lib/guide-models'
import { MODELS_UPDATED_AT } from '@/lib/models'
import { pricePerMillion } from '@/app/models/ModelTable'
import { formatMoney } from '@/lib/conversions'
import { tokenCost } from '@/lib/token-cost.mjs'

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
    article: post,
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
  const examples = guideModels(slug)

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
        meta={<p className="site-meta"><Link className="site-action" href="/blog">Guides</Link> / <Link className="site-action" href={`/blog/${category}`}>{topic}</Link> · {post.updatedAt && post.updatedAt !== post.publishedAt ? 'Updated ' : 'Published '}<time dateTime={date}>{articleDate.format(new Date(date))}</time>{post.readTime && ` · ${post.readTime}`}</p>}>
        <div className="site-stack">
          {post.pricingAsOf && <p className="site-meta">By <Link className="site-action" href="/about">TokenRate</Link> · Prices as of <time dateTime={post.pricingAsOf}>{articleDate.format(new Date(post.pricingAsOf))}</time></p>}
          {showGuideExtras && post.tldr && <p className="site-note">{post.tldr}</p>}
          {examples.length > 0 && <section className="site-section">
            <h2>What does one API request cost?</h2>
            <p className="site-meta">Latest catalog · 2,000 input and 500 output tokens at OpenRouter base rates in USD · Checked <time dateTime={MODELS_UPDATED_AT}>{MODELS_UPDATED_AT}</time> UTC</p>
            <table className="site-data site-example-table">
              <thead><tr><th scope="col">Model</th><th scope="col">Input / 1M</th><th scope="col">Output / 1M</th><th scope="col">Request</th></tr></thead>
              <tbody>{examples.map(m => <tr key={m.slug}>
                <th scope="row" className="text-left"><Link className="site-action" href={'/models/' + m.slug}>{m.name}</Link></th>
                <td>{pricePerMillion.format(m.input)}</td><td>{pricePerMillion.format(m.output)}</td>
                <td>{formatMoney(tokenCost(2000, 500, m.input, m.output))}</td>
              </tr>)}</tbody>
            </table>
            <p className="site-meta">Direct provider rates can differ. <Link className="site-action" href="/tools/token-to-usd?input=2000&output=500">Calculate your own token cost →</Link></p>
          </section>}
          {slug === 'prompt-caching-save-90-percent-on-ai-costs' && <Link className="site-action" href="/tools/prompt-caching">Calculate your break-even cache hit rate →</Link>}
          {slug === 'what-are-ai-tokens' && <Link className="site-action" href="/tools/words-to-tokens">Estimate the tokens in your own text →</Link>}
          {post.comparison && post.comparison.rows.length > 0 && (
            <ArticleTable table={post.comparison} highlightFirstRow />
          )}
          <AdSlot slot={IN_ARTICLE_SLOT} />
          <ArticleBody post={post} />
          <FAQSection faqs={post.faq} />
          <RelatedPages title="Related reading" pages={related} />
        </div>
      </SitePage>
    </>
  )
}
