import workloads from './workloads.json' with { type: 'json' }
import { parseTokenCount, tokenCost } from './token-cost.mjs'

export function readScenario(search) {
  const params = new URLSearchParams(search)
  const key = params.get('workload')
  const preset = Object.hasOwn(workloads, key) ? workloads[key] : null
  const count = name => params.has(name) ? parseTokenCount(params.get(name)) : preset?.[name]
  const input = count('input'), output = count('output')
  const requests = params.has('requests') ? count('requests') : preset?.requests ?? 10000
  if (input == null || output == null || !requests || requests > 1e9 || input + output > 1e12) return null
  const models = (params.get('models') ?? '').split(',').filter(s => /^[a-z0-9-]+$/.test(s)).slice(0,12)
  return { input, output, requests, models }
}

export function rateFor(model, input) {
  return model.bands?.findLast(b => input > b.threshold) ?? model
}

export function requestCost(model, input, output, batch = false) {
  if (!model || ![input,output].every(n => Number.isSafeInteger(n) && n >= 0)
      || (model.context != null && input + output > model.context)
      || (model.maxOutput != null && output > model.maxOutput)) return null
  const rate = rateFor(model, input)
  const pair = batch ? rate.batch : rate
  if (!pair || ![pair.input,pair.output].every(n => Number.isFinite(n) && n >= 0)) return null
  return tokenCost(input, output, pair.input, pair.output)
}

export function escalationCost(first, fallback, fraction) {
  if (![first,fallback,fraction].every(n => Number.isFinite(n) && n >= 0) || fraction > 1) return null
  return first + fraction * fallback
}

export function costPerSuccess(attempt, retryShare, successShare) {
  if (!(attempt >= 0 && Number.isFinite(attempt)) || !(successShare > 0 && successShare <= 1)
      || !(retryShare >= 0 && retryShare <= 1)) return null
  return attempt * (1 + retryShare) / successShare
}
