import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'
import { Button, Card, EmptyState, ErrorMessage, QueryBoundary } from '@/shared/ui'
import { EQUIPMENT, EXERCISE_TYPES, MUSCLE_GROUPS, type CatalogFilters } from '../../api/types'
import { useCatalogSearch } from '../../hooks/useCatalog'
import { CatalogFiltersForm } from './CatalogFiltersForm'
import { CatalogGrid } from './CatalogGrid'
import { MAX_SEARCH_LENGTH, SEARCH_DELAY_MS } from './searchLimits'

/** A known value of a URL parameter; anything else is ignored. */
function choice<T extends string>(params: URLSearchParams, name: string, values: readonly T[]): T | undefined {
  return values.find((value) => value === params.get(name))
}

/** The search is mirrored to the URL, so going back from an exercise returns to the same results. */
export function CatalogContainer() {
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(() => (params.get('q') ?? '').slice(0, MAX_SEARCH_LENGTH))
  const [choices, setChoices] = useState<Omit<CatalogFilters, 'q'>>(() => ({
    muscle_group: choice(params, 'muscle_group', MUSCLE_GROUPS),
    equipment: choice(params, 'equipment', EQUIPMENT),
    exercise_type: choice(params, 'exercise_type', EXERCISE_TYPES),
  }))
  const query = useDebouncedValue(text.trim(), SEARCH_DELAY_MS)
  const filters: CatalogFilters = { q: query || undefined, ...choices }
  const catalog = useCatalogSearch(filters)

  // Written whole from the state: separate updates of single parameters could overwrite each other.
  const search = new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString()
  const urlSearch = params.toString()
  useEffect(() => {
    if (search !== urlSearch) setParams(search, { replace: true })
  }, [search, urlSearch, setParams])

  // A failed "load more" must not replace the entries already on screen.
  const firstLoad = { isPending: catalog.isPending, data: catalog.data, error: catalog.data ? null : catalog.error }

  return (
    <div className="flex flex-col gap-4">
      <Link to="/gym/exercises" className="self-start text-sm text-brand-ink underline">
        ← Ejercicios
      </Link>
      <Card
        title="Catálogo"
        actions={
          <Link to="/gym/exercises/catalog/credits" className="text-sm text-brand-ink underline">
            Créditos y licencias
          </Link>
        }
      >
        <CatalogFiltersForm
          text={text}
          filters={filters}
          onTextChange={setText}
          onFilterChange={(name, value) => setChoices((current) => ({ ...current, [name]: value || undefined }))}
        />
        <QueryBoundary query={firstLoad}>
          {({ items, total }) =>
            items.length === 0 ? (
              <EmptyState
                title="No hay ejercicios con esa búsqueda"
                description="Prueba con menos palabras o quita algún filtro."
              />
            ) : (
              <div
                aria-busy={catalog.isPlaceholderData}
                className={catalog.isPlaceholderData ? 'flex flex-col gap-4 opacity-60' : 'flex flex-col gap-4'}
              >
                <p role="status" className="text-sm text-ink-muted">
                  {total === 1 ? '1 ejercicio' : `${total} ejercicios`}
                </p>
                <CatalogGrid items={items} />
                <ErrorMessage error={catalog.error} title="No se pudieron cargar más ejercicios" />
                {catalog.hasNextPage && (
                  <Button
                    variant="secondary"
                    className="self-center"
                    loading={catalog.isFetchingNextPage}
                    onClick={() => void catalog.fetchNextPage()}
                  >
                    Cargar más
                  </Button>
                )}
              </div>
            )
          }
        </QueryBoundary>
      </Card>
    </div>
  )
}
