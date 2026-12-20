import { CalendarDays, Clock3, ListTodo, Plus, Sparkles } from 'lucide-react'
import {
  CardHeading,
  Empty,
  HabitRow,
  TaskRow,
  TextLink,
} from '../components/ui'
import { Timeline } from '../components/Timeline'
import { CategoryBadge } from '../components/CategoryVisuals'
import { isHabitDue, type Habit, type HabitLog, type Task } from '../data/db'
import { capitalize, dateLabel, shiftDay, shortDate } from '../lib/dates'
import { isCancelled, type ScheduleItem } from './calendarLogic'

export interface TodayProps {
  today: string
  time: string
  tasks: Task[]
  schedule: ScheduleItem[]
  habits: Habit[]
  logs: HabitLog[]
  editTask: (task?: Task) => void
  scheduleTask: (task: Task) => void
  editEvent: () => void
  editHabit: (habit?: Habit) => void
  editItem: (item: ScheduleItem, focusTime?: boolean) => void
  checkTask: (id: string) => void
  checkHabit: (id: string, day: string) => void
  checkItem: (item: ScheduleItem) => void
  navigate: (page: 'calendar' | 'tasks' | 'habits') => void
}

export function Today({
  today,
  time,
  tasks,
  schedule,
  habits,
  logs,
  editTask,
  scheduleTask,
  editEvent,
  editHabit,
  editItem,
  checkTask,
  checkHabit,
  checkItem,
  navigate,
}: TodayProps) {
  const relevant = tasks.filter(
    (task) =>
      task.completedOn === today ||
      task.slot?.day === today ||
      (!task.completedOn &&
        ((task.slot && task.slot.day < today) ||
          (task.due && task.due <= today))),
  )
  const noTime = relevant
    .filter((task) => task.slot?.day !== today)
    .concat(
      tasks.filter((task) => !task.completedOn && !task.due && !task.slot),
    )
    .sort(
      (a, b) =>
        Number(Boolean(a.completedOn)) - Number(Boolean(b.completedOn)) ||
        Number(b.priority === 'high') - Number(a.priority === 'high') ||
        (a.due || '9999').localeCompare(b.due || '9999'),
    )
  const dayItems = schedule.filter(
    (item) => item.day === today && item.kind !== 'due',
  )
  const history = dayItems.filter((item) => !item.allDay && item.end <= time)
  const current = dayItems.filter((item) => item.allDay || item.end > time)
  const next = current.find(
    (item) =>
      !item.allDay &&
      item.start > time &&
      !item.completedOn &&
      !isCancelled(item),
  )
  const lessons = dayItems.filter(
    (item) =>
      item.kind === 'event' &&
      item.entry.activity === 'lesson' &&
      !item.allDay &&
      !isCancelled(item),
  )
  const schoolHours =
    lessons.length &&
    `${lessons[0].start}–${lessons
      .map((item) => item.end)
      .sort()
      .at(-1)}`
  const dayHabits = habits.filter((habit) => isHabitDue(habit, today))
  const checks = new Set(
    logs.filter((log) => log.day === today).map((log) => log.habitId),
  )
  const doneHabits = dayHabits.filter((habit) => checks.has(habit.id)).length
  const doneTasks = relevant.filter((task) => task.completedOn).length
  const events = dayItems.filter(
    (item) => item.kind === 'event' && !isCancelled(item),
  )
  const planned = relevant.length + events.length
  const done = doneTasks + events.filter((item) => item.completedOn).length
  const percent = planned ? Math.round((done / planned) * 100) : 0
  const horizon = shiftDay(today, 30)
  const upcoming = schedule
    .filter(
      (item) =>
        item.day > today &&
        item.day <= horizon &&
        !item.completedOn &&
        !isCancelled(item) &&
        (item.kind === 'due' ||
          (item.kind === 'slot' && item.entry.due === item.day) ||
          (item.kind === 'event' &&
            (item.entry.activity === 'exam' ||
              item.entry.activity === 'quiz' ||
              (item.category === 'school' &&
                item.entry.activity !== 'lesson') ||
              item.category === 'deadline' ||
              item.category === 'project'))),
    )
    .slice(0, 6)

  return (
    <>
      <div className="daily-header">
        <h1>
          {capitalize(
            dateLabel(today, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            }),
          )}
        </h1>
        {Boolean(schoolHours) && (
          <span className="school-hours">Szkoła {schoolHours}</span>
        )}
      </div>
      <div className="daily-metrics">
        <a href="#tasks">
          <strong>
            {doneTasks}/{relevant.length}
          </strong>
          <span>Zadania</span>
        </a>
        <div>
          <strong>{percent}%</strong>
          <span>Realizacja planu</span>
        </div>
        <a href="#habits">
          <strong>
            {doneHabits}/{dayHabits.length}
          </strong>
          <span>Nawyki</span>
        </a>
      </div>
      <div className="dashboard daily-dashboard">
        <div className="dashboard-column">
          <section className="card">
            <CardHeading
              icon={<CalendarDays size={18} />}
              title="Plan dnia"
              action={
                <TextLink onClick={() => navigate('calendar')}>
                  Kalendarz
                </TextLink>
              }
            />
            {current.length ? (
              <Timeline
                items={current}
                dayItems={dayItems}
                currentTime={time}
                next={next}
                onEdit={editItem}
                onToggle={checkItem}
              />
            ) : (
              <Empty>Brak kolejnych aktywności.</Empty>
            )}
            <button className="card-add" onClick={editEvent}>
              <Plus size={16} /> Dodaj wydarzenie
            </button>
            {history.length > 0 && (
              <details className="day-history">
                <summary>Historia dnia ({history.length})</summary>
                <Timeline
                  items={history}
                  dayItems={dayItems}
                  onEdit={editItem}
                  onToggle={checkItem}
                />
              </details>
            )}
          </section>
          <section className="card">
            <CardHeading
              icon={<ListTodo size={18} />}
              title="Zadania bez godziny"
              action={
                <TextLink onClick={() => navigate('tasks')}>Zadania</TextLink>
              }
            />
            {noTime.length ? (
              noTime.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  today={today}
                  onEdit={() => editTask(task)}
                  onSchedule={
                    task.completedOn ? undefined : () => scheduleTask(task)
                  }
                  onToggle={() => checkTask(task.id)}
                />
              ))
            ) : (
              <Empty>Brak zadań do wyświetlenia.</Empty>
            )}
            <button className="card-add" onClick={() => editTask()}>
              <Plus size={16} /> Dodaj zadanie
            </button>
          </section>
        </div>
        <div className="dashboard-column">
          <section className="card">
            <CardHeading
              icon={<Sparkles size={18} />}
              title="Nawyki na dziś"
              action={
                <TextLink onClick={() => navigate('habits')}>Nawyki</TextLink>
              }
            />
            {dayHabits.length ? (
              dayHabits.map((habit) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  checked={checks.has(habit.id)}
                  onEdit={() => editHabit(habit)}
                  onToggle={() => checkHabit(habit.id, today)}
                />
              ))
            ) : (
              <Empty>Brak nawyków na dziś.</Empty>
            )}
            <button className="card-add" onClick={() => editHabit()}>
              <Plus size={16} /> Dodaj nawyk
            </button>
          </section>
          <section className="card">
            <CardHeading
              icon={<Clock3 size={18} />}
              title="Najbliższe terminy"
            />
            {upcoming.length ? (
              upcoming.map((item) => (
                <button
                  className="upcoming-row"
                  key={`${item.kind}:${item.entry.id}`}
                  onClick={() => editItem(item)}
                >
                  <span className="date-tag">{shortDate(item.day)}</span>
                  <CategoryBadge category={item.category} iconOnly />
                  <strong>{item.title}</strong>
                </button>
              ))
            ) : (
              <Empty>Brak terminów w najbliższych 30 dniach.</Empty>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
