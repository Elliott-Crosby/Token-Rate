export default function DataBars({ category, unit, rows, source }: {
  category: string; unit: string; rows: [string, number][]; source: string
}) {
  const max = Math.max(...rows.map(([,v]) => v))
  if (!rows.length || !Number.isFinite(max) || max <= 0) return null
  return <figure className="my-3 text-sm tabular-nums">
    <figcaption className="flex justify-between gap-2 mb-1 font-semibold"><span>{category}</span><span>{unit}</span></figcaption>
    <dl>{rows.map(([label,value]) => <div key={label} className="grid grid-cols-[minmax(4rem,30%)_1fr] gap-2 items-center">
      <dt>{label}</dt>
      <dd className="grid grid-cols-[1fr_5rem] items-center gap-1 text-right">
        <span className="border-l border-[var(--site-rule)] py-2" aria-hidden>
          <span className="block h-1.5 bg-[var(--site-green)]" style={{ width: value / max * 100 + '%' }} />
        </span>
        {Number(value.toPrecision(6)).toLocaleString('en-US', { maximumFractionDigits: 9 })}
      </dd>
    </div>)}</dl>
    <p className="site-meta">{source} · Bars start at zero.</p>
  </figure>
}
