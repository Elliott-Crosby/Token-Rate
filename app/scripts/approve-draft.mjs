import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { validateBlogPost } from './_lib/validate-blog-post.mjs'

const slug = process.argv[2]
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? '')) throw Error('Supply the reviewed draft slug')
const filename = slug + '.json'
const from = new URL('../content/blog-drafts/' + filename, import.meta.url)
const to = new URL('../content/blog/' + filename, import.meta.url)
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const post = read(from)
const errors = validateBlogPost(filename, post)
if (errors.length || post.generatedReport) throw Error(errors.join(', ') || 'Reserved report')
const today = new Date().toISOString().slice(0,10)
if (existsSync(to)) {
  const old = read(to)
  if (old.generatedReport || old.category !== post.category || old.publishedAt !== post.publishedAt) {
    throw Error('Review target changed. Preserve the existing URL and publication date.')
  }
  post.updatedAt = today
} else {
  post.publishedAt = today
}
writeFileSync(to, JSON.stringify(post, null, 2) + '\n')
unlinkSync(from)
console.log('Approved locally', slug)
