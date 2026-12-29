'use client'

import { PRIVACY_OPEN } from '@/lib/privacy'

export default function PrivacyChoices() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(PRIVACY_OPEN))}>Privacy choices</button>
}
