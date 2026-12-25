import { Pencil, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { companiesApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination } from '@/components/ui/Table'

export default function Companies() {
  const navigate = useNavigate()
  const list = usePagedList(keys.companies, companiesApi.list)
  const [toDelete, setToDelete] = useState(null)
  const remove = useApiMutation(companiesApi.remove, { invalidate: [keys.companies], success: 'Компания удалена', onSuccess: () => setToDelete(null) })
  const setMain = useApiMutation(companiesApi.setMain, { invalidate: [keys.companies], success: 'Основная компания изменена' })

  return (
    <>
      <PageHeader title="Мои компании">
        <BackButton to="/settings" />
        <Button onClick={() => navigate('new')} className="min-w-[84px]">Создать</Button>
      </PageHeader>
      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        columns={[
          {
            key: 'name', title: 'Название', width: 'minmax(260px,2fr)', render: (r) => (
              <div className="flex flex-wrap items-center gap-3 uppercase">
                {r.name}
                {r.main && <span className="rounded-md bg-primary px-2.5 py-0.5 text-[12px] font-semibold normal-case text-white">Основная</span>}
              </div>
            ),
          },
          { key: 'country', title: 'Страна' },
        ]}
        actions={(r) => (
          <>
            {!r.main && <IconButton tone="orange" title="Сделать основной" onClick={() => setMain.mutate(r.id)}><Star className="h-4 w-4" /></IconButton>}
            <IconButton tone="primary" title="Редактировать" onClick={() => navigate(String(r.id))}><Pencil className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Удалить компанию?"
        text={`«${toDelete?.name}» будет удалена вместе с реквизитами.`}
        loading={remove.isPending}
        onConfirm={() => remove.mutate(toDelete.id)}
      />
    </>
  )
}
