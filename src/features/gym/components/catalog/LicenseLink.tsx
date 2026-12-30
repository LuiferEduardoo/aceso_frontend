import { ExternalLink } from './ExternalLink'
import { licenseOf } from './licenses'

export function LicenseLink({ id }: { id: string }) {
  const { label, url } = licenseOf(id)
  return url ? <ExternalLink href={url}>{label}</ExternalLink> : <>{label}</>
}
