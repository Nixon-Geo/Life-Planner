export const builtinCategories = {
  school: { label: 'Szkoła', color: '#9365D8', icon: 'school' },
  study: { label: 'Nauka i olimpiady', color: '#438AE4', icon: 'book' },
  sport: { label: 'Sport', color: '#61A848', icon: 'sport' },
  project: { label: 'Projekty prywatne', color: '#E28443', icon: 'project' },
  deadline: {
    label: 'Sprawdziany i terminy',
    color: '#DA5966',
    icon: 'deadline',
  },
  duty: { label: 'Obowiązki', color: '#C6A337', icon: 'task' },
  health: { label: 'Zdrowie i regeneracja', color: '#27A6AF', icon: 'health' },
  social: { label: 'Życie towarzyskie', color: '#D968A3', icon: 'social' },
  finance: { label: 'Finanse', color: '#2BA581', icon: 'finance' },
  routine: { label: 'Rutyny', color: '#728DA9', icon: 'routine' },
  personal: { label: 'Prywatne', color: '#8C8C98', icon: 'personal' },
} as const

export type BuiltinCategory = keyof typeof builtinCategories
export type Category = BuiltinCategory | `custom-${string}`

export interface CategoryStyle {
  id: Category
  label: string
  color: string
  icon: string
  updatedAt?: string
}

export const defaultCategories = (
  Object.keys(builtinCategories) as BuiltinCategory[]
).map((id) => ({
  id,
  ...builtinCategories[id],
}))

export function mergeCategories(overrides: CategoryStyle[]) {
  const merged = new Map<Category, CategoryStyle>(
    defaultCategories.map((item) => [item.id, item]),
  )
  for (const style of overrides) merged.set(style.id, style)
  return [...merged.values()]
}

export function isHexColor(value: string) {
  return /^#[0-9a-f]{6}$/i.test(value)
}
