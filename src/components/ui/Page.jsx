import { PageSkeleton } from './Skeleton'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Button } from './Button'

export function PageHeader({ title, children, className }) {
  return (
    <div className={cn('mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between', className)}>
      <h1 className="text-lg font-bold md:text-xl">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2 md:justify-end">{children}</div>}
    </div>
  )
}

export function BackButton({ to }) {
  const navigate = useNavigate()
  return (
    <Button variant="white" className="border-transparent" onClick={() => (to ? navigate(to) : navigate(-1))}>
      <ArrowLeft className="h-4 w-4" /> Назад
    </Button>
  )
}

export function Card({ title, action, className, children }) {
  return (
    <section className={cn('rounded-xl bg-white p-4', className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="text-[17px] font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function PageLoader() {
  return <PageSkeleton />
}
