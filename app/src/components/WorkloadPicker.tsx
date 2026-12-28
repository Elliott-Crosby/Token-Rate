'use client'

import { useEffect, useEffectEvent } from 'react'
import workloads from '@/lib/workloads.json'
import { readScenario, type Scenario } from '@/lib/scenario.mjs'

type Selection = (w: Scenario) => void

export function useSharedScenario(apply: Selection) {
  const load = useEffectEvent(() => {
    const data = readScenario(window.location.search)
    if (data) apply(data)
  })
  useEffect(() => {
    load()
    window.addEventListener('popstate', load)
    return () => window.removeEventListener('popstate', load)
  }, [])
}

export default function WorkloadPicker({ apply, embedded = false }: { apply: Selection; embedded?: boolean }) {
  useSharedScenario(w => { if (!embedded) apply(w) })
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
    <select className="site-control" aria-label="Load workload" value="" onChange={e => {
      const preset = readScenario('workload=' + e.target.value)
      if (preset) apply(preset)
    }}>
      <option value="" disabled>Load workload…</option>
      {Object.entries(workloads).map(([id,w]) => <option key={id} value={id}>{w.label}</option>)}
    </select>
    <span className="text-xs text-[var(--site-muted)]">Presets assume uncached calls without retries.</span>
  </div>
}
