import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, copyFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eligible, rank, report, validateReport } from '../scripts/_lib/articles.mjs'
import { generate } from '../scripts/blog-generator.mjs'
import { announcements } from '../scripts/_lib/signals.mjs'
import catalog from '../src/lib/catalog.json' with { type: 'json' }

const now = Date.parse(catalog.checkedAt)
const pool = eligible(catalog,now)
const date = catalog.checkedAt.slice(0,10)
test('report math is independently checked, stale snapshots and mismatched values fail', () => {
  const post = report(pool,date)
  validateReport(post,pool,date)
  post.comparison.rows[0][3] = '$99999'
  assert.throws(()=>validateReport(post,pool,date))
  assert.throws(()=>eligible(catalog,now+2*86400000))
  assert.throws(()=>eligible({...catalog,source:'unknown'},now))
})
test('official feed and Search Console matches can prioritize a topic', () => {
  const title = pool[0].name
  const xml = `<item><title><![CDATA[${title}]]></title><pubDate>${catalog.checkedAt}</pubDate><link>https://openai.com/example</link></item>`
  const news = announcements(xml,'https://openai.com',now)
  assert.equal(news.length,1)
  assert.equal(announcements(xml,'https://blog.google',now).length,0)
  assert.equal(rank(pool,{news,queries:[title+' pricing']},[],now)[0].id,pool[0].id)
})
test('repeat jobs preserve report, draft queue and weekly cap', async t => {
  const dir = mkdtempSync(join(tmpdir(),'tokenrate-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  mkdirSync(dir+'/src/lib',{recursive:true})
  mkdirSync(dir+'/content/blog',{recursive:true})
  for (const name of ['src/lib/catalog','content/history','content/routes']) copyFileSync(name+'.json',dir+'/'+name+'.json')
  const run = () => generate(dir+'/content',now,{news:[],queries:[]})
  await run()
  const list = () => readdirSync(dir+'/content/blog-drafts')
  assert.equal(list().length,2)
  assert.equal(readdirSync(dir+'/content/blog').length,1)
  const saved = list().map(f=>readFileSync(dir+'/content/blog-drafts/'+f,'utf8'))
  await run()
  assert.deepEqual(list().map(f=>readFileSync(dir+'/content/blog-drafts/'+f,'utf8')),saved)
})
