import {
  BookOpen,
  BriefcaseBusiness,
  CalendarClock,
  Circle,
  ClipboardCheck,
  Coffee,
  Compass,
  Dumbbell,
  Flag,
  Globe,
  GraduationCap,
  HeartPulse,
  House,
  Leaf,
  Lightbulb,
  Lock,
  Music,
  Repeat,
  Sparkles,
  Target,
  Users,
  Wallet,
} from 'lucide-react'
import { createContext, useContext, type CSSProperties } from 'react'
import {
  defaultCategories,
  isHexColor,
  type Category,
  type CategoryStyle,
} from '../data/categories'

export const iconOptions = [
  { id: 'school', label: 'Szkoła', icon: GraduationCap },
  { id: 'book', label: 'Książka', icon: BookOpen },
  { id: 'sport', label: 'Hantle', icon: Dumbbell },
  { id: 'project', label: 'Flaga', icon: Flag },
  { id: 'deadline', label: 'Termin', icon: CalendarClock },
  { id: 'task', label: 'Lista', icon: ClipboardCheck },
  { id: 'health', label: 'Zdrowie', icon: HeartPulse },
  { id: 'social', label: 'Ludzie', icon: Users },
  { id: 'finance', label: 'Portfel', icon: Wallet },
  { id: 'routine', label: 'Powtarzanie', icon: Repeat },
  { id: 'personal', label: 'Prywatne', icon: Lock },
  { id: 'work', label: 'Praca', icon: BriefcaseBusiness },
  { id: 'home', label: 'Dom', icon: House },
  { id: 'globe', label: 'Globus', icon: Globe },
  { id: 'music', label: 'Muzyka', icon: Music },
  { id: 'nature', label: 'Liść', icon: Leaf },
  { id: 'break', label: 'Odpoczynek', icon: Coffee },
  { id: 'target', label: 'Cel', icon: Target },
  { id: 'idea', label: 'Pomysł', icon: Lightbulb },
  { id: 'compass', label: 'Kompas', icon: Compass },
  { id: 'sparkles', label: 'Gwiazdki', icon: Sparkles },
  { id: 'circle', label: 'Kółko', icon: Circle },
]

export const CategoriesContext =
  createContext<CategoryStyle[]>(defaultCategories)
const icons = new Map(iconOptions.map(({ id, icon }) => [id, icon]))

export function useCategories() {
  return useContext(CategoriesContext)
}

export function useCategory(id: Category) {
  const categories = useCategories()
  return (
    categories.find((item) => item.id === id) ?? {
      id,
      label: 'Prywatne',
      color: '#8C8C98',
      icon: 'personal',
    }
  )
}

export function categoryVariables(
  category: Pick<CategoryStyle, 'color'>,
): CSSProperties {
  return {
    '--category-color': isHexColor(category.color) ? category.color : '#8C8C98',
  } as CSSProperties
}

export function CategoryIcon({
  value,
  size = 17,
}: {
  value: string
  size?: number
}) {
  const Icon = icons.get(value) ?? Circle
  return value.startsWith('symbol:') ? (
    <span className="category-symbol-glyph" aria-hidden="true">
      {value.slice(7)}
    </span>
  ) : (
    <Icon size={size} aria-hidden="true" />
  )
}

export function CategoryBadge({
  category,
  iconOnly = false,
}: {
  category: Category
  iconOnly?: boolean
}) {
  const style = useCategory(category)
  return (
    <span
      className={
        iconOnly ? 'category-icon category-tone' : 'chip category-tone'
      }
      style={categoryVariables(style)}
      title={style.label}
    >
      {iconOnly ? <CategoryIcon value={style.icon} /> : style.label}
    </span>
  )
}

export function CategoryLabel({ category }: { category: Category }) {
  return useCategory(category).label
}

export function CategoryCell({
  category,
  title,
}: {
  category: Category
  title: string
}) {
  const style = useCategory(category)
  return (
    <span
      className="cell-event category-tone"
      style={categoryVariables(style)}
      title={`${style.label} · ${title}`}
    >
      {title}
    </span>
  )
}
