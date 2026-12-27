import { useState, type FormEvent } from 'react'
import { Button, Input } from '@/shared/ui'
import type { HistoryFilters } from '../../api/types'

const EMPTY = { from: '', to: '' }

/** Unlike `DateRangePicker`, both dates are optional: history has no default range. */
export function HistoryFiltersForm({ onChange }: { onChange: (filters: HistoryFilters) => void }) {
  const [draft, setDraft] = useState(EMPTY)
  const [error, setError] = useState<string>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.from && draft.to && draft.from > draft.to) {
      return setError('"Desde" debe ser igual o anterior a "Hasta".')
    }
    setError(undefined)
    onChange({ from: draft.from || undefined, to: draft.to || undefined })
  }

  const clear = () => {
    setDraft(EMPTY)
    setError(undefined)
    onChange({})
  }

  return (
    <form onSubmit={submit} className="mb-5 flex flex-wrap items-end gap-2" aria-label="Filtrar historial por fecha">
      <Input label="Desde" type="date" value={draft.from} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} />
      <Input label="Hasta" type="date" value={draft.to} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} />
      <Button type="submit" variant="secondary">
        Aplicar
      </Button>
      <Button variant="ghost" onClick={clear}>
        Limpiar
      </Button>
      {error && (
        <p role="alert" className="w-full text-xs text-danger-ink">
          {error}
        </p>
      )}
    </form>
  )
}
