import { X } from 'lucide-react'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { Button } from './Button'

export function Modal({ open, onClose, title, children, className }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b2a3a]/45 p-4 backdrop-blur-[1px]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className={cn('w-full max-w-[440px] rounded-xl bg-white shadow-2xl', className)}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mx-4 flex items-center justify-between border-b border-line py-3.5">
          <h3 className="text-base font-bold">{title}</h3>
          <button onClick={onClose} className="rounded p-1 text-ink/70 hover:bg-page" aria-label="Закрыть">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function ModalActions({ onCancel, submitText = 'Сохранить', loading, cancelText = 'Отменить' }) {
  return (
    <div className="mt-5 flex justify-center gap-2.5">
      <Button type="button" variant="soft" className="min-w-[110px]" onClick={onCancel}>{cancelText}</Button>
      <Button type="submit" className="min-w-[110px]" loading={loading}>{submitText}</Button>
    </div>
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Удалить запись?', text, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-[14px] text-muted">{text || 'Действие нельзя будет отменить.'}</p>
      <div className="mt-5 flex justify-center gap-2.5">
        <Button variant="soft" className="min-w-[110px]" onClick={onClose}>Отменить</Button>
        <Button variant="danger" className="min-w-[110px]" loading={loading} onClick={onConfirm}>Удалить</Button>
      </div>
    </Modal>
  )
}
