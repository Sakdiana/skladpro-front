import { ClipboardList, Layers, Pencil, Settings, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { lookupsApi, requestTypesApi } from '@/api'
import { keys, useApiMutation, useLookup, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination } from '@/components/ui/Table'

const inv = [keys.requestTypes, ['lookup', 'request-types']]

function SettingsModal({ type, onClose }) {
  const { data: stages } = useLookup('stages', lookupsApi.stageOptions)
  const [s, setS] = useState(type.settings || { next: '', countStock: false, hideFromClient: false })
  const save = useApiMutation((d) => requestTypesApi.saveSettings(type.id, d), { invalidate: inv, success: 'Настройка этапа сохранена', onSuccess: onClose })
  return (
    <Modal open onClose={onClose} title={`Настройка этапа - ${type.name}`}>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(s) }} className="space-y-3">
        <Select label="Следующий этап" placeholder="Выбрать" value={s.next} onChange={(e) => setS((x) => ({ ...x, next: e.target.value }))} options={stages || []} />
        {[['countStock', 'Учитывать кол. товаров на складе'], ['hideFromClient', 'Скрыть от клиента']].map(([k, l]) => (
          <label key={k} className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" className="h-4 w-4 accent-primary" checked={!!s[k]} onChange={(e) => setS((x) => ({ ...x, [k]: e.target.checked }))} /> {l}
          </label>
        ))}
        <ModalActions onCancel={onClose} loading={save.isPending} />
      </form>
    </Modal>
  )
}

function NameModal({ type, onClose }) {
  const [name, setName] = useState(type.name || '')
  const [error, setError] = useState('')
  const save = useApiMutation((n) => (type.id ? requestTypesApi.update(type.id, { ...type, name: n }) : requestTypesApi.create({ name: n })), {
    invalidate: inv, success: type.id ? 'Тип заявки сохранён' : 'Тип заявки создан', onSuccess: onClose,
  })
  return (
    <Modal open onClose={onClose} title="Тип заявки">
      <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return setError('Введите название'); save.mutate(name.trim()) }}>
        <Input label="Название" required autoFocus value={name} error={error} onChange={(e) => { setName(e.target.value); setError('') }} />
        <ModalActions onCancel={onClose} loading={save.isPending} />
      </form>
    </Modal>
  )
}

export default function RequestTypes() {
  const navigate = useNavigate()
  const list = usePagedList(keys.requestTypes, requestTypesApi.list)
  const [settingsOf, setSettingsOf] = useState(null)
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const remove = useApiMutation(requestTypesApi.remove, { invalidate: inv, success: 'Тип заявки удалён', onSuccess: () => setToDelete(null) })

  return (
    <>
      <PageHeader title="Типы заявок">
        <BackButton to="/requests" />
        <Button onClick={() => setEditing({})} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[{ key: 'name', title: 'Название', sortable: true }]}
        actions={(r) => (
          <>
            <IconButton tone="orange" title="Настройка этапа" onClick={() => setSettingsOf(r)}><Settings className="h-4 w-4 text-[#f2b63d]" /></IconButton>
            <IconButton tone="orange" title="Форма типа" onClick={() => navigate(`${r.id}/form`)}><ClipboardList className="h-4 w-4" /></IconButton>
            <IconButton tone="green" title="Этапы типа" onClick={() => navigate(`${r.id}/stages`)}><Layers className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Редактировать" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />
      {settingsOf && <SettingsModal type={settingsOf} onClose={() => setSettingsOf(null)} />}
      {editing && <NameModal type={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} title="Удалить тип заявки?" text={toDelete?.name} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
