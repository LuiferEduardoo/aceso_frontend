import { useState } from 'react'
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue'
import { Button, ErrorMessage, Input, QueryBoundary } from '@/shared/ui'
import { EQUIPMENT_LABELS, MUSCLE_GROUP_LABELS, type CatalogItem } from '../../api/types'
import { useCatalogSearch } from '../../hooks/useCatalog'
import { CatalogImage } from './CatalogImage'
import { ImagePlaceholder } from './ImagePlaceholder'
import { MAX_SEARCH_LENGTH, SEARCH_DELAY_MS } from './searchLimits'

const PICKER_PAGE_SIZE = 10

interface CatalogPickerProps {
  initialText: string
  currentId: string | null
  disabled: boolean
  onPick: (item: CatalogItem) => void
}

/** Compact catalog search to choose one entry; it can live inside another form. */
export function CatalogPicker({ initialText, currentId, disabled, onPick }: CatalogPickerProps) {
  const [text, setText] = useState(initialText)
  const query = useDebouncedValue(text.trim(), SEARCH_DELAY_MS)
  const catalog = useCatalogSearch({ q: query || undefined }, PICKER_PAGE_SIZE)
  const firstLoad = { isPending: catalog.isPending, data: catalog.data, error: catalog.data ? null : catalog.error }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-surface-muted/50 p-3">
      <Input
        label="Buscar en el catálogo"
        type="search"
        maxLength={MAX_SEARCH_LENGTH}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // Enter would submit the exercise form this picker is in.
          if (event.key === 'Enter') event.preventDefault()
        }}
      />
      <QueryBoundary query={firstLoad}>
        {({ items }) =>
          items.length === 0 ? (
            <p role="status" className="text-sm text-ink-muted">
              No hay resultados. Prueba con menos palabras.
            </p>
          ) : (
            <ul aria-label="Resultados del catálogo" className="flex flex-col divide-y divide-line">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2">
                  <div className="size-14 shrink-0 rounded-xl bg-illustration p-1">
                    <CatalogImage
                      path={item.images?.thumb_url}
                      alt=""
                      loading="lazy"
                      className="size-full object-contain"
                      fallback={<ImagePlaceholder className="size-full" />}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium break-words">{item.name}</p>
                    <p className="text-xs text-ink-muted">
                      {MUSCLE_GROUP_LABELS[item.muscle_group]} · {EQUIPMENT_LABELS[item.equipment]}
                    </p>
                  </div>
                  {item.id === currentId ? (
                    <span className="text-xs font-semibold text-brand-ink">Actual</span>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={disabled}
                      aria-label={`Usar ${item.name}`}
                      onClick={() => onPick(item)}
                    >
                      Usar
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
      <ErrorMessage error={catalog.data ? catalog.error : null} title="No se pudo actualizar la búsqueda" />
      {catalog.hasNextPage && (
        <Button
          size="sm"
          variant="ghost"
          loading={catalog.isFetchingNextPage}
          onClick={() => void catalog.fetchNextPage()}
        >
          Cargar más
        </Button>
      )}
    </div>
  )
}
