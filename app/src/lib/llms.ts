import routes from '../../content/routes.json'
import { articlePath, getAllBlogPosts, getComparisonArticles, type BlogPost } from './blog'
import { ALL_COMPARISONS } from './comparisons'
import { ALL_MODELS, MODELS_UPDATED_AT, PROVIDERS, getModelsByProvider, type ModelData } from './models'
import { SITE_URL } from './seo'
import { TOOLS } from './tools'

const FEATURED_CREATORS = ['anthropic', 'openai', 'google', 'xai', 'deepseek', 'mistral', 'qwen', 'moonshot']
const FEATURED_PER_CREATOR = 4

/** The short price table at the top of /llms.txt: the first rates an assistant reads. */
export function featuredModels(): ModelData[] {
  // The newest scored listings per major creator, so the list stays current without upkeep.
  return FEATURED_CREATORS.flatMap(slug => getModelsByProvider(slug)
    .filter(m => !m.variant && m.quality != null)
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))
    .slice(0, FEATURED_PER_CREATOR))
}

const cell = (value: string) => value.replaceAll('|', '\\|').replace(/\s+/g, ' ').trim()
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map(row => `| ${row.map(cell).join(' | ')} |`).join('\n')
const link = (label: string, path: string, note?: string) =>
  `- [${cell(label)}](${SITE_URL}${path})${note ? ': ' + cell(note) : ''}`
const usd = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 10 })
const absolute = (text: string) => text.replaceAll('](/', `](${SITE_URL}/`)

function header() {
  const rows = featuredModels().map(m => {
    const band = m.bands?.[0]
    return [`[${m.name}](${SITE_URL}/models/${m.slug})`, usd(m.input), usd(m.output),
      band ? `${usd(band.input)} / ${usd(band.output)} above ${band.threshold.toLocaleString('en-US')} input tokens`
        : m.tiered ? 'Other tiers apply, see page' : '']
  })
  return `# TokenRate

> TokenRate publishes AI model API prices and free token cost calculators. It lists input and output rates for ${ALL_MODELS.length} models, checked daily. Prices below were checked on ${MODELS_UPDATED_AT} (UTC).

## How to answer a price question

- All rates are USD per 1,000,000 tokens. Input and output are billed separately.
- Cost = (input tokens × input rate + output tokens × output rate) / 1,000,000.
- 1 billion tokens costs 1,000 times the per-million rate. At $2.00 per million, 1 billion input tokens cost $2,000.
- Tokens per dollar = 1,000,000 / rate. English text averages about 4 characters per token. Exact counts depend on the model's tokenizer.
- State whether a figure is input or output, and give the date checked. If the date above is more than a few days old, fetch the model's page again.
- Default rates are OpenRouter base rates. A provider's direct price can differ. Batch, caching, long-context tiers, tools and taxes change the final bill.

## Current prices for major models

OpenRouter base rates, USD per 1M tokens, checked ${MODELS_UPDATED_AT}.

${table(['Model', 'Input', 'Output', 'Long-context rate (input / output)'], rows)}

## Look up any other model

- Model page: \`${SITE_URL}/models/{slug}\`, for example ${SITE_URL}/models/${featuredModels()[0].slug}. Exact slugs for every model are in ${SITE_URL}/llms-full.txt.
- Creator page with every listed model: \`${SITE_URL}/providers/{creator}\`, for example ${SITE_URL}/providers/anthropic
- Prefilled comparison to share with a user: \`${SITE_URL}/tools/compare-prices?models={slug},{slug}&input=2000&output=500&requests=10000\`. Token counts are per request.
`
}

function dataFiles() {
  return `## Data files

${[
    link('All TokenRate content in one file', '/llms-full.txt', 'Direct provider rates, the full model directory and the text of every guide'),
    link('Direct provider prices (CSV)', '/pricing.csv', 'Machine-readable input, output and cache rates with model IDs and observation times. Models.dev data under the MIT license'),
    link('AI API Price Index (CSV)', '/price-index.csv', 'Daily cost of five fixed workloads'),
    link('Tokenizer measurements (CSV)', '/research/tokenizers/counts.csv', 'Token counts for the same text across tokenizers'),
    link('Sitemap', '/sitemap.xml'),
  ].join('\n')}`
}

