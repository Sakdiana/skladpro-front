import { Construction } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/Page'

export default function Placeholder({ title, notFound }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl bg-white px-6 py-16 text-center">
        <Construction className="h-10 w-10 text-primary" strokeWidth={1.5} />
        <p className="text-sm font-semibold">{notFound ? 'Такой страницы нет' : 'Раздел в разработке'}</p>
        <p className="max-w-sm text-xs text-muted">
          {notFound ? 'Проверьте адрес или вернитесь на главную.' : 'Макет этого раздела ещё не свёрстан. Остальные разделы меню уже свёрстаны.'}
        </p>
        <Link to="/" className="mt-2 text-xs font-semibold text-primary hover:underline">На главную</Link>
      </div>
    </>
  )
}
