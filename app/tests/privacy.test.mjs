import test from 'node:test'
import assert from 'node:assert/strict'
import { privacyState } from '../src/lib/privacy.ts'

test('analytics follows region, choice and Global Privacy Control', () => {
  const off = { analytics: false, advertising: false }
  assert.deepEqual(privacyState(null, 'US', false), { analytics: true, advertising: true, ask: false })
  for (const country of ['DE', 'GB', 'CH', 'NO', 'XX', null]) assert.deepEqual(privacyState(null, country, false), { ...off, ask: true }, country)
  assert.deepEqual(privacyState('granted', 'DE', false), { analytics: true, advertising: false, ask: false })
  for (const country of ['US', 'DE']) assert.deepEqual(privacyState('denied', country, false), { ...off, ask: false })
  assert.deepEqual(privacyState(null, 'US', true), { ...off, ask: false })
  assert.deepEqual(privacyState('granted', 'US', true), { analytics: true, advertising: false, ask: false })
})
