import { Link } from 'react-router'
import { Badge } from '@/shared/ui'
import { EQUIPMENT_LABELS, MUSCLE_GROUP_LABELS, type CatalogItem } from '../../api/types'
import { CatalogImage } from './CatalogImage'
import { ImagePlaceholder } from './ImagePlaceholder'

export function CatalogGrid({ items }: { items: CatalogItem[] }) {
  return (
    <ul aria-label="Ejercicios del catálogo" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            to={`/gym/exercises/catalog/${item.id}`}
            state={{ fromCatalog: true }}
            className="hover-lift flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised"
          >
            <div className="relative aspect-square bg-illustration">
              <CatalogImage
                path={item.images?.card_url}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-contain p-2"
                fallback={<ImagePlaceholder className="absolute inset-0" />}
              />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-3">
              <p className="text-sm font-semibold break-words">{item.name}</p>
              <div className="mt-auto flex flex-wrap gap-1">
                <Badge tone="info">{MUSCLE_GROUP_LABELS[item.muscle_group]}</Badge>
                <Badge>{EQUIPMENT_LABELS[item.equipment]}</Badge>
                {item.linked_exercise && <Badge tone="success">Ya en tus ejercicios</Badge>}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
