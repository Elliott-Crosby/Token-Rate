import { ALL_BLOG_POSTS } from './blog-catalog.generated'
import type { BlogPost } from './blog-types'
import type { CategorySlug } from './categories'

export type { BlogPost, BlogSection, BlogFaq, BlogSource } from './blog-types'

export function getAllBlogPosts(): BlogPost[] {
  return ALL_BLOG_POSTS.filter(post => post.placement !== 'comparison')
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
}

export function getBlogPost(slug: string): BlogPost | null {
  return ALL_BLOG_POSTS.find(post => post.slug === slug && post.placement !== 'comparison') ?? null
}

export function getComparisonArticles(): BlogPost[] {
  return ALL_BLOG_POSTS.filter(post => post.placement === 'comparison')
}

export function getComparisonArticle(slug: string): BlogPost | undefined {
  return ALL_BLOG_POSTS.find(post => post.slug === slug && post.placement === 'comparison')
}

export function articlePath(post: BlogPost): string {
  return post.placement === 'comparison' ? `/compare/${post.slug}` : `/blog/${post.category}/${post.slug}`
}

export function getLinkedAnalysis(path: string) {
  return ALL_BLOG_POSTS.filter(post => post.sections.some(section => section.body.includes('](' + path + ')') || section.body.includes('](' + path + '?')))
    .slice(0, 3).map(post => ({ href: articlePath(post), label: post.title }))
}

export function getArticleLinks(post: BlogPost, fallback: BlogPost[] = []) {
  const explicit = (post.relatedSlugs ?? []).flatMap(slug => ALL_BLOG_POSTS.find(item => item.slug === slug) ?? [])
  const topics = (p: BlogPost) => new Set((p.slug + ' ' + p.title + ' ' + (p.tags ?? []).join(' ')).toLowerCase()
    .split(/[^a-z0-9]+/).filter(t => t.length > 2 && !['the','and','for','how','2026','api','cost','pricing','model','models','guide'].includes(t)))
  const own = topics(post)
  const ranked = fallback.map(item => ({ item, score: [...topics(item)].filter(t => own.has(t)).length }))
    .filter(x => x.score > 0).sort((a,b) => b.score - a.score)
  const candidates = [...explicit, ...ranked.map(x => x.item)]
  return [...new Map(candidates.filter(item => item.slug !== post.slug).map(item => [item.slug, item])).values()]
    .slice(0, 3)
    .map(item => ({ href: articlePath(item), label: item.title }))
}

/** How recent (in days) a post must be to earn the "New" badge, relative to
 *  build/render time. The site rebuilds daily, so this stays current. */
export const NEW_POST_WINDOW_DAYS = 7

/** The newest posts across every category — powers the "Featured & Latest"
 *  strip pinned to the top of the blog index. */
export function getFeaturedPosts(limit = 4): BlogPost[] {
  return getAllBlogPosts().slice(0, limit)
}

/** True when a post was published within the last {@link NEW_POST_WINDOW_DAYS}
 *  days. Drives the "New" badge. */
export function isNewPost(post: BlogPost): boolean {
  if (!post.publishedAt) return false
  const published = new Date(post.publishedAt).getTime()
  if (Number.isNaN(published)) return false
  const ageMs = Date.now() - published
  return ageMs >= 0 && ageMs <= NEW_POST_WINDOW_DAYS * 24 * 60 * 60 * 1000
}

export function getBlogPostsByCategory(category: CategorySlug): BlogPost[] {
  return getAllBlogPosts().filter((p) => p.category === category)
}

/**
 * Build a slug -> category lookup. Used by old-URL redirects to find the
 * canonical new location of a post.
 */
export function getCategoryForSlug(slug: string): CategorySlug | null {
  return getBlogPost(slug)?.category ?? null
}

/** Group all posts by category, in category-definition order. */
export function getPostsGroupedByCategory(): Record<CategorySlug, BlogPost[]> {
  const grouped: Record<string, BlogPost[]> = {}
  for (const post of getAllBlogPosts()) {
    if (!grouped[post.category]) grouped[post.category] = []
    grouped[post.category].push(post)
  }
  return grouped as Record<CategorySlug, BlogPost[]>
}
