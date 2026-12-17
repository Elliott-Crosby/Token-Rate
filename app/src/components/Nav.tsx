'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from './ThemeProvider'

export default function Nav() {
  const pathname = usePathname()
  const { preference, setPreference } = useTheme()
  const models = /^\/(models|providers)(\/|$)/.test(pathname)
  const guides = /^\/(blog|compare)(\/|$)/.test(pathname)
  const tools = /^\/tools(\/|$)/.test(pathname)

  return (
    <header className="calculator-mast">
      <div className="calculator-width">
        <Link className="calculator-brand" href="/"><span>Token</span>Rate</Link>
        <nav aria-label="Main navigation">
          <Link href="/models" aria-current={models ? (pathname === '/models' ? 'page' : 'location') : undefined}>Models</Link>
          <Link href="/tools" aria-current={tools ? (pathname === '/tools' ? 'page' : 'location') : undefined}>Tools</Link>
          <Link href="/blog" aria-current={guides ? (pathname === '/blog' ? 'page' : 'location') : undefined}>Guides</Link>
          <select aria-label="Appearance" value={preference} onChange={event => setPreference(event.target.value as typeof preference)}>
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </nav>
      </div>
    </header>
  )
}
