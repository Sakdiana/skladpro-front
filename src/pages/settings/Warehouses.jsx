import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { warehousesApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'

export default function Warehouses() {
  const navigate = useNavigate()
  const list = usePagedList(keys.warehouses, warehousesApi.list)
  const [toDelete, setToDelete] = useState(null)
  const remove = useApiMutation(warehousesApi.remove, {
    invalidate: [keys.warehouses],
    success: 'Склад удалён',
    onSuccess: () => setToDelete(null),
  })

  return (
    <>
      <PageHeader title="Склады">
        <SearchInput value={list.search} onChange={list.setSearch} className="w-full md:w-[240px]" />
        <BackButton to="/settings" />
        <Button onClick={() => navigate('new')} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        sort={list.sort}
        onSort={list.toggleSort}
        columns={[
          { key: 'name', title: 'Название', sortable: true, className: 'font-medium' },
          { key: 'address', title: 'Адрес', sortable: true },
          { key: 'comment', title: 'Комментарий', sortable: true, render: (r) => r.comment || '—' },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="primary" title="Редактировать" onClick={() => navigate(String(r.id))}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Удалить склад?"
        text={`Склад «${toDelete?.name}» будет удалён.`}
        loading={remove.isPending}
        onConfirm={() => remove.mutate(toDelete.id)}
      />
    </>
  )
}
