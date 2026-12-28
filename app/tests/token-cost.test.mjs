import test from 'node:test'
import assert from 'node:assert/strict'
import { cacheBreakEven, cachedCost, parseTokenCount, tokenCost } from '../src/lib/token-cost.mjs'

test('cache threshold agrees with costs and rejects ambiguous rates', () => {
  const threshold = cacheBreakEven(2, 0.5, 2.5)
  assert.equal(threshold, 0.25)
  const cost = hit => cachedCost(5000, 500, 4000, hit, 2, 10, 0.5, 2.5)
  const base = tokenCost(5000, 500, 2, 10)
  assert.equal(cost(threshold), base)
  assert.ok(cost(0.24) > base && cost(0.26) < base)
  assert.equal(cacheBreakEven(2, 0, 2), 0)
  for (const rates of [[2, null, 3], [2, 1, null], [2, 2, 3], [2, 1, 0.2], [2, -1, 3]]) {
    assert.equal(cacheBreakEven(...rates), null)
  }
})

test('token counts accept plain integers and properly grouped commas', () => {
  assert.equal(parseTokenCount('0'), 0)
  assert.equal(parseTokenCount('1,000,000'), 1_000_000)
  assert.equal(parseTokenCount(' 2500 '), 2500)
})

test('token counts reject ambiguous or unsafe input', () => {
  for (const value of ['', '1,00', '1 000', '1.5', '-1', '9007199254740992']) {
    assert.equal(parseTokenCount(value), null, value)
  }
})

test('input and output rates combine into a USD estimate', () => {
  assert.equal(tokenCost(2000, 500, 3, 15), 0.0135)
  assert.equal(tokenCost(0, 500, 3, 15), 0.0075)
})
