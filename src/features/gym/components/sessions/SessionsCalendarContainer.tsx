import { addMonths, format, startOfMonth } from 'date-fns'
import { es } from 'date-fns/locale/es'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { monthGrid, parseIsoDate, today } from '@/shared/lib/dates'
import { cn } from '@/shared/lib/cn'
import { Button, Card, ErrorMessage, Modal, MonthCalendar, MonthNavigator, Spinner } from '@/shared/ui'
import type { WorkoutSession } from '../../api/types'
import { useCreateSession, useSessionsInRange } from '../../hooks/useSessions'
import { NewSessionForm } from './NewSessionForm'
import { WeekPlannerContainer } from './WeekPlannerContainer'

const STATUS_STYLES: Record<WorkoutSession['status'], string> = {
  planned: 'bg-info-soft text-info-ink',
  completed: 'bg-brand-soft text-brand-ink',
  skipped: 'bg-warning-soft text-warning-ink line-through',
}

export function SessionsCalendarContainer() {
  const navigate = useNavigate()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const grid = useMemo(() => monthGrid(month), [month])
  const sessions = useSessionsInRange(grid.range)
  const create = useCreateSession()
  const [newDate, setNewDate] = useState<string | null>(null)

  const byDay = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>()
    for (const session of sessions.data ?? []) {
      map.set(session.scheduled_date, [...(map.get(session.scheduled_date) ?? []), session])
    }
    return map
  }, [sessions.data])

  const showSessions = ([first]: WorkoutSession[]) => {
    // The grid shows whole weeks, so one visible day means the whole week is visible.
    const visible = first.scheduled_date >= grid.range.from && first.scheduled_date <= grid.range.to
    if (!visible) setMonth(startOfMonth(parseIsoDate(first.scheduled_date)))
  }

  const closeNew = () => {
    setNewDate(null)
    create.reset()
  }

  return (
    <Card
      title="Sesiones"
      actions={
        <>
          <MonthNavigator
            month={month}
            onPrevious={() => setMonth((m) => addMonths(m, -1))}
            onNext={() => setMonth((m) => addMonths(m, 1))}
            onToday={() => setMonth(startOfMonth(new Date()))}
          />
          <Button onClick={() => setNewDate(today())}>Nueva sesión</Button>
        </>
      }
    >
      <WeekPlannerContainer onCreated={showSessions} />
      <ErrorMessage error={sessions.error} />
      {sessions.isPending && <Spinner />}
      <MonthCalendar
        month={month}
        days={grid.days}
        onDayClick={setNewDate}
        dayLabel={(day) => `Añadir el ${format(day, "d 'de' MMMM", { locale: es })}`}
        renderDay={(iso) =>
          (byDay.get(iso) ?? []).map((session) => (
            <Link
              key={session.id}
              to={`/gym/sessions/${session.id}`}
              className={cn('truncate rounded-lg px-1.5 py-0.5 text-xs', STATUS_STYLES[session.status])}
            >
              {session.routine_id ? 'Rutina' : 'Entreno'} · {session.exercises.length} ej.
            </Link>
          ))
        }
      />
      <Modal open={newDate !== null} title="Nueva sesión" onClose={closeNew}>
        {newDate && (
          <NewSessionForm
            defaultDate={newDate}
            pending={create.isPending}
            error={create.error}
            onCancel={closeNew}
            onSubmit={(values) =>
              create.mutate(
                { ...values, status: 'planned', exercises: [] },
                { onSuccess: (session) => navigate(`/gym/sessions/${session.id}`) },
              )
            }
          />
        )}
      </Modal>
    </Card>
  )
}
