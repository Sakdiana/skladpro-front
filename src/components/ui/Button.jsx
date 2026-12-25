import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const variants = {
  primary: 'bg-primary text-white hover:bg-primary-dark shadow-sm shadow-primary/20',
  soft: 'bg-primary-soft text-primary hover:bg-[#e2ddfa]',
  white: 'bg-white text-primary hover:bg-primary-soft border border-line',
  green: 'bg-success text-white hover:bg-success-dark',
  greenLight: 'bg-success/55 text-white hover:bg-success/70',
  orange: 'bg-warning text-white hover:bg-warning-dark',
  orangeLight: 'bg-warning/55 text-white hover:bg-warning/70',
  yellow: 'bg-[#f2b63d] text-white hover:bg-[#e3a52c]',
  ghost: 'text-muted hover:text-ink hover:bg-page',
  danger: 'bg-danger text-white hover:brightness-95',
}

const sizes = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-5 text-[14px]',
  lg: 'h-11 px-6 text-sm',
  icon: 'h-9 w-9 justify-center',
}

export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...props }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-60 whitespace-nowrap',
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
}

export function IconButton({ className, children, title, tone = 'default', ...props }) {
  const tones = {
    default: 'text-ink hover:bg-page',
    primary: 'text-primary hover:bg-primary-soft',
    green: 'text-success hover:bg-success-soft',
    orange: 'text-warning hover:bg-warning-soft',
    danger: 'text-danger hover:bg-red-50',
  }
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className={cn('inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors', tones[tone], className)}
      {...props}
    >
      {children}
    </button>
  )
}
