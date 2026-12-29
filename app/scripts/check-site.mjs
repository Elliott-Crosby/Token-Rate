import { existsSync, readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import catalog from '../src/lib/catalog.json' with { type: 'json' }
import routes from '../content/routes.json' with { type: 'json' }
import { readScenario } from '../src/lib/scenario.mjs'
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
const graph = new Map()
const presets = new Set()
const slugs = new Set(catalog.models.map(m => m.slug))
const titles = new Map()
const descriptions = new Map()
const file = path => path.replace(/^\//,'') || 'index'
for (const path of pages) {
  const html = read(path+'.html')
  const outgoing = new Set()
  for (const [,href] of html.matchAll(/<a\b[^>]*\shref="(\/[^"?#]*)/g)) {
    links.add(href)
    outgoing.add(file(href))
  }
  for (const [,href] of html.matchAll(/<a\b[^>]*\shref="(\/[^"]+\?[^"]+)"/g)) {
    const url = new URL(href.replaceAll('&amp;','&'),base)
    if (!['workload','input','models'].some(k => url.searchParams.has(k))) continue
    const scenario = readScenario(url.search)
    assert.ok(scenario, path + ' invalid workload ' + href)
    if (url.searchParams.has('models')) assert.ok(scenario.models.every(m => slugs.has(m) ||
      catalog.retired.some(r => r.slug === m)),path + ' unknown model in ' + href)
    presets.add(href)
  }
  graph.set(path, outgoing)
  for (const [,json] of html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)) JSON.parse(json)
  assert.ok(!/<script[^>]+src="https:\/\/(?:pagead2|www.googletagmanager|cdn.carbonads)/.test(html))
}
const canonical = new Set(urls.map(url => file(new URL(url).pathname)))
const depths = new Map([['index', 0]])
for (const [page, depth] of depths) {
  for (const next of graph.get(page) ?? []) {
    if (canonical.has(next) && !depths.has(next)) depths.set(next, depth + 1)
  }
}
for (const url of urls) {
  const path = file(new URL(url).pathname)
  const html = read(path+'.html')
  const head = html.split('</head>')[0]
  assert.ok(depths.has(path), url+' unreachable via indexable pages')
  assert.ok(!html.includes('{{rates') && !html.includes('{{cost') && !html.includes('{{bars'), url+' unrendered live table')
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, url+' primary heading')
  assert.equal((head.match(/rel="canonical"/g) ?? []).length, 1, url+' canonical count')
  for (const [seen, value, field] of [
    [titles, head.match(/<title>(.*?)<\/title>/)?.[1], 'title'],
    [descriptions, head.match(/name="description" content="([^"]+)"/)?.[1], 'description'],
  ]) {
    assert.ok(value?.trim(), url+' missing '+field)
    assert.ok(!seen.has(value), url+' duplicates '+field+' on '+seen.get(value))
    assert.ok(!value.includes('—'), url+' em dash in '+field)
    seen.set(value, url)
  }
  for (const tag of ['property="og:image"', 'name="twitter:image"']) {
    assert.ok(head.includes(tag+' content="'+base+'/'), url+' missing '+tag)
  }
  assert.ok(html.includes('rel="canonical" href="'+url+'"'),url+' canonical')
  assert.ok(!html.includes('content="noindex'),url+' noindex')
}
console.log('Maximum link depth from home:', Math.max(...depths.values()))
const broken = [...links].filter(href=>!pages.has(file(href)) && !existsSync('public'+href) && !existsSync(root+href+'.body'))
assert.deepEqual(broken,[])
for (const [page, csv, expected] of [
  ['blog/fundamentals/tokenizer-comparison','/research/tokenizers/counts.csv','664'],
  ['blog/comparisons/workload-cost-benchmarks','/research/workloads-2026-12.csv','1.296'],
  ['changes','/price-index.csv','Fixed mean'],
]) {
  const html = read(page+'.html')
  assert.ok(html.includes('"@type":"Dataset"') && html.includes(base+csv),page)
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'')
  assert.ok(visible.includes('<table') && visible.includes(expected) && visible.includes('href="'+csv+'"'),page)
}
for (const name of ['llms.txt', 'llms-full.txt']) {
  const text = read(name+'.body')
  assert.ok(text.startsWith('# TokenRate\n\n> ') && text.includes(catalog.checkedAt.slice(0,10)), name+' summary')
  assert.ok((text.match(/^\| \[.+\/models\/.+\$/gm) ?? []).length >= 5, name+' featured prices')
  assert.ok(!/undefined|NaN|\[object/.test(text), name+' unrendered value')
  const missing = Array.from(text.matchAll(/\]\(https:\/\/tokenrate\.dev(\/[^)?#]*)/g), ([,path]) => path)
    .filter(path => !pages.has(file(path)) && !existsSync('public'+path) && !existsSync(root+path+'.body'))
  assert.deepEqual(missing, [], name+' broken links')
  console.log(name, Math.round(text.length/1000)+' KB')
}
console.log(presets.size, 'unique preconfigured tool links')
const home = read('index.html')
const directory = read('models.html')
const usd = n => '$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:10})
for (const model of catalog.models) {
  const html = read('models/'+model.slug+'.html')
  assert.ok(graph.get('index').has('models/'+model.slug), model.slug+' missing homepage link')
  assert.ok(html.includes('id="calculator"'), model.slug+' missing calculator')
  assert.ok(!html.includes('<title></title>'), model.slug+' empty chart tooltip')
  for(const rate of [model.input,model.output]) {
    for (const page of [html,home,directory]) assert.ok(page.includes(usd(rate)),model.id+' '+rate)
  }
  assert.equal(urls.includes(base+'/models/'+model.slug),!model.variant)
}
console.log(urls.length,'canonical URLs,',pages.size,'HTML files,',links.size,'internal targets,',catalog.models.length,'listings')
