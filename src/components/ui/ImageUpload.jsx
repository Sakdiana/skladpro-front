import { Camera, Upload, X } from 'lucide-react'
import { useRef } from 'react'
import { cn, fileToDataUrl } from '@/lib/utils'
import { useToast } from './Toast'

const tones = {
  purple: 'bg-primary-soft text-primary',
  green: 'bg-success-soft text-success',
  orange: 'bg-warning-soft text-warning',
}

/** Кнопка загрузки изображения + превью с крестиком, как в макете */
export function ImageUpload({ label, value, onChange, tone = 'purple', placeholder = false }) {
  const ref = useRef(null)
  const toast = useToast()

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Можно загрузить только изображение')
    if (file.size > 2 * 1024 * 1024) return toast.error('Файл больше 2 МБ')
    onChange(await fileToDataUrl(file))
  }

  return (
    <div>
      <button type="button" onClick={() => ref.current?.click()} className={cn('flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-medium transition hover:brightness-[0.98]', tones[tone])}>
        <Upload className="h-4 w-4" /> {label}
      </button>
      <input ref={ref} type="file" accept="image/*" hidden onChange={pick} />
      <div className="mt-3 h-[62px]">
        {value ? (
          <div className="relative inline-block">
            <img src={value} alt={label} className="h-[60px] w-[60px] rounded-lg object-contain" />
            <button type="button" onClick={() => onChange(null)} className="absolute -right-3 -top-2 text-danger" aria-label="Удалить">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : placeholder ? (
          <button type="button" onClick={() => ref.current?.click()} className={cn('flex h-[60px] w-[60px] items-center justify-center rounded-xl', tones[tone])}>
            <Camera className="h-5 w-5" />
          </button>
        ) : null}
      </div>
    </div>
  )
}
