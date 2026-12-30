import { cn } from '@/shared/lib/cn'
import { Badge, Button, ConfirmButton } from '@/shared/ui'
import { RESOLUTION_STATUS_LABELS, type Resolution, type ResolutionStatus, type ResolutionUpdate } from '../../api/types'
import { ResolutionProgress } from './ResolutionProgress'

const STATUS_TONES: Record<ResolutionStatus, 'neutral' | 'success' | 'info'> = {
  active: 'info',
  achieved: 'success',
  dropped: 'neutral',
}

interface ResolutionListProps {
  resolutions: Resolution[]
  busyId: number | null
  onChange: (resolution: Resolution, changes: ResolutionUpdate) => void
  onEdit: (resolution: Resolution) => void
  onDelete: (resolution: Resolution) => void
}

export function ResolutionList({ resolutions, busyId, onChange, onEdit, onDelete }: ResolutionListProps) {
  return (
    <ul aria-label="Propósitos" className="stagger flex flex-col gap-2.5">
      {resolutions.map((resolution) => {
        const { id, title, notes, status, target_value: target } = resolution
        const active = status === 'active'
        const busy = busyId === id
        return (
          <li
            key={id}
            className={cn(
              'flex flex-col gap-3 rounded-2xl border p-4 transition-colors duration-300 motion-reduce:transition-none',
              status === 'achieved' ? 'border-brand-line bg-brand-soft/40' : 'border-line bg-surface-raised',
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 basis-60">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className={cn('min-w-0 font-semibold break-words', status === 'dropped' ? 'text-ink-muted' : 'text-ink')}>{title}</h3>
                  <Badge tone={STATUS_TONES[status]}>{RESOLUTION_STATUS_LABELS[status]}</Badge>
                </div>
                {notes && <p className="mt-1 text-sm break-words whitespace-pre-line text-ink-muted">{notes}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {active ? (
                  <>
                    <Button size="sm" loading={busy} aria-label={`Marcar como cumplido: ${title}`} onClick={() => onChange(resolution, { status: 'achieved' })}>
                      Cumplido
                    </Button>
                    <Button size="sm" variant="ghost" disabled={busy} aria-label={`Dejar: ${title}`} onClick={() => onChange(resolution, { status: 'dropped' })}>
                      Dejar
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" loading={busy} aria-label={`Retomar: ${title}`} onClick={() => onChange(resolution, { status: 'active' })}>
                    Retomar
                  </Button>
                )}
                <Button size="sm" variant="secondary" aria-label={`Editar: ${title}`} onClick={() => onEdit(resolution)}>
                  Editar
                </Button>
                <ConfirmButton aria-label={`Eliminar: ${title}`} onConfirm={() => onDelete(resolution)}>
                  Eliminar
                </ConfirmButton>
              </div>
            </div>
            {target != null && (
              <ResolutionProgress
                resolution={resolution}
                target={target}
                pending={busy}
                onSave={active ? (value) => onChange(resolution, { current_value: value }) : undefined}
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}
