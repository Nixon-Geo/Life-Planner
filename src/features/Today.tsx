import {
  ArrowRight,
  CalendarDays,
  Clock3,
  ListTodo,
  Plus,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react'
import {
  CardHeading,
  Empty,
  EventRow,
  HabitRow,
  Progress,
  TaskRow,
  TextLink,
} from '../components/ui'
import {
  isHabitDue,
  type Habit,
  type HabitLog,
  type PlannerEvent,
  type Task,
} from '../data/db'
import { capitalize, dateLabel, shiftDay } from '../lib/dates'
import { eventOrder, hasConflict } from './calendarLogic'

export interface TodayProps {
  today: string
  tasks: Task[]
  events: PlannerEvent[]
  habits: Habit[]
  logs: HabitLog[]
  editTask: (task?: Task) => void
  editEvent: (event?: PlannerEvent) => void
  editHabit: (habit?: Habit) => void
  checkTask: (id: string) => void
  checkHabit: (id: string, day: string) => void
  navigate: (page: 'calendar' | 'tasks' | 'habits') => void
}

export function Today({
  today,
  tasks,
  events,
  habits,
  logs,
  editTask,
  editEvent,
  editHabit,
  checkTask,
  checkHabit,
  navigate,
}: TodayProps) {
  const dayEvents = events
    .filter((event) => event.day === today)
    .sort(eventOrder)
  const dayTasks = tasks
    .filter(
      (task) =>
        task.completedOn === today ||
        (!task.completedOn && (!task.due || task.due <= today)),
    )
    .sort(
      (a, b) =>
        Number(Boolean(a.completedOn)) - Number(Boolean(b.completedOn)) ||
        a.due.localeCompare(b.due),
    )
  const overdue = dayTasks.filter(
    (task) => task.due && task.due < today && !task.completedOn,
  ).length
  const top = dayTasks.filter(
    (task) => !task.completedOn && task.priority === 'high',
  )
  const dayHabits = habits.filter((habit) => isHabitDue(habit, today))
  const doneHabits = new Set(
    logs.filter((log) => log.day === today).map((log) => log.habitId),
  )
  const doneTasks = dayTasks.filter((task) => task.completedOn).length
  const doneHabitCount = dayHabits.filter((habit) =>
    doneHabits.has(habit.id),
  ).length
  const upcoming = [
    ...events
      .filter((event) => event.day > today && event.day <= shiftDay(today, 14))
      .map((event) => ({
        id: event.id,
        date: event.day,
        title: event.title,
        action: () => editEvent(event),
        type: 'Wydarzenie',
      })),
    ...tasks
      .filter(
        (task) =>
          !task.completedOn &&
          task.due > today &&
          task.due <= shiftDay(today, 14),
      )
      .map((task) => ({
        id: task.id,
        date: task.due,
        title: task.title,
        action: () => editTask(task),
        type: 'Zadanie',
      })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)

  return (
    <>
      <section className="hero">
        <div className="hero-orbits" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>✦</span>
          <b>✧</b>
          <em>✦</em>
        </div>
        <div className="hero-text">
          <span className="hero-date">
            <Sun size={16} />
            {capitalize(
              dateLabel(today, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              }),
            )}
          </span>
          <h1>Twój dzień, Twój plan.</h1>
          <p>Wydarzenia, zadania i nawyki na dziś.</p>
        </div>
        <button className="hero-button" onClick={() => navigate('calendar')}>
          Otwórz kalendarz <ArrowRight size={16} />
        </button>
      </section>
      <div className="dashboard">
        <div className="dashboard-column">
          <section className="card schedule-card">
            <CardHeading
              icon={<CalendarDays size={18} />}
              title="Plan dnia"
              action={
                <TextLink onClick={() => navigate('calendar')}>
                  Kalendarz
                </TextLink>
              }
            />
            {dayEvents.length ? (
              <div className="schedule-list">
                {dayEvents.map((event) => (
                  <EventRow
                    key={event.id}
                    event={event}
                    onEdit={() => editEvent(event)}
                    conflict={hasConflict(event, dayEvents)}
                  />
                ))}
              </div>
            ) : (
              <Empty>Nie masz wydarzeń na dziś.</Empty>
            )}
            <button className="card-add" onClick={() => editEvent()}>
              <Plus size={16} /> Dodaj wydarzenie
            </button>
          </section>
          <section className="card">
            <CardHeading
              icon={<ListTodo size={18} />}
              title="Zadania"
              action={
                <TextLink onClick={() => navigate('tasks')}>
                  Wszystkie zadania
                </TextLink>
              }
            />
            {overdue > 0 && (
              <p className="overdue">
                <Clock3 size={15} /> Zaległe zadania ({overdue})
              </p>
            )}
            {dayTasks.length ? (
              dayTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  today={today}
                  onEdit={() => editTask(task)}
                  onToggle={() => checkTask(task.id)}
                />
              ))
            ) : (
              <Empty>Nie masz zadań do zrobienia.</Empty>
            )}
            <button className="card-add" onClick={() => editTask()}>
              <Plus size={16} /> Dodaj zadanie
            </button>
          </section>
        </div>
        <div className="dashboard-column">
          <section className="card summary-card">
            <CardHeading icon={<Target size={18} />} title="Postęp dnia" />
            <Progress count={doneTasks} total={dayTasks.length} kind="tasks" />
            <Progress
              count={doneHabitCount}
              total={dayHabits.length}
              kind="habits"
            />
            {top.length > 0 && (
              <div className="focus">
                <span>Priorytety na dziś</span>
                {top.map((task) => (
                  <button key={task.id} onClick={() => editTask(task)}>
                    {task.title}
                    <ArrowRight size={14} />
                  </button>
                ))}
              </div>
            )}
          </section>
          <section className="card">
            <CardHeading
              icon={<Sparkles size={18} />}
              title="Nawyki"
              action={
                <TextLink onClick={() => navigate('habits')}>Historia</TextLink>
              }
            />
            {dayHabits.length ? (
              dayHabits.map((habit) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  checked={doneHabits.has(habit.id)}
                  onEdit={() => editHabit(habit)}
                  onToggle={() => checkHabit(habit.id, today)}
                />
              ))
            ) : (
              <Empty>Brak nawyków zaplanowanych na dziś.</Empty>
            )}
            <button className="card-add" onClick={() => editHabit()}>
              <Plus size={16} /> Dodaj nawyk
            </button>
          </section>
          <section className="card">
            <CardHeading icon={<Clock3 size={18} />} title="Nadchodzące" />
            {upcoming.length ? (
              upcoming.map((item) => (
                <button
                  className="upcoming-row"
                  key={item.id}
                  onClick={item.action}
                >
                  <span className="mini-date">
                    <strong>{Number(item.date.slice(-2))}</strong>
                    <small>{dateLabel(item.date, { month: 'short' })}</small>
                  </span>
                  <span className="event-label">
                    <strong>{item.title}</strong>
                    <small>{item.type}</small>
                  </span>
                  <ArrowRight size={15} />
                </button>
              ))
            ) : (
              <Empty>Brak terminów w najbliższych 14 dniach.</Empty>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
