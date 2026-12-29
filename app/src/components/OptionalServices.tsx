'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import dynamic from 'next/dynamic'
import { PRIVACY_KEY, PRIVACY_OPEN, privacyState, type Choice } from '@/lib/privacy'
const PostHogInit = dynamic(() => import('./PostHogInit'), { ssr: false })

declare global {
  interface Window {
    tokenRateConsent?: { analytics?: boolean; advertising?: boolean }
  }
}

const subscribe = (notify: () => void) => {
  window.addEventListener('tokenrate-consent', notify)
  return () => window.removeEventListener('tokenrate-consent', notify)
}
export function useConsent(purpose: 'analytics' | 'advertising') {
  return useSyncExternalStore(subscribe, () => window.tokenRateConsent?.[purpose] === true, () => false)
}

function storedChoice(): Choice {
  try {
    const value = localStorage.getItem(PRIVACY_KEY)
    return value === 'granted' || value === 'denied' ? value : null
  } catch { return null }
}

// Cloudflare answers this path itself, so no visitor data leaves the site's own host.
async function visitorCountry() {
  try {
    const response = await fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout(4000) })
    return response.ok ? (await response.text()).match(/^loc=([A-Z]{2})$/m)?.[1] ?? null : null
  } catch { return null }
}

export default function OptionalServices() {
  const allowed = useConsent('analytics')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let active = true
    visitorCountry().then(country => {
      if (!active) return
      const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
      const { ask, ...consent } = privacyState(storedChoice(), country, gpc)
      window.tokenRateConsent = consent
      window.dispatchEvent(new Event('tokenrate-consent'))
      if (ask) setOpen(true)
    })
    const show = () => setOpen(true)
    window.addEventListener(PRIVACY_OPEN, show)
    return () => { active = false; window.removeEventListener(PRIVACY_OPEN, show) }
  }, [])

  function choose(choice: 'granted' | 'denied') {
    try { localStorage.setItem(PRIVACY_KEY, choice) } catch { /* The choice lasts for this page only. */ }
    setOpen(false)
    if (choice === 'granted') {
      window.tokenRateConsent = { ...window.tokenRateConsent, analytics: true }
      window.dispatchEvent(new Event('tokenrate-consent'))
    } else if (window.tokenRateConsent?.analytics || window.tokenRateConsent?.advertising) {
      // Removing a script tag cannot unload code that already ran.
      window.location.reload()
    }
  }

  return <>
    {open && <section className="privacy-bar" aria-label="Privacy choices">
      <p>TokenRate uses analytics cookies to see which tools get used. Pasted text is never sent. <Link className="site-action" href="/privacy">Privacy</Link></p>
      <div className="site-chips">
        <button type="button" onClick={() => choose('denied')}>Decline</button>
        <button type="button" onClick={() => choose('granted')}>Accept</button>
      </div>
    </section>}
    {allowed && <>
      <PostHogInit />
      <Script src="https://www.googletagmanager.com/gtag/js?id=G-ZNFQWB6MV1" />
      <Script id="ga-init">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-ZNFQWB6MV1');`}</Script>
    </>}
  </>
}
