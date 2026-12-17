export const COST_PRESETS = [
  { id: 'all',    label: 'All' },
  { id: 'under1', label: 'Under $1' },
  { id: '1to10',  label: '$1 – $10' },
  { id: 'over10', label: 'Over $10' },
] as const
export type CostPreset = typeof COST_PRESETS[number]['id']

export const QUALITY_PRESETS = [
  { id: 'all',    label: 'All' },
  { id: 'top75',  label: 'Top (75+)' },
  { id: 'good50', label: 'Good (50+)' },
  { id: 'rated',  label: 'Rated only' },
] as const
export type QualityPreset = typeof QUALITY_PRESETS[number]['id']
