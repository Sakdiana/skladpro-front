import { useId } from 'react'
import { useSettings } from '@/hooks/queries'
import { cn } from '@/lib/utils'

export function LogoMark({ className }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`top${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9b7bff" />
          <stop offset="1" stopColor="#6a4bd8" />
        </linearGradient>
        <linearGradient id={`side${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2fc3c4" />
          <stop offset="1" stopColor="#3a6fd8" />
        </linearGradient>
      </defs>
      <path d="M34 4 56 15 34 26 12 15Z" fill={`url(#top${uid})`} />
      <path d="M12 15 34 26v24L12 39Z" fill={`url(#side${uid})`} opacity=".9" />
      <path d="M56 15v24L34 50V26Z" fill="#5b3fc4" />
      <path d="M23 20.5 45 9.5" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
      <g stroke="#2fc3c4" strokeWidth="2.5" strokeLinecap="round">
        <path d="M2 22h8M0 29h10M4 36h6" />
      </g>
    </svg>
  )
}

export function Logo({ collapsed, className }) {
  const { data: s } = useSettings()
  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      {s?.logo ? (
        <img src={s.logo} alt="" className={cn('object-contain', collapsed ? 'h-8 w-8' : 'h-10 w-12')} />
      ) : (
        <LogoMark className={collapsed ? 'h-8 w-9' : 'h-10 w-12'} />
      )}
      <span className={cn('text-center font-bold leading-tight text-white', collapsed ? 'text-[8px]' : 'text-[12px]')}>
        {s?.programName || 'SkladPro'}
      </span>
    </div>
  )
}
