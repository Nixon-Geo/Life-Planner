import { Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  categories,
  db,
  deleteHabit,
  priorities,
  recordMeta,
  type Category,
  type Habit,
  type PlannerEvent,
  type Priority,
  type Task,
} from '../data/db'

export type EntryKind = 'task' | 'event' | 'habit'
export type EditorState =
  | { kind: 'task'; entry?: Task; date?: string }
  | { kind: 'event'; entry?: PlannerEvent; date?: string }
  | { kind: 'habit'; entry?: Habit; date?: string }

const names = { task: 'zadanie', event: 'wydarzenie', habit: 'nawyk' }
const week = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So']
const weekdays = [1, 2, 3, 4, 5, 6, 0]

export function Editor({
  state,
  today,
  onClose,
  onSaved,
}: {
  state: EditorState
  today: string
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const [kind, setKind] = useState(state.kind)
  const task = state.kind === 'task' ? state.entry : undefined
  const event = state.kind === 'event' ? state.entry : undefined
  const habit = state.kind === 'habit' ? state.entry : undefined
  const [allDay, setAllDay] = useState(event?.allDay ?? false)
  const [days, setDays] = useState(habit?.weekdays ?? weekdays)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const entry = state.entry

  useEffect(() => {
    const modal = dialog.current
    if (!modal) return
    modal.showModal()
    return () => modal.close()
  }, [])

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (busy) return
    const values = new FormData(formEvent.currentTarget)
    const field = (key: string) => String(values.get(key) ?? '').trim()
    const title = field('title')
    if (!title) {
      setError('Wpisz nazwę.')
      return
    }
    const meta = recordMeta(entry)
    const common = {
      title,
      category: field('category') as Category,
      updatedAt: meta.updatedAt,
    }
    setBusy(true)
    setError('')
    try {
      if (kind === 'task') {
        const data = {
          ...common,
          due: field('due'),
          priority: field('priority') as Priority,
          notes: field('notes'),
        }
        if (task) {
          if (!(await db.tasks.update(task.id, data)))
            throw new Error('Zadanie zostało już usunięte.')
        } else await db.tasks.add({ ...meta, ...data, completedOn: '' })
      }
      if (kind === 'event') {
        const start = allDay ? '' : field('start')
        const end = allDay ? '' : field('end')
        if (!allDay && start >= end)
          throw new Error('Koniec musi wypadać później niż początek.')
        const data = {
          ...common,
          day: field('day'),
          allDay,
          start,
          end,
          notes: field('notes'),
        }
        if (event) {
          if (!(await db.events.update(event.id, data)))
            throw new Error('Wydarzenie zostało już usunięte.')
        } else await db.events.add({ ...meta, ...data })
      }
      if (kind === 'habit') {
        if (!days.length)
          throw new Error('Wybierz przynajmniej jeden dzień tygodnia.')
        const data = { ...common, weekdays: days }
        if (habit) {
          if (!(await db.habits.update(habit.id, data)))
            throw new Error('Nawyk został już usunięty.')
        } else await db.habits.add({ ...meta, ...data, startDay: today })
      }
      onSaved('Zapisano.')
    } catch (issue) {
      const validation = issue instanceof Error && issue.name === 'Error'
      setError(
        validation ? issue.message : 'Zapis się nie powiódł. Spróbuj ponownie.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!entry || busy) return
    setBusy(true)
    setError('')
    try {
      if (state.kind === 'task') await db.tasks.delete(entry.id)
      if (state.kind === 'event') await db.events.delete(entry.id)
      if (state.kind === 'habit') await deleteHabit(entry.id)
      onSaved('Usunięto.')
    } catch {
      setError('Nie udało się usunąć wpisu. Spróbuj ponownie.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="editor"
      aria-labelledby="editor-heading"
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <div className="editor-top">
        <h2 id="editor-heading">
          {entry ? `Edytuj ${names[kind]}` : 'Szybkie dodawanie'}
        </h2>
        <button
          className="icon-button"
          aria-label="Zamknij"
          disabled={busy}
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>
      {!entry && (
        <div className="segments editor-tabs">
          {Object.entries(names).map(([key, name]) => (
            <button
              key={key}
              aria-pressed={kind === key}
              disabled={busy}
              onClick={() => {
                setKind(key as EntryKind)
                setError('')
              }}
            >
              {name[0].toUpperCase() + name.slice(1)}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit}>
        <div className="editor-fields">
          <label>
            Nazwa
            <input
              name="title"
              defaultValue={entry?.title}
              placeholder={`Wpisz nazwę (${names[kind]})`}
              maxLength={120}
              required
              autoFocus
            />
          </label>
          <div className="form-grid">
            <label>
              <span id="entry-category-label">Kategoria</span>
              <select
                name="category"
                aria-labelledby="entry-category-label"
                defaultValue={entry?.category ?? 'personal'}
              >
                {Object.entries(categories).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {kind === 'task' && (
              <label>
                <span id="entry-priority-label">Priorytet</span>
                <select
                  name="priority"
                  aria-labelledby="entry-priority-label"
                  defaultValue={task?.priority ?? 'medium'}
                >
                  {Object.entries(priorities).map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {kind === 'event' && (
              <label>
                Data
                <input
                  name="day"
                  type="date"
                  defaultValue={event?.day ?? state.date ?? today}
                  required
                />
              </label>
            )}
          </div>
          {kind === 'task' && (
            <label>
              Termin
              <input
                name="due"
                type="date"
                defaultValue={task?.due ?? state.date ?? ''}
              />
            </label>
          )}
          {kind === 'event' && (
            <>
              <label className="checkbox-field">
                <input
                  name="allDay"
                  type="checkbox"
                  checked={allDay}
                  onChange={(event) => setAllDay(event.target.checked)}
                />{' '}
                Wydarzenie całodniowe
              </label>
              <div className="form-grid" hidden={allDay}>
                <label>
                  Początek
                  <input
                    name="start"
                    type="text"
                    inputMode="text"
                    pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]"
                    title="Format 24-godzinny, np. 16:00"
                    maxLength={5}
                    defaultValue={event?.start || '16:00'}
                    required={!allDay}
                    disabled={allDay}
                  />
                </label>
                <label>
                  Koniec
                  <input
                    name="end"
                    type="text"
                    inputMode="text"
                    pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]"
                    title="Format 24-godzinny, np. 17:00"
                    maxLength={5}
                    defaultValue={event?.end || '17:00'}
                    required={!allDay}
                    disabled={allDay}
                  />
                </label>
              </div>
            </>
          )}
          {kind === 'habit' ? (
            <fieldset>
              <legend>Dni tygodnia</legend>
              <div className="weekday-picker">
                {weekdays.map((day) => (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={days.includes(day)}
                    onClick={() =>
                      setDays((current) =>
                        current.includes(day)
                          ? current.filter((value) => value !== day)
                          : [...current, day],
                      )
                    }
                  >
                    {week[day]}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : (
            <label>
              Notatka
              <textarea
                name="notes"
                defaultValue={task?.notes ?? event?.notes}
                rows={3}
                maxLength={4000}
              />
            </label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        {confirmDelete ? (
          <div className="delete-confirm">
            <p>Usunąć ten wpis{habit ? ' razem z jego historią' : ''}?</p>
            <div>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Anuluj
              </button>
              <button
                type="button"
                className="danger"
                disabled={busy}
                onClick={remove}
              >
                Usuń
              </button>
            </div>
          </div>
        ) : (
          <div className="editor-actions">
            {entry && (
              <button
                type="button"
                className="delete-button"
                disabled={busy}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={16} /> Usuń
              </button>
            )}
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={onClose}
            >
              Anuluj
            </button>
            <button type="submit" className="primary" disabled={busy}>
              Zapisz
            </button>
          </div>
        )}
      </form>
    </dialog>
  )
}
