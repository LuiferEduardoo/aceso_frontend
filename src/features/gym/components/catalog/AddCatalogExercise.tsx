import { useState } from 'react'
import { Button, ButtonLink, ErrorMessage, Input } from '@/shared/ui'
import type { CatalogEntry } from '../../api/types'
import { isConflict, useAddCatalogExercise } from '../../hooks/useCatalog'

/** Container: adds the entry to the user's exercises, asking for another name if it is taken. */
export function AddCatalogExercise({ entry }: { entry: CatalogEntry }) {
  const add = useAddCatalogExercise()
  const [name, setName] = useState(entry.name)

  if (entry.linked_exercise) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p role="status" className="text-sm font-semibold text-brand-ink">
          ✓ Ya en tus ejercicios
        </p>
        <ButtonLink size="sm" to={`/gym/exercises/${entry.linked_exercise.id}/history`}>
          Ver {entry.linked_exercise.name}
        </ButtonLink>
      </div>
    )
  }

  if (isConflict(add.error)) {
    const taken = add.variables?.name ?? entry.name
    const newName = name.trim()
    return (
      <form
        noValidate
        className="flex flex-col items-start gap-3 rounded-2xl border border-line p-3"
        onSubmit={(event) => {
          event.preventDefault()
          if (newName) add.mutate({ id: entry.id, name: newName })
        }}
      >
        <p role="alert" className="text-sm">
          Ya tienes un ejercicio llamado «{taken}». Elige otro nombre, o edita ese ejercicio para ponerle esta
          animación.
        </p>
        <div className="w-full">
          <Input label="Nombre" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <Button type="submit" disabled={!newName || newName === taken}>
          Agregar con este nombre
        </Button>
      </form>
    )
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <Button loading={add.isPending} onClick={() => add.mutate({ id: entry.id })}>
        Agregar a mis ejercicios
      </Button>
      <ErrorMessage error={add.error} title="No se pudo agregar el ejercicio" />
    </div>
  )
}
