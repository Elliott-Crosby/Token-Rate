// GitHub bills Copilot tokens in AI credits. 1 AI credit = $0.01 USD.
export const USD_PER_CREDIT = 0.01

/** Rates for one request. Long-context rates apply to the whole request. */
export function copilotRate(model, promptTokens) {
  return model.long && promptTokens > model.long.threshold ? model.long : model
}

/**
 * Cost of one request. The four counts are separate buckets, as in a usage report.
 * Returns null when a count is invalid.
 */
export function copilotCost(model, { input, cached = 0, written = 0, output }) {
  const counts = [input, cached, written, output]
  if (!model || !counts.every(n => Number.isSafeInteger(n) && n >= 0)) return null
  const rate = copilotRate(model, input + cached + written)
  // Models without a listed cache write price bill those tokens as ordinary input.
  const usd = (input * rate.input + cached * rate.cached + written * (rate.write ?? rate.input) + output * rate.output) / 1e6
  return { usd, credits: usd / USD_PER_CREDIT, long: rate !== model }
}
