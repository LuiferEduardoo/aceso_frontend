import { Link, useLocation, useNavigate } from 'react-router'
import { QueryBoundary } from '@/shared/ui'
import { useCatalogEntry } from '../../hooks/useCatalog'
import { AddCatalogExercise } from './AddCatalogExercise'
import { CatalogEntryDetails } from './CatalogEntryDetails'

export function CatalogEntryContainer({ catalogId }: { catalogId: string }) {
  const entry = useCatalogEntry(catalogId)
  const navigate = useNavigate()
  const location = useLocation()
  const fromCatalog = Boolean((location.state as { fromCatalog?: boolean } | null)?.fromCatalog)

  return (
    <div className="flex flex-col gap-4">
      <Link
        to="/gym/exercises/catalog"
        className="self-start text-sm text-brand-ink underline"
        onClick={(event) => {
          // Coming from the grid, go back to the same search; opened directly, follow the link.
          if (!fromCatalog || event.ctrlKey || event.metaKey || event.shiftKey) return
          event.preventDefault()
          void navigate(-1)
        }}
      >
        ← Catálogo
      </Link>
      <QueryBoundary query={entry}>
        {(data) => <CatalogEntryDetails entry={data} actions={<AddCatalogExercise entry={data} />} />}
      </QueryBoundary>
    </div>
  )
}
