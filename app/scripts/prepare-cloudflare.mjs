import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { writeIndexNowManifest } from './_lib/indexnow-manifest.mjs'
import catalog from '../src/lib/catalog.json' with { type: 'json' }

const root = 'out'
writeIndexNowManifest(root, catalog)
const manifest = JSON.parse(readFileSync('.next/routes-manifest.json', 'utf8'))
const redirects = new Map()
for (const rule of manifest.redirects.filter(rule => !rule.internal)) {
  redirects.set(rule.source, rule.destination)
  redirects.set(rule.source + '/', rule.destination)
}

// The former runtime redirected a post requested under its old/wrong category.
const categories = readdirSync(join(root, 'blog'), { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith('.html'))
  .map(entry => entry.name.slice(0, -5))
for (const category of categories) {
  for (const post of readdirSync(join(root, 'blog', category)).filter(file => file.endsWith('.html'))) {
    for (const other of categories.filter(value => value !== category)) {
      const source = `/blog/${other}/${post.slice(0, -5)}`
      const destination = `/blog/${category}/${post.slice(0, -5)}`
      redirects.set(source, destination)
      redirects.set(source + '/', destination)
    }
  }
}
assert.ok(redirects.size < 2000, 'Cloudflare static redirect limit exceeded')
writeFileSync(join(root, '_redirects'), [...redirects].map(([source, destination]) => `${source} ${destination} 308`).join('\n') + '\n/*/ /:splat 308\n')

// ImageResponse routes intentionally have extensionless canonical URLs.
writeFileSync(join(root, '_headers'), `/opengraph-image\n  Content-Type: image/png\n/twitter-image\n  Content-Type: image/png\n/*/opengraph-image\n  Content-Type: image/png\n/pricing.csv\n  Content-Type: text/csv; charset=utf-8\n  Content-Disposition: attachment; filename="tokenrate-direct-pricing.csv"\n  X-Content-Type-Options: nosniff\n/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n`)

const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
assert.ok(files.length <= 20000, 'Cloudflare Free static asset count exceeded')
for (const file of files) {
  assert.ok(statSync(join(file.parentPath, file.name)).size <= 25 * 1024 * 1024, `Asset too large: ${file.name}`)
}
console.log(`${files.length} static files, ${redirects.size} permanent redirects`)
