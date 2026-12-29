// One place decides whether optional analytics and ads may load.
// Opt-in regions must accept first. Elsewhere they load until the visitor opts out.
export const PRIVACY_KEY = 'tokenrate-privacy'
export const PRIVACY_OPEN = 'tokenrate-privacy-open'

// EEA, UK and Switzerland.
const OPT_IN = new Set(['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL',
  'PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'])

export type Choice = 'granted' | 'denied' | null

/** `country` is null when it could not be determined, which is treated as opt-in. */
export function privacyState(choice: Choice, country: string | null, globalPrivacyControl: boolean) {
  // Cloudflare reports XX when it cannot place an address.
  const optIn = !country || country === 'XX' || OPT_IN.has(country)
  const analytics = choice === 'granted' || (choice === null && !optIn && !globalPrivacyControl)
  return {
    analytics,
    // Google requires its certified consent platform for ads in opt-in regions, so none load there.
    advertising: analytics && !optIn && !globalPrivacyControl,
    ask: choice === null && optIn && !globalPrivacyControl,
  }
}
