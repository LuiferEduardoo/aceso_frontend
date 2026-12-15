import type { Scope } from '../api/apiKeysApi'

export type ScopeModule = 'gym' | 'health' | 'running' | 'planner'
export type ScopeAccess = 'read' | 'write'

export const SCOPE_MODULES: ReadonlyArray<{ id: ScopeModule; label: string }> = [
  { id: 'gym', label: 'Gimnasio' },
  { id: 'health', label: 'Salud' },
  { id: 'running', label: 'Running' },
  { id: 'planner', label: 'Planificador' },
]

export const SCOPE_ACCESS: ReadonlyArray<{ id: ScopeAccess; label: string }> = [
  { id: 'read', label: 'Lectura' },
  { id: 'write', label: 'Escritura' },
]

export const ALL_SCOPES = [
  'gym:read',
  'gym:write',
  'health:read',
  'health:write',
  'running:read',
  'running:write',
  'planner:read',
  'planner:write',
] as const satisfies readonly Scope[]

export const READ_ONLY_SCOPES: Scope[] = SCOPE_MODULES.map(({ id }) => scopeOf(id, 'read'))

export function scopeOf(module: ScopeModule, access: ScopeAccess): Scope {
  return `${module}:${access}`
}

export interface ModuleGrant {
  module: ScopeModule
  label: string
  read: boolean
  write: boolean
}

/** One entry per module that has at least one scope, in display order. */
export function groupScopes(scopes: readonly Scope[]): ModuleGrant[] {
  return SCOPE_MODULES.map(({ id, label }) => ({
    module: id,
    label,
    read: scopes.includes(scopeOf(id, 'read')),
    write: scopes.includes(scopeOf(id, 'write')),
  })).filter((grant) => grant.read || grant.write)
}

export function grantLabel({ label, read, write }: ModuleGrant): string {
  if (read && write) return `${label}: Lectura y escritura`
  return `${label}: ${read ? 'Lectura' : 'Escritura'}`
}

/** Modules granted `write` without `read` (write does not imply read). */
export function writeOnlyModules(scopes: readonly Scope[]): string[] {
  return groupScopes(scopes)
    .filter((grant) => grant.write && !grant.read)
    .map((grant) => grant.label)
}

/** Keeps the canonical order so payloads and comparisons are stable. */
export function sortScopes(scopes: readonly Scope[]): Scope[] {
  return ALL_SCOPES.filter((scope) => scopes.includes(scope))
}
