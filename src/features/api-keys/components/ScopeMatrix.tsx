import { useId } from 'react'
import { Button } from '@/shared/ui'
import type { Scope } from '../api/apiKeysApi'
import { ALL_SCOPES, READ_ONLY_SCOPES, SCOPE_ACCESS, SCOPE_MODULES, scopeOf, sortScopes, writeOnlyModules } from '../model/scopes'

interface ScopeMatrixProps {
  value: readonly Scope[]
  onChange: (scopes: Scope[]) => void
  error?: string
}

function joinSpanish(items: string[]): string {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`
}

/** Modules × access permissions grid, with "read only" and "full access" presets. */
export function ScopeMatrix({ value, onChange, error }: ScopeMatrixProps) {
  const hintId = useId()
  const errorId = useId()
  const writeOnly = writeOnlyModules(value)

  const toggle = (scope: Scope) =>
    onChange(sortScopes(value.includes(scope) ? value.filter((item) => item !== scope) : [...value, scope]))

  const describedBy = [writeOnly.length > 0 && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <fieldset aria-describedby={describedBy} className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold text-ink-soft">Permisos</legend>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange([...READ_ONLY_SCOPES])}>
          Solo lectura
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange([...ALL_SCOPES])}>
          Acceso total
        </Button>
      </div>
      <table className="w-full overflow-hidden rounded-xl border border-line text-sm">
        <caption className="sr-only">Permisos por módulo</caption>
        <thead className="bg-surface-muted text-ink-soft">
          <tr>
            <th scope="col" className="px-3 py-2 text-left font-semibold">
              Módulo
            </th>
            {SCOPE_ACCESS.map((access) => (
              <th key={access.id} scope="col" className="w-24 px-3 py-2 text-center font-semibold">
                {access.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SCOPE_MODULES.map((module) => (
            <tr key={module.id} className="border-t border-line">
              <th scope="row" className="px-3 py-2 text-left font-medium text-ink">
                {module.label}
              </th>
              {SCOPE_ACCESS.map((access) => {
                const scope = scopeOf(module.id, access.id)
                return (
                  <td key={access.id} className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${module.label}: ${access.label}`}
                      checked={value.includes(scope)}
                      onChange={() => toggle(scope)}
                      className="size-4 rounded accent-brand"
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {writeOnly.length > 0 && (
        <p id={hintId} className="slide-in text-xs text-warning-ink">
          Escritura no incluye lectura: en {joinSpanish(writeOnly)} la clave podrá crear y modificar datos, pero no
          consultarlos. Marca también Lectura si la necesita.
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger-ink">
          {error}
        </p>
      )}
    </fieldset>
  )
}
