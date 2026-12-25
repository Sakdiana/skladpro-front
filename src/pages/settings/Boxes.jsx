import { Barcode as BarcodeIcon, PackageOpen, Printer, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { boxesApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { Barcode } from '@/components/ui/Barcode'
import { Button, IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { ConfirmDialog, Modal, ModalActions } from '@/components/ui/Modal'
import { BackButton, PageHeader } from '@/components/ui/Page'
import { DataTable, PageSize, Pagination, SearchInput } from '@/components/ui/Table'
import { Checkbox } from '@/components/ui/Toggle'
import { useToast } from '@/components/ui/Toast'
import { printBoxLabels } from '@/lib/print'

export default function Boxes() {
  const navigate = useNavigate()
  const toast = useToast()
  const list = usePagedList(keys.boxes, boxesApi.list)
  const rows = list.data?.items || []

  const [selected, setSelected] = useState({}) // id -> row
  const [modal, setModal] = useState(null) // 'open' | 'create'
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [barcodeOf, setBarcodeOf] = useState(null)
  const [toDelete, setToDelete] = useState(null)

  const selectedRows = Object.values(selected)
  const allOnPage = rows.length > 0 && rows.every((r) => selected[r.id])
  const someOnPage = rows.some((r) => selected[r.id])

  const toggle = (row, on) => setSelected((s) => {
    const n = { ...s }
    if (on) n[row.id] = row
    else delete n[row.id]
    return n
  })
  const togglePage = (on) => setSelected((s) => {
    const n = { ...s }
    rows.forEach((r) => (on ? (n[r.id] = r) : delete n[r.id]))
    return n
  })

  const closeModal = () => { setModal(null); setValue(''); setError('') }

  const create = useApiMutation(boxesApi.createMany, {
    invalidate: [keys.boxes],
    success: (d) => `Создано коробок: ${d.created}`,
    onSuccess: closeModal,
  })
  const open = useApiMutation(boxesApi.findByNumber, {
    onSuccess: (box) => { closeModal(); navigate(String(box.id)) },
    onError: (e) => setError(e.message),
  })
  const generate = useApiMutation(boxesApi.generate, {
    invalidate: [keys.boxes],
    success: (d) => `Сгенерировано штрихкодов: ${d.generated}`,
  })
  const remove = useApiMutation(boxesApi.remove, {
    invalidate: [keys.boxes],
    success: 'Коробка удалена',
    onSuccess: (_, id) => { setToDelete(null); toggle({ id }, false) },
  })

  const print = (boxes) => {
    if (!printBoxLabels(boxes)) toast.error('Разрешите всплывающие окна для печати')
  }

  const submitModal = (e) => {
    e.preventDefault()
    if (!value.trim()) return setError('Обязательное поле')
    if (modal === 'create') {
      const n = Number(value)
      if (!Number.isInteger(n) || n < 1 || n > 500) return setError('Введите число от 1 до 500')
      create.mutate(n)
    } else open.mutate(value.trim())
  }

  return (
    <>
      <PageHeader title="Коробки">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Поиск по номеру" className="w-full md:w-[240px]" />
        <BackButton to="/settings" />
        <Button variant="green" onClick={() => setModal('open')}>Открыть коробку</Button>
        <Button onClick={() => setModal('create')} className="min-w-[84px]">Создать</Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <PageSize value={list.limit} onChange={list.setLimit} />
        <div className="flex flex-wrap gap-2">
          <Button variant="greenLight" disabled={!selectedRows.length} loading={generate.isPending} onClick={() => generate.mutate(selectedRows.map((r) => r.id))}>
            Сгенерировать ({selectedRows.length})
          </Button>
          <Button variant="orangeLight" disabled={!selectedRows.length} onClick={() => print(selectedRows)}>
            Распечатать ({selectedRows.length})
          </Button>
        </div>
      </div>

      <DataTable
        loading={list.isLoading}
        rows={rows}
        sort={list.sort}
        onSort={list.toggleSort}
        leading={{
          header: <Checkbox label="Выбрать все" checked={allOnPage} indeterminate={!allOnPage && someOnPage} onChange={togglePage} />,
          cell: (r) => <Checkbox label={`Выбрать ${r.number}`} checked={!!selected[r.id]} onChange={(on) => toggle(r, on)} />,
        }}
        columns={[
          { key: 'number', title: 'Номер', sortable: true, render: (r) => (
            <button className="hover:text-primary" onClick={() => navigate(String(r.id))}>{r.number}</button>
          ) },
          { key: 'count', title: 'Кол. продуктов', sortable: true },
          { key: 'cell', title: 'Ячейка', sortable: true },
        ]}
        actions={(r) => (
          <>
            <IconButton tone="green" title="Штрихкод" onClick={() => setBarcodeOf(r)}><BarcodeIcon className="h-4 w-4" /></IconButton>
            <IconButton tone="orange" title="Печать" onClick={() => print([r])}><Printer className="h-4 w-4" /></IconButton>
            <IconButton tone="primary" title="Открыть коробку" onClick={() => navigate(String(r.id))}><PackageOpen className="h-4 w-4" /></IconButton>
            <IconButton title="Удалить" onClick={() => setToDelete(r)}><Trash2 className="h-4 w-4" /></IconButton>
          </>
        )}
      />
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />

      <Modal open={!!modal} onClose={closeModal} title={modal === 'create' ? 'Создать коробку' : 'Открыть коробку'}>
        <form onSubmit={submitModal} noValidate>
          <Input
            autoFocus
            label={modal === 'create' ? 'Количество' : 'Номер коробки'}
            required
            type={modal === 'create' ? 'number' : 'text'}
            min={1}
            placeholder={modal === 'create' ? '' : 'SK_0000004895'}
            value={value}
            onChange={(e) => { setValue(e.target.value); setError('') }}
            error={error}
          />
          <ModalActions onCancel={closeModal} loading={create.isPending || open.isPending} submitText={modal === 'create' ? 'Сохранить' : 'Открыть'} />
        </form>
      </Modal>

      <Modal open={!!barcodeOf} onClose={() => setBarcodeOf(null)} title={`Штрихкод ${barcodeOf?.number || ''}`}>
        {barcodeOf && (
          <div className="flex flex-col items-center gap-4 py-2">
            <Barcode value={barcodeOf.number} height={60} width={1.8} />
            <Button variant="orange" onClick={() => print([barcodeOf])}><Printer className="h-4 w-4" /> Распечатать</Button>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Удалить коробку?"
        text={`Коробка ${toDelete?.number} и её содержимое будут удалены.`}
        loading={remove.isPending}
        onConfirm={() => remove.mutate(toDelete.id)}
      />
    </>
  )
}
