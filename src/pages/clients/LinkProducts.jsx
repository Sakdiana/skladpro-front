import { useQuery } from '@tanstack/react-query'
import { Link2, Link2Off } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { clientsApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Button, IconButton } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { Thumb } from '@/components/ui/Extra'

export default function LinkProducts() {
  const { id } = useParams()
  const { data: client } = useQuery({ queryKey: [...keys.clients, 'item', id], queryFn: () => clientsApi.get(id) })
  const [linked, setLinked] = useState('no')
  const list = usePagedList([...keys.linkProducts, id], (p) => clientsApi.linkProducts(id, p), { filters: { linked } })
  const toggle = useApiMutation(clientsApi.toggleLink, { invalidate: [keys.linkProducts], success: (p) => (p.linked ? 'Продукт привязан' : 'Привязка снята') })
  const auto = useApiMutation(() => clientsApi.autoLink(id), { invalidate: [keys.linkProducts], success: (d) => `Связано продуктов: ${d.linked}` })

  return (
    <>
      <PageHeader title={`Привязка продуктов | ${client?.name || ''}`}>
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Баркод, артикул продукта" className="w-full md:w-[220px]" />
        <BackButton to={`/clients/${id}/products`} />
        <Button loading={auto.isPending} onClick={() => auto.mutate()}>Связать продукты</Button>
        <Select className="w-[150px]" value={linked} onChange={(e) => setLinked(e.target.value)} options={[{ value: 'no', label: 'Не связанные' }, { value: 'yes', label: 'Связанные' }, { value: 'all', label: 'Все' }]} />
      </PageHeader>
      <div className="mb-4"><PageSize value={list.limit} onChange={list.setLimit} /></div>
      <DataTable
        loading={list.isLoading}
        rows={list.data?.items}
        columns={[
          { key: 'img', title: 'Изображение', width: '80px', render: (r) => <Thumb kind={r.kind} /> },
          { key: 'barcode', title: 'Баркод' },
          { key: 'article', title: 'Артикул' },
          { key: 'marketplace', title: 'Маркетплейс' },
        ]}
        actions={(r) => (
          <IconButton tone={r.linked ? 'danger' : 'primary'} title={r.linked ? 'Отвязать' : 'Привязать'} onClick={() => toggle.mutate(r.id)}>
            {r.linked ? <Link2Off className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
          </IconButton>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />
    </>
  )
}
