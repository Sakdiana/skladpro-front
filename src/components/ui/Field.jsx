import { ChevronDown, CircleHelp } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/lib/utils'

export function Label({ children, required, help, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-center gap-1 text-[13px] font-medium text-ink/80">
      {help && <HelpTip text={help} />}
      {children}
      {required && <span className="text-danger">*</span>}
    </label>
  )
}

export function HelpTip({ text }) {
  return (
    <span className="group relative inline-flex">
      <CircleHelp className="h-3.5 w-3.5 fill-primary text-white" />
      <span className="pointer-events-none absolute bottom-full left-0 z-30 mb-1.5 w-56 rounded-lg bg-ink px-3 py-2 text-[13px] font-normal leading-snug text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
        {text}
      </span>
    </span>
  )
}

const base =
  'w-full rounded-lg border border-line bg-white px-3 text-[14px] text-ink outline-none transition placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-page'

function Wrap({ label, required, help, error, className, id, children }) {
  return (
    <div className={className}>
      {label && <Label required={required} help={help} htmlFor={id}>{label}</Label>}
      {children}
      {error && <p id={`${id}-error`} className="mt-1 text-[13px] text-danger">{error}</p>}
    </div>
  )
}

export function Input({ label, required, help, error, className, inputClassName, right, ...props }) {
  const auto = useId()
  const id = props.id || (props.name ? `f-${props.name}-${auto}` : auto)
  const aria = error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {}
  return (
    <Wrap {...{ label, required, help, error, className, id }}>
      <div className="relative">
        <input id={id} {...aria} className={cn(base, 'h-10', right && 'pr-10', error && 'border-danger', inputClassName)} {...props} />
        {right && <div className="absolute inset-y-0 right-2 flex items-center">{right}</div>}
      </div>
    </Wrap>
  )
}

export function Textarea({ label, required, help, error, className, ...props }) {
  const auto = useId()
  const id = props.id || (props.name ? `f-${props.name}-${auto}` : auto)
  const aria = error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {}
  return (
    <Wrap {...{ label, required, help, error, className, id }}>
      <textarea id={id} rows={3} {...aria} className={cn(base, 'min-h-[52px] resize-y py-2.5', error && 'border-danger')} {...props} />
    </Wrap>
  )
}

export function Select({ label, required, help, error, className, options = [], placeholder, ...props }) {
  const auto = useId()
  const id = props.id || (props.name ? `f-${props.name}-${auto}` : auto)
  const aria = error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {}
  return (
    <Wrap {...{ label, required, help, error, className, id }}>
      <div className="relative">
        <select id={id} {...aria} className={cn(base, 'h-10 appearance-none pr-9', error && 'border-danger')} {...props}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => {
            const opt = typeof o === 'object' ? o : { value: o, label: o }
            return <option key={opt.value} value={opt.value}>{opt.label}</option>
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink" />
      </div>
    </Wrap>
  )
}
