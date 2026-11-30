interface SegmentedControlProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  size?: 'default' | 'small'
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'default'
}: Readonly<SegmentedControlProps<T>>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={size === 'small' ? 'segmented-control segmented-control--small' : 'segmented-control'}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
