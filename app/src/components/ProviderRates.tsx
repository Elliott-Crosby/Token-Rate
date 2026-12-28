import routes from '../../content/routes.json'
import { pricePerMillion as usd } from '@/app/models/ModelTable'
import type { ModelData } from '@/lib/models'

export default function ProviderRates({ model }: { model: ModelData }) {
  const rows = routes.filter(r => r.id === model.id)
  const direct = rows.some(r => r.channel === 'Direct' && r.source === 'https://models.dev/api.json')
  return <section className="site-section">
    <div className="site-heading"><h2>Provider pricing</h2>
      {direct && <a href="/pricing.csv" className="site-action text-sm" download>Community rates CSV ↓</a>}
    </div>
    {rows.length ? <>
      <div className="site-data-scroll">
        <table className="site-data rate-table">
          <thead><tr><th>Source</th><th>Billing</th><th className="text-right site-in">Input / 1M</th><th className="text-right site-out">Output / 1M</th><th className="text-right">Read / 1M</th><th className="text-right">Write / 1M</th></tr></thead>
          <tbody>{rows.map((r,i) => <tr key={r.route + i}>
            <th scope="row" className="text-left"><a className="site-action" href={r.source}>{r.provider} {r.channel === 'Direct' ? 'direct' : 'via OpenRouter'}</a>
              <small className="block font-normal">{r.source.includes('aistudio.google.com') ? 'Google price sheet' : r.route} · <time dateTime={r.checkedAt} title={r.checkedAt}>{r.checkedAt.slice(0,10)}</time></small></th>
            <td className="rate-billing">{r.billing}{r.quantization && ' · ' + r.quantization}{r.tiered && ' · tiered'}{r.status && ' · ' + r.status}
              {r.request && ` + $${r.request}/request`}</td>
            <td className="site-in text-right"><span className="site-mobile-label">Input / 1M</span>{usd.format(r.input)}</td><td className="site-out text-right"><span className="site-mobile-label">Output / 1M</span>{usd.format(r.output)}</td>
            <td className="text-right"><span className="site-mobile-label">Read / 1M</span>{r.read == null ? '—' : usd.format(r.read)}</td><td className="text-right"><span className="site-mobile-label">Write / 1M</span>{r.write == null ? '—' : usd.format(r.write)}{r.write1h != null && ` (1h ${usd.format(r.write1h)})`}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="site-meta">Base text rates in USD. Dashes mean unreported cache rates. Route, context length, storage and tools can affect the bill.
        {direct && <> Direct estimates and CSV from <a className="site-action" href="https://models.dev">Models.dev</a> (<a href="/models-dev-license.txt">MIT</a>), a community catalog. Check the provider’s price sheet before budgeting.</>}</p>
    </> : <p className="site-meta">No separate provider quotes for this listing.</p>}
  </section>
}
