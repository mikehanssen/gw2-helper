import { SlidersHorizontal } from 'lucide-react'
import { DASHBOARD_WIDGET_IDS, DASHBOARD_WIDGET_LABELS } from '@shared/dashboard.ts'
import type { DashboardWidgetId } from '@shared/dashboard.ts'

const POPOVER_ID = 'customize-dashboard'

interface CustomizeDashboardProps {
  isVisible: (widgetId: DashboardWidgetId) => boolean
  onChange: (widgetId: DashboardWidgetId, isVisible: boolean) => void
}

/** Native popover: Escape, outside clicks and focus return come from the platform. */
export function CustomizeDashboard({ isVisible, onChange }: Readonly<CustomizeDashboardProps>) {
  return (
    <div className="customize-dashboard">
      <button type="button" className="btn btn--secondary btn--small customize-trigger" popoverTarget={POPOVER_ID}>
        <SlidersHorizontal size={14} strokeWidth={2} aria-hidden="true" />
        Customize
      </button>
      <div id={POPOVER_ID} popover="auto" className="card customize-popover" aria-labelledby={`${POPOVER_ID}-title`}>
        <h2 id={`${POPOVER_ID}-title`} className="section-label">
          Show on dashboard
        </h2>
        <ul className="customize-list">
          {DASHBOARD_WIDGET_IDS.map((widgetId) => (
            <li key={widgetId}>
              <label className="customize-option">
                <input
                  type="checkbox"
                  checked={isVisible(widgetId)}
                  onChange={(event) => onChange(widgetId, event.target.checked)}
                />
                {DASHBOARD_WIDGET_LABELS[widgetId]}
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
