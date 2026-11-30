import { useState } from 'react'
import { Sidebar } from '@renderer/components/sidebar.tsx'
import { DEFAULT_FEATURE_ID, FEATURES } from '@renderer/features/feature-registry.ts'

export function AppShell() {
  const [activeFeatureId, setActiveFeatureId] = useState(DEFAULT_FEATURE_ID)
  const activeFeature = FEATURES.find((feature) => feature.id === activeFeatureId) ?? FEATURES[0]
  const ActivePage = activeFeature?.component

  return (
    <div className="app-shell">
      <Sidebar
        features={FEATURES}
        activeFeatureId={activeFeature?.id ?? DEFAULT_FEATURE_ID}
        onSelect={setActiveFeatureId}
      />
      <main className="app-content">{ActivePage && <ActivePage />}</main>
    </div>
  )
}
