import { useState } from 'react'
import { Button, Card, Modal, QueryBoundary } from '@/shared/ui'
import type { ApiKey } from '../api/apiKeysApi'
import { useApiKeys } from '../hooks/useApiKeys'
import { ApiKeyList } from './ApiKeyList'
import { CreateApiKeyDialog } from './CreateApiKeyDialog'
import { EditApiKeyDialog } from './EditApiKeyDialog'

/** "Accesos por API" card for the settings page: list, create, edit and revoke API keys. */
export function ApiKeysCard() {
  const keys = useApiKeys()
  const [createOpen, setCreateOpen] = useState(false)
  // Remounts the create dialog on every open, so no reveal state survives a quick reopen.
  const [createSession, setCreateSession] = useState(0)
  const [revealing, setRevealing] = useState(false)
  const [editing, setEditing] = useState<ApiKey | null>(null)
  const [editOpen, setEditOpen] = useState(false)

  const openCreate = () => {
    setRevealing(false)
    setCreateSession((session) => session + 1)
    setCreateOpen(true)
  }

  const openEdit = (key: ApiKey) => {
    setEditing(key)
    setEditOpen(true)
  }

  return (
    <>
      <Card
        title="Accesos por API"
        actions={
          <Button size="sm" onClick={openCreate}>
            Nueva clave
          </Button>
        }
      >
        <p className="mb-4 max-w-prose text-sm text-ink-muted">
          Estas claves permiten que herramientas externas (scripts, automatizaciones u otras apps) accedan a tu cuenta
          con permisos limitados. Envíalas en la cabecera <code className="font-mono text-ink-soft">X-API-Key</code>.
        </p>
        <QueryBoundary query={keys}>{(data) => <ApiKeyList keys={data} onEdit={openEdit} />}</QueryBoundary>
      </Card>

      <Modal
        open={createOpen}
        title={revealing ? 'Clave creada' : 'Nueva clave de API'}
        dismissible={!revealing}
        onClose={() => setCreateOpen(false)}
      >
        <CreateApiKeyDialog
          key={createSession}
          onCreated={() => setRevealing(true)}
          onDone={() => setCreateOpen(false)}
        />
      </Modal>

      <Modal open={editOpen} title="Editar clave de API" onClose={() => setEditOpen(false)}>
        {editing && <EditApiKeyDialog key={editing.id} apiKey={editing} onDone={() => setEditOpen(false)} />}
      </Modal>
    </>
  )
}
