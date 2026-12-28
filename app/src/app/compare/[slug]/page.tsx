import WorkloadCalculator from '@/components/WorkloadCalculator'
import { MODELS_UPDATED_AT } from '@/lib/models'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ALL_COMPARISONS, workloadQuote, getComparisonBySlug, getComparisonModels } from '@/lib/comparisons'
import { articlePath, getArticleLinks, getComparisonArticle, getComparisonArticles, getLinkedAnalysis } from '@/lib/blog'
import type { BlogPost } from '@/lib/blog-types'
import { buildMetadata, SITE_URL } from '@/lib/seo'
import ArticleBody, { articleDate } from '@/components/ArticleBody'
import RelatedPages from '@/components/RelatedPages'
import SitePage from '@/components/SitePage'
import ModelTable from '../../models/ModelTable'
import JsonLd, { articleSchema, breadcrumbSchema } from '@/components/JsonLd'

export function generateStaticParams() {
  const slugs = new Set([...ALL_COMPARISONS, ...getComparisonArticles()].map(item => item.slug))
  return Array.from(slugs, slug => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const article = getComparisonArticle(slug)
  if (article) return buildMetadata({
    title: article.seoTitle ?? article.title,
    description: article.description,
    path: articlePath(article),
    article,
  })
  const comp = getComparisonBySlug(slug)
  if (!comp) return {}
  return buildMetadata({
    title: comp.title.includes(' vs ') ? comp.title + ' Pricing' : comp.title, noIndex: comp.noIndex,
    description: comp.description,
    path: `/compare/${slug}`,
  })
}

export default async function ComparePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const article = getComparisonArticle(slug)
  if (article) return <ComparisonArticle post={article} />
  const comparison = getComparisonBySlug(slug)
  if (!comparison) notFound()

  const models = getComparisonModels(comparison)
  const url = `https://tokenrate.dev/compare/${slug}`

  return (
    <>
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: 'https://tokenrate.dev' },
        { name: 'Comparisons', url: 'https://tokenrate.dev/compare' },
        { name: comparison.title, url },
      ])} />
      <SitePage title={comparison.title} intro={comparison.description}
        action={<Link className="site-action" href="/tools/compare-prices">Compare prices →</Link>}
        meta={<p className="site-meta">OpenRouter · Base token rates · Checked <time dateTime={MODELS_UPDATED_AT}>{MODELS_UPDATED_AT}</time> UTC</p>}>
        <div className="site-stack">
          {models.length >= 2 && <WorkloadCalculator models={models.map(workloadQuote)} />}
          <section className="site-section">
            <h2>Pricing and specs</h2>
            {models.length > 0 && <ModelTable models={models} />}
            {comparison.missing.map(slug => <p className="site-meta" key={slug}>No quote · <Link className="site-action" href={`/models/${slug}`}>{slug}</Link></p>)}
            <p className="site-meta">Tiers group model names. <Link className="site-action" href="/about">Sources and methodology</Link></p>
          </section>
          <RelatedPages title="Related pricing analysis" pages={getLinkedAnalysis("/compare/" + slug)} />
          <Link className="site-action" href="/compare">All comparisons →</Link>
        </div>
      </SitePage>
    </>
  )
}

function ComparisonArticle({ post }: { post: BlogPost }) {
  const url = SITE_URL + articlePath(post)
  const date = post.updatedAt ?? post.publishedAt

  return (
    <>
      <JsonLd data={articleSchema({
        title: post.title, description: post.description, url,
        datePublished: post.publishedAt, dateModified: date, imageUrl: url + '/opengraph-image',
      })} />
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: SITE_URL },
        { name: 'Comparisons', url: SITE_URL + '/compare' },
        { name: post.title, url },
      ])} />
      <SitePage narrow title={post.title} intro={post.description} meta={
        <p className="site-meta">
          <Link className="site-action" href="/compare">Comparisons</Link> · {post.updatedAt ? 'Updated ' : 'Published '}
          <time dateTime={date}>{articleDate.format(new Date(date))}</time>{post.readTime && ` · ${post.readTime}`}
        </p>
      }>
        <div className="site-stack">
          {post.pricingAsOf && <p className="site-meta">By <Link className="site-action" href="/about">TokenRate</Link> · Prices as of <time dateTime={post.pricingAsOf}>{articleDate.format(new Date(post.pricingAsOf))}</time></p>}
          {post.tldr && <p className="site-note">{post.tldr}</p>}
          <ArticleBody post={post} />
          <RelatedPages title="Related reading" pages={getArticleLinks(post)} />
        </div>
      </SitePage>
    </>
  )
}
