import { existsSync, readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import catalog from '../src/lib/catalog.json' with { type: 'json' }
import routes from '../content/routes.json' with { type: 'json' }
import { pricingCsv } from '../src/lib/csv.mjs'

const root = '.next/server/app'
const read = file => readFileSync(root+'/'+file,'utf8')
const xml = read('sitemap.xml.body')
const base = 'https://tokenrate.dev'
const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), ([,url]) => url)
const robots = read('robots.txt.body')
assert.ok(robots.includes('Sitemap: '+base+'/sitemap.xml') && robots.includes('User-Agent: *') && !robots.includes('Disallow: /'))
assert.equal(new Set(urls).size, urls.length)
assert.equal(read('pricing.csv.body'), pricingCsv(routes))
for (const [,date] of xml.matchAll(/<lastmod>(.*?)<\/lastmod>/g)) assert.ok(Date.parse(date)<=Date.now(),date)
const pages = new Set(readdirSync(root,{recursive:true}).filter(file=>file.endsWith('.html'))
  .map(path=>path.replaceAll('\\','/').replace(/\.html$/,'')))
const links = new Set()
const file = path => path.replace(/^\//,'') || 'index'
for (const path of pages) {
  const html = read(path+'.html')
  for (const [,href] of html.matchAll(/<a\b[^>]*\shref="(\/[^"?#]*)/g)) links.add(href)
  for (const [,json] of html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)) JSON.parse(json)
  assert.ok(!/<script[^>]+src="https:\/\/(?:pagead2|www.googletagmanager|cdn.carbonads)/.test(html))
}
for (const url of urls) {
  const path = file(new URL(url).pathname)
  const html = read(path+'.html')
  assert.ok(html.includes('rel="canonical" href="'+url+'"'),url+' canonical')
  assert.ok(!html.includes('content="noindex'),url+' noindex')
  assert.ok(html.includes('<title>') && html.includes('name="description"'),url+' metadata')
}
const broken = [...links].filter(href=>!pages.has(file(href)) && !existsSync('public'+href) && !existsSync(root+href+'.body'))
assert.deepEqual(broken,[])
const home = read('index.html')
const directory = read('models.html')
const usd = n => '$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:10})
for (const model of catalog.models) {
  const html = read('models/'+model.slug+'.html')
  for(const rate of [model.input,model.output]) {
    for (const page of [html,home,directory]) assert.ok(page.includes(usd(rate)),model.id+' '+rate)
  }
  assert.equal(urls.includes(base+'/models/'+model.slug),!model.variant)
}
console.log(urls.length,'canonical URLs,',pages.size,'HTML files,',links.size,'internal targets,',catalog.models.length,'listings')
