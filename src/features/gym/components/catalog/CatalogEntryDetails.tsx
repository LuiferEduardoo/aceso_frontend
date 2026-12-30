import type { ReactNode } from 'react'
import { Badge, Card } from '@/shared/ui'
import { EQUIPMENT_LABELS, EXERCISE_TYPE_LABELS, MUSCLE_GROUP_LABELS, type CatalogEntry } from '../../api/types'
import { ExerciseAnimation } from './ExerciseAnimation'
import { ExerciseInstructions } from './ExerciseInstructions'
import { EntryCredits } from './EntryCredits'

export function CatalogEntryDetails({ entry, actions }: { entry: CatalogEntry; actions: ReactNode }) {
  const machineMade = entry.machine_name || entry.machine_instructions
  return (
    <Card title={entry.name}>
      <div className="grid gap-6 md:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <ExerciseAnimation images={entry.images} name={entry.name} className="mx-auto max-w-sm" />
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap gap-1">
            <Badge tone="info">{MUSCLE_GROUP_LABELS[entry.muscle_group]}</Badge>
            <Badge>{EQUIPMENT_LABELS[entry.equipment]}</Badge>
            <Badge tone="success">{EXERCISE_TYPE_LABELS[entry.exercise_type]}</Badge>
          </div>
          {entry.secondary_muscles.length > 0 && (
            <p className="text-sm text-ink-muted">
              Secundarios: {entry.secondary_muscles.map((muscle) => MUSCLE_GROUP_LABELS[muscle]).join(', ')}
            </p>
          )}
          {actions}
          {entry.instructions && (
            <section>
              <h3 className="mb-2 font-semibold">Instrucciones</h3>
              <ExerciseInstructions text={entry.instructions} />
            </section>
          )}
          {machineMade && (
            <p className="text-xs text-ink-muted">
              Texto en español traducido o redactado con ayuda de IA; puede tener errores.
            </p>
          )}
          <EntryCredits credits={entry.credits} hasImages={entry.images !== null} />
        </div>
      </div>
    </Card>
  )
}
