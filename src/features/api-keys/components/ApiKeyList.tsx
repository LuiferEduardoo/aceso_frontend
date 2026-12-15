import { formatDate, formatDateTime } from '@/shared/lib/format'
import { useExitingItems } from '@/shared/lib/useExitingItems'
import { Badge, Button, ConfirmButton, EmptyState, ErrorMessage } from '@/shared/ui'
import { prefersReducedMotion } from '@/shared/ui/celebration'
import type { ApiKey } from '../api/apiKeysApi'
import { useRevokeApiKey } from '../hooks/useApiKeys'
import { describeApiKeyError } from '../model/errors'
import { isExpired } from '../model/expiry'
import { grantLabel, groupScopes, type ModuleGrant } from '../model/scopes'

/** `.row-exit[data-leaving]` animation length in `index.css`; keep in sync. */
const ROW_EXIT_MS = 220

const GRANT_TONE = (grant: ModuleGrant) => (grant.read && grant.write ? 'success' : grant.read ? 'info' : 'warning')

interface ApiKeyListProps {
  keys: ApiKey[]
  onEdit: (key: ApiKey) => void
}

export function ApiKeyList({ keys, onEdit }: ApiKeyListProps) {
  const revoke = useRevokeApiKey()
  const entries = useExitingItems(keys, (key) => key.id, prefersReducedMotion() ? 0 : ROW_EXIT_MS)

  return (
    <div className="flex flex-col gap-3">
      {revoke.error && <ErrorMessage error={describeApiKeyError(revoke.error).error} />}
      {entries.length === 0 ? (
        <EmptyState
          title="Aún no tienes claves"
          description="Crea una para conectar scripts, automatizaciones u otras apps con permisos limitados."
        />
      ) : (
        <ul aria-label="Claves de API" className="stagger flex flex-col gap-3">
          {entries.map(({ item, leaving }) => (
            <ApiKeyRow
              key={item.id}
              apiKey={item}
              leaving={leaving}
              revoking={revoke.isPending && revoke.variables === item.id}
              onEdit={() => onEdit(item)}
              onRevoke={() => revoke.mutate(item.id)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

interface ApiKeyRowProps {
  apiKey: ApiKey
  leaving: boolean
  revoking: boolean
  onEdit: () => void
  onRevoke: () => void
}

function ApiKeyRow({ apiKey, leaving, revoking, onEdit, onRevoke }: ApiKeyRowProps) {
  const expired = isExpired(apiKey.expires_at)

  return (
    <li
      data-leaving={leaving || undefined}
      inert={leaving}
      aria-hidden={leaving || undefined}
      className="row-exit flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="truncate font-semibold text-ink">{apiKey.name}</h3>
          <code className="font-mono text-xs text-ink-muted">{`aceso_${apiKey.prefix}_…`}</code>
        </div>
        <ul aria-label={`Permisos de ${apiKey.name}`} className="flex flex-wrap gap-1.5">
          {groupScopes(apiKey.scopes).map((grant) => (
            <li key={grant.module}>
              <Badge tone={GRANT_TONE(grant)}>{grantLabel(grant)}</Badge>
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
          <dt className="text-ink-muted">Creada</dt>
          <dd className="text-ink-soft">{formatDate(apiKey.created_at)}</dd>
          <dt className="text-ink-muted">Último uso</dt>
          <dd className="text-ink-soft">{apiKey.last_used_at ? formatDateTime(apiKey.last_used_at) : 'Nunca usada'}</dd>
          <dt className="text-ink-muted">Vencimiento</dt>
          <dd className="flex flex-wrap items-center gap-1.5 text-ink-soft">
            {apiKey.expires_at ? formatDate(apiKey.expires_at) : 'Sin vencimiento'}
            {expired && <Badge tone="warning">Vencida</Badge>}
          </dd>
        </dl>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={onEdit} aria-label={`Editar ${apiKey.name}`}>
          Editar
        </Button>
        <ConfirmButton onConfirm={onRevoke} confirmLabel="Sí, revocar" loading={revoking} aria-label={`Revocar ${apiKey.name}`}>
          Revocar
        </ConfirmButton>
      </div>
    </li>
  )
}
