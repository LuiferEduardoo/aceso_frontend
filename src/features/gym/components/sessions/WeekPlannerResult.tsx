import { Link } from 'react-router'
import { Notice } from '@/shared/ui'
import type { WeekSessions, WeekSessionsCreate } from '../../api/types'
import { useRoutines } from '../../hooks/useRoutines'

interface WeekPlannerResultProps {
  result: WeekSessions
  request: WeekSessionsCreate
}

/** Says what happened to the week, or why nothing was created. */
export function WeekPlannerResult({ result, request }: WeekPlannerResultProps) {
  const created = result.created.length
  const existing = result.skipped_existing

  if (created > 0) {
    return (
      <Notice>
        {created === 1 ? 'Se creó 1 sesión.' : `Se crearon ${created} sesiones.`}
        {existing === 1 && ' 1 ya estaba en el calendario.'}
        {existing > 1 && ` ${existing} ya estaban en el calendario.`}
      </Notice>
    )
  }
  if (existing > 0) {
    return (
      <Notice tone="warning">
        No se crearon sesiones: {existing === 1 ? '1 ya estaba' : `${existing} ya estaban`} en el calendario.
      </Notice>
    )
  }
  if (request.source === 'routines') return <NoRoutineSessions />

  // Part of the target week is gone, so some sessions may exist but fall on past days.
  const partialWeek = request.not_before != null && request.not_before > result.week_start
  return (
    <Notice tone="warning">
      No se crearon sesiones: la semana anterior no tiene sesiones para copiar{partialWeek && ' de hoy en adelante'}.
    </Notice>
  )
}

function NoRoutineSessions() {
  const routines = useRoutines()
  if (routines.isPending) return null
  if (routines.data?.some((routine) => routine.weekdays.length > 0)) {
    return <Notice tone="warning">No se crearon sesiones: los días de tus rutinas ya pasaron en esta semana.</Notice>
  }
  return (
    <Notice tone="warning">
      No se crearon sesiones: {routines.isError ? 'revisa los días de la semana de tus rutinas' : 'ninguna rutina tiene días de la semana'}.{' '}
      <Link to="/gym/routines" className="font-bold underline">
        Elegir días en las rutinas
      </Link>
    </Notice>
  )
}
