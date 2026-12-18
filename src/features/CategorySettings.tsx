import { Palette, Pencil, Plus } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  CategoryIcon,
  categoryVariables,
  iconOptions,
  useCategories,
} from '../components/CategoryVisuals'
import { CardHeading } from '../components/ui'
import {
  builtinCategories,
  isHexColor,
  type CategoryStyle,
} from '../data/categories'
import { db } from '../data/db'

export function CategorySettings() {
  const categories = useCategories()
  const [editing, setEditing] = useState<CategoryStyle | 'new'>()
  const [message, setMessage] = useState('')
  return (
    <section className="card category-settings">
      <CardHeading
        icon={<Palette size={18} />}
        title="Kategorie"
        action={
          <button
            className="secondary small-button"
            onClick={() => {
              setEditing('new')
              setMessage('')
            }}
          >
            <Plus size={16} /> Dodaj kategorię
          </button>
        }
      />
      {editing && (
        <CategoryForm
          key={editing === 'new' ? editing : editing.id}
          entry={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSave={() => {
            setEditing(undefined)
            setMessage('Zapisano kategorię.')
          }}
        />
      )}
      <div role="status" className="category-message">
        {message}
      </div>
      <ul className="category-list">
        {categories.map((category) => (
          <li key={category.id}>
            <button
              className="category-list-row"
              onClick={() => {
                setEditing(category)
                setMessage('')
              }}
              aria-label={`Edytuj kategorię: ${category.label}`}
            >
              <span
                className="category-icon category-tone"
                style={categoryVariables(category)}
              >
                <CategoryIcon value={category.icon} />
              </span>
              <strong>{category.label}</strong>
              <Pencil size={15} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CategoryForm({
  entry,
  onClose,
  onSave,
}: {
  entry?: CategoryStyle
  onClose: () => void
  onSave: () => void
}) {
  const categories = useCategories()
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    form.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  const [color, setColor] = useState(entry?.color ?? '#728DA9')
  const [icon, setIcon] = useState(entry?.icon ?? 'circle')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isBuiltin = entry && Object.hasOwn(builtinCategories, entry.id)
  const iconChoice = icon.startsWith('symbol:') ? 'symbol' : icon

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const values = new FormData(event.currentTarget)
    const label = String(values.get('label') ?? '').trim()
    const symbol = String(values.get('symbol') ?? '').trim()
    const hex = color.trim().toUpperCase()
    if (!label || !isHexColor(hex)) {
      setError('Wpisz nazwę i kolor w formacie #RRGGBB.')
      return
    }
    if (
      categories.some(
        (category) =>
          category.id !== entry?.id &&
          category.label.toLocaleLowerCase('pl') ===
            label.toLocaleLowerCase('pl'),
      )
    ) {
      setError('Kategoria o tej nazwie już istnieje.')
      return
    }
    if (
      iconChoice === 'symbol' &&
      (!symbol || Array.from(symbol).length > 12)
    ) {
      setError('Wpisz krótki symbol lub emoji.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await db.categoryStyles.put({
        id: entry?.id ?? `custom-${crypto.randomUUID()}`,
        label,
        color: hex,
        icon: iconChoice === 'symbol' ? `symbol:${symbol}` : icon,
        updatedAt: new Date().toISOString(),
      })
      onSave()
    } catch {
      setError('Nie udało się zapisać kategorii.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      ref={form}
      className="category-form"
      onSubmit={save}
      aria-label={entry ? `Edycja kategorii ${entry.label}` : 'Nowa kategoria'}
    >
      <label>
        Nazwa kategorii
        <input
          name="label"
          defaultValue={entry?.label}
          readOnly={Boolean(isBuiltin)}
          required
          maxLength={40}
          autoFocus={!entry}
        />
      </label>
      <div className="category-form-colors">
        <label>
          Kolor
          <input
            type="color"
            value={isHexColor(color) ? color : '#728DA9'}
            onChange={(event) => setColor(event.target.value.toUpperCase())}
          />
        </label>
        <label>
          Kod koloru
          <input
            value={color}
            onChange={(event) => setColor(event.target.value)}
            maxLength={7}
            placeholder="#728DA9"
            required
          />
        </label>
        <span
          className="category-icon category-tone"
          style={categoryVariables({ color })}
        >
          <CategoryIcon value={icon} />
        </span>
      </div>
      <label>
        Ikona
        <select
          value={iconChoice}
          onChange={(event) =>
            setIcon(
              event.target.value === 'symbol' ? 'symbol:' : event.target.value,
            )
          }
        >
          {iconOptions.map((option) => (
            <option value={option.id} key={option.id}>
              {option.label}
            </option>
          ))}
          <option value="symbol">Własny symbol lub emoji</option>
        </select>
      </label>
      {iconChoice === 'symbol' && (
        <label>
          Symbol
          <input
            name="symbol"
            value={icon.slice(7)}
            onChange={(event) => setIcon(`symbol:${event.target.value}`)}
            maxLength={24}
            required
            placeholder="np. 🧭"
          />
        </label>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="inline-actions">
        <button type="submit" className="primary" disabled={busy}>
          Zapisz kategorię
        </button>
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={onClose}
        >
          Anuluj
        </button>
      </div>
    </form>
  )
}
