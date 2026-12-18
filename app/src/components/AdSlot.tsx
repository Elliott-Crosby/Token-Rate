'use client'

import Script from 'next/script'
import { useEffect, useRef } from 'react'
import { useConsent } from './OptionalServices'

const network = process.env.NEXT_PUBLIC_APPROVED_AD_NETWORK
const carbon = process.env.NEXT_PUBLIC_CARBON_SERVE
const client = 'ca-pub-8739160864788471'

export default function AdSlot({ slot }: { slot?: string }) {
  const consent = useConsent('advertising')
  const container = useRef<HTMLElement>(null)
  const pushed = useRef(false)
  const google = network === 'adsense' && !!slot && /^\d+$/.test(slot)
  const useCarbon = network === 'carbon' && !!carbon && /^[a-zA-Z0-9]+$/.test(carbon)

  useEffect(() => {
    if (!consent || !container.current) return
    if (google && !pushed.current) {
      const w = window as Window & { adsbygoogle?: unknown[] }
      w.adsbygoogle ??= []
      w.adsbygoogle.push({})
      pushed.current = true
    }
    if (useCarbon) {
      const script = document.createElement('script')
      script.id = '_carbonads_js'
      script.async = true
      script.src = `https://cdn.carbonads.com/carbon.js?serve=${carbon}&placement=tokenratedev`
      container.current.append(script)
      return () => script.remove()
    }
  }, [consent, google, useCarbon])

  if (!consent || !(google || useCarbon)) return null
  return <aside ref={container} aria-label="Advertisement" className="site-meta">
    Advertisement
    {google && <>
      <Script src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`} crossOrigin="anonymous" />
      <ins className="adsbygoogle block" data-ad-client={client} data-ad-slot={slot} data-ad-format="horizontal" data-full-width-responsive="true" />
    </>}
  </aside>
}
