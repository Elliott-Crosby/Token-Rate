import JsonLd from './JsonLd'
import { SITE_URL } from '@/lib/seo'

export default function Dataset({ path, name, description, csv, date }: {
  path: string; name: string; description: string; csv: string; date: string
}) {
  return <JsonLd data={{
    '@context': 'https://schema.org', '@type': 'Dataset', name, description,
    url: SITE_URL + path, dateModified: date,
    creator: { '@type': 'Organization', name: 'TokenRate', url: SITE_URL },
    distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: SITE_URL + csv },
  }} />
}
