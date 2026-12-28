import { readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs'
import { fetchData, normalize, source } from './_lib/catalog.mjs'
import { collectRoutes } from './_lib/providers.mjs'
import { observe } from './_lib/history.mjs'

const file = name => new URL('../' + name + '.json', import.meta.url)
const load = (name, fallback) => existsSync(file(name)) ? JSON.parse(readFileSync(file(name), 'utf8')) : fallback
const previous = load('src/lib/catalog')
const { data, checkedAt } = await fetchData(source)
const catalog = normalize(data.data, checkedAt, previous)
const history = observe(load('content/history', { samples: [], events: [] }), catalog, load('content/price-corrections'))
const routes = await collectRoutes(catalog.models, load('content/routes', []), checkedAt)

const changes = { 'content/history': history, 'content/routes': routes, 'src/lib/catalog': catalog }
for (const [name, value] of Object.entries(changes)) {
  const temp = new URL(file(name) + '.tmp')
  writeFileSync(temp, JSON.stringify(value, null, name === 'content/history' ? 0 : 2) + '\n')
  renameSync(temp, file(name))
}
console.log(checkedAt, catalog.models.length, 'OpenRouter listings')
