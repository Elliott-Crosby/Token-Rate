import type { ReactNode } from 'react'
import ArticleTool from './ArticleTool'
import ResearchData from './ResearchData'
import DataBars from './DataBars'
import { isLiveBlock, liveBlock } from '@/lib/live-blocks'
import { MODELS_UPDATED_AT } from '@/lib/models'
import Link from 'next/link'
import type { BlogPost, ComparisonTable } from '@/lib/blog-types'

export const articleDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })

function renderLinks(text: string) {
  const segments: ReactNode[] = []
  let offset = 0
  for (const match of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    if (!/^\/(?!\/)[a-z0-9/-]+(?:\?[a-z0-9=&,._%-]+)?$|^https:\/\//i.test(match[2])) continue
    segments.push(text.slice(offset, match.index))
    segments.push(<Link key={match.index} href={match[2]}>{match[1]}</Link>)
    offset = match.index + match[0].length
  }
  return [...segments, text.slice(offset)]
}

export function ArticleTable({ table, label, highlightFirstRow = false }: {
  table: ComparisonTable
  label?: string
  highlightFirstRow?: boolean
}) {
  return (
    <>{(table.caption || table.columns.length > 3) && <div className="site-meta pb-2">{table.caption}{table.columns.length > 3 && <span className="sm:hidden">{table.caption && ' · '}Scroll for all columns →</span>}</div>}
    <div className={label ? "site-data-scroll my-3" : "site-data-scroll"} tabIndex={0} role="region" aria-label={label ?? table.caption}>
      <table className={table.columns.length > 3 ? 'site-data article-table' : 'site-data'} style={label || table.columns.length > 4 ? { minWidth: Math.max(24, table.columns.length * 6) + "rem" } : undefined}>
        {table.caption && <caption className="sr-only">{table.caption}</caption>}
        <thead>
          <tr>{table.columns.map((column, index) => <th key={index} scope="col" className={index ? 'text-right' : undefined}>{column}</th>)}</tr>
        </thead>
        <tbody>{table.rows.map((row, rowIndex) => (
          <tr key={rowIndex} className={highlightFirstRow && rowIndex === 0 ? 'font-semibold' : undefined}>
            {row.map((cell, columnIndex) => columnIndex === 0
              ? <th scope="row" key={columnIndex} className="text-left">{cell}</th>
              : <td key={columnIndex} className="text-right">{cell}</td>)}
          </tr>
        ))}</tbody>
      </table>
    </div></>
  )
}

function LiveBlock({ text, heading }: { text: string; heading: string }) {
  const data = liveBlock(text)
  if (!data) return null
  if (data.kind === 'bars') return <DataBars category="Model" unit={data.unit} rows={data.rows} source="OpenRouter base rates" />
  return <div>
    <ArticleTable label={heading} table={data} />
    <p className="site-meta pb-2">Live OpenRouter rates in USD. Checked <time dateTime={MODELS_UPDATED_AT}>{MODELS_UPDATED_AT}</time>.</p>
  </div>
}

function renderBlock(block: string, heading: string, index: number) {
  if (isLiveBlock(block)) return <LiveBlock key={index} text={block} heading={heading} />
  const lines = block.split('\n')
  if (lines.length >= 3 && lines.every(line => line.startsWith('|') && line.endsWith('|'))) {
    const [columns, separator, ...rows] = lines.map(line => line.slice(1, -1).split('|').map(cell => cell.trim()))
    if (separator.every(cell => /^:?-{3,}:?$/.test(cell)) && rows.every(row => row.length === columns.length)) {
      return <ArticleTable key={index} label={heading} table={{ columns, rows }} />
    }
  }
  if (lines.length > 1 && lines.every(line => /^\d+\. /.test(line))) {
    return <ol className="list-decimal space-y-1 pl-5" key={index}>{lines.map((line, i) => (
      <li key={i}>{renderLinks(line.replace(/^\d+\. /, ''))}</li>
    ))}</ol>
  }
  return <p className="whitespace-pre-line" key={index}>{renderLinks(block)}</p>
}

export default function ArticleBody({ post }: { post: BlogPost }) {
  return (
    <>
      <article className="site-stack site-prose min-w-0">
        {post.sections.map((section, i) => (
          <section className="site-section min-w-0" key={section.heading}>
            <h2>{section.heading}</h2>
            {section.body.split(/\n\n+/).map((block, index) => renderBlock(block, section.heading, index))}
            <ArticleTool slug={post.slug} index={i} />
            <ResearchData post={post} index={i} />
          </section>
        ))}
      </article>
      {post.sources?.length ? (
        <section className="site-section site-prose">
          <h2>Sources</h2>
          <ul className="list-disc space-y-1 pl-5">{post.sources.map(source => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
              {source.note && <> · {source.note}</>}
            </li>
          ))}</ul>
          {post.pricingAsOf && <p className="site-meta">
            Pricing snapshot from <time dateTime={post.pricingAsOf}>{articleDate.format(new Date(post.pricingAsOf))}</time>.
            {' Costs are modeled. No model performance was measured.'}
          </p>}
        </section>
      ) : null}
    </>
  )
}
