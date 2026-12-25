import { clientsApi } from '@/api'
import { keys, usePagedList } from '@/hooks/queries'
import { BackButton, PageHeader, PageLoader } from '@/components/ui/Page'
import { Pagination } from '@/components/ui/Table'
import { fmtDateTime } from '@/components/ui/Extra'

export default function Messages() {
  const list = usePagedList(keys.messages, clientsApi.messages)
  return (
    <>
      <PageHeader title="История сообщений"><BackButton to="/clients" /></PageHeader>
      {list.isLoading ? <PageLoader /> : (
        <div className="space-y-2">
          {list.data?.items.length === 0 && <div className="rounded-lg bg-white py-6 text-center text-xs text-muted">Сообщений ещё не было</div>}
          {list.data?.items.map((m) => (
            <div key={m.id} className="rounded-lg bg-white px-3 py-2.5">
              <div className="text-[12px]"><span className="text-warning">{m.author}</span> <span className="ml-1 text-muted">{fmtDateTime(m.date)}</span></div>
              <div className="whitespace-pre-line text-xs">{m.text}</div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />
    </>
  )
}
