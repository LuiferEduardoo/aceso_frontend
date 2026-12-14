import { formatDate, formatDateTime } from '@/shared/lib/format'
import { cn } from '@/shared/lib/cn'
import { Badge, Button, ConfirmButton } from '@/shared/ui'
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, type Task, type TaskStatus } from '../../api/types'

const STATUS_TONES: Record<TaskStatus, 'neutral' | 'success' | 'warning' | 'info'> = {
  todo: 'neutral',
  in_progress: 'info',
  done: 'success',
  cancelled: 'warning',
}

interface TaskListProps {
  tasks: Task[]
  busyId: number | null
  /** Task completed in this session: its check mark gets a small pop. */
  justCompletedId?: number | null
  onComplete: (task: Task, done: boolean) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskList({ tasks, busyId, justCompletedId = null, onComplete, onEdit, onDelete }: TaskListProps) {
  return (
    <ul className="stagger flex flex-col gap-2.5">
      {tasks.map((task) => {
        const done = task.status === 'done'
        return (
          <li
            key={task.id}
            className={cn(
              'hover-lift flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition-colors duration-300 motion-reduce:transition-none',
              done ? 'border-brand-line bg-brand-soft/40' : 'border-line bg-surface-raised hover:border-line-strong',
            )}
          >
            <div className="flex min-w-0 items-start gap-3">
              <CheckMark done={done} pop={done && task.id === justCompletedId} />
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  {/* The strike-through is a background line, so it can draw in when the task is completed. */}
                  <span
                    className={cn(
                      'bg-[linear-gradient(currentColor,currentColor)] bg-[position:0_55%] bg-no-repeat font-semibold transition-[background-size,color] duration-500 ease-out motion-reduce:transition-none',
                      done ? 'bg-[length:100%_2px] text-ink-muted' : 'bg-[length:0%_2px] text-ink',
                    )}
                  >
                    {task.title}
                  </span>
                  <Badge tone={STATUS_TONES[task.status]}>{TASK_STATUS_LABELS[task.status]}</Badge>
                  <Badge>Prioridad {TASK_PRIORITY_LABELS[task.priority].toLowerCase()}</Badge>
                </div>
                <p className="text-sm text-ink-muted">
                  {task.due_date && `Vence ${formatDate(task.due_date)}`}
                  {task.due_date && task.scheduled_start && ' · '}
                  {task.scheduled_start && `${formatDateTime(task.scheduled_start)} → ${formatDateTime(task.scheduled_end)}`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={done ? 'ghost' : 'primary'} loading={busyId === task.id} onClick={() => onComplete(task, !done)}>
                {done ? 'Reabrir' : 'Completar'}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => onEdit(task)}>
                Editar
              </Button>
              <ConfirmButton onConfirm={() => onDelete(task)}>Eliminar</ConfirmButton>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** Decorative status circle; the status itself is conveyed by the badge text. */
function CheckMark({ done, pop }: { done: boolean; pop: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-300 motion-reduce:transition-none',
        done ? 'border-brand bg-brand text-on-brand' : 'border-line-strong',
      )}
    >
      {done && (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn('size-3.5', pop && 'animate-check-pop motion-reduce:animate-none')}
        >
          <path d="m5 10.5 3.2 3L15 7" />
        </svg>
      )}
    </span>
  )
}
