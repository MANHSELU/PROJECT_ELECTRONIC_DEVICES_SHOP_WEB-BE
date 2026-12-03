interface SettingsInputProps {
  id: string
  label: string
  helper: string
  value: string
  unit?: string
  type?: 'text' | 'number'
  preview?: string
  onChange: (value: string) => void
}

export default function SettingsInput({ id, label, helper, value, unit, type = 'text', preview, onChange }: SettingsInputProps) {
  let min: number | undefined = undefined
  if (type === 'number') {
    min = 0
  }
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-heading">
        {label}
      </label>
      <div className="flex max-w-sm items-stretch gap-2">
        <input
          id={id}
          type={type}
          min={min}
          className="input-field min-w-0 flex-1"
          aria-describedby={id + '-help'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        {unit && <span className="flex shrink-0 items-center rounded border border-line bg-soft px-3 text-sm text-muted">{unit}</span>}
      </div>
      <p id={id + '-help'} className="mt-1 text-xs text-muted">
        {helper}
        {preview && <span className="ml-1 font-mono font-semibold text-accent">Hiện nhập: {preview}</span>}
      </p>
    </div>
  )
}
