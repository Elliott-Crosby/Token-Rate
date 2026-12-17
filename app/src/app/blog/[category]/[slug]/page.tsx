import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { Fragment, type ReactNode } from 'react'
import Link from 'next/link'
import { getAllBlogPosts, getBlogPost, getBlogPostsByCategory } from '@/lib/blog'
import { getCategory, isCategorySlug } from '@/lib/categories'
import { buildMetadata } from '@/lib/seo'
import SitePage from '@/components/SitePage'
import FAQSection from '@/components/FAQSection'
import RelatedPages from '@/components/RelatedPages'
import JsonLd, { articleSchema, breadcrumbSchema, faqSchema } from '@/components/JsonLd'
import AdSlot from '@/components/AdSlot'

const IN_ARTICLE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE
const ABOVE_CTA_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT_ABOVE_CTA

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
    title: post.title,
    description: post.description,
    path: `/blog/${category}/${slug}`,
  })
}

function renderParagraph(paragraph: string) {
  const links = paragraph.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)
  const segments: ReactNode[] = []
  let offset = 0
  for (const match of links) {
    segments.push(paragraph.slice(offset, match.index))
    segments.push(<Link key={match.index} href={match[2]}>{match[1]}</Link>)
    offset = match.index + match[0].length
  }
  return [...segments, paragraph.slice(offset)]
}

const articleDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })

export default async function PostPage({ params }: { params: Promise<{ category: string; slug: string }> }) {
  const { category, slug } = await params
  if (!isCategorySlug(category)) notFound()
  const post = getBlogPost(slug)
  if (!post) notFound()
  if (post.category !== category) redirect(`/blog/${post.category}/${slug}`)

  const topic = getCategory(category)?.label ?? category
  const url = `https://tokenrate.dev/blog/${category}/${slug}`
  const explicit = (post.relatedSlugs ?? []).flatMap(related => getBlogPost(related) ?? [])
  const candidates = explicit.length < 3
    ? [...explicit, ...getBlogPostsByCategory(category), ...getAllBlogPosts()]
    : explicit
  const related = [...new Map(candidates.filter(item => item.slug !== slug).map(item => [item.slug, item])).values()].slice(0, 4)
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
          {showGuideExtras && post.tldr && <p className="site-note">{post.tldr}</p>}
          {post.comparison && post.comparison.rows.length > 0 && (
            <div className="site-data-scroll">
              <table className="site-data">
                {post.comparison.caption && <caption className="site-meta pb-2 text-left">{post.comparison.caption}</caption>}
                <thead><tr>{post.comparison.columns.map((column, index) => <th key={column} scope="col" className={index ? 'text-right' : undefined}>{column}</th>)}</tr></thead>
                <tbody>{post.comparison.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className={rowIndex === 0 ? 'font-semibold' : undefined}>
                    {row.map((cell, columnIndex) => columnIndex === 0
                      ? <th scope="row" key={columnIndex} className="text-left">{cell}</th>
                      : <td key={columnIndex} className="text-right">{cell}</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
          <article className="site-stack site-prose">
            {post.sections.map((section, index) => (
              <Fragment key={section.heading}>
                <section className="site-section">
                  <h2>{section.heading}</h2>
                  {section.body.split(/\n\n+/).map((paragraph, i) => <p className="whitespace-pre-line" key={i}>{renderParagraph(paragraph)}</p>)}
                </section>
                {index === 1 && IN_ARTICLE_SLOT && <AdSlot slot={IN_ARTICLE_SLOT} format="fluid" layout="in-article" />}
              </Fragment>
            ))}
          </article>
          {showGuideExtras && post.sources?.length ? (
            <section className="site-section site-prose">
              <h2>Sources</h2>
              <ul className="list-disc space-y-1 pl-5">{post.sources.map(source => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
                  {source.note && <> · {source.note}</>}
                </li>
              ))}</ul>
            </section>
          ) : null}
          <FAQSection faqs={post.faq} />
          {ABOVE_CTA_SLOT && <AdSlot slot={ABOVE_CTA_SLOT} format="auto" />}
          <Link href="/" className="site-action">Open the token calculator →</Link>
          <RelatedPages title="Related guides" pages={related.map(item => ({
            href: `/blog/${item.category}/${item.slug}`, label: item.title,
          }))} />
        </div>
      </SitePage>
    </>
  )
}
