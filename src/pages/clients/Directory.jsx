import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { categoriesApi, characteristicsApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'

const CONFIG = {
  characteristics: { api: characteristicsApi, key: keys.characteristics, title: 'Характеристики продуктов', one: 'Характеристика' },
  categories: { api: categoriesApi, key: keys.categories, title: 'Категории продуктов', one: 'Категория' },
}

/** Простой справочник «название»: характеристики и категории продуктов */
export default function Directory({ kind }) {
  const { api, key, title, one } = CONFIG[kind]
  const list = usePagedList([...key], api.list)
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [toDelete, setToDelete] = useState(null)

  const open = (row) => { setEditing(row || {}); setName(row?.name || ''); setError('') }
  const save = useApiMutation((n) => (editing?.id ? api.update(editing.id, { name: n }) : api.create({ name: n })), {
    invalidate: [key], success: `${one} сохранена`, onSuccess: () => setEditing(null),
  })
  const remove = useApiMutation(api.remove, { invalidate: [key], success: `${one} удалена`, onSuccess: () => setToDelete(null) })

  return (
    <>
      <PageHeader title={title}>
        <SearchInput value={list.search} onChange={list.setSearch} className="w-full md:w-[220px]" />
        <BackButton />
        <Button onClick={() => open()} className="min-w-[84px]">Создать</Button>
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
            <IconButton tone="primary" title="Редактировать" onClick={() => open(r)}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Редактировать' : 'Создать'}>
        <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return setError('Введите название'); save.mutate(name.trim()) }}>
          <Input label="Название" required autoFocus value={name} error={error} onChange={(e) => { setName(e.target.value); setError('') }} />
          <ModalActions onCancel={() => setEditing(null)} loading={save.isPending} />
        </form>
      </Modal>
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} text={toDelete?.name} loading={remove.isPending} onConfirm={() => remove.mutate(toDelete.id)} />
    </>
  )
}
