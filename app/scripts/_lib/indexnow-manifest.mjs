import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { INDEXNOW_SITE, indexNowKeyUrl } from '../../src/lib/indexnow-client.mjs'

export const sha256 = content => createHash('sha256').update(content).digest('hex')

export function sitemapEntries(xml) {
  return Array.from(xml.matchAll(/<url>([\s\S]*?)<\/url>/g), ([, entry]) => {
    const url = new URL(entry.match(/<loc>(.*?)<\/loc>/)[1])
    assert.equal(url.origin, INDEXNOW_SITE)
    return { url: url.href, changedAt: entry.match(/<lastmod>(.*?)<\/lastmod>/)?.[1] ?? null }
  })
}

export function pageFingerprint(html) {
  let main = html.match(/<main(?:\s[^>]*)?>[\s\S]*?<\/main>/)?.[0]
  assert.ok(main, 'Missing rendered page content')
  // A new observation of the same model prices is not a new pricing change.
  main = main.replace(/<section\b[^>]*\bdata-indexnow-observation="true"[^>]*>[\s\S]*?<\/section>/g, '')
    .replace(/<time\b[^>]*>[\s\S]*?<\/time>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g, '')
  const hrefs = Array.from(main.matchAll(/\bhref="([^"]+)"/g), ([, href]) => href)
  const title = html.match(/<title>(.*?)<\/title>/)?.[1] ?? ''
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? ''
  const text = main.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  return sha256(JSON.stringify({ title, description, text, hrefs }))
}

export function writeIndexNowManifest(root, catalog) {
  const xml = readFileSync(join(root, 'sitemap.xml'), 'utf8')
  const modelDates = new Map(catalog.models.map(model => [`/models/${model.slug}`, model.updatedAt]))
  const pages = sitemapEntries(xml).map(entry => {
    const path = new URL(entry.url).pathname
    const html = readFileSync(join(root, path.slice(1) || 'index') + '.html', 'utf8')
    return {
      ...entry, changedAt: modelDates.get(path) ?? entry.changedAt,
      hash: pageFingerprint(html),
    }
  })
  assert.equal(new Set(pages.map(page => page.url)).size, pages.length)
  const key = readFileSync(join(root, 'tokenrate-indexnow-key.txt'), 'utf8').trim()
  writeFileSync(join(root, new URL(indexNowKeyUrl(key)).pathname.slice(1)), key + '\n')
  writeFileSync(join(root, 'indexnow-manifest.json'), JSON.stringify({ sitemapHash: sha256(xml), pages }))
}
