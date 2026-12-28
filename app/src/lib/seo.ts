import type { Metadata } from 'next'

export const SITE_URL = 'https://tokenrate.dev'
export const SITE_NAME = 'TokenRate'

export function buildMetadata({
  title,
  description,
  path = '',
  noIndex = false,
  article,
}: {
  title: string
  description: string
  path?: string
  noIndex?: boolean
  article?: { publishedAt: string; updatedAt?: string }
}): Metadata {
  const url = `${SITE_URL}${path}`
  // Preserve Next's versioned, per-page cards on detail routes.
  const hasCard = /^\/(models|providers|compare)\/[^/]+$|^\/blog\/[^/]+\/[^/]+$/.test(path)
  const fallback = hasCard ? {} : {
    images: [{ url: SITE_URL + '/opengraph-image', width: 1200, height: 630, alt: 'TokenRate AI token calculator' }],
  }
  // Title goes through layout's `%s | TokenRate` template, so we omit the brand here.
  return {
    title,
    description,
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: url },
    robots: noIndex ? { index: false } : { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: {
      ...fallback,
      ...(article ? {
        type: 'article', publishedTime: article.publishedAt, modifiedTime: article.updatedAt ?? article.publishedAt,
      } : { type: 'website' }),
      url,
      title,
      description,
      siteName: SITE_NAME,
    },
    twitter: {
      ...fallback,
      card: 'summary_large_image',
      title,
      description,
    },
  }
}
