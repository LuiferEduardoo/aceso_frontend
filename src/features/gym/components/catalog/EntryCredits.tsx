import { Link } from 'react-router'
import type { CatalogCredit, CatalogSource } from '../../api/types'
import { ExternalLink } from './ExternalLink'
import { LicenseLink } from './LicenseLink'

const COVERS_LABELS: Record<CatalogCredit['covers'][number], string> = {
  name: 'nombre',
  instructions: 'instrucciones',
}

function Source({ source }: { source: CatalogSource }) {
  return (
    <>
      <ExternalLink href={source.url}>{source.author}</ExternalLink> (<LicenseLink id={source.license} />)
    </>
  )
}

/** Who made the texts and images of one entry, as their licences require. */
export function EntryCredits({ credits, hasImages }: { credits: CatalogCredit[]; hasImages: boolean }) {
  return (
    <section aria-label="Créditos" className="border-t border-line pt-3 text-xs text-ink-muted">
      <ul className="flex flex-col gap-1">
        {credits.map((credit) => (
          <li key={credit.covers.join()} className="first-letter:uppercase">
            {credit.covers.map((text) => COVERS_LABELS[text]).join(' e ')}: <Source source={credit.work} />
            {credit.based_on && (
              <>
                , a partir de <Source source={credit.based_on} />
              </>
            )}
          </li>
        ))}
        {hasImages && (
          <li>
            Imágenes: gym-week, a partir de Z-Anatomy y BodyParts3D (<LicenseLink id="CC-BY-SA-4.0" />)
          </li>
        )}
      </ul>
      <p className="mt-2">
        Datos adaptados para Aceso.{' '}
        <Link to="/gym/exercises/catalog/credits" className="text-brand-ink underline">
          Créditos y licencias
        </Link>
      </p>
    </section>
  )
}
