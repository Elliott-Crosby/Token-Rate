// Only the MIT-licensed models.dev fields are cleared for bulk export.
const fields = ['provider_id', 'provider', 'model_id', 'model_name', 'channel', 'billing_mode', 'currency',
  'tokens_per_unit', 'input', 'output', 'cache_read', 'cache_write', 'tiered', 'status',
  'observed_at_utc', 'source_url', 'license_url']

function cell(value) {
  if (value == null) return ''
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) throw Error('Invalid price')
    return String(value)
  }
  const text = String(value)
  // Quoting alone does not prevent Excel from interpreting formulas.
  const safe = /^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function pricingCsv(routes) {
  const ids = new Set()
  const rows = routes.filter(r => r.channel === 'Direct' && r.source === 'https://models.dev/api.json')
    .sort((a,b) => a.route.localeCompare(b.route) || a.modelId.localeCompare(b.modelId))
    .map(r => {
      const key = JSON.stringify([r.route, r.modelId, r.billing])
      if (ids.has(key) || !r.provider || !r.modelId || !r.route || !r.name || !r.billing ||
        ![r.input,r.output].every(n => Number.isFinite(n) && n > 0) ||
        new Date(r.checkedAt).toISOString() !== r.checkedAt) throw Error('Invalid CSV record ' + key)
      ids.add(key)
      return [r.route, r.provider, r.modelId, r.name, r.channel, r.billing, 'USD', 1000000,
        r.input, r.output, r.read, r.write, r.tiered, r.status, r.checkedAt, r.source,
        'https://tokenrate.dev/models-dev-license.txt'].map(cell).join(',')
    })
  return '\ufeff' + [fields.join(','), ...rows].join('\r\n') + '\r\n'
}
