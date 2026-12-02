import { Search } from 'lucide-react'

interface FilterFieldProps {
  id: string
  /** Visually hidden label, e.g. "Filter materials"; the placeholder repeats it with an ellipsis. */
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
}

/** Search-style text input used in page toolbars to narrow a list. */
export function FilterField({ id, label, value, onChange, className }: Readonly<FilterFieldProps>) {
  return (
    <div className={className ? `search-field ${className}` : 'search-field'}>
      <Search size={16} strokeWidth={2} aria-hidden="true" />
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        placeholder={`${label}…`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
