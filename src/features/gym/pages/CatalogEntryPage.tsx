import { useParams } from 'react-router'
import { CatalogEntryContainer } from '../components/catalog/CatalogEntryContainer'

export function CatalogEntryPage() {
  const { catalogId = '' } = useParams()
  return <CatalogEntryContainer key={catalogId} catalogId={catalogId} />
}
