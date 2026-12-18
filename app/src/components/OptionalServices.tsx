'use client'

import { useEffect, useSyncExternalStore } from 'react'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/next'
import dynamic from 'next/dynamic'
const PostHogInit = dynamic(() => import('./PostHogInit'), { ssr: false })

declare global {
  interface Window {
    tokenRateConsent?: { analytics?: boolean; advertising?: boolean }
  }
}

// Bridge for the publisher's CMP. Never infer consent from a network flag.
const subscribe = (notify: () => void) => {
  window.addEventListener('tokenrate-consent', notify)
  return () => window.removeEventListener('tokenrate-consent', notify)
}
export function useConsent(purpose: 'analytics' | 'advertising') {
  return useSyncExternalStore(subscribe, () => window.tokenRateConsent?.[purpose] === true, () => false)
}

export default function OptionalServices() {
  const allowed = useConsent('analytics')
  useEffect(() => {
    // Unmounting a script tag cannot unload a previously executed SDK.
    const initial = { ...window.tokenRateConsent }
    const revoke = () => {
      if ((initial.analytics && !window.tokenRateConsent?.analytics) ||
          (initial.advertising && !window.tokenRateConsent?.advertising)) window.location.reload()
      else Object.assign(initial, window.tokenRateConsent)
    }
    window.addEventListener('tokenrate-consent', revoke)
    return () => window.removeEventListener('tokenrate-consent', revoke)
  }, [])
  if (!allowed) return null
  return <>
    <Analytics />
    <PostHogInit />
    <Script src="https://www.googletagmanager.com/gtag/js?id=G-ZNFQWB6MV1" />
    <Script id="ga-init">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-ZNFQWB6MV1');`}</Script>
  </>
}
