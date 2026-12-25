import { Mail, MailOpen, X } from 'lucide-react'
import { useState } from 'react'
import { notificationsApi } from '@/api'
import { keys, useApiMutation, usePagedList } from '@/hooks/queries'
import { IconButton } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { PageHeader, PageLoader } from '@/components/ui/Page'
import { Pagination } from '@/components/ui/Table'
import { fmtDateTime } from '@/components/ui/Extra'
import { cn } from '@/lib/utils'

export default function Notifications() {
  const [filter, setFilter] = useState('unread')
  const list = usePagedList(keys.notifications, notificationsApi.list, { filters: { filter } })
  const toggle = useApiMutation(notificationsApi.toggleRead, { invalidate: [keys.notifications] })
  const remove = useApiMutation(notificationsApi.remove, { invalidate: [keys.notifications], success: 'Уведомление удалено' })

  return (
    <>
      <PageHeader title="Уведомления" />
      <Select
        className="mb-4 w-full sm:w-[240px]"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        options={[{ value: 'unread', label: 'Непрочитанные' }, { value: 'read', label: 'Прочитанные' }, { value: 'all', label: 'Все' }]}
      />
      {list.isLoading ? <PageLoader /> : (
        <div className="space-y-2">
          {list.data?.items.length === 0 && <div className="rounded-lg bg-white py-6 text-center text-xs text-muted">Уведомлений нет</div>}
          {list.data?.items.map((n) => (
            <div key={n.id} className={cn('flex items-center gap-3 rounded-lg bg-white px-3 py-2.5', n.read && 'opacity-70')}>
              <div className="min-w-0 flex-1">
                <div className="text-[12px]"><span className="text-warning">{n.title}</span> <span className="ml-1 text-muted">{fmtDateTime(n.date)}</span></div>
                <div className="text-xs">{n.text}</div>
              </div>
              <IconButton tone="primary" title={n.read ? 'Отметить непрочитанным' : 'Отметить прочитанным'} onClick={() => toggle.mutate(n.id)}>
                {n.read ? <MailOpen className="h-4 w-4" /> : <Mail className="h-4 w-4 fill-primary text-white" />}
              </IconButton>
              <IconButton tone="danger" title="Удалить" onClick={() => remove.mutate(n.id)}><X className="h-4 w-4" /></IconButton>
            </div>
          ))}
        </div>
      )}
      <Pagination page={list.page} pages={list.data?.pages} onChange={list.setPage} />
    </>
  )
}
