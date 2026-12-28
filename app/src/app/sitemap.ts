import type { MetadataRoute } from 'next'
import { ALL_MODELS, PROVIDERS, getModelsByProvider } from '@/lib/models'
import { ALL_COMPARISONS } from '@/lib/comparisons'
import { articlePath, getAllBlogPosts, getComparisonArticles } from '@/lib/blog'
import { CATEGORIES } from '@/lib/categories'
import { SITE_URL } from '@/lib/seo'
import { observations } from '@/lib/history'
import { TOOLS } from '@/lib/tools'
import { guideModels } from '@/lib/guide-models'

function entry(path: string, lastModified?: string) {
  return { url: SITE_URL + path, ...(lastModified ? { lastModified } : {}) }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllBlogPosts()
  const comparisonArticles = getComparisonArticles()
  const newest = (dates: (string | undefined)[]) => dates.filter(Boolean).sort().at(-1)
  const latest = newest(ALL_MODELS.map(m => m.updatedAt))
  const comparisons = ALL_COMPARISONS.filter(c => !c.noIndex)
  return [
    ...['/about','/contact','/privacy','/terms','/tools','/advertise'].map(path => entry(path)),
    ...['','/models','/providers', ...TOOLS.map(tool => tool.href)].map(path => entry(path, latest)),
    entry('/changes', observations.at(-1)?.at),
    entry('/blog', newest(posts.map(p => p.updatedAt ?? p.publishedAt))),
    entry('/compare', newest([
      ...comparisons.map(c => c.updatedAt),
      ...comparisonArticles.map(post => post.updatedAt ?? post.publishedAt),
    ])),
    ...PROVIDERS.flatMap(p => {
      const models = getModelsByProvider(p.slug)
      return models.length ? [entry('/providers/' + p.slug, newest(models.map(m => m.updatedAt)))] : []
    }),
    ...ALL_MODELS.filter(m => !m.variant).map(m => entry('/models/' + m.slug, newest([m.updatedAt, observations.at(-1)?.values[m.id] ? observations.at(-1)?.at : undefined]))),
    ...comparisons.map(c => entry('/compare/' + c.slug, c.updatedAt)),
    ...comparisonArticles.map(post => entry(articlePath(post), post.updatedAt ?? post.publishedAt)),
    ...CATEGORIES.flatMap(c => {
      const list = posts.filter(p => p.category === c.slug)
      return list.length ? [entry('/blog/' + c.slug, newest(list.map(p => p.updatedAt ?? p.publishedAt)))] : []
    }),
    ...posts.map(p => entry(articlePath(p), newest([
      p.updatedAt ?? p.publishedAt, ...guideModels(p.slug).map(m => m.updatedAt),
    ]))),
  ]
}
export const dynamic = 'force-static'
