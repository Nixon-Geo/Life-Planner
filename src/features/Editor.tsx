import { Sparkles, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  activityKinds,
  db,
  priorities,
  recordMeta,
  type ActivityKind,
  type Category,
  type Habit,
  type Note,
  type PlannerEvent,
  type Priority,
  type Task,
} from '../data/db'

import { removeEntry, updateEntry } from '../data/editorChanges'
import { capture, type CaptureDraft } from './capture'
import { useCategories } from '../components/CategoryVisuals'

export type EntryKind = 'task' | 'event' | 'habit' | 'note'
interface EditorOptions {
  date?: string
  start?: string
  end?: string
  focusTime?: boolean
  activity?: ActivityKind
  quick?: boolean
}

export type EditorState = EditorOptions &
  (
    | { kind: 'task'; entry?: Task }
    | { kind: 'event'; entry?: PlannerEvent }
    | { kind: 'habit'; entry?: Habit }
    | { kind: 'note'; entry?: Note }
  )

const names = {
  task: 'zadanie',
  event: 'wydarzenie',
  habit: 'nawyk',
  note: 'notatka',
}
const editNames = { ...names, note: 'notatkę' }
const week = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So']
const weekdays = [1, 2, 3, 4, 5, 6, 0]
const activityCategories: Partial<Record<ActivityKind, Category>> = {
  lesson: 'school',
  exam: 'deadline',
  quiz: 'deadline',
  studyBlock: 'study',
  meeting: 'social',
}
const defaultCategory: Record<EntryKind, Category> = {
  event: 'personal',
  task: 'duty',
  habit: 'routine',
  note: 'personal',
}
const shortcuts = ['exam', 'quiz', 'meeting', 'studyBlock'] as const

