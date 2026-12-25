import { cn } from '@/lib/utils'

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn('relative h-[22px] w-10 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-primary-soft')}
    >
      <span
        className={cn(
          'absolute top-[3px] h-4 w-4 rounded-full transition-all',
          checked ? 'left-[21px] bg-white' : 'left-[3px] bg-primary',
        )}
      />
    </button>
  )
}

export function Checkbox({ checked, onChange, indeterminate, label }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => el && (el.indeterminate = !!indeterminate)}
      onChange={(e) => onChange(e.target.checked)}
      className="h-[18px] w-[18px] cursor-pointer rounded border-line accent-primary"
    />
  )
}
