import { useState } from 'react'
import { Button, Card, EmptyState, ErrorMessage, Modal, QueryBoundary, useCelebrate } from '@/shared/ui'
import type { Resolution, ResolutionCreate, ResolutionUpdate } from '../../api/types'
import { useCreateResolution, useDeleteResolution, useResolutions, useUpdateResolution } from '../../hooks/useResolutions'
import { ResolutionForm } from './ResolutionForm'
import { ResolutionList } from './ResolutionList'
import { ResolutionQuickAdd } from './ResolutionQuickAdd'
import { defaultResolutionYear } from './resolutionYear'
import { YearNavigator } from './YearNavigator'

/** Backend limits for the year of a resolution. */
const MIN_YEAR = 2000
const MAX_YEAR = 2100

type Editing = { mode: 'create' } | { mode: 'edit'; resolution: Resolution } | null

export function ResolutionsContainer() {
  const [year, setYear] = useState(() => defaultResolutionYear())
  const [editing, setEditing] = useState<Editing>(null)
  const resolutions = useResolutions(year)
  const quickAdd = useCreateResolution()
  const create = useCreateResolution()
  const edit = useUpdateResolution()
  const change = useUpdateResolution()
  const remove = useDeleteResolution()
  const celebrate = useCelebrate()

  const formMutation = editing?.mode === 'edit' ? edit : create
  const close = () => {
    setEditing(null)
    create.reset()
    edit.reset()
  }

  /** Reaching the target also achieves it, so compare the outcome instead of what was asked for. */
  const celebrateIfAchieved = (before: Resolution, after: Resolution) => {
    if (before.status === 'achieved' || after.status !== 'achieved') return
    celebrate({ title: '¡Propósito cumplido!', description: `${after.title}. ¡Lo lograste!` })
  }
  const applyChange = (resolution: Resolution, body: ResolutionUpdate) =>
    change.mutate({ id: resolution.id, body }, { onSuccess: (after) => celebrateIfAchieved(resolution, after) })

  const submit = (body: Omit<ResolutionCreate, 'year'>) => {
    if (editing?.mode === 'edit') {
      const before = editing.resolution
      edit.mutate(
        { id: before.id, body },
        {
          onSuccess: (after) => {
            close()
            celebrateIfAchieved(before, after)
          },
        },
      )
    } else create.mutate({ ...body, year }, { onSuccess: close })
  }

  return (
    <Card
      title={`Propósitos de ${year}`}
      actions={
        <>
          <YearNavigator year={year} min={MIN_YEAR} max={MAX_YEAR} onChange={setYear} />
          <Button variant="secondary" onClick={() => setEditing({ mode: 'create' })}>
            Con meta o notas
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ResolutionQuickAdd year={year} onAdd={(title) => quickAdd.mutateAsync({ year, title })} />
        <ErrorMessage error={quickAdd.error} title="No se pudo guardar el propósito" />
        <ErrorMessage error={change.error ?? remove.error} />
        <QueryBoundary query={resolutions}>
          {(list) =>
            list.length === 0 ? (
              <EmptyState
                title={`Tu ${year} está por escribirse`}
                description="Anota lo que quieres lograr, aunque sea pequeño. Podrás seguir tu avance y celebrar cada propósito cumplido."
              />
            ) : (
              <>
                <Summary resolutions={list} />
                <ResolutionList
                  resolutions={list}
                  busyId={change.isPending ? (change.variables?.id ?? null) : null}
                  onChange={applyChange}
                  onEdit={(resolution) => setEditing({ mode: 'edit', resolution })}
                  onDelete={(resolution) => remove.mutate(resolution.id)}
                />
              </>
            )
          }
        </QueryBoundary>
      </div>
      <Modal open={editing !== null} title={editing?.mode === 'edit' ? 'Editar propósito' : 'Nuevo propósito'} onClose={close}>
        {editing && (
          <ResolutionForm
            initial={editing.mode === 'edit' ? editing.resolution : undefined}
            pending={formMutation.isPending}
            error={formMutation.error}
            onSubmit={submit}
            onCancel={close}
          />
        )}
      </Modal>
    </Card>
  )
}

/** Dropped resolutions are no longer a goal, so they do not count against the total. */
function Summary({ resolutions }: { resolutions: Resolution[] }) {
  const dropped = resolutions.filter((r) => r.status === 'dropped').length
  const achieved = resolutions.filter((r) => r.status === 'achieved').length
  const total = resolutions.length - dropped
  return (
    <p className="text-sm text-ink-soft">
      <strong className="text-ink">
        {achieved} de {total} cumplidos
      </strong>
      {dropped > 0 && ` · ${dropped} ${dropped === 1 ? 'dejado' : 'dejados'}`}
    </p>
  )
}