export function Editor({
  state,
  today,
  onClose,
  onSaved,
  onMove,
}: {
  state: EditorState
  today: string
  onClose: () => void
  onSaved: (message: string, syncGoogle: boolean) => void
  onMove: (move: { moveTitle: string; day: string; start: string }) => void
}) {
  const categories = useCategories()
  const [kind, setKind] = useState(state.kind)
  const task = state.kind === 'task' ? state.entry : undefined
  const event = state.kind === 'event' ? state.entry : undefined
  const habit = state.kind === 'habit' ? state.entry : undefined
  const note = state.kind === 'note' ? state.entry : undefined
  const [draft, setDraft] = useState<CaptureDraft>()
  const [draftVersion, setDraftVersion] = useState(0)
  const [title, setTitle] = useState(state.entry?.title ?? '')
  const [interpretError, setInterpretError] = useState('')
  const [activity, setActivity] = useState(
    event?.activity ?? state.activity ?? 'event',
  )
  const [category, setCategory] = useState<Category>(
    state.entry?.category ??
      activityCategories[state.activity ?? 'event'] ??
      defaultCategory[state.kind],
  )
  function changeActivity(value: ActivityKind) {
    setActivity(value)
    if (!event) setCategory(activityCategories[value] ?? defaultCategory.event)
  }
  const [planned, setPlanned] = useState(
    Boolean(task?.slot || (kind === 'task' && state.start)),
  )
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
        const slot = planned
          ? { day: field('slotDay'), start: field('start'), end: field('end') }
          : null
        if (slot && slot.start >= slot.end)
          throw new Error('Koniec musi wypadać później niż początek.')
        const data = {
          ...common,
          slot,
          due: field('due'),
          priority: field('priority') as Priority,
          notes: field('notes'),
        }
        if (task) await updateEntry(db.tasks, task, data)
        else await db.tasks.add({ ...meta, ...data, completedOn: '' })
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
          activity,
          shareWithGoogle:
            event?.shareWithGoogle || values.get('shareWithGoogle') === 'on',
          start,
          end,
          notes: field('notes'),
        }
        if (event) await updateEntry(db.events, event, data)
        else await db.events.add({ ...meta, ...data })
      }
      if (kind === 'habit') {
        if (!days.length)
          throw new Error('Wybierz przynajmniej jeden dzień tygodnia.')
        const data = { ...common, weekdays: days }
        if (habit) await updateEntry(db.habits, habit, data)
        else await db.habits.add({ ...meta, ...data, startDay: today })
      }
      if (kind === 'note') {
        const data = { ...common, body: field('notes') }
        if (note) await updateEntry(db.notes, note, data)
        else await db.notes.add({ ...meta, ...data })
      }
      onSaved(
        'Zapisano.',
        kind === 'event' &&
          (Boolean(event?.shareWithGoogle) || values.has('shareWithGoogle')),
      )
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
      if (task) await removeEntry(db.tasks, task)
      if (event) await removeEntry(db.events, event)
      if (note) await removeEntry(db.notes, note)
      if (habit) await removeEntry(db.habits, habit)
      onSaved('Usunięto.', Boolean(event?.shareWithGoogle))
    } catch (issue) {
      setError(
        issue instanceof Error && issue.name === 'Error'
          ? issue.message
          : 'Nie udało się usunąć wpisu. Spróbuj ponownie.',
      )
    } finally {
      setBusy(false)
    }
  }

  function interpret(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    const text = String(
      new FormData(formEvent.currentTarget).get('phrase') ?? '',
    )
    try {
      const result = capture(text, today)
      if ('moveTitle' in result) {
        onMove(result)
      } else {
        setDraft(result)
        setTitle(result.title)
        setDraftVersion((version) => version + 1)
        setKind(result.kind)
        setActivity(result.activity ?? 'event')
        setCategory(result.category)
        setAllDay(result.kind === 'event' && !result.start)
        setPlanned(result.kind === 'task' && Boolean(result.start))
        setError('')
      }
      setInterpretError('')
    } catch (issue) {
      setInterpretError(
        issue instanceof Error ? issue.message : 'Uzupełnij formularz ręcznie.',
      )
    }
  }

  const start = kind === 'task' ? task?.slot?.start : event?.start
  const end = kind === 'task' ? task?.slot?.end : event?.end
  const showsTime = kind === 'task' ? planned : !allDay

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
          {entry ? `Edytuj ${editNames[kind]}` : 'Szybkie dodawanie'}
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
      {state.quick && !entry && (
        <form className="natural-form" onSubmit={interpret}>
          <label>
            Wpisz lub podyktuj polecenie
            <input
              name="phrase"
              placeholder="Jutro o 17 trening przez godzinę"
              maxLength={240}
              required
              autoFocus
            />
          </label>
          <button className="secondary" type="submit">
            <Sparkles size={16} /> Rozpoznaj
          </button>
          {interpretError && (
            <p className="form-error" role="alert">
              {interpretError}
            </p>
          )}
        </form>
      )}
      {!entry && (
        <div className="segments editor-tabs">
          {Object.entries(names).map(([key, name]) => (
            <button
              key={key}
              aria-pressed={kind === key}
              disabled={busy}
              onClick={() => {
                setKind(key as EntryKind)
                setPlanned(
                  key === 'task' && Boolean(draft?.start || state.start),
                )
                setAllDay(key === 'event' && Boolean(draft && !draft.start))
                if (key === 'event')
                  changeActivity(state.activity ?? draft?.activity ?? 'event')
                else setCategory(defaultCategory[key as EntryKind])
                setError('')
              }}
            >
              {name[0].toUpperCase() + name.slice(1)}
            </button>
          ))}
        </div>
      )}
      {state.quick && !entry && (
        <div className="capture-types" aria-label="Typy wydarzeń">
          {shortcuts.map((value) => (
            <button
              key={value}
              type="button"
              className="secondary small-button"
              aria-pressed={kind === 'event' && activity === value}
              onClick={() => {
                setKind('event')
                changeActivity(value)
                setError('')
                setAllDay(false)
              }}
            >
              {activityKinds[value]}
            </button>
          ))}
        </div>
      )}
      <form key={`${draftVersion}:${kind}`} onSubmit={submit}>
        {draft && (
          <p className="draft-message" role="status">
            Sprawdź uzupełnione pola i zapisz wpis.
          </p>
        )}
        <div className="editor-fields">
          <label>
            Nazwa
            <input
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={`Wpisz nazwę (${names[kind]})`}
              maxLength={120}
              required
              autoFocus={!state.quick && !state.focusTime}
            />
          </label>
          <div className="form-grid">
            <label>
              <span id="entry-category-label">Kategoria</span>
              <select
                name="category"
                aria-labelledby="entry-category-label"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as Category)
                }
              >
                {categories.map(({ id: key, label }) => (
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
                  defaultValue={state.date ?? event?.day ?? draft?.day ?? today}
                  required
                />
              </label>
            )}
          </div>
          {kind === 'event' && (
            <label>
              Typ wydarzenia
              <select
                name="activity"
                value={activity}
                onChange={(event) =>
                  changeActivity(event.target.value as ActivityKind)
                }
              >
                {Object.entries(activityKinds).map(([key, name]) => (
                  <option value={key} key={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {kind === 'task' && (
            <>
              <label>
                Termin
                <input
                  name="due"
                  type="date"
                  defaultValue={
                    task?.due ??
                    draft?.day ??
                    (state.start ? '' : state.date) ??
                    ''
                  }
                />
              </label>
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={planned}
                  onChange={(event) => setPlanned(event.target.checked)}
                />{' '}
                Zaplanuj w kalendarzu
              </label>
              {planned && (
                <label>
                  Dzień wykonania
                  <input
                    type="date"
                    name="slotDay"
                    defaultValue={
                      state.date ?? task?.slot?.day ?? draft?.day ?? today
                    }
                    required
                  />
                </label>
              )}
            </>
          )}
          {kind === 'event' && (
            <label className="checkbox-field">
              <input
                name="allDay"
                type="checkbox"
                checked={allDay}
                onChange={(event) => setAllDay(event.target.checked)}
              />{' '}
              Wydarzenie całodniowe
            </label>
          )}
          {kind === 'event' &&
            !event?.id.startsWith('example-') &&
            !event?.id.startsWith('edu:') && (
              <label className="checkbox-field">
                <input
                  name="shareWithGoogle"
                  type="checkbox"
                  defaultChecked={event?.shareWithGoogle}
                  disabled={event?.shareWithGoogle}
                />
                Synchronizuj z kalendarzem LifeOS w Google
              </label>
            )}
          {(kind === 'event' || kind === 'task') && (
            <div className="form-grid" hidden={!showsTime}>
              <label>
                Początek
                <input
                  name="start"
                  type="text"
                  inputMode="text"
                  pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]"
                  title="Format 24-godzinny, np. 16:00"
                  maxLength={5}
                  defaultValue={state.start || start || draft?.start || '16:00'}
                  autoFocus={state.focusTime}
                  required={showsTime}
                  disabled={!showsTime}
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
                  defaultValue={state.end || end || draft?.end || '17:00'}
                  required={showsTime}
                  disabled={!showsTime}
                />
              </label>
            </div>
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
              {kind === 'note' ? 'Treść' : 'Notatka'}
              <textarea
                name="notes"
                defaultValue={task?.notes ?? event?.notes ?? note?.body}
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
            <p>
              {event?.shareWithGoogle
                ? 'Usunąć wydarzenie z LifeOS i przy synchronizacji również z Google?'
                : habit
                  ? 'Usunąć nawyk razem z jego historią?'
                  : 'Usunąć ten wpis?'}
            </p>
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
