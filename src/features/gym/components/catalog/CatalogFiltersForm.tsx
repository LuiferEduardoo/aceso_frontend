import { Input, Select } from '@/shared/ui'
import { EQUIPMENT_OPTIONS, EXERCISE_TYPE_OPTIONS, MUSCLE_GROUP_OPTIONS, type CatalogFilters } from '../../api/types'
import { MAX_SEARCH_LENGTH } from './searchLimits'

interface CatalogFiltersFormProps {
  text: string
  filters: CatalogFilters
  onTextChange: (text: string) => void
  onFilterChange: (name: 'muscle_group' | 'equipment' | 'exercise_type', value: string) => void
}

export function CatalogFiltersForm({ text, filters, onTextChange, onFilterChange }: CatalogFiltersFormProps) {
  return (
    <form
      role="search"
      aria-label="Buscar en el catálogo"
      onSubmit={(event) => event.preventDefault()}
      className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr]"
    >
      <div className="col-span-2 lg:col-span-1">
        <Input
          label="Buscar"
          type="search"
          placeholder="Press de banca, curl…"
          maxLength={MAX_SEARCH_LENGTH}
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
        />
      </div>
      <Select
        label="Músculo"
        placeholder="Todos"
        options={MUSCLE_GROUP_OPTIONS}
        value={filters.muscle_group ?? ''}
        onChange={(event) => onFilterChange('muscle_group', event.target.value)}
      />
      <Select
        label="Equipamiento"
        placeholder="Todos"
        options={EQUIPMENT_OPTIONS}
        value={filters.equipment ?? ''}
        onChange={(event) => onFilterChange('equipment', event.target.value)}
      />
      <Select
        label="Tipo"
        placeholder="Todos"
        options={EXERCISE_TYPE_OPTIONS}
        value={filters.exercise_type ?? ''}
        onChange={(event) => onFilterChange('exercise_type', event.target.value)}
      />
    </form>
  )
}
