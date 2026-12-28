// Daily UTC samples. Keep the source, exact listing and underlying revision distinct.
export function observe(history, catalog, corrections = []) {
  const { checkedAt, source, models } = catalog
  const day = checkedAt.slice(0, 10)
  const prev = history.samples.at(-1)
  if (prev?.at.slice(0, 10) === day) return history
  if (prev && checkedAt < prev.at) throw Error('Out-of-order observation')
  const values = Object.fromEntries(models.map(m => [m.id, [m.input, m.output, m.canonical]]))
  const cache = Object.fromEntries(models.map(m => [m.id, [m.read ?? null, m.write ?? null, m.write1h ?? null]]))
  const events = []
  if (prev) {
    const before = history.samples.at(-2)
    const ids = new Set([...Object.keys(values), ...Object.keys(prev.values), ...Object.keys(before?.values ?? {})])
    for (const id of ids) {
      const next = values[id]
      const old = prev.values[id]
      const earlier = before?.values[id]
      const reason = corrections.find(c => c.day === day && c.id === id)?.reason
      let kind
      if (reason) kind = 'Correction'
      else if (source !== prev.source) kind = 'Source change'
      else if (!next && !old && earlier) kind = 'Removed'
      else if (!next) continue // Require two consecutive successful observations of absence.
      else if (!old && !earlier) kind = 'Listed'
      else if ((old ?? earlier)[2] !== next[2]) kind = 'Revision'
      else if ((old ?? earlier)[0] !== next[0] || (old ?? earlier)[1] !== next[1]) kind = 'Rate change'
      else if (prev.cache?.[id] && prev.cache[id].some((n,i) => n !== cache[id][i])) kind = 'Cache change'
      if (kind) events.push({ at: checkedAt, id, kind, from: old ?? earlier ?? null, to: next ?? null, ...(kind === "Cache change" && { oldCache: prev.cache[id], newCache: cache[id] }), reason })
    }
  }
  return { samples: [...history.samples, { at: checkedAt, source, values, cache }], events: [...events, ...history.events] }
}
