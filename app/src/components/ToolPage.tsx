import type { ReactNode } from 'react'
import Link from 'next/link'
import { SITE_URL } from '@/lib/seo'
import { TOOLS, type ToolPath } from '@/lib/tools'
import JsonLd, { breadcrumbSchema, howToSchema, webAppSchema } from './JsonLd'
import SitePage from './SitePage'
import AdSlot from './AdSlot'

interface ToolPageProps {
  title: string
  path: ToolPath
  instructions?: Parameters<typeof howToSchema>[0]
  children: ReactNode
  intro?: string
  narrow?: boolean
}

export default function ToolPage({ title, path, instructions, children, intro, narrow }: ToolPageProps) {
  return (
    <>
      <JsonLd data={webAppSchema(SITE_URL + path, title, intro)} />
      {instructions && <JsonLd data={howToSchema(instructions)} />}
      <JsonLd data={breadcrumbSchema([
        { name: 'TokenRate', url: SITE_URL },
        { name: 'Tools', url: SITE_URL + '/tools' },
        { name: title, url: SITE_URL + path },
      ])} />
      <SitePage title={title} intro={intro} narrow={narrow} action={<Link className="site-action" href="/tools">All tools →</Link>}>
        <div className="site-stack site-tool">
          <nav className="site-chips tool-nav" aria-label="Tools">
            {TOOLS.map(tool => (
              <Link key={tool.href} href={tool.href} aria-current={tool.href === path ? 'page' : undefined}>
                {tool.label}
              </Link>
            ))}
          </nav>
          {children}
          <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL} />
        </div>
      </SitePage>
    </>
  )
}
