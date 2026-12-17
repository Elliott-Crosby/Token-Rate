import type { ReactNode } from 'react'

interface SitePageProps {
  title: string
  children: ReactNode
  intro?: ReactNode
  action?: ReactNode
  meta?: ReactNode
  narrow?: boolean
}

export default function SitePage({ title, children, intro, action, meta, narrow }: SitePageProps) {
  return (
    <div className={narrow ? 'site-page site-page-narrow' : 'site-page'}>
      <header className="site-page-header">
        <div className="site-heading">
          <h1>{title}</h1>
          {action}
        </div>
        {intro && <p className="site-intro">{intro}</p>}
        {meta}
      </header>
      {children}
    </div>
  )
}
