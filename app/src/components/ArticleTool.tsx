import direct from '../../content/direct-prices.json'
import { checkedAt, source } from '@/lib/catalog.json'
import { getModelBySlug } from '@/lib/models'
import { workloadQuote } from '@/lib/comparisons'
import { embeds, type ArticleQuote } from '@/lib/article-tools'
import ArticleCalculator from './ArticleCalculator'

export default function ArticleTool({ slug, index }: { slug: string; index: number }) {
  const config = embeds[slug]
  if (!config || config[2] !== index) return null
  const [tool, workload] = config
  if (tool === 'words') return <ArticleCalculator tool={tool} workload={workload} quotes={[]} initial="" />
  const quotes: ArticleQuote[] = []
  for (const card of direct) {
    const model = getModelBySlug(card.slug)
    if (!model) continue
    if (tool !== 'usd' && tool !== 'monthly' && tool !== 'cache') {
      quotes.push({ ...card, name: model.name, context: model.context, maxOutput: model.maxOutput, channel: 'Direct' })
    }
    if (['usd','monthly','cache','migration'].includes(tool)) {
      quotes.push({ ...workloadQuote(model), read: model.read, write: model.write, channel: 'OpenRouter', source, checkedAt })
    }
  }
  const selected = tool === 'context' ? (slug.startsWith('gpt') ? 'gpt-6-3-astra' : 'claude-haiku-5-5')
    : tool === 'cache' ? 'claude-sonnet-5-6' : 'gpt-6-luna'
  return <ArticleCalculator tool={tool} workload={workload} quotes={quotes} initial={selected} />
}
