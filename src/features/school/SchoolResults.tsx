import { ClipboardCheck, GraduationCap } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { CardHeading, Empty } from '../../components/ui'
import { db } from '../../data/db'
import { attendanceLabels } from '../../data/school'
import { shortDate } from '../../lib/dates'

export function SchoolResults() {
  const [kind, setKind] = useState<'grade' | 'attendance'>('grade')
  const [limit, setLimit] = useState(20)
  const data = useLiveQuery(
    () => db.schoolEntries.where('kind').equals(kind).toArray(),
    [kind],
  )

  function select(next: typeof kind) {
    setKind(next)
    setLimit(20)
  }

  const rows = [...(data ?? [])].sort(
    (a, b) =>
      b.day.localeCompare(a.day) || a.subject.localeCompare(b.subject, 'pl'),
  )
  return (
    <section className="card school-results">
      <CardHeading
        title="Oceny i frekwencja"
        icon={
          kind === 'grade' ? (
            <GraduationCap size={18} />
          ) : (
            <ClipboardCheck size={18} />
          )
        }
      />
      <div className="segments" aria-label="Dane szkolne">
        <button aria-pressed={kind === 'grade'} onClick={() => select('grade')}>
          Oceny
        </button>
        <button
          aria-pressed={kind === 'attendance'}
          onClick={() => select('attendance')}
        >
          Frekwencja
        </button>
      </div>
      {rows.length ? (
        <ul>
          {rows.slice(0, limit).map((entry) => (
            <li key={entry.key}>
              <span className="date-tag">{shortDate(entry.day)}</span>
              <span className="event-label">
                <strong>{entry.subject}</strong>
                {entry.notes && <small>{entry.notes}</small>}
              </span>
              <strong className="school-result-value">
                {entry.kind === 'grade'
                  ? entry.value
                  : entry.kind === 'attendance'
                    ? attendanceLabels[entry.status]
                    : ''}
              </strong>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>
          Brak zaimportowanych wpisów.{' '}
          <a className="school-link" href="#settings">
            Otwórz ustawienia integracji
          </a>
        </Empty>
      )}
      {rows.length > limit && (
        <button
          className="secondary small-button"
          onClick={() => setLimit((value) => value + 20)}
        >
          Pokaż kolejne wpisy
        </button>
      )}
    </section>
  )
}
