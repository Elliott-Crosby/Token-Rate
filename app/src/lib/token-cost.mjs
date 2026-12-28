// Pure calculation shared by the calculator and its arithmetic checks.
export function parseTokenCount(value) {
  const text = String(value).trim()
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text)) return null
  const count = Number(text.replaceAll(',', ''))
  return Number.isSafeInteger(count) && count >= 0 ? count : null
}

export function tokenCost(inputTokens, outputTokens, inputRate, outputRate) {
  return (inputTokens * inputRate + outputTokens * outputRate) / 1_000_000
}

// Fraction of requests that must hit for prefix spend to equal ordinary input.
// Only use when a miss is quoted as a full write and a hit is cheaper.
export function cacheBreakEven(input, read, write) {
  if (![input, read, write].every(n => Number.isFinite(n) && n >= 0)
      || read >= input || write < input) return null
  return (write - input) / (write - read)
}

// Rates are total USD per million tokens, including the base cost on a write.
export function cachedCost(input, output, reusable, hit, inputRate, outputRate, read, write) {
  if (![input, output, reusable].every(n => Number.isSafeInteger(n) && n >= 0) || reusable > input ||
      !Number.isFinite(hit) || hit < 0 || hit > 1) return null
  const valid = n => Number.isFinite(n) && n >= 0
  if (![inputRate, outputRate].every(valid) || (reusable && hit && !valid(read)) ||
      (reusable && hit < 1 && !valid(write))) return null
  return tokenCost(input - reusable, output, inputRate, outputRate) +
    reusable * (hit * (read ?? 0) + (1 - hit) * (write ?? 0)) / 1e6
}

// Avoid losing a whole token to floating-point division at an exact boundary.
export function affordableTokens(budget, perToken) {
  if (!(perToken > 0)) return 0
  const n = budget / perToken
  return Math.floor(n + Number.EPSILON * n)
}
