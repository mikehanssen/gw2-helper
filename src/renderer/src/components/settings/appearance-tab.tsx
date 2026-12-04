import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { useTheme } from '@renderer/theme/theme-context.tsx'
import type { ThemePreference } from '@renderer/theme/theme.ts'

const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' }
]

export function AppearanceTab() {
  const { preference, setPreference } = useTheme()
  return (
    <section aria-labelledby="appearance-theme" className="settings-section">
      <h2 id="appearance-theme" className="section-label">
        Theme
      </h2>
      <div className="card card--padded appearance-settings-card">
        <SegmentedControl label="Theme" options={THEME_OPTIONS} value={preference} onChange={setPreference} />
        <p className="muted">System follows your operating system&apos;s light or dark setting.</p>
      </div>
    </section>
  )
}
