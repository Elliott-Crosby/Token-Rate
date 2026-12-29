import { formatMoney } from '@/lib/conversions'
import { studyRows, tokenCsv, wordCsv, workloadCsv } from '@/lib/research'
import type { BlogPost } from '@/lib/blog-types'
import { articlePath } from '@/lib/blog'
import { getModelBySlug } from '@/lib/models'
import schedules from '../../content/scheduled-prices.json'
import direct from '../../content/direct-prices.json'
import Dataset from './Dataset'
import DataBars from './DataBars'

function Table({ headers, data, caption }: { headers: string[]; data: string[][]; caption: string }) {
  return <><p className="site-meta">{caption}<span className="sm:hidden"> · Scroll for all columns →</span></p>
    <div className="site-data-scroll my-3" tabIndex={0} role="region" aria-label={caption}>
    <table className="site-data" style={{minWidth:headers.length * 6 + 'rem'}}>
      <caption className="sr-only">{caption}</caption>
      <thead><tr>{headers.map((h,i) => <th key={h} scope="col" className={i ? 'text-right' : ''}>{h}</th>)}</tr></thead>
      <tbody>{data.map(([label,...cells]) => <tr key={label}>
        <th scope="row" className="text-left">{label}</th>
        {cells.map((v,i) => <td key={i} className="text-right">{v}</td>)}
      </tr>)}</tbody>
    </table>
  </div></>
}

function WordCounts() {
  const books = Map.groupBy(studyRows(wordCsv), row => row[0])
  return <>
    <DataBars category="Text" unit="Tokens per 1,000 words" source="TokenRate · median of ten passages · o200k_base (GPT-4o)"
      rows={[...books].map(([kind, rows]) => {
        const n = rows.map(r => Number(r[6])).sort((a, b) => a - b)
        return [kind, (n[Math.floor((n.length - 1) / 2)] + n[Math.floor(n.length / 2)]) / 2]
      })} />
    <div className="flex flex-wrap gap-x-4 text-sm">
      <a href={wordCsv} download>Download all 60 counts (CSV)</a>
      <a href="/research/words/measure.mjs" download>Script · Node 22</a>
    </div>
  </>
}

function DirectTable({ gpt }: { gpt: boolean }) {
  const cards = direct.filter(c => c.slug.startsWith(gpt ? 'gpt' : 'claude'))
  return <>
    <Table caption={'Direct API · USD / million tokens · ' + cards[0].writeMinutes + '-minute writes · ' + cards[0].checkedAt.slice(0,10)}
      headers={['Model / input band','Input','Output','Read','Write','Batch in / out']}
      data={cards.flatMap(c => [c,...c.bands].map(b => [
        (getModelBySlug(c.slug)?.name ?? c.slug) + ('threshold' in b ? ' > ' + b.threshold.toLocaleString('en-US') :
          c.bands.length ? ' ≤ ' + c.bands[0].threshold.toLocaleString('en-US') : ''),
        '$'+b.input,'$'+b.output,'$'+b.read,'$'+b.write,'$'+b.batch.input+' / $'+b.batch.output,
      ]))} />
    <p className="site-meta"><a href={cards[0].source}>Direct price sheet</a> · The full prompt determines the band, including cached tokens. Batch columns exclude caching. Count billed reasoning once in output.</p>
  </>
}

export default function ResearchData({ post, index }: { post: BlogPost; index: number }) {
  const {slug} = post
  if (slug === 'gemini-3-8-flash-price-change' && index === 0) {
    const schedule = schedules[0]
    return <Table caption="Google direct · USD per million tokens · storage per hour · checked Dec 24"
      headers={['From (study window)','Input','Output','Read','Storage']}
      data={schedule.rates.map(p => [p.from,'$'+p.input,'$'+p.output,'$'+p.read,'$'+p.storage])} />
  }
  if (slug === 'how-many-tokens-in-1000-words' && index === 1) return <WordCounts />
  if (index === 1 && ['openai-api-pricing-guide-2026','claude-api-pricing-guide-2026'].includes(slug))
    return <DirectTable gpt={slug.startsWith('openai')} />
  if (slug.startsWith('ai-price-report-') && index === 0)
    return <a href="/price-index.csv" download>Download the daily index CSV →</a>
  const tokens = slug === 'tokenizer-comparison'
  if (!tokens && slug !== 'workload-cost-benchmarks') return null
  const csv = tokens ? tokenCsv : workloadCsv
  if (index > (tokens ? 2 : 1)) return null
  const data = studyRows(csv)
  const names = tokens ? ['GPT-4o mini','Qwen3-32B','DeepSeek V3.2'] : ['Flash 1214','Llama 3.1 8B','Haiku 5.5']
  const byModel = names.map((_,i) => data.filter((_,j) => j%3 === i))
  const totals = byModel.map(group => group.reduce((a,r) => a+Number(r[4]),0))
  if (tokens && index === 2) return <Table caption="Measured tokens and modeled USD per million sets" headers={['Tokenizer','Tokens','vs GPT','USD']}
    data={names.map((name,i) => [name,String(totals[i]),(totals[i]/totals[0]).toFixed(3)+'×',
      '$'+(totals[i]*Number(byModel[i][0][8])).toFixed(2)])} />
  if (index === 1 && tokens) return <DataBars category="Sample" unit="GPT-4o mini tokens" source="TokenRate · o200k_base"
    rows={byModel[0].filter(r => ['JSON compact','JSON indented','API docs'].includes(r[0])).map(r => [r[0],Number(r[4])])} />
  if (index === 1) return <DataBars category="Output tokens" unit="Flash USD / 10,000 calls" source="December 24 · 6,000 input · Llama costs $1.44, $1.68 and $2.16 respectively"
    rows={[[ '600',1.44 ],[ '1,200',2.16 ],[ '2,400',3.6 ]]} />
  if (index !== 0) return null
  return <>
    <Dataset path={articlePath(post)} name={post.title} description={post.description} csv={csv} date={post.publishedAt} />
    <Table headers={tokens ? ['Sample',...names] : ['Task','In / out',...names]}
      caption={tokens ? 'Raw tokens · no chat framing' : 'OpenRouter · modeled USD · input / output per call'}
      data={tokens ? [...byModel[0].map((r,i) => [r[0],...byModel.map(g => g[i][4])]),['Total',...totals.map(String)]]
        : byModel[0].map((r,i) => [r[1] === 'json' ? 'JSON' : r[1][0].toUpperCase() + r[1].slice(1),Number(r[4]).toLocaleString('en-US')+' / '+r[5],...byModel.map(g => formatMoney(Number(g[i][7])))])} />
    <div className="flex flex-wrap gap-x-4 text-sm">
      <a href={csv} download>Download CSV</a>
      {tokens ? <><a href="/research/tokenizers/samples.json" download>Samples JSON</a><a href="/research/tokenizers/measure.py" download>Python script</a></>
        : <a href="/research/benchmark.mjs" download>Evaluation runner · Node 22</a>}
    </div>
  </>
}
