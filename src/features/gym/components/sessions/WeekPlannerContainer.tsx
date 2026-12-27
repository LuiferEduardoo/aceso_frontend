import { useState } from 'react'
import { shiftWeeks, startOfIsoWeek, today } from '@/shared/lib/dates'
import { ErrorMessage } from '@/shared/ui'
import type { WeekSource, WorkoutSession } from '../../api/types'
import { useAddWeekSessions } from '../../hooks/useSessions'
import { WeekPlannerBar } from './WeekPlannerBar'
import { WeekPlannerResult } from './WeekPlannerResult'

interface WeekPlannerContainerProps {
  onCreated: (sessions: WorkoutSession[]) => void
}

export function WeekPlannerContainer({ onCreated }: WeekPlannerContainerProps) {
  const [selectedWeek, setSelectedWeek] = useState(() => startOfIsoWeek(today()))
  const addWeek = useAddWeekSessions()

  // Past weeks cannot be planned; also covers a page left open until the next week.
  const currentWeek = startOfIsoWeek(today())
  const weekStart = selectedWeek < currentWeek ? currentWeek : selectedWeek

  const changeWeek = (weeks: number) => {
    setSelectedWeek(shiftWeeks(weekStart, weeks))
    addWeek.reset()
  }

  const add = (source: WeekSource) =>
    addWeek.mutate(
      { week_start: weekStart, source, not_before: today() },
      { onSuccess: ({ created }) => created.length > 0 && onCreated(created) },
    )

  return (
    <div className="mb-4 flex flex-col gap-2">
      <WeekPlannerBar
        weekStart={weekStart}
        canGoBack={weekStart > currentWeek}
        pendingSource={addWeek.isPending ? addWeek.variables.source : null}
        onPrevious={() => changeWeek(-1)}
        onNext={() => changeWeek(1)}
        onAdd={add}
      />
      <ErrorMessage error={addWeek.error} title="No se pudo agregar la semana" />
      {addWeek.isSuccess && <WeekPlannerResult result={addWeek.data} request={addWeek.variables} />}
    </div>
  )
}