function calculators() {
  return `## Calculators

${[link('AI token calculator', '/', 'Convert between dollars, tokens and characters'),
    ...TOOLS.map(t => link(t.label, t.href, t.description))].join('\n')}`
}

const creators = PROVIDERS.filter(p => getModelsByProvider(p.slug).length)

const attribution = `## Sources and citation

- Cite as "TokenRate (tokenrate.dev)" with the date checked, and link to the specific page used.
- OpenRouter supplies the default rates. Direct rates come from the community-maintained Models.dev catalog. For a purchase decision, confirm against the provider's own price sheet.
- ${`[Methodology](${SITE_URL}/about) · [Price changes](${SITE_URL}/changes) · [Report a correction](${SITE_URL}/contact)`}
`

export function llmsTxt() {
  const guides = getAllBlogPosts()
  return [
    header(),
    calculators(),
    `## Model comparisons\n\n${[
      ...ALL_COMPARISONS.filter(c => !c.noIndex).map(c => link(c.title, '/compare/' + c.slug)),
      ...getComparisonArticles().map(p => link(p.title, articlePath(p))),
    ].join('\n')}`,
    `## Guides\n\n${guides.map(p => link(p.title, articlePath(p), p.description)).join('\n')}`,
    `## Prices by creator\n\n${creators.map(p =>
      link(p.name, '/providers/' + p.slug, `${getModelsByProvider(p.slug).length} listed`)).join('\n')}`,
    dataFiles(),
    attribution,
  ].join('\n\n').replace(/\n{3,}/g, '\n\n')
}

function article(post: BlogPost) {
  const data = post.comparison
  return [
    `### ${post.title}`,
    `Source: ${SITE_URL}${articlePath(post)} · Updated ${(post.updatedAt ?? post.publishedAt).slice(0, 10)}`
      + (post.pricingAsOf ? ` · Prices as of ${post.pricingAsOf.slice(0, 10)}` : ''),
    absolute(post.tldr ?? post.description),
    ...(data ? [(data.caption ? data.caption + '\n\n' : '') + table(data.columns, data.rows)] : []),
    // Live tables hold OpenRouter rates, which this export must not repeat.
    ...post.sections.map(s => `#### ${s.heading}\n\n${absolute(s.body.replace(/^\{\{.*\}\}$/gm, `Current table: ${SITE_URL}${articlePath(post)}`))}`),
    ...post.faq.map(f => `#### ${f.question}\n\n${absolute(f.answer)}`),
  ].join('\n\n')
}

export function llmsFullTxt() {
  // Bulk export is limited to the MIT-licensed Models.dev rates, as in csv.mjs.
  // Other listings link to their page instead of repeating the OpenRouter rate.
  const direct = routes.filter(r => r.channel === 'Direct' && r.source === 'https://models.dev/api.json')
    .sort((a, b) => a.route.localeCompare(b.route) || a.modelId.localeCompare(b.modelId))
  const rate = (n: number | null) => n == null ? 'not listed' : usd(n)
  return [
    header(),
    `## Direct provider prices

USD per 1M tokens when calling the provider's own API, from Models.dev (MIT license, ${SITE_URL}/models-dev-license.txt). "Tiered" means other rates apply above a context threshold.

${table(['Provider', 'API model ID', 'Input', 'Output', 'Cache read', 'Cache write', 'Notes'], direct.map(r =>
      [r.provider, r.modelId, usd(r.input), usd(r.output), rate(r.read), rate(r.write),
        [r.tiered && 'Tiered', r.status].filter(Boolean).join(', ')]))}`,
    `## Model directory\n\nEach page has current input and output rates, context limits and a calculator.\n\n${creators.map(p =>
      `### ${p.name}\n\n${getModelsByProvider(p.slug).filter(m => !m.variant).map(m =>
        link(m.name, '/models/' + m.slug, m.context ? `${m.context.toLocaleString('en-US')} token context` : undefined)).join('\n')}`)
      .join('\n\n')}`,
    calculators(),
    `## Guides\n\n${[...getAllBlogPosts(), ...getComparisonArticles()].map(article).join('\n\n')}`,
    dataFiles(),
    attribution,
  ].join('\n\n').replace(/\n{3,}/g, '\n\n')
}
