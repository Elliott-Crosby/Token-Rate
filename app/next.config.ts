import type { NextConfig } from 'next'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Build per-slug redirects from /blog/<slug> and /guides/<slug> to the new
 * canonical /blog/<category>/<slug> URL. The category is the source of
 * truth in each post JSON, so this stays in sync as posts get recategorized.
 */
function buildPostRedirects() {
  const blogDir = path.join(__dirname, 'content', 'blog')
  const redirects: { source: string; destination: string; permanent: boolean }[] = []

  if (!fs.existsSync(blogDir)) return redirects

  for (const filename of fs.readdirSync(blogDir)) {
    if (!filename.endsWith('.json')) continue
    try {
      const raw = fs.readFileSync(path.join(blogDir, filename), 'utf-8')
      const data = JSON.parse(raw) as { slug?: string; category?: string; placement?: string }
      if (!data.slug || !data.category || data.placement === 'comparison') continue
      const dest = `/blog/${data.category}/${data.slug}`
      // Old flat blog URL
      redirects.push({ source: `/blog/${data.slug}`, destination: dest, permanent: true })
      // Old guides URL
      redirects.push({ source: `/guides/${data.slug}`, destination: dest, permanent: true })
    } catch {
      // Skip malformed file — catalog build will surface the error.
    }
  }
  return redirects
}

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  output: 'export',
  images: { unoptimized: true },
  // The dynamically-generated OG/Twitter images read bundled Geist fonts and the
  // logo mark from disk at render time (see src/lib/og.tsx). Next's file tracer
  // can't follow reads built from `process.cwd()`, so include them explicitly for
  // every server-traced route.
  outputFileTracingIncludes: {
    '/**': ['assets/fonts/**', 'src/app/icon.png'],
    '/*': ['assets/fonts/**', 'src/app/icon.png'],
  },
  async redirects() {
    return [
      {
        source: '/compare/cheapest-ai-models-2025',
        destination: '/compare/cheapest-ai-models',
        permanent: true,
      },
      // Guides index → unified blog hub
      { source: '/guides', destination: '/blog', permanent: true },
      // Gemini 3.1 Pro got a curated entry that claims the OpenRouter
      // "-preview" id, so the auto-generated preview variant no longer
      // renders. It was noindex'd and absent from the sitemap, but redirect
      // rather than 404 in case anything still points at it.
      {
        source: '/models/gemini-3-1-pro-preview',
        destination: '/models/gemini-3-1-pro',
        permanent: true,
      },
      ...buildPostRedirects(),
    ]
  },
}

export default nextConfig
